import { Check, ChevronDown, Eraser, Minus, Pencil, Plus, Send, ShoppingBag, Tag, Trash2, Undo2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Icon, api, Card, EmptyState, Field, LabelTags, Modal, Segmented, TakeawayTag, cleanEntry, compareCode, digitsOnly, dishCode, dishName, haptic, isNewer, mark, matchCook, nextOrderNumber, NO_OWN_TIME, numberCooks, outbox, ownTime, pick, readEntry, signOf, stockLevel, translate, useFit, useIsPhone, useI18n, useOutbox, useToast, LANG_FLAGS, type Cook, type Label, type Lang, type Marked, type NewOrderLine, type OrderItem, type OrdersData, type Sign, type useCatalog, type MenuItem } from '@ro/core';
import { EntryBar, type EntryBox } from './EntryBar';
import { useCookColor } from '../cookColors';
type Cat = ReturnType<typeof useCatalog>;
type BoxId = 'num' | 'code' | 'qty' | 'cook';
interface Line extends NewOrderLine { key: number }
/** Ultima trimitere: `ids` = produsele ei (după ele se găsește comanda în care au ajuns), `key` = cheia ei cât așteaptă internetul. */
interface Sent { key: string; ids: string[]; number: number; cook: string; who: string; pack: boolean | null; lines: Line[] }

/** Comanda începută nu se pierde dacă te uiți pe alt ecran (de ex. la „Comenzi”): rămâne aici până o trimiți sau apeși „Golește”. */
const kept = { num: '', code: '', qty: '', cook: '', pack: null as boolean | null, lines: [] as Line[], sent: null as Sent | null };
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
/** Un produs aflat deja la bucătar, întors în comanda care se scrie. */
const lineOf = (i: OrderItem): Line => ({ key: ++seq, menu_item_id: i.menu_item_id, station_id: i.station_id ?? undefined, qty: i.qty, removed_ingredient_ids: i.removed_ingredient_ids, extra_ids: i.extra_ids, free_note: i.free_note ?? undefined, timer_mode: i.timer_mode, target_seconds: i.target_seconds });

/**
 * Comandă nouă, gândită pentru tastatură: Nr. comandă ⏎, apoi Cod comandă ⏎ Cantitate ⏎ pentru fiecare produs. Enter pe codul gol
 * înseamnă „atât”: cursorul ajunge la Bucătar, unde ⏎ trimite tot. Fără masă.
 * O etichetă albă se scrie după codul produsului: cu minus se scoate ceva (12-30 = „FĂRĂ CEAPĂ”), cu plus se pune în plus (12+30 = „+ CEAPĂ”);
 * „-30” sau „+30” singur o pune pe ultimul produs adăugat. 12E = produsul 12 gătit cu produsul E, pe un singur rând.
 * Numărul unei comenzi aflate la bucătar adaugă produsele la ea. Codul O (sau 0), singur ori lipit de un cod (12O), înseamnă „La pachet” pentru toată comanda; O și P merg și lângă număr.
 * Fără internet comanda rămâne în așteptare și pleacă singură când revine.
 * Ce e scris în casete face parte din comandă (se vede imediat în listă), chiar dacă apeși direct butonul de trimitere.
 * Produsele se pot adăuga și cu o atingere din meniu; bucătarul se poate alege din butoane.
 */
export function NewOrderScreen({ c, data, onGo }: { c: Cat; data?: OrdersData; onGo: (tab: string) => void }) {
  const { t, lang } = useI18n(); const toast = useToast(); const phone = useIsPhone(); const keyboard = !phone && !Capacitor.isNativePlatform();
  const [num, setNum] = useState(kept.num); const [code, setCode] = useState(kept.code); const [qty, setQty] = useState(kept.qty); const [cook, setCook] = useState(kept.cook); const [pack, setPack] = useState(kept.pack);   // „La pachet”: null = nu s-a atins
  const [lines, setLines] = useState<Line[]>(kept.lines); const [sent, setSent] = useState(kept.sent);
  useEffect(() => { Object.assign(kept, { num, code, qty, cook, pack, lines, sent }); }, [num, code, qty, cook, pack, lines, sent]); const waiting = useOutbox();
  const [note, setNote] = useState<{ box: BoxId; text: string } | null>(null); const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<MenuItem | null>(null); const [cookFor, setCookFor] = useState<number | null>(null);   // linia căreia îi alegi alt bucătar
  const [catFilter, setCatFilter] = useState<string>('all'); const [pane, setPane] = useState<'menu' | 'cart'>('menu');
  const refs: Record<BoxId, React.RefObject<HTMLInputElement>> = { num: useRef<HTMLInputElement>(null), code: useRef<HTMLInputElement>(null), qty: useRef<HTMLInputElement>(null), cook: useRef<HTMLInputElement>(null) };
  const focus = (b: BoxId) => { refs[b].current?.focus(); refs[b].current?.select(); };
  useEffect(() => { if (keyboard) focus('num'); }, []); // eslint-disable-line
  const fail = (box: BoxId, text: string) => { setNote({ box, text }); haptic.warn(); focus(box); };

  // ---- 1. numărul: cel scris sau următorul liber. O comandă gata de servit nu ține numărul ocupat: se închide când îl refolosești. Una aflată încă la bucătar (sau care așteaptă internetul) primește produsele scrise acum.
  const max = c.cat.restaurant?.order_number_max ?? 19;
  const active = (data?.orders ?? []).filter(o => !freed.has(o.id));
  const inQueue = (n: number | null) => waiting.filter(w => w.number === n);
  const auto = nextOrderNumber([...active, ...waiting].map(o => o.number), max, Number(localStorage.getItem('ro-last-number') ?? active[active.length - 1]?.number ?? 0)) ?? active.find(o => o.status === 'complete' && !inQueue(o.number).length)?.number ?? null;
  const number = num ? +num : auto; const holder = active.find(o => o.number === number); const queued = inQueue(number); const open = !queued.length && holder && holder.status !== 'complete' ? holder : undefined;
  const adding = !!open || queued.length > 0; const already: (Marked & { id: string; menu_item_id: string; qty: number })[] = open ? data!.items.filter(i => i.order_id === open.id) : queued.flatMap(w => w.items);
  // ---- 2. produsele: cele fixate în listă + cel scris acum în casete (cod și cantitate; cantitatea goală înseamnă 1)
  const coded = useMemo(() => c.cat.menu.filter(m => m.active && m.code != null), [c.cat.menu]);
  const labels = useMemo(() => c.cat.labels.filter(l => l.active).sort(compareCode), [c.cat.labels]); const codedLabels = labels.filter(l => l.code != null);
  const typed = readEntry(code, coded, codedLabels); const withTags = <T extends Marked>(x: T) => typed.tags.reduce((y, g) => mark(y, g.label.id, g.sign), typed.plus ? mark(x, typed.plus.id, '+') : x); const tags = withTags(NO_LABELS); const portions = +qty || 1; const mine = lines.filter(l => c.menuById.has(l.menu_item_id));
  const last = mine[mine.length - 1] as Line | undefined; const onLast = !typed.code && /[+-]/.test(code) && !!last;   // „-30”: eticheta e pentru ultimul produs din comandă
  const packed = typed.pack || (pack ?? (open?.takeaway || queued.some(w => w.takeaway) || false)); const packNow = typed.pack ? true : pack;   // O scris în casetă se vede imediat, fără să aștepte Enter
  /** Comanda, cu tot cu ce e scris acum în casete; `key` = cheia liniei noi. */
  const withTyped = (ls: Line[], key: number) => (typed.item ? addPlain(ls, typed.item, portions, key, tags) : onLast ? ls.map(l => (l.key === last.key ? withTags(l) : l)) : ls);
  const all = withTyped(mine, 0); const count = all.reduce((a, l) => a + l.qty, 0);
  // ---- 3. bucătarul: ales pe linie › scris în casetă › cel din meniu › ultimul folosit. Comanda nu pleacă niciodată „nicăieri”.
  const cooks = useMemo(() => numberCooks(c.cat.stations), [c.cat.stations]); const cookById = (id?: string | null) => (id ? cooks.find(k => k.id === id) : undefined);
  const picked = matchCook(cook, cooks);
  const destOf = (l: Pick<Line, 'menu_item_id' | 'station_id'>): Cook | undefined => cookById(l.station_id) ?? picked ?? cookById(c.menuById.get(l.menu_item_id)?.station_id) ?? cookById(localStorage.getItem('ro-last-cook')) ?? cooks[0];
  const dests = all.length ? cooks.filter(k => all.some(l => destOf(l)?.id === k.id)) : picked ? [picked] : cooks.length === 1 ? cooks : [];
  const who = dests.map(k => k.name).join(' + '); const many = who.length > 26;   // numele nu încap pe buton: în locul lor stau numerele bucătarilor, pe culoarea fiecăruia
  const cart = useFit(5, [.9, .84, .78, .72, .66], [all, already, cookFor, lang, dests.length]);   // primele 5 produse se văd mereu întregi

  const kitchenLangs = [...new Set(c.cat.devices.filter(d => d.role === 'kitchen' && d.station_id).map(d => d.lang))].filter(l => l !== lang) as Lang[];   // limbile în care bucătăria vede preparatele
  const groups = c.cat.categories.filter(k => c.cat.menu.some(m => m.active && m.category_id === k.id)); const group = groups.some(k => k.id === catFilter) ? catFilter : 'all';   // categoriile goale nu ocupă loc
  const items = useMemo(() => c.cat.menu.filter(m => m.active && (group === 'all' || m.category_id === group)).sort((a, b) => compareCode(a, b) || a.sort - b.sort), [c.cat.menu, group]);
  const stockOf = (m: MenuItem) => c.cat.stock.find(s => s.menu_item_id === m.id); const levelOf = (m: MenuItem) => { const s = stockOf(m); return s ? stockLevel(s) : 'ok'; };
  const stopped = (x: { menu_item_id: string; extra_ids: string[] }) => [x.menu_item_id, ...x.extra_ids].map(id => c.menuById.get(id)).find(m => m && stockOf(m)?.stopped);   // „S-a terminat”: nu se mai poate comanda până nu îl pornești
  const plusItems = useMemo(() => coded.filter(m => /^[A-Z]+$/.test(m.code!)).sort(compareCode), [coded]);   // produsele care se scriu ca literă după alt cod: 12E
  const qtyOf = (id: string) => all.reduce((a, l) => (l.menu_item_id === id ? a + l.qty : a), 0);

  /** Litera O sau P (ori „/” din dreapta tastaturii) lângă număr sau la cantitate pune și scoate „La pachet”. */
  function onNum(raw: string) {
    const said = raw.normalize('NFKC'); if (/[op/]/i.test(said)) togglePack();
    const d = digitsOnly(said, 2); if (+d > max) return fail('num', t('order.fast.range', { max }));
    setNum(d); setNote(null);
  }
  /** Schimbă codul din casetă (sau îl lasă la fel) și pune cursorul la capătul lui, ca să scrii mai departe (`focus` ar selecta tot textul). */
  function editCode(next: string, take = keyboard) { flushSync(() => { setNote(null); setCode(next); }); if (take) { refs.code.current?.focus(); refs.code.current?.setSelectionRange(next.length, next.length); } }
  /** Merg și semnele din dreapta tastaturii numerice: „-” și „+” încep o etichetă, „*” sare la cantitate. */
  function onCode(raw: string) {
    const next = raw.normalize('NFKC').trim() === '0' ? '0' : cleanEntry(raw); setNote(null); setCode(typed.code && /^[+-]$/.test(next) ? cleanEntry(code + next) : next);   // întors în casetă, codul e selectat tot: semnul îl continuă, nu îl șterge
    if (typed.item && /[*×]/.test(raw)) focus('qty');
  }
  /** Minus sau plus scris la cantitate se întoarce la cod, pentru etichetă. */
  function onQty(raw: string) { const sign = /[+-]/.exec(cleanEntry(raw)); if (typed.item && sign) return editCode(cleanEntry(code + sign[0]), true); if (/[op/]/i.test(raw.normalize('NFKC'))) togglePack(); setNote(null); setQty(digitsOnly(raw.normalize('NFKC'), 2)); }
  /** Ce e scris în casete intră în comandă, iar cursorul așteaptă alt cod. */
  function addTyped() {
    if (!checkCode()) return; if (!typed.item && !onLast) return focus('code');
    const k = ++seq; haptic.tap(); setNote(null); if (typed.pack) setPack(true); setLines(ls => withTyped(ls, k)); setCode(''); setQty(''); focus('code');
  }
  const codeWith = (list: typeof typed.tags, base = typed.code, o = typed.pack) => base + (o ? 'O' : '') + list.map(g => g.sign + g.label.code).join('');
  /** „La pachet” din buton: ce e scris în casetă rămâne, fără O. */
  function togglePack() { haptic.tap(); setPack(!packed); if (typed.pack) setCode(codeWith(typed.tags, typed.code, false)); }
  /** Butonul unui produs cu literă (E): la fel ca litera scrisă după cod. */
  function togglePlus(m: MenuItem) {
    haptic.tap();
    if (typed.item) { const base = typed.item.code!; if (/\d$/.test(base)) editCode(codeWith(typed.tags, typed.plus === m ? base : base + m.code)); return; }
    if (!last) return fail('code', t('label.needProduct')); if (typed.pack) setPack(true);
    setLines(ls => ls.map(x => (x.key === last.key && x.menu_item_id !== m.id ? mark(x, m.id, signOf(x, m.id) ? null : '+') : x))); editCode('');
  }
  /** Butoanele − și + ale unei etichete: o pun pe produsul scris acum în casetă ori, dacă nu e niciunul, pe ultimul din comandă; încă o apăsare pe același semn o scoate. */
  function toggleLabel(l: Label, sign: Sign) {
    haptic.tap();
    if (typed.code) { const rest = typed.tags.filter(g => g.label !== l); return editCode(codeWith(signOf(tags, l.id) === sign ? rest : [...rest, { label: l, sign }])); }
    if (!last) return fail('code', t('label.needProduct')); if (typed.pack) setPack(true);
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
    const fresh = ++seq; if (typed.pack) setPack(true);
    setLines(withTyped(lines, fresh).map(l => (l.key === (key || fresh) ? { ...l, station_id: id } : l))); setCode(''); setQty(''); setCookFor(null); if (keyboard) focus('cook');
  }
  const addTile = (m: MenuItem) => { if (stockOf(m)?.stopped) return fail('code', t('stock.alertOut', { name: pick(m.names, lang) })); const k = ++seq; haptic.tap(); setNote(null); setLines(ls => addPlain(ls, m, 1, k)); if (keyboard) focus('code'); };
  const reset = () => { setNum(''); setCode(''); setQty(''); setCook(''); setPack(null); setLines([]); setNote(null); setCookFor(null); setPane('menu'); };

  const checkNum = () => { if (number == null) { fail('num', t('order.allBusy')); return false; } return true; };
  const codeError = typed.code && !typed.item ? t('order.fast.unknown', { code: typed.code }) : typed.wrong ? t('label.unknown', { code: typed.wrong }) : code && !typed.code && !last && (!typed.pack || typed.tags.length) ? t('label.needProduct') : null;
  function checkCode() {
    if (codeError) { fail('code', codeError); if (typed.item && typed.wrong) { const at = code.search(new RegExp(`[+-]${typed.wrong}([+-]|$)`)) + 1; refs.code.current?.setSelectionRange(at, at + typed.wrong.length); } return false; }   // se rescrie doar eticheta greșită, nu tot codul
    const gone = all.map(stopped).find(Boolean); if (gone) { fail('code', t('stock.alertOut', { name: pick(gone.names, lang) })); return false; }
    if (!all.length || (qty && !typed.item)) { fail('code', t(coded.length ? 'order.fast.needCode' : 'order.fast.noCodes')); return false; }
    return true;
  }
  /** O tabletă cu o versiune mai veche nu arată tot: ce nu știe ea pleacă și ca mențiune, în limba ei („la pachet”, „fără ceapă”, „+ carne”), altfel bucătarul nu ar afla. */
  function noteFor(l: Line, cookId: string, first: boolean) {
    const older = (v: string) => c.cat.devices.find(d => d.role === 'kitchen' && d.station_id === cookId && isNewer(v, d.app_version))?.lang; const noMinus = older('1.9.5'), noPlus = older('2.0.0');
    const say = [...(noPlus && first && packed ? [translate(noPlus, 'order.takeaway')] : []), ...(noMinus ? l.removed_ingredient_ids.map(id => translate(noMinus, 'label.minus', { x: pick(c.labelById.get(id)?.names, noMinus) })) : []),
      ...(noPlus ? l.extra_ids.flatMap(id => c.menuById.get(id) ?? []).map(m => `+ ${pick(m.names, noPlus)}`) : []), ...(l.free_note?.split(' · ') ?? [])];
    return [...new Set(say)].join(' · ') || undefined;
  }
  async function send() {
    if (busy || !checkNum() || !checkCode()) return;
    if (!cooks.length) return fail('cook', t('order.fast.noCook')); if (cook.trim() && !picked) return fail('cook', t('order.fast.unknownCook', { name: cook.trim() }));
    setBusy(true); setNote(null);
    const key = crypto.randomUUID(); const told = new Set<string>();   // bucătarii care au aflat deja că e la pachet
    const items = all.map(({ key: _, ...line }) => { const station_id = destOf(line)!.id; const first = !told.has(station_id); told.add(station_id); return { ...line, id: crypto.randomUUID(), station_id, free_note: noteFor({ ...line, key: 0 }, station_id, first) }; });
    try {
      const gone = await outbox.send({ key, number: number!, items, takeaway: packNow, order: open?.id ?? null, who, at: new Date().toISOString() });   // o comandă gata, cu același număr, o închide baza de date
      cooks.forEach(k => { const ids = [...new Set(all.filter(l => destOf(l)?.id === k.id && !cookById(c.menuById.get(l.menu_item_id)?.station_id)).map(l => l.menu_item_id))]; if (ids.length) api.setMenuStation(ids, k.id).catch(() => {}); });   // un preparat fără bucătar ține minte către cine a mers
      localStorage.setItem('ro-last-number', String(number)); if (dests.length === 1) localStorage.setItem('ro-last-cook', dests[0].id);
      setSent({ key, ids: items.map(i => i.id), number: number!, cook, who, pack: packNow, lines: all.map(l => ({ ...l, key: ++seq })) });
      if (gone) { haptic.success(); toast(t(adding ? 'order.addedTo' : 'order.sentTo', { n: number!, who }), 'ok', { tag: 'sent' }); } else { haptic.warn(); toast(t('wait.toast', { n: number! }), 'warn', { tag: 'sent' }); }
      reset(); if (keyboard) focus('num');
    } catch (e: any) {
      const m = String(e?.message ?? e); if (/out of range/i.test(m)) fail('num', t('order.fast.range', { max }));
      else fail('cook', /station unavailable/i.test(m) ? t('order.cookGone') : /menu item unavailable/i.test(m) ? t('order.itemGone') : m);
    } finally { setBusy(false); }
  }
  /** Ia înapoi ultima comandă (cât bucătarul nu a terminat nimic din ea) și o pune la loc în casete, gata de corectat. Dacă produsele fuseseră adăugate la alta, vin toate, împreună. */
  const sentIn = sent && data?.items.find(i => i.id === sent.ids[0])?.order_id; const sentNow = sentIn ? active.find(o => o.id === sentIn) : undefined; const stuck = sent ? waiting.find(w => w.key === sent.key) : undefined;
  const canFix = !!stuck || (sentNow?.status === 'open' && !data!.items.some(i => i.order_id === sentNow.id && i.status === 'done'));
  async function fixLast() {
    if (!sent || busy) return; setBusy(true);
    try {
      const others = stuck ? [] : data!.items.filter(i => i.order_id === sentNow!.id && !sent.ids.includes(i.id)).map(lineOf);
      if (stuck) outbox.drop(stuck.key); else { await api.setOrderStatus(sentNow!.id, 'cancelled'); freed.add(sentNow!.id); }
      setNum(String(sent.number)); setCode(''); setQty(''); setCook(sent.cook); setPack(sent.pack ?? (sentNow?.takeaway || null)); setLines([...others, ...sent.lines]); setSent(null); setNote(null); setPane('cart'); if (keyboard) focus('code');
    }
    catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); }
  }

  const color = useCookColor();
  const cookChips = (on: (k: Cook) => boolean, choose: (k: Cook) => void) => <div className="flex flex-wrap gap-1.5">{cooks.map(k => <button key={k.id} type="button" tabIndex={-1} aria-pressed={on(k)} className={`cook-chip ck ${on(k) ? 'cook-chip-on' : ''}`} style={color.style(k)} onClick={() => { haptic.tap(); choose(k); }}><span className="cook-no">{k.n}</span><span className="min-w-0 truncate">{k.name}</span></button>)}</div>;
  const target = typed.item ?? (onLast ? c.menuById.get(last.menu_item_id) : undefined);   // produsul despre care e vorba în caseta de cod
  const halted = typed.item ? stopped({ menu_item_id: typed.item.id, extra_ids: tags.extra_ids }) : undefined; const lvl = target ? levelOf(target) : 'ok';
  const codeHelp = target
    ? <div><div className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b className="text-base leading-tight">{typed.item ? dishName({ menu_item_id: target.id, extra_ids: tags.extra_ids }, c.menuById, lang) : dishName(last!, c.menuById, lang)}</b>
        {halted ? <button type="button" tabIndex={-1} className="btn-soft !min-h-[30px] !px-2.5 !py-0 !text-sm" onClick={() => { haptic.tap(); setNote(null); api.setStopped(halted.id, false).then(c.refetch).catch(e => toast(e.message, 'warn')); editCode(code); }}><Undo2 size={15} strokeWidth={2} /> {t('stock.back')}</button>
          : lvl !== 'ok' && <span className="chip chip-warn !py-0">{t(lvl === 'out' ? 'stock.out' : 'stock.low')}</span>}</div>
      <div className="mt-1 flex flex-wrap gap-1.5">{typed.pack && <TakeawayTag />}<LabelTags of={tags} byId={c.labelById} lang={lang} /></div></div>
    : typed.pack ? <TakeawayTag />
    : <span className={mine.length ? 'text-base font-semibold text-ocean-700' : 'text-ocean-ink2'}>{t(!coded.length ? 'order.fast.noCodes' : mine.length ? 'order.fast.more' : 'order.fast.needCode')}</span>;
  const left = typed.item ? stockOf(typed.item) : undefined; const over = !!left?.tracked && left.qty > 0 && qtyOf(left.menu_item_id) > left.qty;
  const qtyHelp = over ? <span className="chip chip-warn !py-0">{t('order.fast.left', { n: left!.qty })}</span> : <span className="text-ocean-ink2">{typed.item && !qty ? t('order.fast.one') : ''}</span>;
  const cookHelp = cooks.length ? cookChips(k => dests.includes(k), k => { setNote(null); setCook(cook === String(k.n) ? '' : String(k.n)); if (keyboard) focus('cook'); })
    : <button type="button" className="btn-soft" onClick={() => onGo('stations')}><Plus size={18} strokeWidth={1.9} /> {t('stn.addKitchen')}</button>;
  const errorOf = (box: BoxId, live: string | false | null) => (note?.box === box ? note.text : live || null); const numError = errorOf('num', !num && auto == null && t('order.allBusy'));
  /** „La pachet”: pe ecran lat, sub numărul comenzii; pe unul îngust, în comandă. */
  const packButton = (cls: string) => <button type="button" tabIndex={-1} aria-pressed={packed} title={t('order.fast.pack')} className={`pack-row shrink-0 ${packed ? 'pack-row-on' : ''} ${cls}`} onClick={() => { togglePack(); if (keyboard) refs.code.current?.focus(); }}>
    <ShoppingBag size={19} strokeWidth={2} /><span className="flex-1 text-left">{t('order.takeaway')}</span>{packed ? <Check size={19} strokeWidth={2.6} /> : keyboard && <kbd>O</kbd>}</button>;
  const boxes: EntryBox<BoxId>[] = [
    { id: 'num', width: 'w-[4.75rem] md:w-24 lg:w-28 xl:w-40', label: t('order.fast.num'), ref: refs.num, value: num, placeholder: auto == null ? '—' : String(auto), keys: 'numeric', onChange: onNum, onClear: () => onNum(''), onEnter: () => { if (checkNum()) focus('code'); },
      help: <>{adding ? <b className="block text-ocean-700">{t('order.fast.adding', { n: number! })}</b> : !numError && <span className="block text-ocean-ink2">{num && holder ? t('order.fast.reuse', { n: number! }) : !num && auto != null ? t('order.fast.auto', { n: auto }) : ''}</span>}{packButton('pack-small max-lg:!hidden')}</>, keepHelp: true, error: numError },
    { id: 'code', width: 'min-w-0 flex-1 md:min-w-[min(11rem,28%)]', label: t('order.fast.code'), ref: refs.code, value: code, placeholder: '', onChange: onCode, onClear: () => onCode(''), onEnter: () => { if (typed.pack && !typed.item && !onLast) { haptic.tap(); setPack(true); setCode(''); setNote(null); return focus('code'); } if (!checkCode()) return; if (onLast) addTyped(); else focus(code ? 'qty' : 'cook'); },
      help: codeHelp, keepHelp: !!halted, error: errorOf('code', (typed.dead || !typed.code) && codeError) },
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
      <div className={`min-w-0 flex-1 flex-col gap-3 md:min-w-[min(14.5rem,45%)] ${phone && pane !== 'menu' ? 'hidden' : 'flex'}`}>
        <div className="flex max-h-[5.75rem] shrink-0 flex-wrap gap-1.5 overflow-y-auto p-px">{codedLabels.map(l => <LabelChip key={l.id} label={l} sign={signOf(typed.code ? tags : all[all.length - 1] ?? NO_LABELS, l.id)} onSign={s => toggleLabel(l, s)} />)}
          {plusItems.map(m => <LabelChip key={m.id} label={m} onlyPlus sign={signOf(typed.code ? tags : all[all.length - 1] ?? NO_LABELS, m.id)} onSign={() => togglePlus(m)} />)}
          {!codedLabels.length && <button type="button" tabIndex={-1} className="tag-chip gap-2 px-3" onClick={() => onGo('labels')}><Tag size={16} strokeWidth={1.9} /> {t('label.add')}</button>}</div>
        {groups.length > 0 && <div className="flex flex-wrap gap-2"><button className={`${group === 'all' ? 'btn-primary' : 'btn-ghost'} !min-h-[48px]`} onClick={() => setCatFilter('all')}>{t('common.all')}</button>
          {groups.map(k => <button key={k.id} className={`${group === k.id ? 'btn-primary' : 'btn-ghost'} !min-h-[48px]`} onClick={() => setCatFilter(k.id)}>{pick(k.names, lang)}</button>)}</div>}
        <div className="grid flex-1 content-start gap-1 overflow-auto p-0.5" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,225px),1fr))' }}>
          {items.map(m => { const s = stockOf(m); const lvl = levelOf(m); const q = qtyOf(m.id);
            return <div key={m.id} className="relative">
              <button className={`tile ${q ? 'tile-on' : ''} ${lvl === 'out' ? 'tile-off' : ''}`} onClick={() => addTile(m)}>
                {m.code != null && <span className="tile-code">{m.code}</span>}
                <span className="min-w-0 flex-1 break-words text-[15px] font-bold leading-[1.12]">{pick(m.names, lang)}
                  {lvl !== 'ok' && <span className={`block text-xs font-bold ${lvl === 'out' ? 'text-bad' : 'text-warnc'}`}>{lvl === 'out' ? t('stock.out') : `${t('stock.low')}${s ? `: ${s.qty}` : ''}`}</span>}</span>
                {q > 0 && <span className="tile-qty">{q}×</span>}</button>
              <button className="tile-edit" aria-label={t('order.customize')} title={t('order.customize')} onClick={() => setEdit(m)}><Pencil size={15} strokeWidth={1.9} /></button></div>; })}
          {!items.length && <div className="col-span-full"><EmptyState icon={<Icon n="menu" size={38} />} title={t('empty.noDishes')} hint={t('empty.noDishesHint')}><button className="btn-primary" onClick={() => onGo('stock')}><Plus size={18} strokeWidth={1.9} /> {t('guide.go2')}</button></EmptyState></div>}
        </div></div>
      <Card className={`min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3 md:w-[24rem] md:min-w-0 md:flex-initial md:!overflow-hidden lg:w-[27rem] xl:w-[29rem] ${phone && pane !== 'cart' ? 'hidden' : 'flex'} ${packed ? 'st-pack' : ''}`}>
        {packed && <TakeawayTag band className="-mx-3 -mt-3" />}
        <div className="flex min-h-[36px] shrink-0 items-center justify-between gap-2"><div className="h1">{t('order.number')} <span className="text-ocean-700">#{number ?? '—'}</span></div>
          <div className="flex items-center gap-2">{count > 0 && <span className="chip">{t('order.portions', { n: count })}</span>}
            {(all.length > 0 || num || cook || packed) && <button className="btn-ghost !min-h-[36px] !px-2.5 !py-1" aria-label={t('order.clear')} title={t('order.clear')} onClick={() => { reset(); if (keyboard) focus('num'); }}><Eraser size={18} strokeWidth={1.75} /></button>}</div></div>
        {packButton('lg:!hidden')}
        <div ref={cart} className="cart relative flex min-h-0 flex-col gap-[.3em] md:flex-1 md:overflow-auto">
          {!all.length && <div className="flex min-h-[96px] flex-1 items-center justify-center px-4 text-center text-base text-ocean-ink2">{t('order.pickDishes')}</div>}
          {!all.length && sent && <div className="shrink-0 space-y-1 rounded-2xl p-3 text-base surface"><div className="section-label">{t('order.last')}</div>
            <div className="flex items-center justify-between gap-2"><div className="min-w-0 font-bold">#{sent.number} → {sent.who}{stuck && <span className="chip chip-warn ml-2 !py-0 align-middle">{t(stuck.error ? 'wait.refused' : 'wait.title')}</span>}</div>{canFix && <button className="btn-soft !min-h-[40px] shrink-0 !px-3" title={t('order.fixHint')} disabled={busy} onClick={fixLast}><Undo2 size={18} strokeWidth={1.75} /> {t('order.fix')}</button>}</div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ocean-ink2">{sent.lines.map(l => <div key={l.key} className="flex flex-wrap items-center gap-1.5">{l.qty}× {dishName(l, c.menuById, lang)}<LabelTags of={l} byId={c.labelById} lang={lang} /></div>)}</div></div>}
          {[...all].reverse().map(l => { const m = c.menuById.get(l.menu_item_id); const k = destOf(l); const no = stopped(l);
            return <div key={l.key} className="card-in shrink-0 rounded-[.75em] py-[.22em] pl-[.75em] pr-[.3em] surface"><div className="flex items-center justify-between gap-[.5em]"><div className="tag-line flex min-w-0 flex-1 flex-wrap items-center gap-x-[.5em] gap-y-[.12em]">
                  <span className="min-w-0 break-words font-bold leading-tight">{dishName(l, c.menuById, lang)}{m?.code != null && <span className="chip ml-[.45em] !px-[.5em] !py-0 !text-[.78em] !font-bold align-middle">{dishCode(l, c.menuById)}</span>}{no && <span className="chip chip-bad ml-[.45em] !px-[.5em] !py-0 !text-[.78em] align-middle">{t('stock.out')}</span>}</span>
                  <LabelTags of={l} byId={c.labelById} lang={lang} onRemove={id => dropLabel(l.key, id)} />
                  {k && cooks.length > 1 && <button className="inline-flex items-center gap-[.3em] text-[.88em] font-semibold text-ocean-ink2" aria-expanded={cookFor === l.key} title={t('order.otherCook')} onClick={() => setCookFor(cookFor === l.key ? null : l.key)}><span className="cook-mini" style={color.style(k)}>{k.n}</span>{k.name}<ChevronDown size="1.1em" strokeWidth={2.2} className={`transition-transform ${cookFor === l.key ? 'rotate-180' : ''}`} /></button>}
                  {m && kitchenLangs.map(g => <span key={g} className="text-[.88em] text-ocean-ink2" title={t('menu.kitchenSees')}>{LANG_FLAGS[g]} {dishName(l, c.menuById, g)}</span>)}
                  {l.free_note && <span className="text-[.88em] text-ocean-ink2">{l.free_note}</span>}</div>
              <div className="stepper"><button aria-label={l.qty === 1 ? t('order.removeLine') : '−'} onClick={() => bump(l.key, -1)}>{l.qty === 1 ? <Trash2 size="1.15em" strokeWidth={1.75} className="text-bad" /> : <Minus size="1.15em" strokeWidth={2} />}</button><b>{l.qty}</b><button aria-label="+" onClick={() => bump(l.key, 1)}><Plus size="1.15em" strokeWidth={2} /></button></div></div>
              {cookFor === l.key && <div className="mt-2 text-base">{cookChips(x => x.id === k?.id, x => sendLineTo(l.key, x.id))}</div>}</div>; })}
          {adding && <div className="shrink-0 space-y-[.2em] px-[.75em] py-[.4em] text-ocean-ink2"><div className="section-label">{t('order.already')}</div>
            {already.map(i => <div key={i.id} className="flex flex-wrap items-center gap-1.5">{i.qty}× {dishName(i, c.menuById, lang)}<LabelTags of={i} byId={c.labelById} lang={lang} /></div>)}</div>}</div>
        <div className="sticky -bottom-3 z-10 -mx-3 -mb-3 p-3 md:static md:pt-1" style={phone ? { background: 'var(--glass-solid)', borderTop: '1px solid var(--glass-border)' } : undefined}><button className="btn-primary btn-lg w-full" disabled={busy || !all.length} onClick={send}><Send size={20} strokeWidth={1.75} /> <span className="min-w-0 truncate">{busy ? t('order.sending') : adding ? t('order.addTo', { n: number!, who: many ? '' : who }) : dests.length ? t('order.sendTo', { who: many ? '' : who }) : t('order.send')}</span>{many && !busy && dests.map(k => <span key={k.id} className="cook-mini ring-2 ring-white/80" style={color.style(k)} title={k.name}>{k.n}</span>)}</button></div>
      </Card>
    </div>
    {edit && <ItemModal m={edit} labels={labels} cooks={cooks} late={c.cat.restaurant?.late_minutes ?? 20} onClose={() => setEdit(null)} onAdd={l => { const k = ++seq; setLines(ls => [...ls, { ...l, key: k }]); setEdit(null); if (keyboard) focus('code'); }} />}
  </div>;
}

/** Butoanele unei etichete, cu codul și textul ei: „−” (sau textul) o pune ca „FĂRĂ CEAPĂ”, „+” ca „+ CEAPĂ”. Albă cât e pusă pe produs. Un produs cu literă (E) are doar plus. */
function LabelChip({ label, sign, onlyPlus, onSign }: { label: Pick<Label, 'code' | 'names'>; sign: Sign | null; onlyPlus?: boolean; onSign: (s: Sign) => void }) {
  const { t, lang } = useI18n(); const name = pick(label.names, lang); const minus = t('label.minus', { x: name }), plus = `+ ${name}`;
  if (onlyPlus) return <span className={`tag-chip ${sign ? 'tag-chip-on' : ''}`}><button type="button" tabIndex={-1} aria-pressed={!!sign} aria-label={plus} title={plus} onClick={() => onSign('+')}><b>{label.code}</b><span className="min-w-0 break-words">{name}</span><i><Plus size={17} strokeWidth={2.4} /></i></button></span>;
  return <span className={`tag-chip ${sign ? 'tag-chip-on' : ''}`}>
    <button type="button" tabIndex={-1} aria-pressed={sign === '-'} aria-label={minus} title={minus} onClick={() => onSign('-')}>{label.code != null && <b>{label.code}</b>}<span className={`min-w-0 break-words ${label.code == null ? 'pl-2' : ''}`}>{name}</span><i><Minus size={17} strokeWidth={2.4} /></i></button>
    <button type="button" tabIndex={-1} aria-pressed={sign === '+'} aria-label={plus} title={plus} onClick={() => onSign('+')}><i><Plus size={17} strokeWidth={2.4} /></i></button></span>;
}

/** Opțiunile unui produs: câte porții, etichete („fără ceapă”, „+ ceapă”), o mențiune scrisă de mână; „Avansat”: alt bucătar și cronometrul. */
function ItemModal({ m, labels, cooks, late, onClose, onAdd }: { m: MenuItem; labels: Label[]; cooks: Cook[]; /** după câte minute se face roșie o comandă */ late: number; onClose: () => void; onAdd: (l: NewOrderLine) => void }) {
  const { t, lang } = useI18n();
  const [qty, setQty] = useState(1); const [on, setOn] = useState(NO_LABELS);
  const [note, setNote] = useState(''); const [st, setSt] = useState<string>(''); const [mode, setMode] = useState<'up' | 'down'>('down'); const [mins, setMins] = useState(m.prep_seconds === NO_OWN_TIME ? 0 : Math.round(m.prep_seconds / 60));   // 0 = ca la toate comenzile
  const [adv, setAdv] = useState(false);
  const chip = (on: boolean) => `rounded-full border px-4 py-2.5 font-semibold transition active:scale-95 ${on ? 'border-ocean-500 bg-ocean-500 text-white' : 'bg-white/70 border-ocean-200'}`;
  const submit = () => onAdd({ menu_item_id: m.id, station_id: st || undefined, qty, ...on, free_note: note || undefined, timer_mode: mode, target_seconds: mins > 0 ? ownTime(mins) : NO_OWN_TIME });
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
            <Field label={`${t('menu.prep')}`}><input className="input !w-24" type="number" min={1} placeholder={String(late)} value={mins || ''} onChange={e => setMins(Math.max(0, Math.round(+e.target.value || 0)))} /></Field></div></div>}</div>
    </div></Modal>;
}
