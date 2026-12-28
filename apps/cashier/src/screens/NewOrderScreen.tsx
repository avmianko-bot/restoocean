import { ChevronDown, Eraser, Minus, Pencil, Plus, Send, Trash2, Undo2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, api, Card, EmptyState, Field, Modal, Segmented, digitsOnly, haptic, matchCode, matchCook, nextOrderNumber, numberCooks, pick, stockLevel, useIsPhone, useI18n, useToast, LANG_FLAGS, type Cook, type Lang, type NewOrderLine, type OrdersData, type useCatalog, type MenuItem } from '@ro/core';
import { EntryBar, type EntryBox } from './EntryBar';
type Cat = ReturnType<typeof useCatalog>;
type BoxId = 'num' | 'code' | 'qty' | 'cook';
interface Line extends NewOrderLine { key: number }
interface Sent { id: string; number: number; cook: string; who: string; lines: Line[] }

/** Comanda începută nu se pierde dacă te uiți pe alt ecran (de ex. la „Comenzi”): rămâne aici până o trimiți sau apeși „Golește”. */
const kept = { num: '', code: '', qty: '', cook: '', lines: [] as Line[], sent: null as Sent | null };
const freed = new Set<string>();   // comenzi luate înapoi de aici: numărul lor e liber imediat, înainte să se reîncarce lista
let seq = 0;

const isPlain = (l: Line, m: MenuItem) => l.menu_item_id === m.id && !l.station_id && !l.free_note && !l.extra_ids.length && l.timer_mode === 'down' && l.target_seconds === m.prep_seconds;
/** Adaugă porții dintr-un preparat fără opțiuni; dacă e deja în comandă la fel, crește cantitatea lui. */
function addPlain(ls: Line[], m: MenuItem, qty: number, key: number): Line[] {
  if (ls.some(l => isPlain(l, m))) return ls.map(l => (isPlain(l, m) ? { ...l, qty: Math.min(99, l.qty + qty) } : l));
  return [...ls, { key, menu_item_id: m.id, qty, extra_ids: [], timer_mode: 'down', target_seconds: m.prep_seconds }];
}

/**
 * Comandă nouă, gândită pentru tastatură: Nr. comandă ⏎, apoi Cod comandă ⏎ Cantitate ⏎ pentru fiecare produs. Enter pe codul gol
 * înseamnă „atât”: cursorul ajunge la Bucătar, unde ⏎ trimite tot. Fără masă.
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
  const typed = matchCode(code, coded); const portions = +qty || 1; const mine = lines.filter(l => c.menuById.has(l.menu_item_id));
  const all = typed.item ? addPlain(mine, typed.item, portions, 0) : mine; const count = all.reduce((a, l) => a + l.qty, 0);
  const unknown = (d: string) => t('order.fast.unknown', { code: d });
  // ---- 3. bucătarul: ales pe linie › scris în casetă › cel din meniu › ultimul folosit. Comanda nu pleacă niciodată „nicăieri”.
  const cooks = useMemo(() => numberCooks(c.cat.stations), [c.cat.stations]); const cookById = (id?: string | null) => (id ? cooks.find(k => k.id === id) : undefined);
  const picked = matchCook(cook, cooks);
  const destOf = (l: Pick<Line, 'menu_item_id' | 'station_id'>): Cook | undefined => cookById(l.station_id) ?? picked ?? cookById(c.menuById.get(l.menu_item_id)?.station_id) ?? cookById(localStorage.getItem('ro-last-cook')) ?? cooks[0];
  const dests = all.length ? cooks.filter(k => all.some(l => destOf(l)?.id === k.id)) : picked ? [picked] : cooks.length === 1 ? cooks : [];
  const who = dests.map(k => k.name).join(' + ');

  const kitchenLangs = [...new Set(c.cat.devices.filter(d => d.role === 'kitchen' && d.station_id).map(d => d.lang))].filter(l => l !== lang) as Lang[];   // limbile în care bucătăria vede preparatele
  const groups = c.cat.categories.filter(k => c.cat.menu.some(m => m.active && m.category_id === k.id)); const group = groups.some(k => k.id === catFilter) ? catFilter : 'all';   // categoriile goale nu ocupă loc
  const items = useMemo(() => c.cat.menu.filter(m => m.active && (group === 'all' || m.category_id === group)).sort((a, b) => (a.code ?? 1e9) - (b.code ?? 1e9) || a.sort - b.sort), [c.cat.menu, group]);
  const stockOf = (m: MenuItem) => c.cat.stock.find(s => s.menu_item_id === m.id); const levelOf = (m: MenuItem) => { const s = stockOf(m); return s ? stockLevel(s) : 'ok'; };
  const qtyOf = (id: string) => all.reduce((a, l) => (l.menu_item_id === id ? a + l.qty : a), 0);

  function onNum(raw: string) {
    const d = digitsOnly(raw.normalize('NFKC'), 2); if (+d > max) return fail('num', t('order.fast.range', { max }));
    setNum(d); setNote(null);
  }
  /** Merg și semnele din dreapta tastaturii numerice: „*” sare la cantitate, „+” pune produsul în comandă, ca Enter la cantitate. */
  function onCode(raw: string) {
    setNote(null); setCode(digitsOnly(raw.normalize('NFKC')));
    if (typed.item && /[*xX×]/.test(raw)) focus('qty'); else if (typed.item && raw.includes('+')) addTyped();
  }
  function onQty(raw: string) { setNote(null); setQty(digitsOnly(raw.normalize('NFKC'), 2)); if (raw.includes('+')) addTyped(); }
  /** Produsul din casete intră în comandă, iar cursorul așteaptă alt cod. */
  function addTyped() {
    const m = typed.item; if (!m) return void (checkCode() && focus('code'));
    const k = ++seq; haptic.tap(); setNote(null); setLines(ls => addPlain(ls, m, portions, k)); setCode(''); setQty(''); focus('code');
  }
  /** +/− pe o linie din comandă; la 0 linia dispare. Cheia 0 = produsul scris acum în casete. */
  function bump(key: number, d: number) {
    haptic.tap();
    if (key === 0) { const q = portions + d; if (q <= 0) setCode(''); return setQty(q <= 1 ? '' : String(Math.min(99, q))); }
    setLines(ls => ls.flatMap(l => (l.key !== key ? [l] : l.qty + d <= 0 ? [] : [{ ...l, qty: Math.min(99, l.qty + d) }])));
  }
  /** Doar linia aceasta merge la alt bucătar. */
  function sendLineTo(key: number, id: string) {
    const fresh = ++seq; const base = typed.item ? addPlain(lines, typed.item, portions, fresh) : lines;
    setLines(base.map(l => (l.key === (key || fresh) ? { ...l, station_id: id } : l))); setCode(''); setQty(''); setCookFor(null); if (keyboard) focus('cook');
  }
  const addTile = (m: MenuItem) => { const k = ++seq; haptic.tap(); setNote(null); setLines(ls => addPlain(ls, m, 1, k)); if (keyboard) focus('code'); };
  const reset = () => { setNum(''); setCode(''); setQty(''); setCook(''); setLines([]); setNote(null); setCookFor(null); setPane('menu'); };

  const checkNum = () => { if (number == null) { fail('num', t('order.allBusy')); return false; } if (numBusy) { fail('num', t('order.fast.busy', { n: number })); return false; } return true; };
  const checkCode = () => { if (code && !typed.item) { fail('code', unknown(code)); return false; } if (!all.length || (qty && !code)) { fail('code', t(coded.length ? 'order.fast.needCode' : 'order.fast.noCodes')); return false; } return true; };
  async function send() {
    if (busy || !checkNum() || !checkCode()) return;
    if (!cooks.length) return fail('cook', t('order.fast.noCook')); if (cook.trim() && !picked) return fail('cook', t('order.fast.unknownCook', { name: cook.trim() }));
    setBusy(true); setNote(null);
    try {
      if (holder) await api.setOrderStatus(holder.id, 'served');   // era gata de servit: numărul se eliberează
      const id = await api.createOrder(number!, '', '', all.map(({ key, ...l }) => ({ ...l, station_id: destOf(l)!.id })));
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
  const codeHelp = typed.item
    ? <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b className="text-base leading-tight">{pick(typed.item.names, lang)}</b>{levelOf(typed.item) !== 'ok' && <span className="chip chip-warn !py-0">{t(levelOf(typed.item) === 'out' ? 'stock.out' : 'stock.low')}</span>}</span>
    : <span className={mine.length ? 'text-base font-semibold text-ocean-700' : 'text-ocean-ink2'}>{t(!coded.length ? 'order.fast.noCodes' : mine.length ? 'order.fast.more' : 'order.fast.needCode')}</span>;
  const left = typed.item ? stockOf(typed.item) : undefined; const over = !!left?.tracked && left.qty > 0 && qtyOf(left.menu_item_id) > left.qty;
  const qtyHelp = over ? <span className="chip chip-warn !py-0">{t('order.fast.left', { n: left!.qty })}</span> : <span className="text-ocean-ink2">{typed.item && !qty ? t('order.fast.one') : ''}</span>;
  const cookHelp = cooks.length ? cookChips(k => dests.includes(k), k => { setNote(null); setCook(cook === String(k.n) ? '' : String(k.n)); if (keyboard) focus('cook'); })
    : <button type="button" className="btn-soft" onClick={() => onGo('stations')}><Plus size={18} strokeWidth={1.9} /> {t('stn.addKitchen')}</button>;
  const errorOf = (box: BoxId, live: string | false | null) => (note?.box === box ? note.text : live || null);
  const boxes: EntryBox<BoxId>[] = [
    { id: 'num', width: 'w-[4.75rem] md:w-24 lg:w-28 xl:w-40', label: t('order.fast.num'), ref: refs.num, value: num, placeholder: auto == null ? '—' : String(auto), keys: 'numeric', onChange: onNum, onClear: () => onNum(''), onEnter: () => { if (checkNum()) focus('code'); },
      help: <span className="text-ocean-ink2">{num && holder && !numBusy ? t('order.fast.reuse', { n: number! }) : !num && auto != null ? t('order.fast.auto', { n: auto }) : ''}</span>, error: errorOf('num', !num && auto == null && t('order.allBusy')) },
    { id: 'code', width: 'min-w-0 flex-1', label: t('order.fast.code'), ref: refs.code, value: code, placeholder: '', keys: 'numeric', onChange: onCode, onClear: () => onCode(''), onEnter: () => { if (checkCode()) focus(code ? 'qty' : 'cook'); },
      help: codeHelp, error: errorOf('code', !!code && !typed.prefix && unknown(code)) },
    { id: 'qty', width: 'w-[4.25rem] md:w-24 lg:w-28 xl:w-36', skip: !code, label: t('common.qty'), ref: refs.qty, value: qty, placeholder: typed.item ? '1' : '', keys: 'numeric', onChange: onQty, onClear: () => setQty(''), onEnter: addTyped,
      help: qtyHelp, error: null },
    { id: 'cook', width: 'w-[4.75rem] md:w-44 lg:w-60 xl:w-80', keepHelp: true, label: t('order.fast.cook'), ref: refs.cook, value: cook, placeholder: dests.map(k => k.n).join('+'), onChange: raw => { if (raw === '+') return focus('code'); setCook(raw.slice(0, 40)); setNote(null); }, onClear: () => setCook(''), onEnter: send,
      help: cookHelp, error: errorOf('cook', !!cook.trim() && !!cooks.length && !picked && t('order.fast.unknownCook', { name: cook.trim() })) },
  ];
  const error = boxes.find(b => b.error)?.error;

  return <div className="flex h-full flex-col gap-2 md:gap-3">
    <EntryBar boxes={boxes} busy={busy} phoneHelp={<><div className="text-sm">{error ? <span className="font-semibold text-bad" role="alert">{error}</span> : codeHelp}</div>{cookHelp}</>} />
    {phone && <Segmented value={pane} options={[{ id: 'menu', label: t('nav.menu') }, { id: 'cart', label: <>{t('order.number')} #{number ?? '—'}{count > 0 && <span className="ml-1.5 rounded-full bg-ocean-500 px-2 text-sm text-white">{count}</span>}</> }]} onChange={setPane} />}
    <div className="flex min-h-0 flex-1 gap-3">
      <div className={`min-w-0 flex-1 flex-col gap-3 ${phone && pane !== 'menu' ? 'hidden' : 'flex'}`}>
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
      <Card className={`min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 md:w-[24rem] md:flex-none md:shrink-0 md:overflow-hidden lg:w-[27rem] ${phone && pane !== 'cart' ? 'hidden' : 'flex'}`}>
        <div className="flex min-h-[40px] shrink-0 items-center justify-between gap-2"><div className="h1">{t('order.number')} <span className="text-ocean-700">#{number ?? '—'}</span></div>
          <div className="flex items-center gap-2">{count > 0 && <span className="chip !text-base">{t('order.portions', { n: count })}</span>}
            {(all.length > 0 || num || cook) && <button className="btn-ghost !min-h-[40px] !px-2.5" aria-label={t('order.clear')} title={t('order.clear')} onClick={() => { reset(); if (keyboard) focus('num'); }}><Eraser size={18} strokeWidth={1.75} /></button>}</div></div>
        <div className="flex min-h-0 flex-col gap-2 md:flex-1 md:overflow-auto">
          {!all.length && <div className="flex min-h-[96px] flex-1 items-center justify-center px-4 text-center text-ocean-ink2">{t('order.pickDishes')}</div>}
          {!all.length && sent && <div className="shrink-0 space-y-1 rounded-2xl p-3 surface"><div className="section-label">{t('order.last')}</div>
            <div className="flex items-center justify-between gap-2"><div className="min-w-0 font-bold">#{sent.number} → {sent.who}</div>{canFix && <button className="btn-soft !min-h-[40px] shrink-0 !px-3" title={t('order.fixHint')} disabled={busy} onClick={fixLast}><Undo2 size={18} strokeWidth={1.75} /> {t('order.fix')}</button>}</div>
            <div className="text-sm text-ocean-ink2">{sent.lines.map(l => `${l.qty}× ${pick(c.menuById.get(l.menu_item_id)?.names, lang)}`).join(', ')}</div></div>}
          {[...all].reverse().map(l => { const m = c.menuById.get(l.menu_item_id); const k = destOf(l);
            const mods = [...l.extra_ids.map(i => `+ ${pick(c.extraById.get(i)?.names, lang)}`), l.free_note].filter(Boolean).join(' · ');
            return <div key={l.key} className="card-in shrink-0 rounded-2xl p-3 surface"><div className="flex items-start justify-between gap-3"><div className="min-w-0 flex-1">
                <div className="font-bold leading-tight">{pick(m?.names, lang)}{m?.code != null && <span className="chip ml-2 !px-2 !py-0 !text-xs !font-bold align-middle">{m.code}</span>}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm">
                  {k && (cooks.length > 1 ? <button className="inline-flex min-h-[32px] items-center gap-1 font-semibold text-ocean-700" aria-expanded={cookFor === l.key} title={t('order.otherCook')} onClick={() => setCookFor(cookFor === l.key ? null : l.key)}>→ {k.name}<ChevronDown size={15} strokeWidth={2.2} className={`transition-transform ${cookFor === l.key ? 'rotate-180' : ''}`} /></button> : <span className="font-semibold text-ocean-700">→ {k.name}</span>)}
                  {m && kitchenLangs.map(g => <span key={g} className="text-ocean-ink2" title={t('menu.kitchenSees')}>{LANG_FLAGS[g]} {pick({ [g]: m.names[g] } as any, g)}</span>)}</div>
                {mods && <div className="text-sm text-ocean-ink2">{mods}</div>}</div>
              <div className="stepper"><button aria-label={l.qty === 1 ? t('order.removeLine') : '−'} onClick={() => bump(l.key, -1)}>{l.qty === 1 ? <Trash2 size={18} strokeWidth={1.75} className="text-bad" /> : <Minus size={18} strokeWidth={2} />}</button><b>{l.qty}</b><button aria-label="+" onClick={() => bump(l.key, 1)}><Plus size={18} strokeWidth={2} /></button></div></div>
              {cookFor === l.key && <div className="mt-2">{cookChips(x => x.id === k?.id, x => sendLineTo(l.key, x.id))}</div>}</div>; })}</div>
        <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 px-4 pb-4 pt-3 md:static" style={phone ? { background: 'var(--glass-solid)', borderTop: '1px solid var(--glass-border)' } : undefined}><button className="btn-primary btn-lg w-full" disabled={busy || !all.length} onClick={send}><Send size={20} strokeWidth={1.75} /> <span className="min-w-0 truncate">{busy ? t('order.sending') : dests.length ? t('order.sendTo', { who }) : t('order.send')}</span></button></div>
      </Card>
    </div>
    {edit && <ItemModal m={edit} c={c} cooks={cooks} onClose={() => setEdit(null)} onAdd={l => { const k = ++seq; setLines(ls => [...ls, { ...l, key: k }]); setEdit(null); if (keyboard) focus('code'); }} />}
  </div>;
}

/** Opțiunile unui produs: câte porții, extra, mențiune (ex. „fără ceapă”); „Avansat”: alt bucătar și cronometrul. */
function ItemModal({ m, c, cooks, onClose, onAdd }: { m: MenuItem; c: Cat; cooks: Cook[]; onClose: () => void; onAdd: (l: NewOrderLine) => void }) {
  const { t, lang } = useI18n();
  const extras = c.cat.extras.filter(e => e.active && (!c.cat.extraItems.some(x => x.extra_id === e.id) || c.cat.extraItems.some(x => x.extra_id === e.id && x.item_id === m.id)));
  const [qty, setQty] = useState(1); const [ex, setEx] = useState<string[]>([]);
  const [note, setNote] = useState(''); const [st, setSt] = useState<string>(''); const [mode, setMode] = useState<'up' | 'down'>('down'); const [mins, setMins] = useState(Math.round(m.prep_seconds / 60));
  const [adv, setAdv] = useState(false);
  const chip = (on: boolean) => `rounded-full border px-4 py-2.5 font-semibold transition active:scale-95 ${on ? 'bg-teal-100 text-teal-900 border-teal-300' : 'bg-white/70 border-ocean-200'}`;
  const submit = () => onAdd({ menu_item_id: m.id, station_id: st || undefined, qty, extra_ids: ex, free_note: note || undefined, timer_mode: mode, target_seconds: Math.max(1, mins) * 60 });
  return <Modal title={pick(m.names, lang)} onClose={onClose} footer={<button className="btn-primary btn-lg w-full" onClick={submit}>{t('order.add')} · {qty}×</button>}>
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3"><b>{t('common.qty')}</b>
        <div className="stepper"><button aria-label="−" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={20} strokeWidth={2} /></button><b className="!text-2xl">{qty}</b><button aria-label="+" onClick={() => setQty(Math.min(99, qty + 1))}><Plus size={20} strokeWidth={2} /></button></div></div>
      {extras.length > 0 && <div><div className="label">{t('order.extra')}</div><div className="flex flex-wrap gap-2">{extras.map(e => <button key={e.id} className={chip(ex.includes(e.id))} onClick={() => setEx(x => (x.includes(e.id) ? x.filter(y => y !== e.id) : [...x, e.id]))}>+ {pick(e.names, lang)}</button>)}</div></div>}
      <Field label={t('order.note')}><input className="input" placeholder={t('order.notePh')} value={note} onChange={e => setNote(e.target.value)} /></Field>
      <div><button className="flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 text-left font-semibold surface" onClick={() => setAdv(a => !a)} aria-expanded={adv}>{t('order.advanced')}<ChevronDown size={18} strokeWidth={2} className={`transition-transform ${adv ? 'rotate-180' : ''}`} /></button>
        {adv && <div className="card-in mt-3 space-y-4">
          <div><div className="label">{t('order.station')}</div><div className="flex flex-wrap gap-2"><button className={chip(!st)} onClick={() => setSt('')}>{t('order.stationAuto')}</button>{cooks.map(x => <button key={x.id} className={chip(st === x.id)} onClick={() => setSt(x.id)}>{x.n} · {x.name}</button>)}</div></div>
          <div className="flex flex-wrap items-end gap-3"><Segmented value={mode} options={[{ id: 'down', label: <><Icon n="hourglass" /> {t('order.timerDown')}</> }, { id: 'up', label: <><Icon n="timer" /> {t('order.timerUp')}</> }]} onChange={setMode} />
            <Field label={`${t('menu.prep')}`}><input className="input !w-24" type="number" min={1} value={mins} onChange={e => setMins(+e.target.value)} /></Field></div></div>}</div>
    </div></Modal>;
}
