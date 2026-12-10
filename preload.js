const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hubAPI', {
  windowAction: (action) => ipcRenderer.send('window-control', action),
  getPackages: () => ipcRenderer.invoke('get-packages'),
  getAddons: () => ipcRenderer.invoke('get-addons'),
  installModule: (targetType) => ipcRenderer.invoke('install-module', targetType),
  deleteModule: (folderPath) => ipcRenderer.invoke('delete-module', folderPath),
  getThemes: () => ipcRenderer.invoke('get-themes'),
  getThemesDir: () => ipcRenderer.invoke('get-themes-dir'),
  openThemesFolder: () => ipcRenderer.send('open-themes-folder')
});
