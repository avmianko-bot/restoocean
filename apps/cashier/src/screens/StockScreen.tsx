import { ArrowLeft, Ban, Check, ListTree, Pencil, Plus, Search, TriangleAlert, Undo2, UtensilsCrossed } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { api, Card, EmptyState, QtyStepper, LANG_FLAGS, cleanCode, compareCode, completeNames, haptic, nextFreeCode, numberCooks, pick, stockLevel, useI18n, useToast, type Cook, type Lang, type MenuItem, type StockRow, type useCatalog } from '@ro/core';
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

  if (cats) return <div className="space-y-4">
    <div className="head"><button className="ico-btn -ml-1 surface" aria-label={t('common.back')} title={t('common.back')} onClick={() => setCats(false)}><ArrowLeft size={21} strokeWidth={2.2} /></button><h1 className="h1">{t('menu.categories')}</h1></div>
    <CategoryList c={c} /></div>;
  return <div className="flex flex-col gap-4 md:h-full">
    <div className="head"><h1 className="h1 mr-auto">{t('nav.stock')}</h1>
      {low.length > 0 && <button className={onlyLow ? 'btn-primary' : 'btn-soft'} aria-pressed={onlyLow} onClick={() => setOnlyLow(v => !v)}><TriangleAlert size={18} strokeWidth={2.1} /> {t('prod.low')}: {low.length}</button>}
      <button className="btn-soft" onClick={() => setCats(true)}><ListTree size={18} strokeWidth={2.1} /> {t('menu.categories')}</button>
      {products.length > 8 && <label className="relative w-full md:w-[19rem]"><Search size={18} strokeWidth={2.1} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ocean-ink2" /><input className="input !min-h-[44px] !bg-panel !pl-10" placeholder={t('prod.search')} aria-label={t('prod.search')} value={q} onChange={e => setQ(e.target.value)} /></label>}</div>
    <AddProduct c={c} cooks={cooks} />
    {products.length > 0 && <Card className="tbl flex min-h-0 flex-col">
      <div className={`tbl-row tbl-head prod-row max-md:!hidden ${cooks.length > 1 ? '' : 'prod-row-1'}`}><span>{t('prod.code')}</span><span>{t('prod.name')}</span>{cooks.length > 1 && <span className="prod-cook-head">{t('order.fast.cook')}</span>}<span className="text-center">{t('prod.qty')}</span><span /><span /></div>
      <div className="min-h-0 md:overflow-y-auto">{shown.map(m => <ProductRow key={m.id} m={m} s={stock.get(m.id)} many={cooks.length > 1} cook={cooks.find(k => k.id === m.station_id)} kitchenLangs={kitchenLangs} refetch={c.refetch} onEdit={qty => setEdit({ id: m.id, qty })} />)}
        {!shown.length && <div className="p-6 text-center text-ocean-ink2">{t('prod.noMatch')}</div>}</div></Card>}
    {!products.length && <EmptyState icon={<UtensilsCrossed size={34} strokeWidth={1.8} />} title={t('empty.noDishes')} hint={t('prod.emptyHint')} />}
    {editing && <ProductEditor key={editing.id} c={c} m={editing} cooks={cooks} focusQty={edit!.qty} onClose={() => setEdit(null)} />}
  </div>;
}

/** Un rând din tabel: codul, numele (și cum îl vede bucătăria), cine îl gătește, câte porții mai sunt și „S-a terminat”. Numele deschide tot restul. */
function ProductRow({ m, s, many, cook, kitchenLangs, refetch, onEdit }: { m: MenuItem; s?: StockRow; /** mai mulți bucătari: se vede și cine îl gătește */ many: boolean; cook?: Cook; kitchenLangs: Lang[]; refetch: () => Promise<void>; onEdit: (qty?: boolean) => void }) {
  const { t, lang } = useI18n(); const toast = useToast(); const lvl = s ? stockLevel(s) : 'ok'; const color = useCookColor(); const dim = s?.stopped ? 'opacity-50' : '';
  return <div className={`tbl-row prod-row ${many ? '' : 'prod-row-1'}`}>
    <span className={`prod-code ${dim}`}>{m.code ?? '?'}</span>
    <button className="flex min-h-[2.5rem] min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-left" onClick={() => onEdit()}><span className={`row-name break-words ${dim}`}>{pick(m.names, lang)}</span>
      {kitchenLangs.map(l => <span key={l} className="text-sm text-ocean-ink2" title={t('menu.kitchenSees')}>{LANG_FLAGS[l]} {pick({ [l]: m.names[l] } as any, l)}</span>)}{lvl !== 'ok' && !s?.stopped && <span className="chip chip-warn">{t(lvl === 'out' ? 'stock.out' : 'stock.low')}</span>}</button>
    {many && <span className="prod-cook">{cook ? <><span className="cook-mini" style={color.style(cook)}>{cook.n}</span><span className="min-w-0 truncate">{cook.name}</span></> : <span className="text-off">—</span>}</span>}
    <div className="prod-qty">{s?.tracked ? <QtyStepper value={s.qty} onDelta={d => api.stockAdd(m.id, d).then(refetch)} onSet={n => api.stockSet(m.id, n).then(refetch)} />
      : <button className="flex h-9 w-full items-center justify-center rounded-lg px-2 font-semibold text-off transition-colors hover:bg-panel2 hover:text-ocean-ink" title={t('prod.countHint')} onClick={() => onEdit(true)}>{t('prod.notCounted')}</button>}</div>
    <button className={`${s?.stopped ? 'btn-primary' : 'btn-soft'} prod-stop !min-h-[36px] !px-2 !py-0`} disabled={!s} onClick={() => { haptic.tap(); api.setStopped(m.id, !s!.stopped).then(refetch).catch(e => toast(e.message, 'warn')); }}>{s?.stopped ? <><Undo2 size={16} strokeWidth={2.2} /> {t('stock.back')}</> : <><Ban size={16} strokeWidth={2.2} /> {t('stock.stop')}</>}</button>
    <button className="ico-btn prod-edit !h-9 !w-9" aria-label={t('common.edit')} title={t('common.edit')} onClick={() => onEdit()}><Pencil size={17} strokeWidth={2.1} /></button>
  </div>;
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
  const errorOf = (box: Box, live: string | null = null) => (note?.box === box ? note.text : live);
  const boxes: EntryBox<Box>[] = [
    { id: 'code', width: 'w-[5.25rem] shrink-0 md:w-36', label: t('prod.code'), ref: refs.code, value: code, placeholder: auto, error: errorOf('code', code ? taken : null),
      onChange: r => { setCode(cleanCode(r)); setNote(null); }, onClear: () => setCode(''), onEnter: () => { if (checkCode()) focus('name'); } },
    { id: 'name', width: 'min-w-0 flex-1', words: true, label: t('prod.name'), ref: refs.name, value: name, placeholder: t('prod.namePh'), error: errorOf('name'),
      onChange: r => { setName(r.slice(0, 80)); setNote(null); }, onClear: () => setName(''), onEnter: () => { if (checkName()) focus('qty'); } },
    { id: 'qty', width: 'w-[5.25rem] shrink-0 md:w-36', label: t('prod.qty'), ref: refs.qty, value: qty, placeholder: '—', keys: 'numeric', sends: true, error: errorOf('qty'),
      onChange: r => setQty(r.normalize('NFKC').replace(/\D/g, '').slice(0, 5)), onClear: () => setQty(''), onEnter: add },
  ];
  const fresh = added && !name && !code;
  return <EntryBar boxes={boxes} busy={busy} on={!!fresh} line={at => fresh ? <span className="flex items-center gap-2 font-bold"><Check size={18} strokeWidth={2.8} className="shrink-0 text-ocean-700" />{added}</span>
      : <span className="text-ocean-ink2">{at === 'name' ? t('prod.nameHint') : at === 'qty' ? t('prod.qtyHint') : code || !auto ? t('prod.codeHint') : t('prod.codeAuto', { n: auto })}</span>}
    action={<button className="btn-primary btn-lg max-md:w-full md:!min-h-[60px]" disabled={busy} onClick={add}><Plus size={21} strokeWidth={2.4} /> {t('common.add')}</button>} />;
}
