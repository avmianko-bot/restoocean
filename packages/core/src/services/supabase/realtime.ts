import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from './client';

export type Conn = 'online' | 'offline' | 'connecting';

/**
 * Încarcă datele și le reîncarcă la orice modificare Realtime pe tabelele date.
 * Reconectare automată: la CHANNEL_ERROR/CLOSED/TIMED_OUT se reabonează cu backoff; după reconectare se face refetch complet.
 */
export function useLive<T>(tables: string[], load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [conn, setConn] = useState<Conn>('connecting');
  const loadRef = useRef(load); loadRef.current = load;

  const refetch = useCallback(async () => {
    try { setData(await loadRef.current()); setError(null); } catch (e: any) { setError(e.message ?? String(e)); } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let stopped = false; let ch: ReturnType<typeof supabase.channel> | null = null; let retry = 0; let timer: any; let debounce: any;
    const schedule = () => { clearTimeout(debounce); debounce = setTimeout(refetch, 120); };
    const connect = () => {
      if (stopped) return;
      setConn('connecting');
      ch = supabase.channel(`live-${tables.join('-')}-${Math.random().toString(36).slice(2, 7)}`);
      for (const t of tables) ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, schedule);
      ch.subscribe(status => {
        if (stopped) return;
        if (status === 'SUBSCRIBED') { setConn('online'); retry = 0; refetch(); }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setConn('offline'); if (ch) supabase.removeChannel(ch); ch = null;
          clearTimeout(timer); timer = setTimeout(connect, Math.min(15000, 1000 * 2 ** retry++));
        }
      });
    };
    refetch(); connect();
    const onOnline = () => { refetch(); if (!ch) connect(); };
    window.addEventListener('online', onOnline);
    return () => { stopped = true; clearTimeout(timer); clearTimeout(debounce); window.removeEventListener('online', onOnline); if (ch) supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tables.join(','), ...deps]);

  return { data, loading, error, conn, refetch };
}
