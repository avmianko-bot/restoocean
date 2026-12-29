import { useMemo, useRef } from 'react';
import { api } from './supabase/api';
import { useLive, type Change } from './supabase/realtime';
import { withRealStatus } from '../domain/rules';
import { useMarked } from './marks';
import type { Category, Device, Label, MenuItem, Order, OrderItem, Restaurant, Station, StockRow } from '../domain/types';

export interface Catalog {
  stations: Station[]; devices: Device[]; categories: Category[]; menu: MenuItem[]; labels: Label[]; stock: StockRow[];
  restaurant: Restaurant | null;
}
const EMPTY: Catalog = { stations: [], devices: [], categories: [], menu: [], labels: [], stock: [], restaurant: null };

/** Fiecare aparat își anunță prezența în fiecare minut. Se schimbă doar rândul lui, așa că nu se cere iar tot meniul. */
const seen = (cat: Catalog, c: Change): Catalog | null => (c.table === 'ro_devices' && c.eventType === 'UPDATE' && cat.devices.some(d => d.id === c.new.id) ? { ...cat, devices: cat.devices.map(d => (d.id === c.new.id ? { ...d, ...c.new } : d)) } : null);

/** Produsele cu stocul lor, etichetele, bucătarii, tabletele și categoriile — live. `cat.labels` le are și pe cele șterse (`active: false`), pentru comenzile deja trimise. */
export function useCatalog() {
  const r = useLive<Catalog>(['ro_stations', 'ro_devices', 'ro_categories', 'ro_menu_items', 'ro_extras', 'ro_stock', 'ro_restaurants'], async () => {
    const [stations, devices, categories, menu, labels, stock, restaurant] = await Promise.all([
      api.stations(), api.devices(), api.categories(), api.menu(), api.labels(), api.stock(), api.restaurant()]);
    return { stations, devices, categories, menu, labels, stock, restaurant };
  }, [], { keep: 'catalog', every: 300000, patch: seen });
  const cat = r.data ?? EMPTY;
  const menuById = useMemo(() => new Map(cat.menu.map(m => [m.id, m])), [cat.menu]);
  const labelById = useMemo(() => new Map(cat.labels.map(l => [l.id, l])), [cat.labels]);
  return { ...r, cat, menuById, labelById };
}

export interface OrdersData { orders: Order[]; items: OrderItem[] }
/** Produsele rămân unde au apărut prima dată: baza de date le întoarce în altă ordine după fiecare „Gata”, iar pe tabletă rândurile ar sări sub deget. */
function useSteady(items: OrderItem[] | undefined): OrderItem[] | undefined {
  const known = useRef<string[]>([]);
  return useMemo(() => {
    if (!items) return items; const place = new Map(known.current.map((id, n) => [id, n]));
    const out = items.map((i, n) => ({ i, at: place.get(i.id) ?? place.size + n })).sort((a, b) => a.at - b.at).map(x => x.i);
    known.current = out.map(i => i.id); return out;
  }, [items]);
}
/** Comenzi active (open/complete) cu preparatele lor — live, cu tot cu „Gata” apăsat aici și încă netrimis. */
export function useOrders() {
  const r = useLive<OrdersData>(['ro_orders', 'ro_order_items'], async () => { const orders = await api.activeOrders(); return { orders, items: await api.activeOrderItems(orders.map(o => o.id)) }; }, [], { keep: 'orders', every: 30000 });
  const items = useMarked(useSteady(r.data?.items));
  const data = useMemo(() => (r.data && items ? { orders: r.data.orders.map(o => withRealStatus(o, items.filter(i => i.order_id === o.id))), items } : undefined), [r.data, items]);
  return { ...r, data };
}
