const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktopFetch', (url, init) =>
  ipcRenderer.invoke('ga-fetch', String(url), { method: init && init.method, headers: init && init.headers, body: init && init.body }));
