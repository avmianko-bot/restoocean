import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChefHat, Check, History, Undo2 } from 'lucide-react';
import { useIsPhone, usePortrait, addedLater, Card, EmptyState, LabelTags, Minutes, Modal, OrderBand, OrderRow, Qty, Timer, dishName, haptic, markDone, NO_OWN_TIME, numberCooks, sound, stationQueue, timerValue, totalOf, useI18n, useServerNow, useSettings, useToast, waitOf, withLimit, type Device, type OrderItem, type OrdersData, type Station, type useCatalog } from '@ro/core';
import type { Fresh } from '../useFresh';
import type { Gone } from '../useGone';

type Cat = ReturnType<typeof useCatalog>;
const clock = (ms: number) => new Date(ms).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false });

const LIST = [1, .95, .9, .85, .8, .75, .7, .65, .6];   // cât se micșorează scrisul produselor la o comandă lungă; mai mic nu s-ar mai citi de la distanță
const CARD = { w: 380, h: 345 };   // cartela pentru care sunt gândite mărimile (6 comenzi pe o tabletă de 1280×800); pe alt ecran totul crește sau scade odată cu ea
/**
 * Cartele egale: 6 comenzi umplu exact ecranul (3 pe rând, iar pe vertical 2), fiecare cu cinci rânduri la aceeași înălțime. Banda, butonul și scrisul au aceeași mărime la toate;
 * doar într-o comandă cu mai multe produse sau etichete scrisul se micșorează, treaptă cu treaptă, cât să încapă. De la a șaptea comandă se derulează. Pe telefon stau una sub alta.
 */
function useCards(deps: unknown[], free: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current; const grid = box?.firstElementChild as HTMLElement | null; if (!box || !grid) return;
    const fit = () => {
      const cards = [...grid.children] as HTMLElement[]; const lists = cards.map(e => e.querySelector<HTMLElement>('[data-list]')!); lists.forEach(l => { l.style.fontSize = ''; });
      const { gridTemplateColumns, rowGap, paddingTop } = getComputedStyle(grid); const cols = gridTemplateColumns.split(' ').length; grid.classList.toggle('cards-free', free);
      grid.style.gridTemplateRows = ''; if (free) { box.style.fontSize = '1rem'; return; }
      const rows = cols > 2 ? 2 : 3; const room = Math.floor((box.clientHeight - 2 * parseFloat(paddingTop) - (rows - 1) * parseFloat(rowGap)) / rows);
      box.style.fontSize = `${Math.min(1.6, Math.max(.6, Math.min(room / CARD.h, cards[0].offsetWidth / CARD.w))).toFixed(3)}rem`;
      grid.classList.add('cards-measure'); const high = cards.map((c, i) => { for (const k of LIST) { lists[i].style.fontSize = `${k}em`; if (c.offsetHeight <= room) break; } return c.offsetHeight; }); grid.classList.remove('cards-measure');
      grid.style.gridTemplateRows = Array.from({ length: Math.ceil(cards.length / cols) }, (_, r) => `${Math.max(room, ...high.slice(r * cols, (r + 1) * cols))}px`).join(' ');   // o comandă care nici așa nu încape își face rândul mai înalt
    };
    fit(); document.fonts?.ready.then(fit).catch(() => {}); const ro = new ResizeObserver(fit); ro.observe(box); return () => ro.disconnect();   // și când tableta se întoarce
  }, deps); // eslint-disable-line
  return ref;
}

export function OrdersScreen({ device, station, c, data, fresh, onTouch, gone, fixed, onGone }: { device: Device; station?: Station; c: Cat; data: OrdersData; /** comenzile neatinse încă: sună până le atinge bucătarul */ fresh: Fresh; onTouch: (id: string) => void;
  /** anulate la Casier: rămân tăiate până la „Am înțeles” */ gone: Gone[]; onGone: (id: string) => void; /** cele venite în locul uneia anulate */ fixed: ReadonlySet<string> }) {
  const { t, lang } = useI18n(); const st = useSettings(); const now = useServerNow(); const toast = useToast(); const phone = useIsPhone(); const portrait = usePortrait(); const [panel, setPanel] = useState<'total' | 'recent' | null>(null);
  const limits = c.cat.restaurant; const own = (i: OrderItem) => i.target_seconds !== NO_OWN_TIME && timerValue(i, now).overdue;   // timpul ales chiar pentru produsul acesta a trecut
  const max = station?.max_visible_orders ?? 9; const cooks = numberCooks(c.cat.stations);
  const { visible, waiting } = stationQueue(data.orders, data.items, device.station_id!, max); const cards: (Pick<Gone, 'order' | 'items'> & Partial<Gone>)[] = [...visible, ...gone].sort((a, b) => +new Date(a.order.created_at) - +new Date(b.order.created_at));   // cele anulate stau unde erau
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
  const press = (id: string) => { seen.current = fresh.has(id) ? id : null; onTouch(id); };
  const list = useCards([data, c.cat, lang, portrait, phone, fresh, gone], phone);
  const mine = data.items.filter(i => i.station_id === device.station_id); const pending = mine.filter(i => i.status === 'pending'); const totals = totalOf(pending, c.menuById, lang);
  /** Terminate de bucătarul acesta și încă neservite: se pot aduce înapoi. Ultima terminată stă prima. */
  const recent = data.orders.map(order => ({ order, items: mine.filter(i => i.order_id === order.id) })).filter(x => x.items.length && x.items.every(i => i.status === 'done')).map(x => ({ ...x, at: Math.max(...x.items.map(i => +new Date(i.done_at ?? 0))) })).sort((a, b) => b.at - a.at).slice(0, 12);
  const back = (x: (typeof recent)[number]) => { setPanel(null); done(x.items.map(i => i.id), false, x.order.number).then(() => toast(t('order.broughtBack', { n: x.order.number }), 'ok', { tag: 'done' })); };
  const panels = <>
    {panel === 'recent' && <Modal title={t('order.recent')} onClose={() => setPanel(null)}><div className="leading-snug text-ocean-ink2">{t(recent.length ? 'order.recentHint' : 'order.recentNone')}</div>
      {recent.length > 0 && <div className="mt-4 space-y-2.5">{recent.map(x => <div key={x.order.id} className="order surface"><OrderBand no={x.order.number} pack={x.order.takeaway} small={x.at > 0 ? `${t('order.markDone')} · ${clock(x.at)}` : null} right={<button className="btn-primary -mr-[.35em]" onClick={() => back(x)}><Undo2 size={18} strokeWidth={2.2} /> {t('order.bringBack')}</button>} />
        <div className="space-y-1.5 px-3.5 py-2.5">{x.items.map(i => <div key={i.id} className="flex items-center gap-2.5 text-lg"><Qty n={i.qty} /><span className="cond flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-bold">{dishName(i, c.menuById, lang)}<LabelTags of={i} byId={c.labelById} lang={lang} /></span></div>)}</div></div>)}</div>}</Modal>}
    {panel === 'total' && <Modal title={t('order.total')} onClose={() => setPanel(null)}><div className="overflow-hidden rounded-lg surface">{totals.map(x => <div key={x.key} className="flex min-h-[3.25rem] items-center gap-4 border-t border-line px-4 text-xl first:border-t-0"><b className="min-w-[2.4rem] text-right text-2xl font-extrabold text-ocean-700">{x.qty}×</b><span className="cond min-w-0 flex-1 break-words font-bold">{x.name}</span></div>)}</div></Modal>}
  </>;
  const strip = st.showTotal && new Set(pending.map(i => i.order_id)).size > 1;   // la o singură comandă totalul ar repeta ce scrie pe ea
  const recentButton = <button className="flex h-11 shrink-0 items-center gap-2 pl-2 font-semibold text-ocean-ink2 transition-colors hover:text-ocean-ink" aria-label={t('order.recent')} title={t('order.recent')} onClick={() => setPanel('recent')}><History size={phone ? 22 : 19} strokeWidth={2} /> {(!phone || !strip) && t('order.recent')}</button>;
  if (!cards.length) return <div className="flex h-full items-center justify-center"><EmptyState icon={<ChefHat size={34} strokeWidth={1.8} />} title={t('order.noOrders')} hint={t('order.noOrdersKitchen')}>{recent.length > 0 && <button className="btn-soft mt-2" onClick={() => setPanel('recent')}><History size={19} strokeWidth={2} /> {t('order.recent')}</button>}</EmptyState>{panels}</div>;
  return <div className="flex h-full flex-col">
    <div className="flex h-11 shrink-0 items-center gap-3 px-1">
      {waiting > 0 && <span className="chip chip-warn">+{waiting} {t('order.waiting')}</span>}
      {strip ? <button className="total-strip" aria-label={t('order.total')} title={t('order.total')} onClick={() => setPanel('total')}><em>{t('order.total')}</em>{totals.map(x => <span key={x.key}><b>{x.qty}×</b>{x.name}</span>)}</button> : <span className="flex-1" />}
      {recentButton}</div>
    {panels}
    <div ref={list} className="relative -mx-[3px] -mb-[3px] min-h-0 flex-1 overflow-auto"><div className="cards grid gap-3 p-[3px]" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${portrait || phone ? 'max(270px, 40%)' : 'max(205px, 30%)'}, 1fr))` }}>
      {cards.map(({ order, items, sure }) => {
        if (sure !== undefined) return <Card key={order.id} className={`order st-gone ${sure ? 'st-gone-sure' : ''}`}>
          <OrderBand no={order.number} gone={sure} pack={!sure && order.takeaway} small={sure ? t('order.goneHint') : t('order.since', { at: clock(+new Date(order.created_at)) })} />
          <div data-list className="order-list">{items.map(i => <OrderRow key={i.id} oi={i} lk={c} lang={lang} onPress={() => {}} />)}</div>
          <button className="go" onClick={() => { haptic.tap(); onGone(order.id); }}>{t('common.ok')}</button></Card>;
        const byStation = new Map<string | null, OrderItem[]>(); data.items.filter(i => i.order_id === order.id && i.station_id !== device.station_id).forEach(i => byStation.set(i.station_id, [...(byStation.get(i.station_id) ?? []), i]));
        const pendingIds = items.filter(i => i.status === 'pending').map(i => i.id); const news = fresh.get(order.id);
        const age = waitOf(order, items, now, limits); const late = age.late || items.some(i => i.status === 'pending' && own(i));
        const first = items.filter(i => !addedLater(order, i)); const head = first.every(i => i.timer_mode === first[0].timer_mode && i.target_seconds === first[0].target_seconds) ? first : [];   // același timp la toate: un singur cronometru, sus; cele adăugate mai târziu îl au pe al lor, pe rând
        return <Card key={order.id} className={`order card-in ${news ? 'st-new' : ''} ${late ? 'st-late' : ''} ${order.takeaway ? 'st-pack' : ''}`} onPointerDown={() => press(order.id)}>
          <OrderBand no={order.number} fresh={news && fixed.has(order.id) ? 'fixed' : news} pack={order.takeaway} late={late} warn={age.warn} right={<Minutes n={age.mins} />}
            small={<>{order.table_label && <>{t('order.table')} {order.table_label} · </>}{t('order.since', { at: clock(+new Date(order.created_at)) })}{head.length > 0 && <> · <Timer item={withLimit(head.find(i => i.status === 'pending') ?? head[0], limits)} now={now} /></>}</>} />
          <div data-list className="order-list">{items.map(i => <OrderRow key={i.id} oi={i} lk={c} lang={lang} later={addedLater(order, i) && i.status === 'pending'} timer={!head.includes(i) && <Timer item={withLimit(i, limits)} now={now} />}
            onPress={onTick => { if (seen.current !== order.id || onTick) done([i.id], i.status !== 'done', order.number); }} />)}</div>
          {[...byStation].map(([sid, list]) => { const k = cooks.find(x => x.id === sid); const ok = list.every(i => i.status === 'done');
            return <div key={sid ?? 'x'} className="others" title={t('order.others')}><b className="shrink-0 text-ocean-ink">{k?.name ?? t('stn.gone')}</b><span className="min-w-0 flex-1 truncate">{list.map(i => dishName(i, c.menuById, lang)).join(', ')}</span><b className={`flex shrink-0 items-center gap-[.3em] ${ok ? 'text-good' : ''}`}>{ok && <Check size="1.1em" strokeWidth={3} />}{t(ok ? 'order.done' : 'order.working')}</b></div>; })}
          <button className="go" onClick={() => done(pendingIds, true, order.number)}><Check size="1.15em" strokeWidth={2.8} /> {t(pendingIds.length > 1 ? 'order.markAll' : 'order.markDone')}</button>
        </Card>;
      })}
    </div></div></div>;
}
