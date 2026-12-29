import { useEffect, useRef, useState, useCallback } from 'react';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { supabase } from './client';
import { onLocalChange } from './changes';
import { cache } from '../cache';

export type Conn = 'online' | 'offline' | 'connecting';
export type Change = RealtimePostgresChangesPayload<Record<string, unknown>>;
/** Tabele care nu sunt în publicația bazei de date. Dacă i se cere și una singură din ele, serverul primește canalul, dar nu mai anunță nimic pe el, nici pentru celelalte tabele. */
const UNPUBLISHED = ['ro_categories'];

/**
 * Încarcă datele și le reîncarcă la orice modificare Realtime pe tabelele date.
 * Reconectare automată: la CHANNEL_ERROR/CLOSED/TIMED_OUT se reabonează cu backoff; după reconectare se face refetch complet.
 * Cu `keep`, ultimele date rămân pe aparat sub numele acesta: la pornire se văd imediat, chiar și fără internet.
 * Cu `every`, datele se verifică și singure, la atâtea milisecunde: dacă o veste se pierde pe drum, ecranul tot ajunge la zi.
 * Cu `patch`, o schimbare care aduce tot ce trebuie intră direct în date, fără să se ceară iar de la server (null = trebuie reîncărcat).
 */
export function useLive<T>(tables: string[], load: () => Promise<T>, deps: unknown[] = [], { keep, every, patch }: { keep?: string; every?: number; patch?: (data: T, change: Change) => T | null } = {}) {
  const [data, setData] = useState<T | undefined>(() => (keep ? cache.get<T>(keep) : undefined));
  const [loading, setLoading] = useState(data === undefined);
  const [error, setError] = useState<string | null>(null);
  const [conn, setConn] = useState<Conn>('connecting');
  const loadRef = useRef(load); loadRef.current = load; const asked = useRef(0), shown = useRef(0), last = useRef(data);

  const show = (d: T) => { last.current = d; setData(d); if (keep) cache.set(keep, d); };
  /** `quiet`: verificarea făcută singură. Nu redesenează nimic dacă datele sunt aceleași și nu se plânge dacă nu merge internetul. */
  const read = useCallback(async (quiet: boolean) => {
    const n = ++asked.current;   // pe internet lent răspunsurile pot veni în altă ordine: unul mai vechi nu îl acoperă pe cel nou
    try { const d = await loadRef.current(); if (n > shown.current) { shown.current = n; if (!quiet || JSON.stringify(d) !== JSON.stringify(last.current)) show(d); } setError(null); } catch (e: any) { if (!quiet) setError(e.message ?? String(e)); } finally { setLoading(false); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const refetch = useCallback(() => read(false), [read]);

  useEffect(() => {
    let stopped = false; let ch: ReturnType<typeof supabase.channel> | null = null; let retry = 0, turn = 0; let timer: any; let debounce: any;
    const schedule = () => { clearTimeout(debounce); debounce = setTimeout(refetch, 120); };
    const change = (c: Change) => { const d = last.current && patch?.(last.current, c); if (d) show(d); else schedule(); };
    const connect = async () => {
      const mineTurn = ++turn; clearTimeout(timer); setConn('connecting'); const old = () => stopped || mineTurn !== turn;
      const later = () => { setConn('offline'); clearTimeout(timer); timer = setTimeout(connect, Math.min(15000, 1000 * 2 ** retry++)); };
      // Canalul intră cu cheia aparatului. La pornire ea se citește din memorie abia după o clipă, iar un canal deschis mai repede e primit ca al unui străin: pare conectat, dar serverul nu îi trimite nimic.
      const key = (await supabase.auth.getSession().catch(() => null))?.data.session?.access_token; if (old()) return;
      if (!key) return later();
      await supabase.realtime.setAuth(key); if (old()) return;
      const mine = supabase.channel(`live-${tables.join('-')}-${Math.random().toString(36).slice(2, 7)}`); ch = mine;
      for (const t of tables) if (!UNPUBLISHED.includes(t)) mine.on('postgres_changes', { event: '*', schema: 'public', table: t }, change);
      // Serverul primește canalul pe loc, dar îl leagă de baza de date abia după 1-3 secunde și anunță aici: ce s-a schimbat între timp se citește atunci.
      mine.on('system', {}, m => { if (m.extension !== 'postgres_changes' || ch !== mine) return; if (m.status === 'ok') refetch(); else console.error('realtime', m.message); });
      mine.subscribe(status => {
        // Semnal de la un canal deja închis (removeChannel declanșează „CLOSED” imediat, fără rețea): îl ignorăm, altfel apelul se repetă la nesfârșit.
        if (stopped || ch !== mine) return;
        if (status === 'SUBSCRIBED') { setConn('online'); retry = 0; refetch(); }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') { ch = null; supabase.removeChannel(mine); later(); }
      });
    };
    refetch(); connect();
    const onOnline = () => { refetch(); if (!ch) connect(); }, onShow = () => { if (!document.hidden) read(true); };
    window.addEventListener('online', onOnline); document.addEventListener('visibilitychange', onShow); const check = every && setInterval(() => read(true), every);
    const offLocal = onLocalChange(table => { if (tables.includes(table)) schedule(); });   // scriere făcută chiar de această aplicație (și pentru tabelele fără Realtime)
    return () => { stopped = true; clearTimeout(timer); clearTimeout(debounce); clearInterval(check); offLocal(); window.removeEventListener('online', onOnline); document.removeEventListener('visibilitychange', onShow); if (ch) supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tables.join(','), ...deps]);

  return { data, loading, error, conn, refetch };
}
