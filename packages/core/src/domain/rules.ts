import type { Lang, MenuItem, Names, Order, OrderItem, StockRow, Station } from './types';

/** Numele în limba cerută, cu rezervă pe ro (niciodată text gol). */
export function pick(names: Partial<Names> | null | undefined, lang: Lang): string {
  if (!names) return '';
  return names[lang] || names.ro || names['sk'] || names['zh-CN'] || '';
}
/** Cifrele dintr-un text (fără zerouri la început), maximum `len` cifre. */
export function digitsOnly(text: string, len = 4): string { return text.replace(/\D/g, '').replace(/^0+/, '').slice(0, len); }
export interface CodeMatch<T> { /** preparatul cu exact acest cod */ item: T | null; /** mai există coduri mai lungi care încep la fel (ex. 1 → 12) */ longer: boolean; /** vreun cod începe cu aceste cifre */ prefix: boolean }
/** Caută preparatul după codul tastat. `longer` spune dacă trebuie să mai aștepți cifre înainte să treci mai departe. */
export function matchCode<T extends { code: number | null }>(text: string, menu: T[]): CodeMatch<T> {
  const s = digitsOnly(text); let item: T | null = null; let longer = false;
  if (!s) return { item, longer, prefix: false };
  for (const m of menu) { if (m.code == null) continue; const c = String(m.code); if (c === s) item = m; else if (c.startsWith(s)) longer = true; }
  return { item, longer, prefix: !!item || longer };
}
/** Textul din caseta „Cod comandă”, curățat: codul (cel mult 4 cifre) și, după `*`, numărul de porții. „4x2” devine „4*2”. */
export function cleanDishText(raw: string): string {
  const [code, ...rest] = raw.replace(/[xX×]/g, '*').replace(/[^\d*]/g, '').split('*'); const c = digitsOnly(code);
  return rest.length && c ? `${c}*${rest.join('').slice(0, 2)}` : c;
}
/** „12” = o porție din codul 12; „12*3” = trei porții. */
export function parseDish<T extends { code: number | null }>(text: string, menu: T[]): CodeMatch<T> & { code: string; qty: number } {
  const [code, qty] = cleanDishText(text).split('*');
  return { ...matchCode(code, menu), code, qty: Math.min(99, Math.max(1, +(qty || 1))) };
}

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

/** Următorul cod liber (după cel mai mare folosit; dacă s-a ajuns la 9999, primul gol). 0 dacă toate sunt luate. */
export function nextFreeCode(menu: { code: number | null }[]): number {
  const used = new Set<number>(); let max = 0;
  for (const m of menu) if (m.code != null) { used.add(m.code); if (m.code > max) max = m.code; }
  if (max < 9999) return max + 1;
  for (let i = 1; i <= 9999; i++) if (!used.has(i)) return i;
  return 0;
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
export function stockLevel(s: Pick<StockRow, 'qty' | 'low_threshold' | 'tracked'>): StockLevel {
  if (!s.tracked) return 'ok';
  if (s.qty <= 0) return 'out';
  return s.qty <= s.low_threshold ? 'low' : 'ok';
}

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
