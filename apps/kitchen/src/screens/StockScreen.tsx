import { Icon, QtyStepper, api, Card, EmptyState, Photo, pick, rawForStation, rawLevel, stockLevel, useI18n, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
export function StockScreen({ stationId, c }: { stationId: string; c: Cat }) {
  const { t, lang } = useI18n();
  const rows = c.cat.menu.filter(m => m.station_id === stationId && m.active);
  const raw = rawForStation(c.cat.stockItems, c.cat.itemStock, c.cat.menu, stationId);
  const lvls = [...rows.map(m => { const x = c.cat.stock.find(z => z.menu_item_id === m.id); return x ? stockLevel(x) : 'ok'; }), ...raw.map(rawLevel)]; const nLow = lvls.filter(x => x === 'low').length, nOut = lvls.filter(x => x === 'out').length;
  const chip = (lvl: string) => <span className={`chip ${lvl === 'ok' ? 'chip-ok' : 'chip-warn'}`}>{lvl === 'out' ? t('stock.out') : lvl === 'low' ? t('stock.low') : <Icon n="check" />}</span>;
  return <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><div className="h1">{t('nav.stock')}</div><div className="flex gap-2"><span className="chip chip-warn">{t('stock.low')}: {nLow}</span><span className="chip chip-warn">{t('stock.out')}: {nOut}</span></div></div>
    {rows.length === 0 && <EmptyState icon={<Icon n="box" size={38} />} title={t('common.none')} hint={t('empty.stockKitchen')} />}
    {rows.map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); const lvl = s ? stockLevel(s) : 'ok';
      return <Card key={m.id} className="flex items-center gap-4 p-3">
        <Photo path={m.photo_path} className="h-16 w-16 rounded-xl" />
        <div className="min-w-0 flex-1"><div className="text-lg font-bold">{pick(m.names, lang)}</div>{chip(lvl)}</div>
        {s && <QtyStepper big value={s.qty} onDelta={d => api.stockAdd(m.id, d).then(c.refetch)} onSet={q => api.stockSet(m.id, q).then(c.refetch)} />}
      </Card>; })}
    {raw.length > 0 && <><div className="h2 pt-2">{t('stock.rawTitle')}</div>
      {raw.map(it => <Card key={it.id} className="flex items-center gap-4 p-3">
        <div className="min-w-0 flex-1"><div className="text-lg font-bold">{pick(it.names, lang)} <span className="font-normal text-ocean-ink2">· {it.unit}</span></div>{chip(rawLevel(it))}</div>
        <QtyStepper big decimals value={Number(it.qty)} onDelta={d => api.stockItemAdd(it.id, d).then(c.refetch)} onSet={q => api.adjustStockItem(it.id, q).then(c.refetch)} />
      </Card>)}</>}
  </div>;
}
