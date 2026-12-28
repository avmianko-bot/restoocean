import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Icon, api, Card, Field, Modal, NamesForm, Photo, Segmented, Toggle, LANG_FLAGS, completeNames, nextFreeCode, digitsOnly, pick, uploadMenuPhoto, useI18n, useToast, type Lang, type Extra, type Ingredient, type IngredientGroup, type Category, type MenuItem, type Names, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
type Sub = 'items' | 'ingredients' | 'categories' | 'extras';

export function MenuScreen({ c }: { c: Cat }) {
  const { t } = useI18n(); const [sub, setSub] = useState<Sub>('items');
  return <div className="space-y-3">
    <Segmented<Sub> value={sub} onChange={setSub} options={[{ id: 'items', label: <><Icon n="menu" /> {t('nav.menu')}</> }, { id: 'ingredients', label: <><Icon n="carrot" /> {t('nav.ingredients')}</> }, { id: 'categories', label: <><Icon n="folders" /> {t('menu.category')}</> }, { id: 'extras', label: <><Icon n="plus" /> {t('menu.extras')}</> }]} />
    {sub === 'items' && <Items c={c} />}{sub === 'ingredients' && <Ingredients c={c} />}{sub === 'categories' && <Categories c={c} />}{sub === 'extras' && <Extras c={c} />}
  </div>;
}

function Items({ c }: { c: Cat }) {
  const { t, lang } = useI18n(); const [edit, setEdit] = useState<Partial<MenuItem> | null>(null);
  const sorted = [...c.cat.menu].sort((a, b) => (a.code ?? 1e9) - (b.code ?? 1e9) || a.sort - b.sort);
  const kitchenLangs = [...new Set(c.cat.devices.filter(d => d.role === 'kitchen').map(d => d.lang))].filter(l => l !== lang) as Lang[];   // ce limbi vede bucătăria
  return <><button className="btn-primary btn-lg" onClick={() => setEdit({ names: { ro: '', sk: '', 'zh-CN': '' }, prep_seconds: 600, active: true })}><Icon n="plus" /> {t('menu.add')}</button>
    <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))' }}>{sorted.map(m => { const st = c.cat.stations.find(s => s.id === m.station_id); return <Card key={m.id} className={`overflow-hidden ${m.active ? '' : 'opacity-60'}`}>
      <Photo path={m.photo_path} className="h-32 w-full" /><div className="space-y-1 p-3"><div className="flex items-start gap-2"><span className={`chip shrink-0 !font-bold ${m.code == null ? 'chip-warn' : ''}`}>{m.code == null ? '#?' : `#${m.code}`}</span><div className="font-bold leading-tight">{pick(m.names, lang)}</div></div>
        {kitchenLangs.map(l => <div key={l} className="text-sm text-ocean-ink2" title={t('menu.kitchenSees')}>{LANG_FLAGS[l]} {pick({ [l]: m.names[l] } as any, l)}</div>)}
        <div className="flex flex-wrap items-center gap-x-2 text-sm text-ocean-ink2">{st ? <span className="font-semibold text-ocean-700">→ {st.name}</span> : <span className="chip chip-warn">{t('menu.noTarget')}</span>}<span>{Math.round(m.prep_seconds / 60)} {t('common.minutes')}</span></div>
        <button className="btn-soft w-full" onClick={() => setEdit(m)}><Icon n="edit" /> {t('common.edit')}</button></div></Card>; })}</div>
    {edit && <ItemEditor c={c} init={edit} onClose={() => setEdit(null)} />}</>;
}

/** Formular scurt: nume, poză, către cine se trimite. Restul (cod, categorie, timp, ingrediente, activ) sub „Mai multe opțiuni”. */
function ItemEditor({ c, init, onClose }: { c: Cat; init: Partial<MenuItem>; onClose: () => void }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const stations = c.cat.stations;
  const lastSt = localStorage.getItem('ro-last-station');
  const [m, setM] = useState<Partial<MenuItem>>(() => ({ ...init, station_id: init.id ? init.station_id ?? null : init.station_id ?? stations.find(s => s.id === lastSt)?.id ?? stations[0]?.id ?? null }));
  const [ings, setIngs] = useState<string[]>(init.id ? c.ingredientsOf(init.id).map(i => i.id) : []);
  const [codeText, setCodeText] = useState(String(init.code ?? nextFreeCode(c.cat.menu))); const nextCode = nextFreeCode(c.cat.menu);
  const [file, setFile] = useState<Blob | null>(null); const [preview, setPreview] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(!!init.id); const [round, setRound] = useState(0);
  const rid = c.cat.restaurant!.id;
  async function pickPhoto(src: 'camera' | 'gallery') {
    try {
      if (Capacitor.isNativePlatform()) {
        const p = await Camera.getPhoto({ quality: 85, resultType: CameraResultType.Uri, source: src === 'camera' ? CameraSource.Camera : CameraSource.Photos, width: 1280 });
        const b = await (await fetch(p.webPath!)).blob(); setFile(b); setPreview(p.webPath!);
      } else { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => { const f = i.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }; i.click(); }
    } catch { /* utilizatorul a anulat */ }
  }
  async function save(another: boolean) {
    const code = parseInt(codeText, 10);
    if (!Object.values(m.names ?? {}).some(v => v?.trim())) return toast(t('menu.nameNeeded'), 'warn');
    if (!Number.isInteger(code) || code < 1 || code > 9999) { setMore(true); return toast(t('menu.codeNeeded'), 'warn'); }
    const clash = c.cat.menu.find(x => x.code === code && x.id !== m.id);
    if (clash) { setMore(true); return toast(t('menu.codeTaken', { code, name: pick(clash.names, lang) }), 'warn'); }
    setBusy(true);
    try {
      const names = await completeNames(m.names ?? {}, lang);   // limbile lipsă se traduc automat (bucătarul vede numele în limba lui)
      if (!names) return toast(t('menu.translateFail'), 'warn');
      const row = await api.saveMenuItem({ ...m, code, names }, ings, rid);
      if (file) { const path = await uploadMenuPhoto(rid, row.id, file); await api.saveMenuItem({ ...row, photo_path: path }, ings, rid); }
      if (m.station_id) localStorage.setItem('ro-last-station', m.station_id);
      toast(t('menu.saved'), 'ok');
      if (!another) return onClose();
      setM({ names: { ro: '', sk: '', 'zh-CN': '' }, prep_seconds: m.prep_seconds ?? 600, active: true, station_id: m.station_id ?? null, category_id: m.category_id ?? null });
      setIngs([]); setFile(null); setPreview(null); setCodeText(String(nextFreeCode([...c.cat.menu, { code } as MenuItem]))); setRound(r => r + 1);
    } catch (e: any) { toast(/ro_menu_items_code_uniq|duplicate key/i.test(e.message) ? t('menu.codeTaken', { code, name: '—' }) : e.message, 'warn'); } finally { setBusy(false); }
  }
  const byGroup = new Map<string | null, Ingredient[]>(); c.cat.ingredients.forEach(i => byGroup.set(i.group_id, [...(byGroup.get(i.group_id) ?? []), i]));
  const chip = (on: boolean) => `rounded-full border px-4 py-2.5 font-semibold transition active:scale-95 ${on ? 'border-teal-300 bg-teal-100 text-teal-900' : 'border-ocean-200 bg-white/70'}`;
  return <Modal title={m.id ? t('common.edit') : t('menu.add')} onClose={onClose} footer={<div className="flex flex-wrap items-center justify-between gap-2"><div>{m.id && <button className="btn-danger" onClick={async () => { if (confirm(t('common.delete') + '?')) { await api.remove('ro_menu_items', 'id', m.id!); onClose(); } }}><Icon n="trash" /> {t('common.delete')}</button>}</div>
          <div className="flex flex-wrap gap-2"><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>{!m.id && <button className="btn-soft" disabled={busy} onClick={() => save(true)}>{t('menu.saveAdd')}</button>}<button className="btn-primary" disabled={busy} onClick={() => save(false)}>{t('common.save')}</button></div></div>}>
    <div className="space-y-5">
      <NamesForm key={round} compact value={m.names ?? {}} onChange={n => setM({ ...m, names: n as Names })} />
      <div className="flex items-center gap-3">
        {preview ? <img src={preview} className="h-24 w-24 shrink-0 rounded-2xl object-cover" /> : <Photo path={m.photo_path} className="h-24 w-24 shrink-0 rounded-2xl" />}
        <div className="flex min-w-0 flex-1 flex-col gap-2">{Capacitor.isNativePlatform() && <button className="btn-soft" onClick={() => pickPhoto('camera')}><Icon n="camera" /> {t('menu.takePhoto')}</button>}<button className="btn-soft" onClick={() => pickPhoto('gallery')}><Icon n="image" /> {t('menu.pickPhoto')}</button></div></div>
      <div><div className="label">{t('menu.target')}</div>
        {stations.length ? <div className="flex flex-wrap gap-2">{stations.map(s => <button key={s.id} className={chip(m.station_id === s.id)} onClick={() => setM({ ...m, station_id: s.id })}>{s.name}</button>)}</div>
          : <div className="text-sm text-ocean-ink2">{t('menu.noStationYet')}</div>}</div>
      <div><button className="flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 text-left font-semibold surface" onClick={() => setMore(o => !o)} aria-expanded={more}>{t('menu.moreOptions')}<ChevronDown size={18} strokeWidth={2} className={`transition-transform ${more ? 'rotate-180' : ''}`} /></button>
        {more && <div className="card-in mt-3 space-y-4">
          <Field label={t('menu.code')}><div className="flex items-center gap-2"><input className="input !w-28 text-center !text-2xl font-bold" inputMode="numeric" value={codeText} onChange={e => setCodeText(digitsOnly(e.target.value))} />
            {String(nextCode) !== codeText && <button type="button" className="btn-soft" onClick={() => setCodeText(String(nextCode))}>{t('menu.codeNext')}: {nextCode}</button>}</div><div className="mt-1 text-xs text-ocean-ink2">{t('menu.codeHint')}</div></Field>
          <Field label={t('menu.category')}><select className="input" value={m.category_id ?? ''} onChange={e => setM({ ...m, category_id: e.target.value || null })}><option value="">—</option>{c.cat.categories.map(k => <option key={k.id} value={k.id}>{pick(k.names, lang)}</option>)}</select></Field>
          <Field label={t('menu.prep')}><input className="input" type="number" min={1} value={Math.round((m.prep_seconds ?? 600) / 60)} onChange={e => setM({ ...m, prep_seconds: Math.max(1, +e.target.value) * 60 })} /></Field>
          <div><div className="label">{t('menu.ingredients')}</div>
            <div className="max-h-56 space-y-2 overflow-auto">{[...byGroup].map(([g, list]) => <div key={g ?? 'n'}><div className="text-xs font-bold uppercase text-ocean-ink2">{g ? pick(c.groupById.get(g)?.names, lang) : '—'}</div>
              <div className="flex flex-wrap gap-2">{list.map(i => <button key={i.id} onClick={() => setIngs(ings.includes(i.id) ? ings.filter(x => x !== i.id) : [...ings, i.id])} className={`rounded-full border px-3 py-1.5 font-semibold ${ings.includes(i.id) ? 'border-teal-300 bg-teal-100 text-teal-900' : 'border-ocean-200 bg-white/70'}`}>{pick(i.names, lang)}</button>)}</div></div>)}
              {!c.cat.ingredients.length && <div className="text-sm text-ocean-ink2">{t('common.none')} → {t('nav.ingredients')}</div>}</div></div>
          <Toggle checked={m.active ?? true} onChange={v => setM({ ...m, active: v })} label={t('menu.active')} /></div>}</div>
    </div>
  </Modal>;
}

/** Listă generică cu nume în 3 limbi (ingrediente, grupe, categorii, extra). */
function NamedList<T extends { id: string; names: Names }>({ title, rows, onSave, onDelete, extra, onMove, hint }: { title: string; rows: T[]; onSave: (r: Partial<T> & { names: Names }) => Promise<void>; onDelete: (id: string) => Promise<void>; extra?: (r: Partial<T>, set: (r: Partial<T>) => void) => React.ReactNode; /** dacă există, rândurile au săgeți sus/jos și ordinea se salvează */ onMove?: (id: string, dir: -1 | 1) => Promise<void>; hint?: string }) {
  const { t, lang } = useI18n(); const toast = useToast(); const [edit, setEdit] = useState<(Partial<T> & { names: Partial<Names> }) | null>(null);
  const [saving, setSaving] = useState(false); const [moving, setMoving] = useState(false);
  async function move(id: string, dir: -1 | 1) { if (!onMove || moving) return; setMoving(true); try { await onMove(id, dir); } catch (e: any) { toast(e.message, 'warn'); } finally { setMoving(false); } }
  async function save() { if (!edit) return; setSaving(true); try { const names = await completeNames(edit.names, lang); if (!names) return toast(t('menu.translateFail'), 'warn'); await onSave({ ...edit, names } as any); setEdit(null); } catch (e: any) { toast(e.message, 'warn'); } finally { setSaving(false); } }
  return <div className="space-y-2"><div className="flex items-center justify-between"><div className="h2">{title}</div><button className="btn-primary" onClick={() => setEdit({ names: { ro: '', sk: '', 'zh-CN': '' } } as any)}><Icon n="plus" /> {t('common.add')}</button></div>
    {hint && !!rows.length && <div className="text-sm text-ocean-ink2">{hint}</div>}
    {onMove
      ? <div className="space-y-2">{rows.map((r, i) => <div key={r.id} className="flex items-center gap-2 rounded-xl p-1.5 surface">
          <button className="min-h-[44px] min-w-0 flex-1 truncate px-2 text-left text-base font-semibold" onClick={() => setEdit(r as any)}>{pick(r.names, lang)}</button>
          <button className="btn-soft !min-h-[44px] !px-3" aria-label={t('menu.moveUp')} title={t('menu.moveUp')} disabled={moving || i === 0} onClick={() => move(r.id, -1)}><ChevronUp size={20} strokeWidth={2} /></button>
          <button className="btn-soft !min-h-[44px] !px-3" aria-label={t('menu.moveDown')} title={t('menu.moveDown')} disabled={moving || i === rows.length - 1} onClick={() => move(r.id, 1)}><ChevronDown size={20} strokeWidth={2} /></button></div>)}
        {!rows.length && <span className="text-ocean-ink2">{t('common.none')}</span>}</div>
      : <div className="flex flex-wrap gap-2">{rows.map(r => <button key={r.id} className="chip !px-4 !py-2 !text-base" onClick={() => setEdit(r as any)}>{pick(r.names, lang)}</button>)}{!rows.length && <span className="text-ocean-ink2">{t('common.none')}</span>}</div>}
    {edit && <Modal title={title} onClose={() => setEdit(null)}><div className="space-y-3"><NamesForm value={edit.names} onChange={n => setEdit({ ...edit, names: n })} />{extra?.(edit as any, r => setEdit(r as any))}
      <div className="flex justify-between"><div>{(edit as any).id && <button className="btn-danger" onClick={async () => { if (confirm(t('common.delete') + '?')) { await onDelete((edit as any).id); setEdit(null); } }}><Icon n="trash" /></button>}</div>
        <div className="flex gap-2"><button className="btn-ghost" onClick={() => setEdit(null)}>{t('common.cancel')}</button><button className="btn-primary" disabled={saving} onClick={save}>{t('common.save')}</button></div></div></div></Modal>}
  </div>;
}
function Ingredients({ c }: { c: Cat }) {
  const { t, lang } = useI18n(); const rid = c.cat.restaurant!.id;
  return <div className="space-y-6"><Card className="p-4"><NamedList<IngredientGroup> title={t('menu.groups')} rows={c.cat.groups} onSave={r => api.upsert('ro_ingredient_groups', { ...r, restaurant_id: rid })} onDelete={id => api.remove('ro_ingredient_groups', 'id', id)} /></Card>
    <Card className="p-4"><NamedList<Ingredient> title={t('ing.title')} rows={c.cat.ingredients} onSave={r => api.upsert('ro_ingredients', { ...r, restaurant_id: rid })} onDelete={id => api.remove('ro_ingredients', 'id', id)}
      extra={(r, set) => <Field label={t('ing.group')}><select className="input" value={r.group_id ?? ''} onChange={e => set({ ...r, group_id: e.target.value || null })}><option value="">—</option>{c.cat.groups.map(g => <option key={g.id} value={g.id}>{pick(g.names, lang)}</option>)}</select></Field>} /></Card></div>;
}
function Categories({ c }: { c: Cat }) { const { t, lang } = useI18n(); const rid = c.cat.restaurant!.id;
  const cats = c.cat.categories;
  // Ordinea nouă se numerotează 1, 2, 3… și se salvează dintr-o singură cerere (doar rândurile care s-au schimbat).
  async function move(id: string, dir: -1 | 1) {
    const list = [...cats]; const i = list.findIndex(x => x.id === id); const j = i + dir; if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    const rows = list.map((x, k) => ({ id: x.id, restaurant_id: rid, names: x.names, sort: k + 1, was: x.sort })).filter(x => x.was !== x.sort).map(({ was, ...x }) => x);
    if (rows.length) await api.upsertMany('ro_categories', rows);
  }
  return <Card className="p-4"><NamedList<Category> title={t('menu.category')} rows={cats} hint={t('menu.orderHint')} onMove={move}
    onSave={r => api.upsert('ro_categories', { ...r, restaurant_id: rid, ...((r as any).id ? {} : { sort: cats.reduce((m, x) => Math.max(m, x.sort), 0) + 1 }) })} onDelete={id => api.remove('ro_categories', 'id', id)}
    extra={(r, set) => <Field label={t('common.station')}><select className="input" value={r.default_station_id ?? ''} onChange={e => set({ ...r, default_station_id: e.target.value || null })}><option value="">—</option>{c.cat.stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>} /></Card>; void lang; }
function Extras({ c }: { c: Cat }) { const { t } = useI18n(); const rid = c.cat.restaurant!.id;
  return <Card className="p-4"><NamedList<Extra> title={t('menu.extras')} rows={c.cat.extras} onSave={r => api.upsert('ro_extras', { active: true, ...r, restaurant_id: rid })} onDelete={id => api.remove('ro_extras', 'id', id)} /></Card>; }
