import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, refused } from './supabase/api';
import { configured } from './supabase/client';
import { cache } from './cache';
import { settings } from './settings';
import type { Device } from '../domain/types';

interface Sess { loading: boolean; error: string | null; device: Device | null; reload: () => Promise<void>;
  /** Tableta e delogată: rămâne legată de restaurant, dar nu e la niciun bucătar până nu alege cineva unul */ out: boolean; setOut: (v: boolean) => void; /** Tableta intră la un bucătar pe loc, fără să aștepte serverul */ enter: (station_id: string) => void }
const Ctx = createContext<Sess>({ loading: true, error: null, device: null, reload: async () => {}, out: false, setOut: () => {}, enter: () => {} }); const OUT = 'ro-out';

/**
 * Pornire: citește rândul aparatului din ro_devices. Dacă nu are, ecranul de conectare.
 * Un aparat deja conectat pornește imediat, cu ce știa ultima dată, și merge și fără internet; legătura cu serverul se face în fundal și se reia singură.
 */
export function SessionProvider({ appVersion, children }: { appVersion: string; children: ReactNode }) {
  const [s, setS] = useState<{ loading: boolean; error: string | null; device: Device | null }>(() => { const d = cache.get<Device>('device'); return { loading: !d, error: null, device: d ?? null }; });
  const [out, setGone] = useState(() => localStorage.getItem(OUT) === '1'); const away = useRef(out);
  const setOut = (v: boolean) => { away.current = v; if (v) localStorage.setItem(OUT, '1'); else localStorage.removeItem(OUT); setGone(v); };
  const linked = useRef(false); const running = useRef<Promise<void> | null>(null);   // a răspuns serverul de la pornire încoace?
  const reload = useCallback(() => running.current ??= (async () => {
    if (!configured) { setS({ loading: false, error: 'config', device: null }); return; }
    try {
      const d = await api.myDevice(); const was = cache.get<Device>('device');
      if (was && (was.id !== d?.id || was.restaurant_id !== d.restaurant_id)) cache.clear();
      if (d) { cache.set('device', d); settings.set({ lang: d.lang }); if (!away.current) api.touchDevice(d.id, { app_version: appVersion, lang: settings.get().lang }).catch(() => {}); }
      linked.current = true; setS({ loading: false, error: null, device: d });
    } catch (e: any) { linked.current = false; const d = refused(e) ? undefined : cache.get<Device>('device'); setS({ loading: false, error: d ? null : e.message ?? String(e), device: d ?? null }); }
  })().finally(() => { running.current = null; }), [appVersion]);
  useEffect(() => {
    reload(); const again = () => { if (!linked.current) reload(); }; window.addEventListener('online', again);
    const retry = setInterval(again, 10000), beat = setInterval(() => { if (linked.current && !away.current) api.myDevice().then(x => x && api.touchDevice(x.id, {})).catch(() => {}); }, 60000);
    return () => { window.removeEventListener('online', again); clearInterval(retry); clearInterval(beat); };
  }, [reload]);
  const enter = (station_id: string) => { const device = s.device && { ...s.device, station_id }; if (device) cache.set('device', device); setS(x => ({ ...x, device })); setOut(false); reload(); };
  return <Ctx.Provider value={{ ...s, reload, out, setOut, enter }}>{children}</Ctx.Provider>;
}
export const useSession = () => useContext(Ctx);
