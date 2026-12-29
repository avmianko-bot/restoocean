// Salvează un document (istoricul comenzilor) ca PDF: întreabă unde, îl tipărește într-o fereastră ascunsă, fără scripturi și fără internet, apoi îl deschide.
const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

async function print(html) {
  const dir = await fs.promises.mkdtemp(path.join(app.getPath('temp'), 'restoocean-pdf-')); const page = path.join(dir, 'pagina.html');   // fișier, nu adresă „data:”: o lună de comenzi poate trece de 2 MB
  const win = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true, contextIsolation: true, nodeIntegration: false } });
  try {
    await fs.promises.writeFile(page, html, 'utf8'); await win.loadFile(page);
    return await win.webContents.printToPDF({ pageSize: 'A4', printBackground: true, margins: { top: .5, bottom: .6, left: .5, right: .5 }, displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: '<div style="width:100%;text-align:center;font:8px Segoe UI,sans-serif;color:#666"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
  } finally { win.destroy(); await fs.promises.rm(dir, { recursive: true, force: true }).catch(() => {}); }
}

/** Întoarce true = salvat, false = utilizatorul a renunțat. */
ipcMain.handle('pdf', async (e, { html, name }) => {
  const page = e.senderFrame?.url ?? ''; if (!page.startsWith('file://') && !process.env.ELECTRON_DEV) throw new Error('refuzat');
  const file = `${String(name).replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').trim().slice(0, 120) || 'Istoric'}.pdf`;
  const { canceled, filePath } = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), { defaultPath: path.join(app.getPath('documents'), file), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
  if (canceled || !filePath) return false;
  await fs.promises.writeFile(filePath, await print(String(html))); shell.openPath(filePath); return true;
});
