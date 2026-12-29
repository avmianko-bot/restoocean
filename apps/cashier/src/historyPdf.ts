import { counted, dishCode, dishName, pick, translate, type Label, type Lang, type MenuItem, type Order, type OrderItem } from '@ro/core';

export interface HistoryDoc {
  restaurant: string; /** perioada, ex. „29 decembrie” */ period: string; /** bucătarul ales; lipsește = toți */ cook?: string;
  orders: Order[]; items: OrderItem[];
  menuById: Map<string, MenuItem>; labelById: Map<string, Label>; cookName: (id: string | null) => string; lang: Lang; /** perioada are mai multe zile, deci la oră se scrie și ziua */ days: boolean;
}
const LOCALE = { ro: 'ro-RO', sk: 'sk-SK', 'zh-CN': 'zh-CN' } as const;
const esc = (s: string | number) => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const CSS = `body{font:11px/1.4 "Segoe UI","Microsoft YaHei","Noto Sans SC",Arial,sans-serif;color:#111;margin:0}h1{font-size:21px;margin:0}h2{font-size:14px;margin:20px 0 6px}.sub{color:#555;margin:2px 0 0}
table{width:100%;border-collapse:collapse}th{text-align:left;font-size:10px;color:#555;border-bottom:1.5px solid #111;padding:4px 6px}td{border-bottom:1px solid #ddd;padding:4px 6px;vertical-align:top}tr{break-inside:avoid}thead{display:table-header-group}
.r{text-align:right;white-space:nowrap}.w{white-space:nowrap}.b{font-weight:700}.p{color:#c22a22;font-weight:700}.t{color:#555}tfoot{display:table-row-group}tfoot td{border:0;border-top:1.5px solid #111;font-weight:700}`;

/** Istoricul ca pagină de tipărit: întâi ce s-a vândut, pe produse, apoi fiecare comandă cu produsele ei. */
export function historyHtml(d: HistoryDoc): string {
  const t = (k: string, v?: Record<string, string | number>) => translate(d.lang, k, v); const loc = LOCALE[d.lang];
  const clock = (iso: string) => new Date(iso).toLocaleString(loc, { hour: '2-digit', minute: '2-digit', ...(d.days ? { day: '2-digit', month: '2-digit', year: 'numeric' } : {}) });
  const byOrder = new Map<string, OrderItem[]>(); d.items.forEach(i => byOrder.set(i.order_id, [...(byOrder.get(i.order_id) ?? []), i]));
  const labels = (i: OrderItem) => [...i.removed_ingredient_ids.map(id => [id, '-']), ...i.extra_ids.map(id => [id, '+'])].flatMap(([id, sign]) => { const l = d.labelById.get(id); return l ? [sign === '-' ? t('label.minus', { x: pick(l.names, d.lang) }) : `+ ${pick(l.names, d.lang)}`] : []; });
  const line = (i: OrderItem) => { const code = dishCode(i, d.menuById); const more = [...labels(i), ...(i.free_note ? [i.free_note] : [])]; return `<div><span class="b">${i.qty}×</span> ${code ? `${esc(code)} ` : ''}${esc(dishName(i, d.menuById, d.lang) || '—')}${more.length ? ` <span class="t">(${esc(more.join(', '))})</span>` : ''}</div>`; };
  const rows = d.orders.map(o => { const list = byOrder.get(o.id) ?? []; const cooks = [...new Set(list.map(i => d.cookName(i.station_id)))]; const end = list.reduce((a, i) => (i.done_at && i.done_at > a ? i.done_at : a), '');
    return `<tr><td class="b">${o.number}</td><td class="w">${esc(clock(o.created_at))}</td><td>${o.takeaway ? `<div class="p">${esc(t('order.takeaway'))}</div>` : ''}${list.map(line).join('')}</td><td>${esc(cooks.join(', '))}</td><td class="w">${end ? esc(clock(end)) : ''}</td></tr>`; }).join('');
  const sum = new Map<string, { code: string | null; name: string; n: number }>();   // același produs cu altă literă după cod (12 și 12E) stă pe rândul lui, ca în Istoric
  d.items.forEach(i => { const k = [i.menu_item_id, ...i.extra_ids.filter(id => d.menuById.has(id)).sort()].join(); const a = sum.get(k); if (a) a.n += i.qty; else sum.set(k, { code: dishCode(i, d.menuById), name: dishName(i, d.menuById, d.lang) || '—', n: i.qty }); });
  const products = [...sum.values()].sort((a, b) => b.n - a.n); const total = products.reduce((a, p) => a + p.n, 0);
  return `<!doctype html><html lang="${d.lang}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>${esc(t('pdf.title'))}</title><style>${CSS}</style></head><body>
<h1>${esc(d.restaurant)}</h1><p class="sub">${esc([t('pdf.title'), d.period, d.cook].filter(Boolean).join(' · '))}</p><p class="sub">${esc(t('pdf.made', { at: new Date().toLocaleString(loc, { dateStyle: 'long', timeStyle: 'short' }) }))}</p>
<h2>${esc(t('pdf.sold'))}</h2><table><thead><tr><th>${esc(t('pdf.code'))}</th><th>${esc(t('pdf.product'))}</th><th class="r">${esc(t('pdf.portions'))}</th></tr></thead><tbody>${products.map(p => `<tr><td class="b">${esc(p.code ?? '')}</td><td>${esc(p.name)}</td><td class="r b">${p.n}</td></tr>`).join('')}</tbody><tfoot><tr><td></td><td>${esc(t('pdf.total'))}</td><td class="r">${esc(counted(d.lang, 'n.portions', total))}</td></tr></tfoot></table>
<h2>${esc(t('pdf.orders', { n: d.orders.length }))}</h2><table><thead><tr><th>${esc(t('pdf.no'))}</th><th>${esc(t('pdf.in'))}</th><th>${esc(t('pdf.product'))}</th><th>${esc(t('pdf.cook'))}</th><th>${esc(t('pdf.out'))}</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
}

interface WindowsPdf { pdf?(html: string, name: string): Promise<boolean> }
/** Salvează pagina ca PDF prin programul Windows; false = s-a renunțat. În browser (la dezvoltare) deschide tipărirea. */
export async function savePdf(html: string, name: string): Promise<boolean> {
  const app = (window as { casier?: WindowsPdf }).casier; if (app?.pdf) return app.pdf(html, name);
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; f.srcdoc = html;
  await new Promise(done => { f.onload = done; document.body.append(f); }); f.contentWindow?.print(); setTimeout(() => f.remove(), 60000); return false;
}
