import { Icon, api, Card, orderSummary, pick, progressByStation, useI18n, useToast, type OrdersData, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Casier: vede fiecare comandă și unde e gata / nu e gata mâncarea, pe stații. */
export function OrdersScreen({ c, data }: { c: Cat; data: OrdersData }) {
  const { t, lang } = useI18n(); const toast = useToast();
  if (!data.orders.length) return <Card className="mx-auto mt-10 max-w-md p-10 text-center text-xl text-ocean-ink2"><Icon n="waves" /> {t('order.noOrders')}</Card>;
  const run = async (f: () => Promise<void>) => { try { await f(); } catch (e: any) { toast(e.message, 'warn'); } };
  return <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))' }}>
    {data.orders.map(o => { const items = data.items.filter(i => i.order_id === o.id); const sum = orderSummary(items);
      return <Card key={o.id} className="space-y-2 p-4">
        <div className="flex items-center justify-between"><div className="text-4xl font-extrabold text-ocean-700">#{o.number}</div>
          <div className="text-right">{o.table_label && <div className="font-bold">{t('order.table')} {o.table_label}</div>}<div className="text-sm text-ocean-ink2">{new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div></div></div>
        <div className={`chip ${sum.complete ? 'chip-ok' : 'chip-warn'}`}>{sum.complete ? <><Icon n="check" /> {t('order.complete')}</> : `${sum.stationsWorking} ${t('order.of')} ${sum.stationsTotal} ${t('order.stations')} ${t('order.working')}`}</div>
        <div className="space-y-1">{progressByStation(items).map(p => <div key={p.station_id ?? 'x'} className="rounded-xl p-2" style={{ background: 'rgba(255,255,255,.55)' }}>
          <div className="flex items-center justify-between"><b>{c.cat.stations.find(s => s.id === p.station_id)?.name ?? '—'}</b><span className={`chip ${p.done === p.total ? 'chip-ok' : 'chip-warn'}`}>{p.done === p.total ? <><Icon n="check" /> {t('order.done')}</> : `${p.done}/${p.total}`}</span></div>
          {items.filter(i => i.station_id === p.station_id).map(i => <div key={i.id} className={`flex justify-between text-sm ${i.status === 'done' ? 'text-ocean-ink2 line-through' : ''}`}><span>{i.qty}× {pick(c.menuById.get(i.menu_item_id)?.names, lang)}</span><span>{i.status === 'done' ? <Icon n="check" /> : '…'}</span></div>)}
        </div>)}</div>
        <div className="flex gap-2">
          {o.status === 'complete' && <button className="btn-ok flex-1" onClick={() => run(() => api.setOrderStatus(o.id, 'served'))}><Icon n="menu" /> {t('order.markServed')}</button>}
          <button className="btn-danger" onClick={() => { if (confirm(t('order.cancel') + '?')) run(() => api.setOrderStatus(o.id, 'cancelled')); }}><Icon n="x" /></button>
        </div></Card>; })}
  </div>;
}
