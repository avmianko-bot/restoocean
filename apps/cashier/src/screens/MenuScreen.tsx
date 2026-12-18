import { useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Icon, api, Card, Field, Modal, NamesForm, Photo, Segmented, Toggle, namesComplete, pick, uploadMenuPhoto, useI18n, useToast, type Extra, type Ingredient, type IngredientGroup, type Category, type MenuItem, type Names, type useCatalog } from '@ro/core';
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
  return <><button className="btn-primary" onClick={() => setEdit({ names: { ro: '', sk: '', 'zh-CN': '' }, prep_seconds: 600, active: true })}><Icon n="plus" /> {t('menu.add')}</button>
    <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))' }}>{c.cat.menu.map(m => <Card key={m.id} className={`overflow-hidden ${m.active ? '' : 'opacity-60'}`}>
      <Photo path={m.photo_path} className="h-32 w-full" /><div className="space-y-1 p-3"><div className="font-bold">{pick(m.names, lang)}</div>
        <div className="text-sm text-ocean-ink2">{c.cat.stations.find(s => s.id === m.station_id)?.name ?? '—'} · {Math.round(m.prep_seconds / 60)} {t('common.minutes')}</div>
        <button className="btn-soft w-full" onClick={() => setEdit(m)}><Icon n="edit" /> {t('common.edit')}</button></div></Card>)}</div>
    {edit && <ItemEditor c={c} init={edit} onClose={() => setEdit(null)} />}</>;
}

function ItemEditor({ c, init, onClose }: { c: Cat; init: Partial<MenuItem>; onClose: () => void }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const [m, setM] = useState<Partial<MenuItem>>(init); const [ings, setIngs] = useState<string[]>(init.id ? c.ingredientsOf(init.id).map(i => i.id) : []);
  const [file, setFile] = useState<Blob | null>(null); const [preview, setPreview] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const rid = c.cat.restaurant!.id;
  async function pickPhoto(src: 'camera' | 'gallery') {
    try {
      if (Capacitor.isNativePlatform()) {
        const p = await Camera.getPhoto({ quality: 85, resultType: CameraResultType.Uri, source: src === 'camera' ? CameraSource.Camera : CameraSource.Photos, width: 1280 });
        const b = await (await fetch(p.webPath!)).blob(); setFile(b); setPreview(p.webPath!);
      } else { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => { const f = i.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }; i.click(); }
    } catch { /* utilizatorul a anulat */ }
  }
  async function save() {
    if (!namesComplete(m.names ?? {})) return toast(t('menu.namesAll'), 'warn');   // fără nume gol în bucătărie
    setBusy(true);
    try {
      const row = await api.saveMenuItem({ ...m, names: m.names as Names }, ings, rid);
      if (file) { const path = await uploadMenuPhoto(rid, row.id, file); await api.saveMenuItem({ ...row, photo_path: path }, ings, rid); }
      toast(t('menu.saved'), 'ok'); onClose();
    } catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); }
  }
  const byGroup = new Map<string | null, Ingredient[]>(); c.cat.ingredients.forEach(i => byGroup.set(i.group_id, [...(byGroup.get(i.group_id) ?? []), i]));
  return <Modal title={m.id ? t('common.edit') : t('menu.add')} onClose={onClose} wide>
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-3"><NamesForm value={m.names ?? {}} onChange={n => setM({ ...m, names: n as Names })} />
        <Field label={t('common.station')}><select className="input" value={m.station_id ?? ''} onChange={e => setM({ ...m, station_id: e.target.value || null })}><option value="">—</option>{c.cat.stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <Field label={t('menu.category')}><select className="input" value={m.category_id ?? ''} onChange={e => setM({ ...m, category_id: e.target.value || null })}><option value="">—</option>{c.cat.categories.map(k => <option key={k.id} value={k.id}>{pick(k.names, lang)}</option>)}</select></Field>
        <Field label={t('menu.prep')}><input className="input" type="number" min={1} value={Math.round((m.prep_seconds ?? 600) / 60)} onChange={e => setM({ ...m, prep_seconds: Math.max(1, +e.target.value) * 60 })} /></Field>
        <Toggle checked={m.active ?? true} onChange={v => setM({ ...m, active: v })} label={t('menu.active')} /></div>
      <div className="space-y-3"><div className="label">{t('menu.photo')}</div>
        {preview ? <img src={preview} className="h-44 w-full rounded-xl object-cover" /> : <Photo path={m.photo_path} className="h-44 w-full rounded-xl" />}
        <div className="flex gap-2">{Capacitor.isNativePlatform() && <button className="btn-soft flex-1" onClick={() => pickPhoto('camera')}><Icon n="camera" /> {t('menu.takePhoto')}</button>}<button className="btn-soft flex-1" onClick={() => pickPhoto('gallery')}><Icon n="image" /> {t('menu.pickPhoto')}</button></div>
        <div className="label">{t('menu.ingredients')}</div>
        <div className="max-h-56 space-y-2 overflow-auto">{[...byGroup].map(([g, list]) => <div key={g ?? 'n'}><div className="text-xs font-bold uppercase text-ocean-ink2">{g ? pick(c.groupById.get(g)?.names, lang) : '—'}</div>
          <div className="flex flex-wrap gap-2">{list.map(i => <button key={i.id} onClick={() => setIngs(ings.includes(i.id) ? ings.filter(x => x !== i.id) : [...ings, i.id])} className={`rounded-full border px-3 py-1.5 font-semibold ${ings.includes(i.id) ? 'border-teal-300 bg-teal-100 text-teal-900' : 'border-ocean-200 bg-white/70'}`}>{pick(i.names, lang)}</button>)}</div></div>)}
          {!c.cat.ingredients.length && <div className="text-sm text-ocean-ink2">{t('common.none')} → {t('nav.ingredients')}</div>}</div></div>
    </div>
    <div className="mt-5 flex justify-between"><div>{m.id && <button className="btn-danger" onClick={async () => { if (confirm(t('common.delete') + '?')) { await api.remove('ro_menu_items', 'id', m.id!); onClose(); } }}><Icon n="trash" /> {t('common.delete')}</button>}</div>
      <div className="flex gap-2"><button className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button><button className="btn-primary" disabled={busy} onClick={save}>{t('common.save')}</button></div></div>
  </Modal>;
}

/** Listă generică cu nume în 3 limbi (ingrediente, grupe, categorii, extra). */
function NamedList<T extends { id: string; names: Names }>({ title, rows, onSave, onDelete, extra }: { title: string; rows: T[]; onSave: (r: Partial<T> & { names: Names }) => Promise<void>; onDelete: (id: string) => Promise<void>; extra?: (r: Partial<T>, set: (r: Partial<T>) => void) => React.ReactNode }) {
  const { t, lang } = useI18n(); const toast = useToast(); const [edit, setEdit] = useState<(Partial<T> & { names: Partial<Names> }) | null>(null);
  return <div className="space-y-2"><div className="flex items-center justify-between"><div className="h2">{title}</div><button className="btn-primary" onClick={() => setEdit({ names: { ro: '', sk: '', 'zh-CN': '' } } as any)}><Icon n="plus" /> {t('common.add')}</button></div>
    <div className="flex flex-wrap gap-2">{rows.map(r => <button key={r.id} className="chip !px-4 !py-2 !text-base" onClick={() => setEdit(r as any)}>{pick(r.names, lang)}</button>)}{!rows.length && <span className="text-ocean-ink2">{t('common.none')}</span>}</div>
    {edit && <Modal title={title} onClose={() => setEdit(null)}><div className="space-y-3"><NamesForm value={edit.names} onChange={n => setEdit({ ...edit, names: n })} />{extra?.(edit as any, r => setEdit(r as any))}
      <div className="flex justify-between"><div>{(edit as any).id && <button className="btn-danger" onClick={async () => { if (confirm(t('common.delete') + '?')) { await onDelete((edit as any).id); setEdit(null); } }}><Icon n="trash" /></button>}</div>
        <div className="flex gap-2"><button className="btn-ghost" onClick={() => setEdit(null)}>{t('common.cancel')}</button><button className="btn-primary" onClick={async () => { if (!namesComplete(edit.names)) return toast(t('menu.namesAll'), 'warn'); try { await onSave(edit as any); setEdit(null); } catch (e: any) { toast(e.message, 'warn'); } }}>{t('common.save')}</button></div></div></div></Modal>}
  </div>;
}
function Ingredients({ c }: { c: Cat }) {
  const { t, lang } = useI18n(); const rid = c.cat.restaurant!.id;
  return <div className="space-y-6"><Card className="p-4"><NamedList<IngredientGroup> title={t('menu.groups')} rows={c.cat.groups} onSave={r => api.upsert('ro_ingredient_groups', { ...r, restaurant_id: rid })} onDelete={id => api.remove('ro_ingredient_groups', 'id', id)} /></Card>
    <Card className="p-4"><NamedList<Ingredient> title={t('ing.title')} rows={c.cat.ingredients} onSave={r => api.upsert('ro_ingredients', { ...r, restaurant_id: rid })} onDelete={id => api.remove('ro_ingredients', 'id', id)}
      extra={(r, set) => <Field label={t('ing.group')}><select className="input" value={r.group_id ?? ''} onChange={e => set({ ...r, group_id: e.target.value || null })}><option value="">—</option>{c.cat.groups.map(g => <option key={g.id} value={g.id}>{pick(g.names, lang)}</option>)}</select></Field>} /></Card></div>;
}
function Categories({ c }: { c: Cat }) { const { t, lang } = useI18n(); const rid = c.cat.restaurant!.id;
  return <Card className="p-4"><NamedList<Category> title={t('menu.category')} rows={c.cat.categories} onSave={r => api.upsert('ro_categories', { ...r, restaurant_id: rid })} onDelete={id => api.remove('ro_categories', 'id', id)}
    extra={(r, set) => <Field label={t('common.station')}><select className="input" value={r.default_station_id ?? ''} onChange={e => set({ ...r, default_station_id: e.target.value || null })}><option value="">—</option>{c.cat.stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>} /></Card>; void lang; }
function Extras({ c }: { c: Cat }) { const { t } = useI18n(); const rid = c.cat.restaurant!.id;
  return <Card className="p-4"><NamedList<Extra> title={t('menu.extras')} rows={c.cat.extras} onSave={r => api.upsert('ro_extras', { active: true, ...r, restaurant_id: rid })} onDelete={id => api.remove('ro_extras', 'id', id)} /></Card>; }
