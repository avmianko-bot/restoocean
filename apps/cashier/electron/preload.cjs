// Singurele lucruri pe care ecranul Casierului le poate cere programului Windows: „instalează versiunea nouă”, „salvează PDF-ul” și „pornește cu Windows / stai lângă ceas”.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('casier', {
  start: { get: () => ipcRenderer.invoke('start:get'), set: p => ipcRenderer.invoke('start:set', p), show: () => ipcRenderer.invoke('start:show') },
  pdf: (html, name) => ipcRenderer.invoke('pdf', { html, name }),
  update(file, onProgress) {
    const on = (_e, pct) => onProgress(pct); ipcRenderer.on('update:progress', on);
    return ipcRenderer.invoke('update', { version: file.version, url: file.url, size: file.size, sha256: file.sha256 }).finally(() => ipcRenderer.removeListener('update:progress', on));
  },
});
