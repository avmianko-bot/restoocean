// „Pornește cu Windows” și „Stă lângă ceas” (Setări › Pornire). Cu a doua, X ascunde fereastra, iar programul merge mai departe, cu tot cu sunete.
const { app, ipcMain, Menu, Tray } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const AT_START = '--pornire-windows';   // așa știe că l-a pornit Windows, nu omul
const file = () => path.join(app.getPath('userData'), 'pornire.json');
let opt = { tray: false, told: false, texts: { open: 'Deschide', quit: 'Închide programul', tip: 'RestoOcean Casier', still: 'Casierul merge mai departe, lângă ceas.' } };
let win = null, tray = null, quitting = false;
const load = () => { try { const x = JSON.parse(fs.readFileSync(file(), 'utf8')); opt = { ...opt, ...x, texts: { ...opt.texts, ...x.texts } }; } catch { /* prima pornire */ } };
const save = () => { try { fs.writeFileSync(file(), JSON.stringify(opt)); } catch (e) { console.warn('pornire.json', e); } };

const windows = process.platform === 'win32';
const startsWithWindows = () => windows && app.getLoginItemSettings({ args: [AT_START] }).executableWillLaunchAtLogin;
function startWithWindows(on) { if (windows && app.isPackaged) app.setLoginItemSettings({ openAtLogin: on, enabled: on, args: [AT_START] }); }

function show() { if (!win || win.isDestroyed()) return; if (win.isMinimized()) win.restore(); if (!win.isVisible()) win.maximize(); win.show(); win.focus(); }
function menu() {
  if (!opt.tray) { tray?.destroy(); tray = null; return; }
  if (!tray) { tray = new Tray(path.join(__dirname, 'tray.ico')); tray.on('click', show); tray.on('double-click', show); }
  tray.setToolTip(opt.texts.tip); tray.setContextMenu(Menu.buildFromTemplate([{ label: opt.texts.open, click: show }, { type: 'separator' }, { label: opt.texts.quit, click: () => app.quit() }]));
}

app.on('before-quit', () => { quitting = true; });   // ieșirea din meniu, actualizarea dintr-un buton
/** Leagă fereastra de iconița de lângă ceas; întoarce true dacă programul trebuie să pornească ascuns. */
function attach(w) {
  load(); win = w; try { menu(); } catch (e) { console.warn('iconița de lângă ceas', e); opt.tray = false; }
  for (const e of ['query-session-end', 'session-end']) w.on(e, () => { quitting = true; });   // Windows se închide: nu îl ținem pe loc
  w.on('close', e => {
    if (quitting || !tray) return; e.preventDefault(); if (w.isFullScreen()) w.setFullScreen(false); w.hide();
    if (!opt.told) { opt.told = true; save(); if (windows) tray.displayBalloon({ title: opt.texts.tip, content: opt.texts.still }); }
  });
  return !!tray && process.argv.includes(AT_START);
}

const ours = e => { const page = e.senderFrame?.url ?? ''; if (!page.startsWith('file://') && !process.env.ELECTRON_DEV) throw new Error('refuzat'); };
const state = () => ({ startup: startsWithWindows(), tray: !!tray, visible: !!win && !win.isDestroyed() && win.isVisible() });
ipcMain.handle('start:get', e => { ours(e); return state(); });
ipcMain.handle('start:show', e => { ours(e); show(); });
ipcMain.handle('start:set', (e, p) => {
  ours(e); if (typeof p.startup === 'boolean') startWithWindows(p.startup);
  if (typeof p.tray === 'boolean') opt.tray = p.tray; if (p.texts) for (const k of Object.keys(opt.texts)) if (typeof p.texts[k] === 'string') opt.texts[k] = p.texts[k].slice(0, 200);
  try { menu(); } catch (x) { opt.tray = false; throw x; } finally { save(); }
  return state();
});
module.exports = { attach, show };
