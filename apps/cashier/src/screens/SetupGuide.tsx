import { Check, X } from 'lucide-react';
import { Card, Progress, settings, useI18n, useSettings, type Order, type useCatalog } from '@ro/core';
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
  return <Card className="card-in shrink-0">
    <div className="pn-head">{t('guide.title')}<small>{done} {t('order.of')} {steps.length} {t('guide.stepsDone')}</small>
      <button className="ico-btn -mr-2 !h-9 !w-9" aria-label={t('guide.hide')} title={t('guide.hide')} onClick={() => settings.set({ guideHidden: true })}><X size={18} strokeWidth={2.2} /></button></div>
    <div className="px-3.5 pt-3"><Progress value={done} max={steps.length} /></div>
    <div className="px-3.5 pb-1.5 pt-1">{steps.map((x, i) => <div key={x.id} className="flex min-h-[3.25rem] flex-wrap items-center gap-x-3 gap-y-2 border-t border-line py-1.5 first:border-t-0">
      <span className={`cook-no ${x === next ? '!bg-ocean-600 !text-white' : ''}`}>{x.done ? <Check size={17} strokeWidth={3} className="text-ocean-700" /> : i + 1}</span>
      <span className={`min-w-[9rem] flex-1 text-lg font-semibold ${x.done ? 'text-off line-through' : x === next ? '' : 'text-ocean-ink2'}`}>{x.label}</span>
      {x === next && x.btn && <button className="btn-primary !min-h-[40px] max-sm:w-full" onClick={() => onGo(x.id)}>{x.btn}</button>}
    </div>)}</div>
  </Card>;
}
