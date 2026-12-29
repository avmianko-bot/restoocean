import type { Label, Lang, Marked, MenuItem, Names, Order, OrderItem, Restaurant, Sign, StockRow, Station } from './types';

/** Numele în limba cerută, cu rezervă pe ro (niciodată text gol). */
export function pick(names: Partial<Names> | null | undefined, lang: Lang): string {
  if (!names) return '';
  return names[lang] || names.ro || names['sk'] || names['zh-CN'] || '';
}
/** Cifrele dintr-un text (fără zerouri la început), maximum `len` cifre. */
export function digitsOnly(text: string, len = 4): string { return text.replace(/\D/g, '').replace(/^0+/, '').slice(0, len); }

type Coded = { code: string | null };
/** Un cod de produs sau de etichetă, așa cum se salvează și se compară: litere mari fără diacritice și cifre, fără zerouri la început, cel mult 8 semne. */
export function cleanCode(text: string): string { return text.normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^0+/, '').slice(0, 8); }
const byCode = new Intl.Collator('en', { numeric: true });
/** Ordinea codurilor în liste: 1, 2, 12, 12A, B1; ce nu are cod stă la sfârșit. */
export function compareCode(a: Coded, b: Coded): number { return a.code === b.code ? 0 : a.code == null ? 1 : b.code == null ? -1 : byCode.compare(a.code, b.code); }
/** Codul propus pentru ceva nou: numărul de după cel mai mare folosit (codurile cu litere nu se numără), sau `first` dacă nu există niciunul. Gol dacă toate până la 9999 sunt luate. */
export function nextFreeCode(list: Coded[], first = 1): string {
  const used = new Set(list.map(m => m.code ?? '').filter(c => /^\d{1,4}$/.test(c)).map(Number));
  const next = used.size ? Math.max(...used) + 1 : first; const n = next > 9999 ? firstFree(used) : next;
  return n > 9999 ? '' : String(n);
}
export interface CodeMatch<T> { /** exact acest cod */ item: T | null; /** vreun cod începe așa (mai ai de scris) */ prefix: boolean }
/** Caută un produs sau o etichetă după codul scris. */
export function matchCode<T extends Coded>(text: string, list: T[]): CodeMatch<T> {
  const s = cleanCode(text); if (!s) return { item: null, prefix: false };
  return { item: list.find(m => m.code === s) ?? null, prefix: list.some(m => m.code?.startsWith(s)) };
}
/** Ce rămâne scris în caseta „Cod comandă”: codul produsului și, după fiecare minus sau plus, codul unei etichete (12-30+33). Din mai multe semne la rând contează ultimul. */
export function cleanEntry(raw: string): string {
  return raw.normalize('NFKC').replace(/[\u2010-\u2015\u2212]/g, '-').split(/([+-])/).map(p => (/^[+-]$/.test(p) ? p : cleanCode(p))).join('').replace(/[+-]+(?=[+-])/g, '').slice(0, 40);
}
export interface CodeEntry<P> {
  code: string;                              // codul de dinainte de primul semn
  item: P | null;                            // produsul cu exact acest cod; la 12E, produsul 12
  plus: P | null;                            // la 12E, produsul E, gătit împreună cu el
  tags: { label: Label; sign: Sign }[];      // etichetele găsite, fiecare o singură dată (contează ultimul ei semn)
  wrong: string | null;                      // primul cod de etichetă care nu există
  /** nu mai poate deveni un cod bun, orice ai scrie în continuare: greșeala se arată imediat, fără să aștepte Enter */
  dead: 'code' | 'label' | null;
  pack: boolean;                             // scris și codul „La pachet”
}
/**
 * „La pachet” are codul O: singur sau lipit de un cod (12O, 12EO, 12-30O). Singură, și cifra 0 înseamnă la fel; altfel ar putea fi începutul altui cod.
 * Dacă un produs sau o etichetă are chiar codul O, rămâne ce e.
 */
const packless = (part: string): string | null => (/O[A-Z]*$/.test(part) ? part.replace(/O(?=[A-Z]*$)/, '') : null);
/**
 * 12E, când niciun produs nu are exact acest cod: produsul 12, gătit cu ce are codul E (alt produs sau, dacă nu, o etichetă).
 * Litera vine mereu după o cifră, ca 123 să nu însemne „12 cu 3”. `prefix` = mai poate deveni un astfel de cod.
 */
function splitCode<P extends Coded>(code: string, menu: P[], labels: Label[]): { item: P | null; plus: P | null; label: Label | null; prefix: boolean } {
  let prefix = false;
  for (let i = code.length - 1; i > 0; i--) {
    if (!/\d/.test(code[i - 1]) || !/[A-Z]/.test(code[i])) continue;
    const item = menu.find(m => m.code === code.slice(0, i)); if (!item) continue;
    const a = matchCode(code.slice(i), menu), b = matchCode(code.slice(i), labels);
    if (a.item || b.item) return { item, plus: a.item, label: a.item ? null : b.item, prefix: true };
    prefix ||= a.prefix || b.prefix;
  }
  return { item: null, plus: null, label: null, prefix };
}
/** Citește caseta „Cod comandă”. Fără cod înainte de semn („-30”), etichetele sunt pentru ultimul produs din comandă. */
export function readEntry<P extends Coded>(text: string, menu: P[], labels: Label[]): CodeEntry<P> {
  const [first, ...rest] = cleanEntry(text).split(/(?=[+-])/).flatMap((p, i) => (i || !/^[+-]/.test(p) ? [p] : ['', p]));
  const read = (code: string) => { const p = matchCode(code, menu), v = splitCode(p.item ? '' : code, menu, labels); return { code, item: p.item ?? v.item, plus: v.plus, label: v.label, prefix: p.prefix || v.prefix }; };
  let m = read(first), pack = text.trim() === '0'; const bare = m.item ? null : packless(first);
  if (bare === '' || (bare && read(bare).item)) { m = read(bare); pack = true; }
  const out: CodeEntry<P> = { code: m.label ? m.item!.code! : m.code, item: m.item, plus: m.plus, tags: m.label ? [{ label: m.label, sign: '+' }] : [], wrong: null, dead: m.code && !m.item && (!m.prefix || rest.length) ? 'code' : null, pack };
  rest.forEach((r, i) => {
    const tag = r.slice(1); if (!tag) return; let l = matchCode(tag, labels);
    const b = l.item ? null : packless(tag); if (b === '' && r[0] === '+') { out.pack = true; return; }
    if (b && matchCode(b, labels).item) { l = matchCode(b, labels); out.pack = true; }
    if (l.item) { const label = l.item; out.tags = [...out.tags.filter(g => g.label !== label), { label, sign: r[0] as Sign }]; return; }
    out.wrong ??= tag; if (!l.prefix || i < rest.length - 1) out.dead ??= 'label';
  });
  return out;
}
/** Cum e pusă o etichetă pe un produs: cu minus, cu plus sau deloc. */
export function signOf(x: Marked, id: string): Sign | null { return x.removed_ingredient_ids.includes(id) ? '-' : x.extra_ids.includes(id) ? '+' : null; }
/** Pune o etichetă pe un produs cu minus sau cu plus (niciodată cu amândouă) ori, cu `null`, o scoate. */
export function mark<T extends Marked>(x: T, id: string, sign: Sign | null): T {
  const put = (ids: string[], on: boolean) => [...ids.filter(i => i !== id), ...(on ? [id] : [])];
  return { ...x, removed_ingredient_ids: put(x.removed_ingredient_ids, sign === '-'), extra_ids: put(x.extra_ids, sign === '+') };
}
type Dish = Pick<Marked, 'extra_ids'> & { menu_item_id: string };
/** Produsele dintr-un rând de comandă: cel comandat și, la 12E, cel scris ca literă după cod. */
const dishParts = (x: Dish, menuById: Map<string, MenuItem>) => [x.menu_item_id, ...x.extra_ids].flatMap(id => menuById.get(id) ?? []);
/** Numele unui rând de comandă: „PSENICNE REZANCE” sau, la 12E, „PSENICNE REZANCE + KURACIE”. */
export function dishName(x: Dish, menuById: Map<string, MenuItem>, lang: Lang): string { return dishParts(x, menuById).map(m => pick(m.names, lang)).join(' + '); }
/** Codul unui rând de comandă, cu tot cu literă: 12E. */
export function dishCode(x: Dish, menuById: Map<string, MenuItem>): string | null { const [m, ...plus] = dishParts(x, menuById); return m?.code == null ? null : m.code + plus.map(p => p.code ?? '').join(''); }
/** „Total de gătit”: același produs adunat din toate rândurile date, cele mai multe porții primele. Etichetele („fără ceapă”) nu despart produsul. */
export function totalOf(items: (Dish & { qty: number })[], menuById: Map<string, MenuItem>, lang: Lang): { key: string; name: string; qty: number }[] {
  const m = new Map<string, { key: string; name: string; qty: number }>();
  for (const i of items) { const key = dishParts(i, menuById).map(p => p.id).join('+') || i.menu_item_id; const r = m.get(key) ?? { key, name: dishName(i, menuById, lang), qty: 0 }; r.qty += i.qty; m.set(key, r); }
  return [...m.values()].sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name));
}

/** Textul unei etichete, fără semnul lui: „fără” și „+” le pune aplicația, după cum s-a scris în comandă. „fără ceapă” → „ceapă”. */
export function bareLabel(text: string): string { return text.replace(/^\s*(?:[-+\u2212]|(?:f[ăa]r[ăa]|cu|bez|plus)(?=[\s:])|不要|不加|不放|不含|没有)[\s:]*/iu, '').trim(); }

/** Un bucătar și numărul lui: cifra pe care o scrii la „Comandă nouă” (1, 2, 3…). */
export interface Cook { id: string; name: string; n: number }
const firstFree = (taken: Set<number>) => { let n = 1; while (taken.has(n)) n++; return n; };
/** Numărul e `sort` din baza de date; cine nu are unul bun (sau îl are la fel cu altul) primește primul număr liber, ca să nu fie doi la fel. */
export function numberCooks(stations: Pick<Station, 'id' | 'name' | 'sort'>[]): Cook[] {
  const taken = new Set<number>(); const out: Cook[] = []; const rest: Cook[] = [];
  for (const { id, name, sort } of [...stations].sort((a, b) => a.sort - b.sort || (a.id < b.id ? -1 : 1))) {
    if (Number.isInteger(sort) && sort >= 1 && sort <= 99 && !taken.has(sort)) { taken.add(sort); out.push({ id, name, n: sort }); } else rest.push({ id, name, n: 0 });
  }
  for (const c of rest) { c.n = firstFree(taken); taken.add(c.n); out.push(c); }
  return out.sort((a, b) => a.n - b.n);
}
/** Numărul unui bucătar nou: cel din nume („Bucătar 3” → 3), dacă e liber; altfel primul liber. */
export function nextCookNumber(cooks: Cook[], name = ''): number {
  const taken = new Set(cooks.map(c => c.n)); const own = Number(/(?:^|\s)(\d{1,2})\s*$/.exec(name)?.[1]);
  return own >= 1 && !taken.has(own) ? own : firstFree(taken);
}
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
/** Bucătarul din ce s-a scris în casetă: numărul lui sau începutul numelui (fără diacritice, litere mari sau mici). */
export function matchCook(text: string, cooks: Cook[]): Cook | null {
  const s = plain(text); if (!s) return null;
  const words = (c: Cook) => plain(c.name).split(/\s+/);
  if (/^\d+$/.test(s)) return cooks.find(c => c.n === +s) ?? cooks.find(c => words(c).includes(s)) ?? null;
  return cooks.find(c => plain(c.name) === s) ?? cooks.find(c => plain(c.name).startsWith(s)) ?? cooks.find(c => words(c).some(w => w.startsWith(s))) ?? null;
}

export function formatTimer(totalSeconds: number): string {
  const neg = totalSeconds < 0; const s = Math.abs(Math.floor(totalSeconds));
  const m = Math.floor(s / 60), r = s % 60;
  return `${neg ? '-' : ''}${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
/** Cronometru: progresiv = secunde scurse; invers = secunde rămase (poate fi negativ = depășit). */
export function timerValue(item: Pick<OrderItem, 'timer_mode' | 'target_seconds' | 'created_at' | 'done_at'>, now: number): { seconds: number; overdue: boolean; ratio: number } {
  const end = item.done_at ? new Date(item.done_at).getTime() : now;
  const elapsed = Math.max(0, (end - new Date(item.created_at).getTime()) / 1000);
  const remaining = item.target_seconds - elapsed;
  return { seconds: item.timer_mode === 'up' ? elapsed : remaining, overdue: remaining < 0, ratio: Math.min(1, elapsed / Math.max(1, item.target_seconds)) };
}

export type StockLevel = 'ok' | 'low' | 'out';
export function stockLevel(s: Pick<StockRow, 'qty' | 'low_threshold' | 'tracked' | 'stopped'>): StockLevel {
  if (s.stopped) return 'out';
  if (!s.tracked) return 'ok';
  if (s.qty <= 0) return 'out';
  return s.qty <= s.low_threshold ? 'low' : 'ok';
}

type Limits = Pick<Restaurant, 'warn_minutes' | 'late_minutes'> | null;
/** Timpul pe care îl are un produs căruia nu i s-a ales altul (așa vine din baza de date): pentru el contează minutele alese în Setări. */
export const NO_OWN_TIME = 600;
/** Minutele alese pentru un produs, în secunde. 10 minute alese cu mâna se țin minte ca 601, ca să nu se confunde cu „neales”. */
export const ownTime = (mins: number) => (mins * 60 === NO_OWN_TIME ? 601 : mins * 60);
/** Până când e în timp: timpul lui, dacă i s-a ales unul, altfel minutele după care comanda se face roșie. */
export function withLimit<T extends Pick<OrderItem, 'target_seconds'>>(i: T, r: Limits): T { return i.target_seconds === NO_OWN_TIME ? { ...i, target_seconds: (r?.late_minutes ?? 20) * 60 } : i; }
/** De câte minute așteaptă o comandă (de la cel mai vechi produs negata din ea, ca un produs adăugat târziu să nu fie roșu din prima) și ce culoare are: galbenă, apoi roșie, după minutele alese în Setări la Casier. */
export function waitOf(o: Pick<Order, 'created_at'>, items: Pick<OrderItem, 'status' | 'created_at'>[], now: number, r: Limits): { mins: number; late: boolean; warn: boolean } {
  const since = Math.min(...items.filter(i => i.status === 'pending').map(i => +new Date(i.created_at))); const mins = Math.max(0, Math.floor((now - (Number.isFinite(since) ? since : +new Date(o.created_at))) / 60000));
  return { mins, late: mins >= (r?.late_minutes ?? 20), warn: mins >= (r?.warn_minutes ?? 10) };
}
/** De când e gata toată comanda: ultimul „Gata” al bucătarilor (0 = nu se știe). */
export const readySince = (items: Pick<OrderItem, 'done_at'>[]) => Math.max(0, ...items.map(i => +new Date(i.done_at ?? 0)));
/** Un produs pus la o comandă care era deja la bucătar (toate cele trimise odată au aceeași oră). */
export function addedLater(o: Pick<Order, 'created_at'>, i: Pick<OrderItem, 'created_at'>): boolean { return +new Date(i.created_at) - +new Date(o.created_at) > 1000; }

export type Period = 'today' | 'yesterday' | 'week' | 'month' | 'all';
/** Începutul și sfârșitul (fără el) unei perioade, la ora locului: azi, ieri, săptămâna de luni, luna de la 1, tot sau o zi anume (2026-12-28). Ziua începe la miezul nopții, și când se schimbă ora. */
export function dayRange(p: Period | string, now: Date): { from: Date; to: Date } {
  const at = (y: number, m: number, d: number) => new Date(y, m, d); const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()]; const to = at(y, m, d + 1);
  if (p === 'yesterday') return { from: at(y, m, d - 1), to: at(y, m, d) };
  if (p === 'week') return { from: at(y, m, d - ((now.getDay() + 6) % 7)), to };
  if (p === 'month') return { from: at(y, m, 1), to };
  if (p === 'all') return { from: at(2020, 0, 1), to };
  const one = /^(\d{4})-(\d\d)-(\d\d)$/.exec(p); if (one) return { from: at(+one[1], +one[2] - 1, +one[3]), to: at(+one[1], +one[2] - 1, +one[3] + 1) };
  return { from: at(y, m, d), to };
}

/** Când a început ziua de lucru în care suntem: la 4 dimineața, ca o seară trecută de miezul nopții să fie tot „azi”. */
export function workDay(now: number): number { const d = new Date(now); if (d.getHours() < 4) d.setDate(d.getDate() - 1); return d.setHours(4, 0, 0, 0); }

/** Primul număr liber 1..max, în ordine circulară după ultimul folosit. Null dacă toate sunt ocupate. */
export function nextOrderNumber(active: number[], max: number, lastUsed = 0): number | null {
  const used = new Set(active);
  for (let i = 1; i <= max; i++) { const n = ((lastUsed + i - 1) % max) + 1; if (!used.has(n)) return n; }
  return null;
}

export interface StationProgress { station_id: string | null; total: number; done: number }
export function progressByStation(items: OrderItem[]): StationProgress[] {
  const m = new Map<string | null, StationProgress>();
  for (const i of items) {
    const p = m.get(i.station_id) ?? { station_id: i.station_id, total: 0, done: 0 };
    p.total++; if (i.status === 'done') p.done++; m.set(i.station_id, p);
  }
  return [...m.values()];
}
export function orderSummary(items: OrderItem[]): { stationsTotal: number; stationsDone: number; stationsWorking: number; complete: boolean } {
  const p = progressByStation(items);
  const stationsDone = p.filter(x => x.done === x.total).length;
  return { stationsTotal: p.length, stationsDone, stationsWorking: p.length - stationsDone, complete: p.length > 0 && stationsDone === p.length };
}

/**
 * Starea unei comenzi active, după produsele ei. Baza de date o trece singură pe „complete”, dar dacă două „Gata” ajung în aceeași clipă
 * (doi bucătari deodată) niciunul nu îl vede pe celălalt și comanda poate rămâne „open”, deși totul e gata.
 */
export function withRealStatus(o: Order, items: OrderItem[]): Order {
  if ((o.status !== 'open' && o.status !== 'complete') || !items.length) return o;
  const status = items.every(i => i.status === 'done') ? 'complete' : 'open';
  return status === o.status ? o : { ...o, status };
}

/** Comenzile vizibile pe o stație: cele deschise cu cel puțin un preparat al stației, cele mai vechi primele, limitate la max. */
export function stationQueue(orders: Order[], items: OrderItem[], stationId: string, max: number) {
  const mine = items.filter(i => i.station_id === stationId);
  const ids = new Set(mine.map(i => i.order_id));
  const list = orders.filter(o => ids.has(o.id) && (o.status === 'open' || o.status === 'complete'))
    .map(o => ({ order: o, items: mine.filter(i => i.order_id === o.id) }))
    .filter(x => x.items.some(i => i.status === 'pending') || x.order.status !== 'served')
    .sort((a, b) => +new Date(a.order.created_at) - +new Date(b.order.created_at));
  const pendingFirst = list.filter(x => x.items.some(i => i.status === 'pending'));
  return { visible: pendingFirst.slice(0, max), waiting: Math.max(0, pendingFirst.length - max) };
}

export function stationName(stations: Station[], id: string | null): string { return stations.find(s => s.id === id)?.name ?? '—'; }

/** Validare manifest pachet de actualizare (ZIP): { app, version, notes?, apk } */
export interface UpdateManifest { app: 'kitchen'; version: string; notes?: string; apk?: string; file?: string }
export function parseManifest(raw: unknown): UpdateManifest {
  const m = raw as any;
  if (!m || typeof m !== 'object') throw new Error('manifest.json invalid');
  if (m.app !== 'kitchen') throw new Error('manifest: "app" trebuie să fie kitchen (doar Bucătăria are APK; Casierul se actualizează cu noul Setup .exe)');
  if (typeof m.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(m.version)) throw new Error('manifest: "version" trebuie să fie de forma 1.2.3');
  if (!(m.apk || m.file)) throw new Error('manifest: lipsește "apk" (numele fișierului din ZIP)');
  return m as UpdateManifest;
}
export function isNewer(a: string, b: string | null | undefined): boolean {
  if (!b) return true;
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
  return false;
}
