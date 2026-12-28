# RestoOcean — Casier · Bucătărie (Supabase)

Două aplicații: **Casier** (program Windows) și **Bucătărie** (tabletă / telefon Android).

Monorepo: `packages/core` (domain, i18n ro/sk/zh-CN, services/supabase, tema Ocean Glass, Setări, conectare) +
`apps/cashier` (Electron `.exe`, doar Windows, în fereastră nativă, fără Edge), `apps/kitchen` (APK Android).

Backend-ul (tabele `ro_`, funcții, RLS, Realtime, bucket-uri `ro-media` și `ro-releases`) este deja aplicat în proiectul Supabase.
URL-ul și cheia publică sunt deja în `apps/*/.env` (cheia „publishable” este publică prin design; securitatea e în RLS).

## 0. O singură setare în panoul Supabase (nu se poate face din cod)
**Authentication → Sign In / Providers → „Allow anonymous sign-ins” = ON.** Dispozitivele se autentifică anonim, iar codul QR le leagă de restaurant.
Pe planul gratuit Supabase, proiectul se oprește singur după o perioadă fără activitate (apare „Failed to fetch”): îl repornești din panou (Restore project).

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
npm run dev:cashier:desktop  # Casier în fereastra Electron nativă
npm run dev:cashier     # în browser, doar pentru test (http://localhost:5171)
npm run dev:kitchen     # http://localhost:5172
```

## 3. Construire installer `.exe` (Windows)
```
npm run exe:cashier
```
Rezultat: `apps/cashier/release/RestoOcean-Casier-Setup-<versiune>.exe` (NSIS, aplicație desktop nativă Electron). Noul Setup se instalează peste cel vechi.

## 4. Construire `.apk` (doar Bucătărie)
```
npm run apk:kitchen     # -> release/RestoOcean-Bucatarie.apk
```
**Casierul nu are APK**: rulează doar ca program Windows (`RestoOcean-Casier-Setup-<versiune>.exe`, vezi secțiunea 3).
Prima rulare adaugă platforma Android (`cap add android`). Pe tabletă: permite „Instalare din surse necunoscute”.
Pentru `AndroidManifest.xml` adaugă (o singură dată, după `cap add android`): `<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES"/>`
(necesar ca actualizările APK din Setări → Actualizări să poată porni instalatorul) și `<uses-permission android:name="android.permission.CAMERA"/>` (necesar pentru scanarea codului QR).
Bucătărie: instalează `RestoOcean-Bucatarie.apk` pe 2, 3 sau mai multe tablete; fiecare se conectează separat, scanând un cod QR.

## 5. Prima pornire (conectare)
Nu există conturi cu nume și parolă: totul se conectează cu **cod QR** sau cu un cod scris (valabil 10 minute, de unică folosință).
1. Pornești **Casier** (Windows) și alegi **„Restaurant nou”** → scrii numele restaurantului.
2. În **Casier → Stații & tablete → „Adaugă tabletă de bucătărie”**: alegi stația tabletei (sau creezi una nouă și bifezi preparatele ei) și apare pe loc codul QR. Pe tabletă deschizi **Bucătărie** și apeși **„Scanează codul QR”**; când se conectează, Casierul afișează „Tableta s-a conectat!”. Dacă camera nu merge: „Camera nu merge? Scrie codul”.
3. Un al doilea Casier (alt calculator): în Casier → Stații & tablete → „Alt Casier” apare un cod; pe celălalt calculator, la prima pornire alegi **„Am deja restaurant”** și scrii codul.
4. În Casier: Meniu & poze → preparate (**cod produs** unic 1–9999, nume în 3 limbi — îl scrii în limba ta și celelalte se traduc automat —, poză opțională și **„Se trimite către”**, adică stația care îl face), ingrediente, categorii, extra. Salvarea ajunge imediat pe toate tabletele (Realtime). „Salvează și adaugă altul” ține formularul deschis pentru preparatul următor.
5. Dacă un dispozitiv a fost conectat greșit (de ex. un cod de Casier scanat în Bucătărie), aplicația arată „Dispozitiv conectat greșit” cu butonul „Conectează din nou”.

Conturile vechi cu nume și parolă (tabelul `ro_logins`, funcția `ro_login`) nu mai sunt folosite de aplicații; rămân în baza de date până le ștergi tu din Supabase.

## 6. Actualizări
- **Casier**: instalezi noul `RestoOcean-Casier-Setup-<versiune>.exe` peste cel vechi.
- **Bucătărie**: instalezi noul `RestoOcean-Bucatarie.apk` pe fiecare tabletă.
- Pe tabletă, **Setări → Actualizări** (*Manual* sau *Automat*) funcționează doar dacă există o versiune înregistrată în tabelul `ro_releases`. Publicarea prin ZIP din Consola PC a fost scoasă odată cu Consola (nicio versiune nu fusese publicată vreodată).
- Înainte de fiecare APK nou: crește `APP_VERSION` în `apps/<app>/src/App.tsx` și `versionCode`/`versionName` în `android/app/build.gradle`.
- Copiile de siguranță ale setărilor se văd în **Casier → Stații & tablete → Backup-uri**.

## 7. Cum merge numărul comenzii (1–19), codurile și stațiile
**Comandă rapidă de la tastatură** (Casier → Comandă nouă): tastezi **nr. comandă (1–19) → cod produs → cantitate → Enter**; linia se adaugă în listă și cursorul revine pe cod pentru următorul produs. Trece singur la pasul următor când cifrele nu mai pot continua (altfel Enter sau Spațiu; Backspace pe câmp gol revine). Când lista e gata: **Enter pe codul gol, de două ori**, sau butonul „Trimite în bucătărie”. Dacă nu tastezi numărul, se folosește primul număr liber; poți alege și din butoanele cu preparate (cu opțiuni: fără ingrediente, extra, mențiune).
**„Către cine”** se vede mereu: fiecare linie arată stația către care pleacă. Dacă un preparat nu are încă stație, Casierul îți cere să alegi una (o dată; apoi o ține minte pentru acel preparat), iar comanda nu pleacă fără destinatar. După trimitere rămâi pe ecranul „Comandă nouă”, gata pentru următoarea.
Fiecare tabletă vede preparatele în limba ei (ex. bucătarul în chineză, casierul în slovacă) din numele salvate în meniu; limbile lipsă se traduc automat la salvare (serviciu online gratuit, doar numele pleacă pe internet; traducerea se poate corecta în meniu).
Numărul maxim al comenzilor (implicit 19, reglabil în Casier → Stații & tablete → „Numere de comandă”) se reia: casierul trimite comanda cu numărul tastat sau cu numărul liber următor. Fiecare stație primește doar preparatele ei, cu același număr mare `#N`, plus starea celorlalte stații. Până la 9 comenzi vizibile pe stație (reglabil 3–9). „Gata” pe o comandă scade stocul; când toate stațiile sunt gata, Casierul vede „Completă – de servit”.
