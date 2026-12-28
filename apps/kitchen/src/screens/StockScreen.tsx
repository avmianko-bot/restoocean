import { Ban, Undo2 } from 'lucide-react';
import { Icon, QtyStepper, api, Card, compareCode, EmptyState, haptic, pick, stockLevel, useI18n, useToast, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Produsele acestui bucătar, cu codul lor și câte porții mai sunt. „S-a terminat” oprește un produs și la Casier, până îl pornește cineva din nou. */
export function StockScreen({ stationId, c }: { stationId: string; c: Cat }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const rows = c.cat.menu.filter(m => m.station_id === stationId && m.active).sort(compareCode).map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); return { m, s, lvl: s ? stockLevel(s) : 'ok' as const }; });
  return <div className="space-y-3"><div className="h1">{t('nav.stock')}</div>
    {!rows.length && <EmptyState icon={<Icon n="box" size={38} />} title={t('empty.noDishes')} hint={t('empty.stockKitchen')} />}
    {rows.map(({ m, s, lvl }) => <Card key={m.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 p-3 ${s?.stopped ? 'st-off' : ''}`}>
      <span className="prod-code">{m.code ?? '?'}</span>
      <div className="min-w-[8rem] flex-1"><div className="text-lg font-bold leading-tight">{pick(m.names, lang)}</div>{lvl !== 'ok' && !s?.stopped && <span className="chip chip-warn mt-1">{t(lvl === 'out' ? 'stock.out' : 'stock.low')}</span>}</div>
      <div className="ml-auto">{s?.tracked ? <QtyStepper big value={s.qty} onDelta={d => api.stockAdd(m.id, d).then(c.refetch)} onSet={q => api.stockSet(m.id, q).then(c.refetch)} /> : null}</div>
      <button className={`${s?.stopped ? 'btn-ok' : 'btn-ghost'} !min-h-[52px] shrink-0 !px-5`} disabled={!s} onClick={() => { haptic.tap(); api.setStopped(m.id, !s!.stopped).then(c.refetch).catch(e => toast(e.message, 'warn')); }}>{s?.stopped ? <><Undo2 size={20} strokeWidth={1.9} /> {t('stock.back')}</> : <><Ban size={20} strokeWidth={1.9} /> {t('stock.stop')}</>}</button>
    </Card>)}
  </div>;
}
