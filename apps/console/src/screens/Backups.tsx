import { useState } from 'react';
import { Icon, api, Card, EmptyState, Modal, restoreSettingsFrom, useI18n, useLive, useToast, type Backup, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
export function Backups({ c }: { c: Cat }) {
  const { t } = useI18n(); const toast = useToast(); const [view, setView] = useState<Backup | null>(null);
  const b = useLive(['ro_backups'], () => api.backups());
  return <div className="space-y-3"><div className="h1">{t('bk.title')}</div>
    {b.data && !b.data.length && <EmptyState icon={<Icon n="archive" size={38} />} title={t('set.backupNone')} />}
    {[...(b.data ?? [])].reverse().map(x => <Card key={x.id} className="flex items-center justify-between p-3"><div><b>{x.device_name ?? x.device_id.slice(0, 6)}</b> · {c.cat.stations.find(s => s.id === x.station_id)?.name ?? '—'}<div className="text-sm text-ocean-ink2">{new Date(x.created_at).toLocaleString()}</div></div>
      <div className="flex items-center gap-2"><span className={`chip ${x.status === 'restored' ? 'chip-ok' : ''}`}>{x.status === 'restored' ? t('bk.restored') : t('bk.received')}</span><button className="btn-soft" onClick={() => setView(x)}><Icon n="eye" /> {t('bk.view')}</button></div></Card>)}
    {view && <Modal title={view.device_name ?? 'Backup'} onClose={() => setView(null)} wide><pre className="max-h-96 overflow-auto rounded-xl bg-white/70 p-3 text-xs">{JSON.stringify(view.payload, null, 2)}</pre>
      <div className="mt-3 flex justify-end gap-2"><button className="btn-ghost" onClick={() => api.setBackupStatus(view.id, 'archived').then(() => setView(null)).catch(e => toast(e.message, 'warn'))}><Icon n="archive" /></button>
        <button className="btn-primary" onClick={() => { restoreSettingsFrom(view.payload); api.setBackupStatus(view.id, 'restored').then(() => { toast(t('bk.restored'), 'ok'); setView(null); }).catch(e => toast(e.message, 'warn')); }}><Icon n="undo" /> {t('set.backupRestore')}</button></div></Modal>}</div>;
}
