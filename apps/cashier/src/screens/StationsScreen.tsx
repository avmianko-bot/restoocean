import { useState } from 'react';
import { Icon, api, LoginsManager, Card, Field, Modal, QrCode, Toggle, useI18n, useToast, type Station, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Control tablete: cod QR de împerechere, redenumire stații, ce preparate merg pe fiecare stație, comenzi vizibile. */
export function StationsScreen({ c }: { c: Cat }) {
  const { t } = useI18n(); const toast = useToast(); const [code, setCode] = useState<string | null>(null); const [edit, setEdit] = useState<Station | null>(null); const [add, setAdd] = useState(false);
  async function newCode(station: string | null, role: 'kitchen' | 'admin' = 'kitchen') { try { setCode(await api.createPairing(role, station)); } catch (e: any) { toast(e.message, 'warn'); } }
  async function assign(sid: string, itemId: string, on: boolean) { await api.upsert('ro_menu_items', { id: itemId, restaurant_id: c.cat.restaurant!.id, names: c.menuById.get(itemId)!.names, station_id: on ? sid : null }); }
  return <div className="space-y-3">
    <div className="flex items-center justify-between"><div className="h1">{t('nav.stations')}</div><button className="btn-primary" onClick={() => setAdd(true)}><Icon n="phone" /> {t('stn.addTablet')}</button></div>
    <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>{c.cat.stations.map(s => { const devs = c.cat.devices.filter(d => d.station_id === s.id && d.role === 'kitchen');
      return <Card key={s.id} className="space-y-2 p-4"><div className="flex items-center justify-between"><div className="h2">{s.name}</div><button className="btn-soft" onClick={() => setEdit(s)}><Icon n="edit" /></button></div>
        <div className="text-sm text-ocean-ink2">{c.cat.menu.filter(m => m.station_id === s.id).length} {t('stn.dishes')} · {t('con.maxVisible')}: {s.max_visible_orders}</div>
        {devs.map(d => { const on = Date.now() - +new Date(d.last_seen) < 120000; return <div key={d.id} className="flex items-center justify-between rounded-xl p-2" style={{ background: 'rgba(255,255,255,.55)' }}><span>{d.name ?? d.id.slice(0, 6)} · {d.lang} · v{d.app_version ?? '?'}</span><span className={`chip ${on ? 'chip-ok' : 'chip-warn'}`}>{on ? t('dev.online') : t('dev.offline')}</span></div>; })}</Card>; })}</div>
    <LoginsManager stations={c.cat.stations} />
    {add && <Modal title={t('stn.addTablet')} onClose={() => setAdd(false)}><div className="space-y-2"><div className="text-sm text-ocean-ink2">{t('stn.pickFor')}</div>
      {c.cat.stations.map(x => <button key={x.id} className="btn-ghost w-full !justify-start" onClick={() => { setAdd(false); newCode(x.id); }}><Icon n="phone" /> {t('app.kitchen')} · {x.name}</button>)}
      <button className="btn-ghost w-full !justify-start" onClick={() => { setAdd(false); newCode(null, 'admin'); }}><Icon n="monitor" /> {t('app.console')}</button></div></Modal>}
    {code && <Modal title={t('pair.newCode')} onClose={() => setCode(null)}><div className="flex flex-col items-center gap-3"><QrCode value={code} size={260} /><div className="font-mono text-2xl font-bold tracking-widest">{code}</div><div className="text-sm text-ocean-ink2">{t('pair.expires')}</div></div></Modal>}
    {edit && <StationEditor c={c} s={edit} onClose={() => setEdit(null)} assign={assign} />}
  </div>;
}
function StationEditor({ c, s, onClose, assign }: { c: Cat; s: Station; onClose: () => void; assign: (sid: string, item: string, on: boolean) => Promise<void> }) {
  const { t, lang } = useI18n(); const toast = useToast(); const [name, setName] = useState(s.name); const [max, setMax] = useState(s.max_visible_orders);
  return <Modal title={s.name} onClose={onClose} wide><div className="space-y-4">
    <Field label={t('common.name')}><input className="input" value={name} onChange={e => setName(e.target.value)} /></Field>
    <Field label={`${t('con.maxVisible')}: ${max}`}><input type="range" min={3} max={9} value={max} onChange={e => setMax(+e.target.value)} className="w-full" /></Field>
    <div className="label">{t('nav.menu')}</div>
    <div className="max-h-64 overflow-auto">{c.cat.menu.map(m => <Toggle key={m.id} checked={m.station_id === s.id} label={m.names[lang] || m.names.ro} onChange={v => assign(s.id, m.id, v).catch(e => toast(e.message, 'warn'))} />)}</div>
    <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={async () => { try { await api.patchStation(s.id, { name, max_visible_orders: max }); onClose(); } catch (e: any) { toast(e.message, 'warn'); } }}>{t('common.save')}</button></div></div></Modal>;
}
