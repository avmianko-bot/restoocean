import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AlarmClock, ArrowUpCircle, Bell, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, DatabaseBackup, Link2, Lock, LogOut, Minus, MonitorSmartphone, Moon, Palette, PanelBottom, Power, Plus, RotateCcw, Search, Store, Sun, SunMoon, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { api } from '../../services/supabase/api';
import type { Conn } from '../../services/supabase/realtime';
import { DEFAULTS, hashPin, settings, useSettings } from '../../services/settings';
import { sound } from '../../services/sound';
import { TONES } from '../../services/tones';
import { haptic } from '../../services/haptics';
import { updater, useUpdates } from '../../services/updater';
import { useI18n } from '../../i18n';
import { useIsPhone } from '../../services/device';
import { Card, Confirm, NavOrderList, Segmented, SetRow, Toggle, orderNav, useToast } from '../components/ui';
import { NewsList, UpdateHint, UpdateStatus } from '../components/UpdateBar';
import { ACCENTS, BLUE, isHexColor, type AccentPreset } from '../theme/accent';
import { PinGate } from './PinGate';
import { LANGS, type Device, type Lang, type Restaurant } from '../../domain/types';

export type SettingsCat = 'bar' | 'display' | 'start' | 'place' | 'sound' | 'orders' | 'security' | 'backup' | 'connection' | 'version';
export interface SettingsProps {
  kind: 'kitchen' | 'cashier'; device: Device; appVersion: string; conn: Conn; onLogout: () => void;
  /** Tableta: cine gătește pe ea acum */ cook?: string; /** categoria cu care se deschide */ start?: SettingsCat;
  /** Butoanele aplicației: pe telefon se alege ce intră în bara de jos, la Casier ordinea lor în meniu. */
  barItems: { id: string; label: string; icon: ReactNode; pin?: boolean }[];
  /** Casierul: minutele după care o comandă se colorează */ restaurant?: Restaurant | null;
  /** Casierul: ecranul copiilor de siguranță */ backup?: ReactNode;
  /** Casierul, în programul Windows: pornirea cu Windows și iconița de lângă ceas */ startup?: ReactNode;
}
const IC = { size: 20, strokeWidth: 1.9 } as const, SM = { size: 18, strokeWidth: 2.1 } as const;
const ICONS: Record<SettingsCat, ReactNode> = { bar: <PanelBottom {...IC} />, display: <MonitorSmartphone {...IC} />, start: <Power {...IC} />, place: <Store {...IC} />, sound: <Bell {...IC} />, orders: <AlarmClock {...IC} />, security: <Lock {...IC} />, backup: <DatabaseBackup {...IC} />, connection: <Link2 {...IC} />, version: <ArrowUpCircle {...IC} /> };

/** Setări, pe categorii: la Casier Afișaj, Pornire, Restaurantul, Sunete, Comenzi, Cod PIN, Copie de siguranță și Versiune; pe tabletă Afișaj, Sunete, Cod PIN, Conexiune și Versiune. */
export function SettingsScreen(p: SettingsProps) { return <PinGate><Inner {...p} /></PinGate>; }
function Inner({ kind, device, appVersion, conn, onLogout, cook, start, barItems, restaurant, backup, startup }: SettingsProps) {
  const { t, lang } = useI18n(); const s = useSettings(); const phone = useIsPhone(); const native = Capacitor.isNativePlatform(); const kitchen = kind === 'kitchen'; const news = useUpdates();
  const [picked, setPicked] = useState<SettingsCat | null>(start ?? null); const [askReset, setAskReset] = useState(false); const cat: SettingsCat | null = picked ?? (phone ? null : 'display');
  const cats: SettingsCat[] = ['display', ...(startup ? ['start' as const] : []), ...(kitchen ? [] : ['place' as const]), ...(phone ? ['bar' as const] : []), 'sound', ...(kitchen ? [] : ['orders' as const]), 'security', kitchen ? 'connection' : 'backup', 'version'];
  useEffect(() => { if (native) (s.keepAwake ? KeepAwake.keepAwake() : KeepAwake.allowSleep()).catch(() => {}); }, [s.keepAwake]); // eslint-disable-line

  const list = <Card className="flex w-full shrink-0 flex-col gap-0.5 self-start overflow-auto p-2 md:max-h-full md:w-[15rem] lg:w-[17.5rem]">
    {cats.map(c => <button key={c} onClick={() => setPicked(c)} className={`set-card ${cat === c ? 'set-card-on' : ''}`}><span className="set-ico">{ICONS[c]}</span>
      <span className="min-w-0 flex-1"><span className="block text-lg font-bold">{t(`set.${c}`)}</span><span className="block text-sm text-ocean-ink2">{t(`set.sub.${c}`)}</span></span>
      {c === 'version' && news.file && <span className="dot dot-off" />}{phone && <ChevronRight size={20} strokeWidth={2} className="shrink-0 text-off" />}</button>)}
  </Card>;
  const title = !kitchen && <div className="head"><h1 className="h1">{t('nav.settings')}</h1></div>;   // pe tabletă îl spune deja meniul de sus
  if (!cat) return <div className="space-y-4">{title}{list}</div>;
  return <div className="flex h-full min-h-0 flex-col gap-4">
    {phone ? <div className="head"><button className="ico-btn -ml-1.5 surface" aria-label={t('nav.settings')} onClick={() => setPicked(null)}><ChevronLeft size={22} strokeWidth={2.2} /></button><h1 className="h1 !text-2xl">{t(`set.${cat}`)}</h1></div> : title}
    <div className="flex min-h-0 flex-1 gap-4">
    {!phone && list}
    <Card className="min-w-0 flex-1 self-start overflow-auto max-h-full">
      {!phone && <div className="pn-head sticky top-0 z-10 bg-panel !px-5">{t(`set.${cat}`)}</div>}
      <div className="px-4 py-1 md:px-5">
      {cat === 'display' && <>
        <SetRow label={t('set.language')}><Segmented<Lang> value={lang} options={LANGS} onChange={l => { settings.set({ lang: l }); api.touchDevice(device.id, { lang: l }).catch(() => {}); }} /></SetRow>
        <SetRow label={t('set.theme')} hint={s.theme === 'auto' && t('set.themeAutoHint')}><Segmented<'light' | 'dark' | 'auto'> value={s.theme} options={[{ id: 'light', label: <><Sun {...SM} /> {t('set.themeLight')}</> }, { id: 'dark', label: <><Moon {...SM} /> {t('set.themeDark')}</> }, { id: 'auto', label: <><SunMoon {...SM} /> {t('set.themeAuto')}</> }]} onChange={v => settings.set({ theme: v, themeSet: true })} /></SetRow>
        <SetRow label={t('set.accent')}><Swatches list={ACCENTS} value={s.accent} onPick={accent => settings.set({ accent })} /></SetRow>
        {s.theme !== 'light' && <SetRow label={t('set.darkBg')}><Segmented<'black' | 'tint'> value={s.darkTint ? 'tint' : 'black'} options={[{ id: 'black', label: t('set.darkBgBlack') }, { id: 'tint', label: t('set.darkBgTint') }]} onChange={v => settings.set({ darkTint: v === 'tint' })} /></SetRow>}
        <SetRow label={t('set.okColor')} hint={<span className={`${kitchen ? 'go' : 'btn-ok'} pointer-events-none mt-2 inline-flex !min-h-[42px] rounded-lg px-5 !text-[1.0625rem]`} aria-hidden><Check size={19} strokeWidth={2.6} /> {t(kitchen ? 'order.markDone' : 'order.served')}</span>}><Swatches list={OK_COLORS} value={s.okColor} onPick={okColor => settings.set({ okColor })}>
          <button type="button" className={`cook-chip !min-h-[36px] !px-3 ${s.okColor ? '' : 'cook-chip-on'}`} aria-pressed={!s.okColor} onClick={() => settings.set({ okColor: null })}>{t('set.okSame')}</button></Swatches></SetRow>
        <SetRow label={t('set.fontSize')}><div className="flex items-center gap-4"><input type="range" min={0.7} max={1.3} step={0.05} aria-label={t('set.fontSize')} value={s.textScale} onChange={e => settings.set({ textScale: +e.target.value })} className="w-44 sm:w-64" /><b className="w-14 text-right">{Math.round(s.textScale * 100)}%</b></div></SetRow>
        <Toggle checked={s.fontStyle === 'readable'} onChange={v => settings.set({ fontStyle: v ? 'readable' : 'modern' })} label={t('set.clear')} />
        {kitchen && <Toggle checked={s.showTotal} onChange={v => settings.set({ showTotal: v })} label={t('set.showTotal')} hint={t('set.showTotalHint')} />}
        {kitchen && <Toggle checked={s.fullScreen} onChange={v => settings.set({ fullScreen: v })} label={t('set.fullScreen')} hint={t('set.fullScreenHint')} />}
        {native && <Toggle checked={s.keepAwake} onChange={v => settings.set({ keepAwake: v })} label={t('set.keepAwake')} />}
        {!kitchen && <SetRow tall label={t('nav.arrangeTitle')}><div className="w-96 max-w-full"><NavOrderList nav={barItems} /></div></SetRow>}
        <SetRow label={t('set.reset')} hint={t('set.resetText')}><button className="btn-soft" onClick={() => setAskReset(true)}><RotateCcw {...SM} /> {t('set.resetGo')}</button></SetRow>
      </>}
      {cat === 'sound' && <>
        <Toggle checked={s.soundOn} onChange={v => settings.set({ soundOn: v })} label={t('set.soundOn')} />
        {s.soundOn && <>
          <SetRow label={t('set.volume')}><div className="flex flex-wrap items-center gap-4"><input type="range" min={0} max={1} step={0.05} aria-label={t('set.volume')} value={s.volume} onChange={e => settings.set({ volume: +e.target.value })} className="w-44 sm:w-64" /><b className="w-14 text-right">{Math.round(s.volume * 100)}%</b>
            <button className="btn-soft shrink-0" onClick={sound.newOrder}><Bell {...SM} /> {t('set.listen')}</button></div></SetRow>
          <SetRow label={t('set.ringtone')}><div className="grid w-full gap-1.5 sm:w-[26rem] sm:grid-cols-2">{TONES.map(x => <button key={x.id} className={`cook-chip justify-between !px-3.5 ${s.ringtone === x.id ? 'cook-chip-on' : ''}`} aria-pressed={s.ringtone === x.id} onClick={() => { settings.set({ ringtone: x.id }); sound.playTone(x.id); }}><span>{t(`tone.${x.id}`)}</span>{s.ringtone === x.id && <Check size={18} strokeWidth={2.6} className="text-ocean-700" />}</button>)}</div></SetRow>
          <Toggle checked={s.ringRepeat} onChange={v => settings.set({ ringRepeat: v })} label={t(kitchen ? 'set.ringRepeat' : 'set.ringReady')} hint={t(kitchen ? 'set.ringRepeatHint' : 'set.ringReadyHint')} />
          <Toggle checked={s.soundAlert} onChange={v => settings.set({ soundAlert: v })} label={t(kitchen ? 'set.soundAlert' : 'set.soundOut')} />
        </>}
        {native && <><Toggle checked={s.haptics} onChange={v => { settings.set({ haptics: v }); if (v) haptic.success(); }} label={t('set.haptics')} />
          <Toggle checked={s.bgNotify} onChange={v => settings.set({ bgNotify: v })} label={t('set.bgNotify')} hint={t('set.bgNotifyHint')} /></>}
      </>}
      {cat === 'bar' && <BarSection items={kitchen ? barItems : orderNav(barItems, s.navOrder)} />}
      {cat === 'orders' && <><Toggle checked={s.closeAfter > 0} onChange={v => settings.set({ closeAfter: v ? DEFAULTS.closeAfter : 0 })} label={t('set.closeAfter')} hint={t('set.closeAfterHint')} />
        {s.closeAfter > 0 && <SetRow label={t('set.closeWhen')} hint={t('set.closeWhenHint')}><Mins value={s.closeAfter} onSet={n => settings.set({ closeAfter: Math.min(240, Math.max(1, n)) })} /></SetRow>}
        {restaurant && <LateSection r={restaurant} />}</>}
      {cat === 'place' && restaurant && <><NameSection r={restaurant} /><Logout hint="place.outHint" onLogout={onLogout} /></>}
      {cat === 'security' && <PinSection />}
      {cat === 'backup' && backup}
      {cat === 'start' && startup}
      {cat === 'connection' && <>
        <SetRow label={cook ? t('conn.now', { name: cook }) : t('set.connection')}><span className="flex items-center gap-2.5 font-semibold"><span className={`dot ${conn === 'online' ? '' : 'dot-off'}`} />{t(conn === 'online' ? 'common.online' : 'common.offlineShort')}</span></SetRow><Logout hint="conn.outHint" onLogout={onLogout} />
      </>}
      {cat === 'version' && <VersionSection kind={kind} appVersion={appVersion} />}
      </div>
      {askReset && <Confirm title={t('set.resetAsk')} text={t('set.resetText')} yes={t('set.resetYes')} onClose={() => setAskReset(false)} onYes={() => { settings.reset(); setAskReset(false); }} />}
    </Card></div>
  </div>;
}

/** Câteva culori gata făcute + orice altă culoare. */
function Swatches({ list, value, onPick, children }: { list: AccentPreset[]; value: string | null; onPick: (hex: string | null) => void; children?: ReactNode }) {
  const { t } = useI18n(); const cur = value ? value.toLowerCase() : null; const isOn = (a: AccentPreset) => (a.hex ? a.hex.toLowerCase() : null) === cur; const custom = !!cur && !list.some(isOn);
  return <div className="flex flex-wrap items-center gap-1.5">{children}
      {list.map(a => <button key={a.id} type="button" className={`swatch ${isOn(a) ? 'swatch-on' : ''}`} style={{ background: a.swatch }} aria-label={t(`acc.${a.id}`)} title={t(`acc.${a.id}`)} aria-pressed={isOn(a)} onClick={() => onPick(a.hex)}>{isOn(a) && <Check size={20} strokeWidth={3} />}</button>)}
      <label className={`swatch cursor-pointer overflow-hidden ${custom ? 'swatch-on' : ''}`} title={t('set.accentCustom')}
        style={{ background: custom ? cur : 'conic-gradient(#ef4444,#f59e0b,#10b981,#2f6df6,#8b5cf6,#ec4899,#ef4444)' }}>
        {custom ? <Check size={20} strokeWidth={3} /> : <Palette size={18} strokeWidth={2.25} />}
        <input type="color" aria-label={t('set.accentCustom')} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={isHexColor(value) ? value : BLUE} onChange={e => onPick(e.target.value)} />
      </label>
    </div>;
}
/** Culoarea butoanelor „Gata” și „Servită” și a comenzilor noi; până alegi una, e cea a aplicației. */
const OK_COLORS = ACCENTS.map(a => ({ ...a, hex: a.swatch }));
/** Numele restaurantului; Enter îl salvează. */
function NameSection({ r }: { r: Restaurant }) {
  const { t } = useI18n(); const toast = useToast(); const [name, setName] = useState(r.name); const [busy, setBusy] = useState(false); const to = name.trim().replace(/\s+/g, ' ');
  useEffect(() => setName(r.name), [r.name]);
  const save = async () => { if (!to || to === r.name || busy) return; setBusy(true); try { await api.updateRestaurant({ name: to }); toast(t('place.saved'), 'ok'); } catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); } };
  return <SetRow label={t('pair.restaurantName')}><div className="flex w-full gap-2 sm:w-[26rem]"><input className="input !text-lg !font-bold" aria-label={t('pair.restaurantName')} autoFocus maxLength={60} value={name} onFocus={e => e.currentTarget.select()} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save(); }} />
    <button className="btn-primary" disabled={busy || !to || to === r.name} onClick={save}>{t('common.save')}</button></div></SetRow>;
}
function Logout({ hint, onLogout }: { hint: string; onLogout: () => void }) { const { t } = useI18n(); return <SetRow label={t('nav.logout')} hint={t(hint)}><button className="btn-soft" onClick={onLogout}><LogOut {...SM} /> {t('nav.logout')}</button></SetRow>; }

/** După câte minute se fac galbene minutele, apoi toată comanda. Se salvează singur și ajunge pe toate tabletele; al doilea prag vine mereu după primul. */
function LateSection({ r }: { r: Restaurant }) {
  const { t } = useI18n(); const toast = useToast(); const [v, setV] = useState([r.warn_minutes, r.late_minutes]); const unsaved = useRef<number[] | null>(null);
  const save = () => { const x = unsaved.current; if (!x) return; unsaved.current = null; api.updateRestaurant({ warn_minutes: x[0], late_minutes: x[1] }).catch(e => { toast(e.message, 'warn'); setV([r.warn_minutes, r.late_minutes]); }); };
  const saveRef = useRef(save); saveRef.current = save;
  useEffect(() => { if (!unsaved.current) setV([r.warn_minutes, r.late_minutes]); }, [r.warn_minutes, r.late_minutes]);
  useEffect(() => { if (!unsaved.current) return; const i = setTimeout(() => saveRef.current(), 600); return () => clearTimeout(i); }, [v]);
  useEffect(() => () => saveRef.current(), []);   // ieși din Setări imediat după apăsare: se salvează și așa
  const set = (i: 0 | 1, to: number) => { const n = Math.min(239 + i, Math.max(1 + i, Math.round(to) || 0)); const next = i ? [Math.min(v[0], n - 1), n] : [n, Math.max(v[1], n + 1)]; unsaved.current = next; setV(next); };
  const row = (i: 0 | 1, tone: string, label: string) => <SetRow label={<span className={`chip ${tone} !px-2.5 !py-1 !text-base`}>{t(label)}</span>}><Mins value={v[i]} onSet={n => set(i, n)} /></SetRow>;
  return <div className="border-t border-line"><div className="py-3.5"><b className="block text-lg font-bold leading-tight">{t('late.title')}</b><small className="mt-0.5 block text-sm font-medium leading-snug text-ocean-ink2">{t('late.hint')}</small></div><div className="border-t border-line">{row(0, 'chip-warn', 'late.warn')}{row(1, 'chip-late', 'late.late')}</div></div>;
}
/** „după − 30 + minute”. */
function Mins({ value, onSet }: { value: number; onSet: (n: number) => void }) {
  const { t } = useI18n();
  return <span className="flex items-center gap-1.5"><span className="mr-2 text-ocean-ink2">{t('late.after')}</span><button className="btn-soft w-11 !px-0" aria-label="−" onClick={() => onSet(value - 1)}><Minus {...SM} /></button><Num value={value} onSet={onSet} /><button className="btn-soft w-11 !px-0" aria-label="+" onClick={() => onSet(value + 1)}><Plus {...SM} /></button><span className="ml-2 text-ocean-ink2">{t('late.minutes')}</span></span>;
}
function Num({ value, onSet }: { value: number; onSet: (n: number) => void }) {
  const [txt, setTxt] = useState<string | null>(null); const done = () => { if (txt !== null && txt !== '') onSet(+txt); setTxt(null); };
  return <input className="input !w-[4.5rem] !px-1 text-center !text-xl !font-extrabold" inputMode="numeric" value={txt ?? String(value)} onFocus={e => e.currentTarget.select()} onChange={e => setTxt(e.target.value.replace(/\D/g, '').slice(0, 3))} onBlur={done} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
}

const BAR_MAX = 4;
/** Bara de jos (telefon): ordinea butoanelor și ce intră în bară; restul rămân în „Mai mult”. */
function BarSection({ items }: { items: SettingsProps['barItems'] }) {
  const { t } = useI18n(); const s = useSettings();
  const byId = new Map(items.map(i => [i.id, i]));
  const ids = (s.navBar ?? items.filter(i => i.pin).map(i => i.id)).filter(id => byId.has(id));
  const rest = items.filter(i => !ids.includes(i.id));
  const save = (a: string[]) => settings.set({ navBar: a });
  const move = (i: number, d: -1 | 1) => { const a = [...ids]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; save(a); };
  const row = (it: { id: string; label: string; icon: ReactNode }, actions: ReactNode) => <div key={it.id} className="flex min-h-[48px] items-center gap-1 border-t border-line pl-3 pr-1 first:border-t-0">
    <span className="nav-ico mr-2 text-ocean-ink2">{it.icon}</span><span className="min-w-0 flex-1 truncate font-semibold">{it.label}</span>{actions}</div>;
  return <div className="space-y-4 py-3">
    <div className="leading-snug text-ocean-ink2">{t('set.barHint')}</div>
    <div><div className="label">{t('set.barIn')}</div>
      <div className="overflow-hidden rounded-lg surface">{ids.map((id, i) => row(byId.get(id)!, <>
        <button className="ico-btn" disabled={i === 0} aria-label={t('menu.moveUp')} onClick={() => move(i, -1)}><ChevronUp size={20} strokeWidth={2.2} /></button>
        <button className="ico-btn" disabled={i === ids.length - 1} aria-label={t('menu.moveDown')} onClick={() => move(i, 1)}><ChevronDown size={20} strokeWidth={2.2} /></button>
        <button className="ico-btn" aria-label={t('common.delete')} onClick={() => save(ids.filter(x => x !== id))}><X size={20} strokeWidth={2.2} /></button></>))}
        {!ids.length && <div className="p-3 text-ocean-ink2">{t('common.none')}</div>}</div></div>
    {rest.length > 0 && <div><div className="label">{t('set.barMore')}</div>
      <div className="overflow-hidden rounded-lg surface">{rest.map(it => row(it, <button className="ico-btn" disabled={ids.length >= BAR_MAX} aria-label={t('common.add')} onClick={() => save([...ids, it.id])}><Plus size={20} strokeWidth={2.2} /></button>))}</div>
      {ids.length >= BAR_MAX && <div className="pt-1.5 text-sm text-ocean-ink2">{t('set.barFull')}</div>}</div>}
    <button className="btn-soft" onClick={() => settings.set({ navBar: null })}><RotateCcw {...SM} /> {t('set.barReset')}</button>
  </div>;
}

function PinSection() {
  const { t } = useI18n(); const s = useSettings(); const toast = useToast(); const [pin, setPin] = useState('');
  const save = async () => { if (pin.length !== 4) return; settings.set({ pinHash: await hashPin(pin), pinEnabled: true }); setPin(''); toast(t('set.pinSaved'), 'ok'); };
  return <>
    <SetRow label={t(s.pinHash ? 'set.pinChange' : 'set.pinSet')} hint={t('set.pinHint')}>
      <div className="flex gap-2"><input className="input !w-40 text-center !text-xl !font-extrabold tracking-[.4em]" aria-label={t('set.pinSet')} inputMode="numeric" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} onKeyDown={e => { if (e.key === 'Enter') save(); }} />
        <button className="btn-primary" disabled={pin.length !== 4} onClick={save}>{t('common.save')}</button></div></SetRow>
    {s.pinHash && <Toggle checked={s.pinEnabled} onChange={v => settings.set({ pinEnabled: v })} label={t('set.pinEnable')} />}
  </>;
}

/** Versiunea instalată, cea nouă (dacă există) și ce e nou în cea de acum. */
function VersionSection({ kind, appVersion }: { kind: SettingsProps['kind']; appVersion: string }) {
  const { t, lang } = useI18n(); const u = useUpdates();
  return <>
    {u.file ? <SetRow label={t('upd.ready', { v: u.file.version })} hint={<span className={u.failed === 'load' ? 'font-semibold text-bad' : ''}><UpdateHint /></span>}><UpdateStatus /></SetRow>
      : <SetRow label={t('upd.now', { v: appVersion })} hint={<span className={u.failed ? 'font-semibold text-warnc' : ''}>{t(u.failed ? 'upd.noCheck' : u.checked ? 'upd.latest' : 'upd.auto')}</span>}>
        <button className="btn-soft" disabled={u.step === 'checking'} onClick={() => updater.check()}><Search {...SM} /> {t(u.step === 'checking' ? 'upd.checking' : 'upd.check')}</button></SetRow>}
    <div className="border-t border-line pb-3 pt-4"><div className="h2 pb-1">{t('upd.news', { v: appVersion })}</div><NewsList kind={kind} lang={lang} /></div>
  </>;
}
