/** Ultimele date primite de la server, ca aplicația să pornească imediat și să meargă și fără internet. Se golesc când aparatul trece la alt restaurant. */
const PRE = 'ro-cache-';
export const cache = {
  get<T>(key: string): T | undefined { try { return JSON.parse(localStorage.getItem(PRE + key) ?? 'null') ?? undefined; } catch { return undefined; } },
  set(key: string, value: unknown) { try { localStorage.setItem(PRE + key, JSON.stringify(value)); } catch { /* stocare plină: pornirea fără internet nu va avea datele astea */ } },
  clear() { for (const k of Object.keys(localStorage)) if (k.startsWith(PRE)) localStorage.removeItem(k); },
};
