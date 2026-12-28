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
      ro: 'Aplicația casierului: scrii numărul comenzii, codul, cantitatea și bucătarul, cu Enter după fiecare, iar comanda ajunge pe tableta lui. Un minus sau un plus după cod pune o etichetă („fără ceapă”, „+ ceapă”). Vezi pe loc ce e gata, ții produsele și stocul pe un singur ecran, adaugi sau ștergi bucătari când vrei (tableta se conectează cu un cod QR) și păstrezi copii de siguranță. Când pică internetul, comenzile așteaptă și pleacă singure, iar versiunile noi se instalează dintr-un buton.',
      sk: 'Aplikácia pre pokladňu: napíšete číslo objednávky, kód jedla, množstvo a kuchára, po každom stlačíte Enter a objednávka je na jeho tablete. Mínus alebo plus za kódom pridá štítok („bez: cibuľa“, „+ cibuľa“). Hneď vidíte, čo je hotové, jedlá a zásoby máte na jednej obrazovke, kuchárov pridávate alebo mažete kedykoľvek (tablet sa pripojí QR kódom) a uchovávate zálohy. Keď vypadne internet, objednávky počkajú a odídu samy, a nové verzie nainštalujete jedným tlačidlom.',
      'zh-CN': '收银员应用:依次输入订单号、菜品代码、数量和厨师,每项后按回车,订单即送到该厨师的平板。在代码后加减号或加号即可贴标签(“不要洋葱”“+ 洋葱”)。实时查看完成情况,菜品与库存在同一页面,可随时添加或删除厨师(平板扫码连接),并保留备份。断网时订单会等待并自动发送,新版本一键安装。',
    },
    whatsNew: [
      { ro: 'Actualizare dintr-un buton: când apare o versiune nouă, Casierul îți spune, iar tu apeși „Actualizează”. Te anunță și când o tabletă a rămas la o versiune veche', sk: 'Aktualizácia jedným tlačidlom: keď vyjde nová verzia, Pokladňa vám to povie a vy stlačíte „Aktualizovať“. Upozorní vás aj na tablet so starou verziou', 'zh-CN': '一键更新:有新版本时收银台会提示,点“更新”即可。平板版本过旧时也会提醒' },
      { ro: 'Litera de după cod: 12E ajunge la bucătar pe un singur rând, produsul 12 împreună cu produsul E', sk: 'Písmeno za kódom: 12E príde kuchárovi v jednom riadku, jedlo 12 spolu s jedlom E', 'zh-CN': '代码后的字母:输入 12E,厨师看到的是同一行:菜品 12 加菜品 E' },
      { ro: 'Adaugi la o comandă deja trimisă: scrii același număr, iar produsul ajunge la ea cu semnul „Adăugat”', sk: 'Pridáte k už odoslanej objednávke: napíšete rovnaké číslo a jedlo k nej príde so značkou „Pridané“', 'zh-CN': '给已发送的订单加菜:输入同一订单号,新菜会加入该订单并标有“新加”' },
      { ro: 'Când pică internetul, comanda așteaptă la „Comenzi” și pleacă singură când revine', sk: 'Keď vypadne internet, objednávka počká v „Objednávky“ a odíde sama, keď sa vráti', 'zh-CN': '断网时订单会在“订单”中等待,网络恢复后自动发送' },
      { ro: '„La pachet”: apeși butonul sau scrii P lângă numărul comenzii, iar bucătarul vede semnul galben', sk: '„So sebou“: stlačíte tlačidlo alebo napíšete P pri čísle objednávky a kuchár vidí žltú značku', 'zh-CN': '“打包”:点按钮或在订单号旁输入 P,厨师会看到黄色标记' },
      { ro: '„S-a terminat”: oprești un produs fără să numeri stocul, de aici sau de pe tabletă, și îl pornești cu „Îl am din nou”', sk: '„Minulo sa“: jedlo zastavíte bez počítania zásob, odtiaľto alebo z tabletu, a zapnete ho cez „Znova je“', 'zh-CN': '“已售罄”:无需清点库存即可停售菜品,收银台和平板都能操作,有货时点“恢复供应”' },
      { ro: 'Istoric pe zile: azi, ieri, săptămâna, luna sau orice zi, cu cele mai vândute produse sus. „Azi” începe la miezul nopții', sk: 'História po dňoch: dnes, včera, týždeň, mesiac alebo ktorýkoľvek deň, najpredávanejšie jedlá hore. „Dnes“ sa začína o polnoci', 'zh-CN': '按日查看历史:今天、昨天、本周、本月或任意一天,畅销菜品排在最前。“今天”从午夜开始' },
      { ro: 'Copie de siguranță completă: se face singură și cuprinde produsele, etichetele, bucătarii și setările. „Refă totul” le pune la loc (Setări › Copie de siguranță)', sk: 'Úplná záloha: robí sa sama a obsahuje jedlá, štítky, kuchárov aj nastavenia. „Obnoviť všetko“ ich vráti späť (Nastavenia › Záloha)', 'zh-CN': '完整备份:自动进行,包含菜品、标签、厨师和设置。点“恢复全部”即可还原(设置 › 备份)' },
      { ro: 'Alegi după câte minute se colorează o comandă întârziată: Setări › Comenzi întârziate', sk: 'Vyberiete si, po koľkých minútach sa meškajúca objednávka zafarbí: Nastavenia › Meškajúce objednávky', 'zh-CN': '可自定义订单超时变色的分钟数:设置 › 超时订单' },
      { ro: 'Traduceri corecte: programul recunoaște singur limba în care scrii un produs, deci numele în chineză are sens', sk: 'Správne preklady: program sám rozpozná, v akom jazyku jedlo píšete, takže čínsky názov dáva zmysel', 'zh-CN': '翻译更准确:程序会自动识别菜名的语言,中文名称不再出错' },
    ],
  },
  kitchen: {
    name: 'RestoOcean Bucătărie',
    tagline: { ro: 'Comenzile tale, clare și la timp', sk: 'Vaše objednávky, prehľadne a načas', 'zh-CN': '您的订单,清晰及时' },
    description: {
      ro: 'Aplicația bucătarului: vezi pe tabletă doar comenzile trimise ție, cu etichete („fără ceapă”, „+ ceapă”), mențiuni și cronometru, apeși „Gata” când ai terminat și vezi câte porții mai sunt. Sunetul se repetă până atingi comanda nouă, iar sus vezi cât ai de gătit în total. Se conectează doar scanând un cod QR din Casier. Funcționează în română, slovacă și chineză.',
      sk: 'Aplikácia pre kuchára: na tablete vidíte len objednávky poslané vám, so štítkami („bez: cibuľa“, „+ cibuľa“), poznámkami a časovačom, po dokončení stlačíte „Hotovo“ a vidíte, koľko porcií zostáva. Zvuk sa opakuje, kým sa novej objednávky nedotknete, a hore vidíte, koľko treba spolu navariť. Pripája sa len naskenovaním QR kódu z pokladne. Funguje v rumunčine, slovenčine a čínštine.',
      'zh-CN': '厨师应用:平板上只显示发给你的订单(含“不要洋葱”“+ 洋葱”等标签、备注和计时),完成后点“完成”,并可查看剩余份数。新订单提示音会重复直到你点一下,顶部显示一共要做多少。只需扫描收银台的二维码即可连接。支持罗马尼亚语、斯洛伐克语和中文。',
    },
    whatsNew: [
      { ro: 'Sunetul comenzii noi se repetă până o atingi', sk: 'Zvuk novej objednávky sa opakuje, kým sa jej nedotknete', 'zh-CN': '新订单提示音会重复,直到你点一下该订单' },
      { ro: 'Total de gătit: sus vezi cât ai de făcut din fiecare produs, adunat din toate comenzile', sk: 'Spolu na varenie: hore vidíte, koľko máte pripraviť z každého jedla, spočítané zo všetkých objednávok', 'zh-CN': '待做总数:顶部显示所有订单中每道菜一共要做多少份' },
      { ro: 'Ai apăsat „Gata” din greșeală? La „Ultimele terminate” găsești comanda și o aduci înapoi', sk: 'Stlačili ste „Hotovo“ omylom? V „Posledné hotové“ objednávku nájdete a vrátite ju späť', 'zh-CN': '误点了“完成”?在“最近完成”中可以找到订单并恢复' },
      { ro: 'Semnul galben „La pachet” pe comenzile care se ambalează', sk: 'Žltá značka „So sebou“ na objednávkach, ktoré treba zabaliť', 'zh-CN': '需要打包的订单带有黄色“打包”标记' },
      { ro: 'Un produs pus mai târziu la o comandă are semnul „Adăugat”', sk: 'Jedlo pridané k objednávke neskôr má značku „Pridané“', 'zh-CN': '后来加进订单的菜品会标有“新加”' },
      { ro: '„S-a terminat”: oprești un produs de pe tabletă, iar Casierul nu îl mai poate comanda până îl pornești', sk: '„Minulo sa“: jedlo zastavíte na tablete a Pokladňa ho nemôže objednať, kým ho znova nezapnete', 'zh-CN': '“已售罄”:在平板上停售菜品,恢复之前收银台无法下单' },
      { ro: 'Fără internet comenzile rămân pe ecran, iar „Gata” ajunge la Casier când revine', sk: 'Bez internetu zostanú objednávky na obrazovke a „Hotovo“ príde do Pokladne, keď sa internet vráti', 'zh-CN': '断网时订单仍显示在屏幕上,“完成”会在网络恢复后传到收银台' },
      { ro: 'Actualizare dintr-un buton: când apare o versiune nouă, tableta îți spune și o instalezi cu o apăsare', sk: 'Aktualizácia jedným tlačidlom: keď vyjde nová verzia, tablet vám to povie a nainštalujete ju jedným ťuknutím', 'zh-CN': '一键更新:有新版本时平板会提示,点一下即可安装' },
      { ro: 'Tableta nu mai cere locația, iar numele produselor în chineză au sens', sk: 'Tablet už nežiada polohu a čínske názvy jedál dávajú zmysel', 'zh-CN': '平板不再请求位置权限,菜品的中文名称也更准确' },
    ],
  },
};
