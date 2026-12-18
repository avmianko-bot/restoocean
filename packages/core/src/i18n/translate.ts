import { namesComplete } from '../domain/rules';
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

/** Completează limbile lipsă (și pe cele din `overwrite`) pornind de la limba sursă. */
export async function fillNames(names: Partial<Names>, prefer: Lang, overwrite: Lang[] = []): Promise<{ names: Partial<Names>; failed: Lang[] }> {
  const src = sourceLang(names, prefer); const out: Partial<Names> = { ...names }; const failed: Lang[] = [];
  if (!src) return { names: out, failed: ORDER.filter(l => !out[l]?.trim()) };
  const targets = ORDER.filter(l => l !== src && (!names[l]?.trim() || overwrite.includes(l)));
  await Promise.all(targets.map(async l => { const r = await translateText(names[src]!, src, l); if (r) out[l] = r; else failed.push(l); }));
  return { names: out, failed };
}

/** Numele complete în toate cele 3 limbi (traduse automat unde lipsesc) sau null dacă nu s-a putut. */
export async function completeNames(names: Partial<Names>, prefer: Lang): Promise<Names | null> {
  if (namesComplete(names)) return names as Names;
  const r = await fillNames(names, prefer);
  return namesComplete(r.names) ? (r.names as Names) : null;
}
