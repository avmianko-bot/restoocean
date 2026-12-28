import type { Lang } from './domain/types';
export type AppKind = 'cashier' | 'kitchen';

type L3 = Record<Lang, string>;
export interface AppInfo { name: string; tagline: L3; description: L3; whatsNew: L3[] }

/** Descrierea aplicației și „Ce e nou" – folosite în Setări › Despre și în fișa din magazinul de aplicații. */
export const APP_INFO: Record<AppKind, AppInfo> = {
  cashier: {
    name: 'RestoOcean Casier',
    tagline: { ro: 'Comenzi rapide, direct în bucătărie', sk: 'Rýchle objednávky priamo do kuchyne', 'zh-CN': '快速下单,直达厨房' },
    description: {
      ro: 'Aplicația casierului: iei comenzi pe masă, preparatele ajung automat la stația potrivită (sau o alegi manual), urmărești progresul în timp real, gestionezi meniul și stocul, adaugi o tabletă de bucătărie cu un singur buton (apare un cod QR de scanat) și păstrezi copii de siguranță.',
      sk: 'Aplikácia pre pokladňu: zadávate objednávky podľa stola, jedlá idú automaticky na správnu stanicu (alebo ju vyberiete ručne), sledujete postup v reálnom čase, spravujete menu a zásoby, jedným tlačidlom pridáte kuchynský tablet (zobrazí sa QR kód na naskenovanie) a uchovávate zálohy.',
      'zh-CN': '收银员应用:按桌号下单,菜品自动送到对应工位(也可手动选择),实时查看进度,管理菜单和库存,一键添加厨房平板(显示二维码供扫描),并保留备份。',
    },
    whatsNew: [
      { ro: 'Categoriile se mută sus sau jos din Meniu › Categorie, iar aceeași ordine apare în „Comandă nouă”; o categorie nouă se adaugă la sfârșit', sk: 'Kategórie sa posúvajú nahor alebo nadol v Menu › Kategória a rovnaké poradie je aj v „Nová objednávka“; nová kategória sa pridá na koniec', 'zh-CN': '分类可在 菜单 › 分类 中上下移动,“新订单”中的顺序与此一致;新分类添加在末尾' },
      { ro: 'Doar două aplicații: Casier și Bucătărie. Consola a dispărut; copiile de siguranță și numerele comenzilor sunt acum în Casier › Stații & tablete', sk: 'Len dve aplikácie: Pokladňa a Kuchyňa. Konzola zmizla; zálohy a čísla objednávok sú teraz v Pokladňa › Stanice a tablety', 'zh-CN': '只剩两个应用:收银台和厨房。控制台已取消;备份和订单编号现在位于 收银台 › 工位与平板' },
      { ro: 'Conectare simplă: „Adaugă tabletă de bucătărie” alege sau creează stația și arată pe loc codul QR; tableta îl scanează și gata, fără nume și parolă', sk: 'Jednoduché pripojenie: „Pridať kuchynský tablet“ vyberie alebo vytvorí stanicu a hneď ukáže QR kód; tablet ho naskenuje a hotovo, bez mena a hesla', 'zh-CN': '连接更简单:“添加厨房平板”选择或新建工位并立即显示二维码;平板扫码即可,无需用户名和密码' },
      { ro: 'La prima pornire alegi clar: „Restaurant nou” sau „Am deja restaurant” (cu cod de la alt Casier)', sk: 'Pri prvom spustení si jasne vyberiete: „Nová reštaurácia“ alebo „Reštaurácia už existuje“ (s kódom z inej pokladne)', 'zh-CN': '首次启动时清楚选择:“新餐厅”或“已有餐厅”(使用另一台收银机的代码)' },
      { ro: 'Comandă nouă: numărul comenzii, codul preparatului și „Către cine” se văd mereu; comanda nu pleacă fără destinatar, iar după trimitere rămâi pe aceeași pagină, gata pentru următoarea', sk: 'Nová objednávka: číslo objednávky, kód jedla a „Komu“ sú vždy viditeľné; objednávka bez adresáta neodíde a po odoslaní zostanete na tej istej stránke, pripravení na ďalšiu', 'zh-CN': '新订单:订单号、菜品代码和“发给谁”始终可见;未选发送对象不会发出,发送后停留在同一页面,随时下一单' },
      { ro: 'Preparat nou în câteva secunde: nume, poză și „Se trimite către”; restul este în „Mai multe opțiuni”, iar „Salvează și adaugă altul” te ține în formular', sk: 'Nové jedlo za pár sekúnd: názov, fotka a „Posiela sa komu“; ostatné je v „Viac možností“ a „Uložiť a pridať ďalšie“ vás nechá vo formulári', 'zh-CN': '几秒钟添加新菜品:名称、照片和“发送给”;其余在“更多选项”中,“保存并继续添加”让你留在表单里' },
      { ro: 'Comandă nouă mai simplă: o atingere adaugă preparatul, creionul deschide opțiunile, masa se alege dintr-un panou care se deschide la nevoie; aspect mai fin (carduri, butoane, numere mari)', sk: 'Jednoduchšia nová objednávka: jedno ťuknutie pridá jedlo, ceruzka otvorí možnosti, stôl sa vyberá z panela, ktorý sa otvorí podľa potreby; jemnejší vzhľad (karty, tlačidlá, veľké čísla)', 'zh-CN': '更简洁的新订单:点一下即可添加菜品,铅笔图标打开选项,桌号在需要时弹出选择;外观更精致(卡片、按钮、大号数字)' },
      { ro: 'Casier rămâne doar program Windows: instalator Setup (.exe), într-o fereastră proprie, fără Edge; versiunea Android (APK) a Casierului a fost retrasă', sk: 'Pokladňa zostáva len ako program pre Windows: inštalátor Setup (.exe), vlastné okno, bez Edge; verzia pre Android (APK) bola zrušená', 'zh-CN': '收银应用仅保留 Windows 版:Setup 安装程序(.exe),独立窗口运行,不使用 Edge;已取消 Android 版(APK)' },
      { ro: 'Comandă rapidă cu coduri: fiecare preparat are un cod; la „Comandă nouă” tastezi numărul comenzii (1–19), codul și cantitatea, Enter adaugă în listă, iar la final comanda se trimite în bucătărie', sk: 'Rýchla objednávka s kódmi: každé jedlo má kód; v „Nová objednávka“ zadáte číslo objednávky (1–19), kód a množstvo, Enter pridá do zoznamu a na konci objednávku pošlete do kuchyne', 'zh-CN': '代码快速下单:每道菜都有代码;在“新订单”中依次输入订单号(1–19)、菜品代码和数量,回车加入清单,完成后发送到厨房' },
      { ro: 'Traducere automată: scrii numele preparatului în limba ta, iar celelalte limbi se completează singure; bucătarul îl vede în limba lui (de ex. chineză), chiar dacă tu lucrezi în slovacă', sk: 'Automatický preklad: názov jedla napíšete vo svojom jazyku a ostatné jazyky sa doplnia samy; kuchár ho vidí vo svojom jazyku (napr. po čínsky), aj keď vy pracujete po slovensky', 'zh-CN': '自动翻译:用自己的语言输入菜名,其他语言自动补全;即使你使用斯洛伐克语,厨师看到的也是自己语言(如中文)的名称' },
      { ro: 'Numerele comenzilor merg de la 1 la maximul ales (se schimbă din Stații & tablete)', sk: 'Čísla objednávok idú od 1 po zvolené maximum (mení sa v Stanice a tablety)', 'zh-CN': '订单编号从 1 到所设最大值(可在“工位与平板”中修改)' },
      { ro: 'Temă neagră mată (implicită): plată, fără transparență și fără tranziții între ecrane', sk: 'Matná čierna téma (predvolená): plochá, bez priehľadnosti a prechodov medzi obrazovkami', 'zh-CN': '哑光黑主题(默认):扁平风格,无透明效果,界面切换无过渡动画' },
      { ro: 'Aspect premium: temă întunecată (sau automată, seara), ecran de pornire cu siglă, animații fine, culori de stare identice peste tot și bară de progres pe fiecare comandă', sk: 'Prémiový vzhľad: tmavý motív (aj automatický večer), úvodná obrazovka s logom, jemné animácie, jednotné farby stavov a ukazovateľ priebehu pri každej objednávke', 'zh-CN': '高级外观:深色主题(含傍晚自动切换)、带标志的启动画面、细腻动画、统一的状态颜色,每个订单都有进度条' },
      { ro: 'Ghid la prima pornire: 4 pași spre prima comandă (preparate, tabletă de bucătărie, prima comandă)', sk: 'Sprievodca pri prvom spustení: 4 kroky k prvej objednávke (jedlá, kuchynský tablet, prvá objednávka)', 'zh-CN': '首次使用向导:4 步到第一份订单(菜品、厨房平板、发送订单)' },
      { ro: 'Comenzi fără poze: apare doar denumirea preparatului', sk: 'Objednávky bez fotiek: zobrazuje sa len názov jedla', 'zh-CN': '订单不再显示照片:只显示菜品名称' },
      { ro: 'Stoc reparat: + și − răspund imediat, apăsările rapide se adună, cantitatea se poate scrie de mână', sk: 'Zásoby opravené: + a − reagujú okamžite, rýchle stlačenia sa sčítajú, množstvo možno zadať ručne', 'zh-CN': '库存已修复:+ 和 − 即时响应,快速点击会累加,可手动输入数量' },
      { ro: 'Redesign: meniu grupat (Servire / Administrare), comenzi cu filtre și timp scurs, masă aleasă din butoane, stoc compact cu căutare, „Adaugă tabletă” într-un singur loc', sk: 'Nový dizajn: zoskupené menu, objednávky s filtrami a uplynulým časom, výber stola tlačidlami, kompaktné zásoby s vyhľadávaním, „Pridať tablet” na jednom mieste', 'zh-CN': '全新设计:分组菜单、带筛选和用时的订单、按钮选桌、紧凑库存与搜索、统一的“添加平板”入口' },
      { ro: 'Setări noi: listă cu iconiță, titlu și descriere', sk: 'Nové nastavenia: zoznam s ikonou, názvom a popisom', 'zh-CN': '全新设置页:图标、标题和说明列表' },
      { ro: 'Stoc complet: adaugi materii prime (supe, paste, rață…) cu cantitate, iar la „Gata” se scad automat; toate preparatele din meniu apar în stoc', sk: 'Kompletné zásoby: pridáte suroviny (polievky, cestoviny, kačica…) s množstvom, pri „Hotovo” sa automaticky odpočítajú; všetky jedlá z menu sú v zásobách', 'zh-CN': '完整库存:添加原料(汤、意面、鸭等)及数量,点“完成”自动扣减;菜单中所有菜品都出现在库存中' },
      { ro: 'Alertă de stoc scăzut pentru stația care face preparatul', sk: 'Upozornenie na nízke zásoby pre stanicu, ktorá jedlo pripravuje', 'zh-CN': '库存不足时提醒负责该菜品的工位' },
      { ro: 'Meniuri pliabile cu iconițe monocrome, în stil Ocean Glass', sk: 'Skladacie ponuky s monochromatickými ikonami v štýle Ocean Glass', 'zh-CN': '可折叠菜单,单色线条图标,Ocean Glass 风格' },
      { ro: 'Comandă nouă fără ospătar: alegi doar masa', sk: 'Nová objednávka bez čašníka: vyberiete len stôl', 'zh-CN': '新订单不再需要服务员,只需选择桌号' },
      { ro: 'Stație automată după preparat sau aleasă manual', sk: 'Stanica automaticky podľa jedla alebo ručne', 'zh-CN': '按菜品自动分配工位,或手动选择' },
      { ro: 'Iconiță nouă a aplicației', sk: 'Nová ikona aplikácie', 'zh-CN': '全新应用图标' },
    ],
  },
  kitchen: {
    name: 'RestoOcean Bucătărie',
    tagline: { ro: 'Comenzile stației tale, clare și la timp', sk: 'Objednávky vašej stanice, prehľadne a načas', 'zh-CN': '您工位的订单,清晰及时' },
    description: {
      ro: 'Aplicația bucătăriei: vezi pe tabletă doar comenzile stației tale, cu fără/extra și cronometru, marchezi preparatele „gata", urmărești stocul și istoricul. Se conectează doar scanând un cod QR din Casier. Funcționează în română, slovacă și chineză.',
      sk: 'Aplikácia pre kuchyňu: na tablete vidíte len objednávky svojej stanice s „bez/extra" a časovačom, označujete jedlá ako hotové, sledujete zásoby a históriu. Pripája sa len naskenovaním QR kódu z pokladne. Funguje v rumunčine, slovenčine a čínštine.',
      'zh-CN': '厨房应用:平板上只显示本工位的订单(含“不要/加料”和计时),可标记完成,查看库存和历史。只需扫描收银台的二维码即可连接。支持罗马尼亚语、斯洛伐克语和中文。',
    },
    whatsNew: [
      { ro: 'Conectare doar prin cod QR: apeși „Scanează codul QR” și îndrepți camera spre codul din Casier; nu mai există nume și parolă', sk: 'Pripojenie len cez QR kód: stlačíte „Skenovať QR kód“ a namierite kameru na kód z pokladne; meno a heslo už neexistujú', 'zh-CN': '仅通过二维码连接:点“扫描二维码”,用相机对准收银台上的码;不再需要用户名和密码' },
      { ro: 'Dacă tableta a fost conectată greșit, apare un ecran clar cu butonul „Conectează din nou”; un cod care nu este de bucătărie este refuzat', sk: 'Ak bol tablet pripojený nesprávne, zobrazí sa jasná obrazovka s tlačidlom „Pripojiť znova“; kód, ktorý nie je kuchynský, sa odmietne', 'zh-CN': '若平板连接有误,会显示清晰的“重新连接”界面;非厨房代码将被拒绝' },
      { ro: 'Comenzi mai clare: carduri aliniate, butonul „Gata” mereu jos pe card, celelalte stații într-o secțiune discretă; aspect mai fin', sk: 'Prehľadnejšie objednávky: zarovnané karty, tlačidlo „Hotovo“ vždy dole na karte, ostatné stanice v nenápadnej sekcii; jemnejší vzhľad', 'zh-CN': '订单更清晰:卡片对齐,“完成”按钮固定在卡片底部,其他工位收进低调的区域;外观更精致' },
      { ro: 'Preparatele apar mereu în limba tabletei (de ex. chineză), tradusă automat din meniul casierului, indiferent în ce limbă lucrează casierul', sk: 'Jedlá sa vždy zobrazujú v jazyku tabletu (napr. po čínsky), automaticky preložené z menu pokladníka, nech pokladník pracuje v akomkoľvek jazyku', 'zh-CN': '菜品始终以平板的语言显示(如中文),由收银员的菜单自动翻译,无论收银员使用哪种语言' },
      { ro: 'Temă neagră mată (implicită), cu efectul transparent și tranzițiile între ecrane', sk: 'Matná čierna téma (predvolená) s priehľadným efektom a prechodmi medzi obrazovkami', 'zh-CN': '哑光黑主题(默认),保留透明效果和界面切换过渡' },
      { ro: 'Aspect premium: temă întunecată (sau automată, seara), ecran de pornire cu siglă, carduri care apar fin, culori de stare unice și bară de progres pe preparatele comenzii', sk: 'Prémiový vzhľad: tmavý motív (aj automatický večer), úvodná obrazovka s logom, jemne sa objavujúce karty, jednotné farby stavov a ukazovateľ priebehu jedál v objednávke', 'zh-CN': '高级外观:深色主题(含傍晚自动切换)、带标志的启动画面、卡片柔和出现、统一的状态颜色,订单菜品带进度条' },
      { ro: 'Vibrație scurtă la „Gata” și „Gata toate” (se oprește din Setări › Sunete)', sk: 'Krátke vibrácie pri „Hotovo“ a „Všetko hotové“ (vypnúť v Nastavenia › Zvuky)', 'zh-CN': '点击“完成”和“全部完成”时短暂振动(可在 设置 › 声音 中关闭)' },
      { ro: 'Bara de jos: îți alegi ordinea butoanelor și ce intră în bară (Setări › Bara de jos, pe telefon)', sk: 'Spodná lišta: zvolíte poradie tlačidiel a čo bude v lište (Nastavenia › Spodná lišta, na telefóne)', 'zh-CN': '底部栏:可自定义按钮顺序和内容(手机上:设置 › 底部栏)' },
      { ro: 'Comenzi fără poze: apare doar denumirea preparatului', sk: 'Objednávky bez fotiek: zobrazuje sa len názov jedla', 'zh-CN': '订单不再显示照片:只显示菜品名称' },
      { ro: 'Stoc reparat: + și − răspund imediat, apăsările rapide se adună, cantitatea se poate scrie de mână; un singur meniu pe telefon', sk: 'Zásoby opravené: + a − reagujú okamžite, rýchle stlačenia sa sčítajú, množstvo možno zadať ručne; jedno menu na telefóne', 'zh-CN': '库存已修复:+ 和 − 即时响应,快速点击会累加,可手动输入数量;手机上只保留一个菜单' },
      { ro: 'Redesign: meniu grupat (Servire / Administrare), bară jos pe telefon, comenzi cu filtre și timp scurs, masă aleasă din butoane, stoc compact cu căutare, „Adaugă tabletă” într-un singur loc', sk: 'Nový dizajn: zoskupené menu, spodná lišta na telefóne, objednávky s filtrami a uplynulým časom, výber stola tlačidlami, kompaktné zásoby s vyhľadávaním, „Pridať tablet” na jednom mieste', 'zh-CN': '全新设计:分组菜单、手机底部导航、带筛选和用时的订单、按钮选桌、紧凑库存与搜索、统一的“添加平板”入口' },
      { ro: 'Bucătărie: comenzi cu etichetă NOU, timp scurs colorat, „Gata” pe fiecare preparat și „Gata toate”', sk: 'Kuchyňa: označenie NOVÁ, farebný uplynulý čas, „Hotovo” pri každom jedle a „Všetko hotové”', 'zh-CN': '厨房:新订单标签、彩色用时、每道菜单独“完成”及“全部完成”' },
      { ro: 'Notificări cu ecranul stins: la comandă nouă sună și aprinde ecranul, chiar dacă aplicația e în fundal', sk: 'Upozornenia pri vypnutej obrazovke: pri novej objednávke zvoní a rozsvieti obrazovku, aj keď aplikácia beží na pozadí', 'zh-CN': '息屏通知:有新订单时响铃并点亮屏幕,即使应用在后台' },
      { ro: 'Setări noi: listă cu iconiță, titlu și descriere, iar pe telefon se deschide pe rând', sk: 'Nové nastavenia: zoznam s ikonou, názvom a popisom, na telefóne sa otvára po jednom', 'zh-CN': '全新设置页:图标、标题和说明列表,手机上逐级打开' },
      { ro: 'Stoc complet: adaugi materii prime (supe, paste, rață…) cu cantitate, iar la „Gata” se scad automat; toate preparatele din meniu apar în stoc', sk: 'Kompletné zásoby: pridáte suroviny (polievky, cestoviny, kačica…) s množstvom, pri „Hotovo” sa automaticky odpočítajú; všetky jedlá z menu sú v zásobách', 'zh-CN': '完整库存:添加原料(汤、意面、鸭等)及数量,点“完成”自动扣减;菜单中所有菜品都出现在库存中' },
      { ro: 'Alertă de stoc scăzut pentru stația care face preparatul', sk: 'Upozornenie na nízke zásoby pre stanicu, ktorá jedlo pripravuje', 'zh-CN': '库存不足时提醒负责该菜品的工位' },
      { ro: 'Se adaptează automat: format telefon pe telefon, format tabletă pe tabletă', sk: 'Automatické prispôsobenie: rozloženie pre telefón na telefóne, pre tablet na tablete', 'zh-CN': '自动适配:手机显示手机布局,平板显示平板布局' },
      { ro: 'Meniuri pliabile cu iconițe monocrome, în stil Ocean Glass', sk: 'Skladacie ponuky s monochromatickými ikonami v štýle Ocean Glass', 'zh-CN': '可折叠菜单,单色线条图标,Ocean Glass 风格' },
      { ro: 'Comenzile nu mai afișează numele ospătarului', sk: 'Objednávky už nezobrazujú meno čašníka', 'zh-CN': '订单不再显示服务员姓名' },
      { ro: 'Iconiță nouă a aplicației', sk: 'Nová ikona aplikácie', 'zh-CN': '全新应用图标' },
    ],
  },
};
