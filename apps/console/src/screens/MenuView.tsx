import { Card, Photo, pick, useI18n, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Vedere (doar citire) a meniului din Casier, cu cele 3 limbi și ingredientele. Editarea se face în aplicația Casier. */
export function MenuView({ c }: { c: Cat }) {
  const { t, lang } = useI18n();
  return <div className="space-y-3"><div className="h1">{t('nav.menu')}</div><div className="text-ocean-ink2">{t('app.cashier')} → {t('nav.menu')}</div>
    <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))' }}>{c.cat.menu.map(m => <Card key={m.id} className="flex gap-3 p-3"><Photo path={m.photo_path} className="h-24 w-24 shrink-0 rounded-xl" />
      <div className="min-w-0"><div className="font-bold">{pick(m.names, lang)}</div><div className="text-xs text-ocean-ink2">{m.names.ro} · {m.names.sk} · {m.names['zh-CN']}</div>
        <div className="mt-1 flex flex-wrap gap-1">{c.ingredientsOf(m.id).map(i => <span key={i.id} className="chip">{pick(i.names, lang)}</span>)}</div></div></Card>)}</div></div>;
}
