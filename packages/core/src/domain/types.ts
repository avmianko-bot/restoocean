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
/** Etichetele de pe un produs din comandă (`Label.id`): cele puse cu minus stau în `removed_ingredient_ids`, cele puse cu plus în `extra_ids` (coloanele existau deja în `ro_order_items`). Tot în `extra_ids` stă și produsul scris ca literă după cod (`MenuItem.id`): 12E = produsul 12 gătit cu produsul E. */
export interface Marked { removed_ingredient_ids: string[]; extra_ids: string[] }
export type OrderStatus = 'open' | 'complete' | 'served' | 'cancelled';
export interface Order { id: string; restaurant_id: string; number: number; table_label: string | null; waiter_name: string | null; status: OrderStatus; created_at: string; completed_at: string | null; /** „La pachet” */ takeaway: boolean }
export interface OrderItem extends Marked {
  id: string; order_id: string; restaurant_id: string; menu_item_id: string; station_id: string | null; qty: number;
  free_note: string | null;
  timer_mode: 'up' | 'down'; target_seconds: number; status: 'pending' | 'done'; done_at: string | null; created_at: string;
}
export interface StockRow { menu_item_id: string; restaurant_id: string; qty: number; low_threshold: number; tracked: boolean; /** „S-a terminat”: oprit cu mâna, din Casier sau de pe tabletă */ stopped: boolean; updated_at: string }
export interface Restaurant { id: string; name: string; order_number_max: number; /** după câte minute o comandă se face galbenă, apoi roșie */ warn_minutes: number; late_minutes: number }
/** Ce s-a vândut într-o perioadă; `with_ids` = produsele scrise ca literă după cod (12E). */
export interface Sale { menu_item_id: string; with_ids: string[]; station_id: string | null; total: number }
/** De ce s-a făcut o copie de siguranță: singură, la cerere sau chiar înainte de o refacere. */
export type CopyWhy = 'auto' | 'hand' | 'before';
export interface CopyCount { products: number; labels: number; cooks: number }
/** O copie de siguranță (`payload` din `ro_backups`). Până la 2.0.0 copiile aveau doar setările, fără `v`. */
export interface Copy { v: 2; at: string; why: CopyWhy; count: CopyCount; restaurant: Restaurant; stations: Station[]; categories: Category[]; menu: MenuItem[]; labels: Label[]; stock: StockRow[]; settings: object }
/** Rândul unei copii în listă, fără conținutul ei. */
export interface CopyRow { id: string; created_at: string; device_name: string | null; why: CopyWhy; count: CopyCount }

/** Un produs trimis la bucătar (RPC ro_send_order). `id` e făcut de Casier: aceeași trimitere, ajunsă de două ori, nu se dublează. */
export interface SentLine extends NewOrderLine { id: string }
/** Un produs din comanda care se scrie acum. */
export interface NewOrderLine extends Marked {
  /** Stație aleasă manual; dacă lipsește, preparatul merge automat la stația lui din meniu. */
  station_id?: string;
  menu_item_id: string; qty: number;
  free_note?: string; timer_mode: 'up' | 'down'; target_seconds: number;
}
