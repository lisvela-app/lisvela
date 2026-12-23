const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('lisvelaDesktop', {
  getMicrosoftToken: () => ipcRenderer.invoke('lisvela:microsoft-token'),
  startOAuth: url => ipcRenderer.invoke('lisvela:oauth', url),
});
