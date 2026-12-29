// Proba instalării, pe un Windows nou (GitHub Actions): pornește programul de instalare de multe ori, ca pe un calculator unde Casierul n-a fost niciodată, și cere ca Windows să nu-l închidă niciodată.
//   node scripts/proba-instalare.mjs <Setup.exe> [Setup mai vechi.exe, doar pentru comparație]
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

if (process.platform !== 'win32' || !process.env.GITHUB_ACTIONS) throw new Error('Proba instalează și dezinstalează Casierul de multe ori: merge doar în GitHub Actions.');
const [setup, older] = process.argv.slice(2).map(f => path.resolve(f)); const DIR = path.join(process.env.LOCALAPPDATA, 'Programs', 'RestoOcean Casier'), TIMES = 40;
const wait = ms => new Promise(r => setTimeout(r, ms)); const run = f => new Promise((yes, no) => { const p = spawn(f, ['/S', '/currentuser'], { stdio: 'ignore' }); p.on('error', no); yes(p); });

/** Pornește instalarea și o oprește după ce a trecut de început, când apare folderul programului. Întoarce 0 sau, dacă s-a închis singură până atunci, codul ei. */
async function begin(f) {
  const p = await run(f); let code; p.on('exit', c => { code = c; }); for (const t = Date.now(); code === undefined && !fs.existsSync(DIR); await wait(30)) if (Date.now() - t > 60000) throw new Error('✗ instalarea nu pornește');
  if (code !== undefined) return code || 1;
  try { execFileSync('taskkill', ['/PID', String(p.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* s-a închis între timp */ } while (code === undefined) await wait(30);
  for (const d of [DIR, ...fs.readdirSync(os.tmpdir()).filter(n => /^ns\w+\.tmp$/.test(n)).map(n => path.join(os.tmpdir(), n))]) for (let k = 0; fs.existsSync(d); k++) try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { if (k > 50) throw e; await wait(200); }
  return 0;
}
async function many(f) {
  const bad = []; const t = Date.now(); for (let k = 1; k <= TIMES; k++) { const c = await begin(f); if (c) bad.push(`a ${k}-a oară, cod 0x${c.toString(16).toUpperCase()}`); }
  console.log(`${path.basename(f)}: pornit de ${TIMES} ori în ${Math.round((Date.now() - t) / 1000)} secunde, închis de Windows de ${bad.length} ori${bad.length ? ` (${bad.join('; ')})` : ''}`); return bad.length;
}
const why = () => { try { console.log(execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', "Get-WinEvent -FilterHashtable @{ LogName = 'Application'; ProviderName = 'Application Error' } -MaxEvents 2 -ErrorAction SilentlyContinue | ForEach-Object Message"], { encoding: 'utf8' })); } catch { /* fără jurnal */ } };

if (older && await many(older)) why();
const bad = await many(setup); if (bad) { why(); throw new Error('✗ programul de instalare se închide singur'); }
const p = await run(setup); const code = await new Promise(r => p.on('exit', r)); const exe = path.join(DIR, 'RestoOcean Casier.exe'); if (code || !fs.existsSync(exe)) throw new Error(`✗ instalarea până la capăt, cod ${code}`); console.log('✓ instalat până la capăt');
execFileSync(path.join(DIR, 'Uninstall RestoOcean Casier.exe'), ['/S', '/currentuser']); for (const t = Date.now(); fs.existsSync(exe); await wait(300)) if (Date.now() - t > 60000) throw new Error('✗ dezinstalarea'); console.log('✓ dezinstalat');
