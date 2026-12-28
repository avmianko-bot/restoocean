import { DatabaseBackup, FileDown, FileUp, Undo2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Icon, api, asCopy, Card, Confirm, downloadCopy, EmptyState, haptic, localCopy, makeCopy, restoreCopy, saveCopy, useI18n, useLive, useToast, type Copy, type CopyCount, type Device, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Ce se reface: o copie de pe server (conținutul se ia abia când apeși) sau una care e deja aici (de pe calculator ori dintr-un fișier). */
interface Pick { at: string; count: CopyCount; load: () => Promise<Copy> }

/** Copia de siguranță (Setări): se face singură; „Refă totul” pune la loc produsele, etichetele, bucătarii și setările dintr-o copie. */
export function Backups({ c, device }: { c: Cat; device: Device }) {
  const { t, lang } = useI18n(); const toast = useToast(); const [ask, setAsk] = useState<Pick | null>(null); const [busy, setBusy] = useState(false); const file = useRef<HTMLInputElement>(null);
  const list = useLive(['ro_backups'], () => api.copies()); const mine = localCopy(); const ready = !!c.cat.restaurant;
  const when = (iso: string) => new Date(iso).toLocaleString(lang === 'sk' ? 'sk-SK' : lang === 'ro' ? 'ro-RO' : 'zh-CN', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const count = (n: CopyCount) => t('bk.count', { p: n.products, l: n.labels, c: n.cooks });
  const fail = (e: any) => toast(e.message, 'warn');
  async function make() { setBusy(true); try { await saveCopy(device, makeCopy(c.cat, 'hand')); haptic.success(); toast(t('bk.done'), 'ok'); } catch (e) { fail(e); } finally { setBusy(false); } }
  async function open(f: File | undefined) {
    if (!f) return; const x = await f.text().then(s => asCopy(JSON.parse(s))).catch(() => null);
    if (x) setAsk({ at: x.at, count: x.count, load: async () => x }); else toast(t('bk.badFile'), 'warn');
  }
  async function restore(p: Pick) {
    let copy: Copy; try { copy = await p.load(); } catch (e) { return fail(e); }
    try { const n = await restoreCopy(copy, c.cat, device); haptic.success(); toast(`${t('bk.restored')} ${count(n)}`, 'ok', { ms: 15000 }); setAsk(null); } catch (e) { console.warn('refacere', e); toast(t('bk.failed'), 'warn'); }
    c.refetch();
  }
  const row = (key: string, p: Pick, note: string) => <Card key={key} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3"><DatabaseBackup size={22} strokeWidth={1.75} className="shrink-0 text-ocean-ink2" />
    <span className="min-w-[11rem] flex-1"><b className="block">{when(p.at)} <span className="font-normal text-ocean-ink2">· {note}</span></b><span className="block text-sm text-ocean-ink2">{count(p.count)}</span></span>
    <button className="btn-soft shrink-0" disabled={!ready} onClick={() => setAsk(p)}><Undo2 size={18} strokeWidth={1.9} /> {t('bk.restore')}</button></Card>;
  const rows = list.data ?? []; const onlyHere = mine && list.data && !rows.some(r => Math.abs(+new Date(r.created_at) - +new Date(mine.at)) < 60000);
  return <>
    <div className="text-ocean-ink2">{t('bk.hint')}</div>
    <div className="flex flex-wrap gap-2">
      <button className="btn-primary" disabled={busy || !ready} onClick={make}><DatabaseBackup size={18} strokeWidth={1.75} /> {t('bk.now')}</button>
      <button className="btn-ghost" disabled={!ready} onClick={() => downloadCopy(makeCopy(c.cat, 'hand'))}><FileDown size={18} strokeWidth={1.75} /> {t('bk.toFile')}</button>
      <button className="btn-ghost" disabled={!ready} onClick={() => file.current?.click()}><FileUp size={18} strokeWidth={1.75} /> {t('bk.fromFile')}</button>
      <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={e => { open(e.target.files?.[0]); e.target.value = ''; }} /></div>
    <div className="space-y-2">{onlyHere && row('local', { at: mine.at, count: mine.count, load: async () => mine }, t('bk.local'))}
      {rows.map(r => row(r.id, { at: r.created_at, count: r.count, load: () => api.copy(r.id) }, t(`bk.${r.why}`)))}</div>
    {list.data && !rows.length && !onlyHere && <EmptyState icon={<Icon n="archive" size={38} />} title={t('bk.none')} hint={t('bk.noneHint')} />}
    {ask && <Confirm title={t('bk.ask', { at: when(ask.at) })} text={t('bk.askText')} yes={t('bk.restore')} onClose={() => setAsk(null)} onYes={() => restore(ask)}><div className="rounded-xl p-3 font-semibold surface">{count(ask.count)}</div><div className="text-sm text-ocean-ink2">{t('bk.askCooks')}</div></Confirm>}
  </>;
}
