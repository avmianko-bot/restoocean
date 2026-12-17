// Adaugă permisiunile necesare în AndroidManifest.xml după `cap add android` (rulat din apps/<app>).
import { readFileSync, writeFileSync } from 'node:fs';
const f = 'android/app/src/main/AndroidManifest.xml';
let x = readFileSync(f, 'utf8');
for (const p of ['REQUEST_INSTALL_PACKAGES', 'CAMERA']) {
  if (!x.includes(`android.permission.${p}`)) x = x.replace('</manifest>', `    <uses-permission android:name="android.permission.${p}"/>\n</manifest>`);
}
writeFileSync(f, x);
