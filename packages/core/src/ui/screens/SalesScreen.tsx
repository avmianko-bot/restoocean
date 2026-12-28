import { useState, type ReactNode } from 'react';
import { api } from '../../services/supabase/api';
import type { useCatalog } from '../../services/catalog';
import { useLive } from '../../services/supabase/realtime';
import { dayRange, dishCode, dishName, type Period } from '../../domain/rules';
import type { Sale } from '../../domain/types';
import { useI18n } from '../../i18n';
import { Icon } from '../components/Icon';
import { Card, EmptyState, Segmented, SkeletonCards } from '../components/ui';

const PERIODS: Period[] = ['today', 'yesterday', 'week', 'month', 'all'];
const DATES = { ro: 'ro-RO', sk: 'sk-SK', 'zh-CN': 'zh-CN' } as const;
/** Istoric pe zile: alegi azi, ieri, săptămâna, luna sau o zi anume și vezi ce s-a vândut, cel mai mult primul. Ziua începe la miezul nopții de aici. */
export function SalesScreen({ c, only, filter }: { c: ReturnType<typeof useCatalog>; /** doar rândurile acestea (ex. ale unui bucătar) */ only?: (r: Sale) => boolean; /** butoane în plus, sub perioade */ filter?: (rows: Sale[]) => ReactNode }) {
  const { t, lang } = useI18n(); const [when, setWhen] = useState<Period | 'day'>('today'); const [day, setDay] = useState('');
  const { from, to } = dayRange(when === 'day' ? day : when, new Date()); const key = `${from.getTime()}-${to.getTime()}`;
  const h = useLive(['ro_order_items'], async () => ({ key, rows: await api.sales(from, to) }), [key]); const rows = h.data?.key === key ? h.data.rows : undefined;
  const sum = new Map<string, { row: Sale; n: number }>(); (rows ?? []).filter(r => !only || only(r)).forEach(r => { const k = [r.menu_item_id, ...r.with_ids].join(); const a = sum.get(k); if (a) a.n += r.total; else sum.set(k, { row: r, n: r.total }); });
  const list = [...sum.values()].sort((a, b) => b.n - a.n); const total = list.reduce((a, x) => a + x.n, 0); const top = list[0]?.n ?? 1;
  const date = (d: Date) => d.toLocaleDateString(DATES[lang], { day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); const last = new Date(to.getTime() - 1);
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="h1">{t('nav.history')}</div>
      <div className="flex flex-wrap items-center gap-2"><Segmented<Period | 'day'> compact value={when} onChange={setWhen} options={PERIODS.map(id => ({ id, label: t(`hist.${id}`) }))} />
        <input type="date" className={`input !w-auto ${when === 'day' ? '' : 'text-ocean-ink2'}`} aria-label={t('hist.day')} title={t('hist.day')} max={isoDay(new Date())} value={day} onChange={e => { setDay(e.target.value); setWhen(e.target.value ? 'day' : 'today'); }} /></div></div>
    {rows && filter?.(rows)}
    {!rows ? <SkeletonCards n={3} h="h-20" /> : !list.length ? <EmptyState icon={<Icon n="hourglass" size={38} />} title={t('hist.none')} hint={t('empty.history')} />
      : <Card className="space-y-2 p-4"><div className="flex flex-wrap items-baseline justify-between gap-2 pb-1"><span className="text-ocean-ink2">{when === 'all' ? t('hist.all') : date(from) === date(last) ? date(from) : `${date(from)} – ${date(last)}`}</span><b className="text-lg">{t('order.portions', { n: total })}</b></div>
        {list.map(({ row, n }) => { const x = { menu_item_id: row.menu_item_id, extra_ids: row.with_ids }; const code = dishCode(x, c.menuById);
          return <div key={[row.menu_item_id, ...row.with_ids].join()} className="relative flex items-center gap-3 overflow-hidden rounded-xl p-3 surface"><span className="sale-bar" style={{ width: `${Math.max(2, (n / top) * 100)}%` }} />
            {code && <span className="chip relative !px-2 !py-0 !font-bold">{code}</span>}<b className="relative min-w-0 flex-1 break-words">{dishName(x, c.menuById, lang) || '—'}</b><b className="relative text-2xl tabular-nums text-ocean-700">{n}</b></div>; })}</Card>}
  </div>;
}
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
