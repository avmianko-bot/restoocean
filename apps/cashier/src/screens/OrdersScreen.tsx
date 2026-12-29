import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ClipboardList, Clock, CloudOff, X } from 'lucide-react';
import { api, Card, Confirm, EmptyState, LabelTags, Minutes, OrderBand, Qty, Segmented, TakeawayTag, dishName, haptic, numberCooks, orderSummary, outbox, useI18n, useIsPhone, useNow, useOutbox, useToast, waitOf, type Order, type OrderItem, type OrdersData, type Waiting, type useCatalog } from '@ro/core';
import { useCookColor } from '../cookColors';
type Cat = ReturnType<typeof useCatalog>;
type Filter = 'all' | 'pack' | 'late';
/** Comenzi închise de aici cu „E deja servită”: pentru ele nu mai anunțăm „gata de servit”. */
export const closedByHand = new Set<string>();
const clock = (iso: string) => new Date(iso).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false });

const FIT = [1, .95, .9, .85, .8];   // cât se micșorează comenzile când nu mai încap; mai mic nu s-ar mai citi
/** Toate comenzile la vedere: când o coloană nu mai încape pe ecran, se micșorează toate, la fel. Abia după ultima treaptă se derulează. */
function useFit(deps: unknown[], off: boolean) {
  const ref = useRef<HTMLDivElement>(null); const [rows, setRows] = useState(30);
  useLayoutEffect(() => {
    const box = ref.current; if (!box || off) return; const lists = [...box.querySelectorAll<HTMLElement>('.kan-list')];
    const fit = () => { for (const k of FIT) { box.style.setProperty('--kf', String(k)); if (lists.every(l => l.scrollHeight <= l.clientHeight + 1)) break; } setRows(Math.round((box.clientHeight / parseFloat(getComputedStyle(document.documentElement).fontSize) - 2.5) / .9)); };
    fit(); document.fonts?.ready.then(fit).catch(() => {}); const ro = new ResizeObserver(fit); ro.observe(box); return () => ro.disconnect();
  }, deps); // eslint-disable-line
  return { ref, /** câte rânduri de scris intră pe înălțimea unei coloane, cu scrisul doar puțin micșorat */ rows };
}
/** Cât de înaltă e o comandă, în rânduri de scris: banda și butoanele, plus produsele ei (cele cu mai multe etichete stau pe două rânduri). */
const tall = (x: { items: OrderItem[] }) => x.items.reduce((a, i) => a + (i.removed_ingredient_ids.length + i.extra_ids.length + (i.free_note ? 1 : 0) > 1 ? 3.5 : 2.3), 6.6);
const sum = (rows: { items: OrderItem[] }[]) => rows.reduce((a, x) => a + tall(x), 0);
/** Împarte comenzile în două coloane cât mai egale: întâi cele mai vechi, de sus în jos. */
function halves<T extends { items: OrderItem[] }>(rows: T[]) {
  const all = sum(rows); let i = 0, a = 0; while (i < rows.length && (!i || a + tall(rows[i]) / 2 <= all / 2)) a += tall(rows[i++]);
  return [rows.slice(0, i), rows.slice(i)];
}

/** Casier: comenzile pe trei coloane, după cât e gata din ele: „Gata de servit” (cea care așteaptă de mai mult timp prima), „În lucru” și „Trimise la bucătărie”. Cât nu e nimic „În lucru” sau când cele trimise nu mai încap pe o coloană, ele stau pe două, iar celelalte una sub alta. Pe telefon coloanele stau una sub alta. O comandă se poate închide și când bucătarul a uitat să apese „Gata”. */
export function OrdersScreen({ c, data, guide }: { c: Cat; data: OrdersData; /** pașii de început, cât nu sunt toți făcuți */ guide?: ReactNode }) {
  const { t, lang } = useI18n(); const toast = useToast(); const now = useNow(); const phone = useIsPhone(); const [flt, setFlt] = useState<Filter>('all');
  const [ask, setAsk] = useState<{ o: Order; what: 'cancel' | 'close' } | null>(null); const waiting = useOutbox(); const [drop, setDrop] = useState<Waiting | null>(null); const color = useCookColor(); const cooks = numberCooks(c.cat.stations);
  const run = async (f: () => Promise<void>) => { try { await f(); } catch (e: any) { toast(e.message, 'warn'); } };
  const list = data.orders.map(o => {
    const items = data.items.filter(i => i.order_id === o.id); const ready = orderSummary(items).complete; const age = waitOf(o, items, now, c.cat.restaurant);
    /** Când a fost gata toată comanda (ultimul „Gata” al bucătarilor). */ const readyAt = ready ? Math.max(...items.map(i => +new Date(i.done_at ?? 0))) : 0;
    return { o, items, ready, begun: items.some(i => i.status === 'done'), mins: age.mins, late: !ready && age.late, warn: !ready && age.warn, at: ready ? readyAt : +new Date(o.created_at) };
  });
  const shown = list.filter(x => flt === 'all' || (flt === 'pack' ? x.o.takeaway : x.late)).sort((a, b) => a.at - b.at);
  const columns = [{ id: 'ready', name: t('order.complete'), rows: shown.filter(x => x.ready) }, { id: 'work', name: t('order.col.work'), rows: shown.filter(x => !x.ready && x.begun) }, { id: 'sent', name: t('order.col.sent'), rows: shown.filter(x => !x.ready && !x.begun) }];
  const [ready, work, sent] = columns.map(k => sum(k.rows)); const [wide, setWide] = useState(false); const fit = useFit([data, c.cat, lang, flt, wide], phone);
  const full = !work || (sent > fit.rows && Math.max(ready + work + 2.5, sent / 2) < sent); useLayoutEffect(() => setWide(!phone && full), [phone, full]);   // cele trimise stau pe două coloane când nimic nu e „În lucru” sau când nu mai încap pe una
  const tabs: { id: Filter; label: string; n: number }[] = [{ id: 'all', label: t('common.all'), n: list.length }, { id: 'pack', label: t('order.takeaway'), n: list.filter(x => x.o.takeaway).length }, { id: 'late', label: t('order.flt.late'), n: list.filter(x => x.late).length }];
  /** Rândurile unei comenzi, pe bucătari: pastila lui stă doar pe primul lui produs. */
  const linesOf = (items: OrderItem[]) => {
    const n = (i: OrderItem) => cooks.find(k => k.id === i.station_id)?.n ?? 99; const sorted = [...items].sort((a, b) => n(a) - n(b));
    return sorted.map((i, at) => { const k = cooks.find(x => x.id === i.station_id); const done = i.status === 'done';
      return <div key={i.id} className={`ln ${done ? 'ln-done' : ''}`}>{at === 0 || sorted[at - 1].station_id !== i.station_id ? <span className="cook-mini" style={color.style(k)} title={k?.name ?? t('stn.gone')}>{k?.n ?? '?'}</span> : <span />}
        <p className="tag-line"><span className="ln-name">{i.qty > 1 && <Qty n={i.qty} />}<span className="min-w-0 break-words">{dishName(i, c.menuById, lang)}</span></span><LabelTags of={i} byId={c.labelById} lang={lang} />{i.free_note && <span className="note">{i.free_note}</span>}</p>
        {done ? <Check size={20} strokeWidth={2.8} aria-label={t('order.done')} /> : <Clock size={18} strokeWidth={2} aria-label={t('order.working')} />}</div>; });
  };
  const card = ({ o, items, ready, mins, late, warn }: (typeof list)[number]) => <Card key={o.id} className={`order card-in shrink-0 ${late ? 'st-late' : ''} ${o.takeaway ? 'st-pack' : ''}`}>
    <OrderBand no={o.number} ready={ready} pack={o.takeaway} late={late} warn={warn} right={<Minutes n={mins} />} small={<>{o.table_label && <>{t('order.table')} {o.table_label} · </>}{t('order.since', { at: clock(o.created_at) })}</>} />
    <div>{linesOf(items)}</div>
    <div className="order-foot">
      {o.status === 'complete' ? <button className="btn-ok min-w-0 flex-1 !font-extrabold" onClick={() => { haptic.success(); run(() => api.setOrderStatus(o.id, 'served')); }}><Check size={21} strokeWidth={2.6} /> {t('order.served')}</button>
        : <button className="btn-ghost min-w-0 flex-1 text-ocean-ink2" onClick={() => setAsk({ o, what: 'close' })}>{t('order.closeOpen')}</button>}
      <button className="btn-ghost w-11 shrink-0 !px-0 text-ocean-ink2" aria-label={t('order.cancel')} title={t('order.cancel')} onClick={() => { haptic.warn(); setAsk({ o, what: 'cancel' }); }}><X size={19} strokeWidth={2.2} /></button></div>
  </Card>;
  const empty = !data.orders.length && !waiting.length;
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
    {!empty && <div ref={fit.ref} className={phone ? 'space-y-5' : `kan ${wide ? 'kan-wide' : ''} ${work ? '' : 'kan-two'}`}>{columns.filter(k => k.rows.length || (!phone && k.id !== 'work')).map(k => <section key={k.id} className="kan-col" data-col={k.id}>
      <div className="flex h-7 shrink-0 items-center gap-2.5 px-0.5 text-lg font-extrabold">{k.name}<span className="font-semibold text-ocean-ink2">{k.rows.length}</span></div>
      <div className="kan-list">{k.rows.length ? (wide && k.id === 'sent' ? halves(k.rows).map((h, i) => <div key={i} className="kan-half">{h.map(card)}</div>) : k.rows.map(card)) : <div className="kan-none">{t('common.none')}</div>}</div></section>)}
      {phone && !shown.length && list.length > 0 && <div className="kan-none">{t('common.none')}</div>}</div>}
    {drop && <Confirm danger title={t('wait.dropAsk', { n: drop.number })} text={t('wait.dropText')} yes={t('wait.drop')} onClose={() => setDrop(null)} onYes={() => { outbox.drop(drop.key); setDrop(null); }} />}
    {ask?.what === 'cancel' && <Confirm danger title={t('order.cancelAsk', { n: ask.o.number })} text={t('order.cancelText')} yes={t('order.cancel')} onClose={() => setAsk(null)} onYes={() => run(() => api.setOrderStatus(ask.o.id, 'cancelled')).then(() => setAsk(null))} />}
    {ask?.what === 'close' && <Confirm title={t('order.closeAsk', { n: ask.o.number })} text={t('order.closeText')} yes={t('order.closeYes')} onClose={() => setAsk(null)} onYes={() => { closedByHand.add(ask.o.id); return run(() => api.finishOrder(ask.o.id)).then(() => setAsk(null)); }} />}
  </div>;
}
