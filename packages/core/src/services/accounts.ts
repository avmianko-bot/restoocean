import { Preferences } from '@capacitor/preferences';
import { AUTH_KEY, closeSession, openSession } from './supabase/client';
import { cache } from './cache';
import { local } from './local';
import type { Device, Restaurant } from '../domain/types';

/** Un restaurant din care Casierul s-a delogat pe calculatorul acesta: legătura lui cu serverul și ce era salvat aici pentru el. Fără nume de utilizator și parole, legătura asta e singura cheie, deci nu se aruncă la delogare. */
export interface Account { id: string; restaurant_id: string; name: string; at: number; session: string; data: Record<string, string> }
const KEY = 'ro-conturi';
const read = async (): Promise<Account[]> => { try { return JSON.parse((await Preferences.get({ key: KEY })).value ?? '[]'); } catch { return []; } };
const write = (list: Account[]) => Preferences.set({ key: KEY, value: JSON.stringify(list) });

export const accounts = {
  /** Restaurantele în care se poate intra de aici dintr-o apăsare, ultimul folosit primul. */
  list: read,
  /** Delogarea Casierului. Merge și fără internet; comenzile care încă nu au plecat așteaptă împreună cu restaurantul lor. Lista se scrie prima: dacă se oprește calculatorul la mijloc, nu se pierde nimic. */
  async leave(device: Device): Promise<void> {
    const session = await closeSession(); local.close(true);
    try {
      const { id, restaurant_id } = device, name = cache.get<{ restaurant: Restaurant | null }>('catalog')?.restaurant?.name ?? '';
      if (session) await write([{ id, restaurant_id, name, at: Date.now(), session, data: local.all() }, ...(await read()).filter(a => a.restaurant_id !== restaurant_id)]);
    } catch (e) { local.close(false); openSession(); throw e; }
    await Preferences.remove({ key: AUTH_KEY }); local.replace({}); location.reload();   // totul pornește curat, ca la prima deschidere
  },
  /** Intră într-un restaurant din listă, cu tot ce era al lui. */
  async enter(a: Account): Promise<void> {
    await closeSession(); local.close(true);
    try { local.replace(a.data); await Preferences.set({ key: AUTH_KEY, value: a.session }); } catch (e) { local.close(false); openSession(); throw e; }
    await write((await read()).filter(x => x.id !== a.id)); location.reload();
  },
  async forget(id: string): Promise<Account[]> { const list = (await read()).filter(x => x.id !== id); await write(list); return list; },
};
