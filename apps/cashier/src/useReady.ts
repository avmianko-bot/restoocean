import { useCallback, useEffect, useRef, useState } from 'react';
import { api, notifyOrder, readySince, refused, serverNow, sound, useI18n, useSettings, useToast, type Order, type OrdersData } from '@ro/core';

/** Comenzi atinse de aici, pentru care nu mai anunțăm încă o dată „gata de servit”: închise cu „E deja servită” sau aduse înapoi cu „Anulează”. */
export const quietOnce = new Set<string>();
/** Aduse înapoi cu „Anulează”: nu se mai închid singure. */
const broughtBack = new Set<string>();

/** „Servită”, de pe comandă sau din anunț. Zece secunde se poate lua înapoi, ca o apăsare greșită să nu piardă comanda. */
export function useServe() {
  const { t } = useI18n(); const toast = useToast(); const say = (e: any) => toast(e.message, 'warn');
  return useCallback(({ id, number }: Pick<Order, 'id' | 'number'>) => {
    const tag = `served-${id}`; const undo = () => {
      quietOnce.add(id); broughtBack.add(id);
      api.setOrderStatus(id, 'complete').catch(e => { quietOnce.delete(id); toast(refused(e) ? t('order.noUndo', { n: number }) : e.message, 'warn'); });   // între timp numărul l-a primit altă comandă
    };
    return api.setOrderStatus(id, 'served').then(() => toast(`#${number} · ${t('order.served')}`, 'ok', { ms: 10000, tag, action: { label: t('common.undo'), run: undo, quiet: true } }), say);
  }, [t]); // eslint-disable-line
}

const EVERY = 6000;   // din câte în câte milisecunde sună, ca pe tabletă
const OLD = 60;       // cu închiderea singură oprită: de la câte minute o comandă gata nu mai e o noutate
const longReady = (d: OrdersData, id: string, minutes: number) => serverNow() - readySince(d.items.filter(i => i.order_id === id)) >= minutes * 60000;
/**
 * Comenzile abia terminate, pentru anunțul „Gata de servit”. Sună când sosește una și apoi din 6 în 6 secunde, până apeși pe anunț (sau pe notificarea Windows, cu fereastra ascunsă).
 * O comandă servită sau luată înapoi de bucătar pleacă singură din anunț. La pornire se anunță doar ce s-a terminat de puțin timp, cât programul era închis, nu și ce a rămas de aseară.
 */
export function useReady(data: OrdersData | undefined) {
  const { t } = useI18n(); const st = useSettings(); const [list, setList] = useState<{ id: string; seen: boolean }[]>([]); const before = useRef<Set<string> | null>(null);
  const seen = useCallback(() => setList(l => (l.some(x => !x.seen) ? l.map(x => ({ ...x, seen: true })) : l)), []);
  useEffect(() => {
    if (!data) return; const now = data.orders.filter(o => o.status === 'complete'), ids = new Set(now.map(o => o.id)), was = before.current; before.current = ids;
    const came = was ? now.filter(o => !was.has(o.id) && !quietOnce.delete(o.id) && !longReady(data, o.id, st.closeAfter || OLD)) : [];
    setList(l => (came.length || l.some(x => !ids.has(x.id)) ? [...l.filter(x => ids.has(x.id)), ...came.map(o => ({ id: o.id, seen: false }))] : l)); if (!came.length) return;
    sound.newOrder(); if (document.visibilityState !== 'visible') notifyOrder(t('notif.done'), came.map(o => `#${o.number}`).join(', '), undefined, seen);
  }, [data?.orders]); // eslint-disable-line
  const loud = list.some(x => !x.seen);
  useEffect(() => { if (!loud || !st.ringRepeat) return; const i = setInterval(sound.newOrder, EVERY); return () => clearInterval(i); }, [loud, st.ringRepeat]);
  return { orders: list.flatMap(x => data?.orders.find(o => o.id === x.id) ?? []), loud, seen, close: useCallback(() => setList([]), []) };
}

/** Comenzile gata de mai mult timp decât ai ales în Setări se închid singure, și cele rămase de ieri, la pornire. */
export function useAutoClose(data: OrdersData | undefined) {
  const { n: many } = useI18n(); const toast = useToast(); const { closeAfter } = useSettings(); const busy = useRef(false); const look = useRef(async () => {});
  look.current = async () => {
    const old = closeAfter && data && !busy.current ? data.orders.filter(o => o.status === 'complete' && !broughtBack.has(o.id) && longReady(data, o.id, closeAfter)) : []; if (!old.length) return;
    busy.current = true; const closed = await api.closeReady(old.map(o => o.id), closeAfter).catch((): string[] => []); busy.current = false;   // fără internet: se încearcă din nou
    if (closed.length) toast(many('order.closedAlone', closed.length).replace('{list}', old.filter(o => closed.includes(o.id)).map(o => `#${o.number}`).join(', ')), 'info', { tag: 'closed' });
  };
  useEffect(() => { look.current(); }, [data, closeAfter]);
  useEffect(() => { const i = setInterval(() => look.current(), 10000); return () => clearInterval(i); }, []);
}
