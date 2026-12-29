import { useState } from 'react';
import { PackageCheck, Undo2 } from 'lucide-react';
import { api, compareCode, haptic, keepFocus, pick, useI18n, useServerNow, useToast, workDay, type useCatalog } from '@ro/core';

const LATER = 'ro-back-later';   // ziua în care s-a răspuns „Încă nu”
/**
 * Produsele oprite cu „S-a terminat” în altă zi: dimineața Casierul întreabă dacă le ai din nou. O apăsare pe un produs îl pornește pe el, butonul pe toate.
 * „Încă nu” le lasă oprite și întreabă iar a doua zi. E o bară, nu o fereastră, ca să se poată scrie comenzi și cu ea pe ecran.
 */
export function BackBar({ c }: { c: ReturnType<typeof useCatalog> }) {
  const { t, lang } = useI18n(); const toast = useToast(); const day = workDay(useServerNow(30000)); const [later, setLater] = useState(() => localStorage.getItem(LATER)); const [busy, setBusy] = useState(false);
  const off = c.cat.stock.filter(s => s.stopped && +new Date(s.updated_at) < day).flatMap(s => c.menuById.get(s.menu_item_id) ?? []).filter(m => m.active).sort(compareCode); if (!off.length || later === String(day)) return null;
  const many = off.length > 1; const start = async (ids: string[]) => { haptic.tap(); setBusy(true); try { await api.startAgain(ids); await c.refetch(); } catch (e: any) { toast(e.message, 'warn'); } finally { setBusy(false); } };
  return <div data-back className="toast toast-in mx-3 mt-3 shrink-0 flex-wrap !gap-x-3.5 !gap-y-2 !p-2.5 !pl-4" role="status" onMouseDown={keepFocus}>
    <PackageCheck size={22} strokeWidth={2} className="shrink-0 text-ocean-700" />
    <span className="min-w-[11rem] flex-1 leading-tight"><b className="block text-lg">{!many && <><span className="text-ocean-700">{off[0].code}</span> <span className="cond">{pick(off[0].names, lang)}</span> · </>}{t(many ? 'back.ask' : 'back.askOne')}</b><span className="block text-sm text-ocean-ink2">{t(many ? 'back.hint' : 'back.hintOne')}</span></span>
    {many && <div className="back-list">{off.map(m => <button key={m.id} className="back-it" disabled={busy} title={t('stock.back')} onClick={() => start([m.id])}><Undo2 size={16} strokeWidth={2.3} className="shrink-0 text-ocean-700" />{m.code && <b className="text-ocean-700">{m.code}</b>}<span className="min-w-0 truncate">{pick(m.names, lang)}</span></button>)}</div>}
    <div className="flex shrink-0 gap-2"><button className="btn-primary" disabled={busy} onClick={() => start(off.map(m => m.id))}>{t(many ? 'back.all' : 'back.one')}</button>
      <button className="btn-soft !bg-panel" onClick={() => { localStorage.setItem(LATER, String(day)); setLater(String(day)); }}>{t('back.no')}</button></div>
  </div>;
}
