import { Icon, api, Card, Photo, pick, stockLevel, useI18n, useToast, Toggle, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
export function StockScreen({ c }: { c: Cat }) {
  const { t, lang } = useI18n(); const toast = useToast(); const rid = c.cat.restaurant!.id;
  const run = (f: Promise<void>) => f.catch(e => toast(e.message, 'warn'));
  return <div className="space-y-3"><div className="h1">{t('stock.title')}</div>
    {c.cat.menu.map(m => { const s = c.cat.stock.find(x => x.menu_item_id === m.id); if (!s) return null; const lvl = stockLevel(s);
      return <Card key={m.id} className="flex flex-wrap items-center gap-4 p-3"><Photo path={m.photo_path} className="h-14 w-14 rounded-xl" />
        <div className="min-w-0 flex-1"><div className="font-bold">{pick(m.names, lang)}</div><span className={`chip ${lvl === 'ok' ? 'chip-ok' : 'chip-warn'}`}>{lvl === 'out' ? t('stock.out') : lvl === 'low' ? t('stock.low') : <Icon n="check" />}</span></div>
        <Toggle checked={s.tracked} onChange={v => run(api.patchStock(m.id, { tracked: v }))} label={t('stock.tracked')} />
        <label className="text-sm">{t('stock.threshold')}<input className="input !w-20" type="number" min={0} value={s.low_threshold} onChange={e => run(api.patchStock(m.id, { low_threshold: +e.target.value }))} /></label>
        <div className="flex items-center gap-2"><button className="btn-ghost" onClick={() => run(api.adjustStock(m.id, Math.max(0, s.qty - 1), -1, rid))}>−</button><span className="w-12 text-center text-2xl font-extrabold">{s.qty}</span><button className="btn-primary" onClick={() => run(api.adjustStock(m.id, s.qty + 1, 1, rid))}>+</button></div></Card>; })}</div>;
}
