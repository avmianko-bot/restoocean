import { Icon } from '../components/Icon';
import { useState, type ReactNode } from 'react';
import { hashPin, settings, useSettings } from '../../services/settings';
import { useI18n } from '../../i18n';
import { Card, Field } from '../components/ui';

/** Parola Consolei: se setează la prima intrare, apoi se cere la fiecare pornire. Se păstrează local pe acest dispozitiv. */
export function ConsoleLock({ children }: { children: ReactNode }) {
  const s = useSettings(); const { t } = useI18n();
  const [ok, setOk] = useState(false); const [p1, setP1] = useState(''); const [p2, setP2] = useState(''); const [err, setErr] = useState('');
  if (ok) return <>{children}</>;
  const first = !s.consoleHash;
  async function submit() {
    if (first) {
      if (p1.length < 4) return setErr(t('con.passShort')); if (p1 !== p2) return setErr(t('con.passMismatch'));
      settings.set({ consoleHash: await hashPin(p1) }); setOk(true);
    } else if ((await hashPin(p1)) === settings.get().consoleHash) setOk(true); else { setErr(t('con.passWrong')); setP1(''); }
  }
  return <div className="flex h-full items-center justify-center p-4"><Card className="w-full max-w-sm space-y-4 p-6">
    <div className="h2 text-center"><Icon n="lock" /> {first ? t('con.passCreate') : t('con.passEnter')}</div>
    {first && <div className="text-center text-ocean-ink2">{t('con.passFirst')}</div>}
    <Field label={t('con.pass')}><input className="input" type="password" autoFocus value={p1} onChange={e => { setP1(e.target.value); setErr(''); }} onKeyDown={e => e.key === 'Enter' && !first && submit()} /></Field>
    {first && <Field label={t('con.passRepeat')}><input className="input" type="password" value={p2} onChange={e => { setP2(e.target.value); setErr(''); }} onKeyDown={e => e.key === 'Enter' && submit()} /></Field>}
    {err && <div className="text-sm font-medium" style={{ color: '#9D174D' }}>{err}</div>}
    <button className="btn-primary w-full" onClick={submit}>{first ? t('common.save') : t('con.passOpen')}</button>
  </Card></div>;
}

/** Schimbarea parolei Consolei (în Setări › Securitate). */
export function ConsolePassSection() {
  const { t } = useI18n(); const s = useSettings(); const [cur, setCur] = useState(''); const [n1, setN1] = useState(''); const [n2, setN2] = useState(''); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function save() {
    if ((await hashPin(cur)) !== s.consoleHash) return setMsg({ ok: false, text: t('con.passWrong') });
    if (n1.length < 4) return setMsg({ ok: false, text: t('con.passShort') }); if (n1 !== n2) return setMsg({ ok: false, text: t('con.passMismatch') });
    settings.set({ consoleHash: await hashPin(n1) }); setCur(''); setN1(''); setN2(''); setMsg({ ok: true, text: t('con.passChanged') });
  }
  return <>
    <div className="h1">{t('set.security')}</div>
    <Field label={t('con.passCurrent')}><input className="input max-w-xs" type="password" value={cur} onChange={e => setCur(e.target.value)} /></Field>
    <Field label={t('con.passNew')}><input className="input max-w-xs" type="password" value={n1} onChange={e => setN1(e.target.value)} /></Field>
    <Field label={t('con.passRepeat')}><input className="input max-w-xs" type="password" value={n2} onChange={e => setN2(e.target.value)} /></Field>
    <div><button className="btn-primary" disabled={!cur || !n1} onClick={save}>{t('common.save')}</button></div>
    {msg && <div className="text-sm font-medium" style={msg.ok ? undefined : { color: '#9D174D' }}>{msg.text}</div>}
  </>;
}
