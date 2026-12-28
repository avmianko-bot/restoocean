import { ChevronDown, Keyboard, LayoutGrid, Minus, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, api, Card, Field, Modal, Segmented, haptic, nextOrderNumber, useIsPhone, pick, dishLevel, useI18n, useSession, useToast, LANG_FLAGS, type Lang, type NewOrderLine, type Order, type useCatalog, type MenuItem } from '@ro/core';
import { QuickEntry } from './QuickEntry';
type Cat = ReturnType<typeof useCatalog>;
interface Line extends NewOrderLine { key: number }
export function NewOrderScreen({ c, orders }: { c: Cat; orders: Order[] }) {
  const { t, lang } = useI18n(); const toast = useToast(); const { device } = useSession();
  const max = c.cat.restaurant?.order_number_max ?? 19;
  const used = orders.map(o => o.number);
  const last = orders.length ? orders[orders.length - 1].number : 0;
  const auto = nextOrderNumber(used, max, Number(localStorage.getItem('ro-last-number') ?? last));
  const [sel, setSel] = useState<{ n: number | null; bad: boolean }>({ n: null, bad: false }); const number = sel.bad ? null : (sel.n ?? auto);   // număr tastat (valid), automat sau „nu se poate folosi”
  const [table, setTable] = useState('');
  const [lines, setLines] = useState<Line[]>([]); const [edit, setEdit] = useState<MenuItem | null>(null); const [busy, setBusy] = useState(false);
  const [catFilter, setCatFilter] = useState<string>('all'); const phone = useIsPhone(); const [pane, setPane] = useState<'menu' | 'cart'>('menu');
  const [tableOpen, setTableOpen] = useState(false); const [quickOpen, setQuickOpen] = useState(() => !phone); const [round, setRound] = useState(0); // crește după fiecare trimitere: introducerea rapidă pornește curată, cu cursorul pe număr
  // „Către cine” se trimite fiecare preparat: stația lui, cea aleasă acum, sau singura stație din restaurant (niciodată „fără stație”)
  const stations = c.cat.stations; const sole = stations.length === 1 ? stations[0] : null; const [chosen, setChosen] = useState<Record<string, string>>({});
  const destOf = (menuId: string, lineStation?: string) => lineStation ?? c.menuById.get(menuId)?.station_id ?? chosen[menuId] ?? sole?.id ?? null;
  const destName = (id: string | null) => stations.find(s => s.id === id)?.name;
  const items = useMemo(() => c.cat.menu.filter(m => m.active && (catFilter === 'all' || m.category_id === catFilter)).sort((a, b) => (a.code ?? 1e9) - (b.code ?? 1e9) || a.sort - b.sort), [c.cat.menu, catFilter]);
  const kitchenLangs = [...new Set(c.cat.devices.filter(d => d.role === 'kitchen').map(d => d.lang))].filter(l => l !== lang) as Lang[];   // limbile în care bucătăria vede preparatele
  const seq = useRef(0); const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => { listRef.current?.scrollTo({ top: 0 }); }, [lines.length]);
  /** Linie adăugată din cod+cantitate: fără opțiuni; aceeași linie simplă se adună la cantitate. */
  function addQuick(m: MenuItem, qty: number) {
    const plain = (l: Line) => l.menu_item_id === m.id && !l.station_id && !l.free_note && !l.removed_ingredient_ids.length && !l.removed_group_ids.length && !l.extra_ids.length && l.timer_mode === 'down' && l.target_seconds === m.prep_seconds;
    setLines(ls => ls.some(plain) ? ls.map(l => plain(l) ? { ...l, qty: Math.min(99, l.qty + qty) } : l) : [...ls, { key: ++seq.current, menu_item_id: m.id, qty, removed_ingredient_ids: [], removed_group_ids: [], extra_ids: [], timer_mode: 'down', target_seconds: m.prep_seconds }]);
  }

  const qtyOf = (id: string) => lines.reduce((a, l) => (l.menu_item_id === id ? a + l.qty : a), 0);
  /** +/− pe o linie din comandă; la 0 linia dispare. */
  const bump = (key: number, d: number) => { haptic.tap(); setLines(ls => ls.flatMap(l => (l.key !== key ? [l] : l.qty + d <= 0 ? [] : [{ ...l, qty: Math.min(99, l.qty + d) }]))); };

  async function send() {
    if (!lines.length) return toast(t('order.empty'), 'warn'); if (!number) return toast(t('order.allBusy'), 'warn');
    const missing = lines.find(l => !destOf(l.menu_item_id, l.station_id));
    if (missing) { haptic.warn(); return toast(t('order.pickTargetFor', { name: pick(c.menuById.get(missing.menu_item_id)?.names, lang) }), 'warn'); }
    setBusy(true);
    try {
      const payload = lines.map(({ key, ...l }) => ({ ...l, station_id: l.station_id ?? (c.menuById.get(l.menu_item_id)?.station_id ? undefined : destOf(l.menu_item_id) ?? undefined) }));
      await api.createOrder(number, table, '', payload);
      const who = [...new Set(lines.map(l => destName(destOf(l.menu_item_id, l.station_id))).filter(Boolean))].join(', ');
      const learn = new Map<string, string[]>(); lines.forEach(l => { const d = destOf(l.menu_item_id, l.station_id); if (d && !c.menuById.get(l.menu_item_id)?.station_id) learn.set(d, [...new Set([...(learn.get(d) ?? []), l.menu_item_id])]); });
      learn.forEach((ids, d) => { api.setMenuStation(ids, d).catch(() => {}); });   // preparatul ține minte către cine merge
      localStorage.setItem('ro-last-number', String(number)); haptic.success(); toast(t('order.sentTo', { n: number, who }), 'ok');
      setLines([]); setTable(''); setSel({ n: null, bad: false }); setChosen({}); setPane('menu'); setRound(r => r + 1);
    } catch (e: any) { toast(/duplicate|unique/i.test(e.message) ? t('order.number.busy') : e.message, 'warn'); } finally { setBusy(false); }
  }
  void device;
  const count = lines.reduce((a, l) => a + l.qty, 0);
  return <div className="flex h-full flex-col gap-2 md:flex-row md:gap-3">
    {phone && <Segmented value={pane} options={[{ id: 'menu', label: t('nav.menu') }, { id: 'cart', label: <>{t('order.number')} #{number ?? '—'}{count > 0 && <span className="ml-1.5 rounded-full bg-ocean-500 px-2 text-sm text-white">{count}</span>}</> }]} onChange={setPane} />}
    <div className={`min-w-0 flex-1 flex-col gap-3 ${phone && pane !== 'menu' ? 'hidden' : 'flex'}`}>
      <div className="flex flex-wrap gap-2"><button className={`${catFilter === 'all' ? 'btn-primary' : 'btn-ghost'} !min-h-[48px]`} onClick={() => setCatFilter('all')}>{t('common.all')}</button>
        {c.cat.categories.map(k => <button key={k.id} className={`${catFilter === k.id ? 'btn-primary' : 'btn-ghost'} !min-h-[48px]`} onClick={() => setCatFilter(k.id)}>{pick(k.names, lang)}</button>)}</div>
      <div className="grid flex-1 content-start gap-3 overflow-auto p-1.5 pt-2.5" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))' }}>
        {items.map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); const lvl = dishLevel(m.id, c.cat.stock, c.cat.stockItems, c.cat.itemStock); const q = qtyOf(m.id);
          return <div key={m.id} className="relative">
            <button className={`tile ${q ? 'tile-on' : ''} ${lvl === 'out' ? 'tile-off' : ''}`} onClick={() => { haptic.tap(); addQuick(m, 1); }}>
              <span className="flex items-center gap-1.5">{m.code != null && <span className="chip !px-2 !py-0 !text-xs !font-bold">#{m.code}</span>}{q > 0 && <span className="chip !bg-ocean-500 !px-2.5 !py-0 !text-base !font-extrabold !text-white">{q}×</span>}</span>
              <span className="block"><span className="block text-lg font-bold leading-tight">{pick(m.names, lang)}</span>
                {lvl !== 'ok' && <span className="chip chip-warn mt-1">{lvl === 'out' ? t('stock.out') : `${t('stock.low')}${s ? `: ${s.qty}` : ''}`}</span>}</span></button>
            <button className="tile-edit" aria-label={t('order.customize')} title={t('order.customize')} onClick={() => setEdit(m)}><Pencil size={16} strokeWidth={1.9} /></button></div>; })}
        {!items.length && <Card className="col-span-full p-6 text-center">{t('common.none')}</Card>}
      </div></div>
    <Card className={`min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 md:w-[27rem] md:flex-none md:shrink-0 md:overflow-hidden ${phone && pane !== 'cart' ? 'hidden' : 'flex'}`}>
      <div className="flex items-end justify-between gap-2"><div><div className="section-label">{t('order.number')}</div><div className="num text-5xl text-ocean-700">#{number ?? '—'}</div></div>
        <span className="chip !text-base">{count} {t('order.items')}</span></div>
      <div className="shrink-0">
        <button className="flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 text-left font-semibold surface" onClick={() => setQuickOpen(o => !o)} aria-expanded={quickOpen}>
          <span className="flex items-center gap-2"><Keyboard size={18} strokeWidth={1.75} /> {t('order.fast.title')}</span><ChevronDown size={18} strokeWidth={2} className={`transition-transform ${quickOpen ? 'rotate-180' : ''}`} /></button>
        <div className={quickOpen ? 'mt-2' : 'hidden'}><QuickEntry key={round} menu={c.cat.menu} max={max} used={used} auto={auto} number={number} onNumber={(n, bad) => setSel({ n, bad })} onAdd={addQuick} onSend={send} lineCount={lines.length}
          level={m => dishLevel(m.id, c.cat.stock, c.cat.stockItems, c.cat.itemStock)} stationName={m => destName(destOf(m.id))} autoFocus={!phone && !Capacitor.isNativePlatform()} /></div></div>
      {!number && !sel.bad && <div className="chip chip-warn">{t('order.allBusy')}</div>}
      <div ref={listRef} className="space-y-2 md:min-h-[96px] md:flex-1 md:overflow-auto">{!lines.length && <div className="flex h-full min-h-[96px] items-center justify-center px-4 text-center text-ocean-ink2">{t('order.pickDishes')}</div>}{[...lines].reverse().map(l => { const m = c.menuById.get(l.menu_item_id);
        const mods = [...l.removed_ingredient_ids.map(i => `${t('order.without')} ${pick(c.ingById.get(i)?.names, lang)}`), ...l.removed_group_ids.map(i => `${t('order.without')} ${pick(c.groupById.get(i)?.names, lang)}`), ...l.extra_ids.map(i => `+ ${pick(c.extraById.get(i)?.names, lang)}`), l.free_note].filter(Boolean).join(' · ');
        return <div key={l.key} className="card-in flex items-start justify-between gap-3 rounded-2xl p-3 surface"><div className="min-w-0 flex-1">
            <div className="font-bold leading-tight">{pick(m?.names, lang)}{m?.code != null && <span className="chip ml-2 !px-2 !py-0 !text-xs !font-bold align-middle">#{m.code}</span>}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm"><span className="font-semibold text-ocean-700">→ {destName(destOf(l.menu_item_id, l.station_id)) ?? t('order.noStation')}</span>
              {m && kitchenLangs.map(k => <span key={k} className="text-ocean-ink2" title={t('menu.kitchenSees')}>{LANG_FLAGS[k]} {pick({ [k]: m.names[k] } as any, k)}</span>)}</div>
            {mods && <div className="text-sm text-ocean-ink2">{mods}</div>}
            {!destOf(l.menu_item_id, l.station_id) && <div className="mt-1.5 flex flex-wrap items-center gap-1.5"><span className="chip chip-bad">{t('order.pickTarget')}</span>{stations.map(s => <button key={s.id} className="chip !px-3 !py-1.5 !text-base active:scale-95" onClick={() => { haptic.tap(); setChosen(ch => ({ ...ch, [l.menu_item_id]: s.id })); }}>{s.name}</button>)}</div>}</div>
          <div className="stepper"><button aria-label={l.qty === 1 ? t('order.removeLine') : '−'} onClick={() => bump(l.key, -1)}>{l.qty === 1 ? <Trash2 size={18} strokeWidth={1.75} className="text-bad" /> : <Minus size={18} strokeWidth={2} />}</button><b>{l.qty}</b><button aria-label="+" onClick={() => bump(l.key, 1)}><Plus size={18} strokeWidth={2} /></button></div></div>; })}</div>
      <div className="relative shrink-0">
        <button className="flex min-h-[48px] w-full items-center justify-between rounded-2xl px-3.5 text-left font-semibold surface" onClick={() => setTableOpen(o => !o)} aria-expanded={tableOpen}>
          <span className="flex items-center gap-2"><LayoutGrid size={18} strokeWidth={1.75} /> {t('order.table')}</span>
          <span className="flex items-center gap-2">{table ? <span className="chip chip-ok !text-base">{table}</span> : <span className="font-medium text-ocean-ink2">{t('order.pickTable')}</span>}<ChevronDown size={18} strokeWidth={2} className={`transition-transform ${tableOpen ? 'rotate-180' : ''}`} /></span></button>
        {tableOpen && <div className="glass glass-solid toast-in absolute inset-x-0 bottom-full z-20 mb-2 space-y-2 p-3"><div className={`grid gap-1.5 ${phone ? 'grid-cols-6' : 'grid-cols-9'}`}>{Array.from({ length: 18 }, (_, i) => String(i + 1)).map(n => <button key={n} className={`rounded-xl border py-2 text-base font-bold transition active:scale-95 ${table === n ? 'border-ocean-500 bg-ocean-500 text-white' : 'border-ocean-200 bg-white/70'}`} onClick={() => { setTable(table === n ? '' : n); setTableOpen(false); }}>{n}</button>)}</div>
          <input className="input" inputMode="numeric" placeholder={t('order.otherTable')} value={table} onChange={e => setTable(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') setTableOpen(false); }} /></div>}</div>
      <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 px-4 pb-4 pt-3 md:static" style={phone ? { background: 'var(--glass-solid)', borderTop: '1px solid var(--glass-border)' } : undefined}><button className="btn-primary btn-lg w-full" disabled={busy || !lines.length || !number} onClick={send}><Send size={20} strokeWidth={1.75} /> {t('order.send')}</button></div>
    </Card>
    {edit && <ItemModal m={edit} c={c} onClose={() => setEdit(null)} onAdd={l => { setLines(ls => [...ls, { ...l, key: ++seq.current }]); setEdit(null); }} />}
  </div>;
}

function ItemModal({ m, c, onClose, onAdd }: { m: MenuItem; c: Cat; onClose: () => void; onAdd: (l: NewOrderLine) => void }) {
  const { t, lang } = useI18n();
  const ings = c.ingredientsOf(m.id); const groups = [...new Set(ings.map(i => i.group_id).filter(Boolean))] as string[];
  const extras = c.cat.extras.filter(e => e.active && (!c.cat.extraItems.some(x => x.extra_id === e.id) || c.cat.extraItems.some(x => x.extra_id === e.id && x.item_id === m.id)));
  const [qty, setQty] = useState(1); const [rmI, setRmI] = useState<string[]>([]); const [rmG, setRmG] = useState<string[]>([]); const [ex, setEx] = useState<string[]>([]);
  const [note, setNote] = useState(''); const [st, setSt] = useState<string>(''); const [mode, setMode] = useState<'up' | 'down'>('down'); const [mins, setMins] = useState(Math.round(m.prep_seconds / 60));
  const [adv, setAdv] = useState(false);
  const tog = (arr: string[], set: (v: string[]) => void, id: string) => set(arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id]);
  const chip = (on: boolean, danger = false) => `rounded-full border px-4 py-2.5 font-semibold transition active:scale-95 ${on ? (danger ? 'bg-pink-100 text-pink-900 border-pink-300 line-through' : 'bg-teal-100 text-teal-900 border-teal-300') : 'bg-white/70 border-ocean-200'}`;
  const submit = () => onAdd({ menu_item_id: m.id, station_id: st || undefined, qty, removed_ingredient_ids: rmI, removed_group_ids: rmG, extra_ids: ex, free_note: note || undefined, timer_mode: mode, target_seconds: Math.max(1, mins) * 60 });
  return <Modal title={pick(m.names, lang)} onClose={onClose} footer={<button className="btn-primary btn-lg w-full" onClick={submit}>{t('order.add')} · {qty}×</button>}>
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3"><b>{t('common.qty')}</b>
        <div className="stepper"><button aria-label="−" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={20} strokeWidth={2} /></button><b className="!text-2xl">{qty}</b><button aria-label="+" onClick={() => setQty(Math.min(99, qty + 1))}><Plus size={20} strokeWidth={2} /></button></div></div>
      {(groups.length > 0 || ings.length > 0) && <div><div className="label">{t('order.without')}</div><div className="flex flex-wrap gap-2">
        {groups.map(g => <button key={g} className={chip(rmG.includes(g), true)} onClick={() => tog(rmG, setRmG, g)}>{pick(c.groupById.get(g)?.names, lang)}</button>)}
        {ings.map(i => <button key={i.id} className={chip(rmI.includes(i.id), true)} onClick={() => tog(rmI, setRmI, i.id)}>{pick(i.names, lang)}</button>)}</div></div>}
      {extras.length > 0 && <div><div className="label">{t('order.extra')}</div><div className="flex flex-wrap gap-2">{extras.map(e => <button key={e.id} className={chip(ex.includes(e.id))} onClick={() => tog(ex, setEx, e.id)}>+ {pick(e.names, lang)}</button>)}</div></div>}
      <Field label={t('order.note')}><input className="input" value={note} onChange={e => setNote(e.target.value)} /></Field>
      <div><button className="flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 text-left font-semibold surface" onClick={() => setAdv(a => !a)} aria-expanded={adv}>{t('order.advanced')}<ChevronDown size={18} strokeWidth={2} className={`transition-transform ${adv ? 'rotate-180' : ''}`} /></button>
        {adv && <div className="card-in mt-3 space-y-4">
          <div><div className="label">{t('order.station')}</div><div className="flex flex-wrap gap-2"><button className={chip(!st)} onClick={() => setSt('')}>{t('order.stationAuto')}{m.station_id ? ` (${c.cat.stations.find(x => x.id === m.station_id)?.name ?? ''})` : ''}</button>{c.cat.stations.map(x => <button key={x.id} className={chip(st === x.id)} onClick={() => setSt(x.id)}>{x.name}</button>)}</div></div>
          <div className="flex flex-wrap items-end gap-3"><Segmented value={mode} options={[{ id: 'down', label: <><Icon n="hourglass" /> {t('order.timerDown')}</> }, { id: 'up', label: <><Icon n="timer" /> {t('order.timerUp')}</> }]} onChange={setMode} />
            <Field label={`${t('menu.prep')}`}><input className="input !w-24" type="number" min={1} value={mins} onChange={e => setMins(+e.target.value)} /></Field></div></div>}</div>
    </div></Modal>;
}
