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
      { ro: '„Comenzi” are două părți: „Terminate”, cu „Gata de servit” pe fiecare, și „În lucru în bucătărie”', sk: '„Objednávky“ majú dve časti: „Hotové“, s nápisom „Hotová, na podávanie“, a „Pripravuje sa v kuchyni“', 'zh-CN': '“订单”分为两部分:“已完成”(标有“已完成,可上菜”)和“厨房制作中”' },
      { ro: 'Fiecare produs terminat de bucătar primește pe loc „Gata”, chiar dacă restul comenzii e încă în lucru', sk: 'Každé jedlo, ktoré kuchár dokončí, dostane hneď „Hotovo“, aj keď sa zvyšok objednávky ešte pripravuje', 'zh-CN': '厨师完成的每道菜会立即显示“完成”,即使订单其余部分仍在制作中' },
      { ro: 'Reparat: după pornire, Casierul afla târziu ce bifează bucătarul. Acum vede tot din prima secundă, la fel și stocul schimbat pe tabletă', sk: 'Opravené: po spustení sa Pokladňa neskoro dozvedela, čo kuchár označil. Teraz vidí všetko od prvej sekundy, aj zásoby zmenené na tablete', 'zh-CN': '已修复:启动后收银台不能及时看到厨师的勾选。现在从第一秒起实时显示,平板上修改的库存也一样' },
      { ro: 'Istoricul se salvează ca PDF, cu produsele vândute și fiecare comandă, pe perioada și bucătarul alese', sk: 'História sa dá uložiť ako PDF s predanými jedlami a každou objednávkou, za zvolené obdobie a kuchára', 'zh-CN': '历史可保存为 PDF,包含售出菜品和每个订单,可按时间段和厨师选择' },
      { ro: 'Istoricul se poate șterge pe perioada aleasă, doar din Casier. Dacă ai pus cod PIN, îl cere înainte', sk: 'Históriu možno vymazať za zvolené obdobie, iba z Pokladne. Ak máte nastavený PIN, najprv si ho vypýta', 'zh-CN': '可删除所选时间段的历史,仅限收银台操作。如已设置 PIN 码,会先要求输入' },
      { ro: 'Pornește singur cu Windows și stă lângă ceas, dacă alegi asta în Setări › Pornire', sk: 'Spustí sa sama s Windowsom a zostane pri hodinách, ak to zvolíte v Nastavenia › Spustenie', 'zh-CN': '可随 Windows 自动启动并驻留在时钟旁(设置 › 启动)' },
      { ro: 'Aspect nou în tot programul: fond închis, totul așezat pe aceleași linii, scris mai clar', sk: 'Nový vzhľad celého programu: tmavé pozadie, všetko pekne zarovnané, písmo jasnejšie', 'zh-CN': '全新界面:深色背景,排列整齐,文字更清晰' },
      { ro: '„Comandă nouă”: casetele, toate produsele și comanda stau alături, pe un singur ecran', sk: '„Nová objednávka“: políčka, všetky jedlá a objednávka sú vedľa seba na jednej obrazovke', 'zh-CN': '“新订单”:输入框、全部菜品和当前订单并排显示在同一屏' },
      { ro: 'Etichetele au butoane lângă produse, „− fără” și „+ cu”. Din tastatură merg la fel ca până acum', sk: 'Štítky majú pri jedlách tlačidlá „− bez“ a „+ plus“. Z klávesnice fungujú rovnako ako doteraz', 'zh-CN': '标签在菜品旁有“− 不要”和“+ 加”按钮,键盘输入方式不变' },
      { ro: 'Se potrivește singur cu ecranul: pe un laptop mic încape tot, pe un monitor mare scrisul crește', sk: 'Samo sa prispôsobí obrazovke: na malom notebooku sa zmestí všetko, na veľkom monitore písmo narastie', 'zh-CN': '自动适应屏幕:小笔记本上全部显示,大显示器上文字变大' },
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
      { ro: 'Ce bifezi aici se vede la Casier în aceeași clipă, produs cu produs', sk: 'Čo tu označíte ako hotové, vidí Pokladňa v tej istej chvíli, jedlo po jedle', 'zh-CN': '在这里勾选的每道菜,收银台会立即看到' },
      { ro: 'Produsele, stocul și etichetele schimbate la Casier apar pe loc pe tabletă, fără repornire', sk: 'Jedlá, zásoby a štítky zmenené v Pokladni sa hneď ukážu na tablete, bez reštartu', 'zh-CN': '收银台修改的菜品、库存和标签会立即显示在平板上,无需重启' },
      { ro: 'Aspect nou: comenzile sunt cartele egale, trei pe rând, iar cu tableta în picioare două', sk: 'Nový vzhľad: objednávky sú rovnaké karty, tri v rade, a keď tablet stojí na výšku, dve', 'zh-CN': '全新界面:订单为大小一致的卡片,横屏每行三张,竖屏每行两张' },
      { ro: 'Meniul stă sus, pe un singur rând, cu ora mare. Comenzile au tot ecranul', sk: 'Menu je hore v jednom riadku s veľkými hodinami. Objednávky majú celú obrazovku', 'zh-CN': '菜单移到顶部,只占一行,并显示大号时间,订单占满整个屏幕' },
      { ro: 'Pe banda de sus a comenzii vezi tot: numărul mare, ce e special la ea și minutele', sk: 'Na páse hore na objednávke vidíte všetko: veľké číslo, čo je na nej zvláštne, a minúty', 'zh-CN': '订单顶部横条一目了然:大号单号、特殊说明和等待分钟数' },
      { ro: 'O culoare, un singur înțeles: albastru = nouă, roșu = la pachet, galben = întârzie', sk: 'Jedna farba, jeden význam: modrá = nová, červená = so sebou, žltá = mešká', 'zh-CN': '每种颜色只有一个含义:蓝色=新订单,红色=打包,黄色=超时' },
      { ro: 'Fiecare produs are o bifă mare, iar „Gata toate” ține toată lățimea cartelei', sk: 'Každé jedlo má veľké políčko na označenie a „Všetko hotové“ je na celú šírku karty', 'zh-CN': '每道菜都有大勾选框,“全部完成”按钮与卡片同宽' },
      { ro: 'Notificările stau pe rândul „Total de gătit” și nu mai acoperă comenzile', sk: 'Oznámenia sú v riadku „Spolu pripraviť“ a už nezakrývajú objednávky', 'zh-CN': '通知显示在“待做总数”一行,不再遮挡订单' },
    ],
  },
};
