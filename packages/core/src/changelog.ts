import type { Lang } from './domain/types';
export type AppKind = 'cashier' | 'kitchen';

type L3 = Record<Lang, string>;
export interface AppInfo { name: string; tagline: L3; description: L3; whatsNew: L3[] }

/** Descrierea aplicației și „Ce e nou" – folosite în Setări › Despre și în fișa din magazinul de aplicații. Cele mai noi sunt primele; ce nu mai există se scoate de aici (istoricul complet e în CHANGELOG.md). */
export const APP_INFO: Record<AppKind, AppInfo> = {
  cashier: {
    name: 'RestoOcean Casier',
    tagline: { ro: 'Comenzi rapide, direct în bucătărie', sk: 'Rýchle objednávky priamo do kuchyne', 'zh-CN': '快速下单,直达厨房' },
    description: {
      ro: 'Aplicația casierului: scrii numărul comenzii, codul, cantitatea și bucătarul, cu Enter după fiecare, iar comanda ajunge pe tableta lui. Vezi pe loc ce e gata, ții produsele și stocul pe un singur ecran, adaugi sau ștergi bucătari când vrei (tableta se conectează cu un cod QR) și păstrezi copii de siguranță.',
      sk: 'Aplikácia pre pokladňu: napíšete číslo objednávky, kód jedla, množstvo a kuchára, po každom stlačíte Enter a objednávka je na jeho tablete. Hneď vidíte, čo je hotové, jedlá a zásoby máte na jednej obrazovke, kuchárov pridávate alebo mažete kedykoľvek (tablet sa pripojí QR kódom) a uchovávate zálohy.',
      'zh-CN': '收银员应用:依次输入订单号、菜品代码、数量和厨师,每项后按回车,订单即送到该厨师的平板。实时查看完成情况,菜品与库存在同一页面,可随时添加或删除厨师(平板扫码连接),并保留备份。',
    },
    whatsNew: [
      { ro: 'Comandă nouă cu patru casete: Nr. comandă, Cod comandă, Cantitate, Bucătar. Enter te duce la următoarea, iar la Bucătar trimite comanda; masa nu se mai cere', sk: 'Nová objednávka so štyrmi políčkami: Č. objednávky, Kód jedla, Množstvo, Kuchár. Enter vás posunie ďalej a pri políčku Kuchár objednávku odošle; stôl sa už nezadáva', 'zh-CN': '新订单有四个输入框:订单号、菜品代码、数量、厨师。按回车进入下一项,在“厨师”处按回车即发送;不再需要桌号' },
      { ro: 'Mai multe produse într-o comandă: după cantitate scrii alt cod; când ai terminat, Enter pe caseta goală te duce la bucătar. Dacă ai greșit, „Corectează” ia înapoi ultima comandă', sk: 'Viac jedál v jednej objednávke: po množstve napíšete ďalší kód; keď skončíte, Enter v prázdnom políčku vás posunie ku kuchárovi. Ak ste sa pomýlili, „Opraviť“ vezme poslednú objednávku späť', 'zh-CN': '一单多道菜:输入数量后可继续输入下一个代码;全部输完后,在空框中按回车即可选择厨师。写错了可用“更正”收回上一单' },
      { ro: 'Fiecare bucătar are numărul lui (1, 2, 3) și se poate șterge oricând din „Bucătari”, la fel și tabletele; alt bucătar îi preia produsele și comenzile în lucru', sk: 'Každý kuchár má svoje číslo (1, 2, 3) a kedykoľvek ho môžete vymazať v „Kuchári“, rovnako aj tablety; jeho jedlá a rozrobené objednávky prevezme iný kuchár', 'zh-CN': '每位厨师都有自己的编号(1、2、3),可随时在“厨师”中删除,平板也一样;其菜品和进行中的订单由另一位厨师接手' },
      { ro: '„Stoc” și „Meniu & poze” sunt acum un singur ecran, „Produse & stoc”: scrii codul, numele și câte porții ai, cu Enter după fiecare. Fără materie primă și fără ingrediente', sk: 'Zásoby a menu sú teraz na jednej obrazovke „Jedlá a zásoby“: napíšete kód, názov a počet porcií, po každom Enter. Bez surovín a bez ingrediencií', 'zh-CN': '库存与菜单合并为一个页面“菜品与库存”:输入代码、名称和份数,每项后按回车。不再有原料和配料' },
      { ro: 'Când o comandă e gata, o închizi cu „Servită” chiar din notificare; „E deja servită” închide și o comandă la care bucătarul a uitat să apese „Gata”', sk: 'Hotovú objednávku uzavriete tlačidlom „Podaná“ priamo v upozornení; „Už je podaná“ uzavrie aj objednávku, pri ktorej kuchár zabudol stlačiť „Hotovo“', 'zh-CN': '订单完成后,可直接在通知中点“已上菜”关闭;若厨师忘记点“完成”,用“其实已上菜”也能关闭' },
      { ro: 'Reparat: la comenzile cu mai multe produse, „Gata toate” anunță de fiecare dată casierul, iar pe internet slab aceeași comandă nu mai pleacă de două ori', sk: 'Opravené: pri objednávkach s viacerými jedlami „Všetko hotové“ vždy upozorní pokladňu a pri slabom internete sa tá istá objednávka neodošle dvakrát', 'zh-CN': '已修复:多道菜的订单点“全部完成”后收银台每次都会收到通知;网络不佳时同一订单不会重复发送' },
      { ro: 'Aranjezi meniul cum vrei: „Aranjează meniul” (jos, în meniul din stânga) sau Setări › Afișaj mută cu săgeți toate butoanele', sk: 'Menu si usporiadate podľa seba: „Usporiadať menu“ (dole v ľavom paneli) alebo Nastavenia › Zobrazenie presúva šípkami všetky tlačidlá', 'zh-CN': '菜单顺序随你安排:左侧菜单底部的“调整菜单顺序”或 设置 › 显示 中可用箭头移动所有按钮' },
      { ro: 'Alegi culoarea aplicației (Setări › Afișaj): 8 culori gata făcute sau orice altă culoare, iar fundalul temei întunecate poate fi negru sau colorat', sk: 'Vyberiete si farbu aplikácie (Nastavenia › Zobrazenie): 8 hotových farieb alebo ľubovoľnú inú; pozadie tmavej témy môže byť čierne alebo farebné', 'zh-CN': '可选择应用颜色(设置 › 显示):8 种现成颜色或任意自定义颜色,深色主题背景可选黑色或彩色' },
      { ro: 'Conectare fără nume și parolă: la „Bucătari” apeși „Conectează tabletă”, iar tableta scanează codul QR', sk: 'Pripojenie bez mena a hesla: v „Kuchári“ stlačíte „Pripojiť tablet“ a tablet naskenuje QR kód', 'zh-CN': '连接无需用户名和密码:在“厨师”中点“连接平板”,用平板扫描二维码即可' },
      { ro: 'Traducere automată: scrii numele produsului în limba ta, iar bucătarul îl vede în limba lui (de ex. chineză), chiar dacă tu lucrezi în slovacă', sk: 'Automatický preklad: názov jedla napíšete vo svojom jazyku a kuchár ho vidí vo svojom (napr. po čínsky), aj keď vy pracujete po slovensky', 'zh-CN': '自动翻译:用自己的语言输入菜名,厨师看到的是他自己语言(如中文)的名称,即使你使用斯洛伐克语' },
    ],
  },
  kitchen: {
    name: 'RestoOcean Bucătărie',
    tagline: { ro: 'Comenzile tale, clare și la timp', sk: 'Vaše objednávky, prehľadne a načas', 'zh-CN': '您的订单,清晰及时' },
    description: {
      ro: 'Aplicația bucătarului: vezi pe tabletă doar comenzile trimise ție, cu extra, mențiuni și cronometru, apeși „Gata” când ai terminat și vezi câte porții mai sunt. Se conectează doar scanând un cod QR din Casier. Funcționează în română, slovacă și chineză.',
      sk: 'Aplikácia pre kuchára: na tablete vidíte len objednávky poslané vám, s extra, poznámkami a časovačom, po dokončení stlačíte „Hotovo“ a vidíte, koľko porcií zostáva. Pripája sa len naskenovaním QR kódu z pokladne. Funguje v rumunčine, slovenčine a čínštine.',
      'zh-CN': '厨师应用:平板上只显示发给你的订单(含加料、备注和计时),完成后点“完成”,并可查看剩余份数。只需扫描收银台的二维码即可连接。支持罗马尼亚语、斯洛伐克语和中文。',
    },
    whatsNew: [
      { ro: '„Gata” apăsat din greșeală se poate anula 10 secunde, din notificare; comanda revine pe ecran și stocul la loc', sk: 'Omylom stlačené „Hotovo“ možno 10 sekúnd vrátiť priamo v upozornení; objednávka sa vráti na obrazovku a zásoby na pôvodný stav', 'zh-CN': '误点“完成”后 10 秒内可在通知中撤销;订单重新显示,库存也会恢复' },
      { ro: 'Stoc mai simplu: doar produsele tale, cu codul lor și câte porții mai sunt; fără materie primă și fără ingrediente', sk: 'Jednoduchšie zásoby: len vaše jedlá s ich kódom a počtom zostávajúcich porcií; bez surovín a bez ingrediencií', 'zh-CN': '库存更简单:只显示你的菜品、代码和剩余份数;不再有原料和配料' },
      { ro: 'Reparat: „Gata toate” anunță casierul de fiecare dată, și la comenzile cu mai multe produse', sk: 'Opravené: „Všetko hotové“ vždy upozorní pokladňu, aj pri objednávkach s viacerými jedlami', 'zh-CN': '已修复:“全部完成”每次都会通知收银台,多道菜的订单也一样' },
      { ro: 'Dacă bucătarul este șters sau tableta este scoasă din Casier, aplicația trece singură la ecranul de conectare și cere alt cod QR', sk: 'Ak je kuchár vymazaný alebo tablet odpojený v Pokladni, aplikácia sama prejde na obrazovku pripojenia a vyžiada nový QR kód', 'zh-CN': '若厨师被删除或平板在收银台被移除,应用会自动回到连接页面,重新扫描二维码即可' },
      { ro: 'Alegi culoarea aplicației (Setări › Afișaj): 8 culori gata făcute sau orice altă culoare, iar fundalul temei întunecate poate fi negru sau colorat', sk: 'Vyberiete si farbu aplikácie (Nastavenia › Zobrazenie): 8 hotových farieb alebo ľubovoľnú inú; pozadie tmavej témy môže byť čierne alebo farebné', 'zh-CN': '可选择应用颜色(设置 › 显示):8 种现成颜色或任意自定义颜色,深色主题背景可选黑色或彩色' },
      { ro: 'Conectare doar prin cod QR: apeși „Scanează codul QR de la Casier” și îndrepți camera spre codul din Casier; nu mai există nume și parolă', sk: 'Pripojenie len cez QR kód: stlačíte „Naskenujte QR kód z pokladne“ a namierite kameru na kód z pokladne; meno a heslo už neexistujú', 'zh-CN': '仅通过二维码连接:点“扫描收银台的二维码”,用相机对准屏幕上的码;不再需要用户名和密码' },
      { ro: 'Produsele apar mereu în limba tabletei (de ex. chineză), indiferent în ce limbă lucrează casierul', sk: 'Jedlá sa vždy zobrazujú v jazyku tabletu (napr. po čínsky), nech pokladník pracuje v akomkoľvek jazyku', 'zh-CN': '菜品始终以平板的语言显示(如中文),无论收银员使用哪种语言' },
      { ro: 'Notificări cu ecranul stins: la comandă nouă sună și aprinde ecranul, chiar dacă aplicația e în fundal', sk: 'Upozornenia pri vypnutej obrazovke: pri novej objednávke zvoní a rozsvieti obrazovku, aj keď aplikácia beží na pozadí', 'zh-CN': '息屏通知:有新订单时响铃并点亮屏幕,即使应用在后台' },
    ],
  },
};
