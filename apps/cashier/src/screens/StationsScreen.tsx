import { useEffect, useState } from 'react';
import { Check, Plus, Smartphone } from 'lucide-react';
import { Icon, api, Card, EmptyState, Field, Modal, QrCode, Segmented, Toggle, pick, useI18n, useToast, type Station, type useCatalog } from '@ro/core';
import { Backups } from './Backups';
type Cat = ReturnType<typeof useCatalog>;

/** Tablete de bucătărie: un singur buton „Adaugă tabletă”, cod QR imediat, stație nouă cu preparatele ei dintr-o mișcare. */
export function StationsScreen({ c }: { c: Cat }) {
  const { t } = useI18n(); const toast = useToast();
  const [view, setView] = useState<'tablets' | 'backups'>('tablets');
  const [edit, setEdit] = useState<Station | null>(null); const [add, setAdd] = useState<{ station?: Station } | null>(null);
  const [max, setMax] = useState(c.cat.restaurant?.order_number_max ?? 19);
  useEffect(() => { if (c.cat.restaurant) setMax(c.cat.restaurant.order_number_max); }, [c.cat.restaurant?.order_number_max]); // eslint-disable-line
  async function assign(sid: string, itemId: string, on: boolean) { await api.upsert('ro_menu_items', { id: itemId, restaurant_id: c.cat.restaurant!.id, names: c.menuById.get(itemId)!.names, station_id: on ? sid : null }); }
  const kitchenDevs = (sid: string) => c.cat.devices.filter(d => d.station_id === sid && d.role === 'kitchen');
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="h1">{t('nav.stations')}</div>
      <Segmented value={view} onChange={setView} options={[{ id: 'tablets', label: t('stn.tabTablets') }, { id: 'backups', label: t('stn.tabBackups') }]} /></div>
    {view === 'backups' ? <Backups c={c} /> : <>
      {c.cat.stations.length === 0
        ? <Card className="p-6"><EmptyState icon={<Smartphone size={38} strokeWidth={1.5} />} title={t('stn.noStations')} hint={t('stn.noStationsHint')}><button className="btn-primary btn-lg mt-3" onClick={() => setAdd({})}><Plus size={20} strokeWidth={1.9} /> {t('stn.addKitchen')}</button></EmptyState></Card>
        : <><button className="btn-primary btn-lg w-full sm:w-auto" onClick={() => setAdd({})}><Plus size={20} strokeWidth={1.9} /> {t('stn.addKitchen')}</button>
          <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>{c.cat.stations.map(s => { const devs = kitchenDevs(s.id);
            return <Card key={s.id} className="space-y-2 p-4"><div className="flex items-center justify-between gap-2"><div className="h2 min-w-0 truncate">{s.name}</div><button className="btn-soft" aria-label={t('common.edit')} onClick={() => setEdit(s)}><Icon n="edit" /></button></div>
              <div className="text-sm text-ocean-ink2">{c.cat.menu.filter(m => m.station_id === s.id).length} {t('stn.dishes')} · {t('con.maxVisible')}: {s.max_visible_orders}</div>
              {devs.map(d => { const on = Date.now() - +new Date(d.last_seen) < 120000; return <div key={d.id} className="flex items-center justify-between gap-2 rounded-xl p-2 surface"><span className="min-w-0 truncate">{d.name ?? t('stn.tablet')} · {d.lang} · v{d.app_version ?? '?'}</span><span className={`chip shrink-0 ${on ? 'chip-ok' : 'chip-warn'}`}>{on ? t('dev.online') : t('dev.offline')}</span></div>; })}
              {devs.length === 0 && <div className="text-sm text-ocean-ink2">{t('stn.noTablet')}</div>}
              <button className="btn-ghost w-full" onClick={() => setAdd({ station: s })}><Smartphone size={18} strokeWidth={1.75} /> {t('stn.addTablet')}</button></Card>; })}</div></>}
      <Card className="space-y-2 p-4"><div className="h2">{t('stn.orderNumbers')}</div><div className="text-sm text-ocean-ink2">{t('stn.orderNumbersHint')}</div>
        <div className="flex flex-wrap items-end gap-3"><Field label={t('con.maxNumber')}><input className="input !w-28" type="number" inputMode="numeric" min={1} max={99} value={max} onChange={e => setMax(Math.min(99, Math.max(1, +e.target.value || 1)))} /></Field>
          <button className="btn-primary" disabled={max === c.cat.restaurant?.order_number_max} onClick={() => api.updateRestaurant({ order_number_max: max }).then(() => toast(t('common.save'), 'ok')).catch(e => toast(e.message, 'warn'))}>{t('common.save')}</button></div></Card>
    </>}
    {add && <AddTablet c={c} initial={add.station} onClose={() => setAdd(null)} />}
    {edit && <StationEditor c={c} s={edit} onClose={() => setEdit(null)} assign={assign} />}
  </div>;
}

/** Adaugă o tabletă: alegi stația (sau creezi una nouă cu preparatele ei) și apare codul QR. Când tableta se conectează, vezi pe loc. */
function AddTablet({ c, initial, onClose }: { c: Cat; initial?: Station; onClose: () => void }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const rid = c.cat.restaurant!.id; const stations = c.cat.stations;
  const loose = c.cat.menu.filter(m => !m.station_id);
  const [step, setStep] = useState<'pick' | 'new' | 'code'>(initial ? 'code' : stations.length ? 'pick' : 'new');
  const [name, setName] = useState(stations.length ? '' : t('stn.defaultName')); const [picked, setPicked] = useState<string[]>(() => loose.map(m => m.id));
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<{ role: 'kitchen' | 'cashier'; station?: Station } | null>(null);
  const [code, setCode] = useState<string | null>(null); const [baseline, setBaseline] = useState(0);
  const countFor = (tg: NonNullable<typeof target>) => c.cat.devices.filter(d => (tg.role === 'kitchen' ? d.role === 'kitchen' && d.station_id === tg.station?.id : d.role === 'cashier' || d.role === 'admin')).length;
  async function makeCode(tg: NonNullable<typeof target>) {
    setBusy(true);
    try { const cd = await api.createPairing(tg.role, tg.station?.id ?? null); setBaseline(countFor(tg)); setTarget(tg); setCode(cd); setStep('code'); }
    catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); }
  }
  useEffect(() => { if (initial && !code && !busy) makeCode({ role: 'kitchen', station: initial }); }, []); // eslint-disable-line
  async function createStation() {
    const nm = name.trim(); if (!nm) return; setBusy(true);
    try {
      const st = await api.createStation(nm, rid, stations.reduce((m, s) => Math.max(m, s.sort), 0) + 1);
      await api.setMenuStation(picked, st.id);
      setBusy(false); await makeCode({ role: 'kitchen', station: st });
    } catch (e: any) { toast(e.message, 'warn'); setBusy(false); }
  }
  const connected = !!(target && code && countFor(target) > baseline);
  useEffect(() => { if (!connected) return; const id = setTimeout(onClose, 3500); return () => clearTimeout(id); }, [connected]); // eslint-disable-line
  const chip = (on: boolean) => `rounded-full border px-3.5 py-2 font-semibold transition active:scale-95 ${on ? 'border-teal-300 bg-teal-100 text-teal-900' : 'border-ocean-200 bg-white/70'}`;
  return <Modal title={step === 'new' ? t('stn.newStation') : t('stn.addKitchen')} onClose={onClose}>
    {step === 'pick' && <div className="space-y-2"><div className="text-sm text-ocean-ink2">{t('stn.pickStation')}</div>
      {stations.map(s => <button key={s.id} disabled={busy} className="btn-ghost w-full !justify-between" onClick={() => makeCode({ role: 'kitchen', station: s })}><span className="flex items-center gap-2"><Smartphone size={18} strokeWidth={1.75} /> {s.name}</span><span className="text-sm text-ocean-ink2">{c.cat.menu.filter(m => m.station_id === s.id).length} {t('stn.dishes')}</span></button>)}
      <button className="btn-primary w-full" onClick={() => setStep('new')}><Plus size={18} strokeWidth={1.9} /> {t('stn.newStation')}</button>
      <div className="pt-3 text-sm text-ocean-ink2">{t('stn.otherDevice')}</div>
      <button disabled={busy} className="btn-soft w-full" onClick={() => makeCode({ role: 'cashier' })}><Icon n="monitor" /> {t('stn.addCashier')}</button></div>}
    {step === 'new' && <div className="space-y-4">
      <Field label={t('stn.stationName')}><input className="input" autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && createStation()} /></Field>
      {loose.length > 0 && <div><div className="label">{t('stn.dishesFor')}</div><div className="mb-2 text-sm text-ocean-ink2">{t('stn.dishesHint')}</div>
        <div className="flex max-h-48 flex-wrap gap-2 overflow-auto">{loose.map(m => <button key={m.id} className={chip(picked.includes(m.id))} onClick={() => setPicked(picked.includes(m.id) ? picked.filter(x => x !== m.id) : [...picked, m.id])}>{m.code != null && <span className="mr-1.5 opacity-60">#{m.code}</span>}{pick(m.names, lang)}</button>)}</div></div>}
      <div className="flex justify-between gap-2">{stations.length > 0 ? <button className="btn-ghost" onClick={() => setStep('pick')}>{t('common.back')}</button> : <span />}
        <button className="btn-primary btn-lg" disabled={busy || !name.trim()} onClick={createStation}>{t('stn.createShow')}</button></div></div>}
    {step === 'code' && code && (connected
      ? <div className="flex flex-col items-center gap-3 py-6 text-center"><div className="flex h-20 w-20 items-center justify-center rounded-full chip-ok"><Check size={44} strokeWidth={2.2} /></div><div className="h2">{t('stn.connected')}</div>
        <button className="btn-primary btn-lg" onClick={onClose}>{t('stn.done')}</button></div>
      : <div className="flex flex-col items-center gap-3 text-center"><QrCode value={code} size={260} /><div className="font-mono text-2xl font-bold tracking-widest">{code}</div>
        <div className="text-ocean-ink2">{target?.role === 'cashier' ? t('stn.scanHintCashier') : t('stn.scanHint', { name: target?.station?.name ?? '' })}</div><div className="text-sm text-ocean-ink2">{t('pair.expires')}</div></div>)}
    {step === 'code' && !code && <div className="py-8 text-center text-ocean-ink2">…</div>}
  </Modal>;
}

function StationEditor({ c, s, onClose, assign }: { c: Cat; s: Station; onClose: () => void; assign: (sid: string, item: string, on: boolean) => Promise<void> }) {
  const { t, lang } = useI18n(); const toast = useToast(); const [name, setName] = useState(s.name); const [max, setMax] = useState(s.max_visible_orders);
  return <Modal title={s.name} onClose={onClose} wide footer={<div className="flex justify-end gap-2"><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" onClick={async () => { try { await api.patchStation(s.id, { name, max_visible_orders: max }); onClose(); } catch (e: any) { toast(e.message, 'warn'); } }}>{t('common.save')}</button></div>}><div className="space-y-4">
    <Field label={t('common.name')}><input className="input" value={name} onChange={e => setName(e.target.value)} /></Field>
    <Field label={`${t('con.maxVisible')}: ${max}`}><input type="range" min={3} max={9} value={max} onChange={e => setMax(+e.target.value)} className="w-full" /></Field>
    <div className="label">{t('nav.menu')}</div>
    <div className="max-h-64 overflow-auto">{c.cat.menu.map(m => <Toggle key={m.id} checked={m.station_id === s.id} label={pick(m.names, lang)} onChange={v => assign(s.id, m.id, v).catch(e => toast(e.message, 'warn'))} />)}</div></div></Modal>;
}
