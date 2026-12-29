import { useState } from 'react';
import { CloudOff } from 'lucide-react';
import { Icon, api, Card, Confirm, EmptyState, LabelTags, Portions, Progress, Segmented, TakeawayTag, dishName, haptic, numberCooks, orderSummary, outbox, progressByStation, useI18n, useNow, useOutbox, useToast, waitOf, type Order, type OrdersData, type Waiting, type useCatalog } from '@ro/core';
import { useCookColor } from '../cookColors';
type Cat = ReturnType<typeof useCatalog>;
/** Comenzi închise de aici cu „E deja servită”: pentru ele nu mai anunțăm „gata de servit”. */
export const closedByHand = new Set<string>();
/** Casier: vede fiecare comandă și unde e gata / nu e gata mâncarea, pe bucătari. O poate închide și când bucătarul a uitat să apese „Gata”. */
export function OrdersScreen({ c, data }: { c: Cat; data: OrdersData }) {
  const { t, lang } = useI18n(); const toast = useToast(); const now = useNow(); const [flt, setFlt] = useState<'all' | 'work' | 'ready'>('all');
  const [ask, setAsk] = useState<{ o: Order; what: 'cancel' | 'close' } | null>(null); const waiting = useOutbox(); const [drop, setDrop] = useState<Waiting | null>(null); const color = useCookColor();
  if (!data.orders.length && !waiting.length) return <div className="pt-10"><EmptyState icon={<Icon n="waves" size={38} />} title={t('order.noOrders')} hint={t('order.noOrdersHint')} /></div>;
  const run = async (f: () => Promise<void>) => { try { await f(); } catch (e: any) { toast(e.message, 'warn'); } };
  /** Când a fost gata toată comanda (ultimul „Gata” al bucătarilor); null = încă se lucrează la ea. */
  const readyAt = (o: Order) => { const its = data.items.filter(i => i.order_id === o.id); return orderSummary(its).complete ? Math.max(...its.map(i => +new Date(i.done_at ?? 0))) : null; };
  const list = data.orders.map(o => ({ o, ready: readyAt(o), at: +new Date(o.created_at) })); const nReady = list.filter(x => x.ready != null).length;
  // cele gata de servit stau primele, cea care așteaptă de mai mult timp înaintea tuturor; apoi celelalte, în ordinea în care au venit
  const rows = list.filter(x => flt === 'all' || (flt === 'ready') === (x.ready != null)).sort((a, b) => +(a.ready == null) - +(b.ready == null) || (a.ready ?? a.at) - (b.ready ?? b.at)).map(x => x.o);
  const cooks = numberCooks(c.cat.stations);
  const clock = (iso: string) => new Date(iso).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false });
  return <div className="space-y-3">
    {waiting.length > 0 && <Card className="st-wait space-y-2 p-3"><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><CloudOff size={20} strokeWidth={2} className="text-warnc" /><b className="text-lg">{t('wait.title')}</b><span className="text-sm text-ocean-ink2">{t('wait.hint')}</span></div>
      {waiting.map(w => <div key={w.key} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl px-3 py-2 surface"><span className="num text-3xl text-ocean-700">#{w.number}</span>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-3 gap-y-1">{w.takeaway && <TakeawayTag />}{w.items.map(i => <span key={i.id} className="flex flex-wrap items-center gap-1.5"><span><Portions n={i.qty} />{dishName(i, c.menuById, lang)}</span><LabelTags of={i} byId={c.labelById} lang={lang} /></span>)}</div>
          <div className="text-sm text-ocean-ink2">→ {w.who} · {clock(w.at)}{w.error && <b className="ml-2 text-bad">{t('wait.refused')}: {w.error}</b>}</div></div>
        {w.error && <button className="btn-primary !min-h-[40px]" onClick={() => outbox.retry(w.key)}>{t('common.retry')}</button>}
        <button className="btn-danger !min-h-[40px] !px-2.5" aria-label={t('wait.drop')} title={t('wait.drop')} onClick={() => { haptic.warn(); setDrop(w); }}><Icon n="x" size={18} /></button></div>)}</Card>}
    <Segmented<'all' | 'work' | 'ready'> value={flt} onChange={setFlt} options={[{ id: 'all', label: `${t('common.all')} · ${data.orders.length}` }, { id: 'work', label: `${t('order.working')} · ${data.orders.length - nReady}` }, { id: 'ready', label: `${t('order.toServe')} · ${nReady}` }]} />
    {!rows.length && data.orders.length > 0 && <EmptyState icon={<Icon n="check" size={38} />} title={t('common.none')} />}
    <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(290px,1fr))' }}>
    {rows.map((o, idx) => { const items = data.items.filter(i => i.order_id === o.id); const sum = orderSummary(items); const doneItems = items.filter(i => i.status === 'done').length;
      const age = waitOf(o, items, now, c.cat.restaurant); const { mins } = age; const late = !sum.complete && age.late, warn = !sum.complete && age.warn;
      return <Card key={o.id} style={{ animationDelay: `${Math.min(idx, 8) * 40}ms` }} className={`card-in space-y-1.5 p-2.5 ${sum.complete ? 'st-ready' : late ? 'st-late' : ''} ${o.takeaway ? 'st-pack' : ''}`}>
        {o.takeaway && <TakeawayTag band className="-mx-2.5 -mt-2.5" />}
        <div className="flex items-center justify-between gap-2"><div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"><div className="num text-4xl text-ocean-700">#{o.number}</div>
            <div className={`chip !px-2.5 !py-0.5 ${sum.complete ? 'chip-ok' : ''}`}>{sum.complete ? <><Icon n="check" /> {t('order.complete')}</> : sum.stationsTotal < 2 ? t('order.working') : `${sum.stationsDone} ${t('order.of')} ${sum.stationsTotal} ${t('order.stationsReady')}`}</div></div>
          <div className="flex shrink-0 items-center gap-2"><div className="text-right text-sm leading-tight text-ocean-ink2">{o.table_label && <div className="font-bold">{t('order.table')} {o.table_label}</div>}{clock(o.created_at)}<br /><b className={late ? 'late-min' : warn ? 'text-warnc' : ''}>{mins} min</b></div>
            <button className="btn-danger !min-h-[36px] !px-2" aria-label={t('order.cancel')} title={t('order.cancel')} onClick={() => { haptic.warn(); setAsk({ o, what: 'cancel' }); }}><Icon n="x" size={18} /></button></div></div>
        {items.length > 1 && <Progress value={doneItems} max={items.length} tone={sum.complete ? 'ok' : late || warn ? 'warn' : undefined} />}
        <div className="space-y-1">{progressByStation(items).map(p => ({ ...p, k: cooks.find(x => x.id === p.station_id) })).sort((a, b) => (a.k?.n ?? 99) - (b.k?.n ?? 99)).map(({ k, ...p }) => <div key={p.station_id ?? 'x'} className="cart cook-box" style={color.style(k)}>
          <div className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-1.5">{k && <span className="cook-mini">{k.n}</span>}<b className="min-w-0 truncate">{k?.name ?? t('stn.gone')}</b></span><span className={`chip shrink-0 !px-2 !py-0 ${p.done === p.total ? 'chip-ok' : ''}`}>{p.done === p.total ? <><Icon n="check" /> {t('order.done')}</> : `${p.done}/${p.total}`}</span></div>
          {items.filter(i => i.station_id === p.station_id).map(i => <div key={i.id} className={`flex items-start justify-between gap-2 text-[13.5px] leading-[1.45] ${i.removed_ingredient_ids.length || i.extra_ids.length ? 'pb-1 pt-0.5' : ''} ${i.status === 'done' ? 'opacity-60' : ''}`}><div className="tag-line flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5"><span><Portions n={i.qty} /><span className={i.status === 'done' ? 'line-through' : ''}>{dishName(i, c.menuById, lang)}</span></span><LabelTags of={i} byId={c.labelById} lang={lang} /></div>
            <span className="shrink-0 text-ocean-ink2">{i.status === 'done' ? <Icon n="check" /> : <Icon n="hourglass" size={14} />}</span></div>)}
        </div>)}</div>
        {o.status === 'complete' && <button className="btn-ok w-full" onClick={() => { haptic.success(); run(() => api.setOrderStatus(o.id, 'served')); }}><Icon n="menu" /> {t('order.served')}</button>}
        {o.status === 'open' && <button className="btn-ghost !min-h-[36px] w-full !py-0.5" onClick={() => setAsk({ o, what: 'close' })}><Icon n="check" /> {t('order.closeOpen')}</button>}
      </Card>; })}
  </div>
    {drop && <Confirm danger title={t('wait.dropAsk', { n: drop.number })} text={t('wait.dropText')} yes={t('wait.drop')} onClose={() => setDrop(null)} onYes={() => { outbox.drop(drop.key); setDrop(null); }} />}
    {ask?.what === 'cancel' && <Confirm danger title={t('order.cancelAsk', { n: ask.o.number })} text={t('order.cancelText')} yes={t('order.cancel')} onClose={() => setAsk(null)} onYes={() => run(() => api.setOrderStatus(ask.o.id, 'cancelled')).then(() => setAsk(null))} />}
    {ask?.what === 'close' && <Confirm title={t('order.closeAsk', { n: ask.o.number })} text={t('order.closeText')} yes={t('order.closeYes')} onClose={() => setAsk(null)} onYes={() => { closedByHand.add(ask.o.id); return run(() => api.finishOrder(ask.o.id)).then(() => setAsk(null)); }} />}
  </div>;
}
