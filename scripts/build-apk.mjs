// Construiește APK-ul (debug, semnat automat cu cheia de debug) și îl copiază în /release/RestoOcean-<Nume>.apk
// Folosire: din rădăcină  ->  npm run apk:cashier   |   npm run apk:kitchen
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
const [app, name] = process.argv.slice(2);
const dir = path.resolve(process.cwd());
if (!existsSync(path.join(dir, 'android'))) { console.log('Adaug platforma Android…'); execSync('npx cap add android && npx cap sync android', { cwd: dir, stdio: 'inherit' }); }
const win = process.platform === 'win32';
execSync(win ? 'gradlew.bat assembleDebug' : './gradlew assembleDebug', { cwd: path.join(dir, 'android'), stdio: 'inherit' });
const src = path.join(dir, 'android/app/build/outputs/apk/debug/app-debug.apk');
const out = path.resolve(dir, '../../release'); mkdirSync(out, { recursive: true });
const dst = path.join(out, `RestoOcean-${name}.apk`); copyFileSync(src, dst);
console.log(`\n✔ APK gata: ${dst}\n  (Android cere: Setări → permite „Instalare din surse necunoscute” pentru fișiere)`);
