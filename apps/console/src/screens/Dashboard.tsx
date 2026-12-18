import { Icon, Card, orderSummary, pick, stockLevel, useI18n, type OrdersData, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
export function Dashboard({ c, orders }: { c: Cat; orders?: OrdersData }) {
  const { t, lang } = useI18n();
  const low = c.cat.stock.filter(s => stockLevel(s) !== 'ok');
  const stat = (v: number | string, l: string) => <Card className="p-5 text-center"><div className="text-4xl font-extrabold text-ocean-700">{v}</div><div className="text-ocean-ink2">{l}</div></Card>;
  const devices = c.cat.devices.filter(d => d.role !== 'admin');
  return <div className="space-y-4"><div className="h1">{c.cat.restaurant?.name} · {t('nav.dashboard')}</div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{stat(orders?.orders.length ?? 0, t('nav.orders'))}{stat(orders?.orders.filter(o => o.status === 'complete').length ?? 0, t('order.complete'))}{stat(low.length, t('stock.low'))}{stat(devices.length, t('upd.devices'))}</div>
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <Card className="space-y-2 p-4"><div className="h2">{t('nav.activity')}</div>{orders?.orders.map(o => { const s = orderSummary(orders.items.filter(i => i.order_id === o.id)); return <div key={o.id} className="flex justify-between rounded-xl p-2" style={{ background: 'rgba(255,255,255,.55)' }}><b>#{o.number} {o.table_label && `· ${o.table_label}`}</b><span className={`chip ${s.complete ? 'chip-ok' : 'chip-warn'}`}>{s.stationsDone}/{s.stationsTotal}</span></div>; })}{!orders?.orders.length && t('order.noOrders')}</Card>
      <Card className="space-y-2 p-4"><div className="h2">{t('upd.devices')}</div>{devices.map(d => { const on = Date.now() - +new Date(d.last_seen) < 120000; return <div key={d.id} className="flex items-center justify-between rounded-xl p-2" style={{ background: 'rgba(255,255,255,.55)' }}><span><b>{d.name ?? d.id.slice(0, 6)}</b> · {d.role} · {d.lang} · v{d.app_version ?? '?'}</span><span className={`chip ${on ? 'chip-ok' : 'chip-warn'}`}>{on ? t('dev.online') : t('dev.offline')}</span></div>; })}</Card>
      {low.length > 0 && <Card className="md:col-span-2 space-y-2 p-4"><div className="h2"><Icon n="warn" /> {t('stock.low')}</div><div className="flex flex-wrap gap-2">{low.map(s => <span key={s.menu_item_id} className="chip chip-warn">{pick(c.menuById.get(s.menu_item_id)?.names, lang)}: {s.qty}</span>)}</div></Card>}
    </div></div>;
}
