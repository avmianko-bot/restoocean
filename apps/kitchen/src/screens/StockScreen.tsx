import { Minus, Plus } from 'lucide-react';
import { Icon, api, Card, Photo, pick, rawForStation, rawLevel, stockLevel, useI18n, useToast, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
export function StockScreen({ stationId, c }: { stationId: string; c: Cat }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const rows = c.cat.menu.filter(m => m.station_id === stationId && m.active);
  const raw = rawForStation(c.cat.stockItems, c.cat.itemStock, c.cat.menu, stationId);
  async function adj(id: string, qty: number, delta: number) { try { await api.adjustStock(id, Math.max(0, qty + delta), delta, c.cat.restaurant!.id); } catch (e: any) { toast(e.message, 'warn'); } }
  async function adjRaw(id: string, qty: number) { try { await api.adjustStockItem(id, qty); } catch (e: any) { toast(e.message, 'warn'); } }
  const lvls = [...rows.map(m => { const x = c.cat.stock.find(z => z.menu_item_id === m.id); return x ? stockLevel(x) : 'ok'; }), ...raw.map(rawLevel)]; const nLow = lvls.filter(x => x === 'low').length, nOut = lvls.filter(x => x === 'out').length;
  const chip = (lvl: string) => <span className={`chip ${lvl === 'ok' ? 'chip-ok' : 'chip-warn'}`}>{lvl === 'out' ? t('stock.out') : lvl === 'low' ? t('stock.low') : <Icon n="check" />}</span>;
  return <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><div className="h1">{t('nav.stock')}</div><div className="flex gap-2"><span className="chip chip-warn">{t('stock.low')}: {nLow}</span><span className="chip chip-warn">{t('stock.out')}: {nOut}</span></div></div>
    {rows.length === 0 && <Card className="p-6 text-center">{t('common.none')}</Card>}
    {rows.map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); const lvl = s ? stockLevel(s) : 'ok';
      return <Card key={m.id} className="flex items-center gap-4 p-3">
        <Photo path={m.photo_path} className="h-16 w-16 rounded-xl" />
        <div className="min-w-0 flex-1"><div className="text-lg font-bold">{pick(m.names, lang)}</div>{chip(lvl)}</div>
        {s && <div className="flex items-center gap-3"><button className="btn-ghost !px-5" onClick={() => adj(m.id, s.qty, -1)}><Minus size={22} /></button>
          <div className="w-14 text-center text-3xl font-extrabold">{s.qty}</div><button className="btn-primary !px-5" onClick={() => adj(m.id, s.qty, 1)}><Plus size={22} /></button></div>}
      </Card>; })}
    {raw.length > 0 && <><div className="h2 pt-2">{t('stock.rawTitle')}</div>
      {raw.map(it => <Card key={it.id} className="flex items-center gap-4 p-3">
        <div className="min-w-0 flex-1"><div className="text-lg font-bold">{pick(it.names, lang)} <span className="font-normal text-ocean-ink2">· {it.unit}</span></div>{chip(rawLevel(it))}</div>
        <div className="flex items-center gap-3"><button className="btn-ghost !px-5" onClick={() => adjRaw(it.id, it.qty - 1)}><Minus size={22} /></button>
          <div className="w-16 text-center text-3xl font-extrabold">{it.qty}</div><button className="btn-primary !px-5" onClick={() => adjRaw(it.id, it.qty + 1)}><Plus size={22} /></button></div>
      </Card>)}</>}
  </div>;
}
