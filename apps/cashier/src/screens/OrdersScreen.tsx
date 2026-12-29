import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Check, ClipboardList, Clock, CloudOff, X } from 'lucide-react';
import { api, Card, Confirm, EmptyState, LabelTags, Minutes, OrderBand, Qty, Segmented, TakeawayTag, dishName, haptic, numberCooks, orderSummary, outbox, readySince, useI18n, useIsPhone, useOutbox, useServerNow, useSettings, useToast, waitOf, type Order, type OrderItem, type OrdersData, type Waiting, type useCatalog } from '@ro/core';
import { useCookColor } from '../cookColors';
import { quietOnce, useServe } from '../useReady';
type Cat = ReturnType<typeof useCatalog>;
type Filter = 'all' | 'pack' | 'late';
const clock = (at: string | number) => new Date(at).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false });

const FIT = [1, .95, .9, .85, .8];   // cât se micșorează comenzile când nu mai încap; mai mic nu s-ar mai citi
/** Toate comenzile la vedere: când o coloană nu mai încape pe ecran, se micșorează toate, la fel. Abia după ultima treaptă se derulează. */
function useFit(ref: RefObject<HTMLDivElement>, deps: unknown[], off: boolean) {
  useLayoutEffect(() => {
    const box = ref.current; if (!box || off) return; const lists = [...box.querySelectorAll<HTMLElement>('.kan-list')];
    const fit = () => { for (const k of FIT) { box.style.setProperty('--kf', String(k)); if (lists.every(l => l.scrollHeight <= l.clientHeight + 1)) break; } };
    fit(); document.fonts?.ready.then(fit).catch(() => {}); const ro = new ResizeObserver(fit); ro.observe(box); return () => ro.disconnect();
  }, deps); // eslint-disable-line
}
/** Cât loc e pentru comenzi: câte coloane intră pe lățime (două pe o fereastră îngustă) și câte rânduri de scris pe înălțimea uneia, cu scrisul doar puțin micșorat. */
function useRoom(ref: RefObject<HTMLDivElement>, on: boolean) {
  const [room, setRoom] = useState({ cols: 3, rows: 30 });
  useLayoutEffect(() => {
    const box = ref.current; if (!box || !on) return;
    const look = () => { const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), wide = box.clientWidth / rem; const cols = wide < 54 ? 2 : 3, rows = Math.round((box.clientHeight / rem - 2.5) / (wide < 82 ? .9 : 1)); setRoom(x => (x.cols === cols && x.rows === rows ? x : { cols, rows })); };
    look(); const ro = new ResizeObserver(look); ro.observe(box); return () => ro.disconnect();
  }, [on]); // eslint-disable-line
  return room;
}
type Row = { items: OrderItem[] };
/** Cât de înaltă e o comandă, în rânduri de scris: banda și butoanele, plus produsele ei (cele cu mai multe etichete stau pe două rânduri). */
const tall = (x: Row) => x.items.reduce((a, i) => a + (i.removed_ingredient_ids.length + i.extra_ids.length + (i.free_note ? 1 : 0) > 1 ? 3.5 : 2.3), 6.6);
const sum = (rows: Row[]) => rows.reduce((a, x) => a + tall(x), 0);
/** Împarte comenzile în `n` coloane cât mai egale: întâi cele mai vechi, de sus în jos. */
function split<T extends Row>(rows: T[], n: number): T[][] {
  if (n < 2) return [rows];
  const part = sum(rows) / n; let i = 0, a = 0; while (i < rows.length && (!i || a + tall(rows[i]) / 2 <= part)) a += tall(rows[i++]);
  return [rows.slice(0, i), ...split(rows.slice(i), n - 1)];
}
/** Câte coloane ia fiecare grupă: „Terminate” una și „În lucru” restul. Doar dacă așa nu încap toate la vedere se împart altfel, iar o grupă goală rămâne un singur rând, sus. */
function share(ready: Row[], work: Row[], { cols, rows }: { cols: number; rows: number }): [number, number] {
  const need = ([r, w]: [number, number]) => Math.max(...split(ready, r).map(sum), ...split(work, w).map(sum));
  const usual: [number, number] = [1, cols - 1]; if (need(usual) <= rows) return usual;
  const other = Array.from({ length: cols + 1 }, (_, r): [number, number] => [r, cols - r]).filter(([r, w]) => (r || !ready.length) && (w || !work.length));
  return other.reduce((best, x) => (need(x) < need(best) ? x : best), usual);
}

/** Casier: comenzile în două grupe. „Terminate”: tot ce e gata de servit, cea care așteaptă de mai mult timp prima. „În lucru în bucătărie”: celelalte, fiecare produs terminat de bucătar cu „Gata” pe el. Pe telefon grupele stau una sub alta. O comandă se poate închide și când bucătarul a uitat să apese „Gata”. */
export function OrdersScreen({ c, data, guide }: { c: Cat; data: OrdersData; /** pașii de început, cât nu sunt toți făcuți */ guide?: ReactNode }) {
  const { t, lang } = useI18n(); const toast = useToast(); const now = useServerNow(); const phone = useIsPhone(); const { closeAfter } = useSettings(); const serve = useServe(); const [flt, setFlt] = useState<Filter>('all');
  const [ask, setAsk] = useState<{ o: Order; what: 'cancel' | 'close' } | null>(null); const waiting = useOutbox(); const [drop, setDrop] = useState<Waiting | null>(null); const color = useCookColor(); const cooks = numberCooks(c.cat.stations);
  const run = async (f: () => Promise<void>) => { try { await f(); } catch (e: any) { toast(e.message, 'warn'); } };
  const list = data.orders.map(o => {
    const items = data.items.filter(i => i.order_id === o.id); const ready = orderSummary(items).complete; const age = waitOf(o, items, now, c.cat.restaurant);
    const at = (ready && readySince(items)) || +new Date(o.created_at);   // una terminată așteaptă de când a fost gata toată, nu de când a fost primită
    return { o, items, ready, mins: ready ? Math.max(0, Math.floor((now - at) / 60000)) : age.mins, late: !ready && age.late, warn: !ready && age.warn, at };
  });
  const shown = list.filter(x => flt === 'all' || (flt === 'pack' ? x.o.takeaway : x.late)).sort((a, b) => a.at - b.at);
  const groups = [{ id: 'ready', name: t('order.col.done'), none: t('order.none.done'), rows: shown.filter(x => x.ready) }, { id: 'work', name: t('order.col.work'), none: t('order.none.work'), rows: shown.filter(x => !x.ready) }];
  const box = useRef<HTMLDivElement>(null), empty = !data.orders.length && !waiting.length, room = useRoom(box, !phone && !empty); const cols = share(groups[0].rows, groups[1].rows, room); useFit(box, [data, c.cat, lang, flt, empty, ...cols], phone);
  const tabs: { id: Filter; label: string; n: number }[] = [{ id: 'all', label: t('common.all'), n: list.length }, { id: 'pack', label: t('order.takeaway'), n: list.filter(x => x.o.takeaway).length }, { id: 'late', label: t('order.flt.late'), n: list.filter(x => x.late).length }];
  /** Rândurile unei comenzi, pe bucătari: pastila lui stă doar pe primul lui produs. Cât comanda e în lucru, produsele terminate au „Gata” pe ele. */
  const linesOf = (items: OrderItem[], ready: boolean) => {
    const n = (i: OrderItem) => cooks.find(k => k.id === i.station_id)?.n ?? 99; const sorted = [...items].sort((a, b) => n(a) - n(b));
    return sorted.map((i, at) => { const k = cooks.find(x => x.id === i.station_id); const done = i.status === 'done';
      return <div key={i.id} className={`ln ${done ? 'ln-done' : ''}`}>{at === 0 || sorted[at - 1].station_id !== i.station_id ? <span className="cook-mini" style={color.style(k)} title={k?.name ?? t('stn.gone')}>{k?.n ?? '?'}</span> : <span />}
        <p className="tag-line"><span className="ln-name">{i.qty > 1 && <Qty n={i.qty} />}<span className="min-w-0 break-words">{dishName(i, c.menuById, lang)}</span></span><LabelTags of={i} byId={c.labelById} lang={lang} />{i.free_note && <span className="note">{i.free_note}</span>}</p>
        {!done ? <Clock size={18} strokeWidth={2} aria-label={t('order.working')} /> : ready ? <Check size={20} strokeWidth={2.8} aria-label={t('order.done')} /> : <b className="ln-ok"><Check size="1.15em" strokeWidth={3.2} />{t('order.markDone')}</b>}</div>; });
  };
  const card = ({ o, items, ready, mins, late, warn, at }: (typeof list)[number]) => <Card key={o.id} className={`order card-in shrink-0 ${late ? 'st-late' : ''} ${o.takeaway ? 'st-pack' : ''}`}>
    <OrderBand no={o.number} ready={ready} pack={o.takeaway} late={late} warn={warn} right={<Minutes n={mins} />} small={<>{o.table_label && <>{t('order.table')} {o.table_label} · </>}{t(ready ? 'order.readyAt' : 'order.since', { at: clock(at) })}</>} />
    <div>{linesOf(items, ready)}</div>
    <div className="order-foot">
      {o.status === 'complete' ? <button className="btn-ok min-w-0 flex-1 !font-extrabold" onClick={() => { haptic.success(); serve(o); }}><Check size={21} strokeWidth={2.6} /> {t('order.served')}</button>
        : <button className="btn-ghost min-w-0 flex-1 text-ocean-ink2" onClick={() => setAsk({ o, what: 'close' })}>{t('order.closeOpen')}</button>}
      <button className="btn-ghost w-11 shrink-0 !px-0 text-ocean-ink2" aria-label={t('order.cancel')} title={t('order.cancel')} onClick={() => { haptic.warn(); setAsk({ o, what: 'cancel' }); }}><X size={19} strokeWidth={2.2} /></button></div>
  </Card>;
  return <div className={`kan-page flex flex-col gap-4 ${phone || empty ? '' : 'h-full'}`}>
    <div className="head"><h1 className="h1">{t('nav.orders')}</h1>
      {list.length > 0 && <Segmented<Filter> value={flt} onChange={setFlt} options={tabs.map(x => ({ id: x.id, label: <>{x.label} <span className="font-bold">{x.n}</span></> }))} />}
      {list.length > 0 && <div className="kan-legend max-md:hidden">{cooks.map(k => <span key={k.id} className="flex min-w-0 items-center gap-2 font-semibold text-ocean-ink2"><span className="cook-mini" style={color.style(k)}>{k.n}</span><span className="max-w-[9rem] truncate">{k.name}</span></span>)}</div>}</div>
    {guide}
    {empty && <div className="pt-6"><EmptyState icon={<ClipboardList size={34} strokeWidth={1.8} />} title={t('order.noOrders')} hint={t('order.noOrdersHint')} /></div>}
    {waiting.length > 0 && <Card className="max-h-[45%] shrink-0 overflow-auto max-md:max-h-none"><div className="pn-head"><CloudOff size={20} strokeWidth={2.1} className="shrink-0 text-warnc" />{t('wait.title')}<small>{t('wait.hint')}</small></div>
      {waiting.map(w => <div key={w.key} data-wait className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-line px-3.5 py-2 first-of-type:border-t-0"><span className="num min-w-[2rem] text-center text-3xl" data-no>{w.number}</span>
        <div className="min-w-0 flex-1"><div className="cond flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-semibold">{w.takeaway && <TakeawayTag />}{w.items.map(i => <span key={i.id} className="flex flex-wrap items-center gap-1.5">{i.qty > 1 && <span className="text-[.85em]"><Qty n={i.qty} /></span>}{dishName(i, c.menuById, lang)}<LabelTags of={i} byId={c.labelById} lang={lang} /></span>)}</div>
          <div className="text-sm text-ocean-ink2">{w.who} · {clock(w.at)}{w.error && <b className="ml-2 text-bad">{t('wait.refused')}: {w.error}</b>}</div></div>
        {w.error && <button className="btn-primary !min-h-[40px]" onClick={() => outbox.retry(w.key)}>{t('common.retry')}</button>}
        <button className="ico-btn surface" aria-label={t('wait.drop')} title={t('wait.drop')} onClick={() => { haptic.warn(); setDrop(w); }}><X size={19} strokeWidth={2.2} /></button></div>)}</Card>}
    {!empty && <div ref={box} className={phone ? 'space-y-5' : 'kan'} style={phone ? undefined : { gridTemplateColumns: `repeat(${room.cols}, minmax(0, 1fr))`, gridTemplateRows: `${cols.includes(0) ? 'auto ' : ''}minmax(0, 1fr)` }}>{groups.map((g, at) => { const n = phone ? 1 : cols[at]; return <section key={g.id} className={`kan-col ${n ? '' : 'kan-line'}`} data-col={g.id} style={{ gridColumn: n ? `span ${n}` : '1 / -1' }}>
      <div className="flex h-7 shrink-0 items-center gap-2.5 px-0.5 text-lg font-extrabold">{g.name}<span className="font-semibold text-ocean-ink2">{g.rows.length}</span>{!n ? <small className="truncate font-medium">{g.none}</small> : g.id === 'ready' && closeAfter > 0 && g.rows.length > 0 && <small className="kan-auto">{t('order.closesAfter', { n: closeAfter })}</small>}</div>
      {n > 0 && <div className={`kan-list ${n > 1 && g.rows.length ? 'kan-cols' : ''}`}>{!g.rows.length ? <div className="kan-none">{g.none}</div> : n > 1 ? split(g.rows, n).map((part, i) => <div key={i} className="kan-part">{part.map(card)}</div>) : g.rows.map(card)}</div>}</section>; })}</div>}
    {drop && <Confirm danger title={t('wait.dropAsk', { n: drop.number })} text={t('wait.dropText')} yes={t('wait.drop')} onClose={() => setDrop(null)} onYes={() => { outbox.drop(drop.key); setDrop(null); }} />}
    {ask?.what === 'cancel' && <Confirm danger title={t('order.cancelAsk', { n: ask.o.number })} text={t('order.cancelText')} yes={t('order.cancel')} onClose={() => setAsk(null)} onYes={() => run(() => api.setOrderStatus(ask.o.id, 'cancelled')).then(() => setAsk(null))} />}
    {ask?.what === 'close' && <Confirm title={t('order.closeAsk', { n: ask.o.number })} text={t('order.closeText')} yes={t('order.closeYes')} onClose={() => setAsk(null)} onYes={() => { const { id } = ask.o; quietOnce.add(id); return run(() => api.finishOrder(id).catch(e => { quietOnce.delete(id); throw e; })).then(() => setAsk(null)); }} />}
  </div>;
}
