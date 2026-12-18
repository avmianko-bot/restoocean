import { useState } from 'react';
import { api, LoginsManager, Card, Field, useI18n, useToast, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
export function StationsAdmin({ c }: { c: Cat }) {
  const { t } = useI18n(); const toast = useToast(); const [max, setMax] = useState(c.cat.restaurant?.order_number_max ?? 20);
  const run = (p: Promise<void>) => p.catch(e => toast(e.message, 'warn'));
  return <div className="space-y-4"><div className="h1">{t('con.stationsThresholds')}</div>
    <Card className="flex items-end gap-3 p-4"><Field label={t('con.maxNumber')}><input className="input !w-28" type="number" min={1} max={99} value={max} onChange={e => setMax(+e.target.value)} /></Field><button className="btn-primary" onClick={() => run(api.updateRestaurant({ order_number_max: max }).then(() => toast(t('common.save'), 'ok')))}>{t('common.save')}</button></Card>
    <LoginsManager stations={c.cat.stations} />
    {c.cat.stations.map(s => <Card key={s.id} className="space-y-3 p-4"><div className="h2">{s.name}</div>
      <Field label={`${t('con.maxVisible')}: ${s.max_visible_orders}`}><input type="range" min={3} max={9} value={s.max_visible_orders} onChange={e => run(api.patchStation(s.id, { max_visible_orders: +e.target.value }))} className="w-full" /></Field>
      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))' }}>{c.cat.menu.filter(m => m.station_id === s.id).map(m => { const st = c.cat.stock.find(x => x.menu_item_id === m.id); return st && <label key={m.id} className="flex items-center justify-between gap-2 rounded-xl p-2" style={{ background: 'rgba(255,255,255,.55)' }}><span className="truncate font-semibold">{m.names.ro}</span><span className="text-sm">{t('stock.threshold')}<input className="input !ml-2 !inline-block !w-16" type="number" min={0} value={st.low_threshold} onChange={e => run(api.patchStock(m.id, { low_threshold: +e.target.value }))} /></span></label>; })}</div></Card>)}</div>;
}
