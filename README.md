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
2. În **Casier → Bucătari → „Adaugă bucătar”**: scrii numele (sau lași „Bucătar 1”) și apare pe loc codul QR. Pe tabletă deschizi **Bucătărie** și apeși **„Scanează codul QR de la Casier”**; când se conectează, Casierul afișează „Tableta s-a conectat!”. Dacă camera nu merge: „Camera nu merge? Scrie codul”. Tableta se poate conecta și mai târziu, cu „Conectează tabletă”.
3. Un al doilea Casier (alt calculator): în Casier → Bucătari → „Alt Casier” apare un cod; pe celălalt calculator, la prima pornire alegi **„Am deja restaurant”** și scrii codul.
4. În **Casier → Produse & stoc**: scrii **codul** (unic, cifre și litere, cel mult 8 semne, de exemplu `12` sau `12A`; se propune singur), **numele** (în limba ta; celelalte două se traduc automat) și **câte porții ai** (gol = nu se numără), cu Enter după fiecare. Creionul schimbă orice la un produs; categoria, timpul de preparare și pragul de anunț sunt la „Mai multe opțiuni”. Categoriile sunt la „Categorii”. Salvarea ajunge imediat pe toate tabletele (Realtime). Nu există materie primă și ingrediente: la „Gata” scade direct numărul de porții al produsului.
5. În **Casier → Etichete**: scrii codul și numele a ceea ce se poate scoate sau adăuga, de exemplu `30` și „ceapă” (vezi secțiunea 7).
6. Dacă un dispozitiv a fost conectat greșit (de ex. un cod de Casier scanat în Bucătărie), aplicația arată „Dispozitiv conectat greșit” cu butonul „Conectează din nou”.

Conturile vechi cu nume și parolă (tabelul `ro_logins`, funcția `ro_login`) nu mai sunt folosite de aplicații; rămân în baza de date până le ștergi tu din Supabase.

## 6. Actualizări
- **Casier**: instalezi noul `RestoOcean-Casier-Setup-<versiune>.exe` peste cel vechi.
- **Bucătărie**: instalezi noul `RestoOcean-Bucatarie.apk` pe fiecare tabletă.
- Pe tabletă, **Setări → Actualizări** (*Manual* sau *Automat*) funcționează doar dacă există o versiune înregistrată în tabelul `ro_releases`. Publicarea prin ZIP din Consola PC a fost scoasă odată cu Consola (nicio versiune nu fusese publicată vreodată).
- Înainte de fiecare versiune nouă: crește `version` în `apps/cashier/package.json` și `apps/kitchen/package.json`. De acolo vin și versiunea afișată în aplicații, și cea a installer-ului și a APK-ului.
- Copiile de siguranță ale setărilor se văd în **Casier → Bucătari → Backup-uri**.

## 7. Cum merg numărul comenzii (1–19), codurile și bucătarii
**Comandă nouă** se completează doar din tastatură: **Nr. comandă ⏎**, apoi **Cod comandă ⏎ Cantitate ⏎** pentru fiecare produs. Când nu mai e nimic de adăugat, **⏎** pe codul gol duce la **Bucătar**, iar **⏎** acolo trimite toată comanda.
- **Nr. comandă**: dacă nu scrii nimic, se folosește următorul număr liber. Dacă numărul e la o comandă gata de servit, aceea se închide singură și numărul se refolosește.
- **Cod comandă**: codul produsului. Același cod scris de două ori se adună. Produsele se pot adăuga și cu o atingere; creionul de pe produs deschide opțiunile (porții, etichete, mențiune).
- **Etichete**: după codul produsului, minus și codul etichetei înseamnă „fără”, iar plus înseamnă „în plus”: `12-30` = produsul 12 „FĂRĂ CEAPĂ”, `12+30` = produsul 12 „+ CEAPĂ”. Merg mai multe odată (`12-30+31`). Un `-30` sau `+30` scris singur se pune pe ultimul produs din comandă. Bucătarul le vede pe alb, lângă numele produsului, în limba lui.
- **Cantitate**: câte porții (cel mult 99); goală înseamnă una. Dacă sunt mai multe decât în stoc, scrie dedesubt câte mai sunt, dar comanda se poate trimite.
- **Bucătar**: numărul lui (1, 2, 3) sau numele. Dacă nu scrii nimic, produsul merge la bucătarul lui; un produs fără bucătar ține minte la cine a mers prima dată. Săgeata de lângă numele bucătarului, în listă, trimite doar acel produs la altcineva.
- Backspace pe o casetă goală se întoarce la cea dinainte, Esc o golește. Pe tastatura numerică merg și „*” (sare la cantitate), „-” și „+” (etichete). „Corectează” ia înapoi ultima comandă, cât timp bucătarul nu a terminat nimic din ea.

**Bucătarii** se adaugă, se redenumesc și se șterg din **Casier → Bucătari** (în baza de date sunt rândurile din `ro_stations`). La ștergere alegi cine îi preia produsele și comenzile în lucru; ce a gătit rămâne în Istoric, iar tableta lui cere singură alt cod QR.
Fiecare tabletă vede produsele în limba ei (ex. bucătarul în chineză, casierul în slovacă) din numele salvate la produs; limbile lipsă se traduc automat la salvare (serviciu online gratuit, doar numele pleacă pe internet; traducerea se poate corecta din creion).
Numărul maxim al comenzilor (implicit 19) se schimbă în Casier → Bucătari → „Numere de comandă”. Fiecare bucătar primește doar produsele lui, cu același număr mare `#N`, plus starea celorlalți bucătari. Pe tabletă încap 6 comenzi pe ecran: scrisul se micșorează singur doar cât e nevoie. Câte comenzi se arată cel mult (3–9) se alege la fiecare bucătar, din „Editează”. Pentru și mai mult loc, „Strânge bara” lasă din meniu doar pictogramele, în ambele aplicații. Tableta merge pe orizontală și pe vertical. „Gata” scade stocul (din greșeală? se anulează 10 secunde din notificare); când toți bucătarii sunt gata, Casierul vede „Gata de servit” și închide comanda cu „Servită”.
