import { Delete, Lock } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { hashPin, settings, useSettings } from '../../services/settings';
import { useI18n } from '../../i18n';
import { Card } from '../components/ui';

/** Blochează Setările (și ștergerea istoricului) dacă PIN-ul este activ. Deblocarea ține cât timp ecranul Setări e deschis. Codul se scrie de pe butoane sau de pe tastatură. */
export function PinGate({ children, frame = pad => <div className="flex h-full items-center justify-center">{pad}</div> }: { children: ReactNode; /** unde stau butoanele codului; altfel pe tot ecranul */ frame?: (pad: ReactNode) => ReactNode }) {
  const s = useSettings(); const { t } = useI18n();
  const [ok, setOk] = useState(false); const [pin, setPin] = useState(''); const [err, setErr] = useState(false); const locked = s.pinEnabled && !!s.pinHash && !ok;
  async function submit(p: string) { if ((await hashPin(p)) === settings.get().pinHash) setOk(true); else { setErr(true); setPin(''); } }
  const press = (d: string) => { if (d === '⌫') return setPin(pin.slice(0, -1)); const n = (pin + d).slice(0, 4); setPin(n); setErr(false); if (n.length === 4) submit(n); };
  const pressRef = useRef(press); pressRef.current = press;
  useEffect(() => { if (!locked) return; const on = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) pressRef.current(e.key); else if (e.key === 'Backspace') pressRef.current('⌫'); }; window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); }, [locked]);
  if (!locked) return <>{children}</>;
  return <>{frame(<Card className="w-80 p-5 text-center">
    <div className="empty-ico mx-auto mb-3"><Lock size={30} strokeWidth={2} /></div>
    <div className="h2">{t('set.pinLocked')}</div><div className="mt-1 text-ocean-ink2">{t('set.pinEnter')}</div>
    <div className="my-4 flex justify-center gap-3">{[0, 1, 2, 3].map(i => <span key={i} className={`h-4 w-4 rounded-md ${i < pin.length ? 'bg-ocean-500' : 'bg-panel3'}`} />)}</div>
    {err && <div className="mb-3 font-semibold text-bad">{t('set.pinWrong')}</div>}
    <div className="grid grid-cols-3 gap-2">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(k => k === '' ? <span key="e" /> :
      <button key={k} className="btn-ghost !min-h-[56px] !text-2xl !font-extrabold" aria-label={k} onClick={() => press(k)}>{k === '⌫' ? <Delete size={24} strokeWidth={2} /> : k}</button>)}</div>
  </Card>)}</>;
}
