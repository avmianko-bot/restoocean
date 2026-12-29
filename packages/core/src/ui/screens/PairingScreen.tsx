import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { Camera, ChefHat, KeyRound, LogIn, QrCode as QrIcon, Store, Utensils, X } from 'lucide-react';
import QRCode from 'qrcode';
import { api } from '../../services/supabase/api';
import { configured, ensureSession, signOutAll } from '../../services/supabase/client';
import { settings, useSettings } from '../../services/settings';
import { accounts, type Account } from '../../services/accounts';
import { cache } from '../../services/cache';
import { flushMarks } from '../../services/marks';
import { numberCooks } from '../../domain/rules';
import { useI18n } from '../../i18n';
import { Card, Confirm, Field, Segmented, Spinner, isOffline } from '../components/ui';
import { LANGS, type Device, type Lang, type Station } from '../../domain/types';

/** Cod QR (canvas) pentru codul de împerechere. */
export function QrCode({ value, size = 220 }: { value: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) QRCode.toCanvas(ref.current, value, { width: size, margin: 1, color: { dark: '#0C0E11', light: '#FFFFFF' } }).catch(() => {}); }, [value, size]);
  return <canvas ref={ref} className="rounded-lg bg-white p-2" />;
}

/** Dispozitivul e conectat cu alt rol decât al aplicației (ex. cod de Casier scanat în Bucătărie): un buton îl scoate din blocaj. */
export function ReconnectBox({ message, onDone }: { message: string; onDone: () => void }) {
  const { t } = useI18n(); const [busy, setBusy] = useState(false);
  return <div className="flex h-full items-center justify-center p-4"><Card className="w-full max-w-md space-y-4 p-5 text-center">
    <div className="h2 !text-2xl">{t('pair.wrongTitle')}</div>
    <div className="leading-snug text-ocean-ink2">{message}</div>
    <button className="btn-primary btn-lg w-full" disabled={busy} onClick={async () => { setBusy(true); try { await signOutAll(); } finally { onDone(); } }}>{t('pair.reconnect')}</button>
  </Card></div>;
}

/** Tableta delogată: bucătarii restaurantului, ca să alegi cine gătește pe ea. Un bucătar adăugat acum la Casier apare singur în listă. */
function Cooks({ device, onCook, busy, run }: { device: Device; onCook: (id: string) => void; busy: boolean; run: (work: () => Promise<unknown>, offline: string) => void }) {
  const { t } = useI18n(); const [list, setList] = useState(() => cache.get<{ stations: Station[] }>('catalog')?.stations ?? []);
  useEffect(() => { const load = () => { api.stations().then(setList).catch(() => {}); }; load(); const i = setInterval(load, 5000); return () => clearInterval(i); }, []);
  /** Ce s-a bifat „Gata” și încă nu a ajuns la Casier pleacă întâi: după mutare tableta nu mai are voie la comenzile bucătarului de dinainte. */
  const pick = (id: string) => run(async () => { if (id !== device.station_id) { await flushMarks(); await api.setDeviceStation(device.id, id); } onCook(id); }, 'out.noNet');
  return <div className="space-y-2">
    {numberCooks(list).map(k => { const last = k.id === device.station_id; return <button key={k.id} className={`${last ? 'btn-primary' : 'btn-soft'} btn-lg w-full !justify-start !pl-2.5`} disabled={busy} onClick={() => pick(k.id)}>
      <span className="cook-no !h-10 !min-w-[2.5rem] text-xl" style={last ? { background: 'rgba(0,0,0,.2)', color: '#fff' } : undefined}>{k.n}</span><span className="min-w-0 flex-1 truncate text-left">{k.name}</span>{last && <span className="text-sm font-semibold opacity-85">{t('out.lastCook')}</span>}</button>; })}
    <div className="pt-0.5 text-sm leading-snug text-ocean-ink2">{t('out.notListed')}</div></div>;
}
/** Restaurantele folosite pe calculatorul acesta: o apăsare și intri, fără cod. „×” îl scoate de aici; cu codul PIN pornit nu apare, ca să nu-l poată scoate oricine. */
function Places({ list, busy, run, onList }: { list: Account[]; busy: boolean; run: (work: () => Promise<unknown>) => void; onList: (l: Account[]) => void }) {
  const { t } = useI18n(); const s = useSettings(); const [drop, setDrop] = useState<Account | null>(null); const nameOf = (a: Account) => a.name || t('acct.unnamed');
  const when = (at: number) => new Date(at).toLocaleString('ro-RO', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  return <div className="space-y-2">
    {list.map((a, i) => <div key={a.id} className="flex items-stretch gap-2">
      <button className={`${i ? 'btn-soft' : 'btn-primary'} btn-lg min-w-0 flex-1 !justify-start`} autoFocus={!i} disabled={busy} onClick={() => run(() => accounts.enter(a))}><Store size={24} strokeWidth={2} />
        <span className="min-w-0 flex-1 text-left"><span className="block truncate leading-tight">{nameOf(a)}</span><span className="block text-sm font-medium opacity-85">{t('acct.at', { at: when(a.at) })}</span></span><LogIn size={21} strokeWidth={2.1} /></button>
      {!s.pinEnabled && <button className="btn-ghost shrink-0 !px-3.5" aria-label={t('acct.forget')} title={t('acct.forget')} onClick={() => setDrop(a)}><X size={19} strokeWidth={2.2} /></button>}</div>)}
    {drop && <Confirm danger title={t('acct.forgetAsk', { name: nameOf(drop) })} text={t('acct.forgetText')} yes={t('acct.forget')} onClose={() => setDrop(null)} onYes={() => accounts.forget(drop.id).then(l => { onList(l); setDrop(null); })} />}
  </div>;
}

/**
 * role='kitchen': scanarea codului QR de la Casier (scrierea codului e o plasă de siguranță, ascunsă sub un link mic); cu `cook`, adică după „Delogare”, întâi lista bucătarilor.
 * role='cashier': restaurantele de pe calculatorul acesta, apoi „Restaurant nou” sau „Am deja restaurant” (cod de la alt Casier). Fără nume de utilizator și parole.
 * `note`: de ce a ajuns dispozitivul din nou aici (ex. bucătarul lui a fost șters).
 */
export function PairingScreen({ role, note, cook, onDone }: { role: 'kitchen' | 'cashier'; note?: string; cook?: { device: Device; onCook: (id: string) => void }; onDone: () => void | Promise<void> }) {
  const { t } = useI18n(); const s = useSettings(); const [places, setPlaces] = useState<Account[] | null>(role === 'cashier' ? null : []);
  useEffect(() => { if (!places) accounts.list().then(setPlaces); }, []); // eslint-disable-line
  const native = Capacitor.isNativePlatform(); const platform = Capacitor.getPlatform();
  const [code, setCode] = useState(''); const [rest, setRest] = useState('');
  const [mode, setMode] = useState<'create' | 'join' | null>(null); const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null); const shown = mode ?? (places?.length ? null : 'create');
  const run = async (work: () => Promise<unknown>, offline = 'common.noNet') => { setBusy(true); setErr(null); try { await work(); } catch (e: any) { setErr(isOffline(e) ? t(offline) : e.message); } finally { setBusy(false); } };

  /** Leagă dispozitivul cu codul; dacă rolul primit nu e cel al aplicației, îl scoate din nou (cod de altă aplicație). */
  async function claim(c: string) {
    if (busy) return;
    setBusy(true); setErr(null);
    try {
      await ensureSession(); await api.claimPairing(c.trim(), null, s.lang, platform);
      const d = await api.myDevice();
      const fits = role === 'kitchen' ? d?.role === 'kitchen' && !!d.station_id : d?.role === 'cashier' || d?.role === 'admin';
      if (!fits) { await signOutAll(); setErr(t(role === 'kitchen' ? 'pair.notKitchen' : 'pair.notCashier')); return; }
      await onDone();
    } catch (e: any) { setErr(t(isOffline(e) ? 'common.noNet' : 'pair.bad')); } finally { setBusy(false); }
  }
  async function scan() {
    setErr(null);
    try {
      const perm = await BarcodeScanner.requestPermissions(); if (perm.camera !== 'granted' && perm.camera !== 'limited') throw new Error('camera');
      const { barcodes } = await BarcodeScanner.scan(); const v = barcodes[0]?.rawValue; if (v) { setCode(v); await claim(v); }
    } catch { setManual(true); setErr(t('pair.scanFail')); }
  }
  async function create() {
    if (!rest.trim()) return; setBusy(true); setErr(null);
    try {
      await ensureSession(); await api.createRestaurant(rest.trim(), 'cashier', s.lang);
      await api.updateRestaurant({ order_number_max: 19 }).catch(() => {}); // numere de comandă 1–19 implicit; se schimbă din Bucătari
      await onDone();
    } catch (e: any) { setErr(isOffline(e) ? t('common.noNet') : e.message); } finally { setBusy(false); }
  }
  if (!places) return null;
  if (!configured) return <div className="flex h-full items-center justify-center p-6"><Card className="p-6">{t('pair.config')}</Card></div>;

  const codeField = <>
    <Field label={t('pair.code')}><input className="input !min-h-[56px] text-center !text-xl !font-extrabold uppercase tracking-widest" placeholder="OCEAN-XXXX-XXXX" autoFocus={role === 'cashier'} autoCapitalize="characters" autoComplete="off" value={code} onChange={e => setCode(e.target.value)} onKeyDown={e => e.key === 'Enter' && code.length >= 6 && claim(code)} /></Field>
    <button className="btn-primary btn-lg w-full" disabled={busy || code.length < 6} onClick={() => claim(code)}>{t('pair.connect')}</button>
  </>;
  const choice = (id: 'create' | 'join', icon: JSX.Element, title: string, hint: string) =>
    <button key={id} className={`choice ${shown === id ? 'choice-on' : ''}`} aria-pressed={shown === id} onClick={() => { setMode(id); setErr(null); }}><span className={shown === id ? 'text-ocean-700' : 'text-ocean-ink2'}>{icon}</span><span className="block"><span className="block text-lg font-extrabold leading-tight">{title}</span><span className="mt-0.5 block text-sm leading-snug text-ocean-ink2">{hint}</span></span></button>;

  return <div className="flex h-full overflow-auto p-4">
    <Card className="m-auto w-full max-w-lg">
      <div className="flex items-center gap-3.5 border-b border-line px-5 py-4"><span className="mark !h-11 !w-11 !rounded-[.6875rem]">{role === 'kitchen' ? <ChefHat size={25} strokeWidth={2} /> : <Utensils size={24} strokeWidth={2.1} />}</span>
        <h1 className="h1 min-w-0 !text-2xl">{t(cook ? 'out.who' : places.length ? 'acct.pick' : 'pair.title')}</h1></div>
      <div className="space-y-5 p-5">
      {note && <div className="banner-warn rounded-lg p-3 text-center font-semibold" role="status">{note}</div>}
      <div><span className="label">{t('set.language')}</span><Segmented<Lang> value={s.lang} options={LANGS} onChange={l => settings.set({ lang: l })} /></div>
      {cook && <Cooks {...cook} busy={busy} run={run} />}
      {role === 'kitchen' ? <>
        {cook ? <div className="border-t border-line pt-4 font-semibold">{t('out.otherQr')}</div> : <div className="flex items-center gap-4 rounded-lg p-4 surface">
          <QrIcon size={64} strokeWidth={1.6} className="shrink-0 text-ocean-700" /><div className="text-lg leading-snug">{t('pair.scanHint')}</div></div>}
        {native && <button className={`${cook ? 'btn-soft' : 'btn-primary btn-lg'} w-full`} disabled={busy} onClick={scan}><Camera size={23} strokeWidth={2.1} /> {t('pair.scan')}</button>}
        {native && !manual && <button className="btn-ghost w-full" onClick={() => setManual(true)}><KeyRound size={19} strokeWidth={2} /> {t('pair.noCamera')}</button>}
        {(!native || manual) && codeField}
      </> : <>
        {places.length > 0 && <><Places list={places} busy={busy} run={run} onList={setPlaces} /><div className="label !mb-0">{t('acct.other')}</div></>}
        <div className="grid gap-2 sm:grid-cols-2">
          {choice('create', <Store size={26} strokeWidth={1.9} />, t('pair.optNew'), t('pair.optNewHint'))}
          {choice('join', <KeyRound size={26} strokeWidth={1.9} />, t('pair.optJoin'), t('pair.optJoinHint'))}
        </div>
        {!shown ? null : shown === 'create' ? <>
          <Field label={t('pair.restaurantName')}><input className="input !min-h-[56px] !text-xl !font-bold" autoFocus value={rest} onChange={e => setRest(e.target.value)} onKeyDown={e => e.key === 'Enter' && create()} /></Field>
          <button className="btn-primary btn-lg w-full" disabled={busy || !rest.trim()} onClick={create}>{t('pair.createRestaurant')}</button>
        </> : codeField}
      </>}
      {busy && <Spinner />}
      {err && <div className="banner-warn rounded-lg p-3 text-center font-semibold">{err}</div>}
      </div></Card></div>;
}
