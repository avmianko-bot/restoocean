import { Icon, QtyStepper, api, Card, EmptyState, Photo, pick, stockLevel, useI18n, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Produsele acestui bucătar, cu codul lor și câte porții mai sunt. */
export function StockScreen({ stationId, c }: { stationId: string; c: Cat }) {
  const { t, lang } = useI18n();
  const rows = c.cat.menu.filter(m => m.station_id === stationId && m.active).sort((a, b) => (a.code ?? 1e9) - (b.code ?? 1e9)).map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); return { m, s, lvl: s ? stockLevel(s) : 'ok' as const }; });
  return <div className="space-y-3"><div className="h1">{t('nav.stock')}</div>
    {!rows.length && <EmptyState icon={<Icon n="box" size={38} />} title={t('empty.noDishes')} hint={t('empty.stockKitchen')} />}
    {rows.map(({ m, s, lvl }) => <Card key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
      <span className="prod-code">{m.code ?? '?'}</span>
      {m.photo_path && <Photo path={m.photo_path} className="h-14 w-14 shrink-0 rounded-xl" />}
      <div className="min-w-[8rem] flex-1"><div className="text-lg font-bold leading-tight">{pick(m.names, lang)}</div>{lvl !== 'ok' && <span className="chip chip-warn mt-1">{t(lvl === 'out' ? 'stock.out' : 'stock.low')}</span>}</div>
      <div className="ml-auto">{s?.tracked ? <QtyStepper big value={s.qty} onDelta={d => api.stockAdd(m.id, d).then(c.refetch)} onSet={q => api.stockSet(m.id, q).then(c.refetch)} /> : <span className="text-ocean-ink2">{t('prod.notCounted')}</span>}</div>
    </Card>)}
  </div>;
}
