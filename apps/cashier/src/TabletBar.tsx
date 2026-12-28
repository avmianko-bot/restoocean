import { useState } from 'react';
import { TabletSmartphone, X } from 'lucide-react';
import { isNewer, Modal, QrCode, TABLET_FILE, useI18n, useUpdates, type Device, type useCatalog } from '@ro/core';
import { version as APP_VERSION } from '../package.json';

const LATER = 'ro-tablet-later', DAY = 864e5;
/** De la versiunea asta tableta are și ea butonul „Actualizează”. */
const HAS_BUTTON = '2.0.0';

/** Casierul spune când o tabletă a rămas pe o versiune veche și arată cum se actualizează. „×” amână anunțul până mâine. Apare abia după ce Casierul e la zi. */
export function TabletBar({ c }: { c: ReturnType<typeof useCatalog> }) {
  const { t } = useI18n(); const u = useUpdates(); const [show, setShow] = useState<Device | null>(null);
  const [later, setLater] = useState(() => localStorage.getItem(LATER) ?? '');
  const newest = u.latest && isNewer(u.latest, APP_VERSION) ? u.latest : APP_VERSION;
  const old = u.file ? undefined : c.cat.devices.find(d => d.role === 'kitchen' && d.station_id && d.app_version && isNewer(newest, d.app_version) && Date.now() - +new Date(d.last_seen) < 7 * DAY);
  const key = old && `${old.id}|${newest}`; const [was, at] = later.split('@'); const hidden = was === key && Date.now() - +at < DAY;
  const name = (d: Device) => c.cat.stations.find(s => s.id === d.station_id)?.name ?? d.name ?? '';
  return <>
    {old && !hidden && <div className="toast-in banner-warn mx-3 mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-3.5 py-2" role="status"><TabletSmartphone size={22} strokeWidth={1.75} className="shrink-0" />
      <span className="min-w-[12rem] flex-1"><b className="block">{t('tab.old', { name: name(old), v: old.app_version! })}</b><span className="block text-sm">{t('tab.oldHint', { v: newest })}</span></span>
      <button className="btn-soft !min-h-[44px]" onClick={() => setShow(old)}>{t('tab.how')}</button>
      <button className="btn-ghost !min-h-[40px] shrink-0 !px-2.5" aria-label={t('upd.later')} title={t('upd.later')} onClick={() => { const v = `${key}@${Date.now()}`; localStorage.setItem(LATER, v); setLater(v); }}><X size={18} strokeWidth={2} /></button></div>}
    {show && <HowTo name={name(show)} button={!isNewer(HAS_BUTTON, show.app_version!)} onClose={() => setShow(null)} />}
  </>;
}

/** Pașii pentru tabletă. Codul QR duce la aplicația din ultima versiune publicată și e bun și pentru tabletele fără butonul „Actualizează”. */
export function HowTo({ name, button, onClose }: { name: string; button: boolean; onClose: () => void }) {
  const { t } = useI18n();
  return <Modal title={t('tab.title', { name })} onClose={onClose}><div className="space-y-4">
    {button && <><div className="text-lg font-semibold">{t('tab.press')}</div><div className="text-ocean-ink2">{t('tab.or')}</div></>}
    <div className="flex flex-wrap items-center gap-5"><QrCode value={TABLET_FILE} size={210} />
      <ol className="min-w-[14rem] flex-1 space-y-3">{['tab.s1', 'tab.s2', 'tab.s3'].map((k, i) => <li key={k} className="flex items-start gap-3"><span className="cook-no shrink-0">{i + 1}</span><span className="font-medium">{t(k)}</span></li>)}</ol></div>
    <div className="text-sm text-ocean-ink2">{t('tab.type')} <b className="block break-all text-ocean-ink">{TABLET_FILE.replace(/^https:\/\/|\/download\/.*$/g, '')}</b></div>
    <div className="text-sm text-ocean-ink2">{t('tab.keep')}</div></div></Modal>;
}
