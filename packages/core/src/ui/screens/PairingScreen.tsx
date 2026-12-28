import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { Camera, KeyRound, QrCode as QrIcon, Store, Waves } from 'lucide-react';
import QRCode from 'qrcode';
import { api } from '../../services/supabase/api';
import { configured, ensureSession, signOutAll } from '../../services/supabase/client';
import { settings, useSettings } from '../../services/settings';
import { useI18n } from '../../i18n';
import { Card, Field, Segmented, Spinner } from '../components/ui';
import { LANGS, type Lang } from '../../domain/types';

/** Cod QR (canvas) pentru codul de împerechere. */
export function QrCode({ value, size = 220 }: { value: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) QRCode.toCanvas(ref.current, value, { width: size, margin: 1, color: { dark: '#0C2740', light: '#FFFFFF' } }).catch(() => {}); }, [value, size]);
  return <canvas ref={ref} className="rounded-xl bg-white p-2" />;
}

/** Dispozitivul e conectat cu alt rol decât al aplicației (ex. cod de Casier scanat în Bucătărie): un buton îl scoate din blocaj. */
export function ReconnectBox({ message, onDone }: { message: string; onDone: () => void }) {
  const { t } = useI18n(); const [busy, setBusy] = useState(false);
  return <div className="flex h-full items-center justify-center p-4"><Card className="w-full max-w-md space-y-4 p-6 text-center">
    <div className="h2">{t('pair.wrongTitle')}</div>
    <div className="text-ocean-ink2">{message}</div>
    <button className="btn-primary btn-lg w-full" disabled={busy} onClick={async () => { setBusy(true); try { await signOutAll(); } finally { onDone(); } }}>{t('pair.reconnect')}</button>
  </Card></div>;
}

/**
 * role='kitchen': doar scanarea codului QR de la Casier (scrierea codului e o plasă de siguranță, ascunsă sub un link mic).
 * role='cashier': „Restaurant nou” sau „Am deja restaurant” (cod de la alt Casier). Fără nume de utilizator și parole.
 * `note`: de ce a ajuns dispozitivul din nou aici (ex. bucătarul lui a fost șters).
 */
export function PairingScreen({ role, note, onDone }: { role: 'kitchen' | 'cashier'; note?: string; onDone: () => void }) {
  const { t } = useI18n(); const s = useSettings();
  const native = Capacitor.isNativePlatform(); const platform = Capacitor.getPlatform();
  const [code, setCode] = useState(''); const [rest, setRest] = useState('');
  const [mode, setMode] = useState<'create' | 'join'>('create'); const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);

  /** Leagă dispozitivul cu codul; dacă rolul primit nu e cel al aplicației, îl scoate din nou (cod de altă aplicație). */
  async function claim(c: string) {
    if (busy) return;
    setBusy(true); setErr(null);
    try {
      await api.claimPairing(c.trim(), null, s.lang, platform);
      const d = await api.myDevice();
      const fits = role === 'kitchen' ? d?.role === 'kitchen' && !!d.station_id : d?.role === 'cashier' || d?.role === 'admin';
      if (!fits) { await signOutAll(); await ensureSession().catch(() => {}); setErr(t(role === 'kitchen' ? 'pair.notKitchen' : 'pair.notCashier')); return; }
      onDone();
    } catch { setErr(t('pair.bad')); } finally { setBusy(false); }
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
      await api.createRestaurant(rest.trim(), 'cashier', s.lang);
      await api.updateRestaurant({ order_number_max: 19 }).catch(() => {}); // numere de comandă 1–19 implicit; se schimbă din Bucătari
      onDone();
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  if (!configured) return <div className="flex h-full items-center justify-center p-6"><Card className="p-6">{t('pair.config')}</Card></div>;

  const codeField = <>
    <Field label={t('pair.code')}><input className="input text-center uppercase tracking-widest" placeholder="OCEAN-XXXX-XXXX" autoCapitalize="characters" autoComplete="off" value={code} onChange={e => setCode(e.target.value)} onKeyDown={e => e.key === 'Enter' && code.length >= 6 && claim(code)} /></Field>
    <button className="btn-primary btn-lg w-full" disabled={busy || code.length < 6} onClick={() => claim(code)}>{t('pair.connect')}</button>
  </>;
  const choice = (id: 'create' | 'join', icon: JSX.Element, title: string, hint: string) =>
    <button key={id} className={`tile ${mode === id ? 'tile-on' : ''}`} onClick={() => { setMode(id); setErr(null); }}>{icon}<span className="block"><span className="block text-lg font-bold leading-tight">{title}</span><span className="mt-0.5 block text-sm font-medium opacity-75">{hint}</span></span></button>;

  return <div className="flex h-full items-center justify-center overflow-auto p-4">
    <Card className="w-full max-w-md space-y-5 p-6">
      <div className="h1"><span className="inline-flex items-center gap-2"><Waves size={26} strokeWidth={1.75} /> {t('pair.title')}</span></div>
      {note && <div className="rounded-2xl p-3 text-center font-medium banner-warn" role="status">{note}</div>}
      <Field label={t('set.language')}><Segmented<Lang> compact value={s.lang} options={LANGS} onChange={l => settings.set({ lang: l })} /></Field>
      {role === 'kitchen' ? <>
        <div className="space-y-3 text-center">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl surface"><QrIcon size={54} strokeWidth={1.4} className="text-ocean-500" /></div>
          <div className="text-ocean-ink2">{t('pair.scanHint')}</div></div>
        {native && <button className="btn-primary btn-lg w-full" disabled={busy} onClick={scan}><Camera size={22} strokeWidth={1.75} /> {t('pair.scan')}</button>}
        {native && !manual && <button className="btn-ghost w-full" onClick={() => setManual(true)}><KeyRound size={18} strokeWidth={1.75} /> {t('pair.noCamera')}</button>}
        {(!native || manual) && codeField}
      </> : <>
        <div className="grid gap-3 sm:grid-cols-2">
          {choice('create', <Store size={26} strokeWidth={1.6} />, t('pair.optNew'), t('pair.optNewHint'))}
          {choice('join', <KeyRound size={26} strokeWidth={1.6} />, t('pair.optJoin'), t('pair.optJoinHint'))}
        </div>
        {mode === 'create' ? <>
          <Field label={t('pair.restaurantName')}><input className="input" autoFocus value={rest} onChange={e => setRest(e.target.value)} onKeyDown={e => e.key === 'Enter' && create()} /></Field>
          <button className="btn-primary btn-lg w-full" disabled={busy || !rest.trim()} onClick={create}>{t('pair.createRestaurant')}</button>
        </> : codeField}
      </>}
      {busy && <Spinner />}
      {err && <div className="banner-warn rounded-xl p-3 text-center text-sm font-medium">{err}</div>}
    </Card></div>;
}
