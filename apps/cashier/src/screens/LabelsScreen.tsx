import { Check, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { api, bareLabel, Card, cleanCode, compareCode, completeNames, Confirm, EmptyState, Field, haptic, LabelTag, LANG_FLAGS, LANGS, Modal, NamesForm, nextFreeCode, pick, updateNames, useI18n, useToast, type Label, type Names, type useCatalog } from '@ro/core';
import { EntryBar, type EntryBox } from './EntryBar';
type Cat = ReturnType<typeof useCatalog>;
const FIRST = 30;   // de aici pornesc codurile propuse, ca să nu se încurce cu cele ale produselor

/** O etichetă în amândouă felurile în care poate apărea pe un produs: cu minus și cu plus. */
const Both = ({ text }: { text: string }) => <span className="flex flex-wrap items-center gap-2"><LabelTag sign="-" text={text} /><LabelTag sign="+" text={text} /></span>;

/**
 * Etichetele care se pun pe un produs dintr-o comandă, fiecare cu codul ei: ce se poate scoate sau adăuga (ex. 30 = ceapă).
 * La „Comandă nouă” codul se scrie după cel al produsului, cu minus (12-30 = „FĂRĂ CEAPĂ”) sau cu plus (12+30 = „+ CEAPĂ”).
 */
export function LabelsScreen({ c }: { c: Cat }) {
  const { t, lang } = useI18n(); const [edit, setEdit] = useState<Label | null>(null);
  const labels = useMemo(() => c.cat.labels.filter(l => l.active).sort(compareCode), [c.cat.labels]);
  const sample = labels.find(l => l.code != null); const no = sample?.code ?? FIRST, name = sample ? pick(sample.names, lang) : t('label.sample');   // exemplul de sus, cu prima ta etichetă
  return <div className="space-y-4">
    <div className="head"><h1 className="h1">{t('nav.labels')}</h1></div>
    <AddLabel c={c} labels={labels} />
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-ocean-ink2">{t('label.hint')}<span className="flex items-center gap-2"><kbd className="kbd">12−{no}</kbd><LabelTag sign="-" text={name} /></span><span className="flex items-center gap-2"><kbd className="kbd">12+{no}</kbd><LabelTag sign="+" text={name} /></span></div>
    {labels.length > 0 && <Card className="tbl">{labels.map(l => <div key={l.id} className="tbl-row label-row">
      <span className={`prod-code ${l.code == null ? '!text-warnc' : ''}`}>{l.code ?? '?'}</span>
      <button className="row-name min-h-[2.5rem] break-words" title={l.code == null ? t('label.noCode') : undefined} onClick={() => setEdit(l)}>{pick(l.names, lang)}</button>
      <span className="label-both"><Both text={pick(l.names, lang)} /></span>
      <span className="label-more text-sm text-ocean-ink2">{l.code == null ? <b className="font-semibold text-warnc">{t('label.noCode')}</b> : LANGS.filter(x => x.id !== lang).map(x => <span key={x.id}>{LANG_FLAGS[x.id]} {l.names[x.id]}</span>)}</span>
      <button className="ico-btn prod-edit !h-9 !w-9" aria-label={t('common.edit')} title={t('common.edit')} onClick={() => setEdit(l)}><Pencil size={17} strokeWidth={2.1} /></button></div>)}</Card>}
    {!labels.length && <EmptyState icon={<Tag size={34} strokeWidth={1.8} />} title={t('label.empty')} hint={t('label.emptyHint')} />}
    {edit && <LabelEditor key={edit.id} c={c} l={edit} labels={labels} onClose={() => setEdit(null)} />}
  </div>;
}

/** Etichetă nouă, din două Enter: Cod (propus singur) → ce se scoate sau se adaugă (se traduce singur pentru bucătari). */
function AddLabel({ c, labels }: { c: Cat; labels: Label[] }) {
  type Box = 'code' | 'text';
  const { t, lang } = useI18n(); const toast = useToast();
  const [code, setCode] = useState(''); const [text, setText] = useState('');
  const [note, setNote] = useState<{ box: Box; text: string } | null>(null); const [busy, setBusy] = useState(false); const [added, setAdded] = useState<string | null>(null);
  const refs = { code: useRef<HTMLInputElement>(null), text: useRef<HTMLInputElement>(null) };
  const focus = (b: Box) => { refs[b].current?.focus(); refs[b].current?.select(); };
  const fail = (box: Box, msg: string) => { setNote({ box, text: msg }); haptic.warn(); focus(box); return false; };
  const auto = nextFreeCode(labels, FIRST); const n = code || auto; const owner = labels.find(l => l.code === n);
  const taken = owner ? t('menu.codeTaken', { code: n, name: pick(owner.names, lang) }) : null;
  const word = bareLabel(text);   // „fără ceapă” → „ceapă”: „fără” și „+” le pune aplicația
  const checkCode = () => (!n ? fail('code', t('menu.codeNeeded')) : !taken || fail('code', taken));
  async function add() {
    if (busy || !checkCode()) return; if (!word) return void fail('text', t('label.textNeeded'));
    setBusy(true); setNote(null);
    try {
      const { names, failed } = await completeNames({ [lang]: word }, lang); await api.saveLabel({ code: n, names }, c.cat.restaurant!.id);
      haptic.success(); setAdded(t('label.added', { code: n, name: word })); if (failed.length) toast(t('prod.untranslated', { name: word }), 'info');
      setCode(''); setText(''); focus('code');
    } catch (e: any) { if (/duplicate key/i.test(e.message)) fail('code', t('menu.codeTaken', { code: n, name: '…' })); else toast(e.message, 'warn'); } finally { setBusy(false); }
  }
  const errorOf = (box: Box, live: string | null = null) => (note?.box === box ? note.text : live);
  const boxes: EntryBox<Box>[] = [
    { id: 'code', width: 'w-[5.25rem] shrink-0 md:w-36', label: t('prod.code'), ref: refs.code, value: code, placeholder: auto, error: errorOf('code', code ? taken : null),
      onChange: r => { setCode(cleanCode(r)); setNote(null); }, onClear: () => setCode(''), onEnter: () => { if (checkCode()) focus('text'); } },
    { id: 'text', width: 'min-w-0 flex-1', words: true, label: t('label.text'), ref: refs.text, value: text, placeholder: t('label.ph'), sends: true, error: errorOf('text'),
      onChange: r => { setText(r.slice(0, 40)); setNote(null); }, onClear: () => setText(''), onEnter: add },
  ];
  const fresh = added && !text && !code;
  return <EntryBar boxes={boxes} busy={busy} on={!!fresh || !!word} line={at => fresh ? <span className="flex items-center gap-2 font-bold"><Check size={18} strokeWidth={2.8} className="shrink-0 text-ocean-700" />{added}</span>
      : word ? <Both text={word} /> : <span className="text-ocean-ink2">{at === 'text' ? t('prod.nameHint') : code || !auto ? t('prod.codeHint') : t('prod.codeAuto', { n: auto })}</span>}
    action={<button className="btn-primary btn-lg max-md:w-full md:!min-h-[60px]" disabled={busy} onClick={add}><Plus size={21} strokeWidth={2.4} /> {t('common.add')}</button>} />;
}

/** Codul, textul și traducerile unei etichete. Una veche, fără cod, îl primește gata scris pe următorul liber: e de ajuns un Enter. */
function LabelEditor({ c, l, labels, onClose }: { c: Cat; l: Label; labels: Label[]; onClose: () => void }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const [names, setNames] = useState<Partial<Names>>(l.names); const [code, setCode] = useState(() => l.code ?? nextFreeCode(labels, FIRST)); const [del, setDel] = useState(false); const [busy, setBusy] = useState(false);
  const owner = labels.find(x => x.code === code && x.id !== l.id);
  const badCode = !code ? t('menu.codeNeeded') : owner ? t('menu.codeTaken', { code, name: pick(owner.names, lang) }) : null; const problem = badCode ?? (!bareLabel(names[lang] ?? '') ? t('label.textNeeded') : null);
  async function save() {
    if (busy || problem) return; setBusy(true);
    try {
      const bare = Object.fromEntries(LANGS.map(x => [x.id, bareLabel(names[x.id] ?? '')])) as Names; const full = await updateNames(bare, lang, l.names); await api.saveLabel({ id: l.id, code, names: full.names }, c.cat.restaurant!.id);
      if (full.failed.length) toast(t('prod.untranslated', { name: bare[lang] }), 'info');
      onClose();
    } catch (e: any) { toast(/duplicate key/i.test(e.message) ? t('menu.codeTaken', { code, name: '…' }) : e.message, 'warn'); } finally { setBusy(false); }
  }
  return <><Modal title={t('nav.labels')} onClose={onClose} footer={<div className="flex flex-wrap items-center justify-between gap-2"><button className="btn-danger" onClick={() => setDel(true)}><Trash2 size={18} strokeWidth={2.1} /> {t('common.delete')}</button>
      <div className="flex flex-wrap gap-2"><button className="btn-ghost" onClick={onClose}>{t('common.back')}</button><button className="btn-primary" disabled={busy || !!problem} onClick={save}>{t('common.save')}</button></div></div>}>
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3"><div className="w-32"><Field label={t('prod.code')}><input className={`input !min-h-[52px] text-center !text-2xl !font-extrabold ${badCode ? 'entry-bad' : ''}`} autoFocus onFocus={e => e.currentTarget.select()} autoComplete="off" spellCheck={false} aria-invalid={!!badCode} value={code}
          onChange={e => setCode(cleanCode(e.target.value))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }} /></Field></div>
        <div className="flex min-h-[52px] min-w-[8rem] flex-1 items-center">{problem ? <span className="font-semibold text-bad" role="alert">{problem}</span> : <Both text={bareLabel(names[lang] ?? '')} />}</div></div>
      <div><div className="label">{t('label.text')}</div><NamesForm compact value={names} onChange={setNames} onEnter={save} /></div>
    </div>
  </Modal>
    {del && <Confirm danger title={t('common.deleteAsk', { name: pick(l.names, lang) })} text={t('label.deleteText')} yes={t('common.delete')} onClose={() => setDel(false)}
      onYes={() => api.deleteLabel(l.id).then(() => { toast(t('label.deleted', { name: pick(l.names, lang) }), 'ok'); onClose(); }).catch(e => { setDel(false); toast(e.message, 'warn'); })} />}</>;
}
