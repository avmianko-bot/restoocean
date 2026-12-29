import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, Card, Confirm, Modal, NamesForm, pick, updateNames, useI18n, useToast, type Category, type Names, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
const NO_NAMES: Names = { ro: '', sk: '', 'zh-CN': '' };

/** Categoriile: butoanele de filtrare de la „Comandă nouă”. Sunt opționale. O atingere pe nume îl schimbă, săgețile mută rândul. */
export function CategoryList({ c }: { c: Cat }) {
  const { t, lang } = useI18n(); const toast = useToast(); const rid = c.cat.restaurant!.id; const cats = c.cat.categories;
  const [edit, setEdit] = useState<Category | null>(null); const [names, setNames] = useState<Partial<Names> | null>(null); const [del, setDel] = useState(false); const [busy, setBusy] = useState(false);
  const open = (r: Category | null) => { setEdit(r); setNames(r?.names ?? {}); }; const close = () => { setNames(null); setEdit(null); setDel(false); };
  const run = async (f: () => Promise<unknown>) => { if (busy) return; setBusy(true); try { await f(); } catch (e: any) { setDel(false); toast(e.message, 'warn'); } finally { setBusy(false); } };
  const save = () => run(async () => {
    if (!Object.values(names ?? {}).some(v => v?.trim())) return;
    const full = await updateNames(names!, lang, edit?.names ?? NO_NAMES);
    await api.upsert('ro_categories', { ...(edit ?? { sort: cats.reduce((m, x) => Math.max(m, x.sort), 0) + 1 }), names: full.names, restaurant_id: rid }); close();
  });
  /** Ordinea nouă se numerotează 1, 2, 3… și se salvează dintr-o singură cerere (doar rândurile care s-au schimbat). */
  const move = (i: number, dir: -1 | 1) => run(async () => {
    const list = [...cats]; [list[i], list[i + dir]] = [list[i + dir], list[i]];
    const rows = list.map((x, k) => ({ id: x.id, restaurant_id: rid, names: x.names, sort: k + 1, was: x.sort })).filter(x => x.was !== x.sort).map(({ was, ...x }) => x);
    if (rows.length) await api.upsertMany('ro_categories', rows);
  });
  const arrow = (i: number, dir: -1 | 1) => { const label = t(dir < 0 ? 'menu.moveUp' : 'menu.moveDown'); return <button className="ico-btn" aria-label={label} title={label} disabled={busy || !cats[i + dir]} onClick={() => move(i, dir)}>{dir < 0 ? <ChevronUp size={21} strokeWidth={2.2} /> : <ChevronDown size={21} strokeWidth={2.2} />}</button>; };
  return <Card className="tbl max-w-3xl">
    <div className="flex items-center justify-between gap-4 border-b border-line px-3.5 py-2.5"><div className="leading-snug text-ocean-ink2">{t('menu.orderHint')}</div><button className="btn-primary shrink-0" onClick={() => open(null)}><Plus size={19} strokeWidth={2.4} /> {t('common.add')}</button></div>
    {cats.map((r, i) => <div key={r.id} className="tbl-row !flex-nowrap !gap-1 !pr-2">
      <button className="min-h-[2.75rem] min-w-0 flex-1 truncate text-left text-lg font-semibold" onClick={() => open(r)}>{pick(r.names, lang)}</button>{arrow(i, -1)}{arrow(i, 1)}</div>)}
    {!cats.length && <div className="px-3.5 py-5 text-ocean-ink2">{t('common.none')}</div>}
    {names && <Modal title={edit ? pick(edit.names, lang) : t('menu.category')} onClose={close} footer={<div className="flex justify-between gap-2"><div>{edit && <button className="btn-danger" onClick={() => setDel(true)}><Trash2 size={18} strokeWidth={2.1} /> {t('common.delete')}</button>}</div>
        <div className="flex gap-2"><button className="btn-ghost" onClick={close}>{t('common.back')}</button><button className="btn-primary" disabled={busy} onClick={save}>{t('common.save')}</button></div></div>}><NamesForm compact autoFocus={!edit} value={names} onChange={setNames} onEnter={save} /></Modal>}
    {del && edit && <Confirm danger title={t('common.deleteAsk', { name: pick(edit.names, lang) })} text={t('common.deleteText')} yes={t('common.delete')} onClose={() => setDel(false)} onYes={() => run(async () => { await api.remove('ro_categories', 'id', edit.id); close(); })} />}
  </Card>;
}
