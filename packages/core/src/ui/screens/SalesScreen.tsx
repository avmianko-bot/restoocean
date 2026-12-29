import { useState, type ReactNode } from 'react';
import { History } from 'lucide-react';
import { api } from '../../services/supabase/api';
import type { useCatalog } from '../../services/catalog';
import { useLive } from '../../services/supabase/realtime';
import { dayRange, dishCode, dishName, type Period } from '../../domain/rules';
import type { Sale } from '../../domain/types';
import { useI18n } from '../../i18n';
import { Card, EmptyState, Segmented, SkeletonCards } from '../components/ui';

const PERIODS: Period[] = ['today', 'yesterday', 'week', 'month', 'all'];
const DATES = { ro: 'ro-RO', sk: 'sk-SK', 'zh-CN': 'zh-CN' } as const;
/** Ce se vede acum în Istoric, pentru butoanele din dreapta sus (la Casier: PDF și ștergere). */
export interface SalesView { from: Date; to: Date; /** perioada, ex. „29 decembrie” */ period: string; /** porțiile din perioadă, de la toți bucătarii */ all: number }
/** Istoric pe zile: alegi azi, ieri, săptămâna, luna sau o zi anume și vezi ce s-a vândut, cel mai mult primul. Ziua începe la miezul nopții de aici. */
export function SalesScreen({ c, title, only, filter, actions }: { c: ReturnType<typeof useCatalog>; /** titlul ecranului; pe tabletă îl spune deja meniul de sus */ title?: string; /** doar rândurile acestea (ex. ale unui bucătar) */ only?: (r: Sale) => boolean; /** butoane în plus, sub perioade */ filter?: (rows: Sale[]) => ReactNode; /** butoane lângă total */ actions?: (v: SalesView) => ReactNode }) {
  const { t, n: count, lang } = useI18n(); const [when, setWhen] = useState<Period | 'day'>('today'); const [day, setDay] = useState('');
  const { from, to } = dayRange(when === 'day' ? day : when, new Date()); const key = `${from.getTime()}-${to.getTime()}`;
  const h = useLive(['ro_order_items'], async () => ({ key, rows: await api.sales(from, to) }), [key]); const rows = h.data?.key === key ? h.data.rows : undefined;
  const sum = new Map<string, { row: Sale; n: number }>(); (rows ?? []).filter(r => !only || only(r)).forEach(r => { const k = [r.menu_item_id, ...r.with_ids].join(); const a = sum.get(k); if (a) a.n += r.total; else sum.set(k, { row: r, n: r.total }); });
  const list = [...sum.values()].sort((a, b) => b.n - a.n); const total = list.reduce((a, x) => a + x.n, 0); const top = list[0]?.n ?? 1;
  const date = (d: Date) => d.toLocaleDateString(DATES[lang], { day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); const last = new Date(to.getTime() - 1); const period = when === 'all' ? t('hist.all') : date(from) === date(last) ? date(from) : `${date(from)} – ${date(last)}`;
  return <div className="space-y-4">
    <div className="head">{title && <h1 className="h1 mr-auto">{title}</h1>}
      <Segmented<Period | 'day'> value={when} onChange={setWhen} options={PERIODS.map(id => ({ id, label: t(`hist.${id}`) }))} />
      <input type="date" className={`input !min-h-[44px] !w-auto !bg-panel ${when === 'day' ? '' : 'text-ocean-ink2'}`} aria-label={t('hist.day')} title={t('hist.day')} max={isoDay(new Date())} value={day} onChange={e => { setDay(e.target.value); setWhen(e.target.value ? 'day' : 'today'); }} /></div>
    {rows && filter?.(rows)}
    {!rows ? <SkeletonCards n={3} h="h-20" /> : !list.length ? <EmptyState icon={<History size={34} strokeWidth={1.8} />} title={t('hist.none')} hint={t('empty.history')} />
      : <Card className="tbl"><div className={`pn-head ${actions ? 'flex-wrap py-1.5' : ''}`}>{period}<b className="ml-auto text-xl">{count('n.portions', total)}</b>
        {actions?.({ from, to, period, all: (rows ?? []).reduce((a, r) => a + r.total, 0) })}</div>
        {list.map(({ row, n }) => { const x = { menu_item_id: row.menu_item_id, extra_ids: row.with_ids }; const code = dishCode(x, c.menuById);
          return <div key={[row.menu_item_id, ...row.with_ids].join()} className="tbl-row sale-row"><span className="prod-code">{code ?? ''}</span><b className="row-name break-words">{dishName(x, c.menuById, lang) || '—'}</b>
            <span className="min-w-0"><span className="sale-bar" style={{ width: `${Math.max(1.5, (n / top) * 100)}%` }} /></span><b className="num text-right text-xl">{n}</b></div>; })}</Card>}
  </div>;
}
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
