import { Check, ShoppingBag, Timer as TimerIcon } from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { dishName, formatTimer, pick, timerValue } from '../../domain/rules';
import type { Label, Lang, Marked, MenuItem, OrderItem, Sign } from '../../domain/types';
import { useI18n } from '../../i18n';
import { serverNow } from '../../services/clock';

/** Ceas comun (1 Hz) pentru cronometre. */
export function useNow(ms = 1000) { const [n, setN] = useState(Date.now()); useEffect(() => { const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; }
/** La fel, dar cu ora de pe server: pentru minutele comenzilor. */
export function useServerNow(every?: number) { useNow(every); return serverNow(); }

export function Timer({ item, now }: { item: Pick<OrderItem, 'timer_mode' | 'target_seconds' | 'created_at' | 'done_at'>; now: number }) {
  const { t } = useI18n(); const v = timerValue(item, now);
  return <span className={`timer ${v.overdue && !item.done_at ? 'timer-over' : ''}`} title={v.overdue ? t('order.overdue') : ''}><TimerIcon size="1.05em" strokeWidth={2.2} />{formatTimer(v.seconds)}</span>;
}

/** Cât de lat e, în em, un text scris cu literele înguste și groase ale aplicației (măsurate din font, cu spațiul dintre ele): după el se micșorează un text lung, ca să stea pe un singur rând. Literele obișnuite sunt cu 18% mai late (`ocean.css`). */
const widthOf = (text: string) => [...text.toUpperCase()].reduce((a, ch) => a + .02 + (/[\u2e80-\uffef]/.test(ch) ? 1 : ch === ' ' ? .16 : /[IÎÍJ.,·'’()]/.test(ch) ? .25 : /[EÉFLĹĽPSȘŠTȚŤZŽ12357/-]/.test(ch) ? .455 : /[MW]/.test(ch) ? .7 : .52), 0);
/** O etichetă, așa cum apare pe produs: cu minus „FĂRĂ CEAPĂ”, albă; cu plus „+ CEAPĂ”, toată verde, ca bucătarul să vadă de departe că se pune în plus. Cu `onRemove`, o atingere o scoate. */
export function LabelTag({ text, sign, onRemove }: { text: string; sign: Sign; onRemove?: () => void }) {
  const { t } = useI18n(); const cls = `tag ${sign === '+' ? 'tag-plus' : ''}`; const minus = t('label.minus', { x: text });
  const body = sign === '+' ? <><i>+</i><span>{text}</span></> : <span>{minus}</span>; const style = { '--w': widthOf(sign === '+' ? `++${text}` : minus).toFixed(1) } as CSSProperties;
  return onRemove ? <button type="button" tabIndex={-1} className={cls} style={style} title={t('label.remove')} onClick={onRemove}>{body}</button> : <span className={cls} style={style}>{body}</span>;
}
/** Etichetele unui produs dintr-o comandă, în limba celui care se uită: întâi ce se scoate, apoi ce se pune în plus. Se pun într-un rând care se poate rupe (`flex-wrap`), lângă nume. */
export function LabelTags({ of, byId, lang, onRemove }: { of: Marked; byId: Map<string, Label>; lang: Lang; onRemove?: (id: string) => void }) {
  const tag = (sign: Sign) => (id: string) => { const l = byId.get(id); return l && <LabelTag key={id} text={pick(l.names, lang)} sign={sign} onRemove={onRemove && (() => onRemove(id))} />; };
  return <>{of.removed_ingredient_ids.map(tag('-'))}{of.extra_ids.map(tag('+'))}</>;
}

/** „La pachet”, pe roșu: semnul mic, de lângă text. */
export function TakeawayTag({ className = '' }: { className?: string }) { const { t } = useI18n(); return <span className={`pack-tag ${className}`}><ShoppingBag size="1.1em" strokeWidth={2.4} />{t('order.takeaway')}</span>; }

const FRESH = { new: 'order.isNew', added: 'order.isAdded', fixed: 'order.isFixed' } as const;
export interface BandProps {
  no: ReactNode; /** neatinsă încă de bucătar: comandă nouă, produs adăugat la una veche sau una corectată la Casier */ fresh?: 'new' | 'added' | 'fixed'; /** anulată la Casier */ gone?: boolean; ready?: boolean; pack?: boolean; late?: boolean; /** se apropie de întârziere */ warn?: boolean;
  /** rândul mic de sub titlu, ex. „primită la 12:33” */ small?: ReactNode; /** în dreapta: minutele sau porțiile */ right?: ReactNode;
}
/** Banda de sus a unei comenzi, la fel pe tabletă, la Casier și pe comanda care se scrie: numărul în pătratul lui, ce e special la ea și de cât timp așteaptă. Roșu = la pachet, galben = întârzie, culoarea aplicației = nouă sau gata de servit, alb (negru pe tema luminoasă) = anulată. */
export function OrderBand({ no, fresh, gone, ready, pack, late, warn, small, right }: BandProps) {
  const { t } = useI18n(); const words = [gone && ['is-gone', t('order.isGone')], fresh && ['is-new', t(FRESH[fresh])], ready && ['is-ready', t('order.complete')], pack && ['is-pack', t('order.takeaway')], late && ['is-late', t('order.isLate')]].filter((x): x is [string, string] => !!x);
  const style = { '--w': (words.reduce((a, w) => a + widthOf(w[1]) + .95, 0) - .95).toFixed(1) } as CSSProperties;
  return <div className={`band ${gone ? 'band-gone' : fresh ? 'band-new' : ready ? 'band-ready' : ''} ${late ? 'band-late' : warn ? 'band-warn' : ''} ${pack ? 'band-pack' : ''}`}><div className="band-no">{no}</div>
    <div className="band-txt">{words.length > 0 && <b style={style}>{words.map(([cls, text]) => <span key={cls} className={cls}>{text}</span>)}</b>}{small && <small className={words.length ? '' : 'band-alone'}>{small}</small>}</div>{right && <div className="band-time">{right}</div>}</div>;
}
/** Minutele de când așteaptă o comandă, pentru dreapta benzii. */
export const Minutes = ({ n }: { n: number }) => <><b>{n}</b><small>min</small></>;

/** Câte porții: „1” simplu, iar de la 2 în sus pe culoarea aplicației, ca „2×” și „3×” să sară în ochi. */
export const Qty = ({ n }: { n: number }) => <span className={`qty ${n > 1 ? 'qty-many' : ''}`}>{n}{n > 1 && '×'}</span>;

export interface Lookups { menuById: Map<string, MenuItem>; labelById: Map<string, Label> }

/** Un produs dintr-o comandă, pe tabletă: câte porții, numele cu etichetele și mențiunea sub el, bifa în dreapta. Tot rândul se poate atinge. Mărimile sunt în `em`, ca să se micșoreze împreună cu comanda. */
export function OrderRow({ oi, lk, lang, later, timer, onPress }: { oi: OrderItem; lk: Lookups; lang: Lang; /** adăugat la o comandă care era deja la bucătar */ later?: boolean; /** cronometrul lui, dacă are alt timp decât restul comenzii */ timer?: ReactNode; /** `onTick` = atins chiar pe bifă */ onPress: (onTick: boolean) => void }) {
  const { t } = useI18n(); const done = oi.status === 'done'; const more = later || timer || oi.free_note || oi.removed_ingredient_ids.length || oi.extra_ids.some(id => lk.labelById.has(id));
  return <button type="button" className={`order-row ${done ? 'row-done' : ''}`} aria-label="done" aria-pressed={done} onClick={e => onPress(!!(e.target as Element).closest('.tick'))}><Qty n={oi.qty} />
    <span className="tag-line block min-w-0"><span className="order-name block">{dishName(oi, lk.menuById, lang)}</span>
      {!!more && <span className="order-tags">{later && <span className="tag tag-new">{t('order.added')}</span>}<LabelTags of={oi} byId={lk.labelById} lang={lang} />{oi.free_note && <span className="note">{oi.free_note}</span>}{timer}</span>}</span>
    <span className="tick"><Check size="1.3em" strokeWidth={3} /></span></button>;
}
