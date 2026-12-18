// Copiază iconițele aplicației în proiectul Android generat de `cap add android` (rulat din apps/<app>).
import { cpSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
const src = 'icons/android', dst = 'android/app/src/main/res';
if (!existsSync(src) || !existsSync(dst)) { console.error('lipsesc iconițele sau platforma Android'); process.exit(1); }
cpSync(src, dst, { recursive: true });
mkdirSync(`${dst}/mipmap-anydpi-v26`, { recursive: true });
const xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
writeFileSync(`${dst}/mipmap-anydpi-v26/ic_launcher.xml`, xml); writeFileSync(`${dst}/mipmap-anydpi-v26/ic_launcher_round.xml`, xml);
console.log('✔ iconițe aplicate');
