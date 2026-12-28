import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from './supabase/api';
import { settings, useSettings, type AppSettings } from './settings';
import type { Catalog } from './catalog';
import type { Category, Copy, CopyCount, CopyWhy, Device, Label, MenuItem, StockRow } from '../domain/types';

const LAST = 'ro-copy', AUTO = 'ro-copy-auto', QUIET = 60e3, AGAIN = 10 * 60e3;

/** Copia: bucătarii, categoriile, produsele cu stocul lor, etichetele, setările restaurantului și ale Casierului. Comenzile, istoricul și codul PIN nu intră în ea. */
export function makeCopy(cat: Catalog, why: CopyWhy): Copy {
  const menu = cat.menu.filter(m => m.active), labels = cat.labels.filter(l => l.active); const { pinHash, pinEnabled, ...look } = settings.get();
  return { v: 2, at: new Date().toISOString(), why, count: { products: menu.length, labels: labels.length, cooks: cat.stations.length }, restaurant: cat.restaurant!, stations: cat.stations, categories: cat.categories, menu, labels, stock: cat.stock.filter(s => menu.some(m => m.id === s.menu_item_id)), settings: look };
}
/** Salvează copia pe server și ultima și pe calculatorul acesta. `over` = o copie de azi, care se înlocuiește. Întoarce id-ul ei. */
export async function saveCopy(device: Device, copy: Copy, over?: string): Promise<string> {
  try { localStorage.setItem(LAST, JSON.stringify(copy)); } catch { /* stocare plină: rămâne copia de pe server */ }
  return (over && await api.replaceCopy(over, copy)) || api.addCopy(device, copy);
}
/** Ultima copie făcută pe calculatorul acesta (bună și dacă pe server nu mai e nimic). */
export function localCopy(): Copy | null { try { return asCopy(JSON.parse(localStorage.getItem(LAST) ?? 'null')); } catch { return null; } }
/** Verifică un fișier ales de pe calculator: e chiar o copie făcută de Casier? */
export function asCopy(x: any): Copy | null { return x?.v === 2 && x.restaurant?.id && [x.stations, x.categories, x.menu, x.labels, x.stock].every(Array.isArray) ? { ...x, count: { products: x.menu.length, labels: x.labels.length, cooks: x.stations.length } } : null; }
export function downloadCopy(copy: Copy) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(copy, null, 1)], { type: 'application/json' }));
  a.download = `RestoOcean-copie-${new Date(copy.at).toLocaleDateString('sv')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/** Ce contează pentru o copie nouă: tot, fără cantitățile din stoc, care scad la fiecare comandă. */
const contentOf = ({ restaurant, stations, categories, menu, labels, stock, settings }: Copy) => JSON.stringify([restaurant, stations, categories, menu.map(({ updated_at, ...m }) => m), labels, stock.map(s => [s.menu_item_id, s.tracked, s.low_threshold]), settings]);
const short = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return `${s.length}-${h}`; };
/** Copia automată: la un minut după ultima schimbare. Una pe zi, cu starea de la sfârșitul zilei; în zilele în care nu schimbi nimic nu se face. */
export function useAutoCopy(device: Device, cat: Catalog | undefined, online: boolean) {
  const [turn, setTurn] = useState(0); const latest = useRef(cat); latest.current = cat;
  const look = useSettings(); const mark = useMemo(() => (cat?.restaurant && cat.menu.some(m => m.active) ? short(contentOf(makeCopy(cat, 'auto'))) : null), [cat, look]);
  useEffect(() => {
    const read = (): { id?: string; day?: string; mark?: string } => { try { return JSON.parse(localStorage.getItem(AUTO) ?? '{}'); } catch { return {}; } };
    if (!mark || !online || read().mark === mark) return;
    const i = setTimeout(async () => {
      const day = new Date().toLocaleDateString('sv'), was = read();
      try { const id = await saveCopy(device, makeCopy(latest.current!, 'auto'), was.day === day ? was.id : undefined); localStorage.setItem(AUTO, JSON.stringify({ id, day, mark })); }
      catch { setTimeout(() => setTurn(n => n + 1), AGAIN); }
    }, QUIET);
    return () => clearTimeout(i);
  }, [mark, online, turn]); // eslint-disable-line
}

/** Același id de fiecare dată pentru același rând, când copia vine din alt restaurant (ex. Casierul conectat din nou, de la zero): o refacere întreruptă se poate relua fără dubluri. */
async function idFor(id: string, restaurant: string): Promise<string> {
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${restaurant}:${id}`)))].map(b => b.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
/**
 * Pune la loc tot ce e în copie. Întâi face o copie a stării de acum. Nu șterge nimic: ce ai adăugat după copie rămâne; dacă are codul unui produs din copie, i-l lasă aceluia.
 * Cantitățile numărate acum rămân, pentru că cele din copie sunt vechi. Dacă pică internetul la mijloc, se apasă din nou.
 */
export async function restoreCopy(copy: Copy, cat: Catalog, device: Device): Promise<CopyCount> {
  const rid = device.restaurant_id; await saveCopy(device, makeCopy(cat, 'before'));
  const ids = new Map<string, string>();
  for (const x of [...copy.stations, ...copy.categories, ...copy.menu, ...copy.labels]) ids.set(x.id, copy.restaurant.id === rid ? x.id : await idFor(x.id, rid));
  const own = <T extends { id: string }>(x: T) => ({ ...x, id: ids.get(x.id)!, restaurant_id: rid }); const link = (id: string | null) => (id && ids.get(id)) || null;
  await api.upsertMany('ro_stations', copy.stations.map(own));
  await api.upsertMany('ro_categories', copy.categories.map((c): Category => ({ id: ids.get(c.id)!, restaurant_id: rid, names: c.names, sort: c.sort })));
  const taken = (now: (MenuItem | Label)[], then: (MenuItem | Label)[]) => { const owner = new Map(then.map(x => [x.code, ids.get(x.id)!])); return now.filter(x => x.code != null && (owner.get(x.code) ?? x.id) !== x.id).map(x => x.id); };
  await api.dropCodes(taken(cat.menu, copy.menu), taken(cat.labels, copy.labels));
  await api.saveMenu(copy.menu.map(m => ({ ...own(m), category_id: link(m.category_id), station_id: link(m.station_id) })));
  await api.upsertMany('ro_extras', copy.labels.map((l): Label => ({ id: ids.get(l.id)!, restaurant_id: rid, names: l.names, code: l.code, active: true })));
  const now = new Map(cat.stock.map(s => [s.menu_item_id, s])); const updated_at = new Date().toISOString();
  const rows = copy.stock.flatMap(s => { const menu_item_id = ids.get(s.menu_item_id); return menu_item_id ? [{ menu_item_id, restaurant_id: rid, tracked: s.tracked, low_threshold: s.low_threshold, qty: s.qty, updated_at }] : []; });
  const counted = (r: Pick<StockRow, 'menu_item_id'>) => now.get(r.menu_item_id)?.tracked;
  await api.saveStock(rows.filter(r => !counted(r))); await api.saveStock(rows.filter(counted).map(({ qty, ...r }) => r));
  const { name, order_number_max, warn_minutes, late_minutes } = copy.restaurant; await api.updateRestaurant({ name, order_number_max, warn_minutes, late_minutes });
  const { pinHash, pinEnabled, lang, ...look } = copy.settings as Partial<AppSettings>; settings.set(look);
  return copy.count;
}
