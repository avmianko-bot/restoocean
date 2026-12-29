import { api, Confirm, haptic, isOffline, Modal, numberCooks, PinGate, SalesScreen, useI18n, useToast, type Sale, type SalesView, type useCatalog } from '@ro/core';
import { FileDown, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useCookColor } from '../cookColors';
import { historyHtml, savePdf } from '../historyPdf';
type Cat = ReturnType<typeof useCatalog>;
/** Ce s-a vândut într-o perioadă: total (toți bucătarii) sau doar un bucătar; ce au gătit bucătarii șterși se vede separat. De aici, și numai de aici, istoricul se salvează ca PDF sau se șterge. */
export function HistoryScreen({ c }: { c: Cat }) {
  const { t, n: count, lang } = useI18n(); const toast = useToast(); const [who, setWho] = useState('all'); const cooks = numberCooks(c.cat.stations); const color = useCookColor();
  const [busy, setBusy] = useState(false); const [ask, setAsk] = useState<SalesView | null>(null);
  const known = new Set(cooks.map(k => k.id)); const mine = (r: Pick<Sale, 'station_id'>) => who === 'all' || (who === 'gone' ? !r.station_id || !known.has(r.station_id) : r.station_id === who);
  const cookName = (id: string | null) => cooks.find(k => k.id === id)?.name ?? t('stn.gone');
  /** `everyone`: chiar înainte de ștergere, PDF-ul are tot ce se șterge, nu doar bucătarul ales. */
  async function pdf(v: SalesView, everyone = false) {
    setBusy(true);
    try {
      const all = everyone || who === 'all'; const sold = await api.soldOrders(v.from, v.to); const items = sold.items.filter(i => all || mine(i)); const has = new Set(items.map(i => i.order_id));
      const cook = all ? undefined : who === 'gone' ? t('stn.gone') : cookName(who);
      const html = historyHtml({ restaurant: c.cat.restaurant?.name ?? '', period: v.period, cook, items, orders: sold.orders.filter(o => has.has(o.id)), menuById: c.menuById, labelById: c.labelById, cookName, lang, days: +v.to - +v.from > 26 * 3600e3 });
      if (await savePdf(html, [t('pdf.title'), v.period, cook].filter(Boolean).join(' - '))) toast(t('hist.pdfDone'), 'ok');
    } catch (e) { console.warn('pdf', e); toast(t(isOffline(e) ? 'common.noNet' : 'hist.pdfFail'), 'warn'); } finally { setBusy(false); }
  }
  async function clear(v: SalesView) {
    try { const n = await api.clearHistory(v.from, v.to); haptic.success(); toast(n ? count('hist.deleted', n) : t('hist.delNone'), n ? 'ok' : 'info'); setAsk(null); }
    catch (e: any) { toast(isOffline(e) ? t('common.noNet') : e.message, 'warn'); }
  }
  return <><SalesScreen c={c} title={t('nav.history')} only={who === 'all' ? undefined : mine}
    actions={v => <div className="flex flex-wrap gap-2"><button className="btn-soft !min-h-[40px]" disabled={busy} onClick={() => pdf(v)}><FileDown size={18} strokeWidth={2.1} /> {t('hist.pdf')}</button>
      <button className="btn-danger !min-h-[40px]" onClick={() => setAsk(v)}><Trash2 size={18} strokeWidth={2.1} /> {t('hist.del')}</button></div>}
    filter={rows => { const gone = rows.some(r => !r.station_id || !known.has(r.station_id)); return cooks.length < 2 && !gone ? null
      : <div className="flex flex-wrap gap-1.5">{[{ id: 'all', n: null, name: t('hist.total') }, ...cooks, ...(gone ? [{ id: 'gone', n: null, name: t('stn.gone') }] : [])].map(k => <button key={k.id} className={`cook-chip ${k.n == null ? '!pl-3' : 'ck'} ${who === k.id ? 'cook-chip-on' : ''}`} style={k.n == null ? undefined : color.style({ id: k.id, n: k.n })} aria-pressed={who === k.id} onClick={() => setWho(k.id)}>{k.n != null && <span className="cook-no">{k.n}</span>}<span className="min-w-0 truncate">{k.name}</span></button>)}</div>; }} />
    {ask && <PinGate frame={pad => <Modal title={t('hist.delAsk')} onClose={() => setAsk(null)}><div className="flex justify-center">{pad}</div></Modal>}>
      <Confirm title={t('hist.delAsk')} text={t('hist.delText')} yes={t('hist.del')} danger disabled={busy} onClose={() => setAsk(null)} onYes={() => clear(ask)}>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg p-3 font-semibold surface"><span>{ask.period} · {count('n.portions', ask.all)}</span><button className="btn-soft" disabled={busy} onClick={() => pdf(ask, true)}><FileDown size={18} strokeWidth={2.1} /> {t('hist.pdf')}</button></div></Confirm></PinGate>}
  </>;
}
