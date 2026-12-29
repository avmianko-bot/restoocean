import { ArrowUpDown, BatteryLow, ChevronDown, ChevronUp, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Pencil, RotateCcw, Utensils, Wifi, WifiOff, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../i18n';
import type { Conn } from '../../services/supabase/realtime';
import { settings, useSettings } from '../../services/settings';
import { fontFamilyFor } from '../../i18n';
import { useIsNarrow, useIsPhone, useLowBattery } from '../../services/device';
import { useNow } from './OrderParts';
import { applyAccent } from '../theme/accent';

/** Tema: luminoasă, întunecată sau automată (întunecat seara, între 19:00 și 07:00). */
export function isDarkNow(theme: 'light' | 'dark' | 'auto', d = new Date()) { return theme === 'dark' || (theme === 'auto' && (d.getHours() >= 19 || d.getHours() < 7)); }

/** Aplică setările de afișaj (font, mărimea scrisului, temă) pe document. */
export function ThemeApplier() {
  const s = useSettings(); const [tick, setTick] = useState(0);
  useEffect(() => {
    const r = document.documentElement;
    r.style.setProperty('--fs', String(s.textScale));
    r.style.setProperty('--f', fontFamilyFor(s.lang)); r.style.setProperty('--fc', fontFamilyFor(s.lang, s.fontStyle !== 'readable'));
    document.body.classList.toggle('font-readable', s.fontStyle === 'readable');
  }, [s.textScale, s.fontStyle, s.lang]);
  useEffect(() => { if (s.theme !== 'auto') return; const i = setInterval(() => setTick(x => x + 1), 60000); return () => clearInterval(i); }, [s.theme]);
  useEffect(() => { const dark = isDarkNow(s.theme); document.documentElement.classList.toggle('dark', dark); applyAccent(s.accent, dark, s.darkTint, s.okColor); }, [s.theme, s.accent, s.darkTint, s.okColor, tick]);
  // pe calculator (Windows .exe) fără tranziții între ecrane; pe Android (APK) rămân
  useEffect(() => { document.documentElement.classList.toggle('desktop', !Capacitor.isNativePlatform()); }, []);
  return null;
}

/** Ecran de pornire: sigla, numele și o bară care merge cât se încarcă. */
export function Splash({ label, icon }: { label?: string; icon?: ReactNode }) {
  const { t } = useI18n();
  return <div className="flex h-full flex-col items-center justify-center gap-5">
    <div className="mark !h-20 !w-20 !rounded-[1.25rem]">{icon ?? <Utensils size={42} strokeWidth={1.9} />}</div>
    <div className="text-center"><div className="text-2xl font-extrabold">RestoOcean</div><div className="mt-1 text-ocean-ink2">{label ?? t('common.loading')}</div></div>
    <div className="progress relative w-40"><div className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-ocean-500" style={{ animation: 'splashBar 1.3s ease-in-out infinite' }} /></div>
  </div>;
}
/** Bloc care „sclipește" cât se încarcă datele. */
export function Skeleton({ className = '' }: { className?: string }) { return <div className={`skeleton ${className}`} />; }
export function SkeletonCards({ n = 3, h = 'h-44' }: { n?: number; h?: string }) {
  return <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))' }}>{Array.from({ length: n }, (_, i) => <Skeleton key={i} className={h} />)}</div>;
}
/** Ecran gol cu pictogramă, titlu și îndrumare. */
export function EmptyState({ icon, title, hint, children }: { icon: ReactNode; title: string; hint?: string; children?: ReactNode }) {
  return <div className="card-in mx-auto flex max-w-sm flex-col items-center gap-3 p-8 text-center"><div className="empty-ico mb-1">{icon}</div><div className="h2">{title}</div>{hint && <div className="leading-snug text-ocean-ink2">{hint}</div>}{children}</div>;
}
/** Bară de progres (ex. 2 din 3 stații). */
const PROGRESS_TONE = { ok: 'progress-ok', warn: 'progress-warn' } as const; // nume întregi, ca Tailwind să nu le elimine
export function Progress({ value, max, tone }: { value: number; max: number; tone?: 'ok' | 'warn' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return <div className={`progress ${tone ? PROGRESS_TONE[tone] : ''}`} role="progressbar" aria-valuenow={value} aria-valuemax={max}><i style={{ width: `${pct}%` }} /></div>;
}

export function Spinner({ label }: { label?: string }) {
  const { t } = useI18n();
  return <div className="flex flex-col items-center justify-center gap-3 p-10 text-ocean-ink2"><div className="h-10 w-10 animate-spin rounded-full border-4 border-ocean-200 border-t-ocean-500" /><div>{label ?? t('common.loading')}</div></div>;
}
export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return <div className="glass mx-auto mt-10 max-w-md p-6 text-center"><div className="h2 mb-1.5">{t('common.error')}</div><div className="mb-4 text-ocean-ink2">{message}</div>{onRetry && <button className="btn-primary" onClick={onRetry}>{t('common.retry')}</button>}</div>;
}
/** Fără server de mai mult de 3 secunde. La pornire și la o pauză scurtă legătura se face singură, așa că „fără internet” nu se spune mai devreme, ca să nu sperie pe nimeni. */
function useOffline(conn: Conn) {
  const [late, setLate] = useState(false); const online = conn === 'online';
  useEffect(() => { if (online) { setLate(false); return; } const i = setTimeout(() => setLate(true), 3000); return () => clearTimeout(i); }, [online]);
  return !online && late;
}
export function ConnBanner({ conn, text }: { conn: Conn; text: string }) {
  return !useOffline(conn) ? null : <div className="toast-in banner-warn mx-3 mt-3 shrink-0 rounded-lg px-3 py-2 text-center font-semibold" role="status">{text}</div>;
}
export function Card({ children, className = '', style, onPointerDown }: { children: ReactNode; className?: string; style?: CSSProperties; onPointerDown?: () => void }) { return <div className={`glass ${className}`} style={style} onPointerDown={onPointerDown}>{children}</div>; }
export function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="block"><span className="label">{label}</span>{children}</label>; }
export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return <button type="button" aria-pressed={checked} onClick={() => onChange(!checked)} className="set-row w-full !flex-nowrap text-left"><span><b>{label}</b>{hint && <small>{hint}</small>}</span><span className={`switch ${checked ? 'switch-on' : ''}`} /></button>;
}
/** Un rând din Setări: numele (și o lămurire) în stânga, ce se alege în dreapta. */
export function SetRow({ label, hint, tall, children }: { label: ReactNode; hint?: ReactNode; /** ce se alege e înalt (o listă): numele stă sus, lângă începutul ei */ tall?: boolean; children?: ReactNode }) { return <div className={`set-row ${tall ? '!items-start' : ''}`}><div><b>{label}</b>{hint && <small>{hint}</small>}</div>{children && <div className="max-w-full">{children}</div>}</div>; }
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return <div className="seg">{options.map(o => <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={`seg-it ${value === o.id ? 'seg-on' : ''}`}>{o.label}</button>)}</div>;
}
export function Modal({ title, onClose, children, wide, footer }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; /** zonă fixă jos (ex. butonul principal), care rămâne vizibilă când conținutul derulează */ footer?: ReactNode }) {
  // direct în <body>, ca fereastra să stea mereu peste tot ecranul, oriunde ar fi deschisă
  return createPortal(<div className="fixed inset-0 z-40 flex items-center justify-center p-4" style={{ background: 'var(--scrim)' }} onClick={onClose}>
    <div className={`glass glass-solid toast-in flex max-h-[92vh] w-full flex-col overflow-hidden ${wide ? 'max-w-3xl' : 'max-w-xl'}`} onClick={e => e.stopPropagation()}>
      <div className="flex min-h-[3.5rem] shrink-0 items-center justify-between gap-3 py-2 pl-5 pr-2.5" style={{ borderBottom: '1px solid var(--line)' }}><div className="h2 min-w-0 !text-[1.375rem]">{title}</div><button className="ico-btn" onClick={onClose} aria-label="close"><X size={22} strokeWidth={2} /></button></div>
      <div className="min-h-0 flex-1 overflow-auto p-5">{children}</div>
      {footer && <div className="shrink-0 px-5 py-3.5" style={{ borderTop: '1px solid var(--line)' }}>{footer}</div>}
    </div></div>, document.body);
}

/**
 * Întrebare de siguranță, în fereastra aplicației. Înlocuiește `confirm()` din browser: în programul Windows, după o fereastră `confirm()`
 * casetele de text pot rămâne fără cursor până schimbi fereastra, iar la „Comandă nouă” se lucrează doar din tastatură.
 */
export function Confirm({ title, text, yes, onYes, onClose, danger, disabled, children }: { title: string; text?: string; yes: string; onYes: () => void | Promise<unknown>; onClose: () => void; danger?: boolean; disabled?: boolean; children?: ReactNode }) {
  const { t } = useI18n(); const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); try { await onYes(); } finally { setBusy(false); } };
  return <Modal title={title} onClose={onClose} footer={<div className="flex flex-wrap justify-end gap-2"><button className="btn-ghost" autoFocus onClick={onClose}>{t('common.back')}</button>
    <button className={danger ? 'btn-danger' : 'btn-primary'} disabled={busy || disabled} onClick={run}>{yes}</button></div>}>
    <div className="space-y-4">{text && <div className="leading-snug text-ocean-ink2">{text}</div>}{children}</div></Modal>;
}

// ---- notificări blânde ----
type Tone = 'info' | 'warn' | 'ok';
/** `ms` = cât rămâne pe ecran (0 = până o închizi); `action` = un buton chiar pe notificare (`quiet` = neutru, ex. „Anulează”); `tag` = o notificare nouă cu aceeași etichetă o înlocuiește pe cea veche. */
export interface ToastOptions { ms?: number; tag?: string; action?: { label: string; run: () => void; quiet?: boolean } }
type Toast = { id: number; text: string; tone: Tone; tag?: string; action?: ToastOptions['action'] };
const TOAST_TONE = { info: 'toast-info', warn: 'toast-warn', ok: 'toast-ok' } as const; // nume întregi, ca Tailwind să nu le elimine
const NO_NET = /failed to fetch|networkerror|load failed|timeouterror|aborterror|timed out/i;   // cum spune browserul „nu merge internetul”
export const isOffline = (e: unknown) => NO_NET.test(String((e as Error)?.message ?? e));
const TOAST_MS = { ok: 5000, info: 8000, warn: 20000 } as const;   // toate dispar singure, ca să nu acopere butoanele; ce e în neregulă rămâne vizibil pe comandă sau la stoc
/** `toast(text, ton, opțiuni)`; `toast.dismiss(tag)` închide notificarea cu acea etichetă (ex. comanda a fost servită din alt loc). */
export type ToastFn = ((text: string, tone?: Tone, opts?: ToastOptions) => void) & { dismiss: (tag: string) => void };
const ToastCtx = createContext<ToastFn>(Object.assign(() => {}, { dismiss: () => {} }));
export const useToast = () => useContext(ToastCtx);
const PinCtx = createContext<{ place: HTMLElement | null; setSide: (e: HTMLElement | null) => void }>({ place: null, setSide: () => {} });
/** Un anunț care stă pe ecran cât e nevoie (ex. „Gata de servit” la Casier): în meniul lateral, la locul lui, ca să nu acopere nimic, iar unde nu e meniu întreg, la un loc cu notificările. */
export function Pinned({ children }: { children: ReactNode }) { const { place } = useContext(PinCtx); return place && createPortal(children, place); }
/** Apăsat cu mouse-ul, un buton nu mai ia cursorul din caseta în care scriai. */
export const keepFocus = (e: MouseEvent) => e.preventDefault();
/**
 * Unde stau notificările, ca să nu acopere casetele și comenzile. `corner="menu"` (Casier): jos, peste meniul lateral, iar cu meniul strâns lângă el.
 * `corner="strip"` (tableta): pe rândul „Total de gătit”, sub bara de sus, una lângă alta; butonul „Ultimele terminate” rămâne liber. Pe telefon stau sus.
 */
export function ToastProvider({ children, corner }: { children: ReactNode; corner: 'menu' | 'strip' }) {
  const [items, setItems] = useState<Toast[]>([]); const [pin, setPin] = useState<HTMLElement | null>(null); const [side, setSide] = useState<HTMLElement | null>(null); const pinned = useMemo(() => ({ place: side ?? pin, setSide }), [side, pin]);
  const { t } = useI18n(); const st = useSettings(); const phone = useIsPhone(); const narrow = useIsNarrow();
  const drop = useCallback((id: number) => setItems(x => x.filter(y => y.id !== id)), []);
  const push = useMemo<ToastFn>(() => Object.assign((said: string, tone: Tone = 'info', opts: ToastOptions = {}) => {
    const id = Date.now() + Math.random(); const ms = opts.ms ?? TOAST_MS[tone]; const text = NO_NET.test(said) ? t('common.noNet') : said;
    setItems(x => [...x.filter(y => !opts.tag || y.tag !== opts.tag), { id, text, tone, tag: opts.tag, action: opts.action }].slice(corner === 'menu' ? -3 : -4)); if (ms) setTimeout(() => drop(id), ms);
  }, { dismiss: (tag: string) => setItems(x => (x.some(y => y.tag === tag) ? x.filter(y => y.tag !== tag) : x)) }), [drop, t, corner]);
  const strip = corner === 'strip' && !narrow, tall = corner === 'menu' && !phone && !st.navMini;   // `tall`: loc îngust, butonul stă sub text
  return <ToastCtx.Provider value={push}><PinCtx.Provider value={pinned}>{children}</PinCtx.Provider>
    <div style={strip ? { '--pop': '0 0 0 1px var(--line2)' } as CSSProperties : undefined} className={`pointer-events-none fixed z-50 flex gap-2 ${strip ? 'left-3 right-[12.5rem] top-[3.6rem] flex-row-reverse flex-wrap' : `flex-col ${corner === 'strip' || phone ? 'right-3 top-14 w-[min(92vw,380px)]' : tall ? 'bottom-2 left-2 w-[12.5rem]' : 'bottom-3 left-[4.5rem] w-72'}`}`}>
      {items.map(i => <div key={i.id} onMouseDown={keepFocus} className={`toast toast-in ${TOAST_TONE[i.tone]} pointer-events-auto ${strip ? 'max-w-[26rem] !py-1' : ''} ${tall && i.action ? 'flex-wrap !gap-y-1 !py-1' : ''}`}>
        <span className="min-w-0 flex-1 font-semibold leading-tight">{i.text}</span>
        {i.action && <button className={`${i.action.quiet ? 'btn-soft !bg-panel' : 'btn-ok'} !px-3.5 !py-1 ${tall ? 'order-last mb-0.5 mr-1.5 !min-h-[2rem] w-full' : '!min-h-[36px]'}`} onClick={() => { i.action!.run(); drop(i.id); }}>{i.action.label}</button>}
        <button className={`ico-btn hover:!bg-panel ${tall ? '!h-7 !w-7' : '!h-9 !w-9'}`} aria-label={t('common.ok')} title={t('common.ok')} onClick={() => drop(i.id)}><X size={17} strokeWidth={2.2} /></button></div>)}
      <div ref={setPin} className="contents" /></div></ToastCtx.Provider>;
}

/** Micșorează scrisul unei liste care derulează, doar cât e nevoie ca primele `first` rânduri să încapă întregi. Mărimile din listă sunt în `em`; `sizes` (în rem) încep cu cea obișnuită. */
export function useFit(first: number, sizes: number[], deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current; if (!box) return;
    const fit = () => { const rows = [...box.children].slice(0, first) as HTMLElement[]; for (const k of sizes) { box.style.fontSize = `${k}rem`; if (rows.every(e => e.offsetTop + e.offsetHeight <= box.clientHeight + 1)) break; } };
    fit(); document.fonts?.ready.then(fit).catch(() => {}); const ro = new ResizeObserver(fit); ro.observe(box); return () => ro.disconnect();
  }, deps); // eslint-disable-line
  return ref;
}

export interface NavItem { id: string; label: string; icon: ReactNode; badge?: number; /** câte din ele așteaptă ceva de la tine (ex. „2 gata”): se scriu cu culoare, iar totalul rămâne neutru */ ready?: { n: number; text: string }; group?: string; pin?: boolean }
const NAV_ICON = { size: 21, strokeWidth: 1.9 } as const;
export const navIcon = NAV_ICON;

/** Ordinea butoanelor din meniu aleasă de utilizator (`navOrder`); un buton nou, apărut după o actualizare, stă imediat sub vecinul lui din ordinea implicită. */
export function orderNav<T extends { id: string }>(nav: T[], order: string[] | null | undefined): T[] {
  if (!order?.length) return nav;
  const out = order.map(id => nav.find(n => n.id === id)).filter((n): n is T => !!n);
  nav.forEach((n, i) => { if (!out.includes(n)) out.splice(i ? out.indexOf(nav[i - 1]) + 1 : 0, 0, n); });
  return out;
}
/** Lista butoanelor din meniu, cu săgeți sus/jos: în meniul lateral („Aranjează meniul”) și în Setări › Afișaj. */
export function NavOrderList({ nav }: { nav: { id: string; label: string; icon: ReactNode }[] }) {
  const { t } = useI18n(); const st = useSettings(); const list = orderNav(nav, st.navOrder);
  const move = (id: string, d: -1 | 1) => { const ids = list.map(n => n.id); const i = ids.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; settings.set({ navOrder: ids }); };
  return <div><div className="overflow-hidden rounded-lg surface">
    {list.map((n, i) => <div key={n.id} className="flex min-h-[46px] items-center gap-2 border-t border-line pl-3 pr-1 first:border-t-0">
      <span className="nav-ico text-ocean-ink2">{n.icon}</span><span className="min-w-0 flex-1 break-words font-semibold leading-tight">{n.label}</span>
      <button className="ico-btn !w-9" aria-label={t('menu.moveUp')} title={t('menu.moveUp')} disabled={i === 0} onClick={() => move(n.id, -1)}><ChevronUp size={20} strokeWidth={2.2} /></button>
      <button className="ico-btn !w-9" aria-label={t('menu.moveDown')} title={t('menu.moveDown')} disabled={i === list.length - 1} onClick={() => move(n.id, 1)}><ChevronDown size={20} strokeWidth={2.2} /></button></div>)}</div>
    {st.navOrder && <button className="btn-soft mt-2 w-full" onClick={() => settings.set({ navOrder: null })}><RotateCcw size={16} strokeWidth={2} /> {t('nav.arrangeReset')}</button>}
  </div>;
}
/** Pictograma unui buton din meniu, cu numărul de comenzi pe colțul din dreapta și câte sunt gata pe cel din stânga (bara de jos și meniul strâns). */
function BadgeIcon({ n }: { n: NavItem }) {
  const mini = 'absolute -top-2 !h-[1.15rem] !min-w-[1.15rem] !px-1 !text-[.8125rem]';
  return <span className="relative">{n.icon}{!!n.ready?.n && <span className={`badge badge-ok -left-3.5 ${mini}`} title={n.ready.text}>{n.ready.n}</span>}{!!n.badge && <span className={`badge ${n.ready ? 'badge-quiet' : ''} -right-3.5 ${mini}`}>{n.badge}</span>}</span>;
}
/** Ora; pe tabletă și bateria, doar cât e pe terminate (barele Android sunt ascunse, altfel nu s-ar mai vedea). */
function Clock({ battery, className = '' }: { battery?: boolean; className?: string }) {
  const { t } = useI18n(); const now = useNow(5000); const left = useLowBattery();
  return <>{battery && left != null && <span className="chip chip-warn !px-1.5" title={t('nav.battery', { n: left })}><BatteryLow size={19} strokeWidth={2} />{left}%</span>}<span className={`num ${className}`}>{new Date(now).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false })}</span></>;
}
interface ShellProps {
  title: string; /** sigla de lângă nume */ mark: ReactNode; /** creionul de lângă nume: schimbă numele restaurantului */ onTitle?: { label: string; run: () => void };
  nav: NavItem[]; active: string; onNav: (id: string) => void; conn: Conn; /** ce scrie sus cât nu merge internetul */ offline: string; /** anunțuri deasupra oricărui ecran (ex. versiune nouă) */ top?: ReactNode;
  children: ReactNode; version: string; onLogout: () => void; /** tableta: butoanele stau sus, pe un singur rând, ca ecranul să rămână întreg pentru comenzi */ tabs?: boolean;
  /** ecranul își așază singur marginea de sus */ flush?: boolean;
}
/**
 * Rama aplicației. Casier: meniu lateral, care se poate aranja și strânge (rămân doar pictogramele). Tableta (`tabs`): bara de sus, cu bucătarul, butoanele, ora și „Delogare”.
 * Pe un ecran îngust amândouă au o bară sus și butoanele jos.
 */
export function Shell({ title, mark, onTitle, nav, active, onNav, conn, offline, top, children, version, onLogout, tabs, flush }: ShellProps) {
  const { t } = useI18n(); const st = useSettings(); const phone = useIsPhone(); const narrow = useIsNarrow(); const bar = tabs ? narrow : phone; const { setSide } = useContext(PinCtx);
  const [drawer, setDrawer] = useState(false); const [arrange, setArrange] = useState(false);
  const ordered = tabs ? nav : orderNav(nav, st.navOrder); const custom = !tabs && !!st.navOrder?.length;   // cu ordine proprie dispar titlurile de grup („Administrare”)
  const mini = st.navMini && !bar;
  const go = (id: string) => { onNav(id); setDrawer(false); };
  useEffect(() => { if (!bar) setDrawer(false); }, [bar]);
  useEffect(() => { if (!drawer && bar) setArrange(false); }, [drawer, bar]);
  const online = conn === 'online', off = useOffline(conn); const connText = t(online ? 'common.online' : off ? 'common.offlineShort' : 'common.connecting'); const dot = <span className={`dot ${online ? '' : 'dot-off'}`} title={connText} />;
  const wifi = online ? <Wifi size={20} strokeWidth={2} className="shrink-0" aria-label={connText}><title>{connText}</title></Wifi> : <WifiOff size={20} strokeWidth={2.2} className="shrink-0 text-warnc" aria-label={connText}><title>{connText}</title></WifiOff>;
  const out = <button className="ico-btn" aria-label={t('nav.logout')} title={t('nav.logout')} onClick={onLogout}><LogOut size={20} strokeWidth={2} /></button>;
  const strip = <><span className="mark mx-auto mb-4" title={title}>{mark}</span>
    <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto overflow-x-hidden">{ordered.map(n => <button key={n.id} aria-label={n.label} title={n.label} className={`nav-item nav-item-mini ${active === n.id ? 'nav-item-on' : ''}`} onClick={() => go(n.id)}><BadgeIcon n={n} /></button>)}</nav>
    <button className="nav-item nav-item-mini" aria-label={t('nav.full')} title={t('nav.full')} onMouseDown={keepFocus} onClick={() => settings.set({ navMini: false })}><PanelLeftOpen {...NAV_ICON} /></button>
    <button className="nav-item nav-item-mini" aria-label={t('nav.logout')} title={t('nav.logout')} onClick={onLogout}><LogOut {...NAV_ICON} /></button>
    <span className="mt-3 flex justify-center">{dot}</span></>;
  const menu = <>
    <div className="side-top"><span className="mark">{mark}</span>{onTitle ? <button className="group flex min-w-0 flex-1 items-center gap-2 text-left" title={onTitle.label} aria-label={`${title}. ${onTitle.label}`} onClick={() => { setDrawer(false); onTitle.run(); }}><span className="line-clamp-2 min-w-0 text-lg font-bold leading-[1.1]">{title}</span><Pencil size={14} strokeWidth={2.2} className="shrink-0 text-off opacity-60 group-hover:opacity-100" /></button> : <div className="line-clamp-2 min-w-0 flex-1 text-lg font-bold leading-[1.1]">{title}</div>}
      {bar && <button className="ico-btn" aria-label="close" onClick={() => setDrawer(false)}><X size={21} strokeWidth={2} /></button>}</div>
    {arrange ? <div className="-mx-1 flex flex-1 flex-col gap-3 overflow-auto px-1"><div className="px-1 text-sm leading-snug text-ocean-ink2">{t('nav.arrangeHint')}</div><NavOrderList nav={nav} />
      <button className="btn-primary" onClick={() => setArrange(false)}>{t('nav.arrangeDone')}</button></div>
    : <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto">{ordered.map((n, i) => <div key={n.id}>
        {!custom && i > 0 && n.group && n.group !== ordered[i - 1].group && <div className="nav-group">{n.group}</div>}
        <button onClick={() => go(n.id)} className={`nav-item ${active === n.id ? 'nav-item-on' : ''}`}><span className="nav-ico">{n.icon}</span><span className="min-w-0 flex-1">{n.label}{!!n.ready?.n && <b className="nav-ready">{n.ready.text}</b>}</span>{!!n.badge && <span className={`badge ${n.ready ? 'badge-quiet' : ''}`}>{n.badge}</span>}</button></div>)}</nav>}
    {!bar && <div ref={setSide} className="side-pin" />}
    {!arrange && <div className="nav-tools">
      {!tabs && <button aria-label={t('nav.arrange')} title={t('nav.arrange')} onClick={() => setArrange(true)}><ArrowUpDown size={19} strokeWidth={2} /></button>}
      {!bar && <button aria-label={t('nav.mini')} title={t('nav.mini')} onMouseDown={keepFocus} onClick={() => settings.set({ navMini: true })}><PanelLeftClose size={19} strokeWidth={2} /></button>}
      <button aria-label={t('nav.logout')} title={t('nav.logout')} onClick={() => { setDrawer(false); onLogout(); }}><LogOut size={19} strokeWidth={2} /></button></div>}
    <div className="side-foot" title={`RestoOcean ${version}`}>{dot}<span className="min-w-0 flex-1 truncate">{connText}</span><Clock className="!font-semibold" /></div>
  </>;
  const barItems = st.navBar ? st.navBar.map(id => nav.find(n => n.id === id)).filter((n): n is NavItem => !!n) : ordered.filter(n => n.pin);
  const hasBar = barItems.length > 0; const hasMore = nav.some(n => !barItems.includes(n)); const cur = nav.find(n => n.id === active);
  // `main` stă mereu pe același loc în arbore: când tableta se întoarce se schimbă doar rama, iar ecranul deschis nu se reia de la capăt
  return <div className={`flex h-full ${bar || tabs ? 'flex-col' : ''}`}>
    {bar ? <header className="phone-head">
      {hasBar ? <span className="mark">{mark}</span> : <button className="ico-btn" aria-label="menu" onClick={() => setDrawer(true)}><Menu size={23} strokeWidth={2} /></button>}
      <div className="min-w-0 flex-1 truncate text-lg font-bold">{tabs ? title : <>{cur?.label ?? title}{hasBar && <span className="ml-1.5 text-base font-medium text-ocean-ink2">· {title}</span>}</>}</div>
      {tabs ? <><Clock battery className="text-xl" />{wifi}</> : <span className="mx-1 flex">{dot}</span>}{out}
    </header> : tabs ? <header className="topbar">
      <div className="topbar-who" title={title}><span className="mark">{mark}</span><span className="min-w-0 truncate">{title}</span></div>
      <nav className="flex">{nav.map(n => <button key={n.id} className={`tab ${active === n.id ? 'tab-on' : ''}`} aria-current={active === n.id || undefined} onClick={() => go(n.id)}>{n.label}{!!n.badge && <span className="badge">{n.badge}</span>}</button>)}</nav>
      <div className="topbar-end">{wifi}<Clock battery className="text-[1.75rem] text-ocean-ink" />{out}</div>
    </header> : <aside className={`side ${mini ? 'side-mini' : ''}`}>{mini ? strip : menu}</aside>}
    <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"><ConnBanner conn={conn} text={offline} />{top}<div key={active} className={`page-in min-h-0 flex-1 overflow-auto ${flush ? 'page-flush' : 'page'}`}>{children}</div></main>
    {bar && hasBar && <nav className="tabbar">
      {barItems.map(n => <button key={n.id} onClick={() => go(n.id)} className={`tab-btn ${active === n.id ? 'tab-btn-on' : ''}`}><BadgeIcon n={n} /><span className="max-w-full truncate">{n.label}</span></button>)}
      {hasMore && <button onClick={() => setDrawer(true)} className="tab-btn"><Menu size={22} strokeWidth={2} /><span>{t('nav.more')}</span></button>}
    </nav>}
    {bar && drawer && <div className="fixed inset-0 z-40" style={{ background: 'var(--scrim)' }} onClick={() => setDrawer(false)}>
      <aside className="side toast-in h-full !w-[min(86vw,19rem)]" onClick={e => e.stopPropagation()}>{menu}</aside></div>}
  </div>;
}
export { settings };
