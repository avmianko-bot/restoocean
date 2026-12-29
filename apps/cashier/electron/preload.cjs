// Singurele lucruri pe care ecranul Casierului le poate cere programului Windows: „instalează versiunea nouă” și „salvează PDF-ul”.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('casier', {
  pdf: (html, name) => ipcRenderer.invoke('pdf', { html, name }),
  update(file, onProgress) {
    const on = (_e, pct) => onProgress(pct); ipcRenderer.on('update:progress', on);
    return ipcRenderer.invoke('update', { version: file.version, url: file.url, size: file.size, sha256: file.sha256 }).finally(() => ipcRenderer.removeListener('update:progress', on));
  },
});
