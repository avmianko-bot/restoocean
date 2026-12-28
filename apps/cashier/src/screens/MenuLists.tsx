import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Icon, api, Card, Confirm, Modal, NamesForm, completeNames, pick, useI18n, useToast, type Category, type Extra, type Names, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
interface Named { id: string; names: Names }

/** Lucruri opționale, folosite rar: categoriile (butoanele de filtrare de la „Comandă nouă”) și extra-urile (ex. „ceapă în plus”). */
export function MenuLists({ c }: { c: Cat }) {
  const { t } = useI18n(); const rid = c.cat.restaurant!.id; const cats = c.cat.categories;
  // Ordinea nouă se numerotează 1, 2, 3… și se salvează dintr-o singură cerere (doar rândurile care s-au schimbat).
  async function move(id: string, dir: -1 | 1) {
    const list = [...cats]; const i = list.findIndex(x => x.id === id); const j = i + dir; if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    const rows = list.map((x, k) => ({ id: x.id, restaurant_id: rid, names: x.names, sort: k + 1, was: x.sort })).filter(x => x.was !== x.sort).map(({ was, ...x }) => x);
    if (rows.length) await api.upsertMany('ro_categories', rows);
  }
  return <div className="grid items-start gap-3 lg:grid-cols-2">
    <NamedList<Category> title={t('menu.categories')} hint={t('menu.orderHint')} rows={cats} onMove={move} onDelete={id => api.remove('ro_categories', 'id', id)}
      onSave={r => api.upsert('ro_categories', { ...r, restaurant_id: rid, ...(r.id ? {} : { sort: cats.reduce((m, x) => Math.max(m, x.sort), 0) + 1 }) })} />
    <NamedList<Extra> title={t('menu.extras')} hint={t('menu.extrasHint')} rows={c.cat.extras} onDelete={id => api.remove('ro_extras', 'id', id)} onSave={r => api.upsert('ro_extras', { active: true, ...r, restaurant_id: rid })} />
  </div>;
}

/** Listă de nume (traduse singure în celelalte limbi); o atingere pe nume îl editează. Cu `onMove`, rândurile au săgeți sus/jos. */
function NamedList<T extends Named>({ title, hint, rows, onSave, onDelete, onMove }: { title: string; hint: ReactNode; rows: T[]; onSave: (r: Partial<T> & { names: Names }) => Promise<unknown>; onDelete: (id: string) => Promise<void>; onMove?: (id: string, dir: -1 | 1) => Promise<void> }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const [edit, setEdit] = useState<T | null>(null); const [names, setNames] = useState<Partial<Names> | null>(null); const [del, setDel] = useState(false); const [busy, setBusy] = useState(false);
  const open = (r: T | null) => { setEdit(r); setNames(r?.names ?? {}); }; const close = () => { setNames(null); setEdit(null); setDel(false); };
  const run = async (f: () => Promise<unknown>) => { if (busy) return; setBusy(true); try { await f(); } catch (e: any) { setDel(false); toast(e.message, 'warn'); } finally { setBusy(false); } };
  const save = () => run(async () => {
    if (!Object.values(names ?? {}).some(v => v?.trim())) return;
    const full = await completeNames(names!, lang); await onSave({ ...(edit ?? {}), names: full.names } as Partial<T> & { names: Names }); close();
  });
  const arrow = (r: T, dir: -1 | 1, off: boolean) => <button className="btn-soft !min-h-[44px] !px-3" aria-label={t(dir < 0 ? 'menu.moveUp' : 'menu.moveDown')} title={t(dir < 0 ? 'menu.moveUp' : 'menu.moveDown')} disabled={busy || off} onClick={() => run(() => onMove!(r.id, dir))}>{dir < 0 ? <ChevronUp size={20} strokeWidth={2} /> : <ChevronDown size={20} strokeWidth={2} />}</button>;
  return <Card className="space-y-2 p-4">
    <div className="flex items-center justify-between gap-2"><div className="h2">{title}</div><button className="btn-primary" onClick={() => open(null)}><Icon n="plus" /> {t('common.add')}</button></div>
    <div className="text-sm text-ocean-ink2">{hint}</div>
    {rows.map((r, i) => <div key={r.id} className="flex items-center gap-2 rounded-xl p-1.5 surface">
      <button className="min-h-[44px] min-w-0 flex-1 truncate px-2 text-left text-base font-semibold" onClick={() => open(r)}>{pick(r.names, lang)}</button>
      {onMove && <>{arrow(r, -1, i === 0)}{arrow(r, 1, i === rows.length - 1)}</>}</div>)}
    {!rows.length && <div className="text-ocean-ink2">{t('common.none')}</div>}
    {names && <Modal title={edit ? pick(edit.names, lang) : title} onClose={close} footer={<div className="flex justify-between gap-2"><div>{edit && <button className="btn-danger" onClick={() => setDel(true)}><Icon n="trash" /> {t('common.delete')}</button>}</div>
        <div className="flex gap-2"><button className="btn-ghost" onClick={close}>{t('common.back')}</button><button className="btn-primary" disabled={busy} onClick={save}>{t('common.save')}</button></div></div>}><NamesForm compact autoFocus={!edit} value={names} onChange={setNames} onEnter={save} /></Modal>}
    {del && edit && <Confirm danger title={t('common.deleteAsk', { name: pick(edit.names, lang) })} text={t('common.deleteText')} yes={t('common.delete')} onClose={() => setDel(false)} onYes={() => run(async () => { await onDelete(edit.id); close(); })} />}
  </Card>;
}
