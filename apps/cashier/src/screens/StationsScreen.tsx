import { useEffect, useRef, useState } from 'react';
import { Check, ChefHat, Monitor, Pencil, Plus, Tablet, Trash2, X } from 'lucide-react';
import { api, Card, compareCode, Confirm, EmptyState, Field, Modal, QrCode, SetRow, Toggle, digitsOnly, nextCookNumber, numberCooks, pick, settings, useI18n, useSettings, useToast, type Cook, type Device, type OrdersData, type Station, type useCatalog } from '@ro/core';
import { COOK_COLORS, useCookColor } from '../cookColors';
type Cat = ReturnType<typeof useCatalog>;
type Target = { role: 'kitchen'; station: Station } | { role: 'cashier' };
const isOn = (d: Device) => Date.now() - +new Date(d.last_seen) < 120000;

/**
 * Bucătarii: fiecare cu numărul lui (cel scris la „Comandă nouă”), preparatele și tabletele lui.
 * Orice bucătar și orice tabletă se poate șterge de aici. În baza de date un bucătar este o „stație” (`ro_stations`).
 */
export function StationsScreen({ c, data }: { c: Cat; data?: OrdersData }) {
  const { t } = useI18n(); const toast = useToast();
  const [add, setAdd] = useState<Target | 'new' | null>(null); const [edit, setEdit] = useState<Station | null>(null);
  const [del, setDel] = useState<Station | null>(null); const [unlink, setUnlink] = useState<{ d: Device; s: Station } | null>(null);
  const [max, setMax] = useState(c.cat.restaurant?.order_number_max ?? 19);
  useEffect(() => { if (c.cat.restaurant) setMax(c.cat.restaurant.order_number_max); }, [c.cat.restaurant?.order_number_max]); // eslint-disable-line
  const cooks = numberCooks(c.cat.stations); const color = useCookColor(); const stationOf = (id: string) => c.cat.stations.find(s => s.id === id)!;
  const tablets = (sid: string) => c.cat.devices.filter(d => d.station_id === sid && d.role === 'kitchen').sort((a, b) => +new Date(b.last_seen) - +new Date(a.last_seen));
  const when = (iso: string) => new Date(iso).toLocaleString('ro-RO', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const addButton = <button className="btn-primary" onClick={() => setAdd('new')}><Plus size={20} strokeWidth={2.4} /> {t('stn.addKitchen')}</button>;
  return <div className="space-y-4">
    <div className="head"><h1 className="h1 mr-auto">{t('nav.stations')}</h1>{cooks.length > 0 && addButton}</div>
    {!cooks.length ? <Card><EmptyState icon={<ChefHat size={34} strokeWidth={1.8} />} title={t('stn.noStations')} hint={t('stn.noStationsHint')}><div className="mt-2">{addButton}</div></EmptyState></Card>
      : <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,330px),1fr))' }}>{cooks.map(k => { const s = stationOf(k.id); const devs = tablets(k.id);
        return <Card key={k.id} className="order">
          <div className="band"><div className="band-no ck" style={color.style(k)} title={cooks.length > 1 ? t('stn.numberNew', { n: k.n }) : undefined}>{k.n}</div><div className="min-w-0 flex-1 self-center py-2 pl-3.5"><div className="truncate text-xl font-extrabold leading-tight">{k.name}</div><div className="text-sm leading-tight text-ocean-ink2">{t('stn.dishes', { n: c.cat.menu.filter(m => m.active && m.station_id === k.id).length })}</div></div>
            <button className="ico-btn mr-2 self-center hover:!bg-line2" aria-label={t('common.edit')} title={t('common.edit')} onClick={() => setEdit(s)}><Pencil size={18} strokeWidth={2.1} /></button></div>
          <div className="flex-1">{devs.map(d => { const on = isOn(d); return <div key={d.id} className="flex min-h-[3.25rem] items-center gap-3 border-b border-line pl-3.5 pr-2"><Tablet size={20} strokeWidth={2} className="shrink-0 text-ocean-ink2" />
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-bold">{d.name ?? t('stn.tablet')} <span className="text-sm font-medium text-ocean-ink2">{d.app_version ?? '?'}</span></span>{!on && <span className="block text-sm text-ocean-ink2">{t('stn.lastSeen', { at: when(d.last_seen) })}</span>}</span>
              <span className="flex shrink-0 items-center gap-2 text-sm font-semibold"><span className={`dot ${on ? '' : 'dot-off'}`} />{on ? t('dev.online') : t('dev.offline')}</span>
              <button className="ico-btn !h-9 !w-9" aria-label={t('stn.unlink')} title={t('stn.unlink')} onClick={() => setUnlink({ d, s })}><X size={18} strokeWidth={2.2} /></button></div>; })}
            {!devs.length && <div className="flex min-h-[3.25rem] items-center border-b border-line px-3.5 text-ocean-ink2">{t('stn.noTablet')}</div>}</div>
          <div className="flex gap-1.5 p-1.5"><button className={`${devs.length ? 'btn-ghost' : 'btn-primary'} min-w-0 flex-1 !px-3`} onClick={() => setAdd({ role: 'kitchen', station: s })}><Tablet size={18} strokeWidth={2.1} /> {t('stn.addTablet')}</button>
            <button className="btn-danger w-11 shrink-0 !px-0" aria-label={`${t('common.delete')} ${k.name}`} title={t('common.delete')} onClick={() => setDel(s)}><Trash2 size={18} strokeWidth={2.1} /></button></div></Card>; })}</div>}
    <Card className="px-4 md:px-5">
      <SetRow label={t('stn.orderNumbers')} hint={t('stn.orderNumbersHint')}><div className="flex items-center gap-2"><input className="input !w-[5.5rem] text-center !text-xl !font-extrabold" type="number" inputMode="numeric" aria-label={t('con.maxNumber')} title={t('con.maxNumber')} min={1} max={99} value={max} onChange={e => setMax(Math.min(99, Math.max(1, +e.target.value || 1)))} />
        <button className="btn-primary" disabled={max === c.cat.restaurant?.order_number_max} onClick={() => api.updateRestaurant({ order_number_max: max }).then(() => toast(t('common.save'), 'ok')).catch(e => toast(e.message, 'warn'))}>{t('common.save')}</button></div></SetRow>
      <SetRow label={t('stn.addCashier')} hint={t('stn.scanHintCashier')}><button className="btn-soft" onClick={() => setAdd({ role: 'cashier' })}><Monitor size={18} strokeWidth={2.1} /> {t('stn.cashierCode')}</button></SetRow></Card>
    {add && <AddCook c={c} cooks={cooks} initial={add === 'new' ? undefined : add} onClose={() => setAdd(null)} />}
    {edit && <EditCook c={c} s={edit} cooks={cooks} onClose={() => setEdit(null)} />}
    {del && <DeleteCook c={c} s={del} others={cooks.filter(k => k.id !== del.id)} data={data} onClose={() => setDel(null)} />}
    {unlink && <Confirm danger title={t('stn.unlinkAsk', { name: unlink.s.name })} text={t('stn.unlinkText')} yes={t('stn.unlink')} onClose={() => setUnlink(null)}
      onYes={() => api.setDeviceStation(unlink.d.id, null).then(() => setUnlink(null)).catch(e => toast(e.message, 'warn'))} />}
  </div>;
}

/** Bucătar nou: doar numele; numărul se dă singur. Apoi codul QR pentru tabletă (se poate închide și conecta mai târziu). Cu `initial` arată direct codul. */
function AddCook({ c, cooks, initial, onClose }: { c: Cat; cooks: Cook[]; initial?: Target; onClose: () => void }) {
  const { t } = useI18n(); const toast = useToast();
  const [name, setName] = useState(() => t('stn.defaultName', { n: nextCookNumber(cooks) })); const [busy, setBusy] = useState(false); const input = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<Target | null>(null); const [code, setCode] = useState<string | null>(null); const [baseline, setBaseline] = useState(0);
  const countFor = (tg: Target) => c.cat.devices.filter(d => (tg.role === 'kitchen' ? d.role === 'kitchen' && d.station_id === tg.station.id : d.role !== 'kitchen')).length;
  async function makeCode(tg: Target) {
    setBusy(true); setTarget(tg);
    try { const cd = await api.createPairing(tg.role, tg.role === 'kitchen' ? tg.station.id : null); setBaseline(countFor(tg)); setCode(cd); }
    catch (e: any) { toast(e.message, 'warn'); onClose(); } finally { setBusy(false); }
  }
  useEffect(() => { if (initial) makeCode(initial); else input.current?.select(); }, []); // eslint-disable-line
  async function create() {
    const nm = name.trim(); if (!nm || busy) return; setBusy(true);
    try {
      const st = await api.createStation(nm, c.cat.restaurant!.id, nextCookNumber(cooks, nm));
      const loose = c.cat.menu.filter(m => m.active && !m.station_id).map(m => m.id); if (!cooks.length && loose.length) await api.setMenuStation(loose, st.id);   // primul bucătar ia toate preparatele
      await makeCode({ role: 'kitchen', station: st });
    } catch (e: any) { toast(e.message, 'warn'); setBusy(false); }
  }
  const connected = !!(target && code && countFor(target) > baseline);
  useEffect(() => { if (!connected) return; const id = setTimeout(onClose, 3500); return () => clearTimeout(id); }, [connected]); // eslint-disable-line
  const title = target ? (target.role === 'kitchen' ? target.station.name : t('stn.addCashier')) : t('stn.newStation');
  return <Modal title={title} onClose={onClose} footer={!target ? <button className="btn-primary btn-lg w-full" disabled={busy || !name.trim()} onClick={create}>{t('stn.createShow')}</button> : undefined}>
    {!target ? <div className="space-y-3">
      <Field label={t('stn.stationName')}><input ref={input} className="input !min-h-[52px] !text-xl !font-bold" autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && create()} /></Field>
      {cooks.length > 0 && <div className="flex items-center gap-2.5 text-ocean-ink2"><span className="cook-no">{nextCookNumber(cooks, name)}</span>{t('stn.numberNew', { n: nextCookNumber(cooks, name) })}</div>}</div>
    : !code ? <div className="py-8 text-center text-ocean-ink2">…</div>
    : connected ? <div className="flex flex-col items-center gap-3 py-6 text-center"><div className="empty-ico chip-ok"><Check size={36} strokeWidth={2.6} /></div><div className="h2">{t('stn.connected')}</div>
        <button className="btn-primary btn-lg" onClick={onClose}>{t('stn.done')}</button></div>
    : <div className="flex flex-col items-center gap-3 text-center"><QrCode value={code} size={260} /><div className="text-2xl font-extrabold tracking-[.14em]">{code}</div>
        <div className="max-w-md leading-snug text-ocean-ink2">{target.role === 'cashier' ? t('stn.scanHintCashier') : t('stn.scanHint', { name: target.station.name })}</div>
        <div className="text-sm text-ocean-ink2">{t('pair.expires')}{target.role === 'kitchen' && ` · ${t('stn.later')}`}</div></div>}
  </Modal>;
}

/** Numele, numărul de la „Comandă nouă”, câte comenzi vede pe tabletă și ce preparate îi revin. */
function EditCook({ c, s, cooks, onClose }: { c: Cat; s: Station; cooks: Cook[]; onClose: () => void }) {
  const { t, lang } = useI18n(); const toast = useToast(); const me = cooks.find(k => k.id === s.id)!; const color = useCookColor(); const { cookColors } = useSettings(); const now = color.at(me);
  const [name, setName] = useState(s.name); const [num, setNum] = useState(String(me.n)); const [max, setMax] = useState(s.max_visible_orders); const [busy, setBusy] = useState(false);
  const n = +num || me.n; const other = cooks.find(k => k.n === n && k.id !== s.id);
  async function save() {
    if (!name.trim()) return; setBusy(true);
    try { if (other) await api.patchStation(other.id, { sort: me.n }); await api.patchStation(s.id, { name: name.trim(), max_visible_orders: max, sort: n }); onClose(); }
    catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); }
  }
  return <Modal title={s.name} onClose={onClose} wide footer={<div className="flex justify-end gap-2"><button className="btn-ghost" onClick={onClose}>{t('common.back')}</button><button className="btn-primary" disabled={busy || !name.trim()} onClick={save}>{t('common.save')}</button></div>}><div className="space-y-4">
    <div className="flex flex-wrap gap-3"><div className="w-44"><Field label={t('stn.number')}><input className="input text-center !text-xl !font-extrabold" inputMode="numeric" value={num} onChange={e => setNum(digitsOnly(e.target.value, 2))} /></Field></div>
      <div className="min-w-[14rem] flex-1"><Field label={t('common.name')}><input className="input" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && save()} /></Field></div></div>
    <div className="!mt-1.5 text-sm text-ocean-ink2">{other ? <b className="text-warnc">{t('stn.numberSwap', { n, name: other.name })}</b> : t('stn.numberHint')}</div>
    <div><span className="label">{t('stn.color')}</span><div className="flex flex-wrap items-center gap-2.5">{COOK_COLORS.map((x, i) => <button key={x} type="button" className={`swatch ${now === i ? 'swatch-on' : ''}`} style={{ background: `rgb(${x})` }} aria-label={`${t('stn.color')} ${i + 1}`} aria-pressed={now === i} onClick={() => settings.set({ cookColors: { ...cookColors, [s.id]: i } })}>{now === i && <Check size={18} strokeWidth={3} />}</button>)}
      <span className="text-sm text-ocean-ink2">{t('stn.colorHint')}</span></div></div>
    <Field label={`${t('con.maxVisible')}: ${max}`}><input type="range" min={3} max={9} value={max} onChange={e => setMax(+e.target.value)} className="w-full" /></Field>
    <div><div className="label">{t('stn.dishesFor')}</div><div className="mb-2 text-sm text-ocean-ink2">{t('stn.dishesHint')}</div>
      <div className="max-h-72 overflow-auto rounded-lg px-3.5 surface">{c.cat.menu.filter(m => m.active).sort(compareCode).map(m => <Toggle key={m.id} checked={m.station_id === s.id} label={`${m.code ?? '?'} · ${pick(m.names, lang)}`} onChange={v => api.setMenuStation([m.id], v ? s.id : null).catch(e => toast(e.message, 'warn'))} />)}</div></div></div></Modal>;
}

/** Ștergerea unui bucătar: spune ce se întâmplă și cui îi rămân preparatele și comenzile în lucru. */
function DeleteCook({ c, s, others, data, onClose }: { c: Cat; s: Station; others: Cook[]; data?: OrdersData; onClose: () => void }) {
  const { t } = useI18n(); const toast = useToast(); const color = useCookColor(); const [to, setTo] = useState<string | null>(others[0]?.id ?? null);
  const dishes = c.cat.menu.filter(m => m.active && m.station_id === s.id).length; const working = (data?.items ?? []).some(i => i.station_id === s.id && i.status === 'pending');
  const blocked = working && !others.length;
  async function run() {
    try { await api.deleteStation(s.id, to); toast(t('stn.deleted', { name: s.name }), 'ok'); onClose(); }
    catch (e: any) { toast(/foreign key/i.test(e.message) ? t('stn.deleteFail') : e.message, 'warn'); }
  }
  return <Confirm danger disabled={blocked} title={t('stn.deleteAsk', { name: s.name })} text={t('stn.deleteText')} yes={t('stn.deleteYes')} onYes={run} onClose={onClose}>
    {blocked ? <div className="banner-warn rounded-lg p-3 font-semibold">{t('stn.deleteBusy')}</div>
      : others.length ? (dishes > 0 || working) && <div><div className="label">{t('stn.deleteTo')}</div><div className="flex flex-wrap gap-1.5">{others.map(k => <button key={k.id} className={`cook-chip ck ${to === k.id ? 'cook-chip-on' : ''}`} style={color.style(k)} aria-pressed={to === k.id} onClick={() => setTo(k.id)}><span className="cook-no">{k.n}</span>{k.name}</button>)}</div></div>
      : dishes > 0 && <div className="text-ocean-ink2">{t('stn.deleteLast')}</div>}
  </Confirm>;
}
