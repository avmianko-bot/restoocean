// Singurul lucru pe care ecranul Casierului îl poate cere programului Windows: „instalează versiunea nouă”.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('casier', {
  update(file, onProgress) {
    const on = (_e, pct) => onProgress(pct); ipcRenderer.on('update:progress', on);
    return ipcRenderer.invoke('update', { version: file.version, url: file.url, size: file.size, sha256: file.sha256 }).finally(() => ipcRenderer.removeListener('update:progress', on));
  },
});
