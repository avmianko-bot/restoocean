import { useState } from 'react';
import { Icon, api, Card, Segmented, orderSummary, pick, progressByStation, useI18n, useNow, useToast, type OrdersData, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Casier: vede fiecare comandă și unde e gata / nu e gata mâncarea, pe stații. */
export function OrdersScreen({ c, data }: { c: Cat; data: OrdersData }) {
  const { t, lang } = useI18n(); const toast = useToast(); const now = useNow(); const [flt, setFlt] = useState<'all' | 'work' | 'ready'>('all');
  if (!data.orders.length) return <Card className="mx-auto mt-10 max-w-md p-10 text-center text-xl text-ocean-ink2"><Icon n="waves" /> {t('order.noOrders')}</Card>;
  const run = async (f: () => Promise<void>) => { try { await f(); } catch (e: any) { toast(e.message, 'warn'); } };
  const rows = [...data.orders].sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at)).filter(o => flt === 'all' || (flt === 'ready') === orderSummary(data.items.filter(i => i.order_id === o.id)).complete);
  const nReady = data.orders.filter(o => orderSummary(data.items.filter(i => i.order_id === o.id)).complete).length;
  const clock = (iso: string) => new Date(iso).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false });
  return <div className="space-y-3"><Segmented<'all' | 'work' | 'ready'> value={flt} onChange={setFlt} options={[{ id: 'all', label: `${t('common.all')} · ${data.orders.length}` }, { id: 'work', label: `${t('order.working')} · ${data.orders.length - nReady}` }, { id: 'ready', label: `${t('order.toServe')} · ${nReady}` }]} />
    {!rows.length && <Card className="mx-auto mt-6 max-w-md p-8 text-center text-ocean-ink2">{t('common.none')}</Card>}
    <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))' }}>
    {rows.map(o => { const items = data.items.filter(i => i.order_id === o.id); const sum = orderSummary(items);
      const mins = Math.max(0, Math.floor((now - +new Date(o.created_at)) / 60000)); const late = !sum.complete && mins >= 20, warn = !sum.complete && mins >= 10;
      return <Card key={o.id} className={`space-y-2 p-4 ${sum.complete ? 'ring-2 ring-teal-400' : late ? 'ring-2 ring-pink-300' : ''}`}>
        <div className="flex items-center justify-between"><div className="text-4xl font-extrabold text-ocean-700">#{o.number}</div>
          <div className="text-right">{o.table_label && <div className="font-bold">{t('order.table')} {o.table_label}</div>}<div className="text-sm text-ocean-ink2">{clock(o.created_at)} · <b className={late ? 'text-pink-700' : warn ? 'text-amber-700' : ''}>{mins} min</b></div></div></div>
        <div className={`chip ${sum.complete ? 'chip-ok' : 'chip-warn'}`}>{sum.complete ? <><Icon n="check" /> {t('order.complete')}</> : `${sum.stationsWorking} ${t('order.of')} ${sum.stationsTotal} ${t('order.stations')} ${t('order.working')}`}</div>
        <div className="space-y-1">{progressByStation(items).map(p => <div key={p.station_id ?? 'x'} className="rounded-xl p-2" style={{ background: 'rgba(255,255,255,.55)' }}>
          <div className="flex items-center justify-between"><b>{c.cat.stations.find(s => s.id === p.station_id)?.name ?? '—'}</b><span className={`chip ${p.done === p.total ? 'chip-ok' : 'chip-warn'}`}>{p.done === p.total ? <><Icon n="check" /> {t('order.done')}</> : `${p.done}/${p.total}`}</span></div>
          {items.filter(i => i.station_id === p.station_id).map(i => <div key={i.id} className={`flex justify-between text-sm ${i.status === 'done' ? 'text-ocean-ink2 line-through' : ''}`}><span>{i.qty}× {pick(c.menuById.get(i.menu_item_id)?.names, lang)}</span><span>{i.status === 'done' ? <Icon n="check" /> : '…'}</span></div>)}
        </div>)}</div>
        <div className="flex gap-2">
          {o.status === 'complete' && <button className="btn-ok flex-1" onClick={() => run(() => api.setOrderStatus(o.id, 'served'))}><Icon n="menu" /> {t('order.markServed')}</button>}
          <button className="btn-ghost !text-pink-800" onClick={() => { if (confirm(t('order.cancel') + ` #${o.number}?`)) run(() => api.setOrderStatus(o.id, 'cancelled')); }}><Icon n="x" /> {t('order.cancel')}</button>
        </div></Card>; })}
  </div></div>;
}
