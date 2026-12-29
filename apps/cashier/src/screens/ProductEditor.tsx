import { ChevronDown, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, cleanCode, Confirm, Field, Modal, NamesForm, NO_OWN_TIME, ownTime, pick, updateNames, useI18n, useToast, type Cook, type MenuItem, type Names, type useCatalog } from '@ro/core';
import { useCookColor } from '../cookColors';
type Cat = ReturnType<typeof useCatalog>;

/** Un produs existent: nume, cod, stoc și (dacă sunt mai mulți) bucătarul. Categoria, timpul și pragul de anunț stau sub „Mai multe opțiuni”. */
export function ProductEditor({ c, m, cooks, focusQty, onClose }: { c: Cat; m: MenuItem; cooks: Cook[]; /** deschis din „Nu se numără”: cursorul stă direct la stoc */ focusQty?: boolean; onClose: () => void }) {
  const { t, lang } = useI18n(); const toast = useToast(); const color = useCookColor(); const rid = c.cat.restaurant!.id;
  const [s] = useState(() => c.cat.stock.find(x => x.menu_item_id === m.id)); const hadQty = s?.tracked ? String(s.qty) : '';   // stocul de la deschidere: dacă nu-l schimbi, nu se rescrie (între timp poate a scăzut la „Gata”)
  const [names, setNames] = useState<Partial<Names>>(m.names); const [code, setCode] = useState(m.code ?? ''); const [qty, setQty] = useState(hadQty);
  const [cook, setCook] = useState(m.station_id); const [category, setCategory] = useState(m.category_id); const [mins, setMins] = useState(m.prep_seconds === NO_OWN_TIME ? 0 : Math.round(m.prep_seconds / 60)); /* 0 = ca la toate comenzile */ const [low, setLow] = useState(s?.low_threshold ?? 5);
  const [more, setMore] = useState(false); const [del, setDel] = useState(false); const [busy, setBusy] = useState(false);
  const owner = c.cat.menu.find(x => x.code === code && x.id !== m.id);
  const badCode = !code ? t('menu.codeNeeded') : owner ? t('menu.codeTaken', { code, name: pick(owner.names, lang) }) : null; const problem = badCode ?? (!names[lang]?.trim() ? t('menu.nameNeeded') : null);
  async function save() {
    if (busy || problem) return; setBusy(true);
    try {
      const full = await updateNames(names, lang, m.names);
      await api.saveProduct({ ...m, names: full.names, code, station_id: cook, category_id: category, prep_seconds: mins > 0 ? ownTime(mins) : NO_OWN_TIME },
        { ...(qty !== hadQty ? { qty: qty ? +qty : null } : {}), ...(low !== (s?.low_threshold ?? 5) ? { low_threshold: low } : {}) }, rid);
      if (full.failed.length) toast(t('prod.untranslated', { name: names[lang]!.trim() }), 'info');
      onClose();
    } catch (e: any) { toast(/duplicate key/i.test(e.message) ? t('menu.codeTaken', { code, name: '…' }) : e.message, 'warn'); } finally { setBusy(false); }
  }
  const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } };
  return <><Modal title={pick(m.names, lang)} onClose={onClose} footer={<div className="flex flex-wrap items-center justify-between gap-2"><button className="btn-danger" onClick={() => setDel(true)}><Trash2 size={18} strokeWidth={2.1} /> {t('common.delete')}</button>
      <div className="flex flex-wrap gap-2"><button className="btn-ghost" onClick={onClose}>{t('common.back')}</button><button className="btn-primary" disabled={busy || !!problem} onClick={save}>{t('common.save')}</button></div></div>}>
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3" onKeyDown={enter}>
        <div className="w-32"><Field label={t('prod.code')}><input className={`input !min-h-[52px] text-center !text-2xl !font-extrabold ${badCode ? 'entry-bad' : ''}`} autoComplete="off" spellCheck={false} aria-invalid={!!badCode} value={code} onChange={e => setCode(cleanCode(e.target.value))} /></Field></div>
        <div className="w-40"><Field label={t('prod.qty')}><input className="input !min-h-[52px] text-center !text-2xl !font-extrabold" inputMode="numeric" placeholder="—" autoFocus={focusQty} value={qty} onChange={e => setQty(e.target.value.replace(/\D/g, '').slice(0, 5))} /></Field></div>
        <div className="flex min-h-[52px] min-w-[8rem] flex-1 items-center leading-snug text-ocean-ink2">{problem ? <span className="font-semibold text-bad" role="alert">{problem}</span> : t('prod.qtyHint')}</div></div>
      <NamesForm compact value={names} onChange={setNames} onEnter={save} />
      {cooks.length > 1 && <div><div className="label">{t('menu.target')}</div><div className="flex flex-wrap gap-1.5">{cooks.map(k => <button key={k.id} className={`cook-chip ck ${cook === k.id ? 'cook-chip-on' : ''}`} style={color.style(k)} aria-pressed={cook === k.id} onClick={() => setCook(k.id)}><span className="cook-no">{k.n}</span><span className="min-w-0 truncate">{k.name}</span></button>)}</div></div>}
      <div><button className="flex min-h-[44px] w-full items-center justify-between rounded-lg px-3.5 text-left font-semibold surface" onClick={() => setMore(o => !o)} aria-expanded={more}>{t('menu.moreOptions')}<ChevronDown size={18} strokeWidth={2} className={`transition-transform ${more ? 'rotate-180' : ''}`} /></button>
        {more && <div className="card-in mt-4 space-y-4">
          {c.cat.categories.length > 0 && <Field label={t('menu.category')}><select className="input" value={category ?? ''} onChange={e => setCategory(e.target.value || null)}><option value="">—</option>{c.cat.categories.map(k => <option key={k.id} value={k.id}>{pick(k.names, lang)}</option>)}</select></Field>}
          <div className="flex flex-wrap gap-3"><div className="min-w-[10rem] flex-1"><Field label={t('menu.prep')}><input className="input" type="number" min={1} placeholder={String(c.cat.restaurant?.late_minutes ?? 20)} value={mins || ''} onChange={e => setMins(Math.max(0, Math.round(+e.target.value || 0)))} /></Field></div>
            <div className="min-w-[10rem] flex-1"><Field label={t('prod.warnAt')}><input className="input" type="number" min={0} value={low} onChange={e => setLow(Math.max(0, Math.round(+e.target.value || 0)))} /></Field></div></div></div>}</div>
    </div>
  </Modal>
    {del && <Confirm danger title={t('common.deleteAsk', { name: pick(m.names, lang) })} text={t('prod.deleteText')} yes={t('common.delete')} onClose={() => setDel(false)}
      onYes={() => api.deleteProduct(m.id).then(() => { toast(t('prod.deleted', { name: pick(m.names, lang) }), 'ok'); onClose(); }).catch(e => { setDel(false); toast(e.message, 'warn'); })} />}</>;
}
