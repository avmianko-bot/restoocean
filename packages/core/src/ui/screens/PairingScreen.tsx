import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import QRCode from 'qrcode';
import { api } from '../../services/supabase/api';
import { configured } from '../../services/supabase/client';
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

/** role='kitchen': doar scanare / cod manual. role='cashier'|'admin': creează restaurant nou SAU intră cu cod. */
export function PairingScreen({ role, onDone }: { role: 'kitchen' | 'cashier' | 'admin'; onDone: () => void }) {
  const { t } = useI18n(); const s = useSettings();
  const [code, setCode] = useState(''); const [name, setName] = useState(''); const [rest, setRest] = useState('');
  const [mode, setMode] = useState<'create' | 'code'>(role === 'kitchen' ? 'code' : 'create');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const platform = Capacitor.getPlatform();

  async function claim(c: string) {
    setBusy(true); setErr(null);
    try { await api.claimPairing(c, name || null, s.lang, platform); onDone(); } catch { setErr(t('pair.bad')); } finally { setBusy(false); }
  }
  async function scan() {
    setErr(null);
    try {
      const perm = await BarcodeScanner.requestPermissions(); if (perm.camera !== 'granted' && perm.camera !== 'limited') throw new Error('camera');
      const { barcodes } = await BarcodeScanner.scan(); const v = barcodes[0]?.rawValue; if (v) { setCode(v); await claim(v); }
    } catch { setErr(t('pair.manual')); }
  }
  async function create() {
    if (!rest.trim()) return; setBusy(true); setErr(null);
    try { await api.createRestaurant(rest.trim(), role === 'admin' ? 'admin' : 'cashier', s.lang); onDone(); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  if (!configured) return <div className="flex h-full items-center justify-center p-6"><Card className="p-6">{t('pair.config')}</Card></div>;
  return <div className="flex h-full items-center justify-center p-4">
    <Card className="w-full max-w-lg space-y-4 p-6">
      <div className="h1">🌊 {t('pair.title')}</div>
      <Field label={t('set.language')}><Segmented<Lang> value={s.lang} options={LANGS} onChange={l => settings.set({ lang: l })} /></Field>
      {role !== 'kitchen' && <Segmented value={mode} options={[{ id: 'create', label: t('pair.createRestaurant') }, { id: 'code', label: t('pair.haveCode') }]} onChange={setMode} />}
      {mode === 'create' && role !== 'kitchen' ? <>
        <Field label={t('pair.restaurantName')}><input className="input" value={rest} onChange={e => setRest(e.target.value)} /></Field>
        <button className="btn-primary w-full" disabled={busy || !rest.trim()} onClick={create}>{t('pair.createRestaurant')}</button>
      </> : <>
        {role === 'kitchen' && <Field label={t('pair.stationName')}><input className="input" value={name} onChange={e => setName(e.target.value)} /></Field>}
        {Capacitor.isNativePlatform() && <button className="btn-primary w-full" disabled={busy} onClick={scan}>📷 {t('pair.scan')}</button>}
        <Field label={t('pair.manual')}><input className="input uppercase tracking-widest" placeholder="OCEAN-XXXX-XXXX" value={code} onChange={e => setCode(e.target.value)} /></Field>
        <button className="btn-soft w-full" disabled={busy || code.length < 6} onClick={() => claim(code)}>{t('pair.connect')}</button>
      </>}
      {busy && <Spinner />}
      {err && <div className="rounded-xl p-3 text-center text-sm font-medium" style={{ background: 'rgba(245,196,81,.28)', color: '#7A5A0B' }}>{err}</div>}
    </Card></div>;
}
