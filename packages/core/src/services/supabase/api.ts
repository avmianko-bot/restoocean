import { currentUser, supabase } from './client';
import { notifyLocalChange } from './changes';
import { serverNow } from '../clock';
import { readySince } from '../../domain/rules';
import type { Category, Copy, CopyRow, Device, Label, Lang, MenuItem, Names, Order, OrderItem, Restaurant, Sale, SentLine, Station, StockRow } from '../../domain/types';

function ok<T>(r: { data: T | null; error: { message: string; code?: string } | null }): T { if (r.error) throw Object.assign(new Error(r.error.message), { code: r.error.code ?? '' }); return r.data as T; }
/** Serverul a primit cererea și a spus „nu” (de ex. produsul nu mai există): reîncercarea nu ajută. Orice altceva (fără internet, prea lent, server ocupat, sesiune care încă nu s-a reînnoit) e trecător. */
export function refused(e: any): boolean { return /^[0-9A-Z]{5}$/.test(e?.code ?? '') && !/^(08|40|53|57|58|42501)/.test(e.code); }

/** Codul unui produs stă în două coloane: numerele 1–9999 în `code`, ca aplicațiile mai vechi de 1.9.5 să le vadă în continuare, iar restul (12A, B1) în `code_text`. În aplicație există doar `code`, ca text. */
type MenuRow = Omit<MenuItem, 'code'> & { code: number | null; code_text?: string | null };
const fromRow = ({ code_text, ...m }: MenuRow): MenuItem => ({ ...m, code: code_text ?? (m.code == null ? null : String(m.code)) });
const codeColumns = (code: string | null) => (code && /^[1-9]\d{0,3}$/.test(code) ? { code: +code, code_text: null } : { code: null, code_text: code || null });

export const api = {
  // ---- identitate / împerechere ----
  /** Aparatul acesta, așa cum îl știe serverul; null = nu e legat de niciun restaurant. Fără internet dă eroare, nu null: altfel un aparat conectat ar cere din nou codul QR. */
  async myDevice(): Promise<Device | null> { const id = await currentUser(); return id ? ok(await supabase.from('ro_devices').select('*').eq('id', id).maybeSingle()) as Device | null : null; },
  async createRestaurant(name: string, role: 'cashier' | 'admin', lang: Lang) { return ok(await supabase.rpc('ro_create_restaurant', { p_name: name, p_role: role, p_lang: lang })) as string; },
  async createPairing(role: 'kitchen' | 'cashier' | 'admin' = 'kitchen', station: string | null = null) { return ok(await supabase.rpc('ro_create_pairing', { p_role: role, p_station: station })) as string; },
  async claimPairing(code: string, name: string | null, lang: Lang, platform: string) { return ok(await supabase.rpc('ro_claim_pairing', { p_code: code, p_name: name, p_lang: lang, p_platform: platform })) as string; },
  async touchDevice(id: string, patch: Partial<Pick<Device, 'lang' | 'app_version' | 'name'>>) { ok(await supabase.from('ro_devices').update({ ...patch, last_seen: new Date().toISOString() }).eq('id', id)); },
  /** Mută o tabletă la alt bucătar; null = o deconectează (tableta cere din nou un cod QR). */
  async setDeviceStation(id: string, station_id: string | null) { ok(await supabase.from('ro_devices').update({ station_id }).eq('id', id)); notifyLocalChange('ro_devices'); },

  // ---- citiri ----
  async list<T>(table: string, order?: string): Promise<T[]> { let q = supabase.from(table).select('*'); if (order) q = q.order(order); return (ok(await q) ?? []) as T[]; },
  stations: () => api.list<Station>('ro_stations', 'sort'), devices: () => api.list<Device>('ro_devices'), categories: () => api.list<Category>('ro_categories', 'sort'),
  async menu(): Promise<MenuItem[]> { return (await api.list<MenuRow>('ro_menu_items', 'sort')).map(fromRow); }, labels: () => api.list<Label>('ro_extras'),
  stock: () => api.list<StockRow>('ro_stock'),
  async activeOrders(): Promise<Order[]> { return (ok(await supabase.from('ro_orders').select('*').in('status', ['open', 'complete']).order('created_at')) ?? []) as Order[]; },
  async activeOrderItems(orderIds: string[]): Promise<OrderItem[]> { if (!orderIds.length) return []; return (ok(await supabase.from('ro_order_items').select('*').in('order_id', orderIds)) ?? []) as OrderItem[]; },
  /** Ce s-a vândut între două momente. Ziua începe la miezul nopții de aici, nu la cel de pe server, deci limitele le calculează aplicația. */
  async sales(from: Date, to: Date): Promise<Sale[]> { return (ok(await supabase.rpc('ro_sales', { p_from: from.toISOString(), p_to: to.toISOString() })) ?? []) as Sale[]; },
  /** Produsele gata între două momente, cu comenzile lor, pentru PDF. Serverul dă cel mult 1000 de rânduri odată, deci se cer pe bucăți. */
  async soldOrders(from: Date, to: Date): Promise<{ orders: Order[]; items: OrderItem[] }> {
    const items: OrderItem[] = [], orders: Order[] = []; const PAGE = 1000;
    for (let at = 0; ; at += PAGE) { const part = (ok(await supabase.from('ro_order_items').select('*').eq('status', 'done').gte('done_at', from.toISOString()).lt('done_at', to.toISOString()).order('done_at').order('id').range(at, at + PAGE - 1)) ?? []) as OrderItem[]; items.push(...part); if (part.length < PAGE) break; }
    const ids = [...new Set(items.map(i => i.order_id))];
    for (let at = 0; at < ids.length; at += 100) orders.push(...((ok(await supabase.from('ro_orders').select('*').in('id', ids.slice(at, at + 100))) ?? []) as Order[]));
    return { items, orders: orders.sort((a, b) => a.created_at.localeCompare(b.created_at)) };
  },
  /** Șterge istoricul dintre două momente (doar Casierul are voie); întoarce câte comenzi au fost șterse. Cele active rămân. */
  async clearHistory(from: Date, to: Date): Promise<number> { const n = ok(await supabase.rpc('ro_clear_history', { p_from: from.toISOString(), p_to: to.toISOString() })) as number; notifyLocalChange('ro_order_items'); return n; },
  async restaurant() { return ok(await supabase.from('ro_restaurants').select('*').maybeSingle()) as Restaurant | null; },
  async updateRestaurant(patch: Partial<Omit<Restaurant, 'id'>>) { const r = await api.restaurant(); if (r) { ok(await supabase.from('ro_restaurants').update(patch).eq('id', r.id)); notifyLocalChange('ro_restaurants'); } },

  // ---- comenzi ----
  /**
   * Trimite produse la bucătar; întoarce id-ul comenzii în care au ajuns. Baza de date alege: comanda `order`, dacă e încă activă; altfel cea cu același număr
   * aflată la bucătar; altfel una nouă. Se poate repeta oricât fără dubluri (fiecare produs are id-ul lui). După 15 secunde fără răspuns renunță cu eroare.
   */
  async sendOrder(number: number, items: SentLine[], takeaway: boolean | null, order: string | null) { const id = ok(await supabase.rpc('ro_send_order', { p_number: number, p_items: items, p_takeaway: takeaway, p_order: order }).abortSignal(AbortSignal.timeout(15000))) as string; notifyLocalChange('ro_orders'); notifyLocalChange('ro_order_items'); return id; },
  /** Oprește o trimitere despre care nu știm dacă a ajuns: dacă a făcut o comandă nouă, o anulează. false = produsele sunt deja la bucătar, într-o comandă care are și altele. */
  async takeBack(ids: string[]): Promise<boolean> {
    const order = (ok(await supabase.from('ro_order_items').select('*').in('id', ids)) as OrderItem[])[0]?.order_id; if (!order) return true;
    if ((await api.activeOrderItems([order])).some(i => !ids.includes(i.id))) return false;
    await api.setOrderStatus(order, 'cancelled'); return true;
  },
  /** „Gata” (sau înapoi în lucru) pentru unul sau mai multe produse, într-o singură cerere: trimise separat, comanda putea rămâne „în lucru” deși totul era gata. */
  async setItemsDone(ids: string[], done: boolean) { if (ids.length) ok(await supabase.from('ro_order_items').update({ status: done ? 'done' : 'pending' }).in('id', ids)); notifyLocalChange('ro_order_items'); },
  /** `complete` = o aduce înapoi printre cele gata de servit. */
  async setOrderStatus(id: string, status: 'complete' | 'served' | 'cancelled') { ok(await supabase.from('ro_orders').update({ status }).eq('id', id)); notifyLocalChange('ro_orders'); },
  /** Închide ca servită o comandă la care bucătarul a uitat să apese „Gata”: ce a rămas se bifează (stocul și istoricul rămân corecte), apoi numărul se eliberează. */
  async finishOrder(id: string) { ok(await supabase.from('ro_order_items').update({ status: 'done' }).eq('order_id', id).eq('status', 'pending')); await api.setOrderStatus(id, 'served'); },
  /** Închide comenzile gata de cel puțin `minutes` minute; întoarce ce s-a închis. Se uită întâi pe server: dacă între timp s-a adăugat un produs sau bucătarul a luat-o înapoi, comanda rămâne. */
  async closeReady(ids: string[], minutes: number): Promise<string[]> {
    const items = await api.activeOrderItems(ids), before = serverNow() - minutes * 60000;
    const old = ids.filter(id => { const mine = items.filter(i => i.order_id === id); return mine.length > 0 && mine.every(i => i.status === 'done') && readySince(mine) <= before; }); if (!old.length) return [];
    const closed = ok(await supabase.from('ro_orders').update({ status: 'served' }).in('id', old).in('status', ['open', 'complete']).select('id')) as { id: string }[]; notifyLocalChange('ro_orders'); return closed.map(o => o.id);
  },
  /** Care dintre comenzile acestea au fost anulate. */
  async cancelled(ids: string[]): Promise<string[]> { return (ok(await supabase.from('ro_orders').select('id').in('id', ids).eq('status', 'cancelled')) as { id: string }[]).map(o => o.id); },

  // ---- produse și stoc (Casier) ----
  async upsert<T extends object>(table: string, row: T): Promise<any> { const r = ok(await supabase.from(table).upsert(row as any).select().single()); notifyLocalChange(table); return r; },
  /** Salvează mai multe rânduri dintr-o singură cerere (ex. noua ordine a categoriilor). */
  async upsertMany<T extends object>(table: string, rows: T[]): Promise<any[]> { if (!rows.length) return []; const r = (ok(await supabase.from(table).upsert(rows as any).select()) ?? []) as any[]; notifyLocalChange(table); return r; },
  async remove(table: string, col: string, id: string) { ok(await supabase.from(table).delete().eq(col, id)); notifyLocalChange(table); },
  /** Salvează un produs (nou sau existent). `stock` = doar ce s-a schimbat la stocul lui; `qty: null` înseamnă că nu se mai numără. */
  async saveProduct(item: Partial<MenuItem> & { names: Names; code: string | null }, stock: { qty?: number | null; low_threshold?: number }, restaurant_id: string): Promise<void> {
    const updated_at = new Date().toISOString(); const { qty, ...rest } = stock;
    const row = await api.upsert('ro_menu_items', { ...item, ...codeColumns(item.code), restaurant_id, updated_at }) as { id: string };
    if (Object.keys(stock).length) ok(await supabase.from('ro_stock').upsert({ menu_item_id: row.id, restaurant_id, updated_at, ...rest, ...(qty === undefined ? {} : qty === null ? { tracked: false } : { tracked: true, qty }) }, { onConflict: 'menu_item_id' }));
    notifyLocalChange('ro_stock');
  },
  /** Șterge un produs. Dacă apare în comenzi vechi, rândul lui rămâne pentru Istoric, dar nu se mai vede nicăieri, iar codul i se eliberează. */
  async deleteProduct(id: string) {
    try { await api.remove('ro_menu_items', 'id', id); }
    catch (e: any) { if (!/foreign key/i.test(e.message)) throw e; ok(await supabase.from('ro_menu_items').update({ active: false, code: null, code_text: null, updated_at: new Date().toISOString() }).eq('id', id)); notifyLocalChange('ro_menu_items'); }
  },
  async saveLabel(label: { id?: string; code: string; names: Names }, restaurant_id: string) { await api.upsert('ro_extras', { ...label, active: true, restaurant_id }); },
  /** Eticheta dispare din listă și codul i se eliberează; rândul rămâne, ca să se vadă în continuare pe comenzile deja trimise. */
  async deleteLabel(id: string) { ok(await supabase.from('ro_extras').update({ active: false, code: null }).eq('id', id)); notifyLocalChange('ro_extras'); },
  /** Ajustare atomică (apăsări rapide pe +/− se adună). Returnează noua cantitate. */
  async stockAdd(menu_item_id: string, delta: number): Promise<number> { return Number(ok(await supabase.rpc('ro_stock_add', { p_menu: menu_item_id, p_delta: delta }))); },
  async stockSet(menu_item_id: string, qty: number): Promise<number> { return Number(ok(await supabase.rpc('ro_stock_set', { p_menu: menu_item_id, p_qty: Math.round(qty) }))); },
  /** „S-a terminat” / „Îl am din nou”, din Casier sau de pe tabletă. Cantitatea numărată rămâne cum era. */
  async setStopped(menu_item_id: string, stopped: boolean) { ok(await supabase.from('ro_stock').update({ stopped, updated_at: new Date(serverNow()).toISOString() }).eq('menu_item_id', menu_item_id).select('menu_item_id').single()); notifyLocalChange('ro_stock'); },
  /** „Le am din nou”, pentru mai multe produse deodată. */
  async startAgain(ids: string[]) { ok(await supabase.from('ro_stock').update({ stopped: false, updated_at: new Date(serverNow()).toISOString() }).in('menu_item_id', ids)); notifyLocalChange('ro_stock'); },
  /** Produsele mai vechi, fără rând în stoc, primesc unul care nu se numără până nu scrii o cantitate. */
  async ensureStockRows(menuIds: string[], restaurant_id: string) { if (menuIds.length) ok(await supabase.from('ro_stock').upsert(menuIds.map(menu_item_id => ({ menu_item_id, restaurant_id, tracked: false })), { onConflict: 'menu_item_id', ignoreDuplicates: true })); notifyLocalChange('ro_stock'); },
  async patchStation(id: string, patch: Partial<Station>) { ok(await supabase.from('ro_stations').update(patch).eq('id', id)); notifyLocalChange('ro_stations'); },
  /** Bucătar nou (în baza de date: o „stație”); `sort` = numărul lui la „Comandă nouă”. */
  async createStation(name: string, restaurant_id: string, sort: number): Promise<Station> { const r = ok(await supabase.from('ro_stations').insert({ restaurant_id, name, sort }).select().single()) as Station; notifyLocalChange('ro_stations'); return r; },
  /**
   * Șterge un bucătar. Preparatele lui și ce are în lucru trec la `to` (null = rămân fără bucătar); ce a gătit deja rămâne în istoric, fără numele lui;
   * tabletele lui se deconectează singure. Dacă între timp primește o comandă nouă, baza de date refuză ștergerea și nu se pierde nimic.
   */
  async deleteStation(id: string, to: string | null) {
    if (to) ok(await supabase.from('ro_order_items').update({ station_id: to }).eq('station_id', id).eq('status', 'pending'));
    ok(await supabase.from('ro_order_items').update({ station_id: null }).eq('station_id', id));
    ok(await supabase.from('ro_menu_items').update({ station_id: to, updated_at: new Date().toISOString() }).eq('station_id', id));
    const gone = ok(await supabase.from('ro_stations').delete().eq('id', id).select('id')) as { id: string }[] | null;
    ['ro_stations', 'ro_menu_items', 'ro_devices', 'ro_order_items'].forEach(notifyLocalChange);
    if (!gone?.length) throw new Error('not deleted');
  },
  /** Preparatele alese merg de acum la acest bucătar (null = fără bucătar). */
  async setMenuStation(ids: string[], station_id: string | null) { if (ids.length) ok(await supabase.from('ro_menu_items').update({ station_id, updated_at: new Date().toISOString() }).in('id', ids)); notifyLocalChange('ro_menu_items'); },

  // ---- copii de siguranță ----
  /** Ultimele copii, cele mai noi primele, fără conținutul lor. */
  async copies(): Promise<CopyRow[]> { return (ok(await supabase.from('ro_backups').select('id,created_at,device_name,why:payload->>why,count:payload->count').eq('payload->>v', '2').order('created_at', { ascending: false }).limit(30)) ?? []) as unknown as CopyRow[]; },
  async copy(id: string): Promise<Copy> { return (ok(await supabase.from('ro_backups').select('payload').eq('id', id).single()) as { payload: Copy }).payload; },
  async addCopy(device: Device, payload: Copy): Promise<string> { const r = ok(await supabase.from('ro_backups').insert({ restaurant_id: device.restaurant_id, device_id: device.id, station_id: device.station_id, device_name: device.name, payload }).select('id').single()) as { id: string }; notifyLocalChange('ro_backups'); return r.id; },
  /** Înlocuiește o copie; null dacă nu mai există. */
  async replaceCopy(id: string, payload: Copy): Promise<string | null> { const r = ok(await supabase.from('ro_backups').update({ payload, created_at: payload.at }).eq('id', id).select('id')) as { id: string }[]; notifyLocalChange('ro_backups'); return r[0]?.id ?? null; },
  /** Eliberează codurile de care are nevoie o refacere: codul e unic, iar două produse care și-au schimbat codurile între ele s-ar bloca unul pe altul. */
  async dropCodes(menu: string[], labels: string[]) {
    if (menu.length) ok(await supabase.from('ro_menu_items').update({ code: null, code_text: null }).in('id', menu));
    if (labels.length) ok(await supabase.from('ro_extras').update({ code: null }).in('id', labels));
  },
  async saveMenu(items: MenuItem[]) { const updated_at = new Date().toISOString(); await api.upsertMany('ro_menu_items', items.map(m => ({ ...m, ...codeColumns(m.code), updated_at }))); },
  async saveStock(rows: (Partial<StockRow> & { menu_item_id: string })[]) { if (rows.length) ok(await supabase.from('ro_stock').upsert(rows, { onConflict: 'menu_item_id' })); notifyLocalChange('ro_stock'); },
};
