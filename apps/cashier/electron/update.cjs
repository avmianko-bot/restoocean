// Actualizarea Casierului dintr-un buton: descarcă programul de instalare al noii versiuni de pe GitHub, îi verifică amprenta SHA-256 și îl pornește fără întrebări.
// Programul se închide, se instalează peste cel vechi (același folder, aceleași scurtături) și pornește singur.
const { app, ipcMain, net, shell } = require('electron');
const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const OURS = /^https:\/\/github\.com\/avmianko-bot\/restoocean\/releases\/download\/[\w.-]+\/(RestoOcean-Casier-Setup-\d+\.\d+\.\d+\.exe)$/;
const folder = () => path.join(app.getPath('temp'), 'restoocean-actualizare');
let running = null;

async function download({ url, size, sha256 }, to, onProgress) {
  const stop = new AbortController(); let timer = null; const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(new Error('fără răspuns')), 30000); };
  const out = fs.createWriteStream(to); const hash = createHash('sha256'); let got = 0, pct = -1; let bad = null; out.on('error', e => { bad = e; });
  try {
    alive(); const r = await net.fetch(url, { signal: stop.signal, cache: 'no-store' }); if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
    for await (const part of r.body) {
      alive(); if (bad) throw bad; const b = Buffer.from(part); hash.update(b); got += b.length;
      if (!out.write(b)) await new Promise(ok => { out.once('drain', ok); out.once('error', ok); });
      const p = Math.min(100, Math.floor((got / size) * 100)); if (p !== pct) onProgress(pct = p);
    }
  } finally { clearTimeout(timer); await new Promise(ok => out.end(ok)); }
  if (bad) throw bad;
  if (got !== size || hash.digest('hex') !== sha256) throw new Error('fișierul descărcat nu e cel publicat');
}

async function update(file, onProgress) {
  const name = OURS.exec(file.url)?.[1]; if (!name || !/^[0-9a-f]{64}$/.test(file.sha256) || !(file.size > 0)) throw new Error('fișier necunoscut');
  const dir = folder(); await fs.promises.rm(dir, { recursive: true, force: true }); await fs.promises.mkdir(dir, { recursive: true });
  const setup = path.join(dir, name); await download(file, setup, onProgress);
  try {
    const child = spawn(setup, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' });
    await new Promise((ok, no) => { child.once('spawn', ok); child.once('error', no); }); child.unref();
  } catch { const why = await shell.openPath(setup); if (why) throw new Error(why); }   // Windows nu l-a lăsat să pornească singur: se deschide ca la o instalare obișnuită
  setTimeout(() => app.quit(), 500);
}

ipcMain.handle('update', (e, file) => {
  const page = e.senderFrame?.url ?? ''; if (!page.startsWith('file://') && !process.env.ELECTRON_DEV) throw new Error('refuzat');
  return running ??= update(file, pct => { if (!e.sender.isDestroyed()) e.sender.send('update:progress', pct); }).finally(() => { running = null; });
});
// după o actualizare rămâne fișierul descărcat (vreo 80 MB): se șterge la următoarea pornire
app.whenReady().then(() => setTimeout(() => { if (!running) fs.promises.rm(folder(), { recursive: true, force: true }).catch(() => {}); }, 20000));
