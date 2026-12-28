import { ChevronDown, Eraser, Minus, Pencil, Plus, Send, Tag, Trash2, Undo2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Icon, api, Card, EmptyState, Field, LabelTags, Modal, Segmented, cleanEntry, compareCode, digitsOnly, haptic, isNewer, mark, matchCook, nextOrderNumber, numberCooks, pick, readEntry, signOf, stockLevel, translate, useIsPhone, useI18n, useToast, LANG_FLAGS, type Cook, type Label, type Lang, type Marked, type NewOrderLine, type OrdersData, type Sign, type useCatalog, type MenuItem } from '@ro/core';
import { EntryBar, type EntryBox } from './EntryBar';
type Cat = ReturnType<typeof useCatalog>;
type BoxId = 'num' | 'code' | 'qty' | 'cook';
interface Line extends NewOrderLine { key: number }
interface Sent { id: string; number: number; cook: string; who: string; lines: Line[] }

/** Comanda începută nu se pierde dacă te uiți pe alt ecran (de ex. la „Comenzi”): rămâne aici până o trimiți sau apeși „Golește”. */
const kept = { num: '', code: '', qty: '', cook: '', lines: [] as Line[], sent: null as Sent | null };
const freed = new Set<string>();   // comenzi luate înapoi de aici: numărul lor e liber imediat, înainte să se reîncarce lista
let seq = 0;

const NO_LABELS: Marked = { removed_ingredient_ids: [], extra_ids: [] };
const sameIds = (a: string[], b: string[]) => a.length === b.length && a.every(id => b.includes(id));
const isPlain = (l: Line, m: MenuItem, on: Marked) => l.menu_item_id === m.id && !l.station_id && !l.free_note && sameIds(l.removed_ingredient_ids, on.removed_ingredient_ids) && sameIds(l.extra_ids, on.extra_ids) && l.timer_mode === 'down' && l.target_seconds === m.prep_seconds;
/** Adaugă porții dintr-un produs; dacă e deja în comandă la fel (și cu aceleași etichete), crește cantitatea lui. Linia atinsă ultima stă mereu la capăt: pe ea se pune o etichetă scrisă singură („-30”, „+30”). */
function addPlain(ls: Line[], m: MenuItem, qty: number, key: number, on = NO_LABELS): Line[] {
  const same = ls.find(l => isPlain(l, m, on));
  return same ? [...ls.filter(l => l !== same), { ...same, qty: Math.min(99, same.qty + qty) }] : [...ls, { key, menu_item_id: m.id, qty, ...on, timer_mode: 'down', target_seconds: m.prep_seconds }];
}

/**
 * Comandă nouă, gândită pentru tastatură: Nr. comandă ⏎, apoi Cod comandă ⏎ Cantitate ⏎ pentru fiecare produs. Enter pe codul gol
 * înseamnă „atât”: cursorul ajunge la Bucătar, unde ⏎ trimite tot. Fără masă.
 * O etichetă albă se scrie după codul produsului: cu minus se scoate ceva (12-30 = „FĂRĂ CEAPĂ”), cu plus se pune în plus (12+30 = „+ CEAPĂ”);
 * „-30” sau „+30” singur o pune pe ultimul produs adăugat.
 * Ce e scris în casete face parte din comandă (se vede imediat în listă), chiar dacă apeși direct butonul de trimitere.
 * Produsele se pot adăuga și cu o atingere din meniu; bucătarul se poate alege din butoane.
 */
export function NewOrderScreen({ c, data, onGo }: { c: Cat; data?: OrdersData; onGo: (tab: string) => void }) {
  const { t, lang } = useI18n(); const toast = useToast(); const phone = useIsPhone(); const keyboard = !phone && !Capacitor.isNativePlatform();
  const [num, setNum] = useState(kept.num); const [code, setCode] = useState(kept.code); const [qty, setQty] = useState(kept.qty); const [cook, setCook] = useState(kept.cook);
  const [lines, setLines] = useState<Line[]>(kept.lines); const [sent, setSent] = useState(kept.sent);
  useEffect(() => { Object.assign(kept, { num, code, qty, cook, lines, sent }); }, [num, code, qty, cook, lines, sent]);
  const [note, setNote] = useState<{ box: BoxId; text: string } | null>(null); const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<MenuItem | null>(null); const [cookFor, setCookFor] = useState<number | null>(null);   // linia căreia îi alegi alt bucătar
  const [catFilter, setCatFilter] = useState<string>('all'); const [pane, setPane] = useState<'menu' | 'cart'>('menu');
  const refs: Record<BoxId, React.RefObject<HTMLInputElement>> = { num: useRef<HTMLInputElement>(null), code: useRef<HTMLInputElement>(null), qty: useRef<HTMLInputElement>(null), cook: useRef<HTMLInputElement>(null) };
  const focus = (b: BoxId) => { refs[b].current?.focus(); refs[b].current?.select(); };
  useEffect(() => { if (keyboard) focus('num'); }, []); // eslint-disable-line
  const fail = (box: BoxId, text: string) => { setNote({ box, text }); haptic.warn(); focus(box); };

  // ---- 1. numărul: cel scris sau următorul liber. O comandă gata de servit nu ține numărul ocupat: se închide când îl refolosești.
  const max = c.cat.restaurant?.order_number_max ?? 19;
  const active = (data?.orders ?? []).filter(o => !freed.has(o.id));
  const auto = nextOrderNumber(active.map(o => o.number), max, Number(localStorage.getItem('ro-last-number') ?? active[active.length - 1]?.number ?? 0)) ?? active.find(o => o.status === 'complete')?.number ?? null;
  const number = num ? +num : auto; const holder = active.find(o => o.number === number); const numBusy = !!holder && holder.status !== 'complete';
  // ---- 2. produsele: cele fixate în listă + cel scris acum în casete (cod și cantitate; cantitatea goală înseamnă 1)
  const coded = useMemo(() => c.cat.menu.filter(m => m.active && m.code != null), [c.cat.menu]);
  const labels = useMemo(() => c.cat.labels.filter(l => l.active).sort(compareCode), [c.cat.labels]); const codedLabels = labels.filter(l => l.code != null);
  const typed = readEntry(code, coded, codedLabels); const withTags = <T extends Marked>(x: T) => typed.tags.reduce((y, g) => mark(y, g.label.id, g.sign), x); const tags = withTags(NO_LABELS); const portions = +qty || 1; const mine = lines.filter(l => c.menuById.has(l.menu_item_id));
  const last = mine[mine.length - 1] as Line | undefined; const onLast = /^[+-]/.test(code) && !!last;   // „-30”: eticheta e pentru ultimul produs din comandă
  /** Comanda, cu tot cu ce e scris acum în casete; `key` = cheia liniei noi. */
  const withTyped = (ls: Line[], key: number) => (typed.item ? addPlain(ls, typed.item, portions, key, tags) : onLast ? ls.map(l => (l.key === last.key ? withTags(l) : l)) : ls);
  const all = withTyped(mine, 0); const count = all.reduce((a, l) => a + l.qty, 0);
  // ---- 3. bucătarul: ales pe linie › scris în casetă › cel din meniu › ultimul folosit. Comanda nu pleacă niciodată „nicăieri”.
  const cooks = useMemo(() => numberCooks(c.cat.stations), [c.cat.stations]); const cookById = (id?: string | null) => (id ? cooks.find(k => k.id === id) : undefined);
  const picked = matchCook(cook, cooks);
  const destOf = (l: Pick<Line, 'menu_item_id' | 'station_id'>): Cook | undefined => cookById(l.station_id) ?? picked ?? cookById(c.menuById.get(l.menu_item_id)?.station_id) ?? cookById(localStorage.getItem('ro-last-cook')) ?? cooks[0];
  const dests = all.length ? cooks.filter(k => all.some(l => destOf(l)?.id === k.id)) : picked ? [picked] : cooks.length === 1 ? cooks : [];
  const who = dests.map(k => k.name).join(' + ');

  const kitchenLangs = [...new Set(c.cat.devices.filter(d => d.role === 'kitchen' && d.station_id).map(d => d.lang))].filter(l => l !== lang) as Lang[];   // limbile în care bucătăria vede preparatele
  const groups = c.cat.categories.filter(k => c.cat.menu.some(m => m.active && m.category_id === k.id)); const group = groups.some(k => k.id === catFilter) ? catFilter : 'all';   // categoriile goale nu ocupă loc
  const items = useMemo(() => c.cat.menu.filter(m => m.active && (group === 'all' || m.category_id === group)).sort((a, b) => compareCode(a, b) || a.sort - b.sort), [c.cat.menu, group]);
  const stockOf = (m: MenuItem) => c.cat.stock.find(s => s.menu_item_id === m.id); const levelOf = (m: MenuItem) => { const s = stockOf(m); return s ? stockLevel(s) : 'ok'; };
  const qtyOf = (id: string) => all.reduce((a, l) => (l.menu_item_id === id ? a + l.qty : a), 0);

  function onNum(raw: string) {
    const d = digitsOnly(raw.normalize('NFKC'), 2); if (+d > max) return fail('num', t('order.fast.range', { max }));
    setNum(d); setNote(null);
  }
  /** Schimbă codul din casetă (sau îl lasă la fel) și pune cursorul la capătul lui, ca să scrii mai departe (`focus` ar selecta tot textul). */
  function editCode(next: string, take = keyboard) { flushSync(() => { setNote(null); setCode(next); }); if (take) { refs.code.current?.focus(); refs.code.current?.setSelectionRange(next.length, next.length); } }
  /** Merg și semnele din dreapta tastaturii numerice: „-” și „+” încep o etichetă, „*” sare la cantitate. */
  function onCode(raw: string) {
    const next = cleanEntry(raw); setNote(null); setCode(typed.code && /^[+-]$/.test(next) ? cleanEntry(code + next) : next);   // întors în casetă, codul e selectat tot: semnul îl continuă, nu îl șterge
    if (typed.item && /[*×]/.test(raw)) focus('qty');
  }
  /** Minus sau plus scris la cantitate se întoarce la cod, pentru etichetă. */
  function onQty(raw: string) { const sign = /[+-]/.exec(cleanEntry(raw)); if (typed.item && sign) return editCode(cleanEntry(code + sign[0]), true); setNote(null); setQty(digitsOnly(raw.normalize('NFKC'), 2)); }
  /** Ce e scris în casete intră în comandă, iar cursorul așteaptă alt cod. */
  function addTyped() {
    if (!checkCode()) return; if (!typed.item && !onLast) return focus('code');
    const k = ++seq; haptic.tap(); setNote(null); setLines(ls => withTyped(ls, k)); setCode(''); setQty(''); focus('code');
  }
  const codeWith = (list: typeof typed.tags) => typed.code + list.map(g => g.sign + g.label.code).join('');
  /** Butoanele − și + ale unei etichete: o pun pe produsul scris acum în casetă ori, dacă nu e niciunul, pe ultimul din comandă; încă o apăsare pe același semn o scoate. */
  function toggleLabel(l: Label, sign: Sign) {
    haptic.tap();
    if (typed.code) { const rest = typed.tags.filter(g => g.label !== l); return editCode(codeWith(signOf(tags, l.id) === sign ? rest : [...rest, { label: l, sign }])); }
    if (!last) return fail('code', t('label.needProduct'));
    setLines(ls => withTyped(ls, 0).map(x => (x.key === last.key ? mark(x, l.id, signOf(x, l.id) === sign ? null : sign) : x))); editCode('');
  }
  /** O atingere pe eticheta albă din comandă o scoate. */
  function dropLabel(key: number, id: string) {
    haptic.tap(); setLines(ls => ls.map(l => (l.key === key ? mark(l, id, null) : l)));
    editCode(key === 0 || (onLast && key === last.key) ? codeWith(typed.tags.filter(g => g.label.id !== id)) : code);
  }
  /** +/− pe o linie din comandă; la 0 linia dispare. Cheia 0 = produsul scris acum în casete. Cursorul se întoarce în casetă: rămas pe buton, un Enter l-ar apăsa încă o dată. */
  function bump(key: number, d: number) {
    haptic.tap();
    if (key === 0) { const q = portions + d; setQty(q <= 1 ? '' : String(Math.min(99, q))); return editCode(q <= 0 ? '' : code); }
    setLines(ls => ls.flatMap(l => (l.key !== key ? [l] : l.qty + d <= 0 ? [] : [{ ...l, qty: Math.min(99, l.qty + d) }]))); editCode(code);
  }
  /** Doar linia aceasta merge la alt bucătar. */
  function sendLineTo(key: number, id: string) {
    const fresh = ++seq;
    setLines(withTyped(lines, fresh).map(l => (l.key === (key || fresh) ? { ...l, station_id: id } : l))); setCode(''); setQty(''); setCookFor(null); if (keyboard) focus('cook');
  }
  const addTile = (m: MenuItem) => { const k = ++seq; haptic.tap(); setNote(null); setLines(ls => addPlain(ls, m, 1, k)); if (keyboard) focus('code'); };
  const reset = () => { setNum(''); setCode(''); setQty(''); setCook(''); setLines([]); setNote(null); setCookFor(null); setPane('menu'); };

  const checkNum = () => { if (number == null) { fail('num', t('order.allBusy')); return false; } if (numBusy) { fail('num', t('order.fast.busy', { n: number })); return false; } return true; };
  const codeError = typed.code && !typed.item ? t('order.fast.unknown', { code: typed.code }) : typed.wrong ? t('label.unknown', { code: typed.wrong }) : code && !typed.code && !last ? t('label.needProduct') : null;
  function checkCode() {
    if (codeError) { fail('code', codeError); if (typed.item && typed.wrong) { const at = code.search(new RegExp(`[+-]${typed.wrong}([+-]|$)`)) + 1; refs.code.current?.setSelectionRange(at, at + typed.wrong.length); } return false; }   // se rescrie doar eticheta greșită, nu tot codul
    if (!all.length || (qty && !typed.item)) { fail('code', t(coded.length ? 'order.fast.needCode' : 'order.fast.noCodes')); return false; }
    return true;
  }
  /** O tabletă cu versiunea de dinainte de 1.9.5 nu arată ce se scoate: pentru ea „fără ceapă” pleacă și ca mențiune, în limba ei, altfel bucătarul ar pune ceapa. */
  function noteFor(l: Line, cookId: string) {
    const old = c.cat.devices.find(d => d.role === 'kitchen' && d.station_id === cookId && isNewer('1.9.5', d.app_version)); if (!old) return l.free_note;
    const without = l.removed_ingredient_ids.map(id => translate(old.lang, 'label.minus', { x: pick(c.labelById.get(id)?.names, old.lang) }));
    return [...without, l.free_note].filter(Boolean).join(' · ') || undefined;
  }
  async function send() {
    if (busy || !checkNum() || !checkCode()) return;
    if (!cooks.length) return fail('cook', t('order.fast.noCook')); if (cook.trim() && !picked) return fail('cook', t('order.fast.unknownCook', { name: cook.trim() }));
    setBusy(true); setNote(null);
    try {
      if (holder) await api.setOrderStatus(holder.id, 'served');   // era gata de servit: numărul se eliberează
      const id = await api.createOrder(number!, '', '', all.map(l => { const { key, ...line } = l; const station_id = destOf(l)!.id; return { ...line, station_id, free_note: noteFor(l, station_id) }; }));
      cooks.forEach(k => { const ids = [...new Set(all.filter(l => destOf(l)?.id === k.id && !cookById(c.menuById.get(l.menu_item_id)?.station_id)).map(l => l.menu_item_id))]; if (ids.length) api.setMenuStation(ids, k.id).catch(() => {}); });   // un preparat fără bucătar ține minte către cine a mers
      localStorage.setItem('ro-last-number', String(number)); if (dests.length === 1) localStorage.setItem('ro-last-cook', dests[0].id);
      setSent({ id, number: number!, cook, who, lines: all.map(l => ({ ...l, key: ++seq })) });
      haptic.success(); toast(t('order.sentTo', { n: number!, who }), 'ok', { tag: 'sent' }); reset(); if (keyboard) focus('num');
    } catch (e: any) {
      const m = String(e?.message ?? e); if (!num) setNum(String(number));   // la reluare se trimite cu același număr: dacă de fapt ajunsese, apare ca ocupat, nu pleacă de două ori
      if (/duplicate|unique/i.test(m)) fail('num', t('order.fast.busy', { n: number! }));
      else fail('cook', /station unavailable/i.test(m) ? t('order.cookGone') : /menu item unavailable/i.test(m) ? t('order.itemGone') : /abort|timeout|timed out/i.test(m) ? t('order.unsure') : /fetch|network|load failed/i.test(m) ? t('order.notSent') : m);
    } finally { setBusy(false); }
  }
  /** Ia înapoi ultima comandă (cât bucătarul nu a terminat nimic din ea) și o pune la loc în casete, gata de corectat. */
  const sentNow = sent ? active.find(o => o.id === sent.id) : undefined;
  const canFix = sentNow?.status === 'open' && !data!.items.some(i => i.order_id === sentNow.id && i.status === 'done');
  async function fixLast() {
    if (!sent || busy) return; setBusy(true);
    try { await api.setOrderStatus(sent.id, 'cancelled'); freed.add(sent.id); setNum(String(sent.number)); setCode(''); setQty(''); setCook(sent.cook); setLines(sent.lines); setSent(null); setNote(null); setPane('cart'); if (keyboard) focus('code'); }
    catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); }
  }

  const cookChips = (on: (k: Cook) => boolean, choose: (k: Cook) => void) => <div className="flex flex-wrap gap-1.5">{cooks.map(k => <button key={k.id} type="button" tabIndex={-1} aria-pressed={on(k)} className={`cook-chip ${on(k) ? 'cook-chip-on' : ''}`} onClick={() => { haptic.tap(); choose(k); }}><span className="cook-no">{k.n}</span><span className="min-w-0 truncate">{k.name}</span></button>)}</div>;
  const target = typed.item ?? (onLast ? c.menuById.get(last.menu_item_id) : undefined);   // produsul despre care e vorba în caseta de cod
  const codeHelp = target
    ? <div><div className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b className="text-base leading-tight">{pick(target.names, lang)}</b>{levelOf(target) !== 'ok' && <span className="chip chip-warn !py-0">{t(levelOf(target) === 'out' ? 'stock.out' : 'stock.low')}</span>}</div>
      <div className="mt-1 flex flex-wrap gap-1.5"><LabelTags of={tags} byId={c.labelById} lang={lang} /></div></div>
    : <span className={mine.length ? 'text-base font-semibold text-ocean-700' : 'text-ocean-ink2'}>{t(!coded.length ? 'order.fast.noCodes' : mine.length ? 'order.fast.more' : 'order.fast.needCode')}</span>;
  const left = typed.item ? stockOf(typed.item) : undefined; const over = !!left?.tracked && left.qty > 0 && qtyOf(left.menu_item_id) > left.qty;
  const qtyHelp = over ? <span className="chip chip-warn !py-0">{t('order.fast.left', { n: left!.qty })}</span> : <span className="text-ocean-ink2">{typed.item && !qty ? t('order.fast.one') : ''}</span>;
  const cookHelp = cooks.length ? cookChips(k => dests.includes(k), k => { setNote(null); setCook(cook === String(k.n) ? '' : String(k.n)); if (keyboard) focus('cook'); })
    : <button type="button" className="btn-soft" onClick={() => onGo('stations')}><Plus size={18} strokeWidth={1.9} /> {t('stn.addKitchen')}</button>;
  const errorOf = (box: BoxId, live: string | false | null) => (note?.box === box ? note.text : live || null);
  const boxes: EntryBox<BoxId>[] = [
    { id: 'num', width: 'w-[4.75rem] md:w-24 lg:w-28 xl:w-40', label: t('order.fast.num'), ref: refs.num, value: num, placeholder: auto == null ? '—' : String(auto), keys: 'numeric', onChange: onNum, onClear: () => onNum(''), onEnter: () => { if (checkNum()) focus('code'); },
      help: <span className="text-ocean-ink2">{num && holder && !numBusy ? t('order.fast.reuse', { n: number! }) : !num && auto != null ? t('order.fast.auto', { n: auto }) : ''}</span>, error: errorOf('num', !num && auto == null && t('order.allBusy')) },
    { id: 'code', width: 'min-w-0 flex-1 md:min-w-[11rem]', label: t('order.fast.code'), ref: refs.code, value: code, placeholder: '', onChange: onCode, onClear: () => onCode(''), onEnter: () => { if (!checkCode()) return; if (onLast) addTyped(); else focus(code ? 'qty' : 'cook'); },
      help: codeHelp, error: errorOf('code', (typed.dead || (code && !typed.code && !last)) && codeError) },
    { id: 'qty', width: 'w-[4.25rem] md:w-24 lg:w-28 xl:w-36', skip: !typed.code, label: t('common.qty'), ref: refs.qty, value: qty, placeholder: typed.item ? '1' : '', keys: 'numeric', onChange: onQty, onClear: () => setQty(''), onEnter: addTyped,
      help: qtyHelp, error: null },
    { id: 'cook', width: 'w-[4.75rem] md:w-44 lg:w-60 xl:w-80', keepHelp: true, label: t('order.fast.cook'), ref: refs.cook, value: cook, placeholder: dests.map(k => k.n).join('+'), onChange: raw => { if (/^[+-]$/.test(raw)) return editCode(cleanEntry(code + raw), true); setCook(raw.slice(0, 40)); setNote(null); }, onClear: () => setCook(''), onEnter: send,
      help: cookHelp, error: errorOf('cook', !!cook.trim() && !!cooks.length && !picked && t('order.fast.unknownCook', { name: cook.trim() })) },
  ];
  const error = boxes.find(b => b.error)?.error;

  return <div className="flex h-full flex-col gap-2 md:gap-3">
    <EntryBar boxes={boxes} busy={busy} phoneHelp={<><div className="text-sm">{error ? <span className="font-semibold text-bad" role="alert">{error}</span> : codeHelp}</div>{cookHelp}</>} />
    {phone && <Segmented value={pane} options={[{ id: 'menu', label: t('nav.menu') }, { id: 'cart', label: <>{t('order.number')} #{number ?? '—'}{count > 0 && <span className="ml-1.5 rounded-full bg-ocean-500 px-2 text-sm text-white">{count}</span>}</> }]} onChange={setPane} />}
    <div className="flex min-h-0 flex-1 gap-3">
      <div className={`min-w-0 flex-1 flex-col gap-3 ${phone && pane !== 'menu' ? 'hidden' : 'flex'}`}>
        <div className="flex max-h-[5.75rem] shrink-0 flex-wrap gap-1.5 overflow-y-auto p-px">{codedLabels.map(l => <LabelChip key={l.id} label={l} sign={signOf(typed.code ? tags : all[all.length - 1] ?? NO_LABELS, l.id)} onSign={s => toggleLabel(l, s)} />)}
          {!codedLabels.length && <button type="button" tabIndex={-1} className="tag-chip gap-2 px-3" onClick={() => onGo('labels')}><Tag size={16} strokeWidth={1.9} /> {t('label.add')}</button>}</div>
        {groups.length > 0 && <div className="flex flex-wrap gap-2"><button className={`${group === 'all' ? 'btn-primary' : 'btn-ghost'} !min-h-[48px]`} onClick={() => setCatFilter('all')}>{t('common.all')}</button>
          {groups.map(k => <button key={k.id} className={`${group === k.id ? 'btn-primary' : 'btn-ghost'} !min-h-[48px]`} onClick={() => setCatFilter(k.id)}>{pick(k.names, lang)}</button>)}</div>}
        <div className="grid flex-1 content-start gap-3 overflow-auto p-1.5 pt-2.5" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))' }}>
          {items.map(m => { const s = stockOf(m); const lvl = levelOf(m); const q = qtyOf(m.id);
            return <div key={m.id} className="relative">
              <button className={`tile ${q ? 'tile-on' : ''} ${lvl === 'out' ? 'tile-off' : ''}`} onClick={() => addTile(m)}>
                <span className="flex items-center gap-1.5">{m.code != null && <span className="chip !px-2.5 !py-0.5 !text-base !font-extrabold">{m.code}</span>}{q > 0 && <span className="chip !bg-ocean-500 !px-2.5 !py-0 !text-base !font-extrabold !text-white">{q}×</span>}</span>
                <span className="block"><span className="block text-lg font-bold leading-tight">{pick(m.names, lang)}</span>
                  {lvl !== 'ok' && <span className="chip chip-warn mt-1">{lvl === 'out' ? t('stock.out') : `${t('stock.low')}${s ? `: ${s.qty}` : ''}`}</span>}</span></button>
              <button className="tile-edit" aria-label={t('order.customize')} title={t('order.customize')} onClick={() => setEdit(m)}><Pencil size={16} strokeWidth={1.9} /></button></div>; })}
          {!items.length && <div className="col-span-full"><EmptyState icon={<Icon n="menu" size={38} />} title={t('empty.noDishes')} hint={t('empty.noDishesHint')}><button className="btn-primary" onClick={() => onGo('stock')}><Plus size={18} strokeWidth={1.9} /> {t('guide.go2')}</button></EmptyState></div>}
        </div></div>
      <Card className={`min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3 md:w-[24rem] md:flex-none md:shrink-0 md:overflow-hidden lg:w-[27rem] ${phone && pane !== 'cart' ? 'hidden' : 'flex'}`}>
        <div className="flex min-h-[40px] shrink-0 items-center justify-between gap-2"><div className="h1">{t('order.number')} <span className="text-ocean-700">#{number ?? '—'}</span></div>
          <div className="flex items-center gap-2">{count > 0 && <span className="chip !text-base">{t('order.portions', { n: count })}</span>}
            {(all.length > 0 || num || cook) && <button className="btn-ghost !min-h-[40px] !px-2.5" aria-label={t('order.clear')} title={t('order.clear')} onClick={() => { reset(); if (keyboard) focus('num'); }}><Eraser size={18} strokeWidth={1.75} /></button>}</div></div>
        <div className="flex min-h-0 flex-col gap-1.5 md:flex-1 md:overflow-auto">
          {!all.length && <div className="flex min-h-[96px] flex-1 items-center justify-center px-4 text-center text-ocean-ink2">{t('order.pickDishes')}</div>}
          {!all.length && sent && <div className="shrink-0 space-y-1 rounded-2xl p-3 surface"><div className="section-label">{t('order.last')}</div>
            <div className="flex items-center justify-between gap-2"><div className="min-w-0 font-bold">#{sent.number} → {sent.who}</div>{canFix && <button className="btn-soft !min-h-[40px] shrink-0 !px-3" title={t('order.fixHint')} disabled={busy} onClick={fixLast}><Undo2 size={18} strokeWidth={1.75} /> {t('order.fix')}</button>}</div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ocean-ink2">{sent.lines.map(l => <div key={l.key} className="flex flex-wrap items-center gap-1.5">{l.qty}× {pick(c.menuById.get(l.menu_item_id)?.names, lang)}<LabelTags of={l} byId={c.labelById} lang={lang} /></div>)}</div></div>}
          {[...all].reverse().map(l => { const m = c.menuById.get(l.menu_item_id); const k = destOf(l);
            return <div key={l.key} className="card-in shrink-0 rounded-xl py-1.5 pl-3 pr-1.5 surface"><div className="flex items-center justify-between gap-2"><div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <span className="min-w-0 break-words text-base font-bold leading-tight">{pick(m?.names, lang)}{m?.code != null && <span className="chip ml-2 !px-2 !py-0 !text-xs !font-bold align-middle">{m.code}</span>}</span>
                  <LabelTags of={l} byId={c.labelById} lang={lang} onRemove={id => dropLabel(l.key, id)} />
                  {k && cooks.length > 1 && <button className="inline-flex min-h-[26px] items-center gap-1 font-semibold text-ocean-700" aria-expanded={cookFor === l.key} title={t('order.otherCook')} onClick={() => setCookFor(cookFor === l.key ? null : l.key)}>→ {k.name}<ChevronDown size={15} strokeWidth={2.2} className={`transition-transform ${cookFor === l.key ? 'rotate-180' : ''}`} /></button>}
                  {m && kitchenLangs.map(g => <span key={g} className="text-ocean-ink2" title={t('menu.kitchenSees')}>{LANG_FLAGS[g]} {pick({ [g]: m.names[g] } as any, g)}</span>)}
                  {l.free_note && <span className="text-ocean-ink2">{l.free_note}</span>}</div>
              <div className="stepper"><button aria-label={l.qty === 1 ? t('order.removeLine') : '−'} onClick={() => bump(l.key, -1)}>{l.qty === 1 ? <Trash2 size={18} strokeWidth={1.75} className="text-bad" /> : <Minus size={18} strokeWidth={2} />}</button><b>{l.qty}</b><button aria-label="+" onClick={() => bump(l.key, 1)}><Plus size={18} strokeWidth={2} /></button></div></div>
              {cookFor === l.key && <div className="mt-2">{cookChips(x => x.id === k?.id, x => sendLineTo(l.key, x.id))}</div>}</div>; })}</div>
        <div className="sticky -bottom-3 z-10 -mx-3 -mb-3 p-3 md:static md:pt-1" style={phone ? { background: 'var(--glass-solid)', borderTop: '1px solid var(--glass-border)' } : undefined}><button className="btn-primary btn-lg w-full" disabled={busy || !all.length} onClick={send}><Send size={20} strokeWidth={1.75} /> <span className="min-w-0 truncate">{busy ? t('order.sending') : dests.length ? t('order.sendTo', { who }) : t('order.send')}</span></button></div>
      </Card>
    </div>
    {edit && <ItemModal m={edit} labels={labels} cooks={cooks} onClose={() => setEdit(null)} onAdd={l => { const k = ++seq; setLines(ls => [...ls, { ...l, key: k }]); setEdit(null); if (keyboard) focus('code'); }} />}
  </div>;
}

/** Butoanele unei etichete, cu codul și textul ei: „−” (sau textul) o pune ca „FĂRĂ CEAPĂ”, „+” ca „+ CEAPĂ”. Albă cât e pusă pe produs. */
function LabelChip({ label, sign, onSign }: { label: Label; sign: Sign | null; onSign: (s: Sign) => void }) {
  const { t, lang } = useI18n(); const name = pick(label.names, lang); const minus = t('label.minus', { x: name }), plus = `+ ${name}`;
  return <span className={`tag-chip ${sign ? 'tag-chip-on' : ''}`}>
    <button type="button" tabIndex={-1} aria-pressed={sign === '-'} aria-label={minus} title={minus} onClick={() => onSign('-')}>{label.code != null && <b>{label.code}</b>}<span className={`min-w-0 break-words ${label.code == null ? 'pl-2' : ''}`}>{name}</span><i><Minus size={17} strokeWidth={2.4} /></i></button>
    <button type="button" tabIndex={-1} aria-pressed={sign === '+'} aria-label={plus} title={plus} onClick={() => onSign('+')}><i><Plus size={17} strokeWidth={2.4} /></i></button></span>;
}

/** Opțiunile unui produs: câte porții, etichete („fără ceapă”, „+ ceapă”), o mențiune scrisă de mână; „Avansat”: alt bucătar și cronometrul. */
function ItemModal({ m, labels, cooks, onClose, onAdd }: { m: MenuItem; labels: Label[]; cooks: Cook[]; onClose: () => void; onAdd: (l: NewOrderLine) => void }) {
  const { t, lang } = useI18n();
  const [qty, setQty] = useState(1); const [on, setOn] = useState(NO_LABELS);
  const [note, setNote] = useState(''); const [st, setSt] = useState<string>(''); const [mode, setMode] = useState<'up' | 'down'>('down'); const [mins, setMins] = useState(Math.round(m.prep_seconds / 60));
  const [adv, setAdv] = useState(false);
  const chip = (on: boolean) => `rounded-full border px-4 py-2.5 font-semibold transition active:scale-95 ${on ? 'bg-teal-100 text-teal-900 border-teal-300' : 'bg-white/70 border-ocean-200'}`;
  const submit = () => onAdd({ menu_item_id: m.id, station_id: st || undefined, qty, ...on, free_note: note || undefined, timer_mode: mode, target_seconds: Math.max(1, mins) * 60 });
  return <Modal title={pick(m.names, lang)} onClose={onClose} footer={<button className="btn-primary btn-lg w-full" onClick={submit}>{t('order.add')} · {qty}×</button>}>
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3"><b>{t('common.qty')}</b>
        <div className="stepper"><button aria-label="−" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={20} strokeWidth={2} /></button><b className="!text-2xl">{qty}</b><button aria-label="+" onClick={() => setQty(Math.min(99, qty + 1))}><Plus size={20} strokeWidth={2} /></button></div></div>
      {labels.length > 0 && <div><div className="label">{t('nav.labels')}</div><div className="flex flex-wrap gap-1.5">{labels.map(l => <LabelChip key={l.id} label={l} sign={signOf(on, l.id)} onSign={s => setOn(x => mark(x, l.id, signOf(x, l.id) === s ? null : s))} />)}</div></div>}
      <Field label={t('order.note')}><input className="input" placeholder={t('order.notePh')} value={note} onChange={e => setNote(e.target.value)} /></Field>
      <div><button className="flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 text-left font-semibold surface" onClick={() => setAdv(a => !a)} aria-expanded={adv}>{t('order.advanced')}<ChevronDown size={18} strokeWidth={2} className={`transition-transform ${adv ? 'rotate-180' : ''}`} /></button>
        {adv && <div className="card-in mt-3 space-y-4">
          <div><div className="label">{t('order.station')}</div><div className="flex flex-wrap gap-2"><button className={chip(!st)} onClick={() => setSt('')}>{t('order.stationAuto')}</button>{cooks.map(x => <button key={x.id} className={chip(st === x.id)} onClick={() => setSt(x.id)}>{x.n} · {x.name}</button>)}</div></div>
          <div className="flex flex-wrap items-end gap-3"><Segmented value={mode} options={[{ id: 'down', label: <><Icon n="hourglass" /> {t('order.timerDown')}</> }, { id: 'up', label: <><Icon n="timer" /> {t('order.timerUp')}</> }]} onChange={setMode} />
            <Field label={`${t('menu.prep')}`}><input className="input !w-24" type="number" min={1} value={mins} onChange={e => setMins(+e.target.value)} /></Field></div></div>}</div>
    </div></Modal>;
}
