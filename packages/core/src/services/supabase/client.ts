import { createClient, isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';
import { Preferences } from '@capacitor/preferences';
import { heard } from '../clock';

const url = (import.meta as any).env?.VITE_SUPABASE_URL as string | undefined;
const key = (import.meta as any).env?.VITE_SUPABASE_KEY as string | undefined;
export const configured = !!(url && key);

export const AUTH_KEY = 'restoocean-auth'; let closed = false;
/** Stocare sesiune: Capacitor Preferences (Android) sau localStorage (PC). */
const storage = {
  getItem: async (k: string) => (await Preferences.get({ key: k })).value,
  setItem: async (k: string, v: string) => { if (!closed) await Preferences.set({ key: k, value: v }); },
  removeItem: async (k: string) => { if (!closed) await Preferences.remove({ key: k }); },
};

export const supabase: SupabaseClient = createClient(url ?? 'http://localhost', key ?? 'missing', {
  auth: { persistSession: true, autoRefreshToken: true, storage, storageKey: AUTH_KEY },
  realtime: { params: { eventsPerSecond: 20 } },
  global: { fetch: (url, init) => fetch(url, init).then(heard) },
});

/** Identitatea aparatului (auth.uid), aceeași între porniri; null = nu are încă. */
export async function currentUser(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error && isAuthRetryableFetchError(error)) throw error;   // fără internet sesiunea nu se poate reînnoi, dar există: una nouă ar deconecta aparatul de la restaurant
  return data.session?.user.id ?? null;
}
/** Sign-in anonim, abia când aparatul se leagă de un restaurant. */
export async function ensureSession(): Promise<string> {
  const id = await currentUser(); if (id) return id;
  const r = await supabase.auth.signInAnonymously();
  if (r.error || !r.data.user) throw new Error(r.error?.message ?? 'sign-in failed');
  return r.data.user.id;
}
export async function signOutAll() { await supabase.auth.signOut(); }
/** Înainte ca aparatul să treacă la alt restaurant: întoarce sesiunea de acum, așa cum e salvată, și nu mai lasă nimic să o schimbe. O reînnoire deja începută se termină întâi (fără internet nu o așteaptă). */
export async function closeSession(): Promise<string | null> {
  await supabase.auth.stopAutoRefresh(); await Promise.race([supabase.auth.getSession().catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
  closed = true; return storage.getItem(AUTH_KEY);
}
export function openSession() { closed = false; supabase.auth.startAutoRefresh(); }
