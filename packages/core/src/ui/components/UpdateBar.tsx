import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ArrowUpCircle, Sparkles, X } from 'lucide-react';
import { updater, useUpdates } from '../../services/updater';
import { APP_INFO, type AppKind } from '../../changelog';
import { useI18n } from '../../i18n';
import { Modal, Progress, useToast } from './ui';

/** Butonul de actualizare și ce se întâmplă după el; același sus pe ecran și în Setări › Versiune. */
export function UpdateStatus() {
  const { t } = useI18n(); const u = useUpdates(); if (!u.file) return null; const native = Capacitor.isNativePlatform();
  if (u.step === 'loading') return <div className="w-52 max-w-full"><div className="pb-1 text-sm font-semibold">{t('upd.loading', { n: u.pct })}</div><Progress value={u.pct} max={100} /></div>;
  if (u.step === 'opened' && !native) return <span className="font-semibold">{t('upd.restart')}</span>;
  return <button className="btn-primary" onClick={updater.install}><ArrowUpCircle size={20} strokeWidth={2.1} /> {t('upd.go')}</button>;
}
/** Sus pe ecran, când există o versiune nouă. „×” o amână până mâine. */
export function UpdateBar() {
  const { t } = useI18n(); const u = useUpdates(); if (!u.file || u.later) return null;
  return <div className="toast toast-in mx-3 mt-3 shrink-0 flex-wrap !gap-x-4 !py-2" role="status">
    <Sparkles size={22} strokeWidth={2} className="shrink-0 text-ocean-700" />
    <span className="min-w-[12rem] flex-1 leading-tight"><b className="block text-lg">{t('upd.ready', { v: u.file.version })}</b><span className={`block text-sm ${u.failed === 'load' ? 'font-semibold text-bad' : 'text-ocean-ink2'}`}><UpdateHint /></span></span>
    <UpdateStatus />
    {u.step !== 'loading' && !(u.step === 'opened' && !Capacitor.isNativePlatform()) && <button className="ico-btn hover:!bg-panel" aria-label={t('upd.later')} title={t('upd.later')} onClick={updater.later}><X size={19} strokeWidth={2.2} /></button>}
  </div>;
}
/** Ce urmează după apăsare: pe Windows se face totul singur, pe tabletă Android mai întreabă o dată. */
export function UpdateHint() {
  const { t } = useI18n(); const u = useUpdates();
  return <>{t(u.failed === 'load' ? 'upd.failed' : !Capacitor.isNativePlatform() ? 'upd.hintPc' : u.step === 'opened' ? 'upd.allow' : 'upd.hintTablet')}</>;
}

const SEEN = 'ro-seen';
/** Versiunea cu care a pornit ultima dată. La prima instalare nu e nimic „nou” de arătat. */
const before = (() => { try { return localStorage.getItem(SEEN) ?? (localStorage.length ? '' : null); } catch { return null; } })();
/** O singură dată după o actualizare: ce s-a schimbat, ca să se vadă că programul e altul. Pe tabletă (`quiet`) doar o notificare, ca să nu acopere comenzile. */
export function WhatsNew({ kind, version, quiet }: { kind: AppKind; version: string; quiet?: boolean }) {
  const { t, lang } = useI18n(); const toast = useToast(); const [open, setOpen] = useState(before !== null && before !== version);
  useEffect(() => { try { localStorage.setItem(SEEN, version); } catch { /* stocare plină */ } if (open && quiet) toast(t('upd.done', { v: version }), 'ok'); }, []); // eslint-disable-line
  if (!open || quiet) return null; const close = () => setOpen(false);
  return <Modal title={t('upd.news', { v: version })} onClose={close} wide footer={<button className="btn-primary btn-lg w-full" autoFocus onClick={close}>{t('common.ok')}</button>}>
    <NewsList kind={kind} lang={lang} /></Modal>;
}
export function NewsList({ kind, lang }: { kind: AppKind; lang: 'ro' | 'sk' | 'zh-CN' }) {
  return <ul className="m-0 list-none p-0">{APP_INFO[kind].whatsNew.map((w, i) => <li key={i} className="flex items-baseline gap-3 border-t border-line py-2.5 leading-snug first:border-t-0"><b className="w-6 shrink-0 text-right font-extrabold text-ocean-700">{i + 1}</b><span>{w[lang]}</span></li>)}</ul>;
}
