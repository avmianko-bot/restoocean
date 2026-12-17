import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './supabase/api';
import { configured, ensureSession } from './supabase/client';
import { settings } from './settings';
import type { Device } from '../domain/types';

interface Sess { loading: boolean; error: string | null; device: Device | null; reload: () => Promise<void>; }
const Ctx = createContext<Sess>({ loading: true, error: null, device: null, reload: async () => {} });

/** Pornire: sign-in anonim → citește ro_devices. Dacă nu există rând, ecranul de împerechere. */
export function SessionProvider({ appVersion, children }: { appVersion: string; children: ReactNode }) {
  const [s, setS] = useState<{ loading: boolean; error: string | null; device: Device | null }>({ loading: true, error: null, device: null });
  const reload = useCallback(async () => {
    if (!configured) { setS({ loading: false, error: 'config', device: null }); return; }
    try {
      await ensureSession();
      const d = await api.myDevice();
      if (d) { settings.set({ lang: d.lang }); api.touchDevice(d.id, { app_version: appVersion, lang: settings.get().lang }).catch(() => {}); }
      setS({ loading: false, error: null, device: d });
    } catch (e: any) { setS({ loading: false, error: e.message ?? String(e), device: null }); }
  }, [appVersion]);
  useEffect(() => { reload(); const i = setInterval(() => { const d = api.myDevice(); d.then(x => x && api.touchDevice(x.id, {})).catch(() => {}); }, 60000); return () => clearInterval(i); }, [reload]);
  return <Ctx.Provider value={{ ...s, reload }}>{children}</Ctx.Provider>;
}
export const useSession = () => useContext(Ctx);
