import { Ban, Package, Undo2 } from 'lucide-react';
import { QtyStepper, api, Card, compareCode, EmptyState, haptic, pick, stockLevel, useI18n, useToast, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Produsele acestui bucătar, ca într-un tabel: codul, numele și câte porții mai sunt. „S-a terminat” oprește un produs și la Casier, până îl pornește cineva din nou. */
export function StockScreen({ stationId, c }: { stationId: string; c: Cat }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const rows = c.cat.menu.filter(m => m.station_id === stationId && m.active).sort(compareCode).map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); return { m, s, lvl: s ? stockLevel(s) : 'ok' as const }; });
  return <div>
    {!rows.length && <EmptyState icon={<Package size={34} strokeWidth={1.8} />} title={t('empty.noDishes')} hint={t('empty.stockKitchen')} />}
    {rows.length > 0 && <Card className="tbl">{rows.map(({ m, s, lvl }) => <div key={m.id} className="tbl-row !min-h-[4rem]">
      <span className={`prod-code !text-xl ${s?.stopped ? 'opacity-50' : ''}`}>{m.code ?? '?'}</span>
      <div className={`row-name min-w-[6.5rem] flex-1 !text-xl ${s?.stopped ? 'opacity-50' : ''}`}>{pick(m.names, lang)}{lvl !== 'ok' && !s?.stopped && <span className="chip chip-warn ml-2.5 align-middle">{t(lvl === 'out' ? 'stock.out' : 'stock.low')}</span>}</div>
      {s?.tracked && <div className="order-last w-full pb-1.5 pl-[3.35rem] sm:order-none sm:w-auto sm:p-0"><QtyStepper big value={s.qty} onDelta={d => api.stockAdd(m.id, d).then(c.refetch)} onSet={q => api.stockSet(m.id, q).then(c.refetch)} /></div>}
      <button className={`${s?.stopped ? 'btn-primary' : 'btn-soft'} !min-h-[48px] w-[8.75rem] shrink-0 !gap-1.5 !px-2 sm:w-[11.5rem]`} disabled={!s} onClick={() => { haptic.tap(); api.setStopped(m.id, !s!.stopped).then(c.refetch).catch(e => toast(e.message, 'warn')); }}>{s?.stopped ? <><Undo2 size={19} strokeWidth={2.1} /> {t('stock.back')}</> : <><Ban size={19} strokeWidth={2.1} /> {t('stock.stop')}</>}</button>
    </div>)}</Card>}
  </div>;
}
