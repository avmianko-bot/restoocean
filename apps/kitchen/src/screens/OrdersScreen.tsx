import { useEffect, useRef } from 'react';
import { Icon, useIsPhone, api, Card, OrderItemLine, Timer, pick, sound, stationQueue, timerValue, useI18n, useNow, useSettings, useToast, type Device, type OrdersData, type Station, type useCatalog } from '@ro/core';

type Cat = ReturnType<typeof useCatalog>;
export function OrdersScreen({ device, station, c, data }: { device: Device; station?: Station; c: Cat; data: OrdersData }) {
  const { t, lang } = useI18n(); const s = useSettings(); const now = useNow(); const toast = useToast(); const phone = useIsPhone();
  const max = station?.max_visible_orders ?? 9;
  const { visible, waiting } = stationQueue(data.orders, data.items, device.station_id!, max);
  const seen = useRef<Set<string> | null>(null); const alerted = useRef<Set<string>>(new Set());

  // sunet discret la comandă nouă pe stația asta + la depășirea timpului
  useEffect(() => {
    const ids = new Set(visible.map(v => v.order.id));
    if (seen.current) for (const id of ids) if (!seen.current.has(id)) { sound.newOrder(); break; }
    seen.current = ids;
  }, [visible.map(v => v.order.id).join(',')]); // eslint-disable-line
  useEffect(() => {
    for (const v of visible) for (const i of v.items) if (i.status === 'pending' && timerValue(i, now).overdue && !alerted.current.has(i.id)) {
      alerted.current.add(i.id); sound.alert(); toast(`#${v.order.number} · ${pick(c.menuById.get(i.menu_item_id)?.names, lang)} — ${t('order.overdue')}`, 'warn');
    }
  }, [now]); // eslint-disable-line

  async function done(ids: string[], v: boolean) { try { await Promise.all(ids.map(id => api.setItemDone(id, v))); if (v) sound.done(); } catch (e: any) { toast(e.message, 'warn'); } }
  if (!visible.length) return <div className="flex h-full items-center justify-center"><Card className="p-10 text-center text-xl text-ocean-ink2"><Icon n="waves" /> {t('order.noOrders')}</Card></div>;
  const cols = phone ? 1 : visible.length <= 1 ? 1 : visible.length <= 4 ? 2 : 3;
  return <div className="flex h-full flex-col gap-2">
    {waiting > 0 && <div className="chip chip-warn self-start">+{waiting} {t('order.waiting')}</div>}
    <div className="grid min-h-0 flex-1 gap-3 overflow-auto" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, gridAutoRows: 'minmax(min-content, 1fr)' }}>
      {visible.map(({ order, items }) => {
        const others = data.items.filter(i => i.order_id === order.id && i.station_id !== device.station_id);
        const byStation = new Map<string | null, typeof others>(); others.forEach(i => byStation.set(i.station_id, [...(byStation.get(i.station_id) ?? []), i]));
        const allMineDone = items.every(i => i.status === 'done');
        const pendingIds = items.filter(i => i.status === 'pending').map(i => i.id);
        return <Card key={order.id} className="flex flex-col gap-2 p-3">
          <div className="flex items-center justify-between"><div className="text-5xl font-extrabold text-ocean-700">#{order.number}</div>
            <div className="text-right text-ocean-ink2">{order.table_label && <div className="text-lg font-bold">{t('order.table')} {order.table_label}</div>}{order.waiter_name && <div className="text-sm">{order.waiter_name}</div>}</div></div>
          <div className="flex-1 space-y-2">{items.map(i => <div key={i.id} className={`rounded-xl p-2 ${i.status === 'done' ? 'opacity-50' : ''}`} style={{ background: 'rgba(255,255,255,.55)' }}>
            <OrderItemLine oi={i} lk={c} lang={lang} showPhoto={s.showPhotos} showIngredients={s.showIngredients} asList={s.ingredientsAs === 'list'} right={<Timer item={i} now={now} big />} /></div>)}</div>
          {byStation.size > 0 && <div className="rounded-xl p-2 text-sm" style={{ background: 'rgba(14,165,233,.08)' }}>
            <div className="mb-1 font-semibold text-ocean-ink2">{t('order.others')}</div>
            {[...byStation].map(([sid, list]) => <div key={sid ?? 'x'} className="flex items-center justify-between gap-2"><span className="truncate"><b>{c.cat.stations.find(x => x.id === sid)?.name ?? '—'}:</b> {list.map(i => pick(c.menuById.get(i.menu_item_id)?.names, lang)).join(', ')}</span>
              <span className={`chip ${list.every(i => i.status === 'done') ? 'chip-ok' : 'chip-warn'}`}>{list.every(i => i.status === 'done') ? <><Icon n="check" /> {t('order.done')}</> : t('order.working')}</span></div>)}</div>}
          {allMineDone ? <button className="btn-ghost" onClick={() => done(items.map(i => i.id), false)}><Icon n="undo" /> {t('order.undo')}</button>
            : <button className="btn-ok !min-h-[56px] !text-xl" onClick={() => done(pendingIds, true)}><Icon n="check" /> {t('order.markDone')}</button>}
        </Card>;
      })}
    </div></div>;
}
