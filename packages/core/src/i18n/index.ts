import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';
import type { Lang } from '../domain/types';
import { DICT } from './dict';
export { DICT };

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let s = DICT[lang]?.[key] ?? DICT.ro[key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.replace(`{${k}}`, String(vars[k]));
  return s;
}
type TFn = (key: string, vars?: Record<string, string | number>) => string;
const Ctx = createContext<{ lang: Lang; t: TFn }>({ lang: 'ro', t: (k) => k });
export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo(() => ({ lang, t: ((k, v) => translate(lang, k, v)) as TFn }), [lang]);
  return createElement(Ctx.Provider, { value }, children);
}
export const useI18n = () => useContext(Ctx);
export function fontFamilyFor(lang: Lang): string {
  return lang === 'zh-CN' ? '"Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif' : 'Inter,system-ui,"Segoe UI",Roboto,sans-serif';
}
