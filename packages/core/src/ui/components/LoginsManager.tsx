import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Plus, Trash2 } from 'lucide-react';
import { api } from '../../services/supabase/api';
import { useI18n } from '../../i18n';
import type { Station } from '../../domain/types';
import { Card, Field, Segmented, useToast } from './ui';

type Role = 'kitchen' | 'cashier' | 'admin';
type Row = { id: string; username: string; role: string; station_id: string | null; created_at: string };

/** Conturi (nume + parolă) pentru conectarea altor tablete/aplicații, alternativă la codul QR. */
export function LoginsManager({ stations }: { stations: Station[] }) {
  const { t } = useI18n(); const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]); const [user, setUser] = useState(''); const [pass, setPass] = useState('');
  const [role, setRole] = useState<Role>('kitchen'); const [station, setStation] = useState(''); const [busy, setBusy] = useState(false);
  const load = useCallback(() => { api.listLogins().then(setRows).catch(() => {}); }, []);
  useEffect(load, [load]);
  const roleLabel = (r: string) => t(`login.${r}`);
  async function add() {
    setBusy(true);
    try { await api.createLogin(user, pass, role, role === 'kitchen' && station ? station : null); setUser(''); setPass(''); toast(t('common.ok'), 'ok'); load(); }
    catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); }
  }
  return <Card className="space-y-3 p-4">
    <div className="h2 flex items-center gap-2"><KeyRound size={20} strokeWidth={1.75} />{t('login.title')}</div>
    <div className="text-sm text-ocean-ink2">{t('login.hint')}</div>
    <div className="flex flex-wrap items-end gap-3">
      <Field label={t('pair.username')}><input className="input !w-44" autoCapitalize="none" value={user} onChange={e => setUser(e.target.value)} /></Field>
      <Field label={t('pair.password')}><input className="input !w-44" type="text" value={pass} onChange={e => setPass(e.target.value)} /></Field>
      <Field label={t('login.role')}><Segmented<Role> value={role} options={[{ id: 'kitchen', label: t('login.kitchen') }, { id: 'cashier', label: t('login.cashier') }, { id: 'admin', label: t('login.admin') }]} onChange={setRole} /></Field>
      {role === 'kitchen' && <Field label={t('login.station')}><select className="input !w-48" value={station} onChange={e => setStation(e.target.value)}><option value="">{t('login.newStation')}</option>{stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}
      <button className="btn-primary" disabled={busy || user.trim().length < 3 || pass.length < 6} onClick={add}><Plus size={18} strokeWidth={1.75} />{t('login.add')}</button>
    </div>
    {rows.length === 0 ? <div className="text-sm text-ocean-ink2">{t('login.none')}</div> : <div className="space-y-1">{rows.map(r => <div key={r.id} className="flex items-center justify-between rounded-xl p-2" style={{ background: 'rgba(255,255,255,.55)' }}>
      <span><b>{r.username}</b> · {roleLabel(r.role)}{r.station_id ? ` · ${stations.find(s => s.id === r.station_id)?.name ?? ''}` : ''}</span>
      <button className="btn-ghost !min-h-[36px] !px-2.5" aria-label="delete" onClick={() => { if (confirm(`${r.username}?`)) api.deleteLogin(r.id).then(load).catch((e: any) => toast(e.message, 'warn')); }}><Trash2 size={18} strokeWidth={1.75} /></button></div>)}</div>}
  </Card>;
}
