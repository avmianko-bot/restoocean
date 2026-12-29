import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { api, notifyOrder, serverNow, sound, useI18n, type Order, type OrderItem, type OrdersData } from '@ro/core';

/** O comandă dispărută de la Casier cât bucătarul mai avea ceva de gătit din ea. `sure` = serverul a spus că a fost anulată; până atunci cartela stă pe loc, ca să nu sară celelalte. */
export interface Gone { order: Order; items: OrderItem[]; sure: boolean }
const OLD = 6 * 3600e3;   // una mai veche de atât nu se mai gătește: dimineața nu apar anulatele de aseară
/**
 * Comenzile anulate la Casier rămân pe ecran, tăiate, până apasă bucătarul „Am înțeles”, ca să nu gătească degeaba. Una închisă cu „E deja servită” pleacă fără anunț.
 * Dacă vine alta cu același număr („Corectează” la Casier), cea veche pleacă singură, iar pe cea nouă scrie „Comandă corectată” (`fixed`).
 */
export function useGone(data: OrdersData | undefined, stationId: string) {
  const { t } = useI18n(); const [gone, setGone] = useState<Gone[]>([]); const [fixed, setFixed] = useState<ReadonlySet<string>>(new Set()); const last = useRef<OrdersData>();
  const ask = async (lost: Order[], left = 20): Promise<void> => {
    const ids = lost.map(x => x.id), no = await api.cancelled(ids).catch(() => null); if (!no && left) { setTimeout(() => ask(lost, left - 1), 3000); return; }   // a căzut internetul: se întreabă din nou
    setGone(g => g.flatMap(x => (!ids.includes(x.order.id) ? [x] : no?.includes(x.order.id) ? [{ ...x, sure: true }] : []))); if (!no?.length) return;
    sound.alert(); if (document.visibilityState !== 'visible') notifyOrder(t('order.isGone'), lost.filter(x => no.includes(x.id)).map(x => `#${x.number}`).join(', '));
  };
  useLayoutEffect(() => {
    const was = last.current; last.current = data; if (!data || !was) return; const mine = (d: OrdersData, id: string) => d.items.filter(i => i.order_id === id && i.station_id === stationId);
    const lost = was.orders.filter(o => !data.orders.some(x => x.id === o.id) && serverNow() - +new Date(o.created_at) < OLD).map(order => ({ order, items: mine(was, order.id), sure: false })).filter(x => x.items.some(i => i.status === 'pending'));
    if (lost.length) { setGone(g => [...g, ...lost]); ask(lost.map(x => x.order)); }
  }, [data]); // eslint-disable-line
  useLayoutEffect(() => {
    const swap = gone.flatMap(g => { const next = g.sure && data?.orders.find(o => o.number === g.order.number && data.items.some(i => i.order_id === o.id && i.station_id === stationId)); return next ? [{ old: g.order.id, next: next.id }] : []; }); if (!swap.length) return;
    setGone(g => g.filter(x => !swap.some(s => s.old === x.order.id))); setFixed(f => new Set([...f, ...swap.map(s => s.next)]));
  }, [data, gone]); // eslint-disable-line
  return { gone, fixed, ok: useCallback((id: string) => setGone(g => g.filter(x => x.order.id !== id)), []) };
}
