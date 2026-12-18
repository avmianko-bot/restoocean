import { Icon, api, Card, Photo, pick, stockLevel, useI18n, useToast, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
export function StockScreen({ stationId, c }: { stationId: string; c: Cat }) {
  const { t, lang } = useI18n(); const toast = useToast();
  const rows = c.cat.menu.filter(m => m.station_id === stationId && m.active);
  async function adj(id: string, qty: number, delta: number) { try { await api.adjustStock(id, Math.max(0, qty + delta), delta, c.cat.restaurant!.id); } catch (e: any) { toast(e.message, 'warn'); } }
  return <div className="space-y-3"><div className="h1">{t('stock.title')}</div>
    {rows.length === 0 && <Card className="p-6 text-center">{t('common.none')}</Card>}
    {rows.map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); const lvl = s ? stockLevel(s) : 'ok';
      return <Card key={m.id} className="flex items-center gap-4 p-3">
        <Photo path={m.photo_path} className="h-16 w-16 rounded-xl" />
        <div className="min-w-0 flex-1"><div className="text-lg font-bold">{pick(m.names, lang)}</div>
          <span className={`chip ${lvl === 'ok' ? 'chip-ok' : 'chip-warn'}`}>{lvl === 'out' ? t('stock.out') : lvl === 'low' ? t('stock.low') : <Icon n="check" />}</span></div>
        {s && <div className="flex items-center gap-3"><button className="btn-ghost !px-5 text-2xl" onClick={() => adj(m.id, s.qty, -1)}>−</button>
          <div className="w-14 text-center text-3xl font-extrabold">{s.qty}</div><button className="btn-primary !px-5 text-2xl" onClick={() => adj(m.id, s.qty, 1)}>+</button></div>}
      </Card>; })}</div>;
}
