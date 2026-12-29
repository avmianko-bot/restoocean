import { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useToast } from './ui';
import { haptic } from '../../services/haptics';

/**
 * Câmp de cantitate cu − / + care răspunde imediat (valoare afișată optimist), iar apăsările rapide se adună
 * (serverul primește diferența, nu valoarea absolută). Cantitatea scrisă de mână se salvează la Enter sau la ieșirea din câmp.
 */
export function QtyStepper({ value, onDelta, onSet, big, small }: {
  value: number; onDelta: (delta: number) => Promise<unknown>; onSet?: (qty: number) => Promise<unknown>; big?: boolean; /** pentru liste cu rânduri scunde */ small?: boolean;
}) {
  const toast = useToast();
  const [loc, setLoc] = useState<number | null>(null); const [txt, setTxt] = useState<string | null>(null);
  const pending = useRef(0); const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => { if (loc !== null && pending.current === 0 && value === loc) setLoc(null); }, [value, loc]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const shown = loc ?? value;
  const settle = () => { clearTimeout(timer.current); timer.current = setTimeout(() => { if (pending.current === 0) setLoc(null); }, 4000); };
  const run = async (next: number, f: () => Promise<unknown>) => {
    setLoc(next); pending.current++;
    try { await f(); } catch (e: any) { setLoc(null); toast(e?.message ?? String(e), 'warn'); }
    finally { pending.current--; settle(); }
  };
  const bump = (d: number) => { haptic.tap(); const next = Math.max(0, shown + d); if (next !== shown) run(next, () => onDelta(next - shown)); };
  const commit = () => {
    if (txt === null) return; const q = Math.max(0, Math.round(Number(txt.replace(',', '.')) || 0)); setTxt(null);
    if (q !== shown) run(q, () => onSet ? onSet(q) : onDelta(q - shown));
  };
  const ic = big ? 22 : 18; const btn = big ? '!px-5' : small ? '!min-h-[36px] !rounded-xl !px-2.5 !py-0' : '';
  return <div className={`flex items-center ${small ? 'gap-1' : 'gap-2'}`}>
    <button className={`btn-ghost ${btn}`} aria-label="−" onClick={() => bump(-1)}><Minus size={ic} /></button>
    <input className={`input text-center font-extrabold ${big ? '!w-20 !text-2xl' : small ? '!min-h-[36px] !w-16 !rounded-xl !px-1 !py-0 !text-lg' : '!w-20 !text-xl'}`} type="text" inputMode="numeric" value={txt ?? String(shown)}
      onFocus={e => { setTxt(String(shown)); e.currentTarget.select(); }} onChange={e => setTxt(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
    <button className={`btn-primary ${btn}`} aria-label="+" onClick={() => bump(1)}><Plus size={ic} /></button>
  </div>;
}
