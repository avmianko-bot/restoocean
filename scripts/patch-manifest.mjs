// Pregătește proiectul Android după `cap add android` (rulat din apps/<app>): permisiunile din AndroidManifest.xml, ecranul complet și versiunea.
import { readFileSync, writeFileSync } from 'node:fs';
const f = 'android/app/src/main/AndroidManifest.xml';
let x = readFileSync(f, 'utf8');
for (const p of ['REQUEST_INSTALL_PACKAGES', 'CAMERA', 'POST_NOTIFICATIONS', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_SPECIAL_USE', 'WAKE_LOCK', 'USE_FULL_SCREEN_INTENT', 'VIBRATE', 'RECEIVE_BOOT_COMPLETED']) {
  if (!x.includes(`android.permission.${p}`)) x = x.replace('</manifest>', `    <uses-permission android:name="android.permission.${p}"/>\n</manifest>`);
}
// Serviciul activ (ține aplicația conectată cât ecranul e stins) + ecranul se aprinde la notificare
if (!x.includes('AndroidForegroundService')) x = x.replace('</application>', `        <receiver android:name="io.capawesome.capacitorjs.plugins.foregroundservice.NotificationActionBroadcastReceiver" />
        <service android:name="io.capawesome.capacitorjs.plugins.foregroundservice.AndroidForegroundService" android:foregroundServiceType="specialUse" android:exported="false">
            <property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" android:value="order-notifications"/>
        </service>
    </application>`);
if (!x.includes('android:showWhenLocked')) x = x.replace(/<activity\b/, '<activity android:showWhenLocked="true" android:turnScreenOn="true"');
// Programul se întoarce odată cu tableta, pe orizontală și pe vertical, și când rotirea automată e oprită în Android
if (!x.includes('android:screenOrientation')) x = x.replace(/<activity\b/, '<activity android:screenOrientation="fullSensor"');
writeFileSync(f, x);

// Ecran complet: barele Android sunt ascunse de aplicație (Setări › Afișaj). Trase cu degetul de la margine apar peste ea câteva secunde și dispar singure; altfel ar rămâne pe ecran.
// Până la Android 10, sistemul le arată iar după fiecare ieșire din aplicație sau fereastră a lui: dacă erau ascunse la plecare, se ascund la întoarcere.
const app = 'android/app/src/main/java/com/restoocean/bucatarie/MainActivity.java';
const main = readFileSync(app, 'utf8');
if (!main.includes('setSystemBarsBehavior')) {
  const bundle = 'import android.os.Bundle;\n', edge = '        EdgeToEdge.enable(this);\n    }\n}';   // așa arată fișierul făcut de Capacitor 9
  if (!main.includes(bundle) || !main.includes(edge)) throw new Error('MainActivity.java nu mai arată ca înainte: ecranul complet nu se poate pregăti');
  writeFileSync(app, main.replace(bundle, `import android.graphics.Color;\n${bundle}import android.view.View;\nimport androidx.activity.SystemBarStyle;\nimport androidx.core.view.WindowCompat;\nimport androidx.core.view.WindowInsetsCompat;\nimport androidx.core.view.WindowInsetsControllerCompat;\n`)
    .replace(edge, `        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));
        bars().setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }

    private boolean inFront, wereHidden;

    private WindowInsetsControllerCompat bars() {
        return WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
    }

    @SuppressWarnings("deprecation")
    private void leaving() {
        if (inFront) wereHidden = (getWindow().getDecorView().getSystemUiVisibility() & View.SYSTEM_UI_FLAG_HIDE_NAVIGATION) != 0;
        inFront = false;
    }

    @Override
    public void onPause() {
        leaving();
        super.onPause();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) {
            leaving();
            return;
        }
        inFront = true;
        if (wereHidden) bars().hide(WindowInsetsCompat.Type.systemBars());
    }
}`));
}

// Fondul ferestrei e închis la culoare, ca aplicația, iar barele au scrisul alb: altfel, lângă camera din ecran și sub bare rămâne o dungă albă.
const st = 'android/app/src/main/res/values/styles.xml';
const styles = readFileSync(st, 'utf8');
if (!styles.includes('android:windowBackground')) {
  const noBar = /(<style name="AppTheme\.NoActionBar"[^>]*>\n)/;
  if (!noBar.test(styles)) throw new Error('styles.xml nu mai arată ca înainte: fondul ferestrei nu se poate schimba');
  writeFileSync(st, styles.replace(noBar, '$1        <item name="android:windowBackground">#060607</item>\n'));
}

// Versiunea aplicației (din package.json) -> versionName/versionCode (ex. 1.1.0 -> 10100), ca magazinul și actualizările să o recunoască.
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const [ma, mi, pa] = pkg.version.split('.').map(Number);
const g = 'android/app/build.gradle';
let b = readFileSync(g, 'utf8');
b = b.replace(/versionCode\s*=?\s*\d+/, `versionCode ${ma * 10000 + mi * 100 + pa}`).replace(/versionName\s*=?\s*"[^"]*"/, `versionName "${pkg.version}"`);
if (!b.includes(`versionName "${pkg.version}"`)) console.warn('⚠ versionName nu a fost aplicat în build.gradle');
writeFileSync(g, b);
