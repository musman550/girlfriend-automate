const { app, BrowserWindow, ipcMain, shell, Menu } = require('electron');
const path = require('path');

// Network calls go through the main process, so desktop never depends on browser CORS rules.
ipcMain.handle('ga-fetch', async (_e, url, init) => {
  const allowed = /^https:\/\/(api\.groq\.com|generativelanguage\.googleapis\.com)\//.test(String(url));
  if (!allowed) return { status: 400, body: JSON.stringify({ error: 'blocked host' }) };
  try {
    const r = await fetch(url, { method: (init && init.method) || 'GET', headers: (init && init.headers) || {}, body: init && init.body });
    return { status: r.status, body: await r.text() };
  } catch (e) {
    return { status: 599, body: JSON.stringify({ error: String(e && e.message || e) }) };
  }
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1100, height: 820, minWidth: 380, minHeight: 560, backgroundColor: '#12111a',
    title: 'Girlfriend Automate',
    icon: path.join(__dirname, 'assets', 'icon-512.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?|sms|mailto):/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); if (/^(https?|sms|mailto):/.test(url)) shell.openExternal(url); } });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
