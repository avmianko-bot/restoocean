// Proba butonului „Actualizează”, pe un Windows adevărat (GitHub Actions): instalează Casierul, îl pornește, îi cere actualizarea și așteaptă să repornească singur, cu versiunea nouă.
//   node scripts/proba-actualizare.mjs <Setup de acum.exe> <Setup mai nou.exe>
// Merge și de la o versiune publicată la cea de acum: înainte de 3.1.0, Casierul nu avea pornirea cu Windows, iar programul lui de instalare se putea închide singur, așa că îl mai încearcă.
// Nimic nu ajunge pe internet: cât ține proba, „github.com” și serverul de date duc la un server de pe aceeași mașină.
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';

if (process.platform !== 'win32' || !process.env.GITHUB_ACTIONS) throw new Error('Proba schimbă fișierul „hosts” și certificatele calculatorului: merge doar în GitHub Actions.');
const [now, next] = process.argv.slice(2).map(f => path.resolve(f)); const name = path.basename(next); const version = f => /Setup-([\d.]+)\.exe$/.exec(f)[1]; const pre31 = version(now) < '3.1.0';
const EXE = 'RestoOcean Casier.exe', PORT = 9333, HOSTS = path.join(process.env.SystemRoot, 'System32', 'drivers', 'etc', 'hosts');
const wait = ms => new Promise(r => setTimeout(r, ms)); const ok = (c, what) => { if (!c) throw new Error('✗ ' + what); console.log('✓ ' + what); };
async function until(f, what, ms = 90000) { for (const t = Date.now(); ; await wait(400)) { const r = await f(); if (r) return r; if (Date.now() - t > ms) throw new Error('✗ nu s-a întâmplat: ' + what); } }
const ps = s => execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', `$ErrorActionPreference='Stop'; ${s}`], { encoding: 'utf8' }).trim();
const list = s => { const t = ps(`${s} | ConvertTo-Json -Compress`); return t ? [JSON.parse(t)].flat() : []; };

/** Lista de programe se poate schimba chiar când o citim (la instalare și dezinstalare): PowerShell dă atunci eroare, deci mai încearcă. */
const again = f => { for (let k = 0; ; k++) try { return f(); } catch (e) { if (k === 4) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 700); } };
/** Unde e instalat Casierul și ce versiune are, după lista de programe din Windows. */
const installed = () => again(() => list(`Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like 'RestoOcean Casier*' } | Select-Object DisplayVersion, DisplayIcon, @{ n = 'all'; e = { $_.PSPath -like '*LOCAL_MACHINE*' } }`)
  .map(x => ({ version: x.DisplayVersion, exe: x.DisplayIcon.replace(/,\d+$/, ''), all: x.all })));
/** Procesul principal al programului. Unul care tocmai se închide nu mai are linie de comandă, deci nu se pune. */
const running = () => list(`Get-CimInstance Win32_Process -Filter "Name='${EXE}'" | Where-Object { $_.CommandLine -and $_.CommandLine -notmatch '--type=' } | Select-Object ProcessId, ExecutablePath`).map(x => ({ pid: x.ProcessId, exe: x.ExecutablePath }));
const stop = () => { for (const p of running()) try { execFileSync('taskkill', ['/PID', String(p.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* s-a închis între timp */ } };

const install = flag => { for (let k = 1; ; k++) try { return execFileSync(now, ['/S', flag]); } catch (e) { console.log(`programul de instalare s-a închis singur, cod 0x${(e.status ?? 0).toString(16).toUpperCase()}`); if (!pre31 || k === 8) throw e; } };

/** Pornește programul și întoarce legătura cu fereastra lui (Chrome DevTools Protocol). */
async function start(exe, line) {   // `line` = linia scrisă în Windows pentru pornirea automată, rulată întocmai
  if (line) ps(`$r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = '${line} --remote-debugging-port=${PORT}' }; if ($r.ReturnValue) { throw "cod $($r.ReturnValue)" }`); else spawn(exe, [`--remote-debugging-port=${PORT}`], { detached: true, stdio: 'ignore' }).unref();
  const w = await until(async () => { try { return (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.type === 'page' && x.url.startsWith('file:')); } catch { return null; } }, 'fereastra Casierului', 60000);
  const ws = new WebSocket(w.webSocketDebuggerUrl); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; }); let id = 0; const waiting = new Map(); ws.onmessage = m => { const j = JSON.parse(m.data); waiting.get(j.id)?.(j); waiting.delete(j.id); }; ws.onclose = () => { for (const f of waiting.values()) f({ error: { message: 'programul s-a închis' } }); };
  return js => new Promise((yes, no) => { const i = ++id; if (ws.readyState !== 1) return no(new Error('programul s-a închis')); setTimeout(() => no(new Error(`fără răspuns: ${js.slice(0, 80)}`)), 180000).unref(); waiting.set(i, ({ result: r, error }) => { const bad = error?.message ?? r.exceptionDetails?.exception?.description; if (bad) no(new Error(bad)); else yes(r.result.value); }); ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression: js, awaitPromise: true, returnByValue: true } })); });
}

/** Apasă un buton în fereastra Windows „Salvează ca”: 1 = Salvează, 2 = Renunță. */
const press = (id, comanda) => ps(`Add-Type 'using System; using System.Runtime.InteropServices; using System.Text; public static class Fereastra {
  delegate bool E(IntPtr h, IntPtr l); [DllImport("user32.dll")] static extern bool EnumWindows(E e, IntPtr l); [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll")] static extern IntPtr GetDlgItem(IntPtr h, int id); [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  public static bool Apasa(int id, bool comanda) { bool gata = false; EnumWindows((h, l) => { var s = new StringBuilder(64); GetClassName(h, s, 64); if (s.ToString() == "#32770" && IsWindowVisible(h)) { var b = GetDlgItem(h, id); if (b != IntPtr.Zero) gata = comanda ? PostMessage(h, 0x111, (IntPtr)id, b) : PostMessage(b, 0xF5, IntPtr.Zero, IntPtr.Zero); } return !gata; }, IntPtr.Zero); return gata; } }'; [Fereastra]::Apasa(${id}, $${comanda})`) === 'True';
/** „Salvează PDF”, până la fișierul de pe disc. Programul n-are aici restaurant și internet, așa că primește o pagină scurtă. */
async function pdf(ask) {
  const docs = ps(`[Environment]::GetFolderPath('MyDocuments')`), f = path.join(docs, 'Istoric - 29 12 - Bucătar 1.pdf'); fs.mkdirSync(docs, { recursive: true });
  const save = async id => { let end, k = 0; ask(`window.casier.pdf('<!doctype html><meta charset="utf-8"><h1>Istoric: țelină, 牛肉面</h1>', 'Istoric - 29/12 - Bucătar 1')`).then(x => { end = { x }; }, e => { end = { e }; }); await until(async () => { if (!end) press(id, k++ % 2 === 0); await wait(1500); return end; }, 'salvarea PDF-ului', 60000); if (end.e) throw end.e; return end.x; };
  ok(await save(2) === false && !fs.existsSync(f), 'PDF: la „Renunță” nu scrie nimic'); ok(await save(1) === true && fs.readFileSync(f).subarray(0, 5).toString() === '%PDF-', `PDF salvat: ${f}, ${fs.statSync(f).size} octeți`);
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proba-')), hosts = fs.readFileSync(HOSTS, 'utf8'); const server = new URL(/VITE_SUPABASE_URL=(\S+)/.exec(fs.readFileSync('apps/cashier/.env', 'utf8'))[1]).hostname;
ps(`$ca = New-SelfSignedCertificate -Type Custom -Subject 'CN=Proba RestoOcean' -KeyUsage CertSign, CRLSign, DigitalSignature -KeyExportPolicy Exportable -TextExtension @('2.5.29.19={critical}{text}ca=TRUE') -CertStoreLocation Cert:\\LocalMachine\\My;
  $c = New-SelfSignedCertificate -Subject 'CN=github.com' -DnsName github.com -Signer $ca -KeyExportPolicy Exportable -CertStoreLocation Cert:\\LocalMachine\\My;
  Export-PfxCertificate -Cert $c -FilePath '${dir}\\c.pfx' -CryptoAlgorithmOption AES256_SHA256 -Password (ConvertTo-SecureString proba -AsPlainText -Force) | Out-Null;
  Export-Certificate -Cert $ca -FilePath '${dir}\\ca.cer' | Out-Null; Import-Certificate -FilePath '${dir}\\ca.cer' -CertStoreLocation Cert:\\LocalMachine\\Root | Out-Null`);
const bytes = fs.readFileSync(next); const sha = createHash('sha256').update(bytes).digest('hex'); let served = 0;
const web = https.createServer({ pfx: fs.readFileSync(`${dir}\\c.pfx`), passphrase: 'proba' }, (q, r) => { if (!q.url.endsWith('/' + name)) { r.writeHead(404); return r.end(); } served++; r.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': bytes.length }); r.end(bytes); });
await new Promise(yes => web.listen(443, '127.0.0.1', yes));
try {
  fs.writeFileSync(HOSTS, `${hosts}\r\n127.0.0.1 github.com\r\n127.0.0.1 ${server}\r\n`); execFileSync('ipconfig', ['/flushdns'], { stdio: 'ignore' });
  const file = s => JSON.stringify({ version: version(next), url: `https://github.com/avmianko-bot/restoocean/releases/download/v${version(next)}/${name}`, size: bytes.length, sha256: s });
  for (const [flag, all, who] of [['/currentuser', false, 'doar pentru utilizatorul acesta'], ['/allusers', true, 'pentru toți utilizatorii']]) {
    console.log(`\nInstalat ${who}`); install(flag); const [a] = await until(() => { const l = installed(); return l.length && l; }, 'instalarea', 60000); ok(a.version === version(now) && a.all === all, `instalat: ${a.version}, ${a.exe}`);
    let ask = await start(a.exe); await until(() => ask('!!document.querySelector("#root *")'), 'ecranul Casierului'); ok(await ask('typeof window.casier?.update') === 'function', 'programul pornește și are butonul de actualizare');
    // pornirea cu Windows și iconița de lângă ceas
    const S = js => ask(`window.casier.start.${js}`); const RUN = `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -ErrorAction SilentlyContinue).'com.restoocean.casier'`; let st, line; if (!pre31) {
    st = await S('get()'); ok(!st.startup && !st.tray && st.visible, 'la început nu pornește cu Windows și nu stă lângă ceas');
    st = await S('set({ startup: true, tray: true })'); line = ps(RUN); ok(st.startup && st.tray && line.includes(a.exe) && line.includes('--pornire-windows'), `pornește cu Windows: ${line}`);
    ok(ps(`(Get-Process -Id ${running()[0].pid}).CloseMainWindow()`) === 'True', 'apăsat X'); await until(async () => !(await S('get()')).visible, 'ascunderea'); ok(running().length === 1, 'închis cu X, merge mai departe lângă ceas'); spawn(a.exe, [], { stdio: 'ignore' }); await until(async () => (await S('get()')).visible, 'reapariția'); ok(true, 'pornit a doua oară, apare fereastra ascunsă');
    stop(); await until(() => !running().length, 'închiderea'); ask = await start(a.exe, line); await until(() => ask('!!document.querySelector("#root *")'), 'ecranul Casierului'); await wait(5000); ok(!(await S('get()')).visible, 'pornit de Windows, așteaptă lângă ceas'); await S('show()'); ok((await S('get()')).visible, 'iconița îl deschide'); }
    const bad = await ask(`window.casier.update(${file('0'.repeat(64))}, () => {}).then(() => 'a mers', e => e.message)`); ok(/nu e cel publicat/.test(bad) && running().length === 1, 'un fișier schimbat pe drum e refuzat, iar programul rămâne deschis'); const alien = await ask(`window.casier.update({ ...${file(sha)}, url: 'https://example.com/x.exe' }, () => {}).then(() => 'a mers', e => e.message)`); ok(/necunoscut/.test(alien), 'un fișier din altă parte e refuzat');
    await ask(`localStorage.setItem('proba', '${flag}')`); const old = running()[0].pid, t = Date.now(); const pct = await ask(`(async () => { const p = []; await window.casier.update(${file(sha)}, x => p.push(x)); return p; })()`); ok(pct.at(-1) === 100 && pct.length > 5, `descărcat, cu progres (${pct.length} pași)`);
    await until(() => installed()[0]?.version === version(next), 'instalarea versiunii noi', 150000); const back = await until(() => running().find(p => p.pid !== old), 'repornirea'); const l = installed(); ok(l.length === 1 && l[0].version === version(next) && l[0].exe === a.exe && l[0].all === all, `după ${Math.round((Date.now() - t) / 1000)} secunde: ${l.map(x => `${x.version}, ${x.exe}`).join(' + ')}`); ok(back.exe === a.exe, 'programul a repornit singur, din același loc');
    ok(ps(`(Get-Item '${a.exe}').VersionInfo.ProductVersion`).startsWith(version(next)), 'fișierele sunt cele noi'); ok(ps(`Test-Path (Join-Path ([Environment]::GetFolderPath('${all ? 'CommonDesktopDirectory' : 'Desktop'}')) 'RestoOcean Casier.lnk')`) === 'True', 'scurtătura de pe birou a rămas');
    await wait(3000); stop(); await until(() => !running().length, 'închiderea'); ask = await start(a.exe); ok(await ask(`localStorage.getItem('proba')`) === flag, 'setările și legătura cu restaurantul se păstrează'); st = await S('get()'); if (pre31) { ok(!st.startup && !st.tray && st.visible, 'versiunea nouă are pornirea cu Windows, oprită la început'); await S('set({ startup: true, tray: false })'); ok(ps(RUN).includes(a.exe), 'pornirea cu Windows se poate alege'); } else ok(st.startup && st.tray, 'și pornirea cu Windows'); await S('set({ tray: false })'); if (!all) await pdf(ask); stop(); await until(() => !running().length, 'închiderea');
    execFileSync(path.join(path.dirname(a.exe), 'Uninstall RestoOcean Casier.exe'), ['/S', flag]); await until(() => !installed().length && !fs.existsSync(a.exe), 'dezinstalarea'); ok(!ps(RUN), 'dezinstalat, nu mai pornește cu Windows');
  }
  ok(served === 4, 'fișierul a venit de fiecare dată de la serverul probei'); console.log('\nActualizarea dintr-un buton merge.');
} finally { fs.writeFileSync(HOSTS, hosts); stop(); web.closeAllConnections(); web.close(); }
