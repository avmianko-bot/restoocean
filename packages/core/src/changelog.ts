import type { Lang } from './domain/types';
export type AppKind = 'cashier' | 'kitchen' | 'console';

type L3 = Record<Lang, string>;
export interface AppInfo { name: string; tagline: L3; description: L3; whatsNew: L3[] }

/** Descrierea aplicației și „Ce e nou" – folosite în Setări › Despre și în fișa din magazinul de aplicații. */
export const APP_INFO: Record<AppKind, AppInfo> = {
  cashier: {
    name: 'RestoOcean Casier',
    tagline: { ro: 'Comenzi rapide, direct în bucătărie', sk: 'Rýchle objednávky priamo do kuchyne', 'zh-CN': '快速下单,直达厨房' },
    description: {
      ro: 'Aplicația casierului: iei comenzi pe masă, preparatele ajung automat la stația potrivită (sau o alegi manual), urmărești progresul în timp real, gestionezi meniul, stocul și conectezi tablete noi prin cod QR sau nume și parolă.',
      sk: 'Aplikácia pre pokladňu: zadávate objednávky podľa stola, jedlá idú automaticky na správnu stanicu (alebo ju vyberiete ručne), sledujete postup v reálnom čase, spravujete menu a zásoby a pripájate nové tablety cez QR kód alebo meno a heslo.',
      'zh-CN': '收银员应用:按桌号下单,菜品自动送到对应工位(也可手动选择),实时查看进度,管理菜单和库存,并可通过二维码或用户名密码连接新平板。',
    },
    whatsNew: [
      { ro: 'Comandă rapidă cu coduri: fiecare preparat are un cod; la „Comandă nouă” tastezi numărul comenzii (1–30), codul și cantitatea, Enter adaugă în listă, iar la final comanda se trimite în bucătărie', sk: 'Rýchla objednávka s kódmi: každé jedlo má kód; v „Nová objednávka“ zadáte číslo objednávky (1–30), kód a množstvo, Enter pridá do zoznamu a na konci objednávku pošlete do kuchyne', 'zh-CN': '代码快速下单:每道菜都有代码;在“新订单”中依次输入订单号(1–30)、菜品代码和数量,回车加入清单,完成后发送到厨房' },
      { ro: 'Traducere automată: scrii numele preparatului în limba ta, iar celelalte limbi se completează singure; bucătarul îl vede în limba lui (de ex. chineză), chiar dacă tu lucrezi în slovacă', sk: 'Automatický preklad: názov jedla napíšete vo svojom jazyku a ostatné jazyky sa doplnia samy; kuchár ho vidí vo svojom jazyku (napr. po čínsky), aj keď vy pracujete po slovensky', 'zh-CN': '自动翻译:用自己的语言输入菜名,其他语言自动补全;即使你使用斯洛伐克语,厨师看到的也是自己语言(如中文)的名称' },
      { ro: 'Numerele comenzilor merg acum de la 1 la 30 (se pot schimba din Consolă)', sk: 'Čísla objednávok idú teraz od 1 do 30 (možno zmeniť v Konzole)', 'zh-CN': '订单编号现为 1–30(可在控制台中修改)' },
      { ro: 'Casier și pentru Windows: program cu instalator Setup (.exe), într-o fereastră proprie, fără Edge', sk: 'Pokladňa aj pre Windows: program s inštalátorom Setup (.exe), vo vlastnom okne, bez Edge', 'zh-CN': '收银应用现已支持 Windows:提供 Setup 安装程序(.exe),独立窗口运行,不使用 Edge' },
      { ro: 'Temă neagră mată (implicită): pe telefon și tabletă păstrează efectul transparent și tranzițiile, pe calculator e plată, fără transparență și fără tranziții', sk: 'Matná čierna téma (predvolená): na telefóne a tablete zostáva priehľadný efekt a prechody, na počítači je plochá, bez priehľadnosti a prechodov', 'zh-CN': '哑光黑主题(默认):手机和平板保留透明效果与过渡动画,电脑上为纯平效果,无透明和过渡' },
      { ro: 'Aspect premium: temă întunecată (sau automată, seara), ecran de pornire cu siglă, animații fine, culori de stare identice peste tot și bară de progres pe fiecare comandă', sk: 'Prémiový vzhľad: tmavý motív (aj automatický večer), úvodná obrazovka s logom, jemné animácie, jednotné farby stavov a ukazovateľ priebehu pri každej objednávke', 'zh-CN': '高级外观:深色主题(含傍晚自动切换)、带标志的启动画面、细腻动画、统一的状态颜色,每个订单都有进度条' },
      { ro: 'Ghid la prima pornire: 4 pași spre prima comandă (preparate, tabletă de bucătărie, prima comandă)', sk: 'Sprievodca pri prvom spustení: 4 kroky k prvej objednávke (jedlá, kuchynský tablet, prvá objednávka)', 'zh-CN': '首次使用向导:4 步到第一份订单(菜品、厨房平板、发送订单)' },
      { ro: 'Vibrație scurtă la trimiterea comenzii, la „Marchează servită” și la + / − (se oprește din Setări › Sunete)', sk: 'Krátke vibrácie pri odoslaní objednávky, „Označiť ako podanú“ a + / − (vypnúť v Nastavenia › Zvuky)', 'zh-CN': '发送订单、标记已上菜以及 + / − 时短暂振动(可在 设置 › 声音 中关闭)' },
      { ro: 'Bara de jos: îți alegi ordinea butoanelor și ce intră în bară (Setări › Bara de jos, pe telefon)', sk: 'Spodná lišta: zvolíte poradie tlačidiel a čo bude v lište (Nastavenia › Spodná lišta, na telefóne)', 'zh-CN': '底部栏:可自定义按钮顺序和内容(手机上:设置 › 底部栏)' },
      { ro: 'Comenzi fără poze: apare doar denumirea preparatului', sk: 'Objednávky bez fotiek: zobrazuje sa len názov jedla', 'zh-CN': '订单不再显示照片:只显示菜品名称' },
      { ro: 'Stoc reparat: + și − răspund imediat, apăsările rapide se adună, cantitatea se poate scrie de mână; un singur meniu pe telefon', sk: 'Zásoby opravené: + a − reagujú okamžite, rýchle stlačenia sa sčítajú, množstvo možno zadať ručne; jedno menu na telefóne', 'zh-CN': '库存已修复:+ 和 − 即时响应,快速点击会累加,可手动输入数量;手机上只保留一个菜单' },
      { ro: 'Redesign: meniu grupat (Servire / Administrare), bară jos pe telefon, comenzi cu filtre și timp scurs, masă aleasă din butoane, stoc compact cu căutare, „Adaugă tabletă” într-un singur loc', sk: 'Nový dizajn: zoskupené menu, spodná lišta na telefóne, objednávky s filtrami a uplynulým časom, výber stola tlačidlami, kompaktné zásoby s vyhľadávaním, „Pridať tablet” na jednom mieste', 'zh-CN': '全新设计:分组菜单、手机底部导航、带筛选和用时的订单、按钮选桌、紧凑库存与搜索、统一的“添加平板”入口' },
      { ro: 'Notificări cu ecranul stins: la comandă nouă sună și aprinde ecranul, chiar dacă aplicația e în fundal', sk: 'Upozornenia pri vypnutej obrazovke: pri novej objednávke zvoní a rozsvieti obrazovku, aj keď aplikácia beží na pozadí', 'zh-CN': '息屏通知:有新订单时响铃并点亮屏幕,即使应用在后台' },
      { ro: 'Setări noi: listă cu iconiță, titlu și descriere, iar pe telefon se deschide pe rând', sk: 'Nové nastavenia: zoznam s ikonou, názvom a popisom, na telefóne sa otvára po jednom', 'zh-CN': '全新设置页:图标、标题和说明列表,手机上逐级打开' },
      { ro: 'Stoc complet: adaugi materii prime (supe, paste, rață…) cu cantitate, iar la „Gata” se scad automat; toate preparatele din meniu apar în stoc', sk: 'Kompletné zásoby: pridáte suroviny (polievky, cestoviny, kačica…) s množstvom, pri „Hotovo” sa automaticky odpočítajú; všetky jedlá z menu sú v zásobách', 'zh-CN': '完整库存:添加原料(汤、意面、鸭等)及数量,点“完成”自动扣减;菜单中所有菜品都出现在库存中' },
      { ro: 'Alertă de stoc scăzut pentru stația care face preparatul', sk: 'Upozornenie na nízke zásoby pre stanicu, ktorá jedlo pripravuje', 'zh-CN': '库存不足时提醒负责该菜品的工位' },
      { ro: 'Se adaptează automat: format telefon pe telefon, format tabletă pe tabletă', sk: 'Automatické prispôsobenie: rozloženie pre telefón na telefóne, pre tablet na tablete', 'zh-CN': '自动适配:手机显示手机布局,平板显示平板布局' },
      { ro: 'Meniuri pliabile cu iconițe monocrome, în stil Ocean Glass', sk: 'Skladacie ponuky s monochromatickými ikonami v štýle Ocean Glass', 'zh-CN': '可折叠菜单,单色线条图标,Ocean Glass 风格' },
      { ro: 'Comandă nouă fără ospătar: alegi doar masa', sk: 'Nová objednávka bez čašníka: vyberiete len stôl', 'zh-CN': '新订单不再需要服务员,只需选择桌号' },
      { ro: 'Stație automată după preparat sau aleasă manual', sk: 'Stanica automaticky podľa jedla alebo ručne', 'zh-CN': '按菜品自动分配工位,或手动选择' },
      { ro: 'Conectare tablete cu nume și parolă, pe lângă codul QR', sk: 'Pripojenie tabletov menom a heslom popri QR kóde', 'zh-CN': '除二维码外,支持用户名和密码连接平板' },
      { ro: 'Iconiță nouă a aplicației', sk: 'Nová ikona aplikácie', 'zh-CN': '全新应用图标' },
    ],
  },
  kitchen: {
    name: 'RestoOcean Bucătărie',
    tagline: { ro: 'Comenzile stației tale, clare și la timp', sk: 'Objednávky vašej stanice, prehľadne a načas', 'zh-CN': '您工位的订单,清晰及时' },
    description: {
      ro: 'Aplicația bucătăriei: vezi pe tabletă doar comenzile stației tale, cu fără/extra și cronometru, marchezi preparatele „gata", urmărești stocul și istoricul. Funcționează în română, slovacă și chineză.',
      sk: 'Aplikácia pre kuchyňu: na tablete vidíte len objednávky svojej stanice s „bez/extra" a časovačom, označujete jedlá ako hotové, sledujete zásoby a históriu. Funguje v rumunčine, slovenčine a čínštine.',
      'zh-CN': '厨房应用:平板上只显示本工位的订单(含“不要/加料”和计时),可标记完成,查看库存和历史。支持罗马尼亚语、斯洛伐克语和中文。',
    },
    whatsNew: [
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
      { ro: 'Conectare cu nume și parolă, pe lângă codul QR', sk: 'Prihlásenie menom a heslom popri QR kóde', 'zh-CN': '除二维码外,支持用户名和密码登录' },
      { ro: 'Comenzile nu mai afișează numele ospătarului', sk: 'Objednávky už nezobrazujú meno čašníka', 'zh-CN': '订单不再显示服务员姓名' },
      { ro: 'Iconiță nouă a aplicației', sk: 'Nová ikona aplikácie', 'zh-CN': '全新应用图标' },
    ],
  },
  console: {
    name: 'RestoOcean Consolă',
    tagline: { ro: 'Tot restaurantul, dintr-un singur loc', sk: 'Celá reštaurácia z jedného miesta', 'zh-CN': '整个餐厅,一处掌控' },
    description: {
      ro: 'Aplicația de administrare pentru PC: panou cu situația zilei, meniu, stații și praguri de stoc, backup-uri primite de la tablete, actualizări ZIP trimise către aplicații și conturi (nume și parolă) pentru tablete.',
      sk: 'Správcovská aplikácia pre PC: prehľad dňa, menu, stanice a limity zásob, zálohy z tabletov, ZIP aktualizácie pre aplikácie a účty (meno a heslo) pre tablety.',
      'zh-CN': '电脑端管理应用:当日概览、菜单、工位与库存阈值、平板备份、向应用推送 ZIP 更新,以及平板账号(用户名和密码)。',
    },
    whatsNew: [
      { ro: 'Numerele comenzilor sunt implicit de la 1 la 30 (se pot schimba din Stații și praguri)', sk: 'Čísla objednávok sú predvolene od 1 do 30 (možno zmeniť v Staniciach a prahoch)', 'zh-CN': '订单编号默认为 1–30(可在 工位与阈值 中修改)' },
      { ro: 'Temă neagră mată (implicită): plată, fără transparență și fără tranziții între ecrane; tema luminoasă și cea automată rămân în Setări › Afișaj', sk: 'Matná čierna téma (predvolená): plochá, bez priehľadnosti a prechodov medzi obrazovkami; svetlý a automatický motív zostávajú v Nastavenia › Zobrazenie', 'zh-CN': '哑光黑主题(默认):纯平效果,无透明和界面切换过渡;浅色和自动主题仍可在 设置 › 显示 中选择' },
      { ro: 'Aspect premium: temă întunecată (sau automată, seara), ecran de pornire cu siglă fără licărire albă, titlu pe un singur rând și slidere în stilul aplicației', sk: 'Prémiový vzhľad: tmavý motív (aj automatický večer), úvodná obrazovka s logom bez bieleho zablikania, názov na jednom riadku a posuvníky v štýle aplikácie', 'zh-CN': '高级外观:深色主题(含傍晚自动切换)、启动时无白屏闪烁的标志画面、标题单行显示、统一风格的滑块' },
      { ro: 'Parolă de consolă: o setezi la prima intrare, o ceri la pornire și o poți schimba din Setări › Securitate; fără nume de utilizator și fără creare de restaurant', sk: 'Heslo konzoly: nastavíte pri prvom vstupe, vyžiada sa pri spustení a zmeníte ho v Nastavenia › Zabezpečenie; bez používateľského mena a bez vytvárania reštaurácie', 'zh-CN': '控制台密码:首次进入时设置,每次启动时输入,可在 设置 › 安全 中修改;无需用户名,也无需创建餐厅' },
      { ro: 'Setări noi: listă cu iconiță, titlu și descriere, iar pe telefon se deschide pe rând', sk: 'Nové nastavenia: zoznam s ikonou, názvom a popisom, na telefóne sa otvára po jednom', 'zh-CN': '全新设置页:图标、标题和说明列表,手机上逐级打开' },
      { ro: 'Stoc complet: adaugi materii prime (supe, paste, rață…) cu cantitate, iar la „Gata” se scad automat; toate preparatele din meniu apar în stoc', sk: 'Kompletné zásoby: pridáte suroviny (polievky, cestoviny, kačica…) s množstvom, pri „Hotovo” sa automaticky odpočítajú; všetky jedlá z menu sú v zásobách', 'zh-CN': '完整库存:添加原料(汤、意面、鸭等)及数量,点“完成”自动扣减;菜单中所有菜品都出现在库存中' },
      { ro: 'Alertă de stoc scăzut pentru stația care face preparatul', sk: 'Upozornenie na nízke zásoby pre stanicu, ktorá jedlo pripravuje', 'zh-CN': '库存不足时提醒负责该菜品的工位' },
      { ro: 'Se adaptează automat: format telefon pe telefon, format tabletă pe tabletă', sk: 'Automatické prispôsobenie: rozloženie pre telefón na telefóne, pre tablet na tablete', 'zh-CN': '自动适配:手机显示手机布局,平板显示平板布局' },
      { ro: 'Meniu lateral pliabil: Setări se deschide cu subcategoriile dedesubt', sk: 'Skladacie bočné menu: Nastavenia sa rozbalia s podkategóriami', 'zh-CN': '可折叠侧边栏:设置展开后显示子分类' },
      { ro: 'Iconițe monocrome moderne și bare în stil Ocean Glass', sk: 'Moderné monochromatické ikony a lišty v štýle Ocean Glass', 'zh-CN': '现代单色图标与 Ocean Glass 风格栏' },
      { ro: 'Conturi pentru tablete cu nume și parolă (Stații și praguri)', sk: 'Účty pre tablety s menom a heslom (Stanice a limity)', 'zh-CN': '平板账号(用户名和密码),在“工位与阈值”中管理' },
      { ro: 'Iconiță nouă pentru aplicație și instalator', sk: 'Nová ikona aplikácie a inštalátora', 'zh-CN': '应用和安装程序的新图标' },
    ],
  },
};
