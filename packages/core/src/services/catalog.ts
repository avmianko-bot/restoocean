import { useMemo, useEffect, useRef } from 'react';
import { api } from './supabase/api';
import { useLive } from './supabase/realtime';
import { prefetchPhotos } from './supabase/storage';
import { withRealStatus } from '../domain/rules';
import type { Category, Device, Extra, ExtraItem, MenuItem, Order, OrderItem, Station, StockRow } from '../domain/types';

export interface Catalog {
  stations: Station[]; devices: Device[]; categories: Category[]; menu: MenuItem[]; extras: Extra[]; extraItems: ExtraItem[]; stock: StockRow[];
  restaurant: { id: string; name: string; order_number_max: number } | null;
}
const EMPTY: Catalog = { stations: [], devices: [], categories: [], menu: [], extras: [], extraItems: [], stock: [], restaurant: null };

/** Produsele cu stocul lor, bucătarii, tabletele, categoriile și extra-urile — live. Pozele se pre-descarcă în cache local. */
export function useCatalog() {
  const r = useLive<Catalog>(['ro_stations', 'ro_devices', 'ro_categories', 'ro_menu_items', 'ro_extras', 'ro_extra_items', 'ro_stock', 'ro_restaurants'], async () => {
    const [stations, devices, categories, menu, extras, extraItems, stock, restaurant] = await Promise.all([
      api.stations(), api.devices(), api.categories(), api.menu(), api.extras(), api.extraItems(), api.stock(), api.restaurant()]);
    return { stations, devices, categories, menu, extras, extraItems, stock, restaurant };
  });
  const cat = r.data ?? EMPTY;
  const photos = useRef('');
  useEffect(() => { const k = cat.menu.map(m => m.photo_path).join('|'); if (k !== photos.current) { photos.current = k; prefetchPhotos(cat.menu.map(m => m.photo_path)); } }, [cat.menu]);
  const menuById = useMemo(() => new Map(cat.menu.map(m => [m.id, m])), [cat.menu]);
  const extraById = useMemo(() => new Map(cat.extras.map(i => [i.id, i])), [cat.extras]);
  return { ...r, cat, menuById, extraById };
}

export interface OrdersData { orders: Order[]; items: OrderItem[] }
/** Comenzi active (open/complete) cu preparatele lor — live. */
export function useOrders() {
  return useLive<OrdersData>(['ro_orders', 'ro_order_items'], async () => {
    const orders = await api.activeOrders(); const items = await api.activeOrderItems(orders.map(o => o.id));
    return { orders: orders.map(o => withRealStatus(o, items.filter(i => i.order_id === o.id))), items };
  });
}
