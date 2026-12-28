import { supabase } from './client';
import { notifyLocalChange } from './changes';
import type { Backup, Category, Device, DeviceSettings, Label, Lang, MenuItem, Names, NewOrderLine, Order, OrderItem, Release, Station, StockRow, UpdateStatus } from '../../domain/types';

function ok<T>(r: { data: T | null; error: { message: string } | null }): T { if (r.error) throw new Error(r.error.message); return r.data as T; }

/** Codul unui produs stă în două coloane: numerele 1–9999 în `code`, ca aplicațiile mai vechi de 1.9.5 să le vadă în continuare, iar restul (12A, B1) în `code_text`. În aplicație există doar `code`, ca text. */
type MenuRow = Omit<MenuItem, 'code'> & { code: number | null; code_text?: string | null };
const fromRow = ({ code_text, ...m }: MenuRow): MenuItem => ({ ...m, code: code_text ?? (m.code == null ? null : String(m.code)) });
const codeColumns = (code: string | null) => (code && /^[1-9]\d{0,3}$/.test(code) ? { code: +code, code_text: null } : { code: null, code_text: code || null });

export const api = {
  // ---- identitate / împerechere ----
  async myDevice(): Promise<Device | null> { const { data: u } = await supabase.auth.getUser(); if (!u.user) return null;
    return ok(await supabase.from('ro_devices').select('*').eq('id', u.user.id).maybeSingle()) as Device | null; },
  async createRestaurant(name: string, role: 'cashier' | 'admin', lang: Lang) { return ok(await supabase.rpc('ro_create_restaurant', { p_name: name, p_role: role, p_lang: lang })) as string; },
  async createPairing(role: 'kitchen' | 'cashier' | 'admin' = 'kitchen', station: string | null = null) { return ok(await supabase.rpc('ro_create_pairing', { p_role: role, p_station: station })) as string; },
  async claimPairing(code: string, name: string | null, lang: Lang, platform: string) { return ok(await supabase.rpc('ro_claim_pairing', { p_code: code, p_name: name, p_lang: lang, p_platform: platform })) as string; },
  async touchDevice(id: string, patch: Partial<Pick<Device, 'lang' | 'app_version' | 'name'>>) { ok(await supabase.from('ro_devices').update({ ...patch, last_seen: new Date().toISOString() }).eq('id', id)); },
  async renameDevice(id: string, name: string) { ok(await supabase.from('ro_devices').update({ name }).eq('id', id)); },
  /** Mută o tabletă la alt bucătar; null = o deconectează (tableta cere din nou un cod QR). */
  async setDeviceStation(id: string, station_id: string | null) { ok(await supabase.from('ro_devices').update({ station_id }).eq('id', id)); notifyLocalChange('ro_devices'); },

  // ---- citiri ----
  async list<T>(table: string, order?: string): Promise<T[]> { let q = supabase.from(table).select('*'); if (order) q = q.order(order); return (ok(await q) ?? []) as T[]; },
  stations: () => api.list<Station>('ro_stations', 'sort'), devices: () => api.list<Device>('ro_devices'), categories: () => api.list<Category>('ro_categories', 'sort'),
  async menu(): Promise<MenuItem[]> { return (await api.list<MenuRow>('ro_menu_items', 'sort')).map(fromRow); }, labels: () => api.list<Label>('ro_extras'),
  stock: () => api.list<StockRow>('ro_stock'), backups: () => api.list<Backup>('ro_backups', 'created_at'), releases: () => api.list<Release>('ro_releases', 'created_at'),
  updateStatus: () => api.list<UpdateStatus>('ro_update_status'),
  async activeOrders(): Promise<Order[]> { return (ok(await supabase.from('ro_orders').select('*').in('status', ['open', 'complete']).order('created_at')) ?? []) as Order[]; },
  async activeOrderItems(orderIds: string[]): Promise<OrderItem[]> { if (!orderIds.length) return []; return (ok(await supabase.from('ro_order_items').select('*').in('order_id', orderIds)) ?? []) as OrderItem[]; },
  async historyTotal(): Promise<{ menu_item_id: string; total: number; day: string }[]> { return (ok(await supabase.from('ro_history_total').select('*')) ?? []) as any; },
  async historyByStation(): Promise<{ station_id: string | null; menu_item_id: string; total: number; day: string }[]> { return (ok(await supabase.from('ro_history_by_station').select('*')) ?? []) as any; },
  async restaurant() { return ok(await supabase.from('ro_restaurants').select('*').maybeSingle()) as { id: string; name: string; order_number_max: number } | null; },
  async updateRestaurant(patch: { name?: string; order_number_max?: number }) { const r = await api.restaurant(); if (r) { ok(await supabase.from('ro_restaurants').update(patch).eq('id', r.id)); notifyLocalChange('ro_restaurants'); } },

  // ---- comenzi ----
  /** Trimite comanda; dacă rețeaua nu răspunde în 15 secunde renunță cu eroare, ca ecranul să nu rămână blocat pe „Se trimite”. */
  async createOrder(number: number, table: string, waiter: string, items: NewOrderLine[]) { const id = ok(await supabase.rpc('ro_create_order', { p_number: number, p_table: table, p_waiter: waiter, p_items: items }).abortSignal(AbortSignal.timeout(15000))) as string; notifyLocalChange('ro_orders'); return id; },
  /** „Gata” (sau înapoi în lucru) pentru unul sau mai multe produse, într-o singură cerere: trimise separat, comanda putea rămâne „în lucru” deși totul era gata. */
  async setItemsDone(ids: string[], done: boolean) { if (ids.length) ok(await supabase.from('ro_order_items').update({ status: done ? 'done' : 'pending' }).in('id', ids)); notifyLocalChange('ro_order_items'); },
  async setOrderStatus(id: string, status: 'served' | 'cancelled') { ok(await supabase.from('ro_orders').update({ status }).eq('id', id)); notifyLocalChange('ro_orders'); },
  /** Închide ca servită o comandă la care bucătarul a uitat să apese „Gata”: ce a rămas se bifează (stocul și istoricul rămân corecte), apoi numărul se eliberează. */
  async finishOrder(id: string) { ok(await supabase.from('ro_order_items').update({ status: 'done' }).eq('order_id', id).eq('status', 'pending')); await api.setOrderStatus(id, 'served'); },

  // ---- produse și stoc (Casier) ----
  async upsert<T extends object>(table: string, row: T): Promise<any> { const r = ok(await supabase.from(table).upsert(row as any).select().single()); notifyLocalChange(table); return r; },
  /** Salvează mai multe rânduri dintr-o singură cerere (ex. noua ordine a categoriilor). */
  async upsertMany<T extends object>(table: string, rows: T[]): Promise<any[]> { const r = (ok(await supabase.from(table).upsert(rows as any).select()) ?? []) as any[]; notifyLocalChange(table); return r; },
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

  // ---- backup ----
  async sendBackup(device: Device, payload: unknown) { ok(await supabase.from('ro_backups').insert({ restaurant_id: device.restaurant_id, device_id: device.id, station_id: device.station_id, device_name: device.name, payload })); },
  async setBackupStatus(id: string, status: Backup['status']) { ok(await supabase.from('ro_backups').update({ status }).eq('id', id)); },

  // ---- actualizări ----
  async deviceSettings(id: string): Promise<DeviceSettings | null> { return ok(await supabase.from('ro_device_settings').select('*').eq('device_id', id).maybeSingle()) as DeviceSettings | null; },
  async saveDeviceSettings(id: string, update_mode: 'manual' | 'auto', settings: unknown) { ok(await supabase.from('ro_device_settings').upsert({ device_id: id, update_mode, settings, updated_at: new Date().toISOString() })); },
  async allDeviceSettings() { return api.list<DeviceSettings>('ro_device_settings'); },
  async releaseTargets(release_id: string) { return (ok(await supabase.from('ro_release_targets').select('device_id').eq('release_id', release_id)) ?? []) as { device_id: string }[]; },
  async reportUpdate(release_id: string, device_id: string, state: UpdateStatus['state'], progress = 0) { ok(await supabase.from('ro_update_status').upsert({ release_id, device_id, state, progress, updated_at: new Date().toISOString() })); },
  async publishRelease(r: Omit<Release, 'id' | 'created_at' | 'published'>, deviceIds: string[]) {
    const row = ok(await supabase.from('ro_releases').insert({ ...r, published: false }).select().single()) as Release;
    if (deviceIds.length) ok(await supabase.from('ro_release_targets').insert(deviceIds.map(device_id => ({ release_id: row.id, device_id }))));
    ok(await supabase.from('ro_releases').update({ published: true }).eq('id', row.id));
    return row;
  },
  async unpublishRelease(id: string) { ok(await supabase.from('ro_releases').update({ published: false }).eq('id', id)); },
};
