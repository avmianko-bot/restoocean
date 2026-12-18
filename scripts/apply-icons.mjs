// Copiază iconițele aplicației în proiectul Android generat de `cap add android` (rulat din apps/<app>).
import { cpSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
const src = 'icons/res', dst = 'android/app/src/main/res';
if (!existsSync(src) || !existsSync(dst)) { console.error('lipsesc iconițele sau platforma Android'); process.exit(1); }
cpSync(src, dst, { recursive: true });
mkdirSync(`${dst}/mipmap-anydpi-v26`, { recursive: true });
const xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
writeFileSync(`${dst}/mipmap-anydpi-v26/ic_launcher.xml`, xml); writeFileSync(`${dst}/mipmap-anydpi-v26/ic_launcher_round.xml`, xml);
mkdirSync(`${dst}/drawable`, { recursive: true });
writeFileSync(`${dst}/drawable/ic_stat_ro.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="#FFFFFFFF" android:pathData="M12,22c1.1,0 2,-0.9 2,-2h-4c0,1.1 0.89,2 2,2zM18,16v-5c0,-3.07 -1.64,-5.64 -4.5,-6.32V4c0,-0.83 -0.67,-1.5 -1.5,-1.5s-1.5,0.67 -1.5,1.5v0.68C7.63,5.36 6,7.92 6,11v5l-2,2v1h16v-1l-2,-2z"/></vector>\n');
console.log('✔ iconițe aplicate');
