/**
 * Ce ține minte aparatul despre restaurantul lui: ultimele date, comenzile care așteaptă internetul, ultima copie. Limba, culorile și codul PIN sunt ale aparatului, nu intră aici.
 * Se scriu doar prin locul acesta: la delogare pleacă toate odată cu restaurantul, iar un răspuns întârziat nu mai are voie să scrie ceva care ar ajunge la următorul.
 */
export const CACHE = 'ro-cache-';
const NAMES = ['ro-outbox', 'ro-marks', 'ro-copy', 'ro-copy-auto', 'ro-last-number', 'ro-last-cook', 'ro-back-later'];
const mine = () => Object.keys(localStorage).filter(k => k.startsWith(CACHE) || NAMES.includes(k));
let closed = false;
export const local = {
  /** Stocare plină: nu se oprește nimic, dar după repornire nu va ști ce nu a încăput. */
  set(key: string, value: string) { if (closed) return; try { localStorage.setItem(key, value); } catch { /* stocare plină */ } },
  close(v: boolean) { closed = v; },
  all: (): Record<string, string> => Object.fromEntries(mine().map(k => [k, localStorage.getItem(k)!])),
  /** Pune datele altui restaurant în locul celor de acum. */
  replace(data: Record<string, string>) { mine().forEach(k => localStorage.removeItem(k)); for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v); },
};
