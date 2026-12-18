# RestoOcean — Casier · Bucătărie · Consolă PC (Supabase)

Monorepo: `packages/core` (domain, i18n ro/sk/zh-CN, services/supabase, tema Ocean Glass, Setări, împerechere) +
`apps/cashier` (Electron `.exe`, doar Windows), `apps/kitchen` (APK Android), `apps/console` (Electron `.exe`); programele Windows rulează în fereastră nativă, fără Edge.

Backend-ul (20 tabele `ro_`, funcții, RLS, Realtime, bucket-uri `ro-media` și `ro-releases`) este deja aplicat în proiectul Supabase.
URL-ul și cheia publică sunt deja în `apps/*/.env` (cheia „publishable” este publică prin design; securitatea e în RLS).

## 0. O singură setare în panoul Supabase (nu se poate face din cod)
**Authentication → Sign In / Providers → „Allow anonymous sign-ins” = ON.** Tabletele se autentifică anonim, iar codul QR le leagă de restaurant.

## 1. Cerințe pe calculatorul tău Windows
- Node.js 24 LTS sau mai nou (cerut de Capacitor 9), Git opțional
- Pentru APK-ul Bucătăriei: Android Studio (include SDK) + JDK 21; variabila `ANDROID_HOME` setată
- Pentru `.exe`: nimic în plus (electron-builder descarcă NSIS)

```
npm install
npm run typecheck
```

## 2. Rulare locală (dezvoltare)
```
npm run dev:console     # fereastra Electron nativă
npm run dev:cashier:desktop  # Casier în fereastra Electron nativă
npm run dev:cashier     # în browser, doar pentru test (http://localhost:5171)
npm run dev:kitchen     # http://localhost:5172
```

## 3. Construire installer `.exe` (Windows)
```
npm run exe:console
npm run exe:cashier
```
Rezultat: `apps/console/release/RestoOcean-Consola-Setup-<versiune>.exe` și `apps/cashier/release/RestoOcean-Casier-Setup-<versiune>.exe` (NSIS, aplicații desktop native Electron). Noul Setup se instalează peste cel vechi.

## 4. Construire `.apk` (doar Bucătărie)
```
npm run apk:kitchen     # -> release/RestoOcean-Bucatarie.apk
```
**Casierul nu mai are APK**: rulează doar ca program Windows (`RestoOcean-Casier-Setup-<versiune>.exe`, vezi secțiunea 3). Consola la fel.
Prima rulare adaugă platforma Android (`cap add android`). Pe tabletă: permite „Instalare din surse necunoscute”.
Pentru `AndroidManifest.xml` adaugă (o singură dată, după `cap add android`): `<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES"/>`
(necesar ca actualizările APK din Setări → Actualizări să poată porni instalatorul) și `<uses-permission android:name="android.permission.CAMERA"/>`.
Bucătărie: instalează `RestoOcean-Bucatarie.apk` pe 2, 3 sau mai multe tablete; fiecare se împerechează separat.

## 5. Prima pornire (împerechere)
1. Pornești **Consola PC** → „Creează restaurantul” (rol admin). Sau pornești **Casier** → „Creează restaurantul”.
2. În **Casier → Stații & tablete → „Cod nou pentru o tabletă”** apare un cod QR (+ cod text, valabil 10 minute). Pe tableta de bucătărie: scanezi QR-ul sau scrii codul, dai numele stației (ex. „Bucătar”).
3. Pentru Consola PC pe un restaurant existent: în Casier apasă „Consolă” (cod cu rol admin) și introdu-l în Consolă la „Am un cod”.
4. În Casier: Meniu & poze → ingrediente, categorii, extra, preparate (**cod produs** unic 1–9999, nume în 3 limbi obligatoriu — le scrii în limba ta și celelalte se traduc automat —, poză opțională, stație, timp). Salvarea ajunge imediat pe toate tabletele (Realtime).

## 6. Actualizări prin ZIP (Consola PC → Actualizări)
ZIP-ul conține `manifest.json` și `.apk`-ul:
```json
{ "app": "kitchen", "version": "1.0.1", "notes": "Ce s-a schimbat", "apk": "RestoOcean-Bucatarie.apk" }
```
(`app` = `kitchen`; Casierul și Consola, fiind programe Windows, se actualizează cu noul Setup `.exe`.) Tragi ZIP-ul în fereastră → verificare (sha256) → alegi tabletele → „Publică”.
Pe tabletă, **Setări → Actualizări**: *Manual* (notificare, instalezi când vrei) sau *Automat* (se descarcă singur; instalarea cere o atingere — cerință Android, în afară de modul kiosk/device owner).
Înainte de fiecare APK nou: crește `APP_VERSION` în `apps/<app>/src/App.tsx` și `versionCode`/`versionName` în `android/app/build.gradle`.

## 7. Cum merge numărul comenzii (1–30), codurile și stațiile
**Comandă rapidă de la tastatură** (Casier → Comandă nouă): tastezi **nr. comandă (1–30) → cod produs → cantitate → Enter**; linia se adaugă în listă și cursorul revine pe cod pentru următorul produs. Trece singur la pasul următor când cifrele nu mai pot continua (altfel Enter sau Spațiu; Backspace pe câmp gol revine). Când lista e gata: **Enter pe codul gol, de două ori**, sau butonul „Trimite în bucătărie”. Dacă nu tastezi numărul, se folosește primul număr liber; poți alege și din butoanele cu preparate (cu opțiuni: fără ingrediente, extra, mențiune).
Fiecare tabletă vede preparatele în limba ei (ex. bucătarul în chineză, casierul în slovacă) din numele salvate în meniu; limbile lipsă se traduc automat la salvare (serviciu online gratuit, doar numele pleacă pe internet; traducerea se poate corecta în meniu).
Numărul maxim al comenzilor (implicit 30, reglabil în Consolă → Stații și praguri) se reia: casierul trimite comanda cu numărul tastat sau cu numărul liber următor. Fiecare stație primește doar preparatele ei, cu același număr mare `#N`, plus starea celorlalte stații. Până la 9 comenzi vizibile pe stație (reglabil 3–9). „Gata” pe o comandă scade stocul; când toate stațiile sunt gata, Casierul vede „Completă – de servit”.
