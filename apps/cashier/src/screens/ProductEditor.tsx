import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Icon, api, Confirm, Field, Modal, NamesForm, Photo, LANGS, completeNames, digitsOnly, pick, uploadMenuPhoto, useI18n, useToast, type Cook, type MenuItem, type Names, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;

/** Un produs existent: nume, cod, stoc și (dacă sunt mai mulți) bucătarul. Poza, categoria, timpul și pragul de anunț stau sub „Mai multe opțiuni”. */
export function ProductEditor({ c, m, cooks, focusQty, onClose }: { c: Cat; m: MenuItem; cooks: Cook[]; /** deschis din „Nu se numără”: cursorul stă direct la stoc */ focusQty?: boolean; onClose: () => void }) {
  const { t, lang } = useI18n(); const toast = useToast(); const rid = c.cat.restaurant!.id;
  const [s] = useState(() => c.cat.stock.find(x => x.menu_item_id === m.id)); const hadQty = s?.tracked ? String(s.qty) : '';   // stocul de la deschidere: dacă nu-l schimbi, nu se rescrie (între timp poate a scăzut la „Gata”)
  const [names, setNames] = useState<Partial<Names>>(m.names); const [code, setCode] = useState(m.code == null ? '' : String(m.code)); const [qty, setQty] = useState(hadQty);
  const [cook, setCook] = useState(m.station_id); const [category, setCategory] = useState(m.category_id); const [mins, setMins] = useState(Math.round(m.prep_seconds / 60)); const [low, setLow] = useState(s?.low_threshold ?? 5);
  const [file, setFile] = useState<Blob | null>(null); const [preview, setPreview] = useState<string | null>(null);
  const [more, setMore] = useState(false); const [del, setDel] = useState(false); const [busy, setBusy] = useState(false);
  async function pickPhoto(src: 'camera' | 'gallery') {
    try {
      if (Capacitor.isNativePlatform()) {
        const p = await Camera.getPhoto({ quality: 85, resultType: CameraResultType.Uri, source: src === 'camera' ? CameraSource.Camera : CameraSource.Photos, width: 1280 });
        const b = await (await fetch(p.webPath!)).blob(); setFile(b); setPreview(p.webPath!);
      } else { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => { const f = i.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }; i.click(); }
    } catch { /* utilizatorul a anulat */ }
  }
  const n = +code; const owner = c.cat.menu.find(x => x.code === n && x.id !== m.id);
  const badCode = !n ? t('menu.codeNeeded') : owner ? t('menu.codeTaken', { code: n, name: pick(owner.names, lang) }) : null; const problem = badCode ?? (!names[lang]?.trim() ? t('menu.nameNeeded') : null);
  async function save() {
    if (busy || problem) return; setBusy(true);
    try {
      const renamed = names[lang]!.trim() !== m.names[lang]?.trim();   // nume nou: celelalte limbi, neatinse, se traduc din nou, ca bucătarul să nu vadă numele vechi
      const full = await completeNames(names, lang, renamed ? LANGS.map(l => l.id).filter(l => l !== lang && names[l] === m.names[l]) : []);
      const photo_path = file ? await uploadMenuPhoto(rid, m.id, file) : m.photo_path;
      await api.saveProduct({ ...m, names: full.names, code: n, station_id: cook, category_id: category, prep_seconds: Math.max(1, mins || 1) * 60, photo_path },
        { ...(qty !== hadQty ? { qty: qty ? +qty : null } : {}), ...(low !== (s?.low_threshold ?? 5) ? { low_threshold: low } : {}) }, rid);
      if (full.failed.length) toast(t('prod.untranslated', { name: names[lang]!.trim() }), 'info');
      onClose();
    } catch (e: any) { toast(/code_uniq|duplicate key/i.test(e.message) ? t('menu.codeTaken', { code: n, name: '…' }) : e.message, 'warn'); } finally { setBusy(false); }
  }
  const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } };
  return <><Modal title={pick(m.names, lang)} onClose={onClose} footer={<div className="flex flex-wrap items-center justify-between gap-2"><button className="btn-danger" onClick={() => setDel(true)}><Icon n="trash" /> {t('common.delete')}</button>
      <div className="flex flex-wrap gap-2"><button className="btn-ghost" onClick={onClose}>{t('common.back')}</button><button className="btn-primary" disabled={busy || !!problem} onClick={save}>{t('common.save')}</button></div></div>}>
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3" onKeyDown={enter}>
        <div className="w-32"><Field label={t('prod.code')}><input className={`input text-center !text-2xl font-extrabold ${badCode ? 'entry-bad' : ''}`} inputMode="numeric" aria-invalid={!!badCode} value={code} onChange={e => setCode(digitsOnly(e.target.value))} /></Field></div>
        <div className="w-40"><Field label={t('prod.qty')}><input className="input text-center !text-2xl font-extrabold" inputMode="numeric" placeholder="—" autoFocus={focusQty} value={qty} onChange={e => setQty(e.target.value.replace(/\D/g, '').slice(0, 5))} /></Field></div>
        <div className="min-w-[8rem] flex-1 pb-3 text-sm text-ocean-ink2">{problem ? <span className="font-semibold text-bad" role="alert">{problem}</span> : t('prod.qtyHint')}</div></div>
      <NamesForm compact value={names} onChange={setNames} onEnter={save} />
      {cooks.length > 1 && <div><div className="label">{t('menu.target')}</div><div className="flex flex-wrap gap-1.5">{cooks.map(k => <button key={k.id} className={`cook-chip ${cook === k.id ? 'cook-chip-on' : ''}`} aria-pressed={cook === k.id} onClick={() => setCook(k.id)}><span className="cook-no">{k.n}</span><span className="min-w-0 truncate">{k.name}</span></button>)}</div></div>}
      <div><button className="flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 text-left font-semibold surface" onClick={() => setMore(o => !o)} aria-expanded={more}>{t('menu.moreOptions')}<ChevronDown size={18} strokeWidth={2} className={`transition-transform ${more ? 'rotate-180' : ''}`} /></button>
        {more && <div className="card-in mt-3 space-y-4">
          <div className="flex items-center gap-3">{preview ? <img src={preview} className="h-24 w-24 shrink-0 rounded-2xl object-cover" /> : <Photo path={m.photo_path} className="h-24 w-24 shrink-0 rounded-2xl" />}
            <div className="flex min-w-0 flex-1 flex-col gap-2">{Capacitor.isNativePlatform() && <button className="btn-soft" onClick={() => pickPhoto('camera')}><Icon n="camera" /> {t('menu.takePhoto')}</button>}<button className="btn-soft" onClick={() => pickPhoto('gallery')}><Icon n="image" /> {t('menu.photo')}</button></div></div>
          {c.cat.categories.length > 0 && <Field label={t('menu.category')}><select className="input" value={category ?? ''} onChange={e => setCategory(e.target.value || null)}><option value="">—</option>{c.cat.categories.map(k => <option key={k.id} value={k.id}>{pick(k.names, lang)}</option>)}</select></Field>}
          <div className="flex flex-wrap gap-3"><div className="min-w-[10rem] flex-1"><Field label={t('menu.prep')}><input className="input" type="number" min={1} value={mins || ''} onChange={e => setMins(+e.target.value)} /></Field></div>
            <div className="min-w-[10rem] flex-1"><Field label={t('prod.warnAt')}><input className="input" type="number" min={0} value={low} onChange={e => setLow(Math.max(0, Math.round(+e.target.value || 0)))} /></Field></div></div></div>}</div>
    </div>
  </Modal>
    {del && <Confirm danger title={t('common.deleteAsk', { name: pick(m.names, lang) })} text={t('prod.deleteText')} yes={t('common.delete')} onClose={() => setDel(false)}
      onYes={() => api.deleteProduct(m.id).then(() => { toast(t('prod.deleted', { name: pick(m.names, lang) }), 'ok'); onClose(); }).catch(e => { setDel(false); toast(e.message, 'warn'); })} />}</>;
}
