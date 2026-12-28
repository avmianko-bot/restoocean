import { useMemo } from 'react';
import { api } from './supabase/api';
import { useLive } from './supabase/realtime';
import { withRealStatus } from '../domain/rules';
import type { Category, Device, Label, MenuItem, Order, OrderItem, Station, StockRow } from '../domain/types';

export interface Catalog {
  stations: Station[]; devices: Device[]; categories: Category[]; menu: MenuItem[]; labels: Label[]; stock: StockRow[];
  restaurant: { id: string; name: string; order_number_max: number } | null;
}
const EMPTY: Catalog = { stations: [], devices: [], categories: [], menu: [], labels: [], stock: [], restaurant: null };

/** Produsele cu stocul lor, etichetele, bucătarii, tabletele și categoriile — live. `cat.labels` le are și pe cele șterse (`active: false`), pentru comenzile deja trimise. */
export function useCatalog() {
  const r = useLive<Catalog>(['ro_stations', 'ro_devices', 'ro_categories', 'ro_menu_items', 'ro_extras', 'ro_stock', 'ro_restaurants'], async () => {
    const [stations, devices, categories, menu, labels, stock, restaurant] = await Promise.all([
      api.stations(), api.devices(), api.categories(), api.menu(), api.labels(), api.stock(), api.restaurant()]);
    return { stations, devices, categories, menu, labels, stock, restaurant };
  });
  const cat = r.data ?? EMPTY;
  const menuById = useMemo(() => new Map(cat.menu.map(m => [m.id, m])), [cat.menu]);
  const labelById = useMemo(() => new Map(cat.labels.map(l => [l.id, l])), [cat.labels]);
  return { ...r, cat, menuById, labelById };
}

export interface OrdersData { orders: Order[]; items: OrderItem[] }
/** Comenzi active (open/complete) cu preparatele lor — live. */
export function useOrders() {
  return useLive<OrdersData>(['ro_orders', 'ro_order_items'], async () => {
    const orders = await api.activeOrders(); const items = await api.activeOrderItems(orders.map(o => o.id));
    return { orders: orders.map(o => withRealStatus(o, items.filter(i => i.order_id === o.id))), items };
  });
}
