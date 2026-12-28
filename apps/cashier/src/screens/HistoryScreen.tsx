import { Icon, api, Card, EmptyState, Segmented, SkeletonCards, numberCooks, pick, useI18n, useLive, type useCatalog } from '@ro/core';
import { useState } from 'react';
type Cat = ReturnType<typeof useCatalog>;
/** Total (toți bucătarii) sau pe bucătar; ce au gătit bucătarii șterși rămâne într-un card separat. */
export function HistoryScreen({ c }: { c: Cat }) {
  const { t, lang } = useI18n(); const [mode, setMode] = useState<'total' | 'station'>('total');
  const h = useLive(['ro_order_items'], async () => ({ total: await api.historyTotal(), by: await api.historyByStation() }));
  const today = new Date().toISOString().slice(0, 10);
  const sum = (rows: { menu_item_id: string; total: number; day: string }[]) => { const m = new Map<string, { all: number; today: number }>(); rows.forEach(r => { const a = m.get(r.menu_item_id) ?? { all: 0, today: 0 }; a.all += r.total; if (r.day === today) a.today += r.total; m.set(r.menu_item_id, a); }); return [...m].sort((a, b) => b[1].all - a[1].all); };
  const by = h.data?.by ?? []; const cooks = numberCooks(c.cat.stations); const gone = by.filter(r => !cooks.some(k => k.id === r.station_id));
  const Row = ({ id, a }: { id: string; a: { all: number; today: number } }) => <div className="flex items-center justify-between rounded-xl p-3 surface"><b>{pick(c.menuById.get(id)?.names, lang)}</b><span><b className="text-xl text-ocean-700">{a.today}</b> {t('hist.today')} · <b className="text-xl">{a.all}</b> {t('hist.all')}</span></div>;
  return <div className="space-y-3"><div className="flex items-center justify-between"><div className="h1">{t('nav.history')}</div><Segmented value={mode} onChange={setMode} options={[{ id: 'total', label: t('hist.total') }, { id: 'station', label: t('hist.byStation') }]} /></div>
    {!h.data ? <SkeletonCards n={3} h="h-20" /> : mode === 'total' ? (h.data.total.length ? <Card className="space-y-2 p-4">{sum(h.data.total).map(([id, a]) => <Row key={id} id={id} a={a} />)}</Card> : <EmptyState icon={<Icon n="hourglass" size={38} />} title={t('common.none')} hint={t('empty.history')} />)
      : <>{cooks.map(k => <Card key={k.id} className="space-y-2 p-4"><div className="h2 flex items-center gap-2"><span className="cook-no">{k.n}</span>{k.name}</div>{sum(by.filter(r => r.station_id === k.id)).map(([id, a]) => <Row key={id} id={id} a={a} />)}</Card>)}
        {gone.length > 0 && <Card className="space-y-2 p-4"><div className="h2">{t('stn.gone')}</div>{sum(gone).map(([id, a]) => <Row key={id} id={id} a={a} />)}</Card>}</>}</div>;
}
