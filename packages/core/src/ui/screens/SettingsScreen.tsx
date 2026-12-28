import { Icon } from '../components/Icon';
import { TONES } from '../../services/tones';
import { useEffect, useState, type ReactNode } from 'react';
import { Moon, Sun, SunMoon, Check, Palette, ArrowUpCircle, ChevronDown, ChevronLeft, ChevronUp, PanelBottom, Plus, X, Bell, CheckCircle2, DatabaseBackup, Download, Info, Link2, Lock, MonitorSmartphone, RefreshCw, RotateCcw, Search, Send, Sparkles } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { api } from '../../services/supabase/api';
import { signOutAll } from '../../services/supabase/client';
import type { Conn } from '../../services/supabase/realtime';
import { hashPin, settings, useSettings } from '../../services/settings';
import { sound } from '../../services/sound';
import { haptic } from '../../services/haptics';
import { createLocalBackup, lastLocalBackup, sendLocalBackup } from '../../services/backup';
import { downloadUpdate, findUpdate, installUpdate } from '../../services/updater';
import { useI18n } from '../../i18n';
import { useIsPhone } from '../../services/device';
import { APP_INFO } from '../../changelog';
import { Card, Field, NavOrderList, Segmented, Toggle, orderNav, useToast } from '../components/ui';
import { ACCENTS, isHexColor, type AccentPreset } from '../theme/accent';
import { PinGate } from './PinGate';
import { LANGS, type Device, type Lang, type Release } from '../../domain/types';

export type Cat = 'bar' | 'display' | 'sound' | 'security' | 'backup' | 'connection' | 'updates' | 'about';
export interface SettingsProps {
  kind: 'kitchen' | 'cashier'; device: Device; appVersion: string; conn: Conn;
  backupData?: () => { orders?: unknown; stock?: unknown }; onRePair: () => void;
  /** Dacă e dat, secțiunea e aleasă din meniul lateral (subcategorie) și coloana proprie nu se mai afișează. */
  section?: Cat;
  /** Butoanele aplicației (pentru secțiunea „Bara de jos”, doar pe telefon): id, etichetă, iconiță, dacă sunt implicit în bară. */
  barItems?: { id: string; label: string; icon: ReactNode; pin?: boolean }[];
  /** Casierul: în Afișaj apare și lista cu săgeți pentru ordinea butoanelor din meniu. */
  navArrange?: boolean;
}
const IC = { size: 18, strokeWidth: 1.75 } as const;
/** Subcategoriile Setărilor, pentru meniul lateral pliabil. */
export function settingsNavChildren(t: (k: string) => string): { id: string; label: string; icon: ReactNode }[] {
  return [{ id: 'settings:display', label: t('set.display'), icon: <MonitorSmartphone {...IC} /> }, { id: 'settings:sound', label: t('set.sound'), icon: <Bell {...IC} /> },
    { id: 'settings:security', label: t('set.security'), icon: <Lock {...IC} /> }, { id: 'settings:backup', label: t('set.backup'), icon: <DatabaseBackup {...IC} /> },
    { id: 'settings:connection', label: t('set.connection'), icon: <Link2 {...IC} /> }, { id: 'settings:updates', label: t('set.updates'), icon: <ArrowUpCircle {...IC} /> },
    { id: 'settings:about', label: t('set.about'), icon: <Info {...IC} /> }].filter(c => Capacitor.isNativePlatform() || c.id !== 'settings:updates'); // actualizarea APK există doar pe Android; pe Windows se instalează noul Setup
}
/** Setări pe categorii: Afișaj, Sunete, Securitate, Backup, Conexiune & Stație, Actualizări. */
export function SettingsScreen(p: SettingsProps) {
  return <PinGate><Inner {...p} /></PinGate>;
}
function Inner({ kind, device, appVersion, conn, backupData, onRePair, section, barItems, navArrange }: SettingsProps) {
  const { t, lang } = useI18n(); const s = useSettings(); const toast = useToast();
  const phone = useIsPhone(); const [cat0, setCat] = useState<Cat | null>(null); const cat: Cat | null = section ?? cat0 ?? (phone ? null : 'display');
  const cats: { id: Cat; icon: ReactNode; label: string }[] = settingsNavChildren(t).map(c => ({ ...c, id: c.id.split(':')[1] as Cat }));
  if (phone && barItems?.length) cats.splice(1, 0, { id: 'bar', icon: <PanelBottom {...IC} />, label: t('set.bar') });
  useEffect(() => { if (Capacitor.isNativePlatform()) (s.keepAwake ? KeepAwake.keepAwake() : KeepAwake.allowSleep()).catch(() => {}); }, [s.keepAwake]);

  const list = <Card className="flex w-full shrink-0 flex-col gap-1.5 overflow-auto p-4 md:w-80">
    <div className="h1">{t('nav.settings')}</div><div className="mb-2 text-ocean-ink2">{t('set.pick')}</div>
    {cats.map(c => <button key={c.id} onClick={() => setCat(c.id)} className={`set-card ${cat === c.id ? 'set-card-on' : ''}`}><span className="set-ico">{c.icon}</span>
      <span className="min-w-0 flex-1"><span className="block font-bold">{c.label}</span><span className="block text-sm opacity-75">{t(`set.sub.${c.id}`)}</span></span></button>)}
  </Card>;
  if (!cat) return <div className="flex h-full min-h-0">{list}</div>;
  return <div className="flex h-full min-h-0 gap-3">
    {!section && !phone && list}
    <Card className="min-w-0 flex-1 space-y-4 overflow-auto p-5">
      {phone && !section && <button className="btn-ghost !min-h-[40px]" onClick={() => setCat(null)}><ChevronLeft size={18} strokeWidth={1.75} /> {t('nav.settings')}</button>}
      {cat === 'display' && <>
        <div className="h1">{t('set.display')}</div>
        <Field label={t('set.language')}><Segmented<Lang> value={lang} options={LANGS} onChange={l => { settings.set({ lang: l }); api.touchDevice(device.id, { lang: l }).catch(() => {}); }} /></Field>
        <Field label={t('set.theme')}><Segmented<'light' | 'dark' | 'auto'> value={s.theme} options={[{ id: 'light', label: <><Sun {...IC} /> {t('set.themeLight')}</> }, { id: 'dark', label: <><Moon {...IC} /> {t('set.themeDark')}</> }, { id: 'auto', label: <><SunMoon {...IC} /> {t('set.themeAuto')}</> }]} onChange={v => settings.set({ theme: v, themeSet: true })} /></Field>
        {s.theme === 'auto' && <div className="-mt-2 text-sm text-ocean-ink2">{t('set.themeAutoHint')}</div>}
        {/* div, nu Field (<label>): altfel un clic pe text ar apăsa primul buton din listă */}
        <div><span className="label">{t('set.accent')}</span><AccentPicker /></div>
        {navArrange && barItems && <div><span className="label">{t('nav.arrangeTitle')}</span><div className="pb-2 text-sm text-ocean-ink2">{t('nav.arrangeSettingsHint')}</div><NavOrderList nav={barItems} /></div>}
        <Field label={`${t('set.fontSize')}: ${Math.round(s.fontScale * 100)}%`}><input type="range" min={0.85} max={1.5} step={0.05} value={s.fontScale} onChange={e => settings.set({ fontScale: +e.target.value })} className="w-full" /></Field>
        <Field label={t('set.fontStyle')}><Segmented value={s.fontStyle} options={[{ id: 'modern', label: t('set.fontModern') }, { id: 'readable', label: t('set.fontReadable') }]} onChange={v => settings.set({ fontStyle: v })} /></Field>
        <Field label={`${t('set.blur')}: ${s.blur}px`}><input type="range" min={0} max={28} step={1} value={s.blur} onChange={e => settings.set({ blur: +e.target.value })} className="w-full" /></Field>
        {Capacitor.isNativePlatform() && <Toggle checked={s.keepAwake} onChange={v => settings.set({ keepAwake: v })} label={t('set.keepAwake')} />}
        {kind === 'kitchen' && <>
          <Toggle checked={s.showIngredients} onChange={v => settings.set({ showIngredients: v })} label={t('set.showIngredients')} />
          {s.showIngredients && <Field label={t('set.ingredientsAs')}><Segmented value={s.ingredientsAs} options={[{ id: 'tags', label: t('set.tags') }, { id: 'list', label: t('set.list') }]} onChange={v => settings.set({ ingredientsAs: v })} /></Field>}
        </>}
      </>}
      {cat === 'sound' && <>
        <div className="h1">{t('set.sound')}</div>
        <Toggle checked={s.soundOn} onChange={v => settings.set({ soundOn: v })} label={t('set.soundOn')} />
        <Field label={`${t('set.volume')}: ${Math.round(s.volume * 100)}%`}><input type="range" min={0} max={1} step={0.05} value={s.volume} onChange={e => settings.set({ volume: +e.target.value })} className="w-full" /></Field>
        <Toggle checked={s.soundNew} onChange={v => settings.set({ soundNew: v })} label={t('set.soundNew')} />
        <Toggle checked={s.soundAlert} onChange={v => settings.set({ soundAlert: v })} label={t('set.soundAlert')} />
        {Capacitor.isNativePlatform() && <>
          <Toggle checked={s.haptics} onChange={v => { settings.set({ haptics: v }); if (v) haptic.success(); }} label={t('set.haptics')} />
          <Toggle checked={s.bgNotify} onChange={v => settings.set({ bgNotify: v })} label={t('set.bgNotify')} />
          <div className="text-sm text-ocean-ink2">{t('set.bgNotifyHint')}</div></>}
        <Field label={t('set.ringtone')}><div className="grid gap-2 sm:grid-cols-2">{TONES.map(x => <button key={x.id} className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left ${s.ringtone === x.id ? 'border-ocean-500 bg-ocean-50 font-semibold' : 'border-ocean-200'}`} onClick={() => { settings.set({ ringtone: x.id }); sound.playTone(x.id); }}><span>{t(`tone.${x.id}`)}</span>{s.ringtone === x.id && <Icon n="check" />}</button>)}</div></Field>
        <button className="btn-soft" onClick={sound.test}><Bell {...IC} /> Test</button>
      </>}
      {cat === 'bar' && barItems && <BarSection items={navArrange ? orderNav(barItems, s.navOrder) : barItems} />}
      {cat === 'security' && <PinSection />}
      {cat === 'backup' && <BackupSection device={device} getData={backupData} />}
      {cat === 'connection' && <>
        <div className="h1">{t('set.connection')}</div>
        <div className="flex items-center gap-2"><span className={`h-3 w-3 rounded-full ${conn === 'online' ? 'bg-teal-500' : 'bg-amber-400'}`} /><b>{t('set.status')}:</b> {conn === 'online' ? t('common.online') : t('common.offline')}</div>
        <div><b>{t('common.name')}:</b> {device.name ?? '—'} · <b>ID:</b> <span className="font-mono text-sm">{device.id.slice(0, 8)}</span></div>
        <div className="flex flex-wrap gap-2">
          {kind === 'kitchen' && <button className="btn-soft" onClick={async () => { await signOutAll(); onRePair(); }}><RefreshCw {...IC} /> {t('set.rePair')}</button>}
          <button className="btn-danger" onClick={() => { if (confirm(t('set.resetConfirm'))) settings.reset(); }}><RotateCcw {...IC} /> {t('set.reset')}</button>
        </div>
      </>}
      {cat === 'about' && <AboutSection kind={kind} appVersion={appVersion} />}
      {cat === 'updates' && <UpdatesSection kind={kind} device={device} appVersion={appVersion} toast={toast} />}
    </Card>
  </div>;
}

/** Alegerea culorii aplicației: câteva culori gata făcute + orice altă culoare. */
function AccentPicker() {
  const { t } = useI18n(); const s = useSettings();
  const cur = s.accent ? s.accent.toLowerCase() : null; const isOn = (a: AccentPreset) => (a.hex ? a.hex.toLowerCase() : null) === cur; const custom = !ACCENTS.some(isOn);
  return <div className="space-y-2">
    <div className="flex flex-wrap items-center gap-3">
      {ACCENTS.map(a => <button key={a.id} type="button" className={`swatch ${isOn(a) ? 'swatch-on' : ''}`} style={{ background: a.swatch }} aria-label={t(`acc.${a.id}`)} title={t(`acc.${a.id}`)} aria-pressed={isOn(a)} onClick={() => settings.set({ accent: a.hex })}>{isOn(a) && <Check size={20} strokeWidth={3} />}</button>)}
      <label className={`swatch cursor-pointer overflow-hidden ${custom ? 'swatch-on' : ''}`} title={t('set.accentCustom')}
        style={{ background: custom && s.accent ? s.accent : 'conic-gradient(#ef4444,#f59e0b,#10b981,#0ea5e9,#8b5cf6,#ec4899,#ef4444)' }}>
        {custom ? <Check size={20} strokeWidth={3} /> : <Palette size={18} strokeWidth={2.25} />}
        <input type="color" aria-label={t('set.accentCustom')} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={isHexColor(s.accent) ? s.accent : '#0ea5e9'} onChange={e => settings.set({ accent: e.target.value })} />
      </label>
    </div>
    <div className="text-sm text-ocean-ink2">{t('set.accentHint')}</div>
    {s.theme !== 'light' && <div className="pt-1"><span className="label">{t('set.darkBg')}</span><Segmented<'black' | 'tint'> value={s.darkTint ? 'tint' : 'black'} options={[{ id: 'black', label: t('set.darkBgBlack') }, { id: 'tint', label: t('set.darkBgTint') }]} onChange={v => settings.set({ darkTint: v === 'tint' })} /></div>}
  </div>;
}

const BAR_MAX = 4;
/** Bara de jos (telefon): ordinea butoanelor și ce intră în bară; restul rămân în „Mai mult”. */
function BarSection({ items }: { items: NonNullable<SettingsProps['barItems']> }) {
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
    <div className="h1">{t('set.bar')}</div>
    <div className="text-ocean-ink2">{t('set.barHint')}</div>
    <div className="label">{t('set.barIn')}</div>
    <div className="space-y-2">{ids.map((id, i) => row(byId.get(id)!, <>
      <button className={btn} disabled={i === 0} aria-label="up" onClick={() => move(i, -1)}><ChevronUp size={20} /></button>
      <button className={btn} disabled={i === ids.length - 1} aria-label="down" onClick={() => move(i, 1)}><ChevronDown size={20} /></button>
      <button className={btn} aria-label="remove" onClick={() => save(ids.filter(x => x !== id))}><X size={20} /></button></>))}
      {!ids.length && <div className="text-ocean-ink2">{t('common.none')}</div>}</div>
    {rest.length > 0 && <><div className="label">{t('set.barMore')}</div>
      <div className="space-y-2">{rest.map(it => row(it, <button className={btn} disabled={ids.length >= BAR_MAX} aria-label="add" onClick={() => save([...ids, it.id])}><Plus size={20} /></button>))}</div>
      {ids.length >= BAR_MAX && <div className="text-sm text-ocean-ink2">{t('set.barFull')}</div>}</>}
    <div><button className="btn-soft" onClick={() => settings.set({ navBar: null })}><RotateCcw {...IC} /> {t('set.barReset')}</button></div>
  </>;
}

function PinSection() {
  const { t } = useI18n(); const s = useSettings(); const [pin, setPin] = useState('');
  return <>
    <div className="h1">{t('set.security')}</div>
    <Field label={s.pinHash ? t('set.pinChange') : t('set.pinSet')}>
      <div className="flex gap-2"><input className="input max-w-[10rem] text-center text-xl tracking-[.5em]" inputMode="numeric" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} />
        <button className="btn-primary" disabled={pin.length !== 4} onClick={async () => { settings.set({ pinHash: await hashPin(pin), pinEnabled: true }); setPin(''); }}>{t('common.save')}</button></div></Field>
    {s.pinHash && <Toggle checked={s.pinEnabled} onChange={v => settings.set({ pinEnabled: v })} label={t('set.pinEnable')} />}
  </>;
}

function BackupSection({ device, getData }: { device: Device; getData?: SettingsProps['backupData'] }) {
  const { t } = useI18n(); const toast = useToast(); const [b, setB] = useState(lastLocalBackup()); const [busy, setBusy] = useState(false);
  return <>
    <div className="h1">{t('set.backup')}</div>
    <div>{b ? <>{t('set.backupLast')}: <b>{new Date(b.createdAt).toLocaleString()}</b>{b.sentAt && <span className="chip chip-ok ml-2">{t('set.backupSent')} {new Date(b.sentAt).toLocaleTimeString()}</span>}</> : t('set.backupNone')}</div>
    <div className="flex flex-wrap gap-2">
      <button className="btn-primary" disabled={busy} onClick={async () => { setB(await createLocalBackup(device, getData?.() ?? {})); toast(t('common.ok'), 'ok'); }}><DatabaseBackup {...IC} /> {t('set.backupCreate')}</button>
      <button className="btn-soft" disabled={busy || !b} onClick={async () => { setBusy(true); try { await sendLocalBackup(device); setB(lastLocalBackup()); toast(t('set.backupSent'), 'ok'); } catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); } }}><Send {...IC} /> {t('set.backupSend')}</button>
    </div></>;
}

function UpdatesSection({ kind, device, appVersion, toast }: { kind: SettingsProps['kind']; device: Device; appVersion: string; toast: (m: string, tone?: 'info' | 'warn' | 'ok') => void }) {
  const { t } = useI18n(); const s = useSettings();
  const [rel, setRel] = useState<Release | null>(null); const [state, setState] = useState<'idle' | 'checking' | 'downloading' | 'ready'>('idle'); const [prog, setProg] = useState(0); const [path, setPath] = useState<string | null>(null); const [checked, setChecked] = useState(false);
  const app = kind;
  async function check(auto = false) {
    setState('checking');
    try { const r = await findUpdate(device, app, appVersion); setRel(r); setChecked(true); setState('idle');
      if (r && (auto || s.updateMode === 'auto')) await download(r); else if (r) toast(`${t('set.updateAvail')}: ${r.version}`, 'info');
    } catch (e: any) { setState('idle'); toast(e.message, 'warn'); }
  }
  async function download(r: Release) {
    setState('downloading');
    try { const p = await downloadUpdate(device, r, setProg); setPath(p); setState('ready'); toast(t('set.updateReady'), 'ok'); } catch (e: any) { setState('idle'); toast(e.message, 'warn'); }
  }
  useEffect(() => { check(); const i = setInterval(() => check(), 10 * 60 * 1000); return () => clearInterval(i); /* eslint-disable-next-line */ }, [s.updateMode]);
  return <>
    <div className="h1">{t('set.updates')}</div>
    <div><b>{t('set.version')}:</b> {appVersion}</div>
    <Field label={t('set.updateMode')}><Segmented value={s.updateMode} options={[{ id: 'manual', label: t('set.manual') }, { id: 'auto', label: t('set.auto') }]}
      onChange={m => { settings.set({ updateMode: m }); api.saveDeviceSettings(device.id, m, { ...s, pinHash: null }).catch(() => {}); }} /></Field>
    <div className="text-sm text-ocean-ink2">{s.updateMode === 'auto' ? t('set.autoHint') : t('set.manualHint')}</div>
    <button className="btn-soft" disabled={state === 'checking'} onClick={() => check()}><Search {...IC} /> {t('set.checkNow')}</button>
    {rel ? <div className="glass space-y-2 p-4"><div className="h2">{t('set.updateAvail')}: v{rel.version}</div>{rel.notes && <div className="whitespace-pre-wrap text-sm">{rel.notes}</div>}
      {state === 'downloading' && <div><div className="h-2 overflow-hidden rounded-full bg-ocean-200"><div className="h-2 bg-ocean-500 transition-all" style={{ width: `${prog}%` }} /></div><div className="mt-1 text-sm">{t('set.downloading')} {prog}%</div></div>}
      {state === 'idle' && <button className="btn-primary" onClick={() => download(rel)}><Download {...IC} /> {t('set.download')}</button>}
      {state === 'ready' && path && <button className="btn-ok" onClick={() => installUpdate(device, rel, path).catch(e => toast(e.message, 'warn'))}><CheckCircle2 {...IC} /> {t('set.install')}</button>}
    </div> : checked && <div className="chip chip-ok">{t('set.upToDate')}</div>}
  </>;
}

function AboutSection({ kind, appVersion }: { kind: SettingsProps['kind']; appVersion: string }) {
  const { t, lang } = useI18n(); const info = APP_INFO[kind];
  return <>
    <div className="h1">{info.name}</div>
    <div className="flex items-center gap-2"><span className="chip">{t('set.version')} {appVersion}</span><span className="text-ocean-ink2">{info.tagline[lang]}</span></div>
    <div>{info.description[lang]}</div>
    <div className="h2 pt-2">{t('set.whatsNew')} · v{appVersion}</div>
    <ul className="space-y-1.5">{info.whatsNew.map((w, i) => <li key={i} className="flex items-start gap-2"><Sparkles size={18} strokeWidth={1.75} className="mt-1 shrink-0 text-ocean-500" /><span>{w[lang]}</span></li>)}</ul>
  </>;
}
