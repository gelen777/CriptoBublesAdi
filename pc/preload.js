// Тот же «мост», что и в Android-приложении (window.Android), чтобы интерфейс работал без изменений
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('Android', {
  get: (id, url, ms) => ipcRenderer.send('nget', id, url, ms),
  post: (id, url, body, ms) => ipcRenderer.send('npost', id, url, body, ms),
  reload: () => ipcRenderer.send('reload'),
  check: () => ipcRenderer.send('check'),
  copy: (t) => ipcRenderer.send('copy', t),
  shareFile: (n, t) => ipcRenderer.send('savefile', n, t),
  openApp: (pkg, url, fallback) => ipcRenderer.send('open', fallback || url)
});
