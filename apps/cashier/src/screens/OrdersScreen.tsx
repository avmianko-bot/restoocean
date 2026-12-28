import { useState } from 'react';
import { Icon, api, Card, Confirm, EmptyState, Progress, Segmented, haptic, orderSummary, pick, progressByStation, useI18n, useNow, useToast, type Order, type OrdersData, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Comenzi închise de aici cu „E deja servită”: pentru ele nu mai anunțăm „gata de servit”. */
export const closedByHand = new Set<string>();
/** Casier: vede fiecare comandă și unde e gata / nu e gata mâncarea, pe bucătari. O poate închide și când bucătarul a uitat să apese „Gata”. */
export function OrdersScreen({ c, data }: { c: Cat; data: OrdersData }) {
  const { t, lang } = useI18n(); const toast = useToast(); const now = useNow(); const [flt, setFlt] = useState<'all' | 'work' | 'ready'>('all');
  const [ask, setAsk] = useState<{ o: Order; what: 'cancel' | 'close' } | null>(null);
  if (!data.orders.length) return <div className="pt-10"><EmptyState icon={<Icon n="waves" size={38} />} title={t('order.noOrders')} hint={t('order.noOrdersHint')} /></div>;
  const run = async (f: () => Promise<void>) => { try { await f(); } catch (e: any) { toast(e.message, 'warn'); } };
  const rows = [...data.orders].sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at)).filter(o => flt === 'all' || (flt === 'ready') === orderSummary(data.items.filter(i => i.order_id === o.id)).complete);
  const nReady = data.orders.filter(o => orderSummary(data.items.filter(i => i.order_id === o.id)).complete).length;
  const clock = (iso: string) => new Date(iso).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false });
  return <div className="space-y-3"><Segmented<'all' | 'work' | 'ready'> value={flt} onChange={setFlt} options={[{ id: 'all', label: `${t('common.all')} · ${data.orders.length}` }, { id: 'work', label: `${t('order.working')} · ${data.orders.length - nReady}` }, { id: 'ready', label: `${t('order.toServe')} · ${nReady}` }]} />
    {!rows.length && <EmptyState icon={<Icon n="check" size={38} />} title={t('common.none')} />}
    <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))' }}>
    {rows.map((o, idx) => { const items = data.items.filter(i => i.order_id === o.id); const sum = orderSummary(items); const doneItems = items.filter(i => i.status === 'done').length;
      const mins = Math.max(0, Math.floor((now - +new Date(o.created_at)) / 60000)); const late = !sum.complete && mins >= 20, warn = !sum.complete && mins >= 10;
      return <Card key={o.id} style={{ animationDelay: `${Math.min(idx, 8) * 40}ms` }} className={`card-in space-y-2 p-4 ${sum.complete ? 'st-ready' : late ? 'st-late' : ''}`}>
        <div className="flex items-center justify-between"><div className="num text-5xl text-ocean-700">#{o.number}</div>
          <div className="text-right">{o.table_label && <div className="font-bold">{t('order.table')} {o.table_label}</div>}<div className="text-sm text-ocean-ink2">{clock(o.created_at)} · <b className={late ? 'text-bad' : warn ? 'text-warnc' : ''}>{mins} min</b></div></div></div>
        <div className="space-y-2"><div className="flex items-center justify-between gap-2"><div className={`chip ${sum.complete ? 'chip-ok' : late ? 'chip-bad' : 'chip-warn'}`}>{sum.complete ? <><Icon n="check" /> {t('order.complete')}</> : sum.stationsTotal < 2 ? t('order.working') : `${sum.stationsDone} ${t('order.of')} ${sum.stationsTotal} ${t('order.stationsReady')}`}</div>
          <button className="btn-danger !min-h-[40px] !px-2.5" aria-label={t('order.cancel')} title={t('order.cancel')} onClick={() => { haptic.warn(); setAsk({ o, what: 'cancel' }); }}><Icon n="x" size={18} /></button></div>
          <Progress value={doneItems} max={items.length} tone={sum.complete ? 'ok' : late ? 'late' : warn ? 'warn' : undefined} /></div>
        <div className="space-y-1">{progressByStation(items).map(p => <div key={p.station_id ?? 'x'} className="rounded-xl p-2 surface">
          <div className="flex items-center justify-between"><b>{c.cat.stations.find(s => s.id === p.station_id)?.name ?? t('stn.gone')}</b><span className={`chip ${p.done === p.total ? 'chip-ok' : 'chip-warn'}`}>{p.done === p.total ? <><Icon n="check" /> {t('order.done')}</> : `${p.done}/${p.total}`}</span></div>
          {items.filter(i => i.station_id === p.station_id).map(i => <div key={i.id} className={`flex justify-between text-sm ${i.status === 'done' ? 'text-ocean-ink2 line-through' : ''}`}><span>{i.qty}× {pick(c.menuById.get(i.menu_item_id)?.names, lang)}</span><span className="text-ocean-ink2">{i.status === 'done' ? <Icon n="check" /> : <Icon n="hourglass" size={14} />}</span></div>)}
        </div>)}</div>
        {o.status === 'complete' && <button className="btn-ok btn-lg w-full" onClick={() => { haptic.success(); run(() => api.setOrderStatus(o.id, 'served')); }}><Icon n="menu" /> {t('order.served')}</button>}
        {o.status === 'open' && <button className="btn-ghost w-full" onClick={() => setAsk({ o, what: 'close' })}><Icon n="check" /> {t('order.closeOpen')}</button>}
      </Card>; })}
  </div>
    {ask?.what === 'cancel' && <Confirm danger title={t('order.cancelAsk', { n: ask.o.number })} text={t('order.cancelText')} yes={t('order.cancel')} onClose={() => setAsk(null)} onYes={() => run(() => api.setOrderStatus(ask.o.id, 'cancelled')).then(() => setAsk(null))} />}
    {ask?.what === 'close' && <Confirm title={t('order.closeAsk', { n: ask.o.number })} text={t('order.closeText')} yes={t('order.closeYes')} onClose={() => setAsk(null)} onYes={() => { closedByHand.add(ask.o.id); return run(() => api.finishOrder(ask.o.id)).then(() => setAsk(null)); }} />}
  </div>;
}
