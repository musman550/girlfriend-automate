/* UI smoke test: loads the real page in jsdom with a mocked network. Run: node tests/ui.smoke.js */
const path = require('path');
const assert = require('assert');
let JSDOM;
try { ({ JSDOM } = require('jsdom')); } catch (e) { ({ JSDOM } = require(path.join(process.env.JSDOM_DIR || '/tmp/jt', 'node_modules/jsdom'))); }

const http = require('http');
const fs = require('fs');
const root = path.join(__dirname, '..', 'docs');
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end('nf'); }
  res.end(fs.readFileSync(p));
});
const calls = [];
const confirmAnswers = [true];

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/app/index.html#settings';
  const dom = await JSDOM.fromURL(url, {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    beforeParse(w) {
      w.fetch = async (url, init) => {
        calls.push({ url, init });
        const ok = (b) => ({ ok: true, status: 200, json: async () => b, text: async () => JSON.stringify(b) });
        if (/chat\/completions/.test(url) && !/localhost/.test(url)) return ok({ choices: [{ message: { content: '{"replies":["pehla jawab","doosra jawab","teesra jawab"]}' } }] });
        if (/localhost:11434.*\/models/.test(url)) return ok({ data: [{ id: 'llama3.2' }] });
        if (/localhost:11434.*chat\/completions/.test(url)) return ok({ choices: [{ message: { content: '{"replies":["local pehla","local doosra","local teesra"]}' } }] });
        if (/groq\.com.*models/.test(url)) return ok({ data: [{ id: 'openai/gpt-oss-20b' }, { id: 'whisper-large-v3' }] });
        return { ok: false, status: 404, text: async () => 'nf', json: async () => ({}) };
      };
      w.confirm = () => confirmAnswers.shift();
      w.scrollTo = () => {};
      Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async (t) => { w.__copied = t; } } });
      w.URL.createObjectURL = () => 'blob:x';
    }
  });
  const w = dom.window, d = w.document;
  await new Promise((r) => w.addEventListener('load', r));
  const $ = (s) => d.querySelector(s);
  const click = (s) => $(s).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const type = (s, v) => { $(s).value = v; $(s).dispatchEvent(new w.Event('input', { bubbles: true })); };
  const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));

  // 0. hidden controls really are hidden (CSS must not override the hidden attribute)
  assert.match(w.getComputedStyle($('#delProfile')).display, /none/, 'delete-profile button hidden');

  // 1. hash routing opened Settings, no key banner shown in Studio
  assert.ok($('#panel-settings').classList.contains('active'), 'hash #settings opens Settings');
  assert.strictEqual($('#noKey').hidden, false, 'no-key banner visible before key is added');

  // 2. settings persist, intro preview enforces AI label
  type('#groqKey', 'gsk_test_key'); type('#ownerName', 'Asad'); type('#intro', '123 meri jaan');
  assert.strictEqual($('#noKey').hidden, true, 'banner hides once a key exists');
  assert.match($('#introPreview').textContent, /^123 meri jaan \(AI\)$/);
  const saved = JSON.parse(w.localStorage.getItem('ga.v1.settings'));
  assert.strictEqual(saved.groqKey, 'gsk_test_key'); assert.strictEqual(saved.ownerName, 'Asad');

  // 3. live models list
  click('#modelsBtn'); await tick();
  const opts = [...d.querySelectorAll('#modelListWrap option')].map((o) => o.value).filter(Boolean);
  assert.deepStrictEqual(opts, ['openai/gpt-oss-20b'], 'whisper filtered out');

  // 4. generate replies
  click('.tab[data-tab=studio]');
  assert.ok($('#panel-studio').classList.contains('active'));
  click('#generateBtn'); await tick();
  assert.match($('#status').textContent, /paste the message/i, 'empty message is rejected');
  type('#incoming', 'Papa ko hospital le gaye');
  click('#generateBtn'); await tick(80);
  const cards = d.querySelectorAll('.res');
  assert.strictEqual(cards.length, 3, 'three drafts rendered');
  assert.match(cards[0].querySelector('textarea').value, /^123 meri jaan \(AI\) pehla jawab$/);
  assert.strictEqual($('#urgentWarn').hidden, false, 'urgent warning shown');
  const body = JSON.parse(calls.filter((c) => /chat\/completions/.test(c.url))[0].init.body);
  assert.match(body.messages[1].content, /hospital/);
  assert.match(cards[0].querySelector('a[href^="sms:"]').getAttribute('href'), /^sms:\?&body=123%20meri%20jaan/);

  // 4b. profiles + regenerate
  assert.strictEqual($('#resultActions').hidden, false, 'regenerate visible after results');
  type('#profileNotes', 'call her jaan'); type('#profileName', 'Ayesha'); click('#saveProfile');
  assert.strictEqual($('#profile').value, 'Ayesha', 'profile saved and selected');
  assert.strictEqual(JSON.parse(w.localStorage.getItem('ga.v1.settings')).profiles[0].notes, 'call her jaan');
  click('#regenBtn'); await tick(80);
  const lastBody = JSON.parse(calls.filter((c) => /chat\/completions/.test(c.url)).pop().init.body);
  assert.match(lastBody.messages[0].content, /call her jaan/, 'profile notes reach the prompt');
  click('#delProfile'); assert.strictEqual($('#profile').value, '');

  // 4c. import a WhatsApp export and use it for style
  const exportTxt = '12/31/23, 10:16 PM - Asad: kya kar rahi ho?\n12/31/23, 10:17 PM - Ayesha: bas ghar pe hun\n12/31/23, 10:18 PM - Asad: main bhi free hun yaar';
  const file = new w.File([exportTxt], 'chat.txt', { type: 'text/plain' });
  Object.defineProperty($('#importFile'), 'files', { value: [file], configurable: true });
  $('#importFile').dispatchEvent(new w.Event('change', { bubbles: true })); await tick(80);
  assert.strictEqual($('#importPick').hidden, false, 'speaker picker shown');
  $('#importMe').value = 'Asad'; click('#importApply');
  assert.match($('#chat').value, /^Me: kya kar rahi ho\?/);
  assert.ok(JSON.parse(w.localStorage.getItem('ga.v1.settings')).samples.length >= 1, 'style samples saved');
  assert.match($('#samplesInfo').textContent, /1|2/);
  click('#generateBtn'); await tick(80);
  const sBody = JSON.parse(calls.filter((c) => /chat\/completions/.test(c.url)).pop().init.body);
  assert.match(sBody.messages[0].content, /really writes/, 'style examples reach the prompt');
  click('#clearSamples'); assert.strictEqual($('#samplesInfo').textContent.length > 0, true);

  // 4d. custom / local provider (no key needed)
  click('#clearKeysBtn'); click('.tab[data-tab=settings]');
  $('#provCustom').checked = true; $('#provCustom').dispatchEvent(new w.Event('change', { bubbles: true }));
  $('#customPreset').value = 'http://localhost:11434/v1'; $('#customPreset').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.strictEqual($('#customUrl').value, 'http://localhost:11434/v1');
  assert.strictEqual($('#noKey').hidden, true, 'a local endpoint counts as configured');
  click('.tab[data-tab=studio]'); click('#generateBtn'); await tick(120);
  assert.match(d.querySelector('.res textarea').value, /local pehla$/);
  assert.ok(calls.some((c) => c.url === 'http://localhost:11434/v1/chat/completions'), 'request went to the local endpoint');
  assert.strictEqual(JSON.parse(w.localStorage.getItem('ga.v1.settings')).customModel, 'llama3.2', 'model auto-picked and saved');

  // 5. copy + history
  cards[0].querySelector('button').dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await tick();
  assert.match(w.__copied, /pehla jawab/);
  const hist = JSON.parse(w.localStorage.getItem('ga.v1.history'));
  assert.strictEqual(hist.length, 1); assert.strictEqual(hist[0].action, 'copy');

  // 6. language + theme toggles
  click('#langBtn'); assert.match($('.tab[data-tab=settings]').textContent, /Settings/); assert.strictEqual($('#langBtn').textContent, 'RU');
  click('#themeBtn'); assert.strictEqual(d.documentElement.getAttribute('data-theme'), 'light');

  // 7. clear keys really removes them from storage
  click('.tab[data-tab=settings]');
  type('#customUrl', '');
  click('#clearKeysBtn');
  assert.strictEqual(JSON.parse(w.localStorage.getItem('ga.v1.settings')).groqKey, '');
  assert.strictEqual($('#noKey').hidden, false);

  // 8. keys never stored when "remember" is off
  type('#groqKey', 'gsk_second'); $('#remember').checked = false; $('#remember').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.ok(!('groqKey' in JSON.parse(w.localStorage.getItem('ga.v1.settings'))), 'no key in localStorage');
  assert.strictEqual(JSON.parse(w.sessionStorage.getItem('ga.v1.keys')).groqKey, 'gsk_second');

  // 9. erase everything
  const before = Object.keys(w.localStorage).length;
  assert.ok(before > 0);
  w.location.reload = () => {};
  click('#eraseBtn');
  assert.strictEqual(w.localStorage.getItem('ga.v1.settings'), null);
  assert.strictEqual(w.localStorage.getItem('ga.v1.history'), null);

  // 10. no secrets or third-party script in the page
  assert.ok(![...d.querySelectorAll('script[src]')].some((s) => /^https?:/.test(s.getAttribute('src'))), 'no external scripts');
  console.log('UI smoke test passed (' + calls.length + ' mocked API calls)');
  process.exit(0);
})().catch((e) => { console.error('UI SMOKE FAILED:', e.message); process.exit(1); });
