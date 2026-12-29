#!/bin/bash
# Pornește aplicația Bucătărie (.apk) pe o tabletă Android virtuală și verifică ecranul complet:
# la pornire barele Android sunt ascunse; trase cu degetul apar peste aplicație și dispar singure; la întoarcerea în aplicație sunt tot ascunse.
# Folosire: proba-android.sh <fișier.apk> <dosar pentru capturi> <versiunea de Android, ca API: 29, 34…>. Tableta virtuală nu are internet, ca proba să nu ajungă la baza de date.
set -uo pipefail
APK=$1; OUT=$2; API=${3:-34}; PKG=com.restoocean.bucatarie; PY="python3 $(dirname "$0")/proba-android-capturi.py"; mkdir -p "$OUT"
SDK=${ANDROID_HOME:-/usr/local/lib/android/sdk}; export PATH="$SDK/cmdline-tools/latest/bin:$SDK/platform-tools:$SDK/emulator:$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"   # același dosar și pentru avdmanager, și pentru emulator
IMG="system-images;android-$API;google_apis;x86_64"
{ yes 2> /dev/null || true; } | sdkmanager --install platform-tools emulator "$IMG" > "$OUT/sdk.txt" 2>&1 || { echo "✗ nu se instalează Android-ul virtual"; tr '\r' '\n' < "$OUT/sdk.txt" | grep -v '%' | tail -8; exit 1; }
AVD=(avdmanager create avd -n tableta -k "$IMG" --force)
echo no | "${AVD[@]}" -d "10.1in WXGA (Tablet)" > "$OUT/avd.txt" 2>&1 || echo no | "${AVD[@]}" -d pixel_tablet >> "$OUT/avd.txt" 2>&1 || { echo "✗ nu se face tableta virtuală"; tail -8 "$OUT/avd.txt"; exit 1; }
emulator -avd tableta -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -camera-back none -memory 3072 > "$OUT/emulator.txt" 2>&1 &
EMU=$!; trap 'kill $EMU 2> /dev/null' EXIT
timeout 180 adb wait-for-device || { echo "✗ tableta virtuală nu pornește"; tail -12 "$OUT/emulator.txt"; exit 1; }
for _ in $(seq 100); do [ "$(adb shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done
adb shell svc wifi disable; adb shell svc data disable; adb shell settings put global window_animation_scale 0; adb shell settings put global transition_animation_scale 0
adb shell wm dismiss-keyguard; sleep 5

FAIL=0
poza() { adb exec-out screencap > "$OUT/$1.raw"; $PY mica "$OUT/$1.raw" "$OUT/android-$API-$1.jpg"; }   # pixelii bruți, pentru comparat, și o imagine mică, de privit
# ce bare crede Android că se văd acum: „sus”, „jos”, ambele, sau „-”
bare() { adb shell dumpsys window 2> /dev/null | tr -d '\r' > "$OUT/android-$API-ferestre.txt"; $PY bare "$OUT/android-$API-ferestre.txt"; }
spune() { if [ "$1" = da ]; then echo "✓ $2"; else echo "✗ $2 ($3)"; FAIL=1; fi; }
ascunse() { local acum; acum=$(bare); spune "$([ "$acum" = - ] && echo da)" "$1" "se văd: $acum"; }
# marginile ecranului (sus și jos, cât barele Android) față de o altă captură: „schimbat” sau „la fel”
margini() { local r; r=$($PY margini "$OUT/$1.raw" "$OUT/$2.raw" "$DP"); spune "$([ "${r%% *}" = "$3" ] && echo da)" "$4 (${r#* })" "marginile: $r"; }

SIZE=$(adb shell wm size | tr -d '\r' | sed -n 's/.*size: //p' | tail -1); DPI=$(adb shell wm density | tr -d '\r' | sed 's/.*: //' | tail -1); DP=$(( 24 * ${DPI:-160} / 160 ))
WV=$(adb shell dumpsys package com.google.android.webview | tr -d '\r' | sed -n 's/.*versionName=//p' | head -1); echo "Android API $API, ecran $SIZE, densitate $DPI, WebView $WV"
# textul de pe ecran, citit ca pentru un cititor de ecran
scrie() { local t; for _ in 1 2 3; do adb shell uiautomator dump /sdcard/ecran.xml > /dev/null 2>&1; t=$(adb shell cat /sdcard/ecran.xml 2> /dev/null | tr -d '\r' | grep -oE 'text="[^"]+"' | cut -d'"' -f2 | paste -sd'|'); [[ $t == *"$1"* ]] && break; sleep 2; done; spune "$([[ $t == *"$1"* ]] && echo da)" "$2" "pe ecran: ${t:0:200}"; }
adb install -g "$APK" > /dev/null || { echo "✗ nu se instalează"; exit 1; }
echo "înainte de pornire se văd: $(bare)"; poza 0-inainte
porneste() { adb shell am start -W -n $PKG/.MainActivity > /dev/null; sleep "$1"; }
porneste 14; poza 1-prima-pornire; ascunse "la prima pornire barele Android sunt ascunse"
# mesajul Android „ecran complet, trage de sus ca să ieși” apare o singură dată: îl trec ca citit și pornesc iar
adb shell settings put secure immersive_mode_confirmations confirmed; adb shell am force-stop $PKG; porneste 10; poza 2-pornit; ascunse "la a doua pornire barele sunt ascunse"
if [ "${WV%%.*}" -ge 84 ]; then scrie Conectare "aplicația a pornit: se vede ecranul de conectare"; else scrie "Android System WebView" "WebView $WV e prea vechi, iar tableta spune ce trebuie actualizat"; fi
grep -E 'InsetsSource|mRequestedVisibleTypes|mPolicyVisibility=false' "$OUT/android-$API-ferestre.txt" | sed 's/^ *//' | sort -u | head -8
W=$(adb shell dumpsys window displays | tr -d '\r' | grep -oE 'cur=[0-9]+x[0-9]+' | head -1 | cut -d= -f2); X=$(( ${W%x*} / 2 )); H=${W#*x}
adb shell input swipe $X 1 $X $((H / 3)) 250; sleep 1; poza 3-tras-de-sus; margini 2-pornit 3-tras-de-sus schimbat "trase cu degetul de sus, barele apar peste aplicație"
sleep 8; poza 4-dupa; margini 2-pornit 4-dupa fel "după câteva secunde dispar singure"; ascunse "și Android le știe ascunse"
adb shell input keyevent KEYCODE_HOME; sleep 3; echo "în afara aplicației se văd: $(bare)"; porneste 5; poza 5-intors; margini 2-pornit 5-intors fel "la întoarcerea în aplicație marginile sunt ale aplicației"; ascunse "la întoarcerea în aplicație barele sunt ascunse"
# tabletele cu cameră în ecran: Android lasă o margine lângă ea, care trebuie să fie de culoarea aplicației
TAIE=com.android.internal.display.cutout.emulation.tall; adb shell cmd overlay enable $TAIE; sleep 5; poza 6-camera-in-ecran; F=$($PY fond "$OUT/6-camera-in-ecran.raw" "$DP"); spune "$([ "${F% *}" = închis ] && echo da)" "marginea de lângă cameră are culoarea aplicației" "fond $F"; adb shell cmd overlay disable $TAIE; sleep 4
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; adb emu rotate > /dev/null 2>&1; sleep 6; poza 7-rotit; ascunse "și cu tableta întoarsă"
adb shell pidof $PKG > /dev/null && echo "✓ aplicația merge în continuare" || { echo "✗ aplicația s-a închis"; adb logcat -d -t 200 AndroidRuntime:E '*:S'; FAIL=1; }
adb logcat -d -t 400 > "$OUT/android-$API-jurnal.txt" 2>&1; rm -f "$OUT"/*.raw
# imaginile mici, și în jurnalul rulării: de privit fără să descarci nimic
echo "::group::Capturi (JPEG în base64)"; for f in "$OUT"/android-"$API"-*.jpg; do echo "INCEPUT $(basename "$f")"; base64 -w 160 "$f"; echo "SFARSIT"; done; echo "::endgroup::"
exit $FAIL
