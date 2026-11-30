// Тот же «мост», что и в Android-приложении (window.Android), чтобы интерфейс работал без изменений
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('Android', {
  get: (id, url, ms) => ipcRenderer.send('nget', id, url, ms),
  reload: () => ipcRenderer.send('reload'),
  check: () => ipcRenderer.send('check'),
  openApp: (pkg, url, fallback) => ipcRenderer.send('open', fallback || url)
});
