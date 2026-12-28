import { Icon } from '../components/Icon';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { hashPin, settings, useSettings } from '../../services/settings';
import { useI18n } from '../../i18n';
import { Card } from '../components/ui';

/** Blochează Setările dacă PIN-ul este activ. Deblocarea ține cât timp ecranul Setări e deschis. Codul se scrie de pe butoane sau de pe tastatură. */
export function PinGate({ children }: { children: ReactNode }) {
  const s = useSettings(); const { t } = useI18n();
  const [ok, setOk] = useState(false); const [pin, setPin] = useState(''); const [err, setErr] = useState(false); const locked = s.pinEnabled && !!s.pinHash && !ok;
  async function submit(p: string) { if ((await hashPin(p)) === settings.get().pinHash) setOk(true); else { setErr(true); setPin(''); } }
  const press = (d: string) => { if (d === '⌫') return setPin(pin.slice(0, -1)); const n = (pin + d).slice(0, 4); setPin(n); setErr(false); if (n.length === 4) submit(n); };
  const pressRef = useRef(press); pressRef.current = press;
  useEffect(() => { if (!locked) return; const on = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) pressRef.current(e.key); else if (e.key === 'Backspace') pressRef.current('⌫'); }; window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); }, [locked]);
  if (!locked) return <>{children}</>;
  return <div className="flex h-full items-center justify-center"><Card className="w-80 space-y-4 p-6 text-center">
    <div className="h2"><Icon n="lock" /> {t('set.pinLocked')}</div><div className="text-ocean-ink2">{t('set.pinEnter')}</div>
    <div className="flex justify-center gap-3">{[0, 1, 2, 3].map(i => <span key={i} className={`h-4 w-4 rounded-full ${i < pin.length ? 'bg-ocean-500' : 'bg-ocean-200'}`} />)}</div>
    {err && <div className="text-sm font-medium text-bad">{t('set.pinWrong')}</div>}
    <div className="grid grid-cols-3 gap-2">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(k => k === '' ? <span key="e" /> :
      <button key={k} className="btn-ghost !text-xl" onClick={() => press(k)}>{k}</button>)}</div>
  </Card></div>;
}
