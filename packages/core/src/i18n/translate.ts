import type { Lang, Names } from '../domain/types';
import { suggestTranslation } from './suggest';

const ORDER: Lang[] = ['ro', 'sk', 'zh-CN'];
const cache = new Map<string, string>();

/**
 * Traducere automată prin serviciul online gratuit (fără cheie, doar numele preparatului pleacă pe internet).
 * Întoarce null dacă nu merge (fără internet, serviciul e ocupat etc.). Rezultatele se rețin în memorie.
 * Dacă vrei un serviciu cu garanție (Google Cloud Translation / DeepL), se schimbă doar această funcție.
 */
export async function translateText(text: string, from: Lang, to: Lang): Promise<string | null> {
  const q = text.trim(); if (!q) return '';
  if (from === to) return q;
  const key = `${from}>${to}|${q}`; const hit = cache.get(key); if (hit) return hit;
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(q)}`, { signal: ctl.signal });
    if (!r.ok) return null;
    const j = await r.json();
    let out = Array.isArray(j?.[0]) ? (j[0] as unknown[]).map(p => (Array.isArray(p) && typeof p[0] === 'string' ? p[0] : '')).join('').trim() : '';
    if (!out) return null;
    // aceeași majusculă la început ca în original (doar pentru alfabet latin)
    if (to !== 'zh-CN' && from !== 'zh-CN' && /^\p{Lu}/u.test(q) && /^\p{Ll}/u.test(out)) out = out[0].toUpperCase() + out.slice(1);
    cache.set(key, out); return out;
  } catch { return null; } finally { clearTimeout(timer); }
}

/** Limba din care se traduce: cea preferată dacă are text, altfel prima completată (ro, sk, zh-CN). */
export function sourceLang(names: Partial<Names>, prefer: Lang, not?: Lang): Lang | null {
  return ([prefer, ...ORDER] as Lang[]).find(l => l !== not && !!names[l]?.trim()) ?? null;
}

/** O singură limbă: întâi online; dacă nu merge, dicționarul local de cuvinte (doar din română). */
export async function translateOne(text: string, from: Lang, to: Lang): Promise<{ text: string; via: 'online' | 'dict' } | null> {
  const online = await translateText(text, from, to); if (online) return { text: online, via: 'online' };
  if (from === 'ro' && to !== 'ro') { const d = suggestTranslation(text, to); if (d && d !== text) return { text: d, via: 'dict' }; }
  return null;
}

/**
 * Numele în toate cele 3 limbi: ce lipsește (și limbile din `again`, când s-a schimbat numele) se traduce automat.
 * Dacă traducerea nu merge, produsul se poate salva oricum: limba rămâne cum era sau primește textul original, iar `failed` spune care.
 */
export async function completeNames(names: Partial<Names>, prefer: Lang, again: Lang[] = []): Promise<{ names: Names; failed: Lang[] }> {
  const src = sourceLang(names, prefer); const text = src ? names[src]!.trim() : ''; const failed: Lang[] = [];
  const out: Names = { ro: names.ro?.trim() ?? '', sk: names.sk?.trim() ?? '', 'zh-CN': names['zh-CN']?.trim() ?? '' };
  if (src) await Promise.all(ORDER.filter(l => l !== src && (!out[l] || again.includes(l))).map(async l => {
    const r = await translateOne(text, src, l); if (r) out[l] = r.text; else { failed.push(l); out[l] ||= text; }
  }));
  return { names: out, failed };
}

/** Numele schimbate la ceva ce există deja (`was`): dacă e altul în limba ta, limbile pe care nu le-ai atins se traduc din nou, ca bucătarul să nu rămână cu numele vechi. */
export function updateNames(names: Partial<Names>, prefer: Lang, was: Names) {
  const renamed = names[prefer]?.trim() !== was[prefer]?.trim();
  return completeNames(names, prefer, renamed ? ORDER.filter(l => l !== prefer && names[l] === was[l]) : []);
}
