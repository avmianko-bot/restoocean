# RestoOcean — Casier · Bucătărie (Supabase)

Două aplicații: **Casier** (program Windows) și **Bucătărie** (tabletă / telefon Android).

Monorepo: `packages/core` (domain, i18n ro/sk/zh-CN, services/supabase, tema și piesele comune ale ecranelor, Setări, conectare) +
`apps/cashier` (Electron `.exe`, doar Windows, în fereastră nativă, fără Edge), `apps/kitchen` (APK Android).

Backend-ul (tabele `ro_`, funcții, RLS, Realtime, bucket-uri `ro-media` și `ro-releases`) este deja aplicat în proiectul Supabase.
URL-ul și cheia publică sunt deja în `apps/*/.env` (cheia „publishable” este publică prin design; securitatea e în RLS).

## 0. O singură setare în panoul Supabase (nu se poate face din cod)
**Authentication → Sign In / Providers → „Allow anonymous sign-ins” = ON.** Dispozitivele se autentifică anonim, iar codul QR le leagă de restaurant.
Pe planul gratuit Supabase, proiectul se oprește singur după vreo 7 zile fără activitate (apare „Failed to fetch”): îl repornești din panou (Restore project). Ca să nu se mai întâmple, workflow-ul „Server mereu pornit” (`.github/workflows/server-pornit.yml`, pe ramura `main`) îi pune câteva întrebări de trei ori pe zi.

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
Permisiunile din `AndroidManifest.xml` (camera pentru codul QR, instalarea actualizărilor), ecranul complet (`MainActivity.java`) și fondul ferestrei (`styles.xml`) le pune `scripts/patch-manifest.mjs`, după `cap add android`.
Aplicația cere „Android System WebView” 84 sau mai nou (Magazin Play îl actualizează singur). Pe unul mai vechi arată `apps/kitchen/public/webview.html`, cu ce trebuie actualizat.
Bucătărie: instalează `RestoOcean-Bucatarie.apk` pe 2, 3 sau mai multe tablete; fiecare se conectează separat, scanând un cod QR.

## 5. Prima pornire (conectare)
Nu există conturi cu nume și parolă: totul se conectează cu **cod QR** sau cu un cod scris (valabil 10 minute, de unică folosință).
1. Pornești **Casier** (Windows) și alegi **„Restaurant nou”** → scrii numele restaurantului.
2. În **Casier → Bucătari → „Adaugă bucătar”**: scrii numele (sau lași „Bucătar 1”) și apare pe loc codul QR. Pe tabletă deschizi **Bucătărie** și apeși **„Scanează codul QR de la Casier”**; când se conectează, Casierul afișează „Tableta s-a conectat!”. Dacă camera nu merge: „Camera nu merge? Scrie codul”. Tableta se poate conecta și mai târziu, cu „Conectează tabletă”.
3. Un al doilea Casier (alt calculator): în Casier → Bucătari → „Alt Casier” apare un cod; pe celălalt calculator, la prima pornire alegi **„Am deja restaurant”** și scrii codul.
4. În **Casier → Produse & stoc**: scrii **codul** (unic, cifre și litere, cel mult 8 semne, de exemplu `12` sau `12A`; se propune singur), **numele** (în limba ta; celelalte două se traduc automat) și **câte porții ai** (gol = nu se numără), cu Enter după fiecare. Creionul schimbă orice la un produs; categoria, timpul de preparare și pragul de anunț sunt la „Mai multe opțiuni”. Categoriile sunt la „Categorii”. Salvarea ajunge imediat pe toate tabletele (Realtime). Nu există materie primă și ingrediente: la „Gata” scade direct numărul de porții al produsului.
5. În **Casier → Etichete**: scrii codul și numele a ceea ce se poate scoate sau adăuga, de exemplu `30` și „ceapă” (vezi secțiunea 7).
6. Dacă un dispozitiv a fost conectat greșit (de ex. un cod de Casier scanat în Bucătărie), aplicația arată „Dispozitiv conectat greșit” cu butonul „Conectează din nou”.

**Delogare** (la Casier jos în meniu, pe tabletă sus, în colț):
- pe **tabletă** apare lista bucătarilor; o atingere pune alt bucătar, fără cod QR;
- în **Casier** restaurantul rămâne în lista calculatorului, iar tu intri înapoi cu o apăsare sau adaugi alt restaurant („Restaurant nou” / „Am deja restaurant”).

**Numele restaurantului** se schimbă din Casier, cu creionul de lângă el sau din Setări › Restaurantul.

Conturile vechi cu nume și parolă (tabelul `ro_logins`, funcția `ro_login`) nu mai sunt folosite de aplicații; rămân în baza de date până le ștergi tu din Supabase.

## 6. Actualizări
De la versiunea 2.0.0 aplicațiile se actualizează dintr-un buton. Caută singure ultima versiune publicată la [Releases](https://github.com/avmianko-bot/restoocean/releases/latest) și arată sus **„Versiunea X e gata de instalat”**:
- **Casier**: „Actualizează” descarcă noul program de instalare, îi verifică amprenta SHA-256, îl instalează peste cel vechi și pornește din nou. Nu trebuie făcut nimic altceva.
- **Bucătărie**: „Actualizează” descarcă aplicația, apoi Android mai cere o apăsare pe „Actualizează”. Prima dată Android poate cere voie: „Permite din această sursă”.
- O tabletă mai veche de 2.0.0 nu are butonul: Casierul arată un cod QR cu aplicația nouă („Cum o actualizez”).

**Cum publici o versiune nouă**
1. Crește `version` în `apps/cashier/package.json` și `apps/kitchen/package.json`; de acolo vin versiunea din aplicații, a installer-ului și a APK-ului. Scrie noutățile în `packages/core/src/changelog.ts`, apoi `node scripts/gen-store.mjs`.
2. Rulezi manual workflow-ul **Build RestoOcean**. Construiește ambele aplicații, probează pe Windows butonul de actualizare și lasă fișierele într-o versiune privată (draft), cu textul din `store/noutati.md`.
   Casierul e încercat pe câte un Windows nou: butonul „Actualizează” (la o versiune mai mare și de la cea publicată la cea de acum) și programul de instalare, pornit de câte 40 de ori pe patru calculatoare. Cu numărul unei rulări scris la „rulare” nu mai construiește nimic: ia fișierele făcute atunci, le probează și face versiunea privată.
   Cu „Doar proba pe Android” bifat construiește numai aplicația de tabletă și o pornește pe două tablete Android virtuale (Android 10 și 14): verifică ecranul complet și lasă capturi de ecran, și în jurnalul rulării.
3. La **Releases** deschizi versiunea privată (creionul) și apeși **Publish release**. Până atunci nu o vede nimeni. În cel mult 3 ore, aplicațiile deschise o găsesc singure; la o pornire nouă, imediat.

APK-ul trebuie semnat mereu cu aceeași cheie (secretele `ANDROID_KEYSTORE_B64` și `ANDROID_KEYSTORE_PASSWORD`), altfel Android nu îl instalează peste cel vechi. Tabelul `ro_releases` și bucket-ul `ro-releases` au rămas de la o variantă mai veche și nu mai sunt folosite.

**Copia de siguranță** (produse, etichete, bucătari, categorii, setări) se face singură și se găsește în **Casier → Setări → Copie de siguranță**.

## 7. Cum merg numărul comenzii (1–19), codurile și bucătarii
**Comandă nouă** se completează doar din tastatură: **Nr. comandă ⏎**, apoi **Cod comandă ⏎ Cantitate ⏎** pentru fiecare produs. Când nu mai e nimic de adăugat, **⏎** pe codul gol trimite toată comanda. Dacă ai mai mulți bucătari, duce întâi la **Bucătar**, iar **⏎** acolo trimite.
- **Nr. comandă**: dacă nu scrii nimic, se folosește următorul număr liber. Dacă numărul e la o comandă încă în lucru, produsele se **adaugă** la ea; dacă e la una gata de servit, aceea se închide singură și numărul se refolosește.
- **La pachet**: litera **O** (sau cifra **0**), scrisă singură la cod ori lipită de codul produsului (`12O`, `12O-30`). Merge și butonul „La pachet”, de lângă numărul comenzii. Comanda întreagă primește o margine roșie și banda „LA PACHET”, în Casier și pe tabletă. Un produs nu poate avea codul O sau 0.
- **Cod comandă**: codul produsului. Același cod scris de două ori se adună. Produsele se pot adăuga și cu o atingere; creionul de pe produs deschide opțiunile (porții, etichete, mențiune).
- **Variante**: litera de după cod adaugă alt produs pe același rând: `12E` = produsul 12 împreună cu produsul E. E trebuie să fie și el în listă, cu un cod format doar din litere.
- **Etichete**: după codul produsului, minus și codul etichetei înseamnă „fără”, iar plus înseamnă „în plus”: `12-30` = produsul 12 „FĂRĂ CEAPĂ”, `12+30` = produsul 12 „+ CEAPĂ”. Merg mai multe odată (`12-30+31`). Un `-30` sau `+30` scris singur se pune pe ultimul produs din comandă. Bucătarul le vede lângă numele produsului, în limba lui: „fără” pe alb, „+” pe verde.
- **Cantitate**: câte porții (cel mult 99); goală înseamnă una. Dacă sunt mai multe decât în stoc, scrie dedesubt câte mai sunt, dar comanda se poate trimite.
- **Bucătar** (caseta apare doar când sunt cel puțin doi): numărul lui (1, 2, 3) sau numele. Dacă nu scrii nimic, produsul merge la bucătarul lui; un produs fără bucătar ține minte la cine a mers prima dată. Săgeata de lângă numele bucătarului, în listă, trimite doar acel produs la altcineva.
- Backspace pe o casetă goală se întoarce la cea dinainte, Esc o golește. Pe tastatura numerică merg și „*” (sare la cantitate), „-” și „+” (etichete). „Corectează” ia înapoi ultima comandă, cât timp bucătarul nu a terminat nimic din ea.
- **Fără internet** comanda așteaptă la „Comenzi” și pleacă singură când revine legătura.

**Bucătarii** se adaugă, se redenumesc și se șterg din **Casier → Bucătari** (în baza de date sunt rândurile din `ro_stations`). La ștergere alegi cine îi preia produsele și comenzile în lucru; ce a gătit rămâne în Istoric, iar tableta lui cere singură alt cod QR.
Fiecare tabletă vede produsele în limba ei (ex. bucătarul în chineză, casierul în slovacă) din numele salvate la produs; limbile lipsă se traduc automat la salvare (serviciu online gratuit, doar numele pleacă pe internet; traducerea se poate corecta din creion).
Numărul maxim al comenzilor (implicit 19) se schimbă în Casier → Bucătari → „Numere de comandă”. Fiecare bucătar primește doar produsele lui, cu același număr mare `#N`, plus starea celorlalți bucătari. La Casier fiecare bucătar are culoarea lui (se schimbă din „Editează”, pe fiecare calculator), iar comenzile stau în două părți: „Terminate”, cu „Gata de servit” pe ele, și „În lucru în bucătărie”, unde fiecare produs terminat primește pe loc „Gata”. Pe tabletă încap 6 comenzi pe ecran, în cartele egale: scrisul se micșorează singur doar la o comandă lungă, cât e nevoie. Câte comenzi se arată cel mult (3–9) se alege la fiecare bucătar, din „Editează”. La Casier, pentru și mai mult loc, „Strânge bara” lasă din meniu doar pictogramele. Tableta merge pe orizontală și pe vertical, cu barele Android ascunse: ora e sus, iar barele apar dacă tragi cu degetul de sus în jos (se poate opri din Setări › Afișaj › „Ecran complet”). O comandă nouă are banda „COMANDĂ NOUĂ” și sună până este atinsă, iar sus stă totalul de gătit din fiecare produs. „Gata” scade stocul (din greșeală? se anulează 10 secunde din notificare, apoi din „Ultimele terminate”); când toți bucătarii sunt gata, la Casier sună „Gata de servit” până apeși pe anunț (se poate opri din Setări › Sunete).

**Cum se închide o comandă terminată**: cu „Servită”, de pe comandă sau din anunț (zece secunde se poate anula), ori singură, după 30 de minute (Setări › Comenzi, unde se poate și opri). Minutele se numără de când a fost gata toată. O comandă anulată la Casier rămâne pe tabletă, tăiată, până apasă bucătarul „Am înțeles”; una corectată vine cu „Comandă corectată”.

**„S-a terminat”** oprește un produs, de la Casier sau de pe tabletă. A doua zi, după ora 4 dimineața, Casierul întreabă dacă îl ai din nou.
