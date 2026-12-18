import { Icon } from './Icon';
import { useEffect, useState } from 'react';
import { formatTimer, pick, timerValue } from '../../domain/rules';
import type { Ingredient, IngredientGroup, Extra, Lang, MenuItem, OrderItem } from '../../domain/types';
import { useI18n } from '../../i18n';
import { Photo } from './ui';

/** Ceas comun (1 Hz) pentru cronometre. */
export function useNow(ms = 1000) { const [n, setN] = useState(Date.now()); useEffect(() => { const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]); return n; }

export function Timer({ item, now, big }: { item: Pick<OrderItem, 'timer_mode' | 'target_seconds' | 'created_at' | 'done_at'>; now: number; big?: boolean }) {
  const { t } = useI18n(); const v = timerValue(item, now);
  const cls = item.done_at ? 'chip-ok' : v.overdue ? 'chip-warn' : '';
  return <span className={`chip ${cls} font-mono tabular-nums ${big ? '!text-xl !px-3 !py-1' : ''}`} title={v.overdue ? t('order.overdue') : ''}><Icon n="timer" /> {formatTimer(v.seconds)}</span>;
}

export interface Lookups { menuById: Map<string, MenuItem>; ingById: Map<string, Ingredient>; groupById: Map<string, IngredientGroup>; extraById: Map<string, Extra>; ingredientsOf: (id: string) => Ingredient[] }

/** Un preparat dintr-o comandă: poză, nume în limba tabletei, modificări (fără / extra / notă), ingrediente opționale. */
export function OrderItemLine({ oi, lk, lang, showPhoto = true, showIngredients = false, asList = false, compact = false, right }: { oi: OrderItem; lk: Lookups; lang: Lang; showPhoto?: boolean; showIngredients?: boolean; asList?: boolean; compact?: boolean; right?: React.ReactNode }) {
  const { t } = useI18n(); const mi = lk.menuById.get(oi.menu_item_id);
  const removed = new Set(oi.removed_ingredient_ids);
  const without = [...oi.removed_ingredient_ids.map(id => pick(lk.ingById.get(id)?.names, lang)), ...oi.removed_group_ids.map(id => pick(lk.groupById.get(id)?.names, lang))].filter(Boolean);
  const extras = oi.extra_ids.map(id => pick(lk.extraById.get(id)?.names, lang)).filter(Boolean);
  const groupsOut = new Set(oi.removed_group_ids);
  const ings = mi ? lk.ingredientsOf(mi.id).filter(i => !removed.has(i.id) && !(i.group_id && groupsOut.has(i.group_id))) : [];
  return <div className="flex gap-3">
    {showPhoto && !compact && <Photo path={mi?.photo_path} className="h-20 w-20 shrink-0 rounded-xl" />}
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-2"><div className={`font-bold ${compact ? '' : 'text-lg'}`}>{oi.qty > 1 && <span className="mr-1 rounded-lg bg-ocean-500 px-2 text-white">{oi.qty}×</span>}{pick(mi?.names, lang)}</div>{right}</div>
      {without.length > 0 && <div className="text-sm font-semibold" style={{ color: '#9D174D' }}><Icon n="ban" /> {t('order.without')}: {without.join(', ')}</div>}
      {extras.length > 0 && <div className="text-sm font-semibold" style={{ color: '#0F766E' }}><Icon n="plus" /> {extras.join(', ')}</div>}
      {oi.free_note && <div className="text-sm italic text-ocean-ink2">“{oi.free_note}”</div>}
      {showIngredients && !compact && ings.length > 0 && (asList
        ? <ul className="mt-1 list-inside list-disc text-sm text-ocean-ink2">{ings.map(i => <li key={i.id}>{pick(i.names, lang)}</li>)}</ul>
        : <div className="mt-1 flex flex-wrap gap-1">{ings.map(i => <span key={i.id} className="chip">{pick(i.names, lang)}</span>)}</div>)}
    </div>
  </div>;
}
