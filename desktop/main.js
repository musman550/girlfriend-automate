const { app, BrowserWindow, ipcMain, shell, Menu, session, dialog } = require('electron');
const path = require('path');

const SMOKE = process.env.GA_SMOKE === '1';
const REPO = 'musman550/girlfriend-automate';
// https anywhere (cloud providers) or plain http only to this machine (Ollama, LM Studio)
const ALLOWED_URL = /^(https:\/\/[^\s/]+\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/)/;

// Network calls go through the main process: no browser CORS dependency; only https or localhost URLs are allowed.
ipcMain.handle('ga-fetch', async (_e, url, init) => {
  if (!ALLOWED_URL.test(String(url))) return { status: 400, body: JSON.stringify({ error: 'blocked host' }) };
  try {
    const r = await fetch(url, { method: (init && init.method) || 'GET', headers: (init && init.headers) || {}, body: init && init.body });
    return { status: r.status, body: await r.text() };
  } catch (e) {
    return { status: 599, body: JSON.stringify({ error: String((e && e.message) || e) }) };
  }
});

function newer(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((x[i] || 0) > (y[i] || 0)) return true;
    if ((x[i] || 0) < (y[i] || 0)) return false;
  }
  return false;
}

// macOS builds are unsigned, so silent in-place updates are not possible there: tell the user instead.
async function macCheck(win) {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'girlfriend-automate' } });
    const j = await r.json();
    const latest = String(j.tag_name || '').replace(/^v/, '');
    if (latest && newer(latest, app.getVersion())) {
      const res = await dialog.showMessageBox(win, { type: 'info', message: `Version ${latest} is available`, detail: 'Download the new version and replace the app.', buttons: ['Download', 'Later'], defaultId: 0 });
      if (res.response === 0) shell.openExternal(j.html_url);
    }
  } catch (e) { /* offline: try again next start */ }
}

function setupUpdates(win) {
  if (!app.isPackaged || SMOKE) return;
  if (process.platform === 'darwin') { macCheck(win); return; }
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on('error', () => {});
    autoUpdater.on('update-downloaded', async (info) => {
      const res = await dialog.showMessageBox(win, { type: 'info', message: `Version ${info.version} is ready`, detail: 'Restart now to finish updating, or it installs when you close the app.', buttons: ['Restart now', 'Later'], defaultId: 0 });
      if (res.response === 0) autoUpdater.quitAndInstall();
    });
    const check = () => autoUpdater.checkForUpdates().catch(() => {});
    check();
    setInterval(check, 6 * 60 * 60 * 1000);
  } catch (e) { /* updater unavailable: app still works */ }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1100, height: 820, minWidth: 380, minHeight: 560, backgroundColor: '#12111a', show: !SMOKE,
    title: 'Girlfriend Automate',
    icon: path.join(__dirname, 'assets', 'icon-512.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, allowRunningInsecureContent: false }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?|sms|mailto):/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  if (SMOKE) runSmoke(win); else setupUpdates(win);
}

async function runSmoke(win) {
  const problems = [];
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 3 || /content.security.policy|refused to/i.test(message)) problems.push('console: ' + message);
  });
  win.webContents.on('did-fail-load', (_e, code, desc) => problems.push('load failed: ' + desc));
  win.webContents.once('did-finish-load', async () => {
    try {
      const r = await win.webContents.executeJavaScript(`(async () => {
        const blocked = await window.desktopFetch('http://example.com/', {});
        const net = await window.desktopFetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer invalid' } });
        return { ga: !!window.GA, tabs: document.querySelectorAll('.tab').length, bridge: typeof window.desktopFetch,
                 blockedStatus: blocked.status, netStatus: net.status, noRequire: typeof require === 'undefined' && typeof process === 'undefined' };
      })()`);
      if (!r.ga) problems.push('core.js not loaded');
      if (r.tabs !== 5) problems.push('tabs: ' + r.tabs);
      if (r.bridge !== 'function') problems.push('desktopFetch bridge missing');
      if (r.blockedStatus !== 400) problems.push('IPC allowed a non-API host');
      if (r.netStatus !== 401 && r.netStatus !== 599) problems.push('unexpected API status ' + r.netStatus);
      if (!r.noRequire) problems.push('renderer has node access');
      console.log('SMOKE RESULT ' + JSON.stringify(r));
    } catch (e) { problems.push('exec: ' + e.message); }
    console.log(problems.length ? 'SMOKE FAILED: ' + problems.join(' | ') : 'SMOKE OK');
    app.exit(problems.length ? 1 : 0);
  });
  setTimeout(() => { console.log('SMOKE TIMEOUT'); app.exit(1); }, 45000);
}

if (!app.requestSingleInstanceLock() && !SMOKE) app.quit();
app.on('web-contents-created', (_e, contents) => {
  contents.on('will-attach-webview', (ev) => ev.preventDefault());
  contents.on('will-navigate', (ev, url) => {
    if (url.startsWith('file://')) return;
    ev.preventDefault();
    if (/^(https?|sms|mailto):/.test(url)) shell.openExternal(url);
  });
});
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, _p, cb) => cb(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
