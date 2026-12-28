import type { Lang, Names } from '../domain/types';
import { suggestTranslation } from './suggest';

const ORDER: Lang[] = ['ro', 'sk', 'zh-CN'];
/** Limbile recunoscute de serviciu care sunt, pentru noi, una dintre cele trei (ceha scrisă fără semne arată ca slovaca). */
const OURS: Record<string, Lang | undefined> = { ro: 'ro', sk: 'sk', cs: 'sk', 'zh-CN': 'zh-CN', 'zh-TW': 'zh-CN', zh: 'zh-CN' };
const LAST = 'ro-written';   // limba în care a fost scris ultimul nume recunoscut sigur
interface Answer { text: string; lang: string }
const cache = new Map<string, Promise<Answer | null>>();

/** Scris tot cu majuscule: serviciul îl ia drept nume propriu și îl scrie după sunet, nu îl traduce. De aceea pleacă cu litere mici, iar traducerea vine înapoi cu majuscule. */
const shouted = (s: string) => s === s.toUpperCase() && s !== s.toLowerCase();

/**
 * Întreabă serviciul online gratuit (fără cheie, doar numele preparatului pleacă pe internet). `from: 'auto'` = recunoaște singur limba.
 * Întoarce null dacă nu merge (fără internet, serviciul e ocupat etc.). Răspunsurile se rețin în memorie.
 * Dacă vrei un serviciu cu garanție (Google Cloud Translation / DeepL), se schimbă doar această funcție.
 */
function ask(text: string, from: Lang | 'auto', to: Lang): Promise<Answer | null> {
  const caps = shouted(text), q = caps ? text.toLowerCase() : text, key = `${from}>${to}|${text}`;
  const old = cache.get(key); if (old) return old;
  const run = (async () => {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 7000);
    const get = async () => { const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(q)}`, { signal: ctl.signal }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
    try {
      const j = await get().catch(async e => { if (ctl.signal.aborted) throw e; await new Promise(ok => setTimeout(ok, 700)); return get(); });   // ocupat o clipă: încă o încercare
      let out = Array.isArray(j?.[0]) ? (j[0] as unknown[]).map(p => (Array.isArray(p) && typeof p[0] === 'string' ? p[0] : '')).join('').trim() : '';
      if (!out) return null;
      if (to !== 'zh-CN') { if (caps) out = out.toUpperCase(); else if (/^\p{Lu}/u.test(q) && /^\p{Ll}/u.test(out)) out = out[0].toUpperCase() + out.slice(1); }   // scris ca originalul
      return { text: out, lang: typeof j[2] === 'string' ? j[2] : '' };
    } catch { return null; } finally { clearTimeout(timer); }
  })();
  cache.set(key, run); run.then(r => { if (!r) cache.delete(key); });
  return run;
}

/**
 * Limba în care e scris de fapt un nume, oricare ar fi limba aplicației: „HOVADZE POLIEVKA”, scris cu programul în română, e slovacă. null = nu se poate afla (fără internet).
 * Numele scurte, fără semne, îi par uneori serviciului dintr-o limbă străină („PRAZENA RYZA” = bulgară). Atunci le încearcă pe ale noastre și o păstrează pe cea din care iese
 * o traducere adevărată, nu numele scris în chineză după sunet (acela are „·” între cuvinte).
 */
export async function writtenIn(text: string, ui: Lang): Promise<Lang | null> {
  const a = await ask(text, 'auto', 'zh-CN'); if (!a) return null;
  const sure = OURS[a.lang]; if (sure) { if (sure !== 'zh-CN') try { localStorage.setItem(LAST, sure); } catch { /* stocare plină */ } return sure; }
  const last = localStorage.getItem(LAST) as Lang | null;
  const tries = [...new Set([last, ui, ...ORDER])].filter((l): l is Lang => !!l && l !== 'zh-CN');
  for (const l of tries) { const r = await ask(text, l, 'zh-CN'); if (r && !r.text.includes('·')) return l; }
  return tries[0];
}

/** Limba din care se traduce: cea preferată dacă are text, altfel prima completată (ro, sk, zh-CN). */
export function sourceLang(names: Partial<Names>, prefer: Lang, not?: Lang): Lang | null {
  return ([prefer, ...ORDER] as Lang[]).find(l => l !== not && !!names[l]?.trim()) ?? null;
}

/** O singură limbă, din textul scris în caseta `from`: întâi online; dacă nu merge, dicționarul local de cuvinte (doar din română). Un text scris deja în limba cerută rămâne cum e. */
export async function translateOne(text: string, from: Lang, to: Lang): Promise<{ text: string; via: 'online' | 'dict' } | null> {
  const q = text.trim(); if (!q || from === to) return { text: q, via: 'online' };
  const real = await writtenIn(q, from);
  if (real === to) return { text: q, via: 'online' };
  const r = real && await ask(q, real, to); if (r) return { text: r.text, via: 'online' };
  const d = from === 'ro' && to !== 'ro' ? suggestTranslation(q, to) : null; if (d) return { text: d, via: 'dict' };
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
