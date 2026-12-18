import { useEffect, useState } from 'react';
import { Icon, NamesForm, Modal, Segmented, Field, api, Card, Photo, pick, rawLevel, stockLevel, useI18n, useToast, Toggle, type Names, type StockItem, type useCatalog } from '@ro/core';
import { Minus, Plus, Trash2, Pencil } from 'lucide-react';
type Cat = ReturnType<typeof useCatalog>;
type Tab = 'dishes' | 'raw';

export function StockScreen({ c }: { c: Cat }) {
  const { t } = useI18n(); const [tab, setTab] = useState<Tab>('dishes');
  const rid = c.cat.restaurant!.id; const { lang } = useI18n(); const [q, setQ] = useState(''); const [flt, setFlt] = useState<'all' | 'bad'>('all');
  const lv = [...c.cat.stock.map(stockLevel), ...c.cat.stockItems.map(rawLevel)]; const lowN = lv.filter(x => x === 'low').length, outN = lv.filter(x => x === 'out').length; void lang;
  // preparatele care nu au rând în stoc (vechi sau create din alte părți) sunt adăugate automat
  const missing = c.cat.menu.filter(m => !c.cat.stock.some(s => s.menu_item_id === m.id)).map(m => m.id).join(',');
  useEffect(() => { if (missing) api.ensureStockRows(missing.split(','), rid).catch(() => {}); }, [missing, rid]);
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="h1">{t('nav.stock')}</div>
      <Segmented<Tab> value={tab} options={[{ id: 'dishes', label: t('stock.tabDishes') }, { id: 'raw', label: t('stock.tabRaw') }]} onChange={setTab} /></div>
    <div className="flex flex-wrap items-center gap-2">
      <span className="chip chip-warn">{t('stock.low')}: {lowN}</span><span className="chip chip-warn">{t('stock.out')}: {outN}</span>
      <input className="input !min-h-[40px] min-w-[10rem] flex-1" placeholder={t('common.search')} value={q} onChange={e => setQ(e.target.value)} />
      <Segmented<'all' | 'bad'> value={flt} options={[{ id: 'all', label: t('common.all') }, { id: 'bad', label: t('stock.low') + ' / ' + t('stock.out') }]} onChange={setFlt} /></div>
    {tab === 'dishes' ? <Dishes c={c} q={q} bad={flt === 'bad'} /> : <Raw c={c} q={q} bad={flt === 'bad'} />}
  </div>;
}

const match = (names: Names | undefined, q: string, lang: string) => !q.trim() || (pick(names, lang as any) ?? '').toLowerCase().includes(q.trim().toLowerCase());
function Dishes({ c, q, bad }: { c: Cat; q: string; bad: boolean }) {
  const { t, lang } = useI18n(); const toast = useToast(); const rid = c.cat.restaurant!.id;
  const run = (f: Promise<void>) => f.catch(e => toast(e.message, 'warn'));
  return <>{c.cat.menu.map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); if (!s || !match(m.names, q, lang)) return null; const lvl = stockLevel(s); if (bad && lvl === 'ok') return null;
    return <Card key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-2"><Photo path={m.photo_path} className="h-12 w-12 rounded-xl" />
      <div className="min-w-0 flex-1"><div className="font-bold">{pick(m.names, lang)}</div><span className={`chip ${lvl === 'ok' ? 'chip-ok' : 'chip-warn'}`}>{lvl === 'out' ? t('stock.out') : lvl === 'low' ? t('stock.low') : <Icon n="check" />}</span></div>
      <div className="w-44"><Toggle checked={s.tracked} onChange={v => run(api.patchStock(m.id, { tracked: v }))} label={t('stock.tracked')} /></div>
      <label className="flex items-center gap-2 text-sm">{t('stock.threshold')}<input className="input !min-h-[40px] !w-20" type="number" min={0} value={s.low_threshold} onChange={e => run(api.patchStock(m.id, { low_threshold: +e.target.value }))} /></label>
      <div className="flex items-center gap-2"><button className="btn-ghost" onClick={() => run(api.adjustStock(m.id, Math.max(0, s.qty - 1), -1, rid))}><Minus size={18} /></button>
        <input className="input !w-20 text-center text-xl font-extrabold" type="number" min={0} value={s.qty} onChange={e => { const q = Math.max(0, +e.target.value || 0); run(api.adjustStock(m.id, q, q - s.qty, rid)); }} />
        <button className="btn-primary" onClick={() => run(api.adjustStock(m.id, s.qty + 1, 1, rid))}><Plus size={18} /></button></div>
    </Card>; })}</>;
}

function Raw({ c, q, bad }: { c: Cat; q: string; bad: boolean }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const [edit, setEdit] = useState<Partial<StockItem> | null>(null);
  const run = (f: Promise<void>) => f.catch(e => toast(e.message, 'warn'));
  return <>
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-sm text-ocean-ink2">{t('stock.rawHint')}</div>
      <button className="btn-primary" onClick={() => setEdit({ names: { ro: '', sk: '', 'zh-CN': '' }, unit: 'porții', qty: 0, low_threshold: 5 })}><Plus size={18} /> {t('stock.addRaw')}</button></div>
    {!c.cat.stockItems.length && <Card className="p-6 text-center text-ocean-ink2">{t('stock.noRaw')}</Card>}
    {c.cat.stockItems.filter(it => match(it.names, q, lang) && (!bad || rawLevel(it) !== 'ok')).map(it => { const lvl = rawLevel(it); const used = c.cat.itemStock.filter(l => l.stock_item_id === it.id).map(l => pick(c.menuById.get(l.menu_item_id)?.names, lang)).filter(Boolean);
      return <Card key={it.id} className="flex flex-wrap items-center gap-4 p-3">
        <div className="min-w-0 flex-1"><div className="font-bold">{pick(it.names, lang)} <span className="font-normal text-ocean-ink2">· {it.unit}</span></div>
          <div className="flex flex-wrap items-center gap-2"><span className={`chip ${lvl === 'ok' ? 'chip-ok' : 'chip-warn'}`}>{lvl === 'out' ? t('stock.out') : lvl === 'low' ? t('stock.low') : <Icon n="check" />}</span>
            {used.length > 0 && <span className="text-sm text-ocean-ink2">{used.join(', ')}</span>}</div></div>
        <div className="flex items-center gap-2"><button className="btn-ghost" onClick={() => run(api.adjustStockItem(it.id, it.qty - 1))}><Minus size={18} /></button>
          <input className="input !w-24 text-center text-xl font-extrabold" type="number" min={0} step="any" value={it.qty} onChange={e => run(api.adjustStockItem(it.id, +e.target.value || 0))} />
          <button className="btn-primary" onClick={() => run(api.adjustStockItem(it.id, it.qty + 1))}><Plus size={18} /></button></div>
        <button className="btn-soft" onClick={() => setEdit(it)} aria-label="edit"><Pencil size={18} /></button>
      </Card>; })}
    {edit && <RawEditor c={c} item={edit} onClose={() => setEdit(null)} />}
  </>;
}

function RawEditor({ c, item, onClose }: { c: Cat; item: Partial<StockItem>; onClose: () => void }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const [names, setNames] = useState<Partial<Names>>(item.names ?? {}); const [unit, setUnit] = useState(item.unit ?? 'porții');
  const [qty, setQty] = useState(item.qty ?? 0); const [thr, setThr] = useState(item.low_threshold ?? 5);
  const [links, setLinks] = useState<Record<string, number>>(() => Object.fromEntries(c.cat.itemStock.filter(l => l.stock_item_id === item.id).map(l => [l.menu_item_id, l.qty_per_portion])));
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try { await api.saveStockItem({ id: item.id, names: names as Names, unit: unit.trim() || 'buc', qty, low_threshold: thr }, Object.entries(links).filter(([, q]) => q > 0).map(([menu_item_id, qty_per_portion]) => ({ menu_item_id, qty_per_portion })), c.cat.restaurant!.id); onClose(); }
    catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); }
  }
  async function del() { if (!item.id || !confirm(t('common.delete') + '?')) return; try { await api.remove('ro_stock_items', 'id', item.id); onClose(); } catch (e: any) { toast(e.message, 'warn'); } }
  const ok = !!names.ro?.trim() && !!names.sk?.trim() && !!names['zh-CN']?.trim();
  return <Modal title={item.id ? pick(item.names, lang) : t('stock.addRaw')} onClose={onClose} wide>
    <div className="space-y-4">
      <NamesForm value={names} onChange={setNames} />
      <div className="flex flex-wrap gap-3"><Field label={t('stock.unit')}><input className="input !w-32" value={unit} onChange={e => setUnit(e.target.value)} list="units" /></Field>
        <datalist id="units"><option value="porții" /><option value="buc" /><option value="kg" /><option value="l" /></datalist>
        <Field label={t('stock.qty')}><input className="input !w-28" type="number" min={0} step="any" value={qty} onChange={e => setQty(+e.target.value)} /></Field>
        <Field label={t('stock.threshold')}><input className="input !w-28" type="number" min={0} step="any" value={thr} onChange={e => setThr(+e.target.value)} /></Field></div>
      <div><div className="label">{t('stock.usedIn')}</div>
        <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))' }}>{c.cat.menu.map(m => <label key={m.id} className="flex items-center justify-between gap-2 rounded-xl p-2" style={{ background: 'rgba(255,255,255,.6)' }}>
          <span className="truncate font-semibold">{pick(m.names, lang)}</span>
          <input className="input !w-20" type="number" min={0} step="any" placeholder="0" value={links[m.id] ?? ''} onChange={e => setLinks({ ...links, [m.id]: +e.target.value })} /></label>)}</div></div>
      <div className="flex justify-between">{item.id ? <button className="btn-danger" onClick={del}><Trash2 size={18} /> {t('common.delete')}</button> : <span />}
        <button className="btn-primary" disabled={busy || !ok} onClick={save}>{t('common.save')}</button></div>
    </div></Modal>;
}
