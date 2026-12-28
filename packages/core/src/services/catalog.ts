import { useMemo } from 'react';
import { api } from './supabase/api';
import { useLive } from './supabase/realtime';
import { withRealStatus } from '../domain/rules';
import { useMarked } from './marks';
import type { Category, Device, Label, MenuItem, Order, OrderItem, Restaurant, Station, StockRow } from '../domain/types';

export interface Catalog {
  stations: Station[]; devices: Device[]; categories: Category[]; menu: MenuItem[]; labels: Label[]; stock: StockRow[];
  restaurant: Restaurant | null;
}
const EMPTY: Catalog = { stations: [], devices: [], categories: [], menu: [], labels: [], stock: [], restaurant: null };

/** Produsele cu stocul lor, etichetele, bucătarii, tabletele și categoriile — live. `cat.labels` le are și pe cele șterse (`active: false`), pentru comenzile deja trimise. */
export function useCatalog() {
  const r = useLive<Catalog>(['ro_stations', 'ro_devices', 'ro_categories', 'ro_menu_items', 'ro_extras', 'ro_stock', 'ro_restaurants'], async () => {
    const [stations, devices, categories, menu, labels, stock, restaurant] = await Promise.all([
      api.stations(), api.devices(), api.categories(), api.menu(), api.labels(), api.stock(), api.restaurant()]);
    return { stations, devices, categories, menu, labels, stock, restaurant };
  }, [], 'catalog');
  const cat = r.data ?? EMPTY;
  const menuById = useMemo(() => new Map(cat.menu.map(m => [m.id, m])), [cat.menu]);
  const labelById = useMemo(() => new Map(cat.labels.map(l => [l.id, l])), [cat.labels]);
  return { ...r, cat, menuById, labelById };
}

export interface OrdersData { orders: Order[]; items: OrderItem[] }
/** Comenzi active (open/complete) cu preparatele lor — live, cu tot cu „Gata” apăsat aici și încă netrimis. */
export function useOrders() {
  const r = useLive<OrdersData>(['ro_orders', 'ro_order_items'], async () => { const orders = await api.activeOrders(); return { orders, items: await api.activeOrderItems(orders.map(o => o.id)) }; }, [], 'orders');
  const items = useMarked(r.data?.items);
  const data = useMemo(() => (r.data && items ? { orders: r.data.orders.map(o => withRealStatus(o, items.filter(i => i.order_id === o.id))), items } : undefined), [r.data, items]);
  return { ...r, data };
}
