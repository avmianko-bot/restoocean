import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { History, Sigma } from 'lucide-react';
import { Icon, useIsPhone, usePortrait, addedLater, Card, EmptyState, LabelTags, Modal, OrderItemLine, TakeawayTag, Timer, dishName, haptic, markDone, NO_OWN_TIME, sound, stationQueue, timerValue, totalOf, useI18n, useNow, useSettings, useToast, waitOf, withLimit, type Device, type OrderItem, type OrdersData, type Station, type useCatalog } from '@ro/core';

type Cat = ReturnType<typeof useCatalog>;
const clock = (ms: number) => new Date(ms).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false });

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

export function OrdersScreen({ device, station, c, data, fresh, onTouch }: { device: Device; station?: Station; c: Cat; data: OrdersData; /** comenzile neatinse încă: sună până le atinge bucătarul */ fresh: ReadonlySet<string>; onTouch: (id: string) => void }) {
  const { t, lang } = useI18n(); const st = useSettings(); const now = useNow(); const toast = useToast(); const phone = useIsPhone(); const portrait = usePortrait(); const [panel, setPanel] = useState<'total' | 'recent' | null>(null);
  const limits = c.cat.restaurant; const own = (i: OrderItem) => i.target_seconds !== NO_OWN_TIME && timerValue(i, now).overdue;   // timpul ales chiar pentru produsul acesta a trecut
  const max = station?.max_visible_orders ?? 9;
  const { visible, waiting } = stationQueue(data.orders, data.items, device.station_id!, max);
  const alerted = useRef<Set<string>>(new Set()); const seen = useRef<string | null>(null);   // comanda care tocmai a fost văzută: atingerea care oprește soneria nu bifează și un produs, dacă nu a fost chiar pe bifa lui
  useEffect(() => { // o singură notificare, cu toate comenzile întârziate acum, ca să nu acopere ecranul
    const late = visible.filter(v => { const red = waitOf(v.order, v.items, now, limits).late; return v.items.filter(i => i.status === 'pending' && (red || own(i)) && !alerted.current.has(i.id) && alerted.current.add(i.id)).length; });
    if (late.length) { sound.alert(); toast(`${late.map(v => `#${v.order.number}`).join(', ')} · ${t('order.overdue')}`, 'warn', { tag: 'late' }); }
  }, [now]); // eslint-disable-line

  /** „Gata” pentru produsele alese. Comanda terminată dispare de pe ecran, așa că o apăsare din greșeală se anulează din notificare. */
  async function done(ids: string[], v: boolean, number: number) {
    if (v) haptic.success(); else haptic.tap();
    try { await markDone(ids, v); if (!v) return toast.dismiss('done'); sound.done(); toast(`#${number} · ${t('order.done')}`, 'ok', { ms: 10000, tag: 'done', action: { label: t('common.undo'), run: () => done(ids, false, number) } }); }
    catch (e: any) { toast(e.message, 'warn'); }
  }
  const list = useSixOnScreen([data, c.cat, lang, portrait]);
  const mine = data.items.filter(i => i.station_id === device.station_id); const pending = mine.filter(i => i.status === 'pending'); const totals = totalOf(pending, c.menuById, lang);
  /** Terminate de bucătarul acesta și încă neservite: se pot aduce înapoi. Ultima terminată stă prima. */
  const recent = data.orders.map(order => ({ order, items: mine.filter(i => i.order_id === order.id) })).filter(x => x.items.length && x.items.every(i => i.status === 'done')).map(x => ({ ...x, at: Math.max(...x.items.map(i => +new Date(i.done_at ?? 0))) })).sort((a, b) => b.at - a.at).slice(0, 12);
  const back = (x: (typeof recent)[number]) => { setPanel(null); done(x.items.map(i => i.id), false, x.order.number).then(() => toast(t('order.broughtBack', { n: x.order.number }), 'ok', { tag: 'done' })); };
  const recentButton = <button className="btn-ghost shrink-0 !min-h-[40px] !px-3" onClick={() => setPanel('recent')}><History size={18} strokeWidth={1.9} /> {t('order.recent')}</button>;
  const panels = <>
    {panel === 'recent' && <Modal title={t('order.recent')} onClose={() => setPanel(null)}><div className="space-y-2"><div className="text-ocean-ink2">{t(recent.length ? 'order.recentHint' : 'order.recentNone')}</div>
      {recent.map(x => <div key={x.order.id} className="flex items-center gap-3 rounded-xl px-3 py-2 surface"><div className="num text-3xl text-ocean-700">#{x.order.number}</div>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-3 gap-y-1">{x.items.map(i => <span key={i.id} className="flex flex-wrap items-center gap-1.5 font-semibold">{i.qty}× {dishName(i, c.menuById, lang)}<LabelTags of={i} byId={c.labelById} lang={lang} /></span>)}</div>{x.at > 0 && <div className="text-sm text-ocean-ink2">{clock(x.at)}</div>}</div>
        <button className="btn-primary shrink-0" onClick={() => back(x)}><Icon n="undo" /> {t('order.bringBack')}</button></div>)}</div></Modal>}
    {panel === 'total' && <Modal title={t('order.total')} onClose={() => setPanel(null)}><div className="space-y-1.5">{totals.map(x => <div key={x.key} className="flex items-center gap-3 rounded-xl px-3 py-2 text-xl font-bold surface"><span className="min-w-[2.6em] rounded-xl bg-ocean-500 px-2 py-0.5 text-center text-white">{x.qty}×</span><span className="min-w-0 flex-1 break-words">{x.name}</span></div>)}</div></Modal>}
  </>;
  if (!visible.length) return <div className="flex h-full items-center justify-center"><EmptyState icon={<Icon n="waves" size={38} />} title={t('order.noOrders')} hint={t('order.noOrdersKitchen')}>{recent.length > 0 && recentButton}</EmptyState>{panels}</div>;
  const strip = st.showTotal && new Set(pending.map(i => i.order_id)).size > 1;   // la o singură comandă totalul ar repeta ce scrie pe ea
  return <div className="flex h-full flex-col gap-2">
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {waiting > 0 && <div className="chip chip-warn">+{waiting} {t('order.waiting')}</div>}
      {strip ? <button className="total-strip" aria-label={t('order.total')} title={t('order.total')} onClick={() => setPanel('total')}><Sigma size={18} strokeWidth={2.4} className="shrink-0 text-ocean-700" />{totals.map(x => <span key={x.key}><b>{x.qty}×</b> {x.name}</span>)}</button> : <span className="flex-1" />}
      {recentButton}</div>
    {panels}
    <div ref={list} className="relative min-h-0 flex-1 overflow-auto"><div className="grid gap-[.7em] p-[3px]" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${portrait || phone ? 'max(270px, 40%)' : 'max(205px, 30%)'}, 1fr))` }}>
      {visible.map(({ order, items }, idx) => {
        const others = data.items.filter(i => i.order_id === order.id && i.station_id !== device.station_id);
        const byStation = new Map<string | null, typeof others>(); others.forEach(i => byStation.set(i.station_id, [...(byStation.get(i.station_id) ?? []), i]));
        const allMineDone = items.every(i => i.status === 'done');
        const pendingIds = items.filter(i => i.status === 'pending').map(i => i.id);
        const isNew = fresh.has(order.id); const age = waitOf(order, items, now, limits); const { mins, warn } = age; const late = age.late || items.some(i => i.status === 'pending' && own(i));
        const first = items.filter(i => !addedLater(order, i)); const head = first.every(i => i.timer_mode === first[0].timer_mode && i.target_seconds === first[0].target_seconds) ? first : [];   // același timp la toate: un singur cronometru, sus; cele adăugate mai târziu îl au pe al lor, pe rând
        return <Card key={order.id} style={{ animationDelay: `${Math.min(idx, 6) * 45}ms` }} className={`card-in flex flex-col gap-[.45em] p-[.65em] ${isNew ? 'st-new' : late ? 'st-late' : ''}`} onPointerDown={() => { seen.current = isNew ? order.id : null; onTouch(order.id); }}>
          <div className="flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-[.6em]"><div className="num text-[2.6em] text-ocean-700">#{order.number}</div>
              <div className="min-w-0 text-[max(12px,.85em)] leading-tight text-ocean-ink2">{order.table_label && <b>{t('order.table')} {order.table_label} · </b>}{clock(+new Date(order.created_at))}<br />
                <b className={isNew ? 'animate-pulse text-good' : late ? 'text-bad' : warn ? 'text-warnc' : 'text-good'}>{isNew ? t('order.newTap') : `${mins} min`}</b></div></div>
            {head.length > 0 && <div className="shrink-0"><Timer item={withLimit(head.find(i => i.status === 'pending') ?? head[0], limits)} now={now} /></div>}</div>
          {order.takeaway && <TakeawayTag className="w-full justify-center !text-[1em]" />}
          <div className="space-y-[.3em]">{items.map(i => { const timer = !head.includes(i) && <Timer item={withLimit(i, limits)} now={now} />; const later = addedLater(order, i) && i.status === 'pending'; const box = `block w-full rounded-xl px-[.6em] py-[.3em] text-left surface ${i.status === 'done' ? 'opacity-50' : ''}`;
            return items.length === 1 ? <div key={i.id} className={box}><OrderItemLine oi={i} lk={c} lang={lang} later={later} timer={timer} /></div>
              : <button key={i.id} className={`${box} transition active:scale-[.98]`} aria-label="done" onClick={e => { if (seen.current === order.id && !(e.target as Element).closest('.btn-ok')) return; done([i.id], i.status !== 'done', order.number); }}>   {/* tot rândul se poate atinge, nu doar bifa */}
                <OrderItemLine oi={i} lk={c} lang={lang} later={later} timer={timer} right={<span className={`${i.status === 'done' ? 'btn-ghost' : 'btn-ok'} !min-h-0 !rounded-[.7em] !px-[.65em] !py-[.35em]`}><Icon n={i.status === 'done' ? 'undo' : 'check'} /></span>} /></button>; })}</div>
          {byStation.size > 0 && <div className="space-y-[.2em] pt-[.2em] text-[max(12px,.88em)]" style={{ borderTop: '1px solid var(--glass-border)' }}>
            <div className="section-label pt-[.3em] !text-[.85em]">{t('order.others')}</div>
            {[...byStation].map(([sid, list]) => { const ok = list.every(i => i.status === 'done'); return <div key={sid ?? 'x'} className="flex items-center justify-between gap-2"><span className="min-w-0 truncate text-ocean-ink2"><b className="text-ocean-ink">{c.cat.stations.find(x => x.id === sid)?.name ?? t('stn.gone')}</b> · {list.map(i => dishName(i, c.menuById, lang)).join(', ')}</span>
              <span className={`chip shrink-0 !py-0 !text-[1em] ${ok ? 'chip-ok' : 'chip-warn'}`}>{ok ? <><Icon n="check" /> {t('order.done')}</> : t('order.working')}</span></div>; })}</div>}
          {allMineDone ? <button className="btn-ghost mt-auto !min-h-[2.9em]" onClick={() => done(items.map(i => i.id), false, order.number)}><Icon n="undo" /> {t('order.undo')}</button>
            : <button className="btn-ok mt-auto !min-h-[2.7em] !py-0 !text-[1.1em]" onClick={() => done(pendingIds, true, order.number)}><Icon n="check" /> {pendingIds.length > 1 ? t('order.markAll') : t('order.markDone')}</button>}
        </Card>;
      })}
    </div></div></div>;
}
