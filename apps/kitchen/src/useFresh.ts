import { useCallback, useEffect, useRef, useState } from 'react';
import { notifyOrder, sound, stationQueue, useI18n, useSettings, type OrdersData } from '@ro/core';

/** Comenzile neatinse încă: `new` = bucătarul nu a văzut-o deloc, `added` = a primit un produs după ce o văzuse. */
export type Fresh = ReadonlyMap<string, 'new' | 'added'>;
const EVERY = 6000;   // din câte în câte milisecunde sună o comandă neatinsă
/**
 * Comenzile noi (sau cu un produs adăugat) pe care bucătarul nu le-a atins încă. Sună când sosesc și, cât sunt pe ecran neatinse, din 6 în 6 secunde,
 * de pe orice ecran al aplicației; cu ecranul stins sună notificarea. O comandă care nu încape pe ecran sună o singură dată: nu are cum să fie atinsă.
 */
export function useFresh(data: OrdersData | undefined, stationId: string, max: number) {
  const { t } = useI18n(); const st = useSettings(); const [fresh, setFresh] = useState<Fresh>(new Map());
  const known = useRef<Set<string> | null>(null); const once = useRef(new Set<string>());
  const ring = (ids: string[], again = false) => {
    if (document.visibilityState === 'visible') return sound.newOrder();
    if (st.soundOn || !again) for (const id of ids) { const n = data?.orders.find(o => o.id === id)?.number; notifyOrder(t('notif.new'), n ? `#${n}` : '', n && 900 + n); }
  };
  useEffect(() => {
    if (!data) return;
    const mine = data.items.filter(i => i.station_id === stationId); const was = known.current; known.current = new Set(mine.map(i => i.id)); if (!was) return;   // ce era deja la pornire nu sună
    const waiting = mine.filter(i => i.status === 'pending'); const came = [...new Set(waiting.filter(i => !was.has(i.id)).map(i => i.order_id))];
    const shown = new Set(stationQueue(data.orders, data.items, stationId, max).visible.map(v => v.order.id)); came.forEach(id => (shown.has(id) ? once.current.delete(id) : once.current.add(id)));
    const kind = (id: string) => (mine.some(i => i.order_id === id && was.has(i.id)) ? 'added' : 'new');
    setFresh(f => { const next: Fresh = new Map([...came.map(id => [id, kind(id)] as const), ...f].filter(([id]) => waiting.some(i => i.order_id === id))); return next.size === f.size && [...next.keys()].every(id => f.has(id)) ? f : next; });
    if (came.length) ring(came);
  }, [data]); // eslint-disable-line
  const loud = st.ringRepeat ? [...fresh.keys()].filter(id => !once.current.has(id)).join() : '';
  useEffect(() => { if (!loud) return; const i = setInterval(() => ring(loud.split(','), true), EVERY); return () => clearInterval(i); }, [loud]); // eslint-disable-line
  const touch = useCallback((id: string) => setFresh(f => { if (!f.has(id)) return f; const n = new Map(f); n.delete(id); return n; }), []);
  return { fresh, touch };
}
