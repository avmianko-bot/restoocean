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
      ro: 'Aplicația casierului: scrii numărul comenzii, codul, cantitatea și bucătarul, cu Enter după fiecare, iar comanda ajunge pe tableta lui. Un minus sau un plus după cod pune o etichetă („fără ceapă”, „+ ceapă”), iar litera O face comanda „la pachet”, cu margine roșie. Vezi pe loc ce e gata, ții produsele și stocul pe un singur ecran, adaugi sau ștergi bucătari când vrei (tableta se conectează cu un cod QR) și păstrezi copii de siguranță. Când pică internetul, comenzile așteaptă și pleacă singure, iar versiunile noi se instalează dintr-un buton. Funcționează în română, slovacă și chineză.',
      sk: 'Aplikácia pre pokladňu: napíšete číslo objednávky, kód jedla, množstvo a kuchára, po každom stlačíte Enter a objednávka je na jeho tablete. Mínus alebo plus za kódom pridá štítok („bez: cibuľa“, „+ cibuľa“) a písmeno O ju označí „so sebou“ s červeným okrajom. Hneď vidíte, čo je hotové, jedlá a zásoby máte na jednej obrazovke, kuchárov pridávate alebo mažete kedykoľvek (tablet sa pripojí QR kódom) a uchovávate zálohy. Keď vypadne internet, objednávky počkajú a odídu samy, a nové verzie nainštalujete jedným tlačidlom. Funguje v rumunčine, slovenčine a čínštine.',
      'zh-CN': '收银员应用:依次输入订单号、菜品代码、数量和厨师,每项后按回车,订单即送到该厨师的平板。在代码后加减号或加号即可贴标签(“不要洋葱”“+ 洋葱”),输入字母 O 即为“打包”,订单带红色边框。实时查看完成情况,菜品与库存在同一页面,可随时添加或删除厨师(平板扫码连接),并保留备份。断网时订单会等待并自动发送,新版本一键安装。支持罗马尼亚语、斯洛伐克语和中文。',
    },
    whatsNew: [
      { ro: 'Delogare, jos în meniu: restaurantul rămâne pe calculator, iar tu intri înapoi cu o apăsare, fără cod. Poți ține mai multe restaurante pe același calculator', sk: 'Odhlásenie dole v menu: reštaurácia ostane v počítači a vrátite sa jedným stlačením, bez kódu. V jednom počítači môžete mať viac reštaurácií', 'zh-CN': '菜单底部新增“退出登录”:餐厅保留在电脑上,点一下就能回来,不需要代码。一台电脑可以有多家餐厅' },
      { ro: '„La pachet” din cod: scrii O (sau 0) singur ori lipit de cod, ca 12O. Comanda are margine roșie, aici și pe tabletă', sk: '„So sebou“ cez kód: napíšete O (alebo 0) samostatne alebo hneď za kódom, napríklad 12O. Objednávka má červený okraj tu aj na tablete', 'zh-CN': '用代码标记“打包”:单独输入 O(或 0),或直接加在代码后,如 12O。订单在这里和平板上都有红色边框' },
      { ro: 'Scris mai mic în comandă: 5 produse se văd toate, fără derulare', sk: 'Menšie písmo v objednávke: 5 jedál vidíte naraz, bez posúvania', 'zh-CN': '订单文字更小:5 道菜一屏显示,无需滚动' },
      { ro: 'Culoarea butonului „Servită” o alegi tu: Setări › Afișaj', sk: 'Farbu tlačidla „Podaná“ si vyberiete sami: Nastavenia › Zobrazenie', 'zh-CN': '“已上菜”按钮的颜色可自选:设置 › 显示' },
      { ro: 'Numele restaurantului se schimbă din aplicație, cu creionul de lângă el', sk: 'Názov reštaurácie zmeníte priamo v aplikácii, ceruzkou vedľa neho', 'zh-CN': '餐厅名称可直接在应用中修改,点名称旁的铅笔即可' },
      { ro: 'Comenzile întârziate sunt cu galben, ca roșul să însemne doar „La pachet”', sk: 'Meškajúce objednávky sú žlté, aby červená znamenala len „So sebou“', 'zh-CN': '超时订单改为黄色,红色只表示“打包”' },
      { ro: 'Iconiță nouă pentru fiecare aplicație: bonul e Casierul, boneta e Bucătăria', sk: 'Nová ikona pre každú aplikáciu: účtenka je Pokladňa, kuchárska čiapka je Kuchyňa', 'zh-CN': '每个应用都有新图标:小票是收银台,厨师帽是厨房' },
      { ro: 'Actualizare dintr-un buton: când apare o versiune nouă, Casierul îți spune, iar tu apeși „Actualizează”. Te anunță și când o tabletă a rămas la o versiune veche', sk: 'Aktualizácia jedným tlačidlom: keď vyjde nová verzia, Pokladňa vám to povie a vy stlačíte „Aktualizovať“. Upozorní vás aj na tablet so starou verziou', 'zh-CN': '一键更新:有新版本时收银台会提示,点“更新”即可。平板版本过旧时也会提醒' },
      { ro: 'Litera de după cod: 12E ajunge la bucătar pe un singur rând, produsul 12 împreună cu produsul E', sk: 'Písmeno za kódom: 12E príde kuchárovi v jednom riadku, jedlo 12 spolu s jedlom E', 'zh-CN': '代码后的字母:输入 12E,厨师看到的是同一行:菜品 12 加菜品 E' },
      { ro: 'Adaugi la o comandă deja trimisă: scrii același număr, iar produsul ajunge la ea cu semnul „Adăugat”', sk: 'Pridáte k už odoslanej objednávke: napíšete rovnaké číslo a jedlo k nej príde so značkou „Pridané“', 'zh-CN': '给已发送的订单加菜:输入同一订单号,新菜会加入该订单并标有“新加”' },
      { ro: 'Când pică internetul, comanda așteaptă la „Comenzi” și pleacă singură când revine', sk: 'Keď vypadne internet, objednávka počká v „Objednávky“ a odíde sama, keď sa vráti', 'zh-CN': '断网时订单会在“订单”中等待,网络恢复后自动发送' },
      { ro: '„S-a terminat”: oprești un produs fără să numeri stocul, de aici sau de pe tabletă, și îl pornești cu „Îl am din nou”', sk: '„Minulo sa“: jedlo zastavíte bez počítania zásob, odtiaľto alebo z tabletu, a zapnete ho cez „Znova je“', 'zh-CN': '“已售罄”:无需清点库存即可停售菜品,收银台和平板都能操作,有货时点“恢复供应”' },
    ],
  },
  kitchen: {
    name: 'RestoOcean Bucătărie',
    tagline: { ro: 'Comenzile tale pe tabletă, clare și la timp', sk: 'Vaše objednávky na tablete, prehľadne a načas', 'zh-CN': '订单显示在平板上,清晰及时' },
    description: {
      ro: 'Aplicația bucătarului: vezi pe tabletă doar comenzile trimise ție, cu etichete („fără ceapă”, „+ ceapă”), mențiuni și cronometru, apeși „Gata” când ai terminat și vezi câte porții mai sunt. Comenzile la pachet au margine roșie, sunetul se repetă până atingi comanda nouă, iar sus vezi cât ai de gătit în total. Tableta se conectează scanând un cod QR din Casier, iar bucătarul se schimbă dintr-o listă. Funcționează în română, slovacă și chineză.',
      sk: 'Aplikácia pre kuchára: na tablete vidíte len objednávky poslané vám, so štítkami („bez: cibuľa“, „+ cibuľa“), poznámkami a časovačom, po dokončení stlačíte „Hotovo“ a vidíte, koľko porcií zostáva. Objednávky so sebou majú červený okraj, zvuk sa opakuje, kým sa novej objednávky nedotknete, a hore vidíte, koľko treba spolu navariť. Tablet sa pripojí naskenovaním QR kódu z pokladne a kuchára zmeníte výberom zo zoznamu. Funguje v rumunčine, slovenčine a čínštine.',
      'zh-CN': '厨师应用:平板上只显示发给你的订单(含“不要洋葱”“+ 洋葱”等标签、备注和计时),完成后点“完成”,并可查看剩余份数。打包订单带红色边框,新订单提示音会重复直到你点一下,顶部显示一共要做多少。平板扫描收银台的二维码即可连接,从列表中即可更换厨师。支持罗马尼亚语、斯洛伐克语和中文。',
    },
    whatsNew: [
      { ro: 'Delogare, jos în meniu: schimbi bucătarul de pe tabletă alegându-l din listă, fără cod QR', sk: 'Odhlásenie dole v menu: kuchára na tablete zmeníte výberom zo zoznamu, bez QR kódu', 'zh-CN': '菜单底部新增“退出登录”:从列表中选名字即可更换平板上的厨师,无需扫码' },
      { ro: 'Comanda „La pachet” are margine roșie și scrie mare, sus, „LA PACHET”', sk: 'Objednávka „So sebou“ má červený okraj a hore veľký nápis „SO SEBOU“', 'zh-CN': '“打包”订单有红色边框,顶部有醒目的“打包”字样' },
      { ro: 'Încap pe ecran 6 comenzi cu câte 5 produse, fără derulare', sk: 'Na obrazovku sa zmestí 6 objednávok po 5 jedál, bez posúvania', 'zh-CN': '一屏可显示 6 个订单,每单 5 道菜,无需滚动' },
      { ro: 'Culoarea butonului „Gata” o alegi tu: Setări › Afișaj', sk: 'Farbu tlačidla „Hotovo“ si vyberiete sami: Nastavenia › Zobrazenie', 'zh-CN': '“完成”按钮的颜色可自选:设置 › 显示' },
      { ro: 'Comenzile întârziate sunt cu galben, ca roșul să însemne doar „La pachet”', sk: 'Meškajúce objednávky sú žlté, aby červená znamenala len „So sebou“', 'zh-CN': '超时订单改为黄色,红色只表示“打包”' },
      { ro: 'Iconiță nouă pentru fiecare aplicație: bonul e Casierul, boneta e Bucătăria', sk: 'Nová ikona pre každú aplikáciu: účtenka je Pokladňa, kuchárska čiapka je Kuchyňa', 'zh-CN': '每个应用都有新图标:小票是收银台,厨师帽是厨房' },
      { ro: 'Sunetul comenzii noi se repetă până o atingi', sk: 'Zvuk novej objednávky sa opakuje, kým sa jej nedotknete', 'zh-CN': '新订单提示音会重复,直到你点一下该订单' },
      { ro: 'Total de gătit: sus vezi cât ai de făcut din fiecare produs, adunat din toate comenzile', sk: 'Spolu na varenie: hore vidíte, koľko máte pripraviť z každého jedla, spočítané zo všetkých objednávok', 'zh-CN': '待做总数:顶部显示所有订单中每道菜一共要做多少份' },
      { ro: 'Ai apăsat „Gata” din greșeală? La „Ultimele terminate” găsești comanda și o aduci înapoi', sk: 'Stlačili ste „Hotovo“ omylom? V „Posledné hotové“ objednávku nájdete a vrátite ju späť', 'zh-CN': '误点了“完成”?在“最近完成”中可以找到订单并恢复' },
      { ro: 'Un produs pus mai târziu la o comandă are semnul „Adăugat”', sk: 'Jedlo pridané k objednávke neskôr má značku „Pridané“', 'zh-CN': '后来加进订单的菜品会标有“新加”' },
      { ro: '„S-a terminat”: oprești un produs de pe tabletă, iar Casierul nu îl mai poate comanda până îl pornești', sk: '„Minulo sa“: jedlo zastavíte na tablete a Pokladňa ho nemôže objednať, kým ho znova nezapnete', 'zh-CN': '“已售罄”:在平板上停售菜品,恢复之前收银台无法下单' },
      { ro: 'Actualizare dintr-un buton: când apare o versiune nouă, tableta îți spune și o instalezi cu o apăsare', sk: 'Aktualizácia jedným tlačidlom: keď vyjde nová verzia, tablet vám to povie a nainštalujete ju jedným ťuknutím', 'zh-CN': '一键更新:有新版本时平板会提示,点一下即可安装' },
    ],
  },
};
