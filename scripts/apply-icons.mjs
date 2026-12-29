// Copiază iconițele aplicației în proiectul Android generat de `cap add android` (rulat din apps/<app>).
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const src = 'icons/res', dst = 'android/app/src/main/res';
if (!existsSync(src) || !existsSync(dst)) { console.error('lipsesc iconițele sau platforma Android'); process.exit(1); }
cpSync(src, dst, { recursive: true });
mkdirSync(`${dst}/mipmap-anydpi-v26`, { recursive: true });
const xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
writeFileSync(`${dst}/mipmap-anydpi-v26/ic_launcher.xml`, xml); writeFileSync(`${dst}/mipmap-anydpi-v26/ic_launcher_round.xml`, xml);
// La pornire: boneta pe fondul închis al aplicației, în locul siglei Capacitor pe alb
{
  const f = `${dst}/values/styles.xml`, x = readFileSync(f, 'utf8'), to = `<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#0C0E11</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_icon</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>`, y = x.replace(/<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?<\/style>/, () => to);
  if (!y.includes('splash_icon')) { console.error('styles.xml nu mai are tema de pornire'); process.exit(1); }
  writeFileSync(f, y);
}
mkdirSync(`${dst}/drawable`, { recursive: true });
writeFileSync(`${dst}/drawable/ic_stat_ro.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="#FFFFFFFF" android:pathData="M12,22c1.1,0 2,-0.9 2,-2h-4c0,1.1 0.89,2 2,2zM18,16v-5c0,-3.07 -1.64,-5.64 -4.5,-6.32V4c0,-0.83 -0.67,-1.5 -1.5,-1.5s-1.5,0.67 -1.5,1.5v0.68C7.63,5.36 6,7.92 6,11v5l-2,2v1h16v-1l-2,-2z"/></vector>\n');
// Soneriile pentru notificarea de sistem (res/raw/order_<id>.wav), același tabel ca în packages/core/src/services/tones.ts
{
  const TONES = [
    ['bell', [988, 784, 988, 784, 988, 1319], 0.28, 'sine'], ['alarm', [880, 1320, 880, 1320, 880, 1320], 0.2, 'square'], ['siren', [600, 900, 600, 900, 600, 900], 0.3, 'saw'],
    ['gong', [196, 196, 294], 0.7, 'sine'], ['beep', [1000, 0, 1000, 0, 1000, 0, 1000], 0.12, 'square'], ['classic', [660, 880, 660, 880], 0.3, 'sine'],
  ];
  const sr = 22050; mkdirSync(`${dst}/raw`, { recursive: true });
  for (const [id, notes, nd, wave] of TONES) {
    const n = Math.floor(sr * nd), total = n * notes.length, buf = Buffer.alloc(44 + total * 2);
    buf.write('RIFF', 0); buf.writeUInt32LE(36 + total * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
    buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(total * 2, 40);
    for (let i = 0; i < total; i++) {
      const f = notes[Math.floor(i / n)], t = (i % n) / sr; let v = 0;
      if (f) {
        const ph = (f * t) % 1, env = Math.min(1, t * 200) * (wave === 'sine' ? Math.exp(-t * (id === 'gong' ? 2 : 5)) : Math.min(1, (nd - t) * 60));
        v = (wave === 'sine' ? (Math.sin(2 * Math.PI * ph) + 0.5 * Math.sin(4 * Math.PI * ph) + 0.25 * Math.sin(6 * Math.PI * ph)) / 1.75 * 1.4 : wave === 'square' ? (ph < 0.5 ? 0.8 : -0.8) : (ph * 2 - 1) * 0.9) * env;
      }
      buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), 44 + i * 2);
    }
    writeFileSync(`${dst}/raw/order_${id}.wav`, buf);
  }
}
console.log('✔ iconițe aplicate');
