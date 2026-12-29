# Istoric versiuni

## 3.3.0 (2026-12-29) – anunțuri care nu se pierd, comenzi terminate care se închid singure
- **Casier › „Gata de servit”** (`ReadyNotice.tsx`, `useReady.ts`): un singur anunț cu toate comenzile abia terminate, cu „Servită” la fiecare. Stă în meniul din stânga, la locul lui, pe orice ecran al programului. Sună din 6 în 6 secunde până apeși pe el ori, cu fereastra ascunsă, pe notificarea Windows (Setări › Sunete). O comandă servită sau luată înapoi de bucătar pleacă singură din anunț. La pornire se anunță doar ce s-a terminat de curând, nu și ce a rămas de aseară.
- **Casier › „Servită”**: zece secunde se poate anula. Dacă între timp numărul l-a primit altă comandă, spune asta și nu strică nimic.
- **Casier › Comenzi**:
  - Minutele unei comenzi terminate se numără de când a fost gata toată („gata la 13:44”), iar prima stă cea care așteaptă de cel mai mult timp.
  - Comenzile terminate se închid singure după 30 de minute, și cele rămase de ieri, la pornire. Timpul se alege sau se oprește în Setări › Comenzi, pe fiecare calculator. Înainte de închidere, Casierul întreabă serverul dacă e tot gata (`api.closeReady`). Una adusă înapoi cu „Anulează” rămâne.
  - În meniu, sub „Comenzi”, scrie câte sunt gata; numărul mare rămâne totalul.
- **Casier › Comandă nouă**: cu un singur bucătar nu mai există caseta „Bucătar”, iar Enter pe codul gol trimite. Caseta apare singură de la al doilea bucătar. Un Enter în plus, imediat după trimitere, nu trece la comanda următoare.
- **Casier, dimineața** (`BackBar.tsx`): produsele oprite cu „S-a terminat” înainte de ora 4 apar într-o bară, cu „Da, pe toate”, câte o apăsare pe fiecare sau „Încă nu” (întreabă iar a doua zi).
- **Bucătărie › Comenzi** (`useGone.ts`): o comandă anulată la Casier rămâne pe locul ei, tăiată, până la „Am înțeles”, și sună o dată. Dacă în locul ei vine alta cu același număr („Corectează”), pe cea nouă scrie „Comandă corectată”. Una închisă cu „E deja servită” pleacă fără anunț.
- **Bucătărie › Produse & stoc**: două coloane, pe orizontală și pe vertical; pe telefon rămâne una.
- Minutele se socotesc după ceasul serverului, citit din răspunsurile lui (`services/clock.ts`): un calculator cu ora greșită nu mai arată întârzieri false și nu închide comenzi prea devreme.
- Bază de date: nicio schimbare.

## 3.2.0 (2026-12-29) – Casierul vede pe loc ce termină bucătarul, comenzile în două părți
- **Reparat: vestile pe loc (Realtime), în ambele aplicații** (`services/supabase/realtime.ts`):
  - La pornire, canalul de comenzi se deschidea înainte ca aplicația să-și citească din memorie cheia de acces. Serverul îl primea ca pe al unui străin și nu îi trimitea nimic până la prima reînnoire a cheii, cel mult o oră. De aceea Casierul nu afla ce bifează bucătarul. Acum cheia se citește întâi.
  - Canalul cu produsele, stocul, etichetele, bucătarii și tabletele cerea și `ro_categories`, care nu e în publicația Realtime. Pentru o singură tabelă nepublicată serverul nu mai anunță nimic pe tot canalul, așa că aceste schimbări nu au ajuns niciodată pe loc pe celălalt aparat. Tabela nu se mai cere; categoriile se citesc împreună cu restul.
  - După conectare, datele se citesc încă o dată când serverul anunță că a legat canalul de baza de date (1-3 secunde mai târziu), ca să nu se piardă ce s-a schimbat între timp.
  - Plasă de siguranță: comenzile se verifică singure la 30 de secunde, restul la 5 minute, și de fiecare dată când fereastra sau tableta se vede din nou.
  - Semnul de prezență al aparatelor, trimis în fiecare minut, nu cere iar tot meniul: se schimbă doar rândul acelui aparat.
- **Casier › Comenzi**: două părți în loc de trei coloane.
  - „Terminate”: comenzile gata, cu „Gata de servit” pe bandă și butonul „Servită”.
  - „În lucru în bucătărie”: toate celelalte. Fiecare produs terminat primește pe loc „Gata”, iar comanda trece la „Terminate” când e gata tot.
  - Părțile își împart singure coloanele, ca toate comenzile să fie la vedere: una din ele poate lua două sau, când cealaltă e goală, tot ecranul.
- Bază de date: nicio schimbare.

## 3.1.0 (2026-12-29) – istoricul salvat ca PDF sau șters, Casierul pornit cu Windows
- **Casier › Istoric**:
  - „Salvează PDF”: ce s-a vândut, pe produse, apoi fiecare comandă cu ora, produsele, etichetele și bucătarul, pentru perioada și bucătarul alese. Programul întreabă unde îl pui, apoi îl deschide (`electron/pdf.cjs`, `historyPdf.ts`).
  - „Șterge istoricul”: pe perioada aleasă, pentru toți bucătarii, după o întrebare de siguranță care oferă și PDF-ul. Cu cod PIN pus, îl cere înainte. Comenzile care nu sunt încă servite rămân.
- **Casier › Setări › Pornire** (`electron/tray.cjs`): „Pornește cu Windows” și „Stă lângă ceas”. Cu a doua, X ascunde fereastra, iar comenzile și sunetele merg mai departe; iconița îl deschide sau îl închide de tot. Cu amândouă, pornește ascuns, lângă ceas.
- **Bucătărie**: nicio schimbare; tableta nu are butoanele, iar baza de date o refuză.
- **Programul de instalare al Casierului** se putea închide singur la prima instalare pe un calculator (0xC0000005, o greșeală din electron-builder 25). Reparat la împachetare (`apps/cashier/build/instalare.cjs`). Cine are deja Casierul nu era afectat.
- Bază de date: o funcție nouă, `ro_clear_history` (`supabase/version_3_1_0.sql`). Nu schimbă nimic din ce există.

## 3.0.0 (2026-12-29) – aspect nou în ambele aplicații: cartele egale, fond închis
- **Baza comună** (`packages/core/src/ui/theme/ocean.css`): suprafețe plate, fără sticlă, umbre și valuri; tot ce se vede stă pe aceleași linii și are aceleași înălțimi. Scrisul e Sofia Sans, îngust (în `theme/fonts`, licența OFL), ca numele lungi să încapă pe un rând. O culoare are un singur înțeles: albastru (sau culoarea aleasă) = nouă ori gata de servit, roșu = la pachet, galben = întârzie, verde = se pune în plus. Scrisul gri are contrast de cel puțin 7 la 1 pe ambele teme.
- **Banda unei comenzi** e aceeași pe tabletă, la Casier și pe comanda care se scrie (`OrderBand`): numărul în pătratul lui, ce e special la ea și minutele. O comandă nouă la pachet are banda roșie și numărul în culoarea aplicației, până e atinsă.
- **Bucătărie**:
  - Meniul stă sus, pe un singur rând, cu ora mare; pe un ecran îngust (sub 700 px) butoanele sunt jos.
  - Comenzile sunt cartele egale: 6 umplu exact ecranul (3 pe rând, pe vertical 2), fiecare cu cinci rânduri la aceeași înălțime, bifă mare și „Gata toate” cât lățimea cartelei. Mărimile cresc odată cu ecranul; doar o comandă cu mai multe produse sau etichete își micșorează scrisul (`useCards`).
  - Notificările stau pe rândul „Total de gătit” și nu acoperă comenzile, meniul sau „Ultimele terminate”.
  - Cere „Android System WebView” 84 sau mai nou (înainte 80); pe unul mai vechi spune ce trebuie actualizat.
- **Casier**:
  - „Comenzi”: trei coloane, „Gata de servit”, „În lucru” și „Trimise la bucătărie”, cu filtre pentru cele la pachet și cele întârziate. Când nu e nimic în lucru sau cele trimise nu mai încap pe o coloană, ele stau pe două. Scrisul se micșorează puțin doar dacă ajută să încapă toate.
  - „Comandă nouă”: casetele, produsele cu etichetele lor și comanda stau alături. Produsele își aleg singure numărul de coloane, ca să se vadă toate fără derulare. Etichetele au butoanele „− fără” și „+ cu”.
  - „Îl am din nou” apare de cum scrii codul unui produs oprit, nu abia după Enter.
  - Produsele, istoricul și setările sunt tabele cu rânduri egale. Notificările încap în meniul lateral.
  - Ecranele se potrivesc după locul pe care îl au (container queries), de la 900×600 la monitor mare, și cu „Mărime text” la 130%.
- **Iconițe noi**, plate: tacâmurile (Casier) și boneta (Bucătărie), albe pe albastru (`scripts/gen-icons.mjs`).
- Bază de date: nicio schimbare.

## 2.2.0 (2026-12-29) – banda „COMANDĂ NOUĂ”, ecran complet, o culoare pentru fiecare bucătar, liste mai strânse
- **Bucătărie**:
  - Comanda nouă are sus banda „COMANDĂ NOUĂ”, în culoarea butoanelor, până o atinge bucătarul; dacă o văzuse deja și a primit un produs, scrie „PRODUS ADĂUGAT”. La una la pachet, cele două benzi stau pe același rând, ca să încapă în continuare 6 comenzi cu câte 5 produse.
  - **Ecran complet**: barele Android de sus și de jos sunt ascunse (`SystemBars` din Capacitor, `useFullScreen`). Trase cu degetul de la margine apar câteva secunde și dispar singure (`MainActivity`, scris de `scripts/patch-manifest.mjs`). Ora stă în meniu, iar când bateria coboară sub 20% apare și ea. Se oprește din Setări › Afișaj. Pe Android 8, 9 și 10 barele se ascund la loc și după ce ieși și revii în aplicație. Lângă camera din ecran și sub bare fondul are culoarea aplicației.
  - Pe o tabletă cu „Android System WebView” mai vechi decât versiunea 80 aplicația nu poate porni: în loc să rămână la siglă, spune ce trebuie actualizat (`webview.html`).
  - Etichetele: „+ CEAPĂ” e toată verde, „FĂRĂ CEAPĂ” rămâne albă; una lungă stă pe un singur rând, cu scrisul puțin micșorat (cel puțin 11 px; una foarte lungă trece pe două rânduri).
  - Rândurile nu se mai mută sub deget: banda unei comenzi atinse se stinge și dispare abia după 4 secunde, iar produsele rămân în ordinea lor după „Gata” (baza de date le întorcea în altă ordine).
- **Casier**:
  - „Comenzi”: cele gata de servit stau primele (întâi cea care așteaptă de mai mult timp); cantitatea („2×”, „3×”) e pe fond colorat, ca pe tabletă, iar la o singură porție nu mai scrie „1×”.
  - **O culoare pentru fiecare bucătar**, după numărul lui: pe comenzi, la „Comandă nouă”, la „Produse & stoc”, la „Bucătari” și în Istoric. Se schimbă de la Bucătari, cu creionul, pe fiecare calculator în parte (`cookColors.ts`). Lipsesc roșul, galbenul și verdele, care au deja înțelesul lor.
  - „Comandă nouă”: produsele stau pe câte un rând, cu codul, numele și cantitatea alături; se văd cam 20 odată în loc de 12. Când numele bucătarilor nu încap pe butonul „Trimite la”, în locul lor stau numerele, pe culoarea fiecăruia.
  - „Produse & stoc”: rânduri scunde și căutarea lângă titlu; se văd 11 produse în loc de 6.
  - Pe o fereastră îngustă sau cu textul mare, lista de produse și comanda își împart locul, ca numele să nu se rupă pe litere.
- **Amândouă**: scrisul gri e mai deschis în tema închisă și mai închis în cea deschisă.
- Build: `scripts/proba-android.sh` pornește fișierul `.apk` pe o tabletă Android virtuală și verifică ecranul complet (workflow-ul „Build RestoOcean”, cu „Doar proba pe Android” bifat).
- Bază de date: nicio schimbare.

## 2.1.0 (2026-12-29) – delogare, „La pachet” cu codul O și margine roșie, culoarea butoanelor
- **Delogare** (jos în meniu; pe telefon și pe vertical, sus):
  - **Bucătărie**: tableta întreabă „Cine gătește pe tableta asta?” și arată bucătarii; o atingere pune alt bucătar, fără cod QR. Cât e delogată nu sună și nu apare ca pornită la Casier. Bifele care nu au ajuns încă pleacă înainte de schimbare. Merge și fără internet dacă rămâne același bucătar.
  - **Casier**: restaurantul rămâne în lista calculatorului și se intră înapoi cu o apăsare, fără cod. Se pot ține mai multe restaurante pe același calculator, fiecare cu comenzile în așteptare, copiile și ultimul număr al lui (`services/accounts.ts`, `services/local.ts`). Dacă așteaptă comenzi netrimise, întreabă înainte. „×” scoate un restaurant din listă.
- **Numele restaurantului** se schimbă din Casier: creionul de lângă nume sau Setări › Restaurantul.
- **„La pachet” din cod**: `O` scris singur la cod, cantitate sau număr (la cod merge și cifra `0`), ori lipit de cod: `12O`, `12EO`, `12O-30`, `12-30O`. Comanda are margine roșie și o bandă „LA PACHET”, în Casier și pe tabletă. Litera P merge în continuare la număr.
- **Comenzile întârziate** sunt acum cu galben (întâi numai minutele, apoi și marginea), ca roșul să însemne doar „La pachet”.
- **Culoarea butoanelor** „Gata” și „Servită” se alege din Setări › Afișaj, în ambele aplicații. La început au culoarea aplicației; verdele a dispărut.
- **Scris mai mic în comandă**: la „Comandă nouă” 5 produse se văd întregi, fără derulare; pe tabletă încap 6 comenzi cu câte 5 produse.
- **Iconițe noi**: bonul cu valuri pe albastru (Casier) și boneta cu valuri pe negru mat (Bucătărie), dintr-un singur desen SVG (`scripts/gen-icons.mjs`, fișierele pentru magazin în `store/icons`). La pornire, tableta arată boneta pe negru, nu sigla Capacitor pe alb.
- Bază de date: nicio schimbare.

## 2.0.0 (2026-12-29) – actualizare dintr-un buton, comenzi fără internet, 12E, „La pachet”
- **Actualizare dintr-un buton**: Casierul și tableta caută singure (la pornire și din 3 în 3 ore) ultima versiune publicată pe GitHub, în repo-ul acesta, și arată sus „Versiunea X e gata de instalat”. În Casier, „Actualizează” descarcă programul de instalare, îi verifică amprenta SHA-256, îl instalează peste cel vechi și repornește programul (`electron/update.cjs`). Pe tabletă descarcă fișierul `.apk` și deschide fereastra Android, unde se apasă încă o dată „Actualizează”. „×” amână anunțul până a doua zi; se poate instala oricând din Setări › Versiune. După actualizare, o fereastră arată o singură dată ce e nou.
- **Tabletă rămasă în urmă**: Casierul spune care tabletă are o versiune veche și arată un cod QR cu aplicația nouă.
- **Fără internet**: comanda se salvează pe calculator, apare la „Comenzi” ca „în așteptare” și pleacă singură când revine legătura; nu se dublează nici dacă răspunsul s-a pierdut pe drum. Programul pornește și fără internet, cu ce știa ultima dată. Pe tabletă comenzile rămân pe ecran, iar „Gata” ajunge la Casier când revine.
- **Variante cu literă**: `12E` pune pe un singur rând produsul 12 împreună cu produsul E („Pšeničné rezance + Kuracie”). Merg și mai multe litere, și etichete după ele (`12E-30`).
- **Produs adăugat la o comandă trimisă**: numărul unei comenzi în lucru nu mai e refuzat; produsele noi ajung la aceeași comandă, cu semnul „ADĂUGAT” pe tabletă.
- **„La pachet”**: butonul de sub numărul comenzii sau litera P. Bucătarul vede un semn galben.
- **„S-a terminat”**: oprește un produs fără să se numere stocul, din Casier sau de pe tabletă; „Îl am din nou” îl pornește. Un produs oprit nu se poate comanda.
- **Bucătărie**: sunetul comenzii noi se repetă din 6 în 6 secunde până este atinsă; „Total de gătit” adună sus același produs din toate comenzile; „Ultimele terminate” aduce înapoi o comandă la care s-a apăsat „Gata” din greșeală, cât timp nu a fost servită. Tableta nu mai cere locația.
- **Istoric pe zile**: azi, ieri, săptămâna, luna, tot sau orice zi, cu cele mai vândute produse sus; „Azi” începe la miezul nopții.
- **Copie de siguranță completă** (Setări › Copie de siguranță): produsele, etichetele, bucătarii, categoriile și setările. Se face singură în fiecare zi în care se schimbă ceva; „Refă totul” le pune la loc, iar înainte păstrează starea de atunci. Se poate salva și ca fișier.
- **Comenzi întârziate**: minutele după care o comandă se face galbenă și roșie se aleg din Setări și sunt la fel pe toate aparatele.
- **Setări mai scurte**, fără texte tehnice. Volumul schimbă acum și sunetul comenzilor.
- **Traduceri**: programul recunoaște limba în care e scris un nume, oricare ar fi limba aplicației, deci un nume slovac scris cu programul în română se traduce corect în chineză.
- Build: Casierul are și programul de instalare (`.exe`) la versiunea de pe GitHub, iar butonul „Actualizează” este probat de fiecare dată pe Windows (`scripts/proba-actualizare.mjs`).
- Bază de date: `supabase/version_2_0_0.sql` adaugă `ro_orders.takeaway`, `ro_stock.stopped`, `ro_restaurants.warn_minutes` și `late_minutes`, funcțiile `ro_send_order` (trimite sau adaugă, fără dubluri) și `ro_sales` (vânzări pe zile) și pune `ro_restaurants` în publicația Realtime. Nu se șterge și nu se schimbă nimic din ce există; versiunile mai vechi merg în continuare.
- Workflow-ul „Server mereu pornit” întreabă baza de date de trei ori pe zi, ca planul gratuit Supabase să nu o mai pună pe pauză.

## 1.9.5 (2026-12-28) – etichete, coduri cu litere, 6 comenzi pe ecran
- **Etichete (fără / în plus)**: în **Casier › Etichete** (buton nou în meniu) fiecare etichetă are un cod și un nume, de exemplu `30` = „ceapă”. În „Comandă nouă”, la cod, **`12-30`** pune pe produsul 12 eticheta albă „FĂRĂ CEAPĂ”, iar **`12+30`** pune „+ CEAPĂ”. Merg mai multe odată (`12-30+31`), iar `-30` sau `+30` scris singur se pune pe ultimul produs din comandă. Aceleași etichete se pot atinge pe ecran, deasupra produselor. Același produs cu etichete diferite rămâne pe rânduri separate.
- **Bucătărie**: etichetele apar lângă numele produsului, pe alb; la „+” semnul este verde. O tabletă cu o versiune mai veche nu cunoaște „fără”, de aceea Casierul îi trimite și ca mențiune, în limba ei.
- **Coduri cu litere**: codul unui produs poate avea cifre și litere (12A, B1), cel mult 8 semne, fără deosebire între litere mari și mici.
- **6 comenzi pe ecran**: carduri mai scunde și scris mai mic în „Comenzi”, în Casier și pe tabletă. Pe tabletă scrisul se micșorează singur doar cât e nevoie ca primele 6 comenzi să încapă, iar un produs gata se bifează cu o atingere oriunde pe rândul lui. **Setări › Afișaj › Mărime text** schimbă acum tot scrisul, nu doar o parte.
- **Bara laterală se strânge**: „Strânge bara” (jos, în meniu) lasă doar pictogramele; „»” o aduce înapoi. Alegerea se ține minte pe fiecare dispozitiv.
- **Tableta pe vertical**: pe orizontală totul este ca înainte; întoarsă pe vertical, programul se întoarce și el, cu meniul jos (`android:screenOrientation="fullSensor"`, pus de `scripts/patch-manifest.mjs`).
- **Fără poze**: au dispărut din fereastra produsului, din liste și din ambele aplicații. Fișierele vechi din `ro-media` rămân neatinse.
- „+” nu mai pune produsul în comandă (acum începe o etichetă); produsul intră în comandă cu Enter, ca înainte. Extra-urile vechi au devenit etichete: își păstrează numele și au nevoie doar de un cod.
- Bază de date: `supabase/letter_codes_and_labels.sql` adaugă `ro_menu_items.code_text` (codurile cu litere; cele numerice rămân în `code`) și `ro_extras.code`, ambele unice pe restaurant, și pune `ro_extras` în publicația Realtime. Nu se șterge și nu se schimbă nimic din ce există; versiunile mai vechi merg în continuare.

## 1.9.4 (2026-12-28) – cantitate și mai multe produse într-o comandă
- **Casier › Comandă nouă**: a apărut caseta **Cantitate**, deci ordinea este **Nr. comandă → Cod comandă → Cantitate → Bucătar**. După cantitate, produsul intră în comandă și cursorul așteaptă alt cod; Enter pe codul gol duce la Bucătar, iar Enter acolo trimite toate produsele deodată. Cantitatea goală înseamnă o porție.
- Același cod scris de două ori se adună pe aceeași linie. Dacă ceri mai multe porții decât sunt în stoc, sub casetă scrie câte mai sunt (comanda se poate trimite oricum).
- „*” și „+” nu se mai scriu în caseta de cod: „*” sare la cantitate, iar „+” pune produsul în comandă și așteaptă alt cod.
- **Bucătărie**: nicio schimbare.

## 1.9.3 (2026-12-28) – comandă din trei casete, bucătari care se șterg, stoc simplu
- **Casier › Comandă nouă**: trei casete, completate doar din tastatură: **Nr. comandă → Cod comandă → Bucătar**. Enter trece la următoarea, iar la Bucătar trimite. Masa nu se mai cere. Numărul și bucătarul sunt propuse singure (Enter le acceptă); bucătarul se scrie cu numărul lui (1, 2, 3) sau cu numele. „1+2” = două produse, „4*2” = două porții. Se trece mai departe doar cu Enter, iar un Enter ținut apăsat nu trimite singur. „Corectează” ia înapoi ultima comandă cât timp bucătarul nu a terminat nimic din ea. Numărul unei comenzi gata de servit se poate refolosi (comanda veche se închide singură). Comanda începută rămâne când te uiți pe alt ecran.
- **Casier › Bucătari** (fost „Stații & tablete”): fiecare bucătar are un card cu numărul, tabletele și produsele lui; orice bucătar și orice tabletă se pot șterge. La ștergere alegi cine preia produsele și comenzile în lucru, ce a gătit rămâne în Istoric la „Bucătar șters”, iar tableta trece singură la ecranul de conectare. Singurul bucătar nu se poate șterge cât are comenzi în lucru. În baza de date bucătarii sunt tot rândurile din `ro_stations`.
- **Casier › Produse & stoc**: „Stoc” și „Meniu & poze” sunt un singur ecran. Produs nou din trei Enter: Cod → Nume → Stoc. Fiecare produs are codul lui și câte porții mai sunt, sau „Nu se numără”. Creionul deschide numele, codul, stocul și bucătarul; poza, categoria, timpul și pragul de anunț sunt la „Mai multe opțiuni”. Un produs se poate șterge (dacă apare în comenzi vechi, rămâne numai în Istoric și codul i se eliberează). Categoriile și extra-urile sunt la „Categorii & extra”.
- **Fără materie primă și fără ingrediente**, în ambele aplicații. Tabelele lor (`ro_stock_items`, `ro_item_stock`, `ro_ingredients` și cele legate) rămân în baza de date, nefolosite; schema nu s-a schimbat.
- **Casier › Comenzi**: anunțul „de servit” are butonul „Servită”; „E deja servită” închide o comandă la care bucătarul a uitat „Gata” (stocul și istoricul rămân corecte). Întrebările de siguranță apar în fereastra aplicației, nu ca `confirm()`: pe Windows, după `confirm()` casetele puteau rămâne fără cursor.
- **Bucătărie**: „Gata” apăsat din greșeală se poate anula 10 secunde, din notificare. Notificările stau jos, în stânga, peste meniu, ca să nu acopere comenzile.
- **Reparat**: „Gata toate” trimitea câte o cerere pentru fiecare produs; ajunse în aceeași clipă, comanda putea rămâne „în lucru” deși totul era gata, iar casierul nu era anunțat. Acum e o singură cerere, iar starea se calculează și din produse (`withRealStatus`), pentru cazul în care doi bucătari termină deodată.
- **Reparat**: dacă răspunsul la trimitere se pierde, reluarea folosește același număr, deci comanda nu pleacă de două ori; dacă internetul nu răspunde în 15 secunde, ecranul nu mai rămâne blocat. O încărcare mai veche a datelor nu mai acoperă una mai nouă.

## 1.9.2 (2026-12-28) – meniul și culorile, cum vrei tu
- **Casier › meniul din stânga**: butonul „Aranjează meniul” (jos, în meniu) și lista din **Setări › Afișaj › Ordinea butoanelor din meniu** mută cu săgeți orice buton (Comenzi, Comandă nouă, Stoc, Meniu & poze, Stații & tablete, Istoric, Setări). Ordinea se păstrează pe acel calculator (`navOrder` în setările locale); cu o ordine proprie dispar titlurile de grup, iar „Ordinea inițială” le aduce înapoi. Pe telefon, bara de jos urmează aceeași ordine.
- **Casier și Bucătărie › Setări › Afișaj › Culoarea aplicației**: 8 culori gata făcute sau orice altă culoare; în tema întunecată fundalul poate fi negru sau „Colorat”. Culorile vin din variabilele CSS `--ac0/1/2` (`packages/core/src/ui/theme/accent.ts`); albastrul Ocean rămâne implicit, neschimbat.
- **Reparat**: categoriile, ingredientele, extra-urile și numărul maxim de comandă nu se reîncărcau după salvare (tabelele lor nu sunt în publicația Realtime), așa că săgețile de la categorii păreau că nu fac nimic. Acum fiecare scriere anunță local tabela, iar datele se reîncarcă imediat (`services/supabase/changes.ts`).
- Versiunea se vede permanent jos, în meniul din stânga al Casierului.

## 1.9.1 (2026-12-28)
- **Casier › Meniu › Categorie**: fiecare categorie are săgeți sus / jos; ordinea se salvează și este aceeași în „Comandă nouă”. O categorie nouă se adaugă la sfârșit.
- Build-ul din GitHub Actions (rulat manual) creează acum și o versiune privată (draft) cu `RestoOcean-Casier-<versiune>-Windows.zip`, `RestoOcean-Bucatarie.apk` și `SHA256.txt`, ușor de descărcat de colaboratori.

## 1.9.0 (2026-12-28) – două aplicații, conectare și comenzi mai simple
- **Doar două aplicații: Casier și Bucătărie.** Consola PC a fost scoasă (folderul `apps/console`, build-ul `.exe` și scripturile ei). Ce era util a mers în Casier: **Backup-uri** (Casier › Stații & tablete › Backup-uri) și **numărul maxim al comenzilor** (Casier › Stații & tablete › Numere de comandă). Au dispărut din produs: panoul „Tablou de bord”, vizualizarea doar-citire a meniului, administrarea separată a stațiilor și **publicarea de actualizări prin ZIP** (Casierul, fiind „cashier”, oricum nu avea voie să publice; nicio versiune nu fusese publicată vreodată).
- **Fără conturi cu nume și parolă.** Dispozitivele se conectează doar cu **cod QR** sau cod scris (10 minute, o singură folosință). S-au scos: ecranele „Autentificare / Conturi”, parola de consolă și câmpurile de nume/parolă din Casier și Bucătărie. Tabelul `ro_logins` și funcția `ro_login` rămân în baza de date, nefolosite, până le ștergi tu.
- **Bucătărie**: un singur ecran cu butonul mare „Scanează codul QR” (fără file, fără nume de stație); legătura „Camera nu merge? Scrie codul” rămâne ca plasă de siguranță. Aplicația acceptă doar coduri de bucătărie, iar un dispozitiv conectat greșit primește ecranul „Dispozitiv conectat greșit › Conectează din nou”.
- **Casier › Stații & tablete**: un singur buton, „Adaugă tabletă de bucătărie” — alegi o stație existentă sau creezi una nouă (cu preparatele ei bifate) și apare pe loc codul QR; când tableta se conectează, vezi „Tableta s-a conectat!”. „Alt Casier” (cod scris) e o opțiune secundară.
- **Casier, prima pornire**: două alegeri clare, „Restaurant nou” și „Am deja restaurant” (cu cod de la alt Casier). Restaurantele noi pornesc cu numere de comandă 1–19.
- **Casier › Comandă nouă**: nr. comenzii (1–19) → cod preparat → „către cine” se vede mereu. Un preparat fără stație nu mai „dispare”: Casierul cere să alegi destinatarul (o ține minte pentru data viitoare) și comanda nu pleacă fără destinatar. După trimitere rămâi pe „Comandă nouă” („Comanda #N a plecat către …”).
- **Casier › Meniu › Preparat nou**: formular scurt — nume (în limba ta; traducerile automate sunt strânse), poză și „Se trimite către”; restul (cod, categorie, timp, ingrediente, activ) e în „Mai multe opțiuni”. Buton nou „Salvează și adaugă altul”.
- Versiunea este acum 1.9.0 și se vede în Setări › Despre; APK-ul și Setup-ul vechi (1.8.1) se înlocuiesc prin instalarea celor noi (aplicațiile nu se actualizează singure).

## 1.9.0 (2026-12-28) – redesign simplu și premium (Casier și Bucătărie)
- **Casier › Comandă nouă**: o atingere pe un preparat îl adaugă (pe plăcuță apare „2×”); creionul deschide opțiunile (fără / extra / mențiune), iar stația și cronometrul sunt sub „Avansat”. Liniile din comandă au − / + (la 1, − scoate linia). Masa se alege dintr-un panou care se deschide la nevoie, iar „Introducere rapidă” se poate strânge (închisă implicit pe telefon). În fereastra de opțiuni, butonul „Adaugă la comandă” rămâne mereu vizibil.
- **Casier › Comenzi**: „Anulează comanda” e doar o iconiță lângă starea comenzii; „Marchează servită” apare numai când comanda e gata.
- **Bucătărie › Comenzi**: carduri aliniate pe rânduri, butonul „Gata” mereu jos pe card, celelalte stații într-o secțiune discretă, bifa pe fiecare preparat apare doar când comanda are mai multe preparate.
- **Aspect premium**: colțuri mai rotunde, umbre mai fine, butoane cu relief, numere de comandă mari cu cifre de aceeași lățime, ferestre cu titlu și buton principal fixe. Temele (luminoasă / neagră mată) și limbile RO / SK / ZH rămân neschimbate; nu s-a schimbat nicio funcție.

## 1.8.1 (2026-12-18)
- **Casier rămâne doar program Windows**: versiunea Android (APK) a Casierului a fost retrasă. Build-ul din Actions produce acum `RestoOcean-Casier-Setup-<versiune>.exe`, `RestoOcean-Consola-Setup-<versiune>.exe` și `RestoOcean-Bucatarie.apk` (Bucătăria rămâne singura aplicație Android). Au dispărut scriptul `apk:cashier`, configurația Capacitor și iconițele Android ale Casierului, capturile de ecran pe telefon ale Casierului; README, fișele din `store/` și textul „Ce e nou” al Casierului au fost curățate de mențiunile despre telefon/tabletă.
- Consolă › Actualizări (ZIP): se acceptă doar pachete pentru Bucătărie (`"app": "kitchen"`); Casierul și Consola se actualizează instalând noul Setup `.exe` peste cel vechi.
- Casierele Android deja instalate rămân conectate, dar nu mai primesc versiuni noi.

## 1.8.0 (2026-12-18)
- Casier › Comandă nouă: introducere rapidă de la tastatură. Fiecare preparat are un **cod produs** (număr 1–9999, unic); tastezi **nr. comandă (1–30) → cod produs → cantitate → Enter** și linia se adaugă în listă; când lista e gata, **Enter pe codul gol (de două ori)** sau butonul „Trimite în bucătărie” o trimite. Aplicația trece singură la pasul următor când cifrele nu mai pot continua (ex. nr. 7, cod 12 când nu există 120–129), altfel Enter sau Spațiu; Backspace pe câmp gol revine la pasul anterior. Alegerea din butoanele cu preparate rămâne la fel; lista arată ultima linie prima, cu codul și numele pe care îl vede bucătăria.
- Casier › Meniu: câmpul **Cod produs** (propune următorul cod liber, avertizează dacă e deja folosit). Preparatele existente au primit coduri 1, 2, 3… (se pot schimba). Cardurile din meniu arată codul și numele din limba bucătăriei.
- **Traducere automată** a denumirilor (preparate, ingrediente, categorii, extra, materii prime): scrii numele în limba ta, celelalte două limbi se completează singure (marcaj „auto”, le poți corecta) și, la salvare, orice limbă rămasă goală se traduce automat. Bucătarul vede preparatul în limba tabletei lui (de ex. chineză), chiar dacă casierul lucrează în slovacă. Folosește serviciul online gratuit de traducere (necesită internet; pleacă doar numele preparatului).
- Numerele comenzilor: implicit de la 1 la 30 (era 20); se poate schimba din Consolă › Stații și praguri.
- Bază de date: coloana `ro_menu_items.code` cu index unic pe restaurant (`supabase/menu_codes.sql`).

## 1.7.1 (2026-12-18)
- Casier ca program Windows: `RestoOcean-Casier-Setup-1.7.1.exe` (instalator NSIS, aplicație nativă Electron în fereastră proprie, fără Edge), construit în Actions alături de Consolă și cele două APK-uri. Pe calculator nu apar setările doar pentru Android (Actualizări APK, vibrație, ecran activ, notificări cu ecranul stins); când o comandă e gata și fereastra e minimizată, Windows afișează o notificare.
- Temă neagră mată, implicită în toate aplicațiile (negru neutru, fără nuanță albastră; tema luminoasă și cea automată rămân în Setări › Afișaj). Pe telefon și tabletă (APK) rămân efectul transparent (sticlă) și tranzițiile între ecrane; pe calculator (.exe) tema neagră e plată, fără transparență, fără blur și fără tranziții.

## 1.7.0 (2026-12-18)
- Aspect premium în toate cele trei aplicații: temă întunecată (Setări › Afișaj › Temă: Luminoasă / Întunecată / Automată — automată înseamnă întunecat între 19:00 și 07:00), ecran de pornire cu siglă (fără licărire albă), schelete de încărcare, ecrane goale cu pictogramă și îndrumare.
- Culori de stare identice peste tot (nou / în lucru / întârziat / gata) și bară de progres pe fiecare comandă („2 din 3 stații gata” în Casier, preparate gata în Bucătărie); cardurile apar cu animație fină, tranziții între ecrane.
- Vibrație scurtă la „Gata”, la trimiterea comenzii și la + / − (Android; se oprește din Setări › Sunete).
- Casier: ghid la prima pornire cu 4 pași (preparate, tabletă de bucătărie, prima comandă), care dispare singur când totul e făcut sau poate fi ascuns.
- Detalii: slidere în stilul aplicației, titlul Consolei pe un singur rând, butonul „Anulează comanda” lizibil în ambele teme.

## 1.6.0 (2026-12-18)
- Casier și Bucătărie (telefon): ordinea butoanelor din bara de jos se poate schimba, iar în Setări › Bara de jos alegi și ce butoane intră în bară (maximum 4; restul rămân în „Mai mult”). Alegerea se păstrează pe dispozitiv.

## 1.5.2 (2026-12-18)
- Comenzi fără poze: în Bucătărie și în Comandă nouă (Casier) apare doar denumirea preparatului. Pozele rămân doar în „Meniu & poze”, în Stoc și în Consolă. Setarea „Afișează pozele” a fost scoasă.
- Bucătărie: cronometrul și bifa „gata” stau pe același rând cu numele preparatului.

## 1.5.1 (2026-12-18)
- Stoc: butoanele + / − răspund imediat, iar apăsările rapide se adună corect (ajustare atomică pe server); cantitatea se poate scrie de mână și se salvează la Enter sau la ieșirea din câmp. Valabil în Casier și Bucătărie, la preparate și la materii prime.
- Bucătărie și Casier pe telefon: un singur meniu (bara de jos), fără butonul cu trei linii din bara de sus.

## 1.5.0 (2026-12-18)
- Redesign Casier și Bucătărie: meniu grupat Servire / Administrare, bară jos pe telefon, Comenzi cu filtre/sortare/timp scurs/ora 24h/anulare cu text, Comandă nouă cu masa din butoane, Stoc compact cu rezumat, căutare și filtru, „Adaugă tabletă” într-un singur loc.
- Bucătărie: NOU, timp colorat, „Gata” pe preparat și „Gata toate”, carduri compacte.

## 1.4.2 (2026-12-18)
- Alegi soneria pentru comandă nouă din 6 variante (Clopoțel, Alarmă, Sirenă, Gong, Bip-bip, Clasic), cu ascultare la apăsare; se aplică și notificării cu ecranul stins.
- Sonerii mai puternice la comandă nouă și la alerte (în aplicație și în notificarea de sistem).

## 1.4.1 (2026-12-18)
- Consolă: parolă de consolă setată la prima intrare (cerută la pornire, schimbabilă din Setări › Securitate). Fără nume de utilizator și fără creare de restaurant; conectarea se face cu cod de la Casier.

## 1.4.0 (2026-12-18)
- Casier și Bucătărie: notificări cu ecranul stins. Serviciu activ în fundal (notificare mică permanentă); la comandă nouă sună și aprinde ecranul cu textul „Comandă nouă”. Se poate opri din Setări › Sunete.
- La prima pornire aplicațiile cer toate permisiunile: cameră, notificări și locație.
- Ecranul se poate aprinde și peste ecranul de blocare.

## 1.3.0 (2026-12-18)
- Setări în stil nou: listă „Alege ce vrei să schimbi” cu iconiță, titlu și descriere; pe telefon se deschide pe rând, cu buton înapoi.
- Stoc: materii prime (supe, paste, rață…) cu cantitate și prag, scădere automată la „Gata”, toate preparatele din meniu apar în stoc.
- Alertă de stoc scăzut sau epuizat pe stația care face preparatul (și la Casier).

## 1.2.0 (2026-12-18)
- Toate aplicațiile se adaptează automat: format telefon pe telefon (meniu în sertar, Comandă nouă pe două file, bucătărie pe o coloană), format tabletă pe tabletă.
- Iconițe în stil Apple.

## 1.1.0 (2026-12-18)
- Toate aplicațiile: meniuri pliabile (categorii și subcategorii), iconițe monocrome în stil linie, bare în stil Ocean Glass, secțiune Setări › Despre cu versiune și „Ce e nou".
- Iconiță proprie pentru fiecare aplicație (Casier, Bucătărie, Consolă).
- Conectare tablete cu nume și parolă, pe lângă codul QR; conturile se gestionează din Casier (Stații) și Consolă (Stații și praguri).
- Casier: comandă nouă fără ospătar; stația se alege automat după preparat sau manual.
- Bucătărie: nu mai afișează numele ospătarului.

## 1.0.0
- Prima versiune: Casier, Bucătărie, Consolă.
