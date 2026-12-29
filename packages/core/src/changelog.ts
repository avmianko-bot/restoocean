import type { Lang } from './domain/types';
export type AppKind = 'cashier' | 'kitchen';

type L3 = Record<Lang, string>;
export interface AppInfo { name: string; tagline: L3; description: L3; whatsNew: L3[] }

/** Descrierea aplicației și „Ce e nou" – folosite în Setări › Despre și în fișa din magazinul de aplicații. Cele mai noi sunt primele; ce nu mai există se scoate de aici (istoricul complet e în CHANGELOG.md). */
export const APP_INFO: Record<AppKind, AppInfo> = {
  cashier: {
    name: 'RestoOcean Casier',
    tagline: { ro: 'Comenzi rapide, din casă direct pe tableta bucătarului', sk: 'Rýchle objednávky z pokladne priamo na tablet kuchára', 'zh-CN': '快速下单,从收银台直达厨师平板' },
    description: {
      ro: 'Aplicația casierului: scrii numărul comenzii, codul, cantitatea și bucătarul, cu Enter după fiecare, iar comanda ajunge pe tableta lui. Un minus sau un plus după cod pune o etichetă („fără ceapă”, „+ ceapă”), iar litera O face comanda „la pachet”, cu margine roșie. Fiecare bucătar are culoarea lui, vezi pe loc ce e gata, ții produsele și stocul pe un singur ecran, adaugi sau ștergi bucătari când vrei (tableta se conectează cu un cod QR) și păstrezi copii de siguranță. Când pică internetul, comenzile așteaptă și pleacă singure, iar versiunile noi se instalează dintr-un buton. Funcționează în română, slovacă și chineză.',
      sk: 'Aplikácia pre pokladňu: napíšete číslo objednávky, kód jedla, množstvo a kuchára, po každom stlačíte Enter a objednávka je na jeho tablete. Mínus alebo plus za kódom pridá štítok („bez: cibuľa“, „+ cibuľa“) a písmeno O ju označí „so sebou“ s červeným okrajom. Každý kuchár má svoju farbu, hneď vidíte, čo je hotové, jedlá a zásoby máte na jednej obrazovke, kuchárov pridávate alebo mažete kedykoľvek (tablet sa pripojí QR kódom) a uchovávate zálohy. Keď vypadne internet, objednávky počkajú a odídu samy, a nové verzie nainštalujete jedným tlačidlom. Funguje v rumunčine, slovenčine a čínštine.',
      'zh-CN': '收银员应用:依次输入订单号、菜品代码、数量和厨师,每项后按回车,订单即送到该厨师的平板。在代码后加减号或加号即可贴标签(“不要洋葱”“+ 洋葱”),输入字母 O 即为“打包”,订单带红色边框。每位厨师都有自己的颜色,可实时查看完成情况,菜品与库存在同一页面,可随时添加或删除厨师(平板扫码连接),并保留备份。断网时订单会等待并自动发送,新版本一键安装。支持罗马尼亚语、斯洛伐克语和中文。',
    },
    whatsNew: [
      { ro: 'Fiecare bucătar are culoarea lui, pe comenzi, la „Comandă nouă” și la produse. O schimbi la Bucătari, cu creionul', sk: 'Každý kuchár má svoju farbu na objednávkach, v „Nová objednávka“ aj pri jedlách. Zmeníte ju v Kuchári, ceruzkou', 'zh-CN': '每位厨师都有自己的颜色,显示在订单、“新订单”和菜品列表中。在“厨师”里点铅笔即可更改' },
      { ro: 'Comanda gata de servit trece prima la „Comenzi”', sk: 'Objednávka pripravená na vydanie je v „Objednávky“ prvá', 'zh-CN': '可以上菜的订单在“订单”中排在最前面' },
      { ro: 'Cantitatea sare în ochi: „2×”, „3×” pe fond colorat', sk: 'Množstvo je hneď vidieť: „2×“, „3×“ na farebnom podklade', 'zh-CN': '份数更醒目:“2×”“3×”带彩色底' },
      { ro: 'Mai multe produse pe ecran la „Comandă nouă” și la „Produse & stoc”: rânduri mai scunde, cu codul și numele alături', sk: 'Viac jedál na obrazovke v „Nová objednávka“ aj v „Jedlá a zásoby“: nižšie riadky, kód a názov vedľa seba', 'zh-CN': '“新订单”和“菜品与库存”一屏显示更多菜品:行更矮,代码和名称并排' },
      { ro: 'Eticheta „+ CEAPĂ” e toată verde, iar „FĂRĂ CEAPĂ” rămâne albă', sk: 'Štítok „+ CIBUĽA“ je celý zelený a „BEZ: CIBUĽA“ ostáva biely', 'zh-CN': '“+ 洋葱”标签整块为绿色,“不要洋葱”仍为白色' },
      { ro: 'Textele mici sunt mai clare și se citesc ușor', sk: 'Malé texty sú zreteľnejšie a ľahko sa čítajú', 'zh-CN': '小字更清晰,更容易看清' },
      { ro: 'Delogare, jos în meniu: restaurantul rămâne pe calculator, iar tu intri înapoi cu o apăsare, fără cod. Poți ține mai multe restaurante pe același calculator', sk: 'Odhlásenie dole v menu: reštaurácia ostane v počítači a vrátite sa jedným stlačením, bez kódu. V jednom počítači môžete mať viac reštaurácií', 'zh-CN': '菜单底部新增“退出登录”:餐厅保留在电脑上,点一下就能回来,不需要代码。一台电脑可以有多家餐厅' },
      { ro: '„La pachet” din cod: scrii O (sau 0) singur ori lipit de cod, ca 12O. Comanda are margine roșie, aici și pe tabletă', sk: '„So sebou“ cez kód: napíšete O (alebo 0) samostatne alebo hneď za kódom, napríklad 12O. Objednávka má červený okraj tu aj na tablete', 'zh-CN': '用代码标记“打包”:单独输入 O(或 0),或直接加在代码后,如 12O。订单在这里和平板上都有红色边框' },
      { ro: 'Scris mai mic în comandă: 5 produse se văd toate, fără derulare', sk: 'Menšie písmo v objednávke: 5 jedál vidíte naraz, bez posúvania', 'zh-CN': '订单文字更小:5 道菜一屏显示,无需滚动' },
      { ro: 'Culoarea butonului „Servită” o alegi tu: Setări › Afișaj', sk: 'Farbu tlačidla „Podaná“ si vyberiete sami: Nastavenia › Zobrazenie', 'zh-CN': '“已上菜”按钮的颜色可自选:设置 › 显示' },
      { ro: 'Numele restaurantului se schimbă din aplicație, cu creionul de lângă el', sk: 'Názov reštaurácie zmeníte priamo v aplikácii, ceruzkou vedľa neho', 'zh-CN': '餐厅名称可直接在应用中修改,点名称旁的铅笔即可' },
      { ro: 'Comenzile întârziate sunt cu galben, ca roșul să însemne doar „La pachet”', sk: 'Meškajúce objednávky sú žlté, aby červená znamenala len „So sebou“', 'zh-CN': '超时订单改为黄色,红色只表示“打包”' },
      { ro: 'Iconiță nouă pentru fiecare aplicație: bonul e Casierul, boneta e Bucătăria', sk: 'Nová ikona pre každú aplikáciu: účtenka je Pokladňa, kuchárska čiapka je Kuchyňa', 'zh-CN': '每个应用都有新图标:小票是收银台,厨师帽是厨房' },
    ],
  },
  kitchen: {
    name: 'RestoOcean Bucătărie',
    tagline: { ro: 'Comenzile tale pe tabletă, clare și la timp', sk: 'Vaše objednávky na tablete, prehľadne a načas', 'zh-CN': '订单显示在平板上,清晰及时' },
    description: {
      ro: 'Aplicația bucătarului: vezi pe tabletă doar comenzile trimise ție, cu etichete („fără ceapă”, „+ ceapă”), mențiuni și cronometru, apeși „Gata” când ai terminat și vezi câte porții mai sunt. Comanda nouă are o bandă mare și sună până o atingi, cele la pachet au margine roșie, iar sus vezi cât ai de gătit în total. Tableta se conectează scanând un cod QR din Casier, iar bucătarul se schimbă dintr-o listă. Funcționează în română, slovacă și chineză.',
      sk: 'Aplikácia pre kuchára: na tablete vidíte len objednávky poslané vám, so štítkami („bez: cibuľa“, „+ cibuľa“), poznámkami a časovačom, po dokončení stlačíte „Hotovo“ a vidíte, koľko porcií zostáva. Nová objednávka má veľký pás a zvoní, kým sa jej nedotknete, objednávky so sebou majú červený okraj a hore vidíte, koľko treba spolu navariť. Tablet sa pripojí naskenovaním QR kódu z pokladne a kuchára zmeníte výberom zo zoznamu. Funguje v rumunčine, slovenčine a čínštine.',
      'zh-CN': '厨师应用:平板上只显示发给你的订单(含“不要洋葱”“+ 洋葱”等标签、备注和计时),完成后点“完成”,并可查看剩余份数。新订单有醒目的横条,并一直响到你点一下,打包订单带红色边框,顶部显示一共要做多少。平板扫描收银台的二维码即可连接,从列表中即可更换厨师。支持罗马尼亚语、斯洛伐克语和中文。',
    },
    whatsNew: [
      { ro: 'Comanda nouă are sus o bandă mare, „COMANDĂ NOUĂ”, până o atingi', sk: 'Nová objednávka má hore veľký pás „NOVÁ OBJEDNÁVKA“, kým sa jej nedotknete', 'zh-CN': '新订单顶部有醒目的“新订单”横条,点一下后消失' },
      { ro: 'Ecran complet: barele Android dispar, comenzile au mai mult loc, iar ora stă în meniu. Se oprește din Setări › Afișaj', sk: 'Celá obrazovka: lišty Androidu zmiznú, objednávky majú viac miesta a čas je v menu. Vypnete to v Nastavenia › Zobrazenie', 'zh-CN': '全屏显示:隐藏安卓系统栏,订单空间更大,时间显示在菜单中。可在“设置 › 显示”中关闭' },
      { ro: 'Eticheta „+ CEAPĂ” e toată verde, „FĂRĂ CEAPĂ” rămâne albă, iar cele lungi stau pe un singur rând', sk: 'Štítok „+ CIBUĽA“ je celý zelený, „BEZ: CIBUĽA“ ostáva biely a dlhé štítky sú v jednom riadku', 'zh-CN': '“+ 洋葱”标签整块为绿色,“不要洋葱”仍为白色,长标签只占一行' },
      { ro: 'Produsele unei comenzi rămân la locul lor când bifezi unul', sk: 'Jedlá v objednávke ostávajú na svojom mieste, keď jedno označíte', 'zh-CN': '勾选一道菜后,订单里的菜品位置不再变动' },
      { ro: 'Textele mici sunt mai clare și se citesc ușor', sk: 'Malé texty sú zreteľnejšie a ľahko sa čítajú', 'zh-CN': '小字更清晰,更容易看清' },
      { ro: 'Delogare, jos în meniu: schimbi bucătarul de pe tabletă alegându-l din listă, fără cod QR', sk: 'Odhlásenie dole v menu: kuchára na tablete zmeníte výberom zo zoznamu, bez QR kódu', 'zh-CN': '菜单底部新增“退出登录”:从列表中选名字即可更换平板上的厨师,无需扫码' },
      { ro: 'Comanda „La pachet” are margine roșie și scrie mare, sus, „LA PACHET”', sk: 'Objednávka „So sebou“ má červený okraj a hore veľký nápis „SO SEBOU“', 'zh-CN': '“打包”订单有红色边框,顶部有醒目的“打包”字样' },
      { ro: 'Încap pe ecran 6 comenzi cu câte 5 produse, fără derulare', sk: 'Na obrazovku sa zmestí 6 objednávok po 5 jedál, bez posúvania', 'zh-CN': '一屏可显示 6 个订单,每单 5 道菜,无需滚动' },
      { ro: 'Culoarea butonului „Gata” o alegi tu: Setări › Afișaj', sk: 'Farbu tlačidla „Hotovo“ si vyberiete sami: Nastavenia › Zobrazenie', 'zh-CN': '“完成”按钮的颜色可自选:设置 › 显示' },
      { ro: 'Comenzile întârziate sunt cu galben, ca roșul să însemne doar „La pachet”', sk: 'Meškajúce objednávky sú žlté, aby červená znamenala len „So sebou“', 'zh-CN': '超时订单改为黄色,红色只表示“打包”' },
      { ro: 'Iconiță nouă pentru fiecare aplicație: bonul e Casierul, boneta e Bucătăria', sk: 'Nová ikona pre každú aplikáciu: účtenka je Pokladňa, kuchárska čiapka je Kuchyňa', 'zh-CN': '每个应用都有新图标:小票是收银台,厨师帽是厨房' },
    ],
  },
};
