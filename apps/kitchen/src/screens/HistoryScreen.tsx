import { api, Card, pick, useI18n, useLive, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Istoric individual: doar ce a făcut stația aceasta (azi / total). */
export function HistoryScreen({ stationId, c }: { stationId: string; c: Cat }) {
  const { t, lang } = useI18n();
  const h = useLive(['ro_order_items'], () => api.historyByStation());
  const today = new Date().toISOString().slice(0, 10);
  const mine = (h.data ?? []).filter(r => r.station_id === stationId);
  const agg = new Map<string, { all: number; today: number }>();
  mine.forEach(r => { const a = agg.get(r.menu_item_id) ?? { all: 0, today: 0 }; a.all += r.total; if (r.day === today) a.today += r.total; agg.set(r.menu_item_id, a); });
  return <div className="space-y-3"><div className="h1">{t('nav.history')}</div>
    {agg.size === 0 && <Card className="p-6 text-center">{t('common.none')}</Card>}
    {[...agg].sort((a, b) => b[1].all - a[1].all).map(([id, a]) => <Card key={id} className="flex items-center justify-between p-4"><div className="text-lg font-bold">{pick(c.menuById.get(id)?.names, lang)}</div>
      <div className="flex gap-4 text-center"><div><div className="text-3xl font-extrabold text-ocean-700">{a.today}</div><div className="text-sm">{t('hist.today')}</div></div><div><div className="text-3xl font-extrabold">{a.all}</div><div className="text-sm">{t('hist.all')}</div></div></div></Card>)}</div>;
}
