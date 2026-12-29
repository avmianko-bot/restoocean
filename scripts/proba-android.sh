#!/bin/bash
# Pornește aplicația Bucătărie (.apk) pe o tabletă Android virtuală și verifică ecranul complet:
# la pornire barele Android sunt ascunse; trase cu degetul apar peste aplicație și dispar singure; la întoarcerea în aplicație sunt tot ascunse.
# Folosire: proba-android.sh <fișier.apk> <dosar pentru capturi> <versiunea de Android, ca API: 29, 34…>. Tableta virtuală nu are internet, ca proba să nu ajungă la baza de date.
set -uo pipefail
APK=$1; OUT=$2; API=${3:-34}; PKG=com.restoocean.bucatarie; mkdir -p "$OUT"
SDK=${ANDROID_HOME:-/usr/local/lib/android/sdk}; export PATH="$SDK/cmdline-tools/latest/bin:$SDK/platform-tools:$SDK/emulator:$PATH"
IMG="system-images;android-$API;google_apis;x86_64"
yes 2> /dev/null | sdkmanager --install platform-tools emulator "$IMG" > "$OUT/sdk.txt" 2>&1 || { tail -5 "$OUT/sdk.txt"; exit 1; }
AVD=(avdmanager create avd -n tableta -k "$IMG" --force)
echo no | "${AVD[@]}" -d "10.1in WXGA (Tablet)" > /dev/null 2>&1 || echo no | "${AVD[@]}" -d pixel_tablet || exit 1
emulator -avd tableta -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -camera-back none -memory 3072 > "$OUT/emulator.txt" 2>&1 &
EMU=$!; trap 'kill $EMU 2> /dev/null' EXIT
timeout 300 adb wait-for-device || { tail -5 "$OUT/emulator.txt"; exit 1; }
for _ in $(seq 100); do [ "$(adb shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done
adb shell svc wifi disable; adb shell svc data disable; adb shell settings put global window_animation_scale 0; adb shell settings put global transition_animation_scale 0
adb shell wm dismiss-keyguard; sleep 5

FAIL=0
poza() { adb exec-out screencap -p > "$OUT/android-$API-$1.png"; }
# ce bare se văd acum: numele celor vizibile, sau „-”
bare() { adb shell dumpsys window 2> /dev/null | tr -d '\r' > "$OUT/android-$API-ferestre.txt"; python3 - "$OUT/android-$API-ferestre.txt" <<'PY'
import re, sys
t = open(sys.argv[1], encoding='utf-8', errors='replace').read(); on = set()
for bar, names in (('sus', r'statusBars|ITYPE_STATUS_BAR'), ('jos', r'navigationBars|ITYPE_NAVIGATION_BAR')):
    seen = re.findall(r'InsetsSource[^\n]*?(?:type|mType)=(?:%s)[^\n]*?(?:visible|mVisible)=(true|false)' % names, t)
    if seen: on |= {bar} if seen[0] == 'true' else set()
    else:   # Android 10 și mai vechi: starea ferestrei barei
        w = re.search(r'Window #\d+ Window\{\w+ u\d+ %s\}:(.*?)(?=\n  Window #|\Z)' % ('StatusBar' if bar == 'sus' else 'NavigationBar0?'), t, re.S)
        if w and re.search(r'isOnScreen=true|isVisible=true', w.group(1)) and not re.search(r'mHasSurface=false', w.group(1)): on.add(bar)
print('+'.join(sorted(on)) or '-')
PY
}
vreau() { local acum; acum=$(bare); if [ "$acum" = "$1" ]; then echo "✓ $2"; else echo "✗ $2 (se văd: $acum)"; FAIL=1; fi; }

SIZE=$(adb shell wm size | tr -d '\r' | sed -n 's/.*size: //p' | tail -1); echo "Android API $API, ecran $SIZE, densitate $(adb shell wm density | tr -d '\r' | sed 's/.*: //' | tail -1), WebView $(adb shell dumpsys package com.google.android.webview | tr -d '\r' | sed -n 's/.*versionName=//p' | head -1)"
adb install -g "$APK" > /dev/null || { echo "✗ nu se instalează"; exit 1; }
echo "înainte de pornire se văd: $(bare)"; poza 0-inainte
adb shell am start -W -n $PKG/.MainActivity > /dev/null; sleep 14; poza 1-pornit; vreau - "la pornire barele Android sunt ascunse"
adb shell input tap 640 700; sleep 2; poza 2-atins
W=$(adb shell dumpsys window displays | tr -d '\r' | grep -oE 'cur=[0-9]+x[0-9]+' | head -1 | cut -d= -f2); X=$(( ${W%x*} / 2 )); H=${W#*x}
adb shell input swipe $X 1 $X $((H / 3)) 250; sleep 1; poza 3-tras-de-sus; echo "trase cu degetul se văd: $(bare)"
sleep 8; poza 4-dupa; vreau - "după câteva secunde dispar singure"
adb shell input keyevent KEYCODE_HOME; sleep 3; echo "în afara aplicației se văd: $(bare)"; adb shell am start -W -n $PKG/.MainActivity > /dev/null; sleep 5; poza 5-intors; vreau - "la întoarcerea în aplicație sunt tot ascunse"
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; adb emu rotate > /dev/null 2>&1; sleep 5; poza 6-rotit; vreau - "și cu tableta întoarsă"
adb shell pidof $PKG > /dev/null && echo "✓ aplicația merge în continuare" || { echo "✗ aplicația s-a închis"; adb logcat -d -t 200 AndroidRuntime:E '*:S'; FAIL=1; }
adb logcat -d -t 400 > "$OUT/android-$API-jurnal.txt" 2>&1
exit $FAIL
