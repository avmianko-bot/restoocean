// Iconițele aplicațiilor, dintr-un singur desen SVG pe aplicație. Rulează: node scripts/gen-icons.mjs [dosar de probă]
// Casier = bonul cu valuri, pe albastru; Bucătărie = boneta cu valuri, pe negru mat. Are nevoie de Playwright cu Chromium (npm i -g playwright).
// Rezultatul se comite: apps/cashier/build (Windows), apps/kitchen/icons (Android, copiat la build de apply-icons.mjs), store/icons (magazin).
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process'; import path from 'node:path';
const need = createRequire(import.meta.url); let pw;
try { pw = need('playwright'); } catch { pw = need(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const root = path.resolve(import.meta.dirname, '..'), trial = process.argv[2], S = 1024;
const file = (...p) => { const f = trial ? path.join(trial, ...p) : path.join(root, ...p); mkdirSync(path.dirname(f), { recursive: true }); return f; };

// Valurile din sigla aplicației (lucide „waves”): centrate în (cx, cy), late de w, groase de sw
const waves = (cx, cy, w, sw, rows = 3, gap = 6) => {
  const k = w / 20, one = 'c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1';
  return `<g fill="none" stroke="url(#sea)" stroke-width="${sw / k}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${cx} ${cy}) scale(${k})">${Array.from({ length: rows }, (_, i) => `<path transform="translate(-12 ${-6 + (i - (rows - 1) / 2) * gap})" d="M2 6${one}"/>`).join('')}</g>`;
};
// Bonul: colțuri rotunde sus, marginea ruptă în valuri jos
const bill = (x, r, top, bot, round, tooth) => {
  const step = (r - x) / 6; let d = `M${x} ${top + round}a${round} ${round} 0 0 1 ${round} -${round}H${r - round}a${round} ${round} 0 0 1 ${round} ${round}V${bot}`;
  for (let i = 0; i < 6; i++) d += `q${-step / 2} ${i % 2 ? -tooth : tooth} ${-step} 0`; return `<path d="${d}Z" fill="url(#white)"/>`;
};
const hat = (scale, cy) => `<path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z" transform="translate(512 ${cy}) scale(${scale}) translate(-12 -12)" fill="url(#white)"/>`;

const ICONS = {
  cashier: { name: 'casier', bg: ['blue', 'shine'], art: `<g filter="url(#shadow)">${bill(276, 748, 172, 816, 60, 58)}</g>${waves(512, 476, 318, 44)}`,
    small: `${bill(222, 802, 110, 880, 84, 92)}${waves(512, 474, 400, 84, 2, 8.4)}` },
  kitchen: { name: 'bucatarie', bg: ['ink', 'glow'], art: `<g filter="url(#shadow)">${hat(35, 516)}</g>${waves(512, 668, 282, 39, 2)}`,
    small: `${hat(43, 516)}${waves(512, 690, 350, 84, 1)}` },
};
const DEFS = `<linearGradient id="white" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#E3F2FC"/></linearGradient>
<linearGradient id="blue" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${S}" y2="${S}"><stop offset="0" stop-color="#4FC6FB"/><stop offset=".5" stop-color="#0C93DE"/><stop offset="1" stop-color="#04589B"/></linearGradient>
<radialGradient id="shine" gradientUnits="userSpaceOnUse" cx="225" cy="102" r="870"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${S}" y2="${S}"><stop offset="0" stop-color="#2A2B31"/><stop offset=".55" stop-color="#121317"/><stop offset="1" stop-color="#08080A"/></linearGradient>
<radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="512" cy="1085" r="737"><stop offset="0" stop-color="#0EA5E9" stop-opacity=".62"/><stop offset="1" stop-color="#0EA5E9" stop-opacity="0"/></radialGradient>
<linearGradient id="sea" gradientUnits="userSpaceOnUse" x1="2" y1="0" x2="22" y2="0"><stop offset="0" stop-color="#22B4F5"/><stop offset="1" stop-color="#0369A8"/></linearGradient>
<filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="24"/><feOffset dy="26"/><feComponentTransfer><feFuncA type="linear" slope=".34"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const squircle = (() => { const n = 5, c = S / 2, p = []; for (let i = 0; i < 360; i++) { const t = i * Math.PI / 180, x = Math.cos(t), y = Math.sin(t); p.push(`${(c + c * Math.abs(x) ** (2 / n) * Math.sign(x)).toFixed(1)} ${(c + c * Math.abs(y) ** (2 / n) * Math.sign(y)).toFixed(1)}`); } return `<path d="M${p.join('L')}Z"/>`; })();
const MASK = { app: squircle, round: `<circle cx="512" cy="512" r="512"/>` };
// view = cât se vede în jurul desenului: 1 pentru iconița obișnuită, 1.5 pentru straturile Android, unde marginea se taie
const svg = (app, { mask, bg = true, art = 'art', view = 1 } = {}) => {
  const i = ICONS[app], o = (S * (1 - view)) / 2, z = S * view, inner = `${bg ? i.bg.map(f => `<rect x="${o}" y="${o}" width="${z}" height="${z}" fill="url(#${f})"/>`).join('') : ''}${art ? i[art] : ''}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o} ${o} ${z} ${z}"><defs>${DEFS}${mask ? `<clipPath id="mask">${MASK[mask]}</clipPath>` : ''}</defs>${mask ? `<g clip-path="url(#mask)">${inner}</g>` : inner}</svg>`;
};

const browser = await pw.chromium.launch(), page = await browser.newPage();
const png = async (markup, size) => { await page.setViewportSize({ width: size, height: size }); await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${markup}`); return page.screenshot({ omitBackground: true }); };
// fișierul .ico: câte o imagine PNG pentru fiecare mărime; sub 40 de pixeli, desenul simplificat
const ico = async (app, sizes) => {
  const list = []; for (const s of sizes) list.push([s, await png(svg(app, { mask: 'app', art: s < 40 ? 'small' : 'art' }), s)]);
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
writeFileSync(file('apps/cashier/build/icon.png'), await png(svg('cashier', { mask: 'app' }), 512));
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }, res = (dir, f) => file('apps/kitchen/icons/res', dir, f);
for (const [d, k] of Object.entries(DENS)) {
  writeFileSync(res(`mipmap-${d}`, 'ic_launcher.png'), await png(svg('kitchen', { mask: 'app' }), 48 * k)); writeFileSync(res(`mipmap-${d}`, 'ic_launcher_round.png'), await png(svg('kitchen', { mask: 'round' }), 48 * k));
  writeFileSync(res(`mipmap-${d}`, 'ic_launcher_foreground.png'), await png(svg('kitchen', { bg: false, view: 1.5 }), 108 * k)); writeFileSync(res(`mipmap-${d}`, 'ic_launcher_background.png'), await png(svg('kitchen', { art: null, view: 1.5 }), 108 * k));
}
writeFileSync(res('drawable-xxhdpi', 'splash_icon.png'), await png(svg('kitchen', { bg: false, view: 1.5 }), 864)); // 288 dp, la pornirea aplicației
writeFileSync(res('values', 'ic_launcher_background.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#121317</color>\n</resources>\n');
writeFileSync(file('apps/kitchen/icons/icon-1024.png'), await png(svg('kitchen', { mask: 'app' }), 1024));

if (trial) { // foaie de privit: mare, la mărimile adevărate și pe un ecran de tabletă, cu cele două forme Android
  const u = b => `data:image/png;base64,${b.toString('base64')}`, cell = [];
  for (const app of Object.keys(ICONS)) {
    const big = u(await png(svg(app, { mask: 'app' }), 840)), row = []; for (const s of [128, 96, 64, 48, 40, 32, 24, 20, 16]) row.push([s, u(await png(svg(app, { mask: 'app', art: s < 40 ? 'small' : 'art' }), s))]);
    const fg = u(await png(svg(app, { bg: false, view: 1.5 }), 432)), back = u(await png(svg(app, { art: null, view: 1.5 }), 432)), mask = r => `<span style="position:relative;display:inline-block;width:144px;height:144px;overflow:hidden;border-radius:${r}"><img src="${back}" style="position:absolute;inset:-36px;width:216px"><img src="${fg}" style="position:absolute;inset:-36px;width:216px"></span>`;
    cell.push(`<div style="display:inline-flex;flex-direction:column;align-items:center;gap:22px;width:640px;padding:28px 0"><img src="${big}" width="420"><div style="display:flex;gap:20px;align-items:end">${row.map(([s, b]) => `<img src="${b}" width="${s}" height="${s}">`).join('')}</div><div style="display:flex;gap:16px;align-items:end">${row.filter(x => x[0] < 48).map(([s, b]) => `<img src="${b}" style="width:${s * 4}px;image-rendering:pixelated">`).join('')}</div><div style="display:flex;gap:24px">${mask('50%')}${mask('36%')}${mask('22%')}</div></div>`);
  }
  await page.setViewportSize({ width: 1280, height: 940 }); await page.setContent(`<body style="margin:0;background:linear-gradient(90deg,#0b0b0d 50%,#e9edf2 50%)">${cell.join('')}</body>`); await page.screenshot({ path: path.join(trial, 'foaie.png') });
}
await browser.close(); console.log('✔ iconițe generate');
