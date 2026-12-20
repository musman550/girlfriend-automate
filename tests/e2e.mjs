/* Real-browser QA (Chromium, Firefox, WebKit) with CSP enforced. Run in CI: node tests/e2e.mjs
   Checks: no console errors/CSP violations, no horizontal overflow on phone..desktop sizes,
   a full generate flow with mocked AI API, accessibility (axe-core, Chromium). Saves screenshots to qa/screens. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', 'docs');
const out = path.join(here, '..', 'qa', 'screens');
fs.mkdirSync(out, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.xml': 'application/xml' };

const server = http.createServer((req, res) => {
  let p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!p.startsWith(root) || !fs.existsSync(p)) { res.statusCode = 404; return res.end('nf'); }
  res.setHeader('Content-Type', MIME[path.extname(p)] || 'application/octet-stream');
  res.end(fs.readFileSync(p));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const VIEWPORTS = [[320, 640], [375, 812], [768, 1024], [1280, 800], [1920, 1080]];
const errors = [], warnings = [];
const fail = (m) => { errors.push(m); console.log(`::error::${m}`); };
const warn = (m) => { warnings.push(m); console.log(`::warning::${m}`); };

const apiRoutes = async (page) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await page.route(/api\.groq\.com|generativelanguage\.googleapis\.com/, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    await route.fulfill({ status: 200, headers: cors, contentType: 'application/json',
      body: JSON.stringify({ choices: [{ message: { content: '{"replies":["pehla jawab","doosra jawab","teesra jawab"]}' } }] }) });
  });
};

const watch = (page, label) => {
  page.on('console', (m) => {
    const t = m.text();
    // WebKit reports Playwright's own screenshot helper style as a CSP violation; not an app issue.
    if (page.__shooting && /refused to apply a stylesheet/i.test(t)) return;
    if (m.type() === 'error' || /content.security.policy|refused to/i.test(t)) {
      if (/favicon|net::ERR_FAILED.*sw\.js/i.test(t)) return;
      fail(`${label}: console ${m.type()}: ${t.slice(0, 200)}`);
    }
  });
  page.on('pageerror', (e) => fail(`${label}: page error: ${String(e).slice(0, 200)}`));
};

const shoot = async (page, file, opts = {}) => {
  page.__shooting = true;
  await page.screenshot({ path: file, caret: 'initial', ...opts });
  await page.waitForTimeout(250);
  page.__shooting = false;
};
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

const engines = { chromium, firefox, webkit };
const only = process.env.ENGINES ? process.env.ENGINES.split(',') : Object.keys(engines);

for (const name of only) {
  let browser;
  try { browser = await engines[name].launch(); } catch (e) { fail(`${name}: cannot launch: ${e.message.slice(0, 120)}`); continue; }

  for (const [w, h] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const label = `${name} ${w}x${h}`;
    watch(page, label); await apiRoutes(page);

    // landing
    await page.goto(base + '/', { waitUntil: 'load' });
    if (!/Girlfriend Automate/.test(await page.title())) fail(`${label}: landing title missing`);
    if ((await overflow(page)) > 1) fail(`${label}: landing has horizontal overflow`);
    await page.waitForFunction(() => { const e = document.getElementById('verline'); return e && !e.hidden && /Latest release: v\d/.test(e.textContent); }, null, { timeout: 5000 }).catch(() => fail(`${label}: landing did not show the latest release line`));
    const dlLinks = await page.$$eval('#plats a.btn', (as) => as.map((a) => a.getAttribute('href')));
    if (dlLinks.length < 6) fail(`${label}: landing download buttons missing`);
    if (['chromium', 'webkit'].includes(name) && [375, 1280].includes(w)) await shoot(page, path.join(out, `landing-${name}-${w}.png`));

    for (const g of ['groq-api-key', 'android-sms-auto-reply', 'whatsapp-chat-export-style']) {
      await page.goto(`${base}/guides/${g}.html`, { waitUntil: 'load' });
      if ((await overflow(page)) > 1) fail(`${label}: guide ${g} horizontal overflow`);
      if (!(await page.isVisible('main h1'))) fail(`${label}: guide ${g} has no visible heading`);
    }

    // app
    await page.goto(base + '/app/#settings', { waitUntil: 'load' });
    if ((await overflow(page)) > 1) fail(`${label}: app settings overflow`);
    const hb = await page.locator('.top .brand').boundingBox();
    if (!hb || hb.y < 0 || hb.y > 60 || hb.height < 10) fail(`${label}: app header not visible at top (${JSON.stringify(hb)})`);
    if (w <= 760) {
      const tb = await page.locator('.tabs').boundingBox();
      if (!tb || Math.abs(tb.y + tb.height - h) > 2) fail(`${label}: bottom tab bar not pinned to bottom (${JSON.stringify(tb)})`);
    }
    if (['chromium', 'webkit'].includes(name) && [375, 1280].includes(w)) await shoot(page, path.join(out, `app-top-${name}-${w}.png`));
    for (const sel of ['#delProfile', '#clearSamples', '#installBtn']) {
      if (await page.isVisible(sel)) fail(`${label}: ${sel} should be hidden on first load`);
    }
    await page.fill('#groqKey', 'gsk_test_key'); await page.fill('#ownerName', 'Asad'); await page.fill('#intro', '123 meri jaan');
    await page.click('.tab[data-tab=studio]');
    if ((await overflow(page)) > 1) fail(`${label}: app studio overflow`);
    await page.fill('#incoming', 'Kahan ho? Reply nahi kar rahe');
    await page.click('#generateBtn');
    try { await page.waitForSelector('.res', { timeout: 8000 }); } catch { fail(`${label}: no reply cards rendered`); }
    const n = await page.$$eval('.res', (r) => r.length);
    if (n !== 3) fail(`${label}: expected 3 drafts, got ${n}`);
    const first = await page.$eval('.res textarea', (t) => t.value).catch(() => '');
    if (!/^123 meri jaan \(AI\) pehla jawab$/.test(first)) fail(`${label}: draft text wrong: ${first}`);
    if ((await overflow(page)) > 1) fail(`${label}: app results overflow`);
    if (['chromium', 'webkit'].includes(name) && [375, 1280].includes(w)) await shoot(page, path.join(out, `app-${name}-${w}.png`), { fullPage: true });

    // other tabs fit too
    for (const tab of ['history', 'install', 'help', 'settings']) {
      await page.click(`.tab[data-tab=${tab}]`);
      if ((await overflow(page)) > 1) fail(`${label}: tab ${tab} overflow`);
    }

    // accessibility (Chromium only, full axe rules)
    if (name === 'chromium' && w === 375) {
      const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
      for (const [tab, url] of [['landing', '/'], ['app', '/app/#studio'], ['settings', '/app/#settings']]) {
        await page.goto(base + url, { waitUntil: 'load' });
        await page.evaluate(axeSrc);
        const res = await page.evaluate(async () => (await axe.run()).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, sample: v.nodes[0] && v.nodes[0].target.join(' ') })));
        for (const v of res) {
          const msg = `a11y ${tab}: ${v.id} (${v.impact}) x${v.n}: ${v.help} [${v.sample}]`;
          if (v.impact === 'critical' || v.impact === 'serious') fail(msg); else warn(msg);
        }
      }
    }
    await ctx.close();
  }

  // marketing screenshots with realistic sample replies (Chromium only)
  if (name === 'chromium') {
    for (const [w, h] of [[375, 812], [1280, 800]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
      await ctx.addInitScript(() => localStorage.setItem('ga.v1.settings', JSON.stringify({ groqKey: 'demo', ownerName: 'Asad', intro: 'Main {NAME} ka AI assistant hun, {NAME} abhi busy hain.', language: 'roman_urdu', tone: 'warm', count: 3 })));
      const page = await ctx.newPage(); watch(page, `studio-${w}`);
      await page.route(/api\.groq\.com/, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
        body: JSON.stringify({ choices: [{ message: { content: JSON.stringify({ replies: ['Meeting mein hain, shaam ko khud call karenge', 'Thori der mein free hote hi aap se baat karenge', 'Aap ka message mil gaya, jald reply aayega'] }) } }] }) }));
      await page.goto(base + '/app/#studio', { waitUntil: 'load' });
      await page.fill('#incoming', 'Kahan ho? Reply hi nahi kar rahe');
      await page.click('#generateBtn'); await page.waitForSelector('.res');
      await page.evaluate(() => window.scrollTo(0, document.querySelector('#generateBtn').getBoundingClientRect().top + window.scrollY - 96));
      await shoot(page, path.join(out, `studio-${w}.png`));
      await ctx.close();
    }
  }

  // phone emulation for the Safari engine
  if (name === 'webkit') {
    const { devices } = await import('playwright');
    const ctx = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const page = await ctx.newPage(); watch(page, 'iPhone 13'); await apiRoutes(page);
    await page.goto(base + '/app/#install', { waitUntil: 'load' });
    if (!(await page.isVisible('#iosHow'))) fail('iPhone 13: iOS install steps are not shown');
    await shoot(page, path.join(out, 'app-iphone13-install.png'), { fullPage: true });
    await ctx.close();
  }
  await browser.close();
}

server.close();
console.log(`\nE2E finished: ${errors.length} errors, ${warnings.length} warnings`);
fs.writeFileSync(path.join(here, '..', 'qa', 'report.json'), JSON.stringify({ errors, warnings }, null, 2));
process.exit(errors.length ? 1 : 0);
