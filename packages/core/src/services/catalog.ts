import { useMemo, useEffect, useRef } from 'react';
import { api } from './supabase/api';
import { useLive } from './supabase/realtime';
import { prefetchPhotos } from './supabase/storage';
import type { Category, Device, Extra, ExtraItem, Ingredient, IngredientGroup, ItemIngredient, MenuItem, Order, OrderItem, Station, StockRow, StockItem, ItemStock } from '../domain/types';

export interface Catalog {
  stations: Station[]; devices: Device[]; categories: Category[]; menu: MenuItem[]; groups: IngredientGroup[]; ingredients: Ingredient[];
  itemIngredients: ItemIngredient[]; extras: Extra[]; extraItems: ExtraItem[]; stock: StockRow[]; stockItems: StockItem[]; itemStock: ItemStock[];
  restaurant: { id: string; name: string; order_number_max: number } | null;
}
const EMPTY: Catalog = { stations: [], devices: [], categories: [], menu: [], groups: [], ingredients: [], itemIngredients: [], extras: [], extraItems: [], stock: [], stockItems: [], itemStock: [], restaurant: null };

/** Meniu, stații, ingrediente, stoc — live. Pozele se pre-descarcă în cache local. */
export function useCatalog() {
  const r = useLive<Catalog>(['ro_stations', 'ro_devices', 'ro_categories', 'ro_menu_items', 'ro_ingredient_groups', 'ro_ingredients', 'ro_item_ingredients', 'ro_extras', 'ro_extra_items', 'ro_stock', 'ro_stock_items', 'ro_item_stock', 'ro_restaurants'], async () => {
    const [stations, devices, categories, menu, groups, ingredients, itemIngredients, extras, extraItems, stock, stockItems, itemStock, restaurant] = await Promise.all([
      api.stations(), api.devices(), api.categories(), api.menu(), api.groups(), api.ingredients(), api.itemIngredients(), api.extras(), api.extraItems(), api.stock(), api.stockItems(), api.itemStock(), api.restaurant()]);
    return { stations, devices, categories, menu, groups, ingredients, itemIngredients, extras, extraItems, stock, stockItems, itemStock, restaurant };
  });
  const cat = r.data ?? EMPTY;
  const photos = useRef('');
  useEffect(() => { const k = cat.menu.map(m => m.photo_path).join('|'); if (k !== photos.current) { photos.current = k; prefetchPhotos(cat.menu.map(m => m.photo_path)); } }, [cat.menu]);
  const menuById = useMemo(() => new Map(cat.menu.map(m => [m.id, m])), [cat.menu]);
  const ingById = useMemo(() => new Map(cat.ingredients.map(i => [i.id, i])), [cat.ingredients]);
  const groupById = useMemo(() => new Map(cat.groups.map(i => [i.id, i])), [cat.groups]);
  const extraById = useMemo(() => new Map(cat.extras.map(i => [i.id, i])), [cat.extras]);
  const ingredientsOf = (itemId: string) => cat.itemIngredients.filter(x => x.item_id === itemId).map(x => ingById.get(x.ingredient_id)).filter(Boolean) as Ingredient[];
  return { ...r, cat, menuById, ingById, groupById, extraById, ingredientsOf };
}

export interface OrdersData { orders: Order[]; items: OrderItem[] }
/** Comenzi active (open/complete) cu preparatele lor — live. */
export function useOrders() {
  return useLive<OrdersData>(['ro_orders', 'ro_order_items'], async () => {
    const orders = await api.activeOrders(); const items = await api.activeOrderItems(orders.map(o => o.id)); return { orders, items };
  });
}
