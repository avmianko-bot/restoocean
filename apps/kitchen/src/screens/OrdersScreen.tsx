import { useEffect, useLayoutEffect, useRef } from 'react';
import { Icon, useIsPhone, usePortrait, api, Card, EmptyState, OrderItemLine, Timer, haptic, pick, sound, stationQueue, timerValue, useI18n, useNow, useToast, type Device, type OrdersData, type Station, type useCatalog } from '@ro/core';

type Cat = ReturnType<typeof useCatalog>;

const SIZES = [1, .94, .88, .83, .78, .72];   // mărimile de scris încercate; mai mic nu s-ar mai citi de la distanță
/** Primele 6 comenzi încap pe ecran fără derulare (3 pe rând, iar pe vertical 2): când au multe produse sau tableta e mică, scrisul lor se micșorează, doar cât e nevoie. Pe telefon stau una sub alta, cu scrisul normal. */
function useSixOnScreen(deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current; const grid = box?.firstElementChild; if (!box || !grid) return;
    const fit = () => {
      const six = [...grid.children].slice(0, 6) as HTMLElement[]; const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      for (const k of cols > 1 ? SIZES : [1]) { box.style.fontSize = `${k}rem`; if (six.every(e => e.offsetTop + e.offsetHeight <= box.clientHeight)) break; }
    };
    fit(); const ro = new ResizeObserver(fit); ro.observe(box); return () => ro.disconnect();   // și când tableta se întoarce sau bara din stânga se strânge
  }, deps);
  return ref;
}

export function OrdersScreen({ device, station, c, data }: { device: Device; station?: Station; c: Cat; data: OrdersData }) {
  const { t, lang } = useI18n(); const now = useNow(); const toast = useToast(); const phone = useIsPhone(); const portrait = usePortrait();
  const max = station?.max_visible_orders ?? 9;
  const { visible, waiting } = stationQueue(data.orders, data.items, device.station_id!, max);
  const seen = useRef<Set<string> | null>(null); const alerted = useRef<Set<string>>(new Set());

  // sunet discret la comandă nouă pe stația asta + la depășirea timpului
  useEffect(() => {
    const ids = new Set(visible.map(v => v.order.id));
    if (seen.current) for (const id of ids) if (!seen.current.has(id)) { sound.newOrder(); break; }
    seen.current = ids;
  }, [visible.map(v => v.order.id).join(',')]); // eslint-disable-line
  useEffect(() => { // o singură notificare, cu toate comenzile întârziate acum, ca să nu acopere ecranul
    const late = visible.filter(v => v.items.filter(i => i.status === 'pending' && timerValue(i, now).overdue && !alerted.current.has(i.id) && alerted.current.add(i.id)).length);
    if (late.length) { sound.alert(); toast(`${late.map(v => `#${v.order.number}`).join(', ')} · ${t('order.overdue')}`, 'warn', { tag: 'late' }); }
  }, [now]); // eslint-disable-line

  /** „Gata” pentru produsele alese. Comanda terminată dispare de pe ecran, așa că o apăsare din greșeală se anulează din notificare. */
  async function done(ids: string[], v: boolean, number: number) {
    if (v) haptic.success(); else haptic.tap();
    try { await api.setItemsDone(ids, v); if (!v) return toast.dismiss('done'); sound.done(); toast(`#${number} · ${t('order.done')}`, 'ok', { ms: 10000, tag: 'done', action: { label: t('common.undo'), run: () => done(ids, false, number) } }); }
    catch (e: any) { toast(e.message, 'warn'); }
  }
  const list = useSixOnScreen([data, c.cat, lang, portrait]);
  if (!visible.length) return <div className="flex h-full items-center justify-center"><EmptyState icon={<Icon n="waves" size={38} />} title={t('order.noOrders')} hint={t('order.noOrdersKitchen')} /></div>;
  return <div className="flex h-full flex-col gap-2">
    {waiting > 0 && <div className="chip chip-warn self-start">+{waiting} {t('order.waiting')}</div>}
    <div ref={list} className="relative min-h-0 flex-1 overflow-auto"><div className="grid gap-[.7em] p-[3px]" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${portrait || phone ? 'max(270px, 40%)' : 'max(205px, 30%)'}, 1fr))` }}>
      {visible.map(({ order, items }, idx) => {
        const others = data.items.filter(i => i.order_id === order.id && i.station_id !== device.station_id);
        const byStation = new Map<string | null, typeof others>(); others.forEach(i => byStation.set(i.station_id, [...(byStation.get(i.station_id) ?? []), i]));
        const allMineDone = items.every(i => i.status === 'done');
        const pendingIds = items.filter(i => i.status === 'pending').map(i => i.id);
        const mins = Math.max(0, Math.floor((now - +new Date(order.created_at)) / 60000)); const isNew = now - +new Date(order.created_at) < 90000; const anyOver = items.some(i => i.status === 'pending' && timerValue(i, now).overdue); const late = anyOver || mins >= 20, warn = mins >= 10;
        const one = items.every(i => i.timer_mode === items[0].timer_mode && i.target_seconds === items[0].target_seconds);   // același timp la toate: un singur cronometru, sus
        return <Card key={order.id} style={{ animationDelay: `${Math.min(idx, 6) * 45}ms` }} className={`card-in flex flex-col gap-[.45em] p-[.65em] ${late ? 'st-late' : isNew ? 'st-new' : ''}`}>
          <div className="flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-[.6em]"><div className="num text-[2.6em] text-ocean-700">#{order.number}</div>
              <div className="min-w-0 text-[max(12px,.85em)] leading-tight text-ocean-ink2">{order.table_label && <b>{t('order.table')} {order.table_label} · </b>}{new Date(order.created_at).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false })}<br />
                <b className={late ? 'text-bad' : warn ? 'text-warnc' : `text-good ${isNew ? 'animate-pulse' : ''}`}>{isNew && !late ? t('order.new') : `${mins} min`}</b></div></div>
            {one && <div className="shrink-0"><Timer item={items.find(i => i.status === 'pending') ?? items[0]} now={now} /></div>}</div>
          <div className="space-y-[.3em]">{items.map(i => { const timer = !one && <Timer item={i} now={now} />; const box = `block w-full rounded-xl px-[.6em] py-[.3em] text-left surface ${i.status === 'done' ? 'opacity-50' : ''}`;
            return items.length === 1 ? <div key={i.id} className={box}><OrderItemLine oi={i} lk={c} lang={lang} right={timer} /></div>
              : <button key={i.id} className={`${box} transition active:scale-[.98]`} aria-label="done" onClick={() => done([i.id], i.status !== 'done', order.number)}>   {/* tot rândul se poate atinge, nu doar bifa */}
                <OrderItemLine oi={i} lk={c} lang={lang} right={<>{timer}<span className={`${i.status === 'done' ? 'btn-ghost' : 'btn-ok'} !min-h-0 !rounded-[.7em] !px-[.65em] !py-[.35em]`}><Icon n={i.status === 'done' ? 'undo' : 'check'} /></span></>} /></button>; })}</div>
          {byStation.size > 0 && <div className="space-y-[.2em] pt-[.2em] text-[max(12px,.88em)]" style={{ borderTop: '1px solid var(--glass-border)' }}>
            <div className="section-label pt-[.3em] !text-[.85em]">{t('order.others')}</div>
            {[...byStation].map(([sid, list]) => { const ok = list.every(i => i.status === 'done'); return <div key={sid ?? 'x'} className="flex items-center justify-between gap-2"><span className="min-w-0 truncate text-ocean-ink2"><b className="text-ocean-ink">{c.cat.stations.find(x => x.id === sid)?.name ?? t('stn.gone')}</b> · {list.map(i => pick(c.menuById.get(i.menu_item_id)?.names, lang)).join(', ')}</span>
              <span className={`chip shrink-0 !py-0 !text-[1em] ${ok ? 'chip-ok' : 'chip-warn'}`}>{ok ? <><Icon n="check" /> {t('order.done')}</> : t('order.working')}</span></div>; })}</div>}
          {allMineDone ? <button className="btn-ghost mt-auto !min-h-[2.9em]" onClick={() => done(items.map(i => i.id), false, order.number)}><Icon n="undo" /> {t('order.undo')}</button>
            : <button className="btn-ok mt-auto !min-h-[2.7em] !py-0 !text-[1.1em]" onClick={() => done(pendingIds, true, order.number)}><Icon n="check" /> {pendingIds.length > 1 ? t('order.markAll') : t('order.markDone')}</button>}
        </Card>;
      })}
    </div></div></div>;
}
