import { BellRing, Check, X } from 'lucide-react';
import { haptic, keepFocus, Pinned, useI18n, type OrdersData } from '@ro/core';
import { useReady, useServe } from './useReady';

/** Anunțul „Gata de servit”: rămâne pe ecran și sună până îl apeși. „Servită” închide comanda direct de aici; „×” sau o apăsare pe text închide doar anunțul. */
export function ReadyNotice({ data }: { data: OrdersData | undefined }) {
  const { t } = useI18n(); const serve = useServe(); const { orders, loud, seen, close } = useReady(data);
  if (!orders.length) return null; const most = innerHeight < 700 ? 2 : 4;   // câte comenzi intră în anunț; celelalte se văd în „Comenzi”
  return <Pinned><div data-ready className="toast toast-ok toast-in pointer-events-auto flex-col !items-stretch !gap-1.5" role="status" onMouseDown={keepFocus} onPointerDown={seen}>
    <div className="flex items-center gap-2"><button className="flex min-h-[1.75rem] min-w-0 flex-1 items-center gap-2 text-left font-bold leading-tight" onClick={close}>{loud && <BellRing size={18} strokeWidth={2.3} className="shrink-0 text-ocean-700" />}<span className="[text-wrap:balance]">{t('order.complete')}</span></button>
      <button className="ico-btn !h-7 !w-7 hover:!bg-panel" aria-label={t('common.ok')} title={t('common.ok')} onClick={close}><X size={17} strokeWidth={2.2} /></button></div>
    {orders.slice(0, most).map(o => <div key={o.id} className="flex items-center gap-1.5 pr-1.5"><span className={`ready-no ${o.takeaway ? 'ready-pack' : ''}`} title={o.takeaway ? t('order.takeaway') : undefined}>{o.number}</span>
      <button className="btn-ok !min-h-[2.25rem] min-w-0 flex-1 !gap-1.5 !px-2 !py-0" onClick={() => { haptic.success(); serve(o); }}><Check size={17} strokeWidth={2.8} /> {t('order.served')}</button></div>)}
    {orders.length > most && <div className="pb-0.5 text-sm text-ocean-ink2">+{orders.length - most} · {t('nav.orders')}</div>}
  </div></Pinned>;
}
