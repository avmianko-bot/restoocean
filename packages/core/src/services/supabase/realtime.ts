import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from './client';
import { onLocalChange } from './changes';
import { cache } from '../cache';

export type Conn = 'online' | 'offline' | 'connecting';

/**
 * Încarcă datele și le reîncarcă la orice modificare Realtime pe tabelele date.
 * Reconectare automată: la CHANNEL_ERROR/CLOSED/TIMED_OUT se reabonează cu backoff; după reconectare se face refetch complet.
 * Cu `keep`, ultimele date rămân pe aparat sub numele acesta: la pornire se văd imediat, chiar și fără internet.
 */
export function useLive<T>(tables: string[], load: () => Promise<T>, deps: unknown[] = [], keep?: string) {
  const [data, setData] = useState<T | undefined>(() => (keep ? cache.get<T>(keep) : undefined));
  const [loading, setLoading] = useState(data === undefined);
  const [error, setError] = useState<string | null>(null);
  const [conn, setConn] = useState<Conn>('connecting');
  const loadRef = useRef(load); loadRef.current = load; const asked = useRef(0), shown = useRef(0);

  const refetch = useCallback(async () => {
    const n = ++asked.current;   // pe internet lent răspunsurile pot veni în altă ordine: unul mai vechi nu îl acoperă pe cel nou
    try { const d = await loadRef.current(); if (n > shown.current) { shown.current = n; setData(d); if (keep) cache.set(keep, d); } setError(null); } catch (e: any) { setError(e.message ?? String(e)); } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let stopped = false; let ch: ReturnType<typeof supabase.channel> | null = null; let retry = 0; let timer: any; let debounce: any;
    const schedule = () => { clearTimeout(debounce); debounce = setTimeout(refetch, 120); };
    const connect = () => {
      if (stopped) return;
      clearTimeout(timer);
      setConn('connecting');
      const mine = supabase.channel(`live-${tables.join('-')}-${Math.random().toString(36).slice(2, 7)}`); ch = mine;
      for (const t of tables) mine.on('postgres_changes', { event: '*', schema: 'public', table: t }, schedule);
      mine.subscribe(status => {
        // Semnal de la un canal deja închis (removeChannel declanșează „CLOSED” imediat, fără rețea): îl ignorăm, altfel apelul se repetă la nesfârșit.
        if (stopped || ch !== mine) return;
        if (status === 'SUBSCRIBED') { setConn('online'); retry = 0; refetch(); }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setConn('offline'); ch = null; supabase.removeChannel(mine);
          clearTimeout(timer); timer = setTimeout(connect, Math.min(15000, 1000 * 2 ** retry++));
        }
      });
    };
    refetch(); connect();
    const onOnline = () => { refetch(); if (!ch) connect(); };
    window.addEventListener('online', onOnline);
    const offLocal = onLocalChange(table => { if (tables.includes(table)) schedule(); });   // scriere făcută chiar de această aplicație (și pentru tabelele fără Realtime)
    return () => { stopped = true; clearTimeout(timer); clearTimeout(debounce); offLocal(); window.removeEventListener('online', onOnline); if (ch) supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tables.join(','), ...deps]);

  return { data, loading, error, conn, refetch };
}
