import { ArrowLeftRight, ChevronDown, Eraser, Hourglass, Minus, Pencil, Plus, Send, ShoppingBag, Tag, Timer, Trash2, Undo2, UtensilsCrossed } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { api, EmptyState, Field, LabelTags, Modal, OrderBand, Qty, Segmented, TakeawayTag, cleanEntry, compareCode, digitsOnly, dishCode, dishName, haptic, isNewer, mark, matchCook, nextOrderNumber, NO_OWN_TIME, numberCooks, outbox, ownTime, pick, readEntry, signOf, stockLevel, translate, useFit, useIsPhone, useI18n, useOutbox, useToast, LANG_FLAGS, type Cook, type Label, type Lang, type Marked, type NewOrderLine, type OrderItem, type OrdersData, type Sign, type useCatalog, type MenuItem } from '@ro/core';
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
 * înseamnă „atât”: cu un singur bucătar comanda pleacă direct, iar cu mai mulți cursorul ajunge la Bucătar, unde ⏎ trimite tot. Fără masă.
 * O etichetă albă se scrie după codul produsului: cu minus se scoate ceva (12-30 = „FĂRĂ CEAPĂ”), cu plus se pune în plus (12+30 = „+ CEAPĂ”);
 * „-30” sau „+30” singur o pune pe ultimul produs adăugat. 12E = produsul 12 gătit cu produsul E, pe un singur rând.
 * Numărul unei comenzi aflate la bucătar adaugă produsele la ea. Codul O (sau 0), singur ori lipit de un cod (12O), înseamnă „La pachet” pentru toată comanda; O și P merg și lângă număr.
 * Fără internet comanda rămâne în așteptare și pleacă singură când revine.
 * Ce e scris în casete face parte din comandă (se vede imediat în listă), chiar dacă apeși direct butonul de trimitere.
 * Produsele se pot adăuga și cu o atingere din meniu; bucătarul se poate alege din butoane.
 */
export function NewOrderScreen({ c, data, onGo }: { c: Cat; data?: OrdersData; onGo: (tab: string) => void }) {
  const { t, n: many, lang } = useI18n(); const toast = useToast(); const phone = useIsPhone(); const keyboard = !phone && !Capacitor.isNativePlatform();
  const [num, setNum] = useState(kept.num); const [code, setCode] = useState(kept.code); const [qty, setQty] = useState(kept.qty); const [cook, setCook] = useState(kept.cook); const [pack, setPack] = useState(kept.pack);   // „La pachet”: null = nu s-a atins
  const [lines, setLines] = useState<Line[]>(kept.lines); const [sent, setSent] = useState(kept.sent);
  useEffect(() => { Object.assign(kept, { num, code, qty, cook, pack, lines, sent }); }, [num, code, qty, cook, pack, lines, sent]); const waiting = useOutbox();
  const [note, setNote] = useState<{ box: BoxId; text: string } | null>(null); const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<MenuItem | null>(null); const [cookFor, setCookFor] = useState<number | null>(null);   // linia căreia îi alegi alt bucătar
  const [catFilter, setCatFilter] = useState<string>('all'); const [view, setView] = useState<'menu' | 'cart'>('menu');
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
  const solo = cooks.length === 1, picked = matchCook(cook, cooks); useEffect(() => { if (solo) setCook(''); }, [solo]);   // un singur bucătar: nu e nimic de ales, deci nici casetă
  const destOf = (l: Pick<Line, 'menu_item_id' | 'station_id'>): Cook | undefined => cookById(l.station_id) ?? picked ?? cookById(c.menuById.get(l.menu_item_id)?.station_id) ?? cookById(localStorage.getItem('ro-last-cook')) ?? cooks[0];
  const dests = all.length ? cooks.filter(k => all.some(l => destOf(l)?.id === k.id)) : picked ? [picked] : cooks.length === 1 ? cooks : [];
  const who = dests.map(k => k.name).join(' + ');
  const cart = useFit(5 + (cooks.length > 1 ? dests.length : 0), [1, .95, .9, .85, .8, .75, .7], [all, already, cookFor, lang, dests.length]);   // primele 5 produse se văd mereu întregi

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
  const reset = () => { setNum(''); setCode(''); setQty(''); setCook(''); setPack(null); setLines([]); setNote(null); setCookFor(null); setView('menu'); };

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
  const sentAt = useRef(0);   // când a plecat ultima comandă
  async function send() {
    if (busy || !checkNum() || !checkCode()) return;
    if (!cooks.length) return fail('cook', t('order.fast.noCook')); if (!solo && cook.trim() && !picked) return fail('cook', t('order.fast.unknownCook', { name: cook.trim() }));
    setBusy(true); setNote(null);
    const key = crypto.randomUUID(); const told = new Set<string>();   // bucătarii care au aflat deja că e la pachet
    const items = all.map(({ key: _, ...line }) => { const station_id = destOf(line)!.id; const first = !told.has(station_id); told.add(station_id); return { ...line, id: crypto.randomUUID(), station_id, free_note: noteFor({ ...line, key: 0 }, station_id, first) }; });
    try {
      const gone = await outbox.send({ key, number: number!, items, takeaway: packNow, order: open?.id ?? null, who, at: new Date().toISOString() });   // o comandă gata, cu același număr, o închide baza de date
      cooks.forEach(k => { const ids = [...new Set(all.filter(l => destOf(l)?.id === k.id && !cookById(c.menuById.get(l.menu_item_id)?.station_id)).map(l => l.menu_item_id))]; if (ids.length) api.setMenuStation(ids, k.id).catch(() => {}); });   // un preparat fără bucătar ține minte către cine a mers
      localStorage.setItem('ro-last-number', String(number)); if (dests.length === 1) localStorage.setItem('ro-last-cook', dests[0].id);
      setSent({ key, ids: items.map(i => i.id), number: number!, cook, who, pack: packNow, lines: all.map(l => ({ ...l, key: ++seq })) });
      if (gone) { haptic.success(); toast(t(adding ? 'order.addedTo' : 'order.sentTo', { n: number!, who }), 'ok', { tag: 'sent' }); } else { haptic.warn(); toast(t('wait.toast', { n: number! }), 'warn', { tag: 'sent' }); }
      reset(); sentAt.current = Date.now(); if (keyboard) focus('num');
    } catch (e: any) {
      const m = String(e?.message ?? e); if (/out of range/i.test(m)) fail('num', t('order.fast.range', { max }));
      else fail(solo ? 'code' : 'cook', /station unavailable/i.test(m) ? t('order.cookGone') : /menu item unavailable/i.test(m) ? t('order.itemGone') : m);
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
      setNum(String(sent.number)); setCode(''); setQty(''); setCook(sent.cook); setPack(sent.pack ?? (sentNow?.takeaway || null)); setLines([...others, ...sent.lines]); setSent(null); setNote(null); setView('cart'); if (keyboard) focus('code');
    }
    catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); }
  }

  // ---- desenul
  const color = useCookColor(); const pane = usePane(items.length, codedLabels.length + plusItems.length, phone);
  /** Bucătarii, ca butoane. Pe rândul de sub casete (`short`) numele se scrie doar când e ales unul singur; la mai mulți ajung numerele lor, ca rândul să rămână unul singur. */
  const cookChips = (on: (k: Cook) => boolean, choose: (k: Cook) => void, short?: boolean) => { const one = !short || cooks.filter(on).length === 1;
    return cooks.map(k => { const named = one && (!short || on(k)); return <button key={k.id} type="button" tabIndex={-1} aria-pressed={on(k)} aria-label={k.name} title={k.name} className={`cook-chip ck ${on(k) ? 'cook-chip-on' : ''} ${named ? '' : '!pr-1'}`} style={color.style(k)} onClick={() => { haptic.tap(); choose(k); }}><span className="cook-no">{k.n}</span>{named && <span className="min-w-0 truncate">{k.name}</span>}</button>; }); };
  const target = typed.item ?? (onLast ? c.menuById.get(last.menu_item_id) : undefined);   // produsul despre care e vorba în caseta de cod
  const halted = typed.item ? stopped({ menu_item_id: typed.item.id, extra_ids: tags.extra_ids }) : undefined; const lvl = target ? levelOf(target) : 'ok';
  const left = typed.item ? stockOf(typed.item) : undefined; const over = !!left?.tracked && left.qty > 0 && qtyOf(left.menu_item_id) > left.qty;
  const errorOf = (box: BoxId, live: string | false | null) => (note?.box === box ? note.text : live || null); const numError = errorOf('num', !num && auto == null && t('order.allBusy'));
  /** Rândul de sub casete: produsul scris, cu etichetele lui, sau ce urmează de scris. */
  const line = (at: BoxId) => target ? <><b className="cond text-xl font-bold leading-tight">{typed.item ? dishName({ menu_item_id: target.id, extra_ids: tags.extra_ids }, c.menuById, lang) : dishName(last!, c.menuById, lang)}</b>
      {typed.pack && <TakeawayTag />}<LabelTags of={tags} byId={c.labelById} lang={lang} />
      {over ? <span className="chip chip-warn">{t('order.fast.left', { n: left!.qty })}</span> : lvl !== 'ok' && <span className="chip chip-warn">{t(lvl === 'out' ? 'stock.out' : 'stock.low')}</span>}
      {at === 'qty' && !qty && typed.item && <span className="text-ocean-ink2">{t('order.fast.one')}</span>}</>
    : typed.pack ? <TakeawayTag />
    : <span className="font-semibold text-ocean-ink2">{at !== 'num' ? t(!coded.length ? 'order.fast.noCodes' : !mine.length ? 'order.fast.needCode' : solo ? 'order.fast.moreSend' : 'order.fast.more') : adding ? <b className="text-ocean-700">{t('order.fast.adding', { n: number! })}</b> : num && holder ? t('order.fast.reuse', { n: number! }) : !num && auto != null ? t('order.fast.auto', { n: auto }) : t('order.fast.needCode')}</span>;
  const repair = halted && <button type="button" tabIndex={-1} className="btn-soft !min-h-[2rem] !px-3 !py-0" onClick={() => { haptic.tap(); setNote(null); api.setStopped(halted.id, false).then(c.refetch).catch(e => toast(e.message, 'warn')); editCode(code); }}><Undo2 size={16} strokeWidth={2.2} /> {t('stock.back')}</button>;
  const destChips = solo ? null : cooks.length ? <>{!phone && <span className="mr-1 text-ocean-ink2">{t('order.for')}</span>}{cookChips(k => dests.includes(k), k => { setNote(null); setCook(cook === String(k.n) ? '' : String(k.n)); if (keyboard) focus('cook'); }, true)}</>
    : <button type="button" className="btn-soft !min-h-[2rem] !py-0" onClick={() => onGo('stations')}><Plus size={17} strokeWidth={2.2} /> {t('stn.addKitchen')}</button>;
  const packButton = <><div className="entry-kind"><span className="label truncate max-md:!text-xs">{t('order.fast.kind')}</span><button type="button" tabIndex={-1} aria-pressed={packed} title={t('order.fast.pack')} className={`pack-btn ${packed ? 'pack-btn-on' : ''}`} onClick={() => { togglePack(); if (keyboard) refs.code.current?.focus(); }}>
    <ShoppingBag size={19} strokeWidth={2.2} className="shrink-0" /><span className="min-w-0">{t('order.takeaway')}</span></button></div><span className="entry-sep" /></>;
  const every: EntryBox<BoxId>[] = [
    { id: 'num', width: 'entry-num', label: t('order.fast.num'), ref: refs.num, value: num, placeholder: auto == null ? '—' : String(auto), keys: 'numeric', after: packButton, onChange: onNum, onClear: () => onNum(''), onEnter: () => { if (!num && Date.now() - sentAt.current < 300) return; if (checkNum()) focus('code'); }, error: numError },   // un Enter în plus, din obișnuință, imediat după trimitere: cursorul rămâne la număr
    { id: 'code', width: 'entry-code', label: t('order.fast.code'), ref: refs.code, value: code, placeholder: '', onChange: onCode, onClear: () => onCode(''), sends: solo && !code && mine.length > 0, onEnter: () => { if (typed.pack && !typed.item && !onLast) { haptic.tap(); setPack(true); setCode(''); setNote(null); return focus('code'); } if (!checkCode()) return; if (onLast) addTyped(); else if (code) focus('qty'); else if (solo) send(); else focus('cook'); },
      error: errorOf('code', (typed.dead || !typed.code) && codeError) },
    { id: 'qty', width: 'entry-qty', skip: !typed.code, label: t('common.qty'), ref: refs.qty, value: qty, placeholder: typed.item ? '1' : '', keys: 'numeric', onChange: onQty, onClear: () => setQty(''), onEnter: addTyped, error: null },
    { id: 'cook', width: 'entry-cook', fits: 4, sends: true, label: t('order.fast.cook'), ref: refs.cook, value: cook, placeholder: dests.map(k => k.n).join('+'), onChange: raw => { if (/^[+-]$/.test(raw)) return editCode(cleanEntry(code + raw), true); setCook(raw.slice(0, 40)); setNote(null); }, onClear: () => setCook(''), onEnter: send,
      error: errorOf('cook', !!cook.trim() && !!cooks.length && !picked && t('order.fast.unknownCook', { name: cook.trim() })) },
  ]; const boxes = solo ? every.filter(b => b.id !== 'cook') : every;
  const onNow = typed.code ? tags : all[all.length - 1] ?? NO_LABELS; const [before, after] = many('n.portions', count).split(String(count)); const nowKey = typed.item ? 0 : onLast ? last.key : null;
  const rowOf = (l: Line) => { const m = c.menuById.get(l.menu_item_id); const k = destOf(l); const no = stopped(l); const see = m ? kitchenLangs : [];
    return <div key={l.key} data-key={l.key} className={`slip-row ${l.key === nowKey ? 'slip-now' : ''}`}><div className="slip-row-in"><Qty n={l.qty} />
        <div className="tag-line min-w-0"><div className="slip-name">{dishName(l, c.menuById, lang)}{m?.code != null && <small>{dishCode(l, c.menuById)}</small>}</div>
          {(no || l.free_note || see.length > 0 || l.removed_ingredient_ids.length > 0 || l.extra_ids.some(id => c.labelById.has(id))) && <div className="order-tags">{no && <span className="chip chip-bad">{t('stock.out')}</span>}<LabelTags of={l} byId={c.labelById} lang={lang} onRemove={id => dropLabel(l.key, id)} />
            {l.free_note && <span className="note">{l.free_note}</span>}{see.map(g => <span key={g} className="note" title={t('menu.kitchenSees')}>{LANG_FLAGS[g]} {dishName(l, c.menuById, g)}</span>)}</div>}</div>
        <div className="stepper">{k && cooks.length > 1 && <button className="swap" aria-expanded={cookFor === l.key} aria-label={t('order.otherCook')} title={t('order.otherCook')} onClick={() => setCookFor(cookFor === l.key ? null : l.key)}><ArrowLeftRight size="1em" strokeWidth={2.2} /></button>}
          <button aria-label={l.qty === 1 ? t('order.removeLine') : '−'} title={l.qty === 1 ? t('order.removeLine') : undefined} onClick={() => bump(l.key, -1)}>{l.qty === 1 ? <Trash2 size="1em" strokeWidth={2.1} /> : <Minus size="1em" strokeWidth={2.8} />}</button><button aria-label="+" onClick={() => bump(l.key, 1)}><Plus size="1em" strokeWidth={2.8} /></button></div></div>
      {cookFor === l.key && <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 text-base">{cookChips(x => x.id === k?.id, x => sendLineTo(l.key, x.id))}</div>}</div>; };
  const groupHead = (key: string, name: string, k: Cook | undefined, qty: number) => <div key={key} className="slip-group">{k && <span className="cook-mini" style={color.style(k)}>{k.n}</span>}<span className="min-w-0 truncate">{name}</span><small>{many('n.portions', qty)}</small></div>;
  const sum = (ls: { qty: number }[]) => ls.reduce((a, l) => a + l.qty, 0);
  useLayoutEffect(() => { const box = cart.current; const e = box?.querySelector<HTMLElement>(`[data-key="${nowKey ?? last?.key}"]`); if (box && e) box.scrollTop = Math.max(Math.min(box.scrollTop, e.offsetTop), e.offsetTop + e.offsetHeight - box.clientHeight); }, [all.length, nowKey, last?.key, last?.qty]); // eslint-disable-line -- produsul scris acum se vede mereu, și într-o comandă lungă

  return <div className="flex h-full flex-col gap-4">
    <div className="head order-head"><h1 className="h1">{t('nav.newOrder')}</h1><div className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-1.5 text-ocean-ink2">{[['Enter', 'key.next'], ['−', 'key.minus'], ['+', 'key.plus'], ['O', 'key.pack']].map(([k, x]) => <span key={k} className="flex items-center gap-2"><kbd className="kbd">{k}</kbd>{t(x)}</span>)}</div></div>
    <div className="order-page"><div className="order-grid">
      <EntryBar boxes={boxes} busy={busy} line={line} on={!!target || typed.pack} keep={repair} side={destChips} />
      {phone && <Segmented value={view} options={[{ id: 'menu', label: t('nav.menu') }, { id: 'cart', label: <>{t('order.number')} {number ?? '—'}{count > 0 && <span className="badge">{count}</span>}</> }]} onChange={setView} />}
      <div ref={pane.ref} className={`order-pane ${pane.low ? 'pane-low' : ''} ${phone && view !== 'menu' ? '!hidden' : ''}`}>
        <section className="glass flex min-h-0 flex-col overflow-hidden"><div className="pn-head" data-head>{t('order.list')}{groups.length > 0
            ? <div className="order-cats"><button type="button" className={`seg-it ${group === 'all' ? 'seg-on' : ''}`} aria-pressed={group === 'all'} onClick={() => setCatFilter('all')}>{t('common.all')}</button>{groups.map(k => <button key={k.id} type="button" className={`seg-it ${group === k.id ? 'seg-on' : ''}`} aria-pressed={group === k.id} onClick={() => setCatFilter(k.id)}>{pick(k.names, lang)}</button>)}</div>
            : <small>{t('order.listHint')}</small>}</div>
          {items.length ? <div className="plist" style={pane.items}>{items.map(m => { const lvl = levelOf(m); const q = qtyOf(m.id); const note = lvl !== 'ok' && <span className="tile-note">{lvl === 'out' ? t('stock.out') : t('stock.left', { n: stockOf(m)?.qty ?? 0 })}</span>;
              return <div key={m.id} className="prow"><button type="button" className={`tile ${q ? 'tile-on' : ''} ${typed.item === m ? 'tile-cur' : ''} ${lvl === 'out' ? 'tile-off' : ''}`} onClick={() => addTile(m)}>
                  <span className="tile-code">{m.code ?? ''}</span><span className="min-w-0 break-words">{pick(m.names, lang)}{pane.narrow && <span className="tile-under">{note}</span>}</span>
                  <span className="flex items-center gap-2">{!pane.narrow && note}{q > 0 && <span className="tile-qty">{q}×</span>}</span></button>
                <button type="button" className="tile-edit" aria-label={t('order.customize')} title={t('order.customize')} onClick={() => setEdit(m)}><Pencil size={15} strokeWidth={2.1} /></button></div>; })}</div>
            : <EmptyState icon={<UtensilsCrossed size={34} strokeWidth={1.8} />} title={t('empty.noDishes')} hint={t('empty.noDishesHint')}><button className="btn-primary mt-2" onClick={() => onGo('stock')}><Plus size={19} strokeWidth={2.2} /> {t('guide.go2')}</button></EmptyState>}</section>
        <section className="glass shrink-0 overflow-hidden" data-labels><div className={`pn-head ${codedLabels.length ? 'max-md:hidden' : ''}`}>{t('nav.labels')}{!codedLabels.length && <button type="button" tabIndex={-1} className="btn-soft ml-auto !min-h-[1.9rem] shrink-0 whitespace-nowrap !px-3 !py-0 !text-sm" onClick={() => onGo('labels')}><Tag size={15} strokeWidth={2.1} /> {t('label.add')}</button>}</div>
          {codedLabels.length + plusItems.length > 0 && <div className="plist lblist" style={pane.labels}>{codedLabels.map(l => <LabelRow key={l.id} label={l} short={pane.short} sign={signOf(onNow, l.id)} onSign={s => toggleLabel(l, s)} />)}
            {plusItems.map(m => <LabelRow key={m.id} label={m} short={pane.short} onlyPlus sign={signOf(onNow, m.id)} onSign={() => togglePlus(m)} />)}</div>}</section></div>
      <section className={`slip ${phone && view !== 'cart' ? '!hidden' : ''} ${packed ? 'st-pack' : ''}`}>
        <OrderBand no={number ?? '—'} pack={packed} small={adding ? t('order.fast.adding', { n: number! }) : t('nav.newOrder')} right={count > 0 && <><b>{before}{count}</b><small>{after}</small></>} />
        <div ref={cart} className="slip-list">
          {!all.length && <div className="flex min-h-[7rem] flex-1 items-center justify-center px-6 text-center text-lg text-ocean-ink2">{t('order.pickDishes')}</div>}
          {!all.length && sent && !adding && <div className="shrink-0">{groupHead('sent', t('order.last'), undefined, sum(sent.lines))}
            <div className="flex items-center gap-3 px-3.5 py-2.5"><b className="num min-w-[2rem] text-center text-3xl">{sent.number}</b><div className="min-w-0 flex-1 font-semibold leading-tight">{sent.who}{stuck && <span className="chip chip-warn ml-2 align-middle">{t(stuck.error ? 'wait.refused' : 'wait.title')}</span>}</div>
              {canFix && <button className="btn-soft shrink-0" title={t('order.fixHint')} disabled={busy} onClick={fixLast}><Undo2 size={18} strokeWidth={2.1} /> {t('order.fix')}</button>}</div>
            <div className="space-y-1.5 px-3.5 pb-3 text-ocean-ink2">{sent.lines.map(l => <div key={l.key} className="cond flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold"><b className="min-w-[1.6rem]">{l.qty}×</b>{dishName(l, c.menuById, lang)}<LabelTags of={l} byId={c.labelById} lang={lang} /></div>)}</div></div>}
          {cooks.length > 1 ? dests.flatMap(k => { const ls = all.filter(l => destOf(l)?.id === k.id); return [groupHead(k.id, k.name, k, sum(ls)), ...ls.map(rowOf)]; }) : all.map(rowOf)}
          {adding && <>{groupHead('already', t('order.already'), undefined, sum(already))}{already.map(i => <div key={i.id} className="slip-row slip-old"><div className="slip-row-in"><Qty n={i.qty} /><div className="tag-line min-w-0"><div className="slip-name">{dishName(i, c.menuById, lang)}</div><div className="order-tags"><LabelTags of={i} byId={c.labelById} lang={lang} /></div></div></div></div>)}</>}</div>
        <div className="slip-foot">{all.length > 0 && <div className="flex justify-between text-ocean-ink2"><span>{many('n.products', all.length)}</span><b className="font-semibold text-ocean-ink">{many('n.portions', count)}</b></div>}
          <div className="flex gap-2">{(all.length > 0 || num || cook || packed) && <button className="btn-ghost btn-lg w-[3.625rem] shrink-0 !px-0 text-ocean-ink2" aria-label={t('order.clear')} title={t('order.clear')} onClick={() => { reset(); if (keyboard) focus('num'); }}><Eraser size={21} strokeWidth={2} /></button>}
            <div className="slip-send min-w-0 flex-1"><button className="btn-primary btn-lg w-full gap-2.5 !px-3" disabled={busy || !all.length} onClick={send}><Send size={21} strokeWidth={2.1} className="send-ico" /> <span className="min-w-0 truncate">{busy ? t('order.sending') : adding ? t('order.addTo', { n: number!, who: '' }).replace(/[ ·]+$/, '') : dests.length && !solo ? t('order.sendTo', { who: '' }).trim() : t('order.send')}</span>{!busy && !solo && dests.map(k => <span key={k.id} className="cook-mini" style={color.style(k)} title={k.name}>{k.n}</span>)}</button></div></div></div>
      </section>
    </div></div>
    {edit && <ItemModal m={edit} labels={labels} cooks={cooks} late={c.cat.restaurant?.late_minutes ?? 20} onClose={() => setEdit(null)} onAdd={l => { const k = ++seq; setLines(ls => [...ls, { ...l, key: k }]); setEdit(null); if (keyboard) focus('code'); }} />}
  </div>;
}

const COL = { most: 38, one: 17, least: 13 }, ROW = { cosy: 2.3, one: 1.5, two: 2.3 };   // în rem. Coloana: cel mult / de la cât numele stă pe un rând / cel puțin. Rândul: comod / cel mai scund, cu numele pe un rând / pe două
/**
 * Câte coloane au produsele, cât de înalte sunt rândurile lor și cât de mare e scrisul: toate produsele pe ecran, fără derulare, cu coloane cât mai puține și mai late. Dacă tot nu încap, lista derulează.
 * Etichetele stau sub ele, pe aceleași coloane, în cel mult trei rânduri (pe un ecran înalt patru); restul se derulează. `low` = laptop mic: titlurile listelor sunt mai scunde.
 */
function usePane(products: number, labels: number, phone: boolean) {
  const ref = useRef<HTMLDivElement>(null); const [size, setSize] = useState({ w: 700, h: 500, rem: 16 });
  useLayoutEffect(() => { const box = ref.current; if (!box) return; const see = () => setSize({ w: box.clientWidth, h: box.clientHeight, rem: parseFloat(getComputedStyle(document.documentElement).fontSize) }); see(); const ro = new ResizeObserver(see); ro.observe(box); return () => ro.disconnect(); }, []);
  const w = size.w / size.rem, h = size.h / size.rem; const low = !phone && h < 36, head = low ? 2 : 2.5, lh = low ? 2 : 2.5; const rows = (many: number, cols: number) => Math.max(1, Math.ceil(many / cols));
  const style = (many: number, cols: number, high: number, font: number): CSSProperties => ({ gridTemplateColumns: `repeat(${Math.max(1, Math.ceil(many / rows(many, cols)))}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows(many, cols)}, minmax(min-content, auto))`, '--ph': `${high.toFixed(3)}rem`, '--pf': `${font.toFixed(3)}rem` } as CSSProperties);
  const most = Math.max(1, Math.min(4, Math.floor(w / COL.one))), seen = h > 48 ? 4 : phone ? 2 : 3; const labelCols = (n: number) => (n <= most && rows(labels, n) <= seen ? n : most);
  const room = (n: number) => h - (low ? .625 : .875) - 2 * head - Math.min(seen, labels ? rows(labels, labelCols(n)) : 0) * lh; const need = (n: number) => (w / n < COL.one ? ROW.two : ROW.one);
  const first = phone ? 1 : Math.max(1, Math.ceil(w / COL.most)); const tries = Array.from({ length: Math.max(1, Math.floor(w / COL.least) - first + 1) }, (_, i) => first + i);
  const pc = phone ? 1 : tries.find(n => w / n >= COL.one && rows(products, n) * ROW.cosy <= room(n)) ?? tries.find(n => rows(products, n) * need(n) <= room(n)) ?? tries.reduce((a, n) => (rows(products, n) * need(n) < rows(products, a) * need(a) ? n : a));
  const narrow = !phone && w / pc < COL.one; const ph = phone ? 2.75 : Math.max(need(pc), Math.min(h > 44 ? 2.9 : 2.5, room(pc) / rows(products, pc))); const lc = labelCols(pc);
  const pf = phone ? 1.15625 : narrow ? Math.min(1.15, (ph - .25) / 2.04) : .5 + ph * .28;
  return { ref, low, narrow, short: w / lc < 15.5, items: style(products, pc, ph, pf), labels: { ...style(labels, lc, lh, low ? 1.05 : 1.15625), maxHeight: `${seen * lh}rem` } as CSSProperties };
}

/** O etichetă, cu codul și textul ei: „− fără” o pune ca „FĂRĂ CEAPĂ”, „+ cu” ca „+ CEAPĂ”. Butonul e alb sau verde cât e pusă pe produs. Un produs cu literă (E) are doar plus. */
function LabelRow({ label, sign, onlyPlus, short, onSign }: { label: Pick<Label, 'code' | 'names'>; sign: Sign | null; onlyPlus?: boolean; /** loc puțin: doar semnele */ short?: boolean; onSign: (s: Sign) => void }) {
  const { t, lang } = useI18n(); const name = pick(label.names, lang); const minus = t('label.minus', { x: name }), plus = `+ ${name}`;
  return <div className="prow lbl"><span className="tile-code">{label.code ?? ''}</span><span className="min-w-0 flex-1 break-words">{name}</span>
    {!onlyPlus && <button type="button" tabIndex={-1} className={`sign ${sign === '-' ? 'sign-minus' : ''}`} aria-pressed={sign === '-'} aria-label={minus} title={minus} onClick={() => onSign('-')}><Minus size={15} strokeWidth={3} />{!short && t('key.minus')}</button>}
    <button type="button" tabIndex={-1} className={`sign ${sign === '+' ? 'sign-plus' : ''}`} aria-pressed={sign === '+'} aria-label={plus} title={plus} onClick={() => onSign('+')}><Plus size={15} strokeWidth={3} />{!short && t('key.plus')}</button></div>;
}

/** Opțiunile unui produs: câte porții, etichete („fără ceapă”, „+ ceapă”), o mențiune scrisă de mână; „Avansat”: alt bucătar și cronometrul. */
function ItemModal({ m, labels, cooks, late, onClose, onAdd }: { m: MenuItem; labels: Label[]; cooks: Cook[]; /** după câte minute întârzie o comandă */ late: number; onClose: () => void; onAdd: (l: NewOrderLine) => void }) {
  const { t, lang } = useI18n(); const color = useCookColor();
  const [qty, setQty] = useState(1); const [on, setOn] = useState(NO_LABELS);
  const [note, setNote] = useState(''); const [st, setSt] = useState<string>(''); const [mode, setMode] = useState<'up' | 'down'>('down'); const [mins, setMins] = useState(m.prep_seconds === NO_OWN_TIME ? 0 : Math.round(m.prep_seconds / 60));   // 0 = ca la toate comenzile
  const [adv, setAdv] = useState(false);
  const submit = () => onAdd({ menu_item_id: m.id, station_id: st || undefined, qty, ...on, free_note: note || undefined, timer_mode: mode, target_seconds: mins > 0 ? ownTime(mins) : NO_OWN_TIME });
  return <Modal title={pick(m.names, lang)} onClose={onClose} footer={<button className="btn-primary btn-lg w-full" onClick={submit}>{t('order.add')} · {qty}×</button>}>
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3"><b className="text-lg">{t('common.qty')}</b>
        <div className="stepper !pr-0 text-xl"><button aria-label="−" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={19} strokeWidth={2.6} /></button><b className="text-2xl">{qty}</b><button aria-label="+" onClick={() => setQty(Math.min(99, qty + 1))}><Plus size={19} strokeWidth={2.6} /></button></div></div>
      {labels.length > 0 && <div><div className="label">{t('nav.labels')}</div><div className="grid overflow-hidden rounded-lg surface sm:grid-cols-2">{labels.map(l => <LabelRow key={l.id} label={l} sign={signOf(on, l.id)} onSign={s => setOn(x => mark(x, l.id, signOf(x, l.id) === s ? null : s))} />)}</div></div>}
      <Field label={t('order.note')}><input className="input" placeholder={t('order.notePh')} value={note} onChange={e => setNote(e.target.value)} /></Field>
      <div><button className="flex min-h-[44px] w-full items-center justify-between rounded-lg px-3.5 text-left font-semibold surface" onClick={() => setAdv(a => !a)} aria-expanded={adv}>{t('order.advanced')}<ChevronDown size={19} strokeWidth={2.1} className={`transition-transform ${adv ? 'rotate-180' : ''}`} /></button>
        {adv && <div className="card-in mt-4 space-y-4">
          <div><div className="label">{t('order.station')}</div><div className="flex flex-wrap gap-1.5"><button className={`cook-chip !px-3.5 ${st ? '' : 'cook-chip-on'}`} aria-pressed={!st} onClick={() => setSt('')}>{t('order.stationAuto')}</button>{cooks.map(x => <button key={x.id} className={`cook-chip ck ${st === x.id ? 'cook-chip-on' : ''}`} style={color.style(x)} aria-pressed={st === x.id} onClick={() => setSt(x.id)}><span className="cook-no">{x.n}</span><span className="min-w-0 truncate">{x.name}</span></button>)}</div></div>
          <div className="flex flex-wrap items-end gap-3"><Segmented value={mode} options={[{ id: 'down', label: <><Hourglass size={17} strokeWidth={2.1} /> {t('order.timerDown')}</> }, { id: 'up', label: <><Timer size={17} strokeWidth={2.1} /> {t('order.timerUp')}</> }]} onChange={setMode} />
            <Field label={`${t('menu.prep')}`}><input className="input !w-24" type="number" min={1} placeholder={String(late)} value={mins || ''} onChange={e => setMins(Math.max(0, Math.round(+e.target.value || 0)))} /></Field></div></div>}</div>
    </div></Modal>;
}
