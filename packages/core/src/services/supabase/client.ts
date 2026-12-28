import { createClient, isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';
import { Preferences } from '@capacitor/preferences';

const url = (import.meta as any).env?.VITE_SUPABASE_URL as string | undefined;
const key = (import.meta as any).env?.VITE_SUPABASE_KEY as string | undefined;
export const configured = !!(url && key);

/** Stocare sesiune: Capacitor Preferences (Android) sau localStorage (PC). */
const storage = {
  getItem: async (k: string) => (await Preferences.get({ key: k })).value,
  setItem: async (k: string, v: string) => { await Preferences.set({ key: k, value: v }); },
  removeItem: async (k: string) => { await Preferences.remove({ key: k }); },
};

export const supabase: SupabaseClient = createClient(url ?? 'http://localhost', key ?? 'missing', {
  auth: { persistSession: true, autoRefreshToken: true, storage, storageKey: 'restoocean-auth' },
  realtime: { params: { eventsPerSecond: 20 } },
});

/** Sign-in anonim: tableta păstrează aceeași identitate (auth.uid) între porniri. */
export async function ensureSession(): Promise<string> {
  const { data, error } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  if (error && isAuthRetryableFetchError(error)) throw error;   // fără internet sesiunea nu se poate reînnoi, dar există: una nouă ar deconecta aparatul de la restaurant
  const r = await supabase.auth.signInAnonymously();
  if (r.error || !r.data.user) throw new Error(r.error?.message ?? 'sign-in failed');
  return r.data.user.id;
}
export async function signOutAll() { await supabase.auth.signOut(); }
