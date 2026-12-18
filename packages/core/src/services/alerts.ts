import { useEffect, useRef } from 'react';
import { stockLevel, pick, rawLevel } from '../domain/rules';
import type { Lang, MenuItem, StockItem, StockRow } from '../domain/types';
import { sound } from './sound';

/** Notificări blânde când stocul trece în „scăzut” sau „epuizat”. */
export function useStockAlerts(stock: StockRow[], menu: MenuItem[], lang: Lang, notify: (text: string, tone: 'warn') => void, t: (k: string, v?: Record<string, string | number>) => string) {
  const prev = useRef<Map<string, string>>(new Map()); const first = useRef(true);
  useEffect(() => {
    const m = new Map(menu.map(x => [x.id, x]));
    for (const s of stock) {
      const lvl = stockLevel(s); const was = prev.current.get(s.menu_item_id);
      if (!first.current && was !== lvl && lvl !== 'ok') {
        const name = pick(m.get(s.menu_item_id)?.names, lang);
        notify(lvl === 'out' ? t('stock.alertOut', { name }) : t('stock.alertLow', { name, qty: s.qty }), 'warn'); sound.alert();
      }
      prev.current.set(s.menu_item_id, lvl);
    }
    if (stock.length) first.current = false;
  }, [stock, menu, lang]); // eslint-disable-line
}

/** Notificări pentru materii prime (supe, paste, rață…): doar cele date (de stație), la trecerea în „scăzut” sau „epuizat”. */
export function useRawStockAlerts(items: StockItem[], lang: Lang, notify: (text: string, tone: 'warn') => void, t: (k: string, v?: Record<string, string | number>) => string) {
  const prev = useRef<Map<string, string>>(new Map()); const first = useRef(true);
  useEffect(() => {
    for (const it of items) {
      const lvl = rawLevel(it); const was = prev.current.get(it.id);
      if (!first.current && was !== lvl && lvl !== 'ok') {
        const name = pick(it.names, lang);
        notify(lvl === 'out' ? t('stock.alertOut', { name }) : t('stock.alertLow', { name, qty: `${it.qty} ${it.unit}` }), 'warn'); sound.alert();
      }
      prev.current.set(it.id, lvl);
    }
    if (items.length) first.current = false;
  }, [items, lang]); // eslint-disable-line
}
