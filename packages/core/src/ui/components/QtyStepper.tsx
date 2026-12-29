import { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useToast } from './ui';
import { haptic } from '../../services/haptics';

/**
 * Câmp de cantitate cu − / + care răspunde imediat (valoare afișată optimist), iar apăsările rapide se adună
 * (serverul primește diferența, nu valoarea absolută). Cantitatea scrisă de mână se salvează la Enter sau la ieșirea din câmp.
 */
export function QtyStepper({ value, onDelta, onSet, big }: { value: number; onDelta: (delta: number) => Promise<unknown>; onSet?: (qty: number) => Promise<unknown>; /** pe tabletă: butoane de apăsat cu degetul */ big?: boolean }) {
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
  const btn = `btn-soft !rounded-lg !px-0 !py-0 ${big ? '!min-h-[48px] w-[52px]' : '!min-h-[36px] w-9'}`; const ic = big ? 21 : 17;
  return <div className="flex items-center gap-1.5">
    <button className={btn} aria-label="−" onClick={() => bump(-1)}><Minus size={ic} strokeWidth={2.6} /></button>
    <input className={`input !px-1 !py-0 text-center font-extrabold ${big ? '!min-h-[48px] !w-20 !text-2xl' : '!min-h-[36px] !w-14 !text-lg'}`} type="text" inputMode="numeric" value={txt ?? String(shown)}
      onFocus={e => { setTxt(String(shown)); e.currentTarget.select(); }} onChange={e => setTxt(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
    <button className={btn} aria-label="+" onClick={() => bump(1)}><Plus size={ic} strokeWidth={2.6} /></button>
  </div>;
}
