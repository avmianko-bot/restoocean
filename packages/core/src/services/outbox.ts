import { useEffect, useSyncExternalStore } from 'react';
import { api, refused } from './supabase/api';
import type { SentLine } from '../domain/types';

/** O comandă (sau produse adăugate la una) scrisă fără internet: așteaptă aici și pleacă singură. */
export interface Waiting {
  key: string; number: number; items: SentLine[]; takeaway: boolean | null; at: string;
  order: string | null;   // comanda la care se adaugă, dacă era deja la bucătar
  who: string;            // la cine merge, pentru mesaj
  error?: string;         // serverul a refuzat-o: nu mai pleacă singură
  tried?: boolean;        // s-a încercat măcar o dată, deci poate a ajuns fără să știm
  undo?: boolean;         // luată înapoi după o încercare: dacă de fapt ajunsese, se anulează
}

const KEY = 'ro-outbox', PATIENCE = 4000;   // atât așteaptă ecranul răspunsul serverului înainte să spună „pleacă singură când revine internetul”
const EMPTY: Waiting[] = [];
let list: Waiting[] = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return EMPTY; } })(); let shown = list.filter(w => !w.undo);
type Heard = (w: Waiting, tooLate: boolean) => void;
const subs = new Set<() => void>(); const heard = new Set<Heard>();
const put = (next: Waiting[]) => { list = next; shown = list.filter(w => !w.undo); try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* stocare plină: rămâne în memorie */ } subs.forEach(f => f()); };
const patch = (key: string, p: Partial<Waiting>) => put(list.map(w => (w.key === key ? { ...w, ...p } : w)));
const forget = (key: string) => put(list.filter(w => w.key !== key));

const asked = new Map<string, (r: { id: string } | { error: Error }) => void>();   // cine așteaptă pe ecran răspunsul pentru comanda lui
let running: Promise<void> | null = null;
/** Trimite tot ce așteaptă, în ordinea în care s-a scris. La prima cădere a rețelei se oprește și încearcă mai târziu. */
function flush(): Promise<void> {
  return running ??= (async () => {
    for (let w = list.find(x => !x.error); w; w = list.find(x => !x.error)) {
      const { key } = w;
      try {
        if (w.undo) { const back = await api.takeBack(w.items.map(i => i.id)); forget(key); if (!back) heard.forEach(f => f(w!, true)); continue; }
        if (!w.tried) patch(key, { tried: true });
        const id = await api.sendOrder(w.number, w.items, w.takeaway, w.order); const now = list.find(x => x.key === key);
        if (now?.undo) continue;   // luată înapoi chiar când pleca: la pasul următor se anulează
        forget(key); const reply = asked.get(key); if (reply) reply({ id }); else heard.forEach(f => f(w!, false));
      } catch (e: any) {
        if (!refused(e)) return;
        const reply = asked.get(key); if (w.undo || reply) forget(key); else patch(key, { error: String(e.message) });
        reply?.({ error: e });
      }
    }
  })().finally(() => { running = null; });
}

export const outbox = {
  /** Trimite acum. Dacă serverul nu răspunde repede, comanda rămâne în așteptare și întoarce null; dacă serverul o refuză, dă eroarea lui, iar comanda nu rămâne aici. */
  async send(w: Waiting): Promise<{ id: string } | null> {
    put([...list, w]); if (!navigator.onLine) return null;
    const r = await Promise.race([
      new Promise<{ id: string } | { error: Error }>(res => { asked.set(w.key, res); }),
      flush().then(() => null), new Promise<null>(res => setTimeout(() => res(null), PATIENCE))]);
    asked.delete(w.key);
    if (r && 'error' in r) throw r.error; return r;
  },
  retry(key: string) { patch(key, { error: undefined }); flush(); },
  /** Ia înapoi o comandă care încă așteaptă. */
  drop(key: string) { const w = list.find(x => x.key === key); if (w?.tried && !w.error) { patch(key, { undo: true }); flush(); } else forget(key); },
};
/** Comenzile care încă nu au plecat, cele mai vechi primele. */
export function useOutbox(): Waiting[] { return useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => shown); }
/** Trimiterea în fundal: la pornire, când revine internetul și din 5 în 5 secunde cât mai așteaptă ceva. `onSent` anunță comenzile plecate fără ca ecranul să le mai aștepte; `tooLate` = produsele luate înapoi ajunseseră deja la bucătar. */
export function useOutboxSender(onSent: Heard) {
  useEffect(() => { heard.add(onSent); return () => { heard.delete(onSent); }; });
  useEffect(() => {
    flush(); window.addEventListener('online', flush); const i = setInterval(() => { if (list.some(w => !w.error)) flush(); }, 5000);
    return () => { window.removeEventListener('online', flush); clearInterval(i); };
  }, []);
}
