// Iconițele aplicațiilor, dintr-un singur desen SVG pe aplicație. Rulează: node scripts/gen-icons.mjs [dosar de probă]
// Același semn ca în aplicație, sus în meniu: tacâmurile (Casier) și boneta (Bucătărie), albe pe albastrul aplicației. Are nevoie de Playwright cu Chromium (npm i -g playwright).
// Rezultatul se comite: apps/cashier/build (Windows), apps/kitchen/icons (Android, copiat la build de apply-icons.mjs), store/icons (magazin).
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process'; import path from 'node:path';
const need = createRequire(import.meta.url); let pw;
try { pw = need('playwright'); } catch { pw = need(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const root = path.resolve(import.meta.dirname, '..'), trial = process.argv[2], S = 1024, BLUE = '#2F6DF6';
const file = (...p) => { const f = trial ? path.join(trial, ...p) : path.join(root, ...p); mkdirSync(path.dirname(f), { recursive: true }); return f; };

// desenele lucide „utensils” și „chef-hat”, aceleași ca în aplicații
const LINES = {
  cashier: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  kitchen: '<path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z"/><path d="M6 17h12"/>',
};
/** Desenul, centrat: `part` = cât din iconiță ocupă, `sw` = cât de groasă e linia (din 24). */
const sign = (app, part, sw) => `<g fill="none" stroke="#fff" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${S / 2} ${S / 2}) scale(${(S * part) / 24}) translate(-12 -12)">${LINES[app]}</g>`;
const ICONS = { cashier: { name: 'casier', part: .56 }, kitchen: { name: 'bucatarie', part: .6 } };
const squircle = (() => { const n = 5, c = S / 2, p = []; for (let i = 0; i < 360; i++) { const t = i * Math.PI / 180, x = Math.cos(t), y = Math.sin(t); p.push(`${(c + c * Math.abs(x) ** (2 / n) * Math.sign(x)).toFixed(1)} ${(c + c * Math.abs(y) ** (2 / n) * Math.sign(y)).toFixed(1)}`); } return `<path d="M${p.join('L')}Z"/>`; })();
const MASK = { app: squircle, round: `<circle cx="512" cy="512" r="512"/>` };
/** Cât mai mare și mai gros e desenul la mărimile mici, ca să se vadă și pe desktop, și în bara de jos. */
const weight = size => (size < 40 ? { more: .12, sw: 2.5 } : size <= 64 ? { more: .07, sw: 2.2 } : {});
// view = cât se vede în jurul desenului: 1 pentru iconița obișnuită, 1.5 pentru straturile Android, unde marginea se taie
const svg = (app, { mask, bg = true, art = true, more = 0, sw = 1.9, view = 1 } = {}) => {
  const o = (S * (1 - view)) / 2, z = S * view, { part } = ICONS[app], inner = `${bg ? `<rect x="${o}" y="${o}" width="${z}" height="${z}" fill="${BLUE}"/>` : ''}${art ? sign(app, part + more, sw) : ''}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o} ${o} ${z} ${z}">${mask ? `<defs><clipPath id="mask">${MASK[mask]}</clipPath></defs><g clip-path="url(#mask)">${inner}</g>` : inner}</svg>`;
};
/** Imaginea de la pornirea aplicației, pe Android: sigla din prima pagină (`index.html`), la aceeași mărime (80 din 288), ca să nu se vadă trecerea de la una la alta. */
const splash = app => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 288 288"><rect x="104" y="104" width="80" height="80" rx="20" fill="${BLUE}"/><g fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" transform="translate(123 123) scale(1.75)">${LINES[app]}</g></svg>`;

const browser = await pw.chromium.launch(), page = await browser.newPage();
const png = async (markup, size) => { await page.setViewportSize({ width: size, height: size }); await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${markup}`); return page.screenshot({ omitBackground: true }); };
// fișierul .ico: câte o imagine PNG pentru fiecare mărime; la cele mici desenul e mai mare și mai gros
const ico = async (app, sizes) => {
  const list = []; for (const s of sizes) list.push([s, await png(svg(app, { mask: 'app', ...weight(s) }), s)]);
  const head = Buffer.alloc(6 + 16 * list.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(list.length, 4); let at = head.length;
  list.forEach(([s, d], i) => { const p = 6 + 16 * i; head[p] = head[p + 1] = s % 256; head.writeUInt16LE(1, p + 4); head.writeUInt16LE(32, p + 6); head.writeUInt32LE(d.length, p + 8); head.writeUInt32LE(at, p + 12); at += d.length; });
  return Buffer.concat([head, ...list.map(x => x[1])]);
};
for (const [app, { name }] of Object.entries(ICONS)) {
  writeFileSync(file('store/icons', `${name}.svg`), svg(app, { mask: 'app' }) + '\n');
  for (const s of [512, 1024]) writeFileSync(file('store/icons', `${name}-${s}.png`), await png(svg(app, { mask: 'app' }), s));
  writeFileSync(file('store/icons', `${name}-patrat-1024.png`), await png(svg(app), 1024));
}
writeFileSync(file('apps/cashier/build/icon.ico'), await ico('cashier', [16, 20, 24, 32, 40, 48, 64, 128, 256]));
writeFileSync(file('apps/cashier/electron/tray.ico'), await ico('cashier', [16, 20, 24, 32, 40, 48]));   // iconița de lângă ceas
writeFileSync(file('apps/cashier/build/icon.png'), await png(svg('cashier', { mask: 'app' }), 512));
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }, res = (dir, f) => file('apps/kitchen/icons/res', dir, f);
for (const [d, k] of Object.entries(DENS)) {
  writeFileSync(res(`mipmap-${d}`, 'ic_launcher.png'), await png(svg('kitchen', { mask: 'app' }), 48 * k)); writeFileSync(res(`mipmap-${d}`, 'ic_launcher_round.png'), await png(svg('kitchen', { mask: 'round' }), 48 * k));
  writeFileSync(res(`mipmap-${d}`, 'ic_launcher_foreground.png'), await png(svg('kitchen', { bg: false, view: 1.5 }), 108 * k)); writeFileSync(res(`mipmap-${d}`, 'ic_launcher_background.png'), await png(svg('kitchen', { art: false, view: 1.5 }), 108 * k));
}
writeFileSync(res('drawable-xxhdpi', 'splash_icon.png'), await png(splash('kitchen'), 864)); // 288 dp, la pornirea aplicației
writeFileSync(res('values', 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BLUE}</color>\n</resources>\n`);
writeFileSync(file('apps/kitchen/icons/icon-1024.png'), await png(svg('kitchen', { mask: 'app' }), 1024));

if (trial) { // foaie de privit: mare, la mărimile adevărate și pe un ecran de tabletă, cu cele trei forme Android și imaginea de la pornire
  const u = b => `data:image/png;base64,${b.toString('base64')}`, cell = [];
  for (const app of Object.keys(ICONS)) {
    const big = u(await png(svg(app, { mask: 'app' }), 840)), row = []; for (const s of [128, 96, 64, 48, 40, 32, 24, 20, 16]) row.push([s, u(await png(svg(app, { mask: 'app', ...weight(s) }), s))]);
    const fg = u(await png(svg(app, { bg: false, view: 1.5 }), 432)), back = u(await png(svg(app, { art: false, view: 1.5 }), 432)), mask = r => `<span style="position:relative;display:inline-block;width:144px;height:144px;overflow:hidden;border-radius:${r}"><img src="${back}" style="position:absolute;inset:-36px;width:216px"><img src="${fg}" style="position:absolute;inset:-36px;width:216px"></span>`;
    cell.push(`<div style="display:inline-flex;flex-direction:column;align-items:center;gap:22px;width:640px;padding:28px 0"><img src="${big}" width="420"><div style="display:flex;gap:20px;align-items:end">${row.map(([s, b]) => `<img src="${b}" width="${s}" height="${s}">`).join('')}</div><div style="display:flex;gap:16px;align-items:end">${row.filter(x => x[0] < 48).map(([s, b]) => `<img src="${b}" style="width:${s * 4}px;image-rendering:pixelated">`).join('')}</div><div style="display:flex;gap:24px">${mask('50%')}${mask('36%')}${mask('22%')}</div></div>`);
  }
  await page.setViewportSize({ width: 1280, height: 940 }); await page.setContent(`<body style="margin:0;background:linear-gradient(90deg,#0b0b0d 50%,#e9edf2 50%)">${cell.join('')}</body>`); await page.screenshot({ path: path.join(trial, 'foaie.png') });
}
await browser.close(); console.log('✔ iconițe generate');
