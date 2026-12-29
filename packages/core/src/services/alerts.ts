import { useEffect, useRef } from 'react';
import { stockLevel, pick } from '../domain/rules';
import type { Lang, MenuItem, StockRow } from '../domain/types';
import { sound } from './sound';

/** Notificări blânde când stocul unui produs trece în „scăzut” sau „s-a terminat” și când unul oprit e pornit din nou. Un produs abia adăugat nu anunță nimic; nici cu `quiet` (lista de stoc e chiar pe ecran). */
export function useStockAlerts(stock: StockRow[], menu: MenuItem[], lang: Lang, notify: (text: string, tone: 'warn' | 'ok', opt: { tag: string }) => void, t: (k: string, v?: Record<string, string | number>) => string, quiet = false) {
  const prev = useRef<Map<string, string>>(new Map()); const off = useRef(new Set<string>()); const first = useRef(true);
  useEffect(() => {
    const m = new Map(menu.filter(x => x.active).map(x => [x.id, x])); const back: StockRow[] = [];   // produsele șterse nu mai anunță nimic
    for (const s of stock) {
      if (!m.has(s.menu_item_id)) continue; const one = { tag: `stock-${s.menu_item_id}` };   // un singur anunț pe produs: „îl avem din nou” îl înlocuiește pe „s-a terminat”
      const lvl = stockLevel(s); const was = prev.current.get(s.menu_item_id);
      if (!first.current && !quiet && was !== undefined && was !== lvl && lvl !== 'ok') {
        const name = pick(m.get(s.menu_item_id)?.names, lang);
        notify(lvl === 'out' ? t('stock.alertOut', { name }) : t('stock.alertLow', { name, qty: s.qty }), 'warn', one); sound.alert();
      }
      if (!first.current && !quiet && lvl === 'ok' && !s.stopped && off.current.has(s.menu_item_id)) back.push(s);
      prev.current.set(s.menu_item_id, lvl); if (s.stopped) off.current.add(s.menu_item_id); else off.current.delete(s.menu_item_id);
    }
    if (back.length > 2) notify(t('stock.backMany', { n: back.length }), 'ok', { tag: 'stock-back' });   // pornite toate deodată, dimineața: un singur anunț
    else for (const s of back) notify(t('stock.backMsg', { name: pick(m.get(s.menu_item_id)?.names, lang) }), 'ok', { tag: `stock-${s.menu_item_id}` });
    if (stock.length) first.current = false;
  }, [stock, menu, lang]); // eslint-disable-line
}
