import { Ban, Package, Undo2 } from 'lucide-react';
import { QtyStepper, api, Card, compareCode, EmptyState, haptic, pick, stockLevel, useI18n, useToast, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Produsele acestui bucătar, ca într-un tabel: codul, numele și câte porții mai sunt. Pe tabletă stau pe două coloane, în ordinea codurilor, rând cu rând. „S-a terminat” oprește un produs și la Casier, până îl pornește cineva din nou. */
export function StockScreen({ stationId, c }: { stationId: string; c: Cat }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const rows = c.cat.menu.filter(m => m.station_id === stationId && m.active).sort(compareCode).map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); return { m, s, lvl: s ? stockLevel(s) : 'ok' as const }; });
  return <div>
    {!rows.length && <EmptyState icon={<Package size={34} strokeWidth={1.8} />} title={t('empty.noDishes')} hint={t('empty.stockKitchen')} />}
    {rows.length > 0 && <Card className="tbl"><div className="tbl-two">{rows.map(({ m, s, lvl }) => <div key={m.id} className="tbl-row !min-h-[3.75rem]">
      <span className={`prod-code !text-xl ${s?.stopped ? 'opacity-50' : ''}`}>{m.code ?? '?'}</span>
      <div className={`row-name flex min-w-[6.5rem] flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 !text-xl ${s?.stopped ? 'opacity-50' : ''}`}><span>{pick(m.names, lang)}</span>{lvl !== 'ok' && !s?.stopped && <span className="chip chip-warn">{t(lvl === 'out' ? 'stock.out' : 'stock.low')}</span>}</div>
      {s?.tracked && <div className="stk-qty"><QtyStepper big value={s.qty} onDelta={d => api.stockAdd(m.id, d).then(c.refetch)} onSet={q => api.stockSet(m.id, q).then(c.refetch)} /></div>}
      <button className={`${s?.stopped ? 'btn-primary' : 'btn-soft'} stk-btn`} disabled={!s} onClick={() => { haptic.tap(); api.setStopped(m.id, !s!.stopped).then(c.refetch).catch(e => toast(e.message, 'warn')); }}>{s?.stopped ? <><Undo2 size={19} strokeWidth={2.1} /> {t('stock.back')}</> : <><Ban size={19} strokeWidth={2.1} /> {t('stock.stop')}</>}</button>
    </div>)}</div></Card>}
  </div>;
}
