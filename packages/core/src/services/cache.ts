import { CACHE, local } from './local';

/** Ultimele date primite de la server, ca aplicația să pornească imediat și să meargă și fără internet. Se golesc când aparatul trece la alt restaurant. */
export const cache = {
  get<T>(key: string): T | undefined { try { return JSON.parse(localStorage.getItem(CACHE + key) ?? 'null') ?? undefined; } catch { return undefined; } },
  set(key: string, value: unknown) { local.set(CACHE + key, JSON.stringify(value)); },
  clear() { for (const k of Object.keys(localStorage)) if (k.startsWith(CACHE)) localStorage.removeItem(k); },
};
