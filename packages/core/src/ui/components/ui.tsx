import { ArrowUpDown, BatteryLow, ChevronDown, ChevronsLeft, ChevronsRight, ChevronUp, LogOut, Menu, Pencil, RotateCcw, Waves, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../i18n';
import type { Conn } from '../../services/supabase/realtime';
import { settings, useSettings } from '../../services/settings';
import { fontFamilyFor } from '../../i18n';
import { useIsPhone, useLowBattery, usePortrait } from '../../services/device';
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
    document.body.style.fontFamily = fontFamilyFor(s.lang);
    document.body.classList.toggle('font-readable', s.fontStyle === 'readable');
  }, [s.textScale, s.fontStyle, s.lang]);
  useEffect(() => { if (s.theme !== 'auto') return; const i = setInterval(() => setTick(x => x + 1), 60000); return () => clearInterval(i); }, [s.theme]);
  useEffect(() => { const dark = isDarkNow(s.theme); document.documentElement.classList.toggle('dark', dark); applyAccent(s.accent, dark, s.darkTint, s.okColor); }, [s.theme, s.accent, s.darkTint, s.okColor, tick]);
  // pe calculator (Windows .exe) fără sticlă transparentă și fără tranziții; pe Android (APK) rămân
  useEffect(() => { document.documentElement.classList.toggle('desktop', !Capacitor.isNativePlatform()); }, []);
  return null;
}

/** Ecran de pornire cu sigla animată. */
export function Splash({ label }: { label?: string }) {
  const { t } = useI18n();
  return <div className="flex h-full flex-col items-center justify-center gap-5">
    <div className="flex h-24 w-24 items-center justify-center rounded-3xl text-white" style={{ background: 'linear-gradient(135deg, rgb(var(--ac0)), rgb(var(--ac2)))', animation: 'splashWave 2.2s ease-in-out infinite', boxShadow: '0 18px 50px rgb(var(--ac1) / .45)' }}><Waves size={52} strokeWidth={1.6} /></div>
    <div className="text-center"><div className="text-2xl font-extrabold tracking-tight">RestoOcean</div><div className="text-ocean-ink2">{label ?? t('common.loading')}</div></div>
    <div className="relative h-1.5 w-40 overflow-hidden rounded-full" style={{ background: 'var(--soft-bg)' }}><div className="absolute inset-y-0 left-0 w-1/3 rounded-full" style={{ background: 'linear-gradient(90deg, rgb(var(--ac0)), rgb(var(--ac2)))', animation: 'splashBar 1.3s ease-in-out infinite' }} /></div>
  </div>;
}
/** Bloc care „sclipește" cât se încarcă datele. */
export function Skeleton({ className = '' }: { className?: string }) { return <div className={`skeleton ${className}`} />; }
export function SkeletonCards({ n = 3, h = 'h-44' }: { n?: number; h?: string }) {
  return <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))' }}>{Array.from({ length: n }, (_, i) => <Skeleton key={i} className={h} />)}</div>;
}
/** Ecran gol cu pictogramă, titlu și îndrumare. */
export function EmptyState({ icon, title, hint, children }: { icon: ReactNode; title: string; hint?: string; children?: ReactNode }) {
  return <div className="card-in mx-auto flex max-w-sm flex-col items-center gap-3 p-8 text-center"><div className="empty-ico">{icon}</div><div className="h2">{title}</div>{hint && <div className="text-ocean-ink2">{hint}</div>}{children}</div>;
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
  return <div className="glass m-4 p-5 text-center"><div className="h2 mb-1">{t('common.error')}</div><div className="mb-3 text-sm text-ocean-ink2">{message}</div>{onRetry && <button className="btn-primary" onClick={onRetry}>{t('common.retry')}</button>}</div>;
}
/** Apare abia după 3 secunde fără server: la pornire și la o pauză scurtă legătura se face singură, fără să sperie pe nimeni. */
export function ConnBanner({ conn, text }: { conn: Conn; text: string }) {
  const [late, setLate] = useState(false); const online = conn === 'online';
  useEffect(() => { if (online) { setLate(false); return; } const i = setTimeout(() => setLate(true), 3000); return () => clearTimeout(i); }, [online]);
  return online || !late ? null : <div className="toast-in banner-warn mx-3 mt-2 rounded-xl px-3 py-2 text-center text-sm font-medium" role="status">{text}</div>;
}
export function Card({ children, className = '', style, onPointerDown }: { children: ReactNode; className?: string; style?: CSSProperties; onPointerDown?: () => void }) { return <div className={`glass ${className}`} style={style} onPointerDown={onPointerDown}>{children}</div>; }
export function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="block"><span className="label">{label}</span>{children}</label>; }
export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return <button type="button" onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-3 rounded-xl px-1 py-2 text-left" style={{ minHeight: 48 }}>
    <span><span className="block font-semibold">{label}</span>{hint && <span className="block text-sm text-ocean-ink2">{hint}</span>}</span>
    <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-ocean-500' : 'bg-ocean-200'}`}><span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${checked ? 'left-5' : 'left-0.5'}`} /></span>
  </button>;
}
export function Segmented<T extends string>({ value, options, onChange, compact }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void; /** butoane mai înguste, ca să încapă pe un rând pe telefon */ compact?: boolean }) {
  return <div className="seg inline-flex max-w-full flex-wrap rounded-xl p-1">{options.map(o => <button key={o.id} type="button" onClick={() => onChange(o.id)} className={`inline-flex items-center justify-center gap-1.5 rounded-lg ${compact ? 'px-3' : 'px-4'} py-2 font-semibold ${value === o.id ? 'seg-on' : 'text-ocean-ink2'}`} style={{ minHeight: 40 }}>{o.label}</button>)}</div>;
}
export function Modal({ title, onClose, children, wide, footer }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; /** zonă fixă jos (ex. butonul principal), care rămâne vizibilă când conținutul derulează */ footer?: ReactNode }) {
  // direct în <body>: într-un card cu efect de sticlă (tema luminoasă) o fereastră „fixed” s-ar așeza în card, nu peste tot ecranul
  return createPortal(<div className="fixed inset-0 z-40 flex items-center justify-center p-4" style={{ background: 'var(--scrim)' }} onClick={onClose}>
    <div className={`glass glass-solid toast-in flex max-h-[92vh] w-full flex-col overflow-hidden ${wide ? 'max-w-4xl' : 'max-w-xl'}`} onClick={e => e.stopPropagation()}>
      <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-5"><div className="h1 min-w-0">{title}</div><button className="btn-ghost !min-h-[40px] !px-2.5" onClick={onClose} aria-label="close"><X size={20} strokeWidth={1.75} /></button></div>
      <div className="min-h-0 flex-1 overflow-auto px-5 pb-5">{children}</div>
      {footer && <div className="shrink-0 px-5 py-4" style={{ borderTop: '1px solid var(--glass-border)' }}>{footer}</div>}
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
    <div className="space-y-4">{text && <div className="text-ocean-ink2">{text}</div>}{children}</div></Modal>;
}

// ---- notificări blânde ----
type Tone = 'info' | 'warn' | 'ok';
/** `ms` = cât rămâne pe ecran (0 = până o închizi); `action` = un buton chiar pe notificare (ex. „Servită”); `tag` = o notificare nouă cu aceeași etichetă o înlocuiește pe cea veche. */
export interface ToastOptions { ms?: number; tag?: string; action?: { label: string; run: () => void } }
type Toast = { id: number; text: string; tone: Tone; tag?: string; action?: ToastOptions['action'] };
const TOAST_TONE = { info: 'toast-info', warn: 'toast-warn', ok: 'toast-ok' } as const; // nume întregi, ca Tailwind să nu le elimine
const NO_NET = /failed to fetch|networkerror|load failed|timeouterror|aborterror|timed out/i;   // cum spune browserul „nu merge internetul”
export const isOffline = (e: unknown) => NO_NET.test(String((e as Error)?.message ?? e));
const TOAST_MS = { ok: 5000, info: 8000, warn: 20000 } as const;   // toate dispar singure, ca să nu acopere butoanele; ce e în neregulă rămâne vizibil pe comandă sau la stoc
/** `toast(text, ton, opțiuni)`; `toast.dismiss(tag)` închide notificarea cu acea etichetă (ex. comanda a fost servită din alt loc). */
export type ToastFn = ((text: string, tone?: Tone, opts?: ToastOptions) => void) & { dismiss: (tag: string) => void };
const ToastCtx = createContext<ToastFn>(Object.assign(() => {}, { dismiss: () => {} }));
export const useToast = () => useContext(ToastCtx);
/**
 * `corner="bottom"`: notificările stau jos, în stânga, peste meniul lateral (aceeași lățime), ca să nu acopere casetele și listele. Când meniul e strâns, stau lângă el;
 * pe tabletă (`portraitBar`) lasă liber butonul „Delogare”, iar cu meniul strâns trec în dreapta jos, unde e locul ultimei comenzi: după „Gata” acolo tocmai s-a eliberat, iar butoanele celorlalte rămân la vedere.
 */
export function ToastProvider({ children, corner = 'top', portraitBar }: { children: ReactNode; corner?: 'top' | 'bottom'; portraitBar?: boolean }) {
  const [items, setItems] = useState<Toast[]>([]); const { t } = useI18n(); const st = useSettings(); const phone = useIsPhone(); const portrait = usePortrait();
  const drop = useCallback((id: number) => setItems(x => x.filter(y => y.id !== id)), []);
  const push = useMemo<ToastFn>(() => Object.assign((said: string, tone: Tone = 'info', opts: ToastOptions = {}) => {
    const id = Date.now() + Math.random(); const ms = opts.ms ?? TOAST_MS[tone]; const text = NO_NET.test(said) ? t('common.noNet') : said;
    setItems(x => [...x.filter(y => !opts.tag || y.tag !== opts.tag), { id, text, tone, tag: opts.tag, action: opts.action }].slice(-4)); if (ms) setTimeout(() => drop(id), ms);
  }, { dismiss: (tag: string) => setItems(x => (x.some(y => y.tag === tag) ? x.filter(y => y.tag !== tag) : x)) }), [drop, t]);
  return <ToastCtx.Provider value={push}>{children}
    <div className={`pointer-events-none fixed z-50 flex flex-col gap-2 ${corner !== 'bottom' || phone ? 'right-3 top-3 w-[min(92vw,380px)]' : portraitBar && portrait ? 'bottom-24 right-3 w-64' : !st.navMini ? `${portraitBar ? 'bottom-28' : 'bottom-3'} left-3 w-64` : portraitBar ? 'bottom-3 right-3 w-64' : 'bottom-3 left-20 w-64'}`}>
      {items.map(i => <div key={i.id} className={`glass toast-in ${TOAST_TONE[i.tone]} pointer-events-auto flex items-center justify-between gap-2 p-2.5 pl-3.5`}>
        <span className="min-w-0 flex-1 font-medium">{i.text}</span>
        {i.action && <button className="btn-ok !min-h-[36px] !px-3 !py-1" onClick={() => { i.action!.run(); drop(i.id); }}>{i.action.label}</button>}
        <button className="btn-ghost !min-h-[36px] shrink-0 !px-2 !py-1" aria-label={t('common.ok')} title={t('common.ok')} onClick={() => drop(i.id)}><X size={16} strokeWidth={2} /></button></div>)}
    </div></ToastCtx.Provider>;
}

/** Micșorează scrisul unei liste care derulează, doar cât e nevoie ca primele `first` rânduri să încapă întregi. Mărimile din listă sunt în `em`; `sizes` (în rem) încep cu cea obișnuită. */
export function useFit(first: number, sizes: number[], deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current; if (!box) return;
    const fit = () => { const rows = [...box.children].slice(0, first) as HTMLElement[]; for (const k of sizes) { box.style.fontSize = `${k}rem`; if (rows.every(e => e.offsetTop + e.offsetHeight <= box.clientHeight + 1)) break; } };
    fit(); const ro = new ResizeObserver(fit); ro.observe(box); return () => ro.disconnect();
  }, deps); // eslint-disable-line
  return ref;
}

export interface NavChild { id: string; label: string; icon: ReactNode }
export interface NavItem { id: string; label: string; icon: ReactNode; badge?: number; children?: NavChild[]; group?: string; pin?: boolean }
const NAV_ICON = { size: 20, strokeWidth: 1.75 } as const;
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
  return <div className="space-y-1.5">
    {list.map((n, i) => <div key={n.id} className="flex items-center gap-1.5 rounded-xl p-1 pl-2 surface">
      <span className="nav-ico">{n.icon}</span><span className="min-w-0 flex-1 break-words text-[15px] font-semibold leading-tight">{n.label}</span>
      <button className="btn-soft !min-h-[40px] !w-9 shrink-0 !rounded-xl !px-0" aria-label={t('menu.moveUp')} title={t('menu.moveUp')} disabled={i === 0} onClick={() => move(n.id, -1)}><ChevronUp size={18} strokeWidth={2} /></button>
      <button className="btn-soft !min-h-[40px] !w-9 shrink-0 !rounded-xl !px-0" aria-label={t('menu.moveDown')} title={t('menu.moveDown')} disabled={i === list.length - 1} onClick={() => move(n.id, 1)}><ChevronDown size={18} strokeWidth={2} /></button></div>)}
    {st.navOrder && <button className="btn-ghost !min-h-[40px] w-full" onClick={() => settings.set({ navOrder: null })}><RotateCcw size={16} strokeWidth={1.75} /> {t('nav.arrangeReset')}</button>}
  </div>;
}
/** Pictograma unui buton din meniu, cu numărul de comenzi pe colț (bara de jos și meniul strâns). */
function BadgeIcon({ n, on }: { n: NavItem; on: boolean }) {
  return <span className="relative">{n.icon}{!!n.badge && <span className={`absolute -right-3 -top-2 rounded-full px-1.5 text-[11px] font-bold leading-4 ${on ? 'bg-white text-ocean-600' : 'bg-ocean-500 text-white'}`}>{n.badge}</span>}</span>;
}
/** Ora pe tabletă, când barele Android sunt ascunse, și bateria, doar cât e pe terminate. */
function TabletClock({ className }: { className: string }) {
  const { t } = useI18n(); const now = useNow(5000); const left = useLowBattery();
  return <div className={`flex items-center justify-center gap-x-2.5 gap-y-1 ${className}`}><span className="num">{new Date(now).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
    {left != null && <span className="inline-flex items-center gap-1 rounded-lg px-1.5 text-sm font-bold tabular-nums banner-warn" title={t('nav.battery', { n: left })}><BatteryLow size={18} strokeWidth={2} />{left}%</span>}</div>;
}
/** Layout adaptiv: pe tabletă/PC meniu lateral fix, care se poate strânge (rămân doar pictogramele); pe telefon (și, cu `portraitBar`, pe tableta întoarsă vertical) bară sus, butoane jos și meniu care se deschide peste ecran. */
export function Shell({ title, onTitle, nav, active, onNav, conn, offline, top, children, version, onLogout, arrangeable, portraitBar, clock }: { title: string; /** creionul de lângă nume: schimbă numele restaurantului */ onTitle?: { label: string; run: () => void }; nav: NavItem[]; active: string; onNav: (id: string) => void; conn: Conn; /** ce scrie sus cât nu merge internetul */ offline: string; /** anunțuri deasupra oricărui ecran (ex. versiune nouă) */ top?: ReactNode; children: ReactNode; version: string; onLogout: () => void; /** utilizatorul poate muta butoanele din meniu (butonul „Aranjează meniul”) */ arrangeable?: boolean; portraitBar?: boolean; /** arată ora în meniu (tableta cu ecran complet) */ clock?: boolean }) {
  const { t } = useI18n(); const st = useSettings(); const phone = useIsPhone(); const portrait = usePortrait(); const bar = phone || (!!portraitBar && portrait);
  const [open, setOpen] = useState<Record<string, boolean>>({}); const [drawer, setDrawer] = useState(false); const [arrange, setArrange] = useState(false);
  const ordered = arrangeable ? orderNav(nav, st.navOrder) : nav; const custom = !!arrangeable && !!st.navOrder?.length;   // cu ordine proprie dispar titlurile de grup (Servire / Administrare)
  const mini = st.navMini && !bar; const keepFocus = (e: MouseEvent) => e.preventDefault();   // cursorul rămâne în caseta în care scriai
  const isOpen = (n: NavItem) => open[n.id] ?? false;
  const go = (id: string) => { onNav(id); setDrawer(false); };
  const press = (n: NavItem) => {
    if (!n.children) { go(n.id); return; }
    const willOpen = !isOpen(n);
    setOpen(o => ({ ...o, [n.id]: willOpen }));
    if (willOpen && !n.children.some(c => c.id === active)) onNav(n.children[0].id);
  };
  useEffect(() => { const p = nav.find(n => n.children?.some(c => c.id === active)); if (p) setOpen(o => (o[p.id] ? o : { ...o, [p.id]: true })); }, [active]); // eslint-disable-line
  useEffect(() => { if (!bar) setDrawer(false); }, [bar]);
  useEffect(() => { if (!drawer && bar) setArrange(false); }, [drawer, bar]);
  const connText = t(conn === 'online' ? 'common.online' : 'common.offlineShort'); const dot = <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${conn === 'online' ? 'bg-teal-500' : 'bg-amber-400'}`} title={connText} />;
  const strip = <>
    <span className="mx-auto mb-3 mt-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ocean-500 text-white" title={title}><Waves {...NAV_ICON} /></span>
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden">{ordered.map(n => { const on = active === n.id || !!n.children?.some(c => c.id === active);
      return <button key={n.id} aria-label={n.label} title={n.label} className={`nav-item nav-item-mini shrink-0 ${on ? 'nav-item-on' : ''}`} onClick={() => go(n.children && !on ? n.children[0].id : n.children ? active : n.id)}><BadgeIcon n={n} on={on} /></button>; })}</nav>
    {clock && <TabletClock className="shrink-0 flex-col py-2 text-[17px]" />}
    <button className="nav-item nav-item-mini shrink-0" aria-label={t('nav.logout')} title={t('nav.logout')} onClick={onLogout}><LogOut {...NAV_ICON} /></button>
    <button className="nav-item nav-item-mini shrink-0" aria-label={t('nav.full')} title={t('nav.full')} onMouseDown={keepFocus} onClick={() => settings.set({ navMini: false })}><ChevronsRight {...NAV_ICON} /></button>
    <span className="my-2 flex justify-center">{dot}</span>
  </>;
  const menu = <>
    <div className="flex items-center gap-2.5 px-2 py-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ocean-500 text-white"><Waves {...NAV_ICON} /></span>{onTitle ? <button className="nav-item !min-h-[40px] min-w-0 flex-1 !gap-1.5 !px-1.5" title={onTitle.label} aria-label={`${title}. ${onTitle.label}`} onClick={() => { setDrawer(false); onTitle.run(); }}><span className="h2 min-w-0 truncate !text-base leading-tight">{title}</span><Pencil size={14} strokeWidth={2} className="shrink-0 opacity-70" /></button> : <div className="h2 min-w-0 flex-1 truncate !text-base leading-tight">{title}</div>}
      {bar && <button className="btn-ghost !min-h-[40px] !px-2.5" aria-label="close" onClick={() => setDrawer(false)}><X size={20} strokeWidth={1.75} /></button>}</div>
    {arrange ? <div className="flex flex-1 flex-col gap-3 overflow-auto"><div className="px-1 text-sm text-ocean-ink2">{t('nav.arrangeHint')}</div><NavOrderList nav={nav} />
      <button className="btn-primary !min-h-[44px]" onClick={() => setArrange(false)}>{t('nav.arrangeDone')}</button></div>
    : <nav className="flex flex-1 flex-col gap-1 overflow-auto">{ordered.map((n, idx) => {
      const childActive = !!n.children?.some(c => c.id === active); const on = active === n.id; const exp = isOpen(n);
      return <div key={n.id}>
        {!custom && n.group && n.group !== ordered[idx - 1]?.group && <div className="nav-group">{n.group}</div>}
        <button onClick={() => press(n)} aria-expanded={n.children ? exp : undefined} className={`nav-item ${on ? 'nav-item-on' : childActive ? 'nav-item-parent' : ''}`}>
          <span className="nav-ico">{n.icon}</span><span className="flex-1 truncate">{n.label}</span>
          {!!n.badge && <span className={`rounded-full px-2 text-sm ${on ? 'bg-white/30' : 'bg-ocean-500 text-white'}`}>{n.badge}</span>}
          {n.children && <ChevronDown size={16} strokeWidth={2} className={`transition-transform duration-200 ${exp ? 'rotate-180' : ''}`} />}
        </button>
        {n.children && <div className={`nav-sub ${exp ? 'nav-sub-open' : ''}`}><div className="overflow-hidden"><div className="ml-5 mt-1 flex flex-col gap-0.5 border-l border-ocean-200 pl-2">
          {n.children.map(c => <button key={c.id} onClick={() => go(c.id)} tabIndex={exp ? 0 : -1} className={`nav-item nav-item-sub ${active === c.id ? 'nav-item-on' : ''}`}><span className="nav-ico">{c.icon}</span><span className="flex-1 truncate">{c.label}</span></button>)}
        </div></div></div>}
      </div>; })}</nav>}
    {clock && !bar && <TabletClock className="shrink-0 pb-3 pt-2 text-[2.6rem]" />}
    {!arrange && <div className="nav-tools">
      {arrangeable && <button aria-label={t('nav.arrange')} title={t('nav.arrange')} onClick={() => setArrange(true)}><ArrowUpDown size={16} strokeWidth={1.75} /><span>{t('nav.arrangeShort')}</span></button>}
      {!bar && <button aria-label={t('nav.mini')} title={t('nav.mini')} onMouseDown={keepFocus} onClick={() => settings.set({ navMini: true })}><ChevronsLeft size={18} strokeWidth={1.75} /><span>{t('nav.miniShort')}</span></button>}
      <button onClick={() => { setDrawer(false); onLogout(); }}><LogOut size={16} strokeWidth={1.75} /><span>{t('nav.logout')}</span></button></div>}
    <div className="mt-1.5 flex items-center gap-2 px-2 text-sm text-ocean-ink2">{dot}<span className="flex-1 truncate">{connText}</span><span className="text-xs">v{version}</span></div>
  </>;
  const barItems = st.navBar ? st.navBar.map(id => nav.find(n => n.id === id)).filter((n): n is NavItem => !!n) : ordered.filter(n => n.pin);
  const hasBar = barItems.length > 0; const hasMore = nav.some(n => !barItems.includes(n));
  const cur = nav.flatMap(n => [n, ...(n.children ?? [])]).find(n => n.id === active);
  // `main` stă mereu pe același loc în arbore: când tableta se întoarce se schimbă doar meniul, iar ecranul deschis nu se reia de la capăt
  return <div className={`flex h-full ${bar ? 'flex-col' : ''}`}>
    {bar ? <header className="glass m-2 mb-0 flex shrink-0 items-center gap-2 px-2 py-1.5">
      {!hasBar && <button className="btn-ghost !min-h-[44px] !px-3" aria-label="menu" onClick={() => setDrawer(true)}><Menu size={22} strokeWidth={1.75} /></button>}
      <div className={`min-w-0 flex-1 truncate font-bold ${hasBar ? 'px-2' : ''}`}>{cur?.label ?? title}{hasBar && <span className="ml-2 text-sm font-medium text-ocean-ink2">· {title}</span>}</div>
      {clock && <TabletClock className="shrink-0 px-1 text-xl" />}
      <span className="mx-1 flex">{dot}</span>
      <button className="btn-ghost !min-h-[40px] shrink-0 !px-3" aria-label={t('nav.logout')} title={t('nav.logout')} onClick={onLogout}><LogOut size={18} strokeWidth={1.75} />{!phone && t('nav.logout')}</button>
    </header> : mini ? <aside className="glass m-2 mr-0 flex w-16 shrink-0 flex-col p-1.5">{strip}</aside> : <aside className="glass m-3 mr-0 flex w-64 shrink-0 flex-col p-3">{menu}</aside>}
    <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"><ConnBanner conn={conn} text={offline} />{top}<div key={active} className={`page-in min-h-0 flex-1 overflow-auto ${bar || mini ? 'p-2' : 'p-3'}`}>{children}</div></main>
    {bar && hasBar && <div className="tabbar glass m-2 mt-0 flex shrink-0 items-stretch justify-around gap-1 p-1">
      {barItems.map(n => <button key={n.id} onClick={() => go(n.id)} className={`tab-btn ${active === n.id ? 'tab-btn-on' : ''}`}><BadgeIcon n={n} on={active === n.id} /><span className="truncate">{n.label}</span></button>)}
      {hasMore && <button onClick={() => setDrawer(true)} className="tab-btn"><Menu size={22} strokeWidth={1.75} /><span>{t('nav.more')}</span></button>}
    </div>}
    {bar && drawer && <div className="fixed inset-0 z-40" style={{ background: 'var(--scrim)' }} onClick={() => setDrawer(false)}>
      <aside className="glass glass-solid toast-in m-2 flex h-[calc(100%-1rem)] w-[min(86vw,320px)] flex-col p-3" onClick={e => e.stopPropagation()}>{menu}</aside></div>}
  </div>;
}
export { settings };
