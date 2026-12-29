import { useSyncExternalStore } from 'react';
import type { Lang } from '../domain/types';

export interface AppSettings {
  lang: Lang; /** „Mărime text” (1 = normal). Până la 1.9.4 se numea `fontScale` și schimba doar o parte din scris; numele e nou ca o valoare veche să nu mărească deodată tot ecranul */ textScale: number; fontStyle: 'modern' | 'readable'; keepAwake: boolean;
  soundOn: boolean; volume: number; /** tableta: comanda nouă sună până când bucătarul o atinge; Casierul: „Gata de servit” sună până apeși pe anunț */ ringRepeat: boolean; /** Casierul: după câte minute se închide singură o comandă terminată; 0 = niciodată */ closeAfter: number; soundAlert: boolean; bgNotify: boolean; /** ids butoanelor din bara de jos (telefon), în ordine; null = implicit */ navBar: string[] | null; /** ids butoanelor din meniul lateral, în ordinea aleasă de utilizator; null = ordinea implicită */ navOrder: string[] | null; /** meniul lateral e strâns: doar pictogramele */ navMini: boolean; /** culoarea aplicației (#RRGGBB); null = albastrul Ocean */ accent: string | null; /** culoarea butoanelor „Gata” și „Servită”; null = la fel ca aplicația */ okColor: string | null; /** tema întunecată: fundal cu nuanța culorii (true) sau negru mat (false) */ darkTint: boolean; theme: 'light' | 'dark' | 'auto'; /** true după ce utilizatorul a ales singur tema (altfel se aplică tema implicită, negru mat) */ themeSet: boolean; haptics: boolean; guideHidden: boolean; ringtone: string; /** tableta arată sus câte porții din fiecare produs sunt de gătit, din toate comenzile */ showTotal: boolean; /** tableta: barele Android ascunse, cu ceasul în aplicație */ fullScreen: boolean; /** Casierul: culoarea aleasă pentru un bucătar (id-ul lui → locul în `COOK_COLORS`); fără ea, culoarea vine din numărul lui */ cookColors: Record<string, number>;
  pinEnabled: boolean; pinHash: string | null;
}
export const DEFAULTS: AppSettings = {
  lang: 'ro', textScale: 1, fontStyle: 'modern', keepAwake: true,
  soundOn: true, volume: 0.5, ringRepeat: true, closeAfter: 30, soundAlert: true, bgNotify: true, navBar: null, navOrder: null, navMini: false, accent: null, okColor: null, darkTint: false, theme: 'dark', themeSet: false, haptics: true, guideHidden: false, ringtone: 'bell', showTotal: true, fullScreen: true, cookColors: {}, pinEnabled: false, pinHash: null,
};
const KEY = 'restoocean-settings';
let state: AppSettings = (() => { try { const st = JSON.parse(localStorage.getItem(KEY) || '{}'); if (!st.themeSet) delete st.theme; return { ...DEFAULTS, ...st }; } catch { return { ...DEFAULTS }; } })();
const subs = new Set<() => void>();
export const settings = {
  get: () => state,
  set(patch: Partial<AppSettings>) { state = { ...state, ...patch }; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* stocare plină */ } subs.forEach(f => f()); },
  reset() { settings.set({ ...DEFAULTS, lang: state.lang, pinEnabled: state.pinEnabled, pinHash: state.pinHash }); },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
export function useSettings(): AppSettings { return useSyncExternalStore(settings.subscribe, settings.get); }

export async function hashPin(pin: string): Promise<string> {
  const b = new TextEncoder().encode('restoocean:' + pin);
  const h = await crypto.subtle.digest('SHA-256', b);
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('');
}
