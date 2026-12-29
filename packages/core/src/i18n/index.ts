import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';
import type { Lang } from '../domain/types';
import { DICT } from './dict';
export { DICT };

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let s = DICT[lang]?.[key] ?? DICT.ro[key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.replace(`{${k}}`, String(vars[k]));
  return s;
}
/** „1 porție”, „9 porții”, „21 de porții”: forma potrivită pentru număr. În dicționar formele stau una după alta, despărțite prin „|”: una singură, câteva, multe. */
export function counted(lang: Lang, key: string, n: number): string {
  const f = translate(lang, key).split('|'); const kind = new Intl.PluralRules(lang).select(n);
  return (kind === 'one' ? f[0] : kind === 'few' ? f[1] ?? f[0] : f[2] ?? f[1] ?? f[0]).replace('{n}', String(n));
}
type TFn = (key: string, vars?: Record<string, string | number>) => string;
const Ctx = createContext<{ lang: Lang; t: TFn; /** un număr cu cuvântul lui, vezi `counted` */ n: (key: string, n: number) => string }>({ lang: 'ro', t: k => k, n: k => k });
export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo(() => ({ lang, t: ((k, v) => translate(lang, k, v)) as TFn, n: (k: string, x: number) => counted(lang, k, x) }), [lang]);
  return createElement(Ctx.Provider, { value }, children);
}
export const useI18n = () => useContext(Ctx);
/** Scrisul aplicației; `narrow` = varianta și mai îngustă, pentru numele produselor. Chineza nu e în fontul aplicației, așa că folosește literele tabletei sau ale calculatorului. */
export function fontFamilyFor(lang: Lang, narrow = false): string {
  return `${narrow ? '"Sofia Sans Condensed",' : ''}"Sofia Sans Semi Condensed",${lang === 'zh-CN' ? '"Noto Sans SC","PingFang SC","Microsoft YaHei",' : ''}system-ui,"Segoe UI",Roboto,sans-serif`;
}
