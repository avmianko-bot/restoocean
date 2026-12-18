import { Icon } from './Icon';
import { LANGS, type Lang, type Names } from '../../domain/types';
import { suggestTranslation } from '../../i18n/suggest';
import { useI18n } from '../../i18n';

/** Câmpuri nume pentru ro / sk / zh-CN; sk și zh pot fi sugerate din română (utilizatorul confirmă). */
export function NamesForm({ value, onChange }: { value: Partial<Names>; onChange: (n: Partial<Names>) => void }) {
  const { t } = useI18n();
  const flags: Record<Lang, string> = { ro: '🇷🇴', sk: '🇸🇰', 'zh-CN': '🇨🇳' };
  return <div className="space-y-2">{LANGS.map(l => <label key={l.id} className="block"><span className="label">{flags[l.id]} {l.label}</span>
    <div className="flex gap-2"><input className="input" value={value[l.id] ?? ''} onChange={e => onChange({ ...value, [l.id]: e.target.value })} />
      {l.id !== 'ro' && <button type="button" className="btn-soft shrink-0" title={t('menu.autoTranslate')} disabled={!value.ro} onClick={() => onChange({ ...value, [l.id]: suggestTranslation(value.ro ?? '', l.id as 'sk' | 'zh-CN') })}><Icon n="sparkles" /></button>}</div></label>)}</div>;
}
