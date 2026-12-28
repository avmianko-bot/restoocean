import { Icon, Card, Progress, settings, useI18n, useSettings, type Order, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Ghid la prima pornire: 4 pași spre prima comandă. Dispare singur când totul e făcut sau când e ascuns. */
export function SetupGuide({ c, orders, onGo }: { c: Cat; orders: Order[]; onGo: (tab: string) => void }) {
  const { t } = useI18n(); const s = useSettings();
  if (s.guideHidden || c.loading) return null;
  const sent = orders.length > 0 || localStorage.getItem('ro-last-number') !== null;
  const steps = [
    { id: 'rest', done: true, label: t('guide.s1') },
    { id: 'stock', done: c.cat.menu.some(m => m.active), label: t('guide.s2'), btn: t('guide.go2') },
    { id: 'stations', done: c.cat.devices.some(d => d.role === 'kitchen'), label: t('guide.s3'), btn: t(c.cat.stations.length ? 'stn.addTablet' : 'stn.addKitchen') },
    { id: 'new', done: sent, label: t('guide.s4'), btn: t('nav.newOrder') },
  ];
  const done = steps.filter(x => x.done).length; if (done === steps.length) return null;
  const next = steps.find(x => !x.done)!;
  return <Card className="card-in space-y-3 p-4">
    <div className="flex items-start justify-between gap-2"><div><div className="h2">{t('guide.title')}</div><div className="text-sm text-ocean-ink2">{done} {t('order.of')} {steps.length} {t('guide.stepsDone')}</div></div>
      <button className="btn-ghost !min-h-[36px] !px-2.5" aria-label={t('guide.hide')} title={t('guide.hide')} onClick={() => settings.set({ guideHidden: true })}><Icon n="x" /></button></div>
    <Progress value={done} max={steps.length} />
    <div className="space-y-1.5">{steps.map((x, i) => <div key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl p-2 surface">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${x.done ? 'chip-ok' : x === next ? 'text-white' : 'chip'}`} style={x === next ? { background: 'linear-gradient(135deg, rgb(var(--ac0)), rgb(var(--ac2)))' } : undefined}>{x.done ? <Icon n="check" size={16} /> : i + 1}</span>
      <span className={`min-w-[9rem] flex-1 font-semibold ${x.done ? 'text-ocean-ink2 line-through' : ''}`}>{x.label}</span>
      {x === next && x.btn && <button className="btn-primary !min-h-[40px] !px-4 max-sm:w-full" onClick={() => onGo(x.id)}>{x.btn}</button>}
    </div>)}</div>
  </Card>;
}
