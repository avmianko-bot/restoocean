import { Send, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Icon, api, Card, Field, Modal, Photo, Segmented, nextOrderNumber, useIsPhone, pick, dishLevel, useI18n, useSession, useToast, type NewOrderLine, type Order, type useCatalog, type MenuItem } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
interface Line extends NewOrderLine { key: number }
export function NewOrderScreen({ c, orders, onSent }: { c: Cat; orders: Order[]; onSent: () => void }) {
  const { t, lang } = useI18n(); const toast = useToast(); const { device } = useSession();
  const max = c.cat.restaurant?.order_number_max ?? 20;
  const used = orders.map(o => o.number);
  const last = orders.length ? orders[orders.length - 1].number : 0;
  const auto = nextOrderNumber(used, max, Number(localStorage.getItem('ro-last-number') ?? last));
  const [num, setNum] = useState<number | null>(null); const number = num ?? auto;
  const [table, setTable] = useState('');
  const [lines, setLines] = useState<Line[]>([]); const [edit, setEdit] = useState<MenuItem | null>(null); const [busy, setBusy] = useState(false);
  const [catFilter, setCatFilter] = useState<string>('all'); const phone = useIsPhone(); const [pane, setPane] = useState<'menu' | 'cart'>('menu');
  const items = useMemo(() => c.cat.menu.filter(m => m.active && (catFilter === 'all' || m.category_id === catFilter)), [c.cat.menu, catFilter]);

  async function send() {
    if (!lines.length) return toast(t('order.empty'), 'warn'); if (!number) return toast(t('order.allBusy'), 'warn');
    setBusy(true);
    try { await api.createOrder(number, table, '', lines.map(({ key, ...l }) => l)); localStorage.setItem('ro-last-number', String(number)); toast(`#${number} → ${t('order.send')}`, 'ok'); setLines([]); setTable(''); setNum(null); onSent(); }
    catch (e: any) { toast(/duplicate|unique/i.test(e.message) ? t('order.number.busy') : e.message, 'warn'); } finally { setBusy(false); }
  }
  void device;
  const count = lines.reduce((a, l) => a + l.qty, 0);
  return <div className="flex h-full flex-col gap-2 md:flex-row md:gap-3">
    {phone && <Segmented value={pane} options={[{ id: 'menu', label: t('nav.menu') }, { id: 'cart', label: <>{t('order.number')} #{number ?? '—'}{count > 0 && <span className="ml-1.5 rounded-full bg-ocean-500 px-2 text-sm text-white">{count}</span>}</> }]} onChange={setPane} />}
    <div className={`min-w-0 flex-1 flex-col gap-2 ${phone && pane !== 'menu' ? 'hidden' : 'flex'}`}>
      <div className="flex flex-wrap gap-2"><button className={catFilter === 'all' ? 'btn-primary' : 'btn-ghost'} onClick={() => setCatFilter('all')}>{t('common.all')}</button>
        {c.cat.categories.map(k => <button key={k.id} className={catFilter === k.id ? 'btn-primary' : 'btn-ghost'} onClick={() => setCatFilter(k.id)}>{pick(k.names, lang)}</button>)}</div>
      <div className="grid flex-1 content-start gap-3 overflow-auto" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))' }}>
        {items.map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); const lvl = dishLevel(m.id, c.cat.stock, c.cat.stockItems, c.cat.itemStock);
          return <button key={m.id} className="glass overflow-hidden text-left transition active:scale-[.98]" onClick={() => setEdit(m)}>
            <Photo path={m.photo_path} className="h-28 w-full" /><div className="p-2"><div className="font-bold">{pick(m.names, lang)}</div>
              {lvl !== 'ok' && <span className="chip chip-warn mt-1">{lvl === 'out' ? t('stock.out') : `${t('stock.low')}${s ? `: ${s.qty}` : ''}`}</span>}</div></button>; })}
        {!items.length && <Card className="col-span-full p-6 text-center">{t('common.none')}</Card>}
      </div></div>
    <Card className={`min-h-0 flex-1 flex-col gap-3 p-4 md:w-96 md:flex-none md:shrink-0 ${phone && pane !== 'cart' ? 'hidden' : 'flex'}`}>
      <div className="flex items-center justify-between"><div className="h1">{t('nav.newOrder')}</div>
        <label className="flex items-center gap-2 text-sm text-ocean-ink2">{t('order.number')}<select className="input !min-h-[40px] !w-20" value={number ?? ''} onChange={e => setNum(+e.target.value)}>{Array.from({ length: max }, (_, i) => i + 1).map(n => <option key={n} value={n} disabled={used.includes(n)}>#{n}{used.includes(n) ? ' ×' : ''}</option>)}</select></label></div>
      {!number && <div className="chip chip-warn">{t('order.allBusy')}</div>}
      <div><div className="label">{t('order.table')}</div>
        <div className="grid grid-cols-6 gap-1.5">{Array.from({ length: 18 }, (_, i) => String(i + 1)).map(n => <button key={n} className={`rounded-xl border py-2 text-lg font-bold transition ${table === n ? 'border-ocean-500 bg-ocean-500 text-white' : 'border-ocean-200 bg-white/70'}`} onClick={() => setTable(table === n ? '' : n)}>{n}</button>)}</div>
        <input className="input mt-2" inputMode="numeric" placeholder={t('order.otherTable')} value={table} onChange={e => setTable(e.target.value)} /></div>
      <div className="min-h-0 flex-1 space-y-2 overflow-auto">{!lines.length && <div className="flex h-full items-center justify-center text-center text-ocean-ink2">{t('order.pickDishes')}</div>}{lines.map(l => { const m = c.menuById.get(l.menu_item_id);
        return <div key={l.key} className="rounded-xl p-2" style={{ background: 'rgba(255,255,255,.6)' }}><div className="flex items-center justify-between"><b>{l.qty}× {pick(m?.names, lang)}</b><button className="btn-danger !min-h-[36px] !px-3" onClick={() => setLines(lines.filter(x => x.key !== l.key))}><X size={18} strokeWidth={1.75} /></button></div>
          <div className="text-sm font-semibold text-ocean-700">→ {c.cat.stations.find(x => x.id === (l.station_id ?? m?.station_id))?.name ?? t('order.noStation')}</div>
          <div className="text-sm text-ocean-ink2">{[...l.removed_ingredient_ids.map(i => `${t('order.without')} ${pick(c.ingById.get(i)?.names, lang)}`), ...l.removed_group_ids.map(i => `${t('order.without')} ${pick(c.groupById.get(i)?.names, lang)}`), ...l.extra_ids.map(i => `+ ${pick(c.extraById.get(i)?.names, lang)}`), l.free_note].filter(Boolean).join(' · ')}</div></div>; })}</div>
      <button className="btn-primary !min-h-[56px] !text-lg" disabled={busy || !lines.length || !number} onClick={send}><Send size={20} strokeWidth={1.75} /> {t('order.send')}</button>
    </Card>
    {edit && <ItemModal m={edit} c={c} onClose={() => setEdit(null)} onAdd={l => { setLines([...lines, { ...l, key: Date.now() }]); setEdit(null); }} />}
  </div>;
}

function ItemModal({ m, c, onClose, onAdd }: { m: MenuItem; c: Cat; onClose: () => void; onAdd: (l: NewOrderLine) => void }) {
  const { t, lang } = useI18n();
  const ings = c.ingredientsOf(m.id); const groups = [...new Set(ings.map(i => i.group_id).filter(Boolean))] as string[];
  const extras = c.cat.extras.filter(e => e.active && (!c.cat.extraItems.some(x => x.extra_id === e.id) || c.cat.extraItems.some(x => x.extra_id === e.id && x.item_id === m.id)));
  const [qty, setQty] = useState(1); const [rmI, setRmI] = useState<string[]>([]); const [rmG, setRmG] = useState<string[]>([]); const [ex, setEx] = useState<string[]>([]);
  const [note, setNote] = useState(''); const [st, setSt] = useState<string>(''); const [mode, setMode] = useState<'up' | 'down'>('down'); const [mins, setMins] = useState(Math.round(m.prep_seconds / 60));
  const tog = (arr: string[], set: (v: string[]) => void, id: string) => set(arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id]);
  const chip = (on: boolean, danger = false) => `rounded-full border px-3 py-2 font-semibold ${on ? (danger ? 'bg-pink-100 text-pink-900 border-pink-300 line-through' : 'bg-teal-100 text-teal-900 border-teal-300') : 'bg-white/70 border-ocean-200'}`;
  return <Modal title={pick(m.names, lang)} onClose={onClose}>
    <div className="space-y-4">
      <Photo path={m.photo_path} className="h-40 w-full rounded-xl" />
      <div className="flex items-center gap-3"><b>{t('common.qty')}</b><button className="btn-ghost" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span className="w-8 text-center text-2xl font-bold">{qty}</span><button className="btn-primary" onClick={() => setQty(qty + 1)}>+</button></div>
      {groups.length > 0 && <div><div className="label">{t('order.without')} (grupe)</div><div className="flex flex-wrap gap-2">{groups.map(g => <button key={g} className={chip(rmG.includes(g), true)} onClick={() => tog(rmG, setRmG, g)}>{pick(c.groupById.get(g)?.names, lang)}</button>)}</div></div>}
      {ings.length > 0 && <div><div className="label">{t('order.without')}</div><div className="flex flex-wrap gap-2">{ings.map(i => <button key={i.id} className={chip(rmI.includes(i.id), true)} onClick={() => tog(rmI, setRmI, i.id)}>{pick(i.names, lang)}</button>)}</div></div>}
      {extras.length > 0 && <div><div className="label">{t('order.extra')}</div><div className="flex flex-wrap gap-2">{extras.map(e => <button key={e.id} className={chip(ex.includes(e.id))} onClick={() => tog(ex, setEx, e.id)}>+ {pick(e.names, lang)}</button>)}</div></div>}
      <div><div className="label">{t('order.station')}</div><div className="flex flex-wrap gap-2"><button className={chip(!st)} onClick={() => setSt('')}>{t('order.stationAuto')}{m.station_id ? ` (${c.cat.stations.find(x => x.id === m.station_id)?.name ?? ''})` : ''}</button>{c.cat.stations.map(x => <button key={x.id} className={chip(st === x.id)} onClick={() => setSt(x.id)}>{x.name}</button>)}</div></div>
      <Field label={t('order.note')}><input className="input" value={note} onChange={e => setNote(e.target.value)} /></Field>
      <div className="flex flex-wrap items-end gap-3"><Segmented value={mode} options={[{ id: 'down', label: <><Icon n="hourglass" /> {t('order.timerDown')}</> }, { id: 'up', label: <><Icon n="timer" /> {t('order.timerUp')}</> }]} onChange={setMode} />
        <Field label={`${t('menu.prep')}`}><input className="input !w-24" type="number" min={1} value={mins} onChange={e => setMins(+e.target.value)} /></Field></div>
      <button className="btn-primary w-full !min-h-[52px]" onClick={() => onAdd({ menu_item_id: m.id, station_id: st || undefined, qty, removed_ingredient_ids: rmI, removed_group_ids: rmG, extra_ids: ex, free_note: note || undefined, timer_mode: mode, target_seconds: Math.max(1, mins) * 60 })}>{t('order.add')}</button>
    </div></Modal>;
}
