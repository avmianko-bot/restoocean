import { useEffect, useRef } from 'react';
import { stockLevel, pick } from '../domain/rules';
import type { Lang, MenuItem, StockRow } from '../domain/types';
import { sound } from './sound';

/** Notificări blânde când stocul unui produs trece în „scăzut” sau „epuizat”. Un produs abia adăugat nu anunță nimic; nici cu `quiet` (lista de stoc e chiar pe ecran). */
export function useStockAlerts(stock: StockRow[], menu: MenuItem[], lang: Lang, notify: (text: string, tone: 'warn') => void, t: (k: string, v?: Record<string, string | number>) => string, quiet = false) {
  const prev = useRef<Map<string, string>>(new Map()); const first = useRef(true);
  useEffect(() => {
    const m = new Map(menu.filter(x => x.active).map(x => [x.id, x]));   // produsele șterse nu mai anunță nimic
    for (const s of stock) {
      if (!m.has(s.menu_item_id)) continue;
      const lvl = stockLevel(s); const was = prev.current.get(s.menu_item_id);
      if (!first.current && !quiet && was !== undefined && was !== lvl && lvl !== 'ok') {
        const name = pick(m.get(s.menu_item_id)?.names, lang);
        notify(lvl === 'out' ? t('stock.alertOut', { name }) : t('stock.alertLow', { name, qty: s.qty }), 'warn'); sound.alert();
      }
      prev.current.set(s.menu_item_id, lvl);
    }
    if (stock.length) first.current = false;
  }, [stock, menu, lang]); // eslint-disable-line
}
