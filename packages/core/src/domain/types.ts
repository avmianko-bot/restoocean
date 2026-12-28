export type Lang = 'ro' | 'sk' | 'zh-CN';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'ro', label: 'Română' }, { id: 'sk', label: 'Slovenčina' }, { id: 'zh-CN', label: '简体中文' },
];
export const LANG_FLAGS: Record<Lang, string> = { ro: '🇷🇴', sk: '🇸🇰', 'zh-CN': '🇨🇳' };
export type Names = Record<Lang, string>;
export type Role = 'cashier' | 'kitchen' | 'admin';

export interface Station { id: string; restaurant_id: string; name: string; sort: number; max_visible_orders: number; show_ingredients: boolean; show_photos: boolean }
export interface Device { id: string; restaurant_id: string; role: Role; station_id: string | null; name: string | null; lang: Lang; platform: string | null; app_version: string | null; last_seen: string }
export interface Category { id: string; restaurant_id: string; names: Names; sort: number }
export interface MenuItem { id: string; restaurant_id: string; category_id: string | null; station_id: string | null; /** Codul scris la „Comandă nouă”: cifre și litere mari (12, 12A, B1), unic în restaurant. */ code: string | null; names: Names; prep_seconds: number; active: boolean; sort: number; updated_at: string }
/** O etichetă (ex. „ceapă”) cu codul ei. Pe un produs din comandă se pune cu minus sau cu plus: 12-30 = „FĂRĂ CEAPĂ”, 12+30 = „+ CEAPĂ”. În baza de date stă în `ro_extras`; una ștearsă rămâne cu `active: false`, ca să se vadă în comenzile deja trimise. */
export interface Label { id: string; restaurant_id: string; names: Names; active: boolean; code: string | null }
export type Sign = '-' | '+';
/** Etichetele de pe un produs din comandă (`Label.id`): cele puse cu minus stau în `removed_ingredient_ids`, cele puse cu plus în `extra_ids` (coloanele existau deja în `ro_order_items`). */
export interface Marked { removed_ingredient_ids: string[]; extra_ids: string[] }
export type OrderStatus = 'open' | 'complete' | 'served' | 'cancelled';
export interface Order { id: string; restaurant_id: string; number: number; table_label: string | null; waiter_name: string | null; status: OrderStatus; created_at: string; completed_at: string | null }
export interface OrderItem extends Marked {
  id: string; order_id: string; restaurant_id: string; menu_item_id: string; station_id: string | null; qty: number;
  free_note: string | null;
  timer_mode: 'up' | 'down'; target_seconds: number; status: 'pending' | 'done'; done_at: string | null; created_at: string;
}
export interface StockRow { menu_item_id: string; restaurant_id: string; qty: number; low_threshold: number; tracked: boolean; updated_at: string }
export interface Backup { id: string; restaurant_id: string; device_id: string; station_id: string | null; device_name: string | null; payload: any; status: 'received' | 'restored' | 'archived'; created_at: string }
export interface Release { id: string; restaurant_id: string; target_app: 'kitchen' | 'cashier'; version: string; notes: string | null; storage_path: string; sha256: string | null; size_bytes: number | null; install_mode: 'device_setting' | 'force' | 'scheduled'; scheduled_at: string | null; published: boolean; created_at: string }
export interface UpdateStatus { release_id: string; device_id: string; state: 'pending' | 'downloading' | 'ready' | 'installed' | 'failed'; progress: number | null; updated_at: string }
export interface DeviceSettings { device_id: string; update_mode: 'manual' | 'auto'; settings: any }

/** Linie de comandă pentru RPC ro_create_order. */
export interface NewOrderLine extends Marked {
  /** Stație aleasă manual; dacă lipsește, preparatul merge automat la stația lui din meniu. */
  station_id?: string;
  menu_item_id: string; qty: number;
  free_note?: string; timer_mode: 'up' | 'down'; target_seconds: number;
}
