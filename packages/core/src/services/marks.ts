import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { api, refused } from './supabase/api';
import type { OrderItem } from '../domain/types';

/** „Gata” (sau înapoi în lucru) apăsat pe tabletă: se vede imediat, iar dacă nu merge internetul așteaptă aici și ajunge la Casier când revine. */
type Marks = Record<string, boolean>;   // produsul din comandă → gata sau nu
const KEY = 'ro-marks'; let marks: Marks = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })(); const sentOk = new Set<string>();
const subs = new Set<() => void>(); const put = (m: Marks) => { marks = m; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* stocare plină: rămâne în memorie */ } subs.forEach(f => f()); };
const drop = (ids: string[]) => { ids.forEach(id => sentOk.delete(id)); put(Object.fromEntries(Object.entries(marks).filter(([id]) => !ids.includes(id)))); };
/** Trimite ce s-a apăsat și încă nu a ajuns. */
async function flush() {
  for (const done of [true, false]) {
    const ids = Object.keys(marks).filter(id => marks[id] === done && !sentOk.has(id)); if (!ids.length) continue;
    try { await api.setItemsDone(ids, done); ids.filter(id => marks[id] === done).forEach(id => sentOk.add(id)); } catch (e) { if (!refused(e)) return; drop(ids); throw e; }
  }
}
/** Pune „Gata” pe produsele date. Dă eroare doar dacă serverul refuză; fără internet se reia singur. */
export async function markDone(ids: string[], done: boolean) { ids.forEach(id => sentOk.delete(id)); put({ ...marks, ...Object.fromEntries(ids.map(id => [id, done])) }); await flush(); }
/** Produsele cu ce s-a apăsat deja aici. Semnul se șterge când și serverul spune la fel. */
export function useMarked(items: OrderItem[] | undefined): OrderItem[] | undefined {
  const m = useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => marks);
  useEffect(() => { if (!items) return; const agreed = Object.keys(marks).filter(id => { const i = items.find(x => x.id === id); return sentOk.has(id) && (!i || (i.status === 'done') === marks[id]); }); if (agreed.length) drop(agreed); }, [items, m]);
  useEffect(() => { const again = () => { if (Object.keys(marks).some(id => !sentOk.has(id))) flush().catch(() => {}); }; again(); window.addEventListener('online', again); const i = setInterval(again, 5000); return () => { window.removeEventListener('online', again); clearInterval(i); }; }, []);
  return useMemo(() => (!items || !Object.keys(m).length ? items : items.map(i => (i.id in m && (i.status === 'done') !== m[i.id] ? { ...i, status: m[i.id] ? 'done' : 'pending', done_at: m[i.id] ? new Date().toISOString() : null } : i))), [items, m]);
}
