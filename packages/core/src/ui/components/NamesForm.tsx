import { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Icon } from './Icon';
import { useToast } from './ui';
import { LANGS, LANG_FLAGS, type Lang, type Names } from '../../domain/types';
import { sourceLang, translateOne } from '../../i18n/translate';
import { useI18n } from '../../i18n';

const ALL: Lang[] = ['ro', 'sk', 'zh-CN'];

/**
 * Nume în ro / sk / zh-CN. Scrii numele în limba ta (prima casetă); când pleci din casetă, celelalte limbi
 * se completează automat prin traducere (apare marcajul „auto”). Poți corecta oricând; ✨ retraduce o singură limbă.
 * La salvare, limbile rămase goale se traduc tot automat (vezi `completeNames`).
 */
export function NamesForm({ value, onChange, compact = false, autoFocus, onEnter }: { value: Partial<Names>; onChange: (n: Partial<Names>) => void; /** doar limba ta; celelalte (traduse automat) se deschid la cerere */ compact?: boolean; autoFocus?: boolean; /** Enter într-o casetă (ex. salvează) */ onEnter?: () => void }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const [busy, setBusy] = useState<Lang[]>([]);       // limbi în curs de traducere
  const [auto, setAuto] = useState<Lang[]>([]);       // limbi completate automat (nu scrise de om)
  const autoRef = useRef<Lang[]>([]); autoRef.current = auto;
  const valRef = useRef(value); valRef.current = value;
  const chRef = useRef(onChange); chRef.current = onChange;
  const dirty = useRef<Lang | null>(null);          // limba la care a scris omul de la ultima ieșire din casetă
  const order = [lang, ...LANGS.map(l => l.id).filter(id => id !== lang)] as Lang[];
  const [open, setOpen] = useState(false);

  async function translate(targets: Lang[], from: Lang) {
    const text = valRef.current[from]?.trim(); const tg = targets.filter(l => l !== from);
    if (!text || !tg.length) return;
    setBusy(b => [...new Set([...b, ...tg])]);
    const res = await Promise.all(tg.map(async l => ({ l, r: await translateOne(text, from, l) })));
    setBusy(b => b.filter(l => !tg.includes(l)));
    if (valRef.current[from]?.trim() !== text) return;   // textul sursă s-a schimbat între timp
    const next = { ...valRef.current }; const got: Lang[] = [];
    for (const { l, r } of res) if (r) { next[l] = r.text; got.push(l); }
    if (got.length) { chRef.current(next); setAuto(a => [...new Set([...a, ...got])]); }
    if (res.some(x => !x.r)) toast(t('menu.translateFail'), 'warn');
  }
  const edit = (l: Lang, v: string) => { dirty.current = l; setAuto(a => a.filter(x => x !== l)); onChange({ ...value, [l]: v }); };
  const blur = (l: Lang) => {            // omul a scris în această casetă → completează limbile goale / automate
    if (dirty.current !== l) return; dirty.current = null;
    const text = valRef.current[l]?.trim() ?? ''; if (!text) return;
    translate(ALL.filter(x => x !== l && (!valRef.current[x]?.trim() || autoRef.current.includes(x))), l);
  };
  const shown = compact && !open ? order.slice(0, 1) : order;
  const others = order.slice(1);
  return <div className="space-y-2">{shown.map(l => <label key={l} className="block"><span className="label flex items-center gap-1.5">{LANG_FLAGS[l]} {LANGS.find(x => x.id === l)!.label}
      {auto.includes(l) && <span className="chip !px-1.5 !py-0 !text-[11px]">{t('menu.autoTag')}</span>}
      {busy.includes(l) && <span className="flex items-center gap-1 text-xs font-normal normal-case text-ocean-ink2"><Icon n="loader" size={13} className="animate-spin" /> {t('menu.translating')}</span>}</span>
    <div className="flex gap-2"><input className="input" autoFocus={autoFocus && l === lang} value={value[l] ?? ''} onBlur={() => blur(l)} onKeyDown={e => { if (e.key === 'Enter' && onEnter && !e.nativeEvent.isComposing) { e.preventDefault(); onEnter(); } }} onChange={e => edit(l, e.target.value)} />
      <button type="button" className="btn-soft shrink-0" title={t('menu.autoTranslate')} aria-label={t('menu.autoTranslate')} disabled={busy.includes(l) || !sourceLang(value, lang, l)}
        onClick={() => { const from = sourceLang(valRef.current, lang, l); if (from) translate([l], from); }}><Icon n="sparkles" /></button></div></label>)}
    {compact && <button type="button" className="flex min-h-[40px] w-full items-center justify-between rounded-2xl px-3.5 text-left text-sm font-semibold surface" onClick={() => setOpen(o => !o)} aria-expanded={open}>
      <span className="flex items-center gap-2">{t('menu.translations')}{others.some(l => busy.includes(l)) && <Icon n="loader" size={14} className="animate-spin" />}{!open && others.every(l => value[l]?.trim()) && <span className="chip chip-ok !px-1.5 !py-0 !text-[11px]">{others.map(l => LANG_FLAGS[l]).join(' ')}</span>}</span>
      <ChevronDown size={16} strokeWidth={2} className={`transition-transform ${open ? 'rotate-180' : ''}`} /></button>}</div>;
}
