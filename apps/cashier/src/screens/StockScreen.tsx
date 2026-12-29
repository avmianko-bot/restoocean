import { ArrowLeft, Ban, ListTree, Plus, Search, Undo2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Icon, api, Card, EmptyState, QtyStepper, LANG_FLAGS, cleanCode, compareCode, completeNames, haptic, nextFreeCode, numberCooks, pick, stockLevel, useI18n, useToast, type Cook, type Lang, type MenuItem, type StockRow, type useCatalog } from '@ro/core';
import { EntryBar, type EntryBox } from './EntryBar';
import { CategoryList } from './CategoryList';
import { ProductEditor } from './ProductEditor';
import { useCookColor } from '../cookColors';
type Cat = ReturnType<typeof useCatalog>;

/**
 * Produse & stoc: singurul loc în care se adaugă și se schimbă ce vinzi. Fiecare produs are codul lui (cel scris la „Comandă nouă”) și câte porții mai sunt.
 * Fără materie primă și ingrediente: la „Gata” scade direct numărul de porții al produsului.
 */
export function StockScreen({ c }: { c: Cat }) {
  const { t, lang } = useI18n(); const [cats, setCats] = useState(false); const [edit, setEdit] = useState<{ id: string; qty?: boolean } | null>(null);
  const [q, setQ] = useState(''); const [onlyLow, setOnlyLow] = useState(false);
  const cooks = useMemo(() => numberCooks(c.cat.stations), [c.cat.stations]);
  const products = useMemo(() => c.cat.menu.filter(m => m.active).sort((a, b) => compareCode(a, b) || a.sort - b.sort), [c.cat.menu]);
  const stock = useMemo(() => new Map(c.cat.stock.map(s => [s.menu_item_id, s])), [c.cat.stock]);
  const levelOf = (m: MenuItem) => { const s = stock.get(m.id); return s ? stockLevel(s) : 'ok'; };
  const low = products.filter(m => levelOf(m) !== 'ok'); const find = q.trim().toLowerCase();
  const shown = (onlyLow && low.length ? low : products).filter(m => !find || m.code?.toLowerCase().startsWith(find) || Object.values(m.names).some(n => n?.toLowerCase().includes(find)));
  const kitchenLangs = [...new Set(c.cat.devices.filter(d => d.role === 'kitchen' && d.station_id).map(d => d.lang))].filter(l => l !== lang) as Lang[];   // limbile în care bucătăria vede produsele
  const editing = edit ? c.menuById.get(edit.id) : undefined;

  if (cats) return <div className="space-y-3">
    <div className="flex items-center gap-2"><button className="btn-ghost !px-3" aria-label={t('common.back')} title={t('common.back')} onClick={() => setCats(false)}><ArrowLeft size={20} strokeWidth={1.9} /></button><div className="h1">{t('menu.categories')}</div></div>
    <CategoryList c={c} /></div>;
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-2"><div className="h1 mr-auto pr-2">{t('nav.stock')}</div>
      {products.length > 8 && <label className="relative min-w-[12rem] flex-1"><Search size={18} strokeWidth={1.9} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ocean-ink2" /><input className="input !pl-10" placeholder={t('prod.search')} aria-label={t('prod.search')} value={q} onChange={e => setQ(e.target.value)} /></label>}
      {low.length > 0 && <button className={`${onlyLow ? 'btn-primary' : 'btn-soft'} !min-h-[48px]`} aria-pressed={onlyLow} onClick={() => setOnlyLow(v => !v)}><Icon n="warn" /> {t('prod.low')}: {low.length}</button>}
      <button className="btn-ghost !min-h-[48px]" onClick={() => setCats(true)}><ListTree size={18} strokeWidth={1.75} /> {t('menu.categories')}</button></div>
    <AddProduct c={c} cooks={cooks} />
    <div className="space-y-[5px]">{shown.map(m => <ProductRow key={m.id} m={m} s={stock.get(m.id)} cook={cooks.length > 1 ? cooks.find(k => k.id === m.station_id) : undefined} kitchenLangs={kitchenLangs} refetch={c.refetch} onEdit={qty => setEdit({ id: m.id, qty })} />)}</div>
    {!products.length ? <EmptyState icon={<Icon n="menu" size={38} />} title={t('empty.noDishes')} hint={t('prod.emptyHint')} /> : !shown.length && <div className="p-6 text-center text-ocean-ink2">{t('prod.noMatch')}</div>}
    {editing && <ProductEditor key={editing.id} c={c} m={editing} cooks={cooks} focusQty={edit!.qty} onClose={() => setEdit(null)} />}
  </div>;
}

function ProductRow({ m, s, cook, kitchenLangs, refetch, onEdit }: { m: MenuItem; s?: StockRow; cook?: Cook; kitchenLangs: Lang[]; refetch: () => Promise<void>; onEdit: (qty?: boolean) => void }) {
  const { t, lang } = useI18n(); const toast = useToast(); const lvl = s ? stockLevel(s) : 'ok'; const color = useCookColor(); const low = '!min-h-[36px] !rounded-xl !px-3 !py-0 text-sm';   // rânduri scunde, ca să încapă cât mai multe produse
  return <Card className={`flex flex-wrap items-center gap-x-2 gap-y-1 !rounded-xl px-1 py-0.5 ${s?.stopped ? 'st-off' : ''}`}>
    <span className="prod-code !h-9 !min-w-[2.75rem] !rounded-lg !text-lg">{m.code ?? '?'}</span>
    <button className="flex min-h-[36px] min-w-[8rem] flex-1 flex-wrap items-center gap-x-3 text-left leading-tight" onClick={() => onEdit()}><span className="font-bold">{pick(m.names, lang)}</span>
      {kitchenLangs.map(l => <span key={l} className="text-sm text-ocean-ink2" title={t('menu.kitchenSees')}>{LANG_FLAGS[l]} {pick({ [l]: m.names[l] } as any, l)}</span>)}{cook && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ocean-ink2"><span className="cook-mini" style={color.style(cook)}>{cook.n}</span>{cook.name}</span>}</button>
    {lvl !== 'ok' && !s?.stopped && <span className="chip chip-warn shrink-0">{t(lvl === 'out' ? 'stock.out' : 'stock.low')}</span>}
    <button className={`${s?.stopped ? 'btn-ok' : 'btn-ghost'} ${low} shrink-0`} disabled={!s} onClick={() => { haptic.tap(); api.setStopped(m.id, !s!.stopped).then(refetch).catch(e => toast(e.message, 'warn')); }}>{s?.stopped ? <><Undo2 size={16} strokeWidth={1.9} /> {t('stock.back')}</> : <><Ban size={16} strokeWidth={1.9} /> {t('stock.stop')}</>}</button>
    <div className="flex justify-end max-md:order-last max-md:w-full">{s?.tracked ? <QtyStepper small value={s.qty} onDelta={d => api.stockAdd(m.id, d).then(refetch)} onSet={n => api.stockSet(m.id, n).then(refetch)} />
      : <button className={`btn-ghost ${low}`} title={t('prod.countHint')} onClick={() => onEdit(true)}>{t('prod.notCounted')}</button>}</div>
    <button className={`btn-soft ${low}`} aria-label={t('common.edit')} title={t('common.edit')} onClick={() => onEdit()}><Icon n="edit" /></button>
  </Card>;
}

/** Produs nou, din trei Enter: Cod (propus singur) → Nume (se traduce singur pentru bucătari) → Stoc (gol = nu se numără). Restul se schimbă din creion. */
function AddProduct({ c, cooks }: { c: Cat; cooks: Cook[] }) {
  type Box = 'code' | 'name' | 'qty';
  const { t, lang } = useI18n(); const toast = useToast();
  const [code, setCode] = useState(''); const [name, setName] = useState(''); const [qty, setQty] = useState('');
  const [note, setNote] = useState<{ box: Box; text: string } | null>(null); const [busy, setBusy] = useState(false); const [added, setAdded] = useState<string | null>(null);
  const refs = { code: useRef<HTMLInputElement>(null), name: useRef<HTMLInputElement>(null), qty: useRef<HTMLInputElement>(null) };
  const focus = (b: Box) => { refs[b].current?.focus(); refs[b].current?.select(); };
  const fail = (box: Box, text: string) => { setNote({ box, text }); haptic.warn(); focus(box); return false; };
  const auto = nextFreeCode(c.cat.menu); const n = code || auto; const owner = c.cat.menu.find(m => m.code === n);
  const taken = owner ? t('menu.codeTaken', { code: n, name: pick(owner.names, lang) }) : null;
  const checkCode = () => (!n ? fail('code', t('menu.codeNeeded')) : !taken || fail('code', taken)); const checkName = () => !!name.trim() || fail('name', t('menu.nameNeeded'));
  async function add() {
    if (busy || !checkCode() || !checkName()) return;
    setBusy(true); setNote(null);
    try {
      const { names, failed } = await completeNames({ [lang]: name.trim() }, lang);
      await api.saveProduct({ names, code: n, station_id: cooks.length === 1 ? cooks[0].id : null, prep_seconds: 600, active: true }, { qty: qty ? +qty : null }, c.cat.restaurant!.id);   // cu mai mulți bucătari, produsul învață din prima comandă la cine merge
      haptic.success(); setAdded(t('prod.added', { code: n, name: name.trim() })); if (failed.length) toast(t('prod.untranslated', { name: name.trim() }), 'info');
      setCode(''); setName(''); setQty(''); focus('code');
    } catch (e: any) { if (/duplicate key/i.test(e.message)) fail('code', t('menu.codeTaken', { code: n, name: '…' })); else toast(e.message, 'warn'); } finally { setBusy(false); }
  }
  const errorOf = (box: Box, live: string | null = null) => (note?.box === box ? note.text : live); const hint = (s: string) => <span className="text-ocean-ink2">{s}</span>;
  const boxes: EntryBox<Box>[] = [
    { id: 'code', width: 'w-[5.25rem] md:w-44', label: t('prod.code'), ref: refs.code, value: code, placeholder: auto, help: hint(code || !auto ? t('prod.codeHint') : t('prod.codeAuto', { n: auto })), error: errorOf('code', code ? taken : null),
      onChange: r => { setCode(cleanCode(r)); setNote(null); }, onClear: () => setCode(''), onEnter: () => { if (checkCode()) focus('name'); } },
    { id: 'name', width: 'min-w-0 flex-1', words: true, label: t('prod.name'), ref: refs.name, value: name, placeholder: t('prod.namePh'), help: added && !name && !code ? <span className="font-semibold text-good"><Icon n="check" /> {added}</span> : hint(t('prod.nameHint')), error: errorOf('name'),
      onChange: r => { setName(r.slice(0, 80)); setNote(null); }, onClear: () => setName(''), onEnter: () => { if (checkName()) focus('qty'); } },
    { id: 'qty', width: 'w-[5.25rem] md:w-48 xl:w-60', label: t('prod.qty'), ref: refs.qty, value: qty, placeholder: '—', keys: 'numeric', help: hint(t('prod.qtyHint')), error: errorOf('qty'),
      onChange: r => setQty(r.normalize('NFKC').replace(/\D/g, '').slice(0, 5)), onClear: () => setQty(''), onEnter: add },
  ];
  const error = boxes.find(b => b.error)?.error;
  return <EntryBar boxes={boxes} busy={busy} phoneHelp={<div className="text-sm">{error ? <span className="font-semibold text-bad" role="alert">{error}</span> : hint(t('prod.qtyHint'))}</div>}
    action={<button className="btn-primary btn-lg max-md:w-full md:!min-h-[60px]" disabled={busy} onClick={add}><Plus size={20} strokeWidth={1.9} /> {t('common.add')}</button>} />;
}
