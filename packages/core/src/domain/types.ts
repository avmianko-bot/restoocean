export type Lang = 'ro' | 'sk' | 'zh-CN';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'ro', label: 'Română' }, { id: 'sk', label: 'Slovenčina' }, { id: 'zh-CN', label: '简体中文' },
];
export const LANG_FLAGS: Record<Lang, string> = { ro: '🇷🇴', sk: '🇸🇰', 'zh-CN': '🇨🇳' };
export type Names = Record<Lang, string>;
export type Role = 'cashier' | 'kitchen' | 'admin';

export interface Station { id: string; restaurant_id: string; name: string; sort: number; max_visible_orders: number; show_ingredients: boolean; show_photos: boolean }
export interface Device { id: string; restaurant_id: string; role: Role; station_id: string | null; name: string | null; lang: Lang; platform: string | null; app_version: string | null; last_seen: string }
export interface Category { id: string; restaurant_id: string; names: Names; default_station_id: string | null; sort: number }
export interface MenuItem { id: string; restaurant_id: string; category_id: string | null; station_id: string | null; /** Cod numeric tastat la casă (1–9999), unic în restaurant. */ code: number | null; names: Names; photo_path: string | null; prep_seconds: number; active: boolean; sort: number; updated_at: string }
export interface IngredientGroup { id: string; restaurant_id: string; names: Names }
export interface Ingredient { id: string; restaurant_id: string; group_id: string | null; names: Names }
export interface ItemIngredient { item_id: string; ingredient_id: string }
export interface Extra { id: string; restaurant_id: string; names: Names; active: boolean }
export interface ExtraItem { extra_id: string; item_id: string }
export type OrderStatus = 'open' | 'complete' | 'served' | 'cancelled';
export interface Order { id: string; restaurant_id: string; number: number; table_label: string | null; waiter_name: string | null; status: OrderStatus; created_at: string; completed_at: string | null }
export interface OrderItem {
  id: string; order_id: string; restaurant_id: string; menu_item_id: string; station_id: string | null; qty: number;
  removed_ingredient_ids: string[]; removed_group_ids: string[]; extra_ids: string[]; free_note: string | null;
  timer_mode: 'up' | 'down'; target_seconds: number; status: 'pending' | 'done'; done_at: string | null; created_at: string;
}
export interface StockRow { menu_item_id: string; restaurant_id: string; qty: number; low_threshold: number; tracked: boolean; updated_at: string }
export interface StockItem { id: string; restaurant_id: string; names: Names; unit: string; qty: number; low_threshold: number; updated_at: string }
export interface ItemStock { menu_item_id: string; stock_item_id: string; qty_per_portion: number }
export interface Backup { id: string; restaurant_id: string; device_id: string; station_id: string | null; device_name: string | null; payload: any; status: 'received' | 'restored' | 'archived'; created_at: string }
export interface Release { id: string; restaurant_id: string; target_app: 'kitchen' | 'cashier' | 'console'; version: string; notes: string | null; storage_path: string; sha256: string | null; size_bytes: number | null; install_mode: 'device_setting' | 'force' | 'scheduled'; scheduled_at: string | null; published: boolean; created_at: string }
export interface UpdateStatus { release_id: string; device_id: string; state: 'pending' | 'downloading' | 'ready' | 'installed' | 'failed'; progress: number | null; updated_at: string }
export interface DeviceSettings { device_id: string; update_mode: 'manual' | 'auto'; settings: any }

/** Linie de comandă pentru RPC ro_create_order. */
export interface NewOrderLine {
  /** Stație aleasă manual; dacă lipsește, preparatul merge automat la stația lui din meniu. */
  station_id?: string;
  menu_item_id: string; qty: number; removed_ingredient_ids: string[]; removed_group_ids: string[]; extra_ids: string[];
  free_note?: string; timer_mode: 'up' | 'down'; target_seconds: number;
}
