import { Icon } from './Icon';
import { useEffect, useState } from 'react';
import { formatTimer, pick, timerValue } from '../../domain/rules';
import type { Extra, Lang, MenuItem, OrderItem } from '../../domain/types';
import { useI18n } from '../../i18n';

/** Ceas comun (1 Hz) pentru cronometre. */
export function useNow(ms = 1000) { const [n, setN] = useState(Date.now()); useEffect(() => { const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; }

export function Timer({ item, now, big }: { item: Pick<OrderItem, 'timer_mode' | 'target_seconds' | 'created_at' | 'done_at'>; now: number; big?: boolean }) {
  const { t } = useI18n(); const v = timerValue(item, now);
  const cls = item.done_at ? 'chip-ok' : v.overdue ? 'chip-warn' : '';
  return <span className={`chip ${cls} font-mono tabular-nums ${big ? '!text-xl !px-3 !py-1' : ''}`} title={v.overdue ? t('order.overdue') : ''}><Icon n="timer" /> {formatTimer(v.seconds)}</span>;
}

export interface Lookups { menuById: Map<string, MenuItem>; extraById: Map<string, Extra> }

/** Un produs dintr-o comandă: doar denumirea (fără poză) în limba tabletei, ce se adaugă și mențiunea. */
export function OrderItemLine({ oi, lk, lang, compact = false, right }: { oi: OrderItem; lk: Lookups; lang: Lang; compact?: boolean; right?: React.ReactNode }) {
  const mi = lk.menuById.get(oi.menu_item_id); const extras = oi.extra_ids.map(id => pick(lk.extraById.get(id)?.names, lang)).filter(Boolean);
  return <div className="flex gap-3">
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-2"><div className={`font-bold ${compact ? '' : 'text-xl'}`}>{oi.qty > 1 && <span className="mr-1 rounded-lg bg-ocean-500 px-2 text-white">{oi.qty}×</span>}{pick(mi?.names, lang)}</div>{right}</div>
      {extras.length > 0 && <div className="text-sm font-semibold text-good"><Icon n="plus" /> {extras.join(', ')}</div>}
      {oi.free_note && <div className="text-sm italic text-ocean-ink2">“{oi.free_note}”</div>}
    </div>
  </div>;
}
