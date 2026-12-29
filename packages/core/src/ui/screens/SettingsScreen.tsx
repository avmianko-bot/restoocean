import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AlarmClock, ArrowUpCircle, Bell, Check, ChevronDown, ChevronLeft, ChevronUp, DatabaseBackup, Link2, Lock, LogOut, Minus, MonitorSmartphone, Moon, Palette, PanelBottom, Plus, RotateCcw, Search, Store, Sun, SunMoon, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { api } from '../../services/supabase/api';
import type { Conn } from '../../services/supabase/realtime';
import { hashPin, settings, useSettings } from '../../services/settings';
import { sound } from '../../services/sound';
import { TONES } from '../../services/tones';
import { haptic } from '../../services/haptics';
import { updater, useUpdates } from '../../services/updater';
import { useI18n } from '../../i18n';
import { useIsPhone } from '../../services/device';
import { Icon } from '../components/Icon';
import { Card, Confirm, Field, NavOrderList, Segmented, Toggle, orderNav, useToast } from '../components/ui';
import { NewsList, UpdateHint, UpdateStatus } from '../components/UpdateBar';
import { ACCENTS, isHexColor, type AccentPreset } from '../theme/accent';
import { PinGate } from './PinGate';
import { LANGS, type Device, type Lang, type Restaurant } from '../../domain/types';

export type SettingsCat = 'bar' | 'display' | 'place' | 'sound' | 'orders' | 'security' | 'backup' | 'connection' | 'version';
export interface SettingsProps {
  kind: 'kitchen' | 'cashier'; device: Device; appVersion: string; conn: Conn; onLogout: () => void;
  /** Tableta: cine gătește pe ea acum */ cook?: string; /** categoria cu care se deschide */ start?: SettingsCat;
  /** Butoanele aplicației: pe telefon se alege ce intră în bara de jos, la Casier ordinea lor în meniu. */
  barItems: { id: string; label: string; icon: ReactNode; pin?: boolean }[];
  /** Casierul: minutele după care o comandă se colorează */ restaurant?: Restaurant | null;
  /** Casierul: ecranul copiilor de siguranță */ backup?: ReactNode;
}
const IC = { size: 18, strokeWidth: 1.75 } as const;
const ICONS: Record<SettingsCat, ReactNode> = { bar: <PanelBottom {...IC} />, display: <MonitorSmartphone {...IC} />, place: <Store {...IC} />, sound: <Bell {...IC} />, orders: <AlarmClock {...IC} />, security: <Lock {...IC} />, backup: <DatabaseBackup {...IC} />, connection: <Link2 {...IC} />, version: <ArrowUpCircle {...IC} /> };

/** Setări, pe categorii: la Casier Afișaj, Restaurantul, Sunete, Comenzi întârziate, Cod PIN, Copie de siguranță și Versiune; pe tabletă Afișaj, Sunete, Cod PIN, Conexiune și Versiune. */
export function SettingsScreen(p: SettingsProps) { return <PinGate><Inner {...p} /></PinGate>; }
function Inner({ kind, device, appVersion, conn, onLogout, cook, start, barItems, restaurant, backup }: SettingsProps) {
  const { t, lang } = useI18n(); const s = useSettings(); const phone = useIsPhone(); const native = Capacitor.isNativePlatform(); const kitchen = kind === 'kitchen'; const news = useUpdates();
  const [picked, setPicked] = useState<SettingsCat | null>(start ?? null); const [askReset, setAskReset] = useState(false); const cat: SettingsCat | null = picked ?? (phone ? null : 'display');
  const cats: SettingsCat[] = ['display', ...(kitchen ? [] : ['place' as const]), ...(phone ? ['bar' as const] : []), 'sound', ...(kitchen ? [] : ['orders' as const]), 'security', kitchen ? 'connection' : 'backup', 'version'];
  useEffect(() => { if (native) (s.keepAwake ? KeepAwake.keepAwake() : KeepAwake.allowSleep()).catch(() => {}); }, [s.keepAwake]); // eslint-disable-line

  const list = <Card className="flex w-full shrink-0 flex-col gap-1.5 overflow-auto p-4 md:w-80">
    <div className="h1 mb-1">{t('nav.settings')}</div>
    {cats.map(c => <button key={c} onClick={() => setPicked(c)} className={`set-card ${cat === c ? 'set-card-on' : ''}`}><span className="set-ico">{ICONS[c]}</span>
      <span className="min-w-0 flex-1"><span className="block font-bold">{t(`set.${c}`)}</span><span className="block text-sm opacity-75">{t(`set.sub.${c}`)}</span></span>
      {c === 'version' && news.file && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400" />}</button>)}
  </Card>;
  if (!cat) return <div className="flex h-full min-h-0">{list}</div>;
  return <div className="flex h-full min-h-0 gap-3">
    {!phone && list}
    <Card className="min-w-0 flex-1 space-y-5 overflow-auto p-5">
      {phone && <button className="btn-ghost !min-h-[40px]" onClick={() => setPicked(null)}><ChevronLeft {...IC} /> {t('nav.settings')}</button>}
      <div className="h1">{t(`set.${cat}`)}</div>
      {cat === 'display' && <>
        <Field label={t('set.language')}><Segmented<Lang> value={lang} options={LANGS} onChange={l => { settings.set({ lang: l }); api.touchDevice(device.id, { lang: l }).catch(() => {}); }} /></Field>
        <div><Field label={t('set.theme')}><Segmented<'light' | 'dark' | 'auto'> value={s.theme} options={[{ id: 'light', label: <><Sun {...IC} /> {t('set.themeLight')}</> }, { id: 'dark', label: <><Moon {...IC} /> {t('set.themeDark')}</> }, { id: 'auto', label: <><SunMoon {...IC} /> {t('set.themeAuto')}</> }]} onChange={v => settings.set({ theme: v, themeSet: true })} /></Field>
          {s.theme === 'auto' && <div className="pt-1.5 text-sm text-ocean-ink2">{t('set.themeAutoHint')}</div>}</div>
        {/* div, nu Field (<label>): altfel un clic pe text ar apăsa primul buton din listă */}
        <div><span className="label">{t('set.accent')}</span><AccentPicker /></div>
        <div><span className="label">{t('set.okColor')}</span><OkPicker sample={kitchen ? 'order.markDone' : 'order.served'} /></div>
        <Field label={`${t('set.fontSize')}: ${Math.round(s.textScale * 100)}%`}><input type="range" min={0.7} max={1.3} step={0.05} value={s.textScale} onChange={e => settings.set({ textScale: +e.target.value })} className="w-full" /></Field>
        <div><Toggle checked={s.fontStyle === 'readable'} onChange={v => settings.set({ fontStyle: v ? 'readable' : 'modern' })} label={t('set.clear')} />
          {kitchen && <Toggle checked={s.showTotal} onChange={v => settings.set({ showTotal: v })} label={t('set.showTotal')} hint={t('set.showTotalHint')} />}
          {kitchen && <Toggle checked={s.fullScreen} onChange={v => settings.set({ fullScreen: v })} label={t('set.fullScreen')} hint={t('set.fullScreenHint')} />}
          {native && <Toggle checked={s.keepAwake} onChange={v => settings.set({ keepAwake: v })} label={t('set.keepAwake')} />}</div>
        {!kitchen && <div><span className="label">{t('nav.arrangeTitle')}</span><NavOrderList nav={barItems} /></div>}
        <button className="btn-ghost" onClick={() => setAskReset(true)}><RotateCcw {...IC} /> {t('set.reset')}</button>
      </>}
      {cat === 'sound' && <>
        <Toggle checked={s.soundOn} onChange={v => settings.set({ soundOn: v })} label={t('set.soundOn')} />
        {s.soundOn && <>
          <div className="flex items-end gap-3"><div className="min-w-0 flex-1"><Field label={`${t('set.volume')}: ${Math.round(s.volume * 100)}%`}><input type="range" min={0} max={1} step={0.05} value={s.volume} onChange={e => settings.set({ volume: +e.target.value })} className="w-full" /></Field></div>
            <button className="btn-soft shrink-0" onClick={sound.newOrder}><Bell {...IC} /> {t('set.listen')}</button></div>
          {kitchen && <Toggle checked={s.ringRepeat} onChange={v => settings.set({ ringRepeat: v })} label={t('set.ringRepeat')} hint={t('set.ringRepeatHint')} />}
          <Toggle checked={s.soundAlert} onChange={v => settings.set({ soundAlert: v })} label={t(kitchen ? 'set.soundAlert' : 'set.soundOut')} />
          <div><span className="label">{t('set.ringtone')}</span><div className="grid gap-2 sm:grid-cols-2">{TONES.map(x => <button key={x.id} className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left ${s.ringtone === x.id ? 'border-ocean-500 bg-ocean-50 font-semibold' : 'border-ocean-200'}`} onClick={() => { settings.set({ ringtone: x.id }); sound.playTone(x.id); }}><span>{t(`tone.${x.id}`)}</span>{s.ringtone === x.id && <Icon n="check" />}</button>)}</div></div>
        </>}
        {native && <><Toggle checked={s.haptics} onChange={v => { settings.set({ haptics: v }); if (v) haptic.success(); }} label={t('set.haptics')} />
          <Toggle checked={s.bgNotify} onChange={v => settings.set({ bgNotify: v })} label={t('set.bgNotify')} hint={t('set.bgNotifyHint')} /></>}
      </>}
      {cat === 'bar' && <BarSection items={kitchen ? barItems : orderNav(barItems, s.navOrder)} />}
      {cat === 'orders' && restaurant && <LateSection r={restaurant} />}
      {cat === 'place' && restaurant && <><NameSection r={restaurant} /><Logout hint="place.outHint" onLogout={onLogout} /></>}
      {cat === 'security' && <PinSection />}
      {cat === 'backup' && backup}
      {cat === 'connection' && <>
        <div className="flex items-center gap-2.5"><span className={`h-3 w-3 shrink-0 rounded-full ${conn === 'online' ? 'bg-teal-500' : 'bg-amber-400'}`} /><b>{t(conn === 'online' ? 'common.online' : 'common.offlineShort')}</b></div>
        {cook && <div className="text-lg font-bold">{t('conn.now', { name: cook })}</div>}<Logout hint="conn.outHint" onLogout={onLogout} />
      </>}
      {cat === 'version' && <VersionSection kind={kind} appVersion={appVersion} />}
      {askReset && <Confirm title={t('set.resetAsk')} text={t('set.resetText')} yes={t('set.resetYes')} onClose={() => setAskReset(false)} onYes={() => { settings.reset(); setAskReset(false); }} />}
    </Card>
  </div>;
}

/** Câteva culori gata făcute + orice altă culoare. */
function Swatches({ list, value, onPick, children }: { list: AccentPreset[]; value: string | null; onPick: (hex: string | null) => void; children?: ReactNode }) {
  const { t } = useI18n(); const cur = value ? value.toLowerCase() : null; const isOn = (a: AccentPreset) => (a.hex ? a.hex.toLowerCase() : null) === cur; const custom = !!cur && !list.some(isOn);
  return <div className="flex flex-wrap items-center gap-3">{children}
      {list.map(a => <button key={a.id} type="button" className={`swatch ${isOn(a) ? 'swatch-on' : ''}`} style={{ background: a.swatch }} aria-label={t(`acc.${a.id}`)} title={t(`acc.${a.id}`)} aria-pressed={isOn(a)} onClick={() => onPick(a.hex)}>{isOn(a) && <Check size={20} strokeWidth={3} />}</button>)}
      <label className={`swatch cursor-pointer overflow-hidden ${custom ? 'swatch-on' : ''}`} title={t('set.accentCustom')}
        style={{ background: custom ? cur : 'conic-gradient(#ef4444,#f59e0b,#10b981,#0ea5e9,#8b5cf6,#ec4899,#ef4444)' }}>
        {custom ? <Check size={20} strokeWidth={3} /> : <Palette size={18} strokeWidth={2.25} />}
        <input type="color" aria-label={t('set.accentCustom')} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={isHexColor(value) ? value : '#0ea5e9'} onChange={e => onPick(e.target.value)} />
      </label>
    </div>;
}
const OK_COLORS = ACCENTS.map(a => ({ ...a, hex: a.swatch }));
/** Culoarea butoanelor „Gata” și „Servită” și a comenzilor noi; până alegi una, e cea a aplicației. Butonul din dreapta arată cum iese. */
function OkPicker({ sample }: { sample: string }) {
  const { t } = useI18n(); const s = useSettings();
  return <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><Swatches list={OK_COLORS} value={s.okColor} onPick={okColor => settings.set({ okColor })}>
    <button type="button" className={`cook-chip !px-4 ${s.okColor ? '' : 'cook-chip-on'}`} aria-pressed={!s.okColor} onClick={() => settings.set({ okColor: null })}>{t('set.okSame')}</button></Swatches>
    <span className="btn-ok pointer-events-none" aria-hidden><Check size={20} strokeWidth={2.2} /> {t(sample)}</span></div>;
}
/** Numele restaurantului; Enter îl salvează. */
function NameSection({ r }: { r: Restaurant }) {
  const { t } = useI18n(); const toast = useToast(); const [name, setName] = useState(r.name); const [busy, setBusy] = useState(false); const to = name.trim().replace(/\s+/g, ' ');
  useEffect(() => setName(r.name), [r.name]);
  const save = async () => { if (!to || to === r.name || busy) return; setBusy(true); try { await api.updateRestaurant({ name: to }); toast(t('place.saved'), 'ok'); } catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); } };
  return <Field label={t('pair.restaurantName')}><div className="flex max-w-xl gap-2"><input className="input !text-lg font-semibold" autoFocus maxLength={60} value={name} onFocus={e => e.currentTarget.select()} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save(); }} />
    <button className="btn-primary" disabled={busy || !to || to === r.name} onClick={save}>{t('common.save')}</button></div></Field>;
}
function Logout({ hint, onLogout }: { hint: string; onLogout: () => void }) { const { t } = useI18n(); return <div className="space-y-2"><div className="text-ocean-ink2">{t(hint)}</div><button className="btn-soft" onClick={onLogout}><LogOut {...IC} /> {t('nav.logout')}</button></div>; }

/** Culoarea aplicației, iar în tema întunecată și fundalul ei. */
function AccentPicker() {
  const { t } = useI18n(); const s = useSettings();
  return <div className="space-y-2">
    <Swatches list={ACCENTS} value={s.accent} onPick={accent => settings.set({ accent })} />
    {s.theme !== 'light' && <div className="pt-1"><span className="label">{t('set.darkBg')}</span><Segmented<'black' | 'tint'> value={s.darkTint ? 'tint' : 'black'} options={[{ id: 'black', label: t('set.darkBgBlack') }, { id: 'tint', label: t('set.darkBgTint') }]} onChange={v => settings.set({ darkTint: v === 'tint' })} /></div>}
  </div>;
}

/** După câte minute se fac galbene minutele, apoi toată comanda. Se salvează singur și ajunge pe toate tabletele; al doilea prag vine mereu după primul. */
function LateSection({ r }: { r: Restaurant }) {
  const { t } = useI18n(); const toast = useToast(); const [v, setV] = useState([r.warn_minutes, r.late_minutes]); const unsaved = useRef<number[] | null>(null);
  const save = () => { const x = unsaved.current; if (!x) return; unsaved.current = null; api.updateRestaurant({ warn_minutes: x[0], late_minutes: x[1] }).catch(e => { toast(e.message, 'warn'); setV([r.warn_minutes, r.late_minutes]); }); };
  const saveRef = useRef(save); saveRef.current = save;
  useEffect(() => { if (!unsaved.current) setV([r.warn_minutes, r.late_minutes]); }, [r.warn_minutes, r.late_minutes]);
  useEffect(() => { if (!unsaved.current) return; const i = setTimeout(() => saveRef.current(), 600); return () => clearTimeout(i); }, [v]);
  useEffect(() => () => saveRef.current(), []);   // ieși din Setări imediat după apăsare: se salvează și așa
  const set = (i: 0 | 1, to: number) => { const n = Math.min(239 + i, Math.max(1 + i, Math.round(to) || 0)); const next = i ? [Math.min(v[0], n - 1), n] : [n, Math.max(v[1], n + 1)]; unsaved.current = next; setV(next); };
  const row = (i: 0 | 1, tone: string, label: string) => <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><span className={`chip ${tone} min-w-[15rem] justify-center !py-2 !text-base`}>{t(label)}</span><span className="text-ocean-ink2">{t('late.after')}</span>
    <span className="flex items-center gap-2"><button className="btn-ghost !px-3.5" aria-label="−" onClick={() => set(i, v[i] - 1)}><Minus {...IC} /></button>
      <Num value={v[i]} onSet={n => set(i, n)} /><button className="btn-ghost !px-3.5" aria-label="+" onClick={() => set(i, v[i] + 1)}><Plus {...IC} /></button><span>{t('late.minutes')}</span></span></div>;
  return <><div className="text-ocean-ink2">{t('late.hint')}</div>{row(0, 'chip-warn', 'late.warn')}{row(1, 'chip-late', 'late.late')}</>;
}
function Num({ value, onSet }: { value: number; onSet: (n: number) => void }) {
  const [txt, setTxt] = useState<string | null>(null); const done = () => { if (txt !== null && txt !== '') onSet(+txt); setTxt(null); };
  return <input className="input !w-20 text-center !text-xl font-extrabold" inputMode="numeric" value={txt ?? String(value)} onFocus={e => e.currentTarget.select()} onChange={e => setTxt(e.target.value.replace(/\D/g, '').slice(0, 3))} onBlur={done} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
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
  const row = (it: { id: string; label: string; icon: ReactNode }, actions: ReactNode) => <div key={it.id} className="flex items-center gap-2 rounded-xl p-2 surface">
    <span className="nav-ico">{it.icon}</span><span className="min-w-0 flex-1 truncate font-semibold">{it.label}</span>{actions}</div>;
  const btn = 'btn-ghost !min-h-[44px] !px-3';
  return <>
    <div className="text-ocean-ink2">{t('set.barHint')}</div>
    <div><div className="label">{t('set.barIn')}</div>
      <div className="space-y-2">{ids.map((id, i) => row(byId.get(id)!, <>
        <button className={btn} disabled={i === 0} aria-label={t('menu.moveUp')} onClick={() => move(i, -1)}><ChevronUp size={20} /></button>
        <button className={btn} disabled={i === ids.length - 1} aria-label={t('menu.moveDown')} onClick={() => move(i, 1)}><ChevronDown size={20} /></button>
        <button className={btn} aria-label={t('common.delete')} onClick={() => save(ids.filter(x => x !== id))}><X size={20} /></button></>))}
        {!ids.length && <div className="text-ocean-ink2">{t('common.none')}</div>}</div></div>
    {rest.length > 0 && <div><div className="label">{t('set.barMore')}</div>
      <div className="space-y-2">{rest.map(it => row(it, <button className={btn} disabled={ids.length >= BAR_MAX} aria-label={t('common.add')} onClick={() => save([...ids, it.id])}><Plus size={20} /></button>))}</div>
      {ids.length >= BAR_MAX && <div className="pt-1.5 text-sm text-ocean-ink2">{t('set.barFull')}</div>}</div>}
    <button className="btn-soft" onClick={() => settings.set({ navBar: null })}><RotateCcw {...IC} /> {t('set.barReset')}</button>
  </>;
}

function PinSection() {
  const { t } = useI18n(); const s = useSettings(); const toast = useToast(); const [pin, setPin] = useState('');
  const save = async () => { if (pin.length !== 4) return; settings.set({ pinHash: await hashPin(pin), pinEnabled: true }); setPin(''); toast(t('set.pinSaved'), 'ok'); };
  return <>
    <div className="text-ocean-ink2">{t('set.pinHint')}</div>
    <Field label={t(s.pinHash ? 'set.pinChange' : 'set.pinSet')}>
      <div className="flex gap-2"><input className="input max-w-[10rem] text-center text-xl tracking-[.5em]" inputMode="numeric" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} onKeyDown={e => { if (e.key === 'Enter') save(); }} />
        <button className="btn-primary" disabled={pin.length !== 4} onClick={save}>{t('common.save')}</button></div></Field>
    {s.pinHash && <Toggle checked={s.pinEnabled} onChange={v => settings.set({ pinEnabled: v })} label={t('set.pinEnable')} />}
  </>;
}

/** Versiunea instalată, cea nouă (dacă există) și ce e nou în cea de acum. */
function VersionSection({ kind, appVersion }: { kind: SettingsProps['kind']; appVersion: string }) {
  const { t, lang } = useI18n(); const u = useUpdates();
  return <>
    {u.file ? <div className="flex flex-wrap items-center gap-4 rounded-2xl p-4 surface"><span className="min-w-[12rem] flex-1"><b className="block text-lg">{t('upd.ready', { v: u.file.version })}</b><span className={`block text-sm ${u.failed === 'load' ? 'font-semibold text-bad' : 'text-ocean-ink2'}`}><UpdateHint /></span></span><UpdateStatus /></div>
      : <div className="flex flex-wrap items-center gap-3">
        <span className="min-w-[12rem] flex-1"><b className="block text-lg">{t('upd.now', { v: appVersion })}</b><span className={`block text-sm ${u.failed ? 'font-semibold text-warnc' : 'text-ocean-ink2'}`}>{t(u.failed ? 'upd.noCheck' : u.checked ? 'upd.latest' : 'upd.auto')}</span></span>
        <button className="btn-soft" disabled={u.step === 'checking'} onClick={() => updater.check()}><Search {...IC} /> {t(u.step === 'checking' ? 'upd.checking' : 'upd.check')}</button></div>}
    <div><div className="h2 pb-2">{t('upd.news', { v: appVersion })}</div><NewsList kind={kind} lang={lang} /></div>
  </>;
}
