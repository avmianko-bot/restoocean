import { BellRing, ShoppingBag } from 'lucide-react';
import { Icon } from './Icon';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { dishName, formatTimer, pick, timerValue } from '../../domain/rules';
import type { Label, Lang, Marked, MenuItem, OrderItem, Sign } from '../../domain/types';
import { useI18n } from '../../i18n';

/** Ceas comun (1 Hz) pentru cronometre. */
export function useNow(ms = 1000) { const [n, setN] = useState(Date.now()); useEffect(() => { const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; }

export function Timer({ item, now }: { item: Pick<OrderItem, 'timer_mode' | 'target_seconds' | 'created_at' | 'done_at'>; now: number }) {
  const { t } = useI18n(); const v = timerValue(item, now);
  const cls = item.done_at ? 'chip-ok' : v.overdue ? 'chip-warn' : '';
  return <span className={`chip ${cls} !px-[.6em] !py-[.1em] font-mono !text-[1.1em] tabular-nums`} title={v.overdue ? t('order.overdue') : ''}><Icon n="timer" /> {formatTimer(v.seconds)}</span>;
}

/** Cât de lat e, în em, un text scris cu litere mari și groase (puțin peste cât e de fapt): după el se micșorează o etichetă lungă, ca să stea pe un singur rând. */
const widthOf = (text: string) => [...text.toUpperCase()].reduce((a, ch) => a + (/[\u2e80-\uffef]/.test(ch) ? 1.06 : /[ .,'’IÎ1]/.test(ch) ? .38 : /[MW]/.test(ch) ? 1.02 : .77), 0);
/** O etichetă, așa cum apare pe produs: cu minus „FĂRĂ CEAPĂ”, albă; cu plus „+ CEAPĂ”, toată verde, ca bucătarul să vadă de departe că se pune în plus. Cu `onRemove`, o atingere o scoate. */
export function LabelTag({ text, sign, big, onRemove }: { text: string; sign: Sign; big?: boolean; onRemove?: () => void }) {
  const { t } = useI18n(); const cls = `tag ${big ? 'tag-big' : ''} ${sign === '+' ? 'tag-plus' : ''}`; const minus = t('label.minus', { x: text });
  const body = sign === '+' ? <><i>+</i> <span>{text}</span></> : minus; const style = { '--w': widthOf(sign === '+' ? `++${text}` : minus).toFixed(1) } as CSSProperties;
  return onRemove ? <button type="button" tabIndex={-1} className={cls} style={style} title={t('label.remove')} onClick={onRemove}>{body}</button> : <span className={cls} style={style}>{body}</span>;
}
/** Etichetele unui produs dintr-o comandă, în limba celui care se uită: întâi ce se scoate, apoi ce se pune în plus. Se pun într-un rând care se poate rupe (`flex-wrap`), lângă nume; `big` = pe tableta bucătarului, ca să se vadă de departe. */
export function LabelTags({ of, byId, lang, big, onRemove }: { of: Marked; byId: Map<string, Label>; lang: Lang; big?: boolean; onRemove?: (id: string) => void }) {
  const tag = (sign: Sign) => (id: string) => { const l = byId.get(id); return l && <LabelTag key={id} text={pick(l.names, lang)} sign={sign} big={big} onRemove={onRemove && (() => onRemove(id))} />; };
  return <>{of.removed_ingredient_ids.map(tag('-'))}{of.extra_ids.map(tag('+'))}</>;
}

/** „La pachet”, pe roșu: `band` = banda de sus a unei comenzi, care are și chenarul roșu (`st-pack`); altfel un semn mic, lângă text. */
export function TakeawayTag({ band, className = '' }: { band?: boolean; className?: string }) { const { t } = useI18n(); return <span className={`${band ? 'pack-band' : 'pack-tag'} ${className}`}><ShoppingBag size="1.15em" strokeWidth={2.2} />{t('order.takeaway')}</span>; }

/** Sus pe o comandă de pe tabletă, până o atinge bucătarul: „COMANDĂ NOUĂ” sau, dacă o văzuse deja, „PRODUS ADĂUGAT”; la cele la pachet, „LA PACHET”. Când sunt două, stau una lângă alta. */
export function OrderBands({ fresh, calm, pack, className = '' }: { fresh?: 'new' | 'added'; /** tocmai a fost atinsă: banda se stinge, dar mai stă puțin */ calm?: boolean; pack: boolean; className?: string }) {
  const { t } = useI18n(); if (!fresh && !pack) return null;
  return <div className={`bands ${className}`}>{fresh && <span className={`pack-band new-band ${calm ? 'new-band-off' : ''}`}><BellRing size="1.15em" strokeWidth={2.2} className={calm ? '' : 'animate-pulse'} />{t(fresh === 'new' ? 'order.isNew' : 'order.isAdded')}</span>}{pack && <TakeawayTag band />}</div>;
}

/** Câte porții, pe culoarea aplicației; la o singură porție nu scrie nimic, ca „2×” și „3×” să sară în ochi. */
export function Portions({ n }: { n: number }) { return n > 1 ? <><span className="mr-[.1em] rounded-[.4em] bg-ocean-500 px-[.35em] font-extrabold text-white">{n}×</span>{' '}</> : null; }

export interface Lookups { menuById: Map<string, MenuItem>; labelById: Map<string, Label> }

/** Un produs dintr-o comandă, în limba tabletei: câte porții, numele, etichetele albe, mențiunea și cronometrul lui, dacă îl are; `right` = butonul lui. Mărimile sunt în `em`, ca să se micșoreze împreună cu comanda. */
export function OrderItemLine({ oi, lk, lang, later, timer, right }: { oi: OrderItem; lk: Lookups; lang: Lang; /** adăugat la o comandă care era deja la bucătar */ later?: boolean; timer?: ReactNode; right?: ReactNode }) {
  const { t } = useI18n();
  return <div className="flex items-center justify-between gap-2">
    <div className="tag-line flex min-w-0 flex-1 flex-wrap items-center gap-x-[.6em] gap-y-[.25em]"><div className="min-w-0 max-w-full break-words text-[1.15em] font-bold leading-tight"><Portions n={oi.qty} />{dishName(oi, lk.menuById, lang)}</div>
      {later && <span className="rounded-[.4em] bg-[rgb(var(--ok2))] px-[.45em] py-[.1em] text-[max(11px,.8em)] font-extrabold leading-tight text-white">{t('order.added')}</span>}
      <LabelTags big of={oi} byId={lk.labelById} lang={lang} />
      {oi.free_note && <div className="text-[max(12px,.9em)] italic leading-tight text-ocean-ink2">“{oi.free_note}”</div>}{timer}</div>
    {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
  </div>;
}
