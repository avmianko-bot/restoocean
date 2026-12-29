// Fereastră desktop nativă pentru Casier (Electron/Chromium propriu). Nu deschide Microsoft Edge și nu depinde de un browser extern.
const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('node:path');
require('./update.cjs');   // actualizarea dintr-un buton
require('./pdf.cjs');   // istoricul salvat ca PDF
const start = require('./tray.cjs');   // pornirea cu Windows și iconița de lângă ceas

app.setAppUserModelId('com.restoocean.casier'); // notificările Windows apar cu numele aplicației

function createWindow() {
  const win = new BrowserWindow({
    width: 1366, height: 820, minWidth: 900, minHeight: 600, title: 'RestoOcean Casier', backgroundColor: '#0C0E11', show: false, autoHideMenuBar: true,
    icon: app.isPackaged ? undefined : path.join(__dirname, '..', 'build', 'icon.png'),   // în programul instalat, Windows ia iconița din .exe, desenată pentru fiecare mărime
    // backgroundThrottling oprit: conexiunea și sunetele rămân active și când fereastra e minimizată
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false },
  });
  Menu.setApplicationMenu(null);
  const hidden = start.attach(win); if (!hidden) win.maximize();   // `maximize` arată fereastra
  // fereastra apare abia când prima imagine e gata (fără licărire albă); plasă de siguranță: după 4 secunde apare oricum
  if (!hidden) win.once('ready-to-show', () => win.show()); if (!hidden) setTimeout(() => { if (!win.isDestroyed() && !win.isVisible()) win.show(); }, 4000);
  // F11: ecran complet (util pe casa de marcat)
  win.webContents.on('before-input-event', (e, input) => { if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://') && !url.startsWith('http://localhost')) e.preventDefault(); });
  if (process.env.ELECTRON_DEV) win.loadURL('http://localhost:5171'); else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}
const lock = app.requestSingleInstanceLock();
if (!lock) app.quit(); else {
  app.on('second-instance', () => start.show());
  app.whenReady().then(() => { createWindow(); app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); }); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
