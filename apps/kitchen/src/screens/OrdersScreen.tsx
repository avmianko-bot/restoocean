import { useEffect, useRef } from 'react';
import { Icon, useIsPhone, api, Card, EmptyState, OrderItemLine, Progress, Timer, haptic, pick, sound, stationQueue, timerValue, useI18n, useNow, useToast, type Device, type OrdersData, type Station, type useCatalog } from '@ro/core';

type Cat = ReturnType<typeof useCatalog>;
export function OrdersScreen({ device, station, c, data }: { device: Device; station?: Station; c: Cat; data: OrdersData }) {
  const { t, lang } = useI18n(); const now = useNow(); const toast = useToast(); const phone = useIsPhone();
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

  /** „Gata” pentru produsele alese. Comanda terminată dispare de pe ecran, așa că o apăsare din greșeală se anulează din notificare. */
  async function done(ids: string[], v: boolean, number: number) {
    if (v) haptic.success(); else haptic.tap();
    try { await api.setItemsDone(ids, v); if (!v) return toast.dismiss('done'); sound.done(); toast(`#${number} · ${t('order.done')}`, 'ok', { ms: 10000, tag: 'done', action: { label: t('common.undo'), run: () => done(ids, false, number) } }); }
    catch (e: any) { toast(e.message, 'warn'); }
  }
  if (!visible.length) return <div className="flex h-full items-center justify-center"><EmptyState icon={<Icon n="waves" size={38} />} title={t('order.noOrders')} hint={t('order.noOrdersKitchen')} /></div>;
  const cols = phone ? 1 : visible.length <= 1 ? 1 : visible.length <= 4 ? 2 : 3;
  return <div className="flex h-full flex-col gap-2">
    {waiting > 0 && <div className="chip chip-warn self-start">+{waiting} {t('order.waiting')}</div>}
    <div className="min-h-0 flex-1 overflow-auto"><div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
      {visible.map(({ order, items }, idx) => {
        const others = data.items.filter(i => i.order_id === order.id && i.station_id !== device.station_id);
        const byStation = new Map<string | null, typeof others>(); others.forEach(i => byStation.set(i.station_id, [...(byStation.get(i.station_id) ?? []), i]));
        const allMineDone = items.every(i => i.status === 'done');
        const pendingIds = items.filter(i => i.status === 'pending').map(i => i.id);
        const mins = Math.max(0, Math.floor((now - +new Date(order.created_at)) / 60000)); const isNew = now - +new Date(order.created_at) < 90000; const anyOver = items.some(i => i.status === 'pending' && timerValue(i, now).overdue); const late = anyOver || mins >= 20, warn = mins >= 10; const doneMine = items.length - pendingIds.length;
        return <Card key={order.id} style={{ animationDelay: `${Math.min(idx, 6) * 45}ms` }} className={`card-in flex flex-col gap-2 p-3 ${late ? 'st-late' : isNew ? 'st-new' : ''}`}>
          <div className="flex items-start justify-between gap-2"><div className="flex items-center gap-2"><div className="num text-6xl text-ocean-700">#{order.number}</div>{isNew && <span className="chip chip-ok animate-pulse !font-extrabold">{t('order.new')}</span>}</div>
            <div className="text-right text-ocean-ink2">{order.table_label && <div className="text-xl font-bold">{t('order.table')} {order.table_label}</div>}
              <div className="text-sm">{new Date(order.created_at).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false })} · <b className={late ? 'text-bad' : warn ? 'text-warnc' : 'text-good'}>{mins} min</b></div></div></div>
          {items.length > 1 && <div className="flex items-center gap-2"><div className="flex-1"><Progress value={doneMine} max={items.length} tone={allMineDone ? 'ok' : late ? 'late' : warn ? 'warn' : undefined} /></div><span className="text-xs font-bold text-ocean-ink2">{doneMine}/{items.length}</span></div>}
          <div className="space-y-2">{items.map(i => <div key={i.id} className={`rounded-xl p-2 ${i.status === 'done' ? 'opacity-50' : ''} surface`}>
            <OrderItemLine oi={i} lk={c} lang={lang} right={<div className="flex shrink-0 items-center gap-2"><Timer item={i} now={now} big />{items.length > 1 && <button className={i.status === 'done' ? 'btn-ghost !min-h-[44px] !px-3' : 'btn-ok !min-h-[44px] !px-4'} aria-label="done" onClick={() => done([i.id], i.status !== 'done', order.number)}><Icon n={i.status === 'done' ? 'undo' : 'check'} /></button>}</div>} /></div>)}</div>
          {byStation.size > 0 && <div className="space-y-1 pt-1 text-sm" style={{ borderTop: '1px solid var(--glass-border)' }}>
            <div className="section-label pt-1">{t('order.others')}</div>
            {[...byStation].map(([sid, list]) => { const ok = list.every(i => i.status === 'done'); return <div key={sid ?? 'x'} className="flex items-center justify-between gap-2"><span className="min-w-0 truncate text-ocean-ink2"><b className="text-ocean-ink">{c.cat.stations.find(x => x.id === sid)?.name ?? t('stn.gone')}</b> · {list.map(i => pick(c.menuById.get(i.menu_item_id)?.names, lang)).join(', ')}</span>
              <span className={`chip shrink-0 ${ok ? 'chip-ok' : 'chip-warn'}`}>{ok ? <><Icon n="check" /> {t('order.done')}</> : t('order.working')}</span></div>; })}</div>}
          {allMineDone ? <button className="btn-ghost mt-auto" onClick={() => done(items.map(i => i.id), false, order.number)}><Icon n="undo" /> {t('order.undo')}</button>
            : <button className="btn-ok btn-lg mt-auto !min-h-[64px] !text-xl" onClick={() => done(pendingIds, true, order.number)}><Icon n="check" /> {pendingIds.length > 1 ? t('order.markAll') : t('order.markDone')}</button>}
        </Card>;
      })}
    </div></div></div>;
}
