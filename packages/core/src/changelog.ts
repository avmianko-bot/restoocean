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
      ro: 'Aplicația casierului: scrii numărul comenzii, codul și cantitatea, cu Enter după fiecare, iar comanda ajunge pe tableta bucătarului. Un minus sau un plus după cod pune o etichetă („fără ceapă”, „+ ceapă”), iar litera O face comanda „la pachet”, cu margine roșie. Fiecare bucătar are culoarea lui, vezi pe loc ce e gata, ții produsele și stocul pe un singur ecran, adaugi sau ștergi bucătari când vrei (tableta se conectează cu un cod QR) și păstrezi copii de siguranță. Când pică internetul, comenzile așteaptă și pleacă singure, iar versiunile noi se instalează dintr-un buton. Funcționează în română, slovacă și chineză.',
      sk: 'Aplikácia pre pokladňu: napíšete číslo objednávky, kód jedla a množstvo, po každom stlačíte Enter a objednávka je na tablete kuchára. Mínus alebo plus za kódom pridá štítok („bez: cibuľa“, „+ cibuľa“) a písmeno O ju označí „so sebou“ s červeným okrajom. Každý kuchár má svoju farbu, hneď vidíte, čo je hotové, jedlá a zásoby máte na jednej obrazovke, kuchárov pridávate alebo mažete kedykoľvek (tablet sa pripojí QR kódom) a uchovávate zálohy. Keď vypadne internet, objednávky počkajú a odídu samy, a nové verzie nainštalujete jedným tlačidlom. Funguje v rumunčine, slovenčine a čínštine.',
      'zh-CN': '收银员应用:依次输入订单号、菜品代码和数量,每项后按回车,订单即送到厨师的平板。在代码后加减号或加号即可贴标签(“不要洋葱”“+ 洋葱”),输入字母 O 即为“打包”,订单带红色边框。每位厨师都有自己的颜色,可实时查看完成情况,菜品与库存在同一页面,可随时添加或删除厨师(平板扫码连接),并保留备份。断网时订单会等待并自动发送,新版本一键安装。支持罗马尼亚语、斯洛伐克语和中文。',
    },
    whatsNew: [
      { ro: '„Gata de servit” sună până apeși pe anunț, iar „Servită” se apasă direct acolo, de pe orice ecran', sk: '„Hotová, na podávanie“ zvoní, kým nestlačíte oznámenie, a „Podaná“ stlačíte priamo tam, z každej obrazovky', 'zh-CN': '“已完成,可上菜”会一直响到您点击通知,在任何页面都能直接点“已上菜”' },
      { ro: 'Ai apăsat „Servită” din greșeală? Zece secunde poți apăsa „Anulează” și comanda vine înapoi', sk: 'Stlačili ste „Podaná“ omylom? Desať sekúnd môžete stlačiť „Vrátiť“ a objednávka sa vráti', 'zh-CN': '误点了“已上菜”?10 秒内点“撤销”即可恢复订单' },
      { ro: 'Comenzile terminate se închid singure după 30 de minute. Timpul se alege în Setări › Comenzi', sk: 'Hotové objednávky sa po 30 minútach uzavrú samy. Čas si zvolíte v Nastavenia › Objednávky', 'zh-CN': '已完成的订单 30 分钟后自动关闭,时间可在“设置 › 订单”中更改' },
      { ro: 'În meniu scrie câte comenzi sunt gata, iar minutele de la „Terminate” pornesc de când e gata mâncarea', sk: 'V menu vidíte, koľko objednávok je hotových, a minúty pri „Hotové“ sa rátajú od dokončenia jedla', 'zh-CN': '菜单中显示已完成的订单数,“已完成”中的分钟数从做好时开始计算' },
      { ro: 'Cu un singur bucătar, Enter pe codul gol trimite comanda direct. Caseta „Bucătar” apare când ai mai mulți', sk: 'S jedným kuchárom Enter na prázdnom kóde rovno odošle objednávku. Políčko „Kuchár“ sa ukáže, keď ich máte viac', 'zh-CN': '只有一位厨师时,在空代码框按回车即直接发送;有多位厨师时才显示“厨师”框' },
      { ro: 'Dimineața, Casierul întreabă dacă ai din nou produsele oprite cu „S-a terminat” în altă zi', sk: 'Ráno sa Pokladňa opýta, či máte znova jedlá, ktoré ste v iný deň vypli cez „Minulo sa“', 'zh-CN': '早上,收银台会询问之前标为“已售罄”的菜品是否又有了' },
      { ro: '„Comenzi” are două părți: „Terminate”, cu „Gata de servit” pe fiecare, și „În lucru în bucătărie”', sk: '„Objednávky“ majú dve časti: „Hotové“, s nápisom „Hotová, na podávanie“, a „Pripravuje sa v kuchyni“', 'zh-CN': '“订单”分为两部分:“已完成”(标有“已完成,可上菜”)和“厨房制作中”' },
      { ro: 'Fiecare produs terminat de bucătar primește pe loc „Gata”, chiar dacă restul comenzii e încă în lucru', sk: 'Každé jedlo, ktoré kuchár dokončí, dostane hneď „Hotovo“, aj keď sa zvyšok objednávky ešte pripravuje', 'zh-CN': '厨师完成的每道菜会立即显示“完成”,即使订单其余部分仍在制作中' },
      { ro: 'Istoricul se salvează ca PDF sau se șterge, pe perioada aleasă, doar din Casier', sk: 'História sa dá uložiť ako PDF alebo vymazať, za zvolené obdobie, iba z Pokladne', 'zh-CN': '历史可按所选时间段保存为 PDF 或删除,仅限收银台操作' },
      { ro: 'Pornește singur cu Windows și stă lângă ceas, dacă alegi asta în Setări › Pornire', sk: 'Spustí sa sama s Windowsom a zostane pri hodinách, ak to zvolíte v Nastavenia › Spustenie', 'zh-CN': '可随 Windows 自动启动并驻留在时钟旁(设置 › 启动)' },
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
      { ro: 'O comandă anulată la Casier rămâne pe ecran, tăiată, până apeși „Am înțeles”, ca să nu gătești degeaba', sk: 'Objednávka zrušená v Pokladni ostane na obrazovke preškrtnutá, kým nestlačíte „Rozumiem“, aby ste nevarili zbytočne', 'zh-CN': '收银台取消的订单会划掉并留在屏幕上,直到您点“知道了”,避免白做' },
      { ro: 'Când Casierul corectează o comandă, pe cea nouă scrie „Comandă corectată”', sk: 'Keď Pokladňa opraví objednávku, na novej je napísané „Opravená objednávka“', 'zh-CN': '收银台更正订单后,新订单上会显示“订单已更正”' },
      { ro: '„Produse & stoc” are două coloane, așa că vezi mai multe produse deodată', sk: '„Jedlá a zásoby“ majú dva stĺpce, takže naraz vidíte viac jedál', 'zh-CN': '“菜品与库存”分为两列,一次能看到更多菜品' },
      { ro: 'Produsele oprite cu „S-a terminat” pornesc din nou a doua zi, după ce le confirmă Casierul', sk: 'Jedlá vypnuté cez „Minulo sa“ sa na druhý deň znova zapnú, keď ich potvrdí Pokladňa', 'zh-CN': '标为“已售罄”的菜品,第二天经收银台确认后恢复供应' },
      { ro: 'Ce bifezi aici se vede la Casier în aceeași clipă, produs cu produs', sk: 'Čo tu označíte ako hotové, vidí Pokladňa v tej istej chvíli, jedlo po jedle', 'zh-CN': '在这里勾选的每道菜,收银台会立即看到' },
      { ro: 'Produsele, stocul și etichetele schimbate la Casier apar pe loc pe tabletă, fără repornire', sk: 'Jedlá, zásoby a štítky zmenené v Pokladni sa hneď ukážu na tablete, bez reštartu', 'zh-CN': '收银台修改的菜品、库存和标签会立即显示在平板上,无需重启' },
      { ro: 'Aspect nou: comenzile sunt cartele egale, trei pe rând, iar cu tableta în picioare două', sk: 'Nový vzhľad: objednávky sú rovnaké karty, tri v rade, a keď tablet stojí na výšku, dve', 'zh-CN': '全新界面:订单为大小一致的卡片,横屏每行三张,竖屏每行两张' },
      { ro: 'O culoare, un singur înțeles: albastru = nouă, roșu = la pachet, galben = întârzie', sk: 'Jedna farba, jeden význam: modrá = nová, červená = so sebou, žltá = mešká', 'zh-CN': '每种颜色只有一个含义:蓝色=新订单,红色=打包,黄色=超时' },
    ],
  },
};
