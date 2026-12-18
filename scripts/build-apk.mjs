// Construiește APK-ul și îl copiază în /release/RestoOcean-<Nume>.apk
// Folosire: din apps/<app>  ->  npm run apk:kitchen   (Casierul și Consola sunt doar programe Windows, fără APK)
// Dacă există KEYSTORE_FILE + KEYSTORE_PASSWORD (alias "restoocean") -> APK release semnat cu cheia ta (actualizările se instalează peste versiunea veche).
// Altfel -> APK debug (cheie de debug aleatoare; la actualizare trebuie dezinstalată versiunea veche).
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
const [app, name] = process.argv.slice(2);
const dir = path.resolve(process.cwd());
if (!existsSync(path.join(dir, 'android'))) { console.log('Adaug platforma Android…'); execSync('npx cap add android && npx cap sync android', { cwd: dir, stdio: 'inherit' }); }
execSync('node ../../scripts/apply-icons.mjs', { cwd: dir, stdio: 'inherit' });
const win = process.platform === 'win32';
const gradle = win ? 'gradlew.bat' : './gradlew';
const out = path.resolve(dir, '../../release'); mkdirSync(out, { recursive: true });
const dst = path.join(out, `RestoOcean-${name}.apk`);
const ks = process.env.KEYSTORE_FILE, pw = process.env.KEYSTORE_PASSWORD;
if (ks && pw) {
  execSync(`${gradle} assembleRelease`, { cwd: path.join(dir, 'android'), stdio: 'inherit' });
  const rel = path.join(dir, 'android/app/build/outputs/apk/release');
  const unsigned = path.join(rel, readdirSync(rel).find((f) => f.endsWith('.apk')));
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  const bt = path.join(sdk, 'build-tools'); const ver = readdirSync(bt).sort().pop();
  const aligned = path.join(rel, 'aligned.apk');
  execSync(`"${path.join(bt, ver, 'zipalign')}" -f -p 4 "${unsigned}" "${aligned}"`, { stdio: 'inherit' });
  execSync(`"${path.join(bt, ver, 'apksigner')}" sign --ks "${ks}" --ks-key-alias restoocean --ks-pass env:KEYSTORE_PASSWORD --key-pass env:KEYSTORE_PASSWORD --out "${dst}" "${aligned}"`, { stdio: 'inherit' });
  console.log('\n✔ APK semnat cu cheia ta');
} else {
  execSync(`${gradle} assembleDebug`, { cwd: path.join(dir, 'android'), stdio: 'inherit' });
  copyFileSync(path.join(dir, 'android/app/build/outputs/apk/debug/app-debug.apk'), dst);
  console.log('\n⚠ APK debug (fără cheia proprie)');
}
console.log(`APK gata: ${dst}\n  (Android cere: Setări → permite „Instalare din surse necunoscute”)`);
