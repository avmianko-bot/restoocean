// Adaugă permisiunile necesare în AndroidManifest.xml după `cap add android` (rulat din apps/<app>).
import { readFileSync, writeFileSync } from 'node:fs';
const f = 'android/app/src/main/AndroidManifest.xml';
let x = readFileSync(f, 'utf8');
for (const p of ['REQUEST_INSTALL_PACKAGES', 'CAMERA']) {
  if (!x.includes(`android.permission.${p}`)) x = x.replace('</manifest>', `    <uses-permission android:name="android.permission.${p}"/>\n</manifest>`);
}
writeFileSync(f, x);

// Versiunea aplicației (din package.json) -> versionName/versionCode (ex. 1.1.0 -> 10100), ca magazinul și actualizările să o recunoască.
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const [ma, mi, pa] = pkg.version.split('.').map(Number);
const g = 'android/app/build.gradle';
let b = readFileSync(g, 'utf8');
b = b.replace(/versionCode\s*=?\s*\d+/, `versionCode ${ma * 10000 + mi * 100 + pa}`).replace(/versionName\s*=?\s*"[^"]*"/, `versionName "${pkg.version}"`);
if (!b.includes(`versionName "${pkg.version}"`)) console.warn('⚠ versionName nu a fost aplicat în build.gradle');
writeFileSync(g, b);
