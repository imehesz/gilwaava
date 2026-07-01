const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gifAPI', {
  search: (query) => ipcRenderer.invoke('gif:search', query),
  download: (gif) => ipcRenderer.invoke('gif:download', gif),
  cache: (gif) => ipcRenderer.invoke('gif:cache', gif),
  startDrag: (filePath) => ipcRenderer.send('gif:start-drag', filePath),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  getAppInfo: () => ipcRenderer.invoke('app:get-info'),
});
