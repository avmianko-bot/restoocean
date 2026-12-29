/**
 * Culoarea aplicației (accentul): butoane, meniul activ, bare de progres, selecții.
 * Albastrul de la început este cel din foaia de stil (nu se schimbă nimic); pentru celelalte culori se calculează aici variabilele CSS
 * (nuanțele accentului, suprafețele temei deschise, culoarea textului), separat pentru tema deschisă și cea întunecată.
 */
export interface AccentPreset { id: string; /** null = albastrul aplicației */ hex: string | null; swatch: string }
export const BLUE = '#2F6DF6';
export const ACCENTS: AccentPreset[] = [
  { id: 'blue', hex: null, swatch: BLUE },
  { id: 'ocean', hex: '#0EA5E9', swatch: '#0EA5E9' },
  { id: 'green', hex: '#10B981', swatch: '#10B981' },
  { id: 'orange', hex: '#F97316', swatch: '#F97316' },
  { id: 'red', hex: '#EF4444', swatch: '#EF4444' },
  { id: 'violet', hex: '#8B5CF6', swatch: '#8B5CF6' },
  { id: 'pink', hex: '#EC4899', swatch: '#EC4899' },
  { id: 'gold', hex: '#D99A0B', swatch: '#D99A0B' },
  { id: 'graphite', hex: '#71717A', swatch: '#71717A' },
];

type RGB = [number, number, number];
const HEX = /^#[0-9a-f]{6}$/i;
export const isHexColor = (v: unknown): v is string => typeof v === 'string' && HEX.test(v);

function rgbToHsl([r, g, b]: RGB): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hslToRgb(h: number, s: number, l: number): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s, hp = (((h % 360) + 360) % 360) / 60, x = c * (1 - Math.abs((hp % 2) - 1)), m = l - c / 2;
  const [r, g, b] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
const lum = ([r, g, b]: RGB) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrastWithWhite = (c: RGB) => 1.05 / (lum(c) + 0.05);
const tri = (c: RGB) => `${c[0]} ${c[1]} ${c[2]}`;
const hex = (c: RGB) => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

/** Variabilele CSS ale unui accent, pentru tema deschisă sau cea întunecată (`tint` = suprafețele întunecate capătă nuanța culorii, în loc de grafit). */
export function accentVars(color: string, dark: boolean, tint = false): Record<string, string> | null {
  if (!isHexColor(color)) return null;
  const src: RGB = [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
  const [h, s, l0] = rgbToHsl(src);
  const neutral = s < 0.12;                                   // gri / grafit: suprafețe și text fără nuanță
  let l = Math.min(Math.max(l0, 0.3), 0.68); let ac1 = hslToRgb(h, s, l);
  while (contrastWithWhite(ac1) < 2.7 && l > 0.3) { l -= 0.02; ac1 = hslToRgb(h, s, l); }   // textul alb de pe butoane rămâne lizibil (galben/verde deschis se închid puțin)
  const s2 = l0 > 0.52 ? s * 0.87 : Math.min(1, s + 0.04);    // roșu / roz / violet: puțin mai stins, ca să nu fie „neon”
  let l2 = Math.max(0.16, l - 0.04), ac2 = hslToRgb(h, s2, l2);
  while (contrastWithWhite(ac2) < 3.9 && l2 > 0.16) { l2 -= 0.01; ac2 = hslToRgb(h, s2, l2); }
  const v: Record<string, string> = { '--ac0': tri(hslToRgb(h, s, Math.min(0.76, l + 0.1))), '--ac1': tri(ac1), '--ac2': tri(ac2) };
  const put = (sat: number, tones: Record<string, number>) => { for (const [k, light] of Object.entries(tones)) v[k] = hex(hslToRgb(h, sat, light)); };
  if (dark) {
    v['--o700'] = tri(hslToRgb(h, neutral ? 0.04 : Math.min(1, s + 0.1), 0.78));
    if (tint) put((neutral ? 0.06 : Math.min(s, 0.9)) * 0.33, { '--bg': 0.055, '--panel': 0.095, '--panel2': 0.135, '--panel3': 0.19, '--line': 0.175, '--line2': 0.28, '--ink2': 0.72 });
  } else {
    let dk = 0.4, ink = hslToRgb(h, Math.min(1, s), dk); while (contrastWithWhite(ink) < 5.5 && dk > 0.16) { dk -= 0.01; ink = hslToRgb(h, Math.min(1, s), dk); }
    v['--o700'] = tri(ink); const t = neutral ? 0.05 : Math.min(s, 0.8);
    put(t * 0.42, { '--bg': 0.925, '--panel2': 0.965, '--panel3': 0.905, '--line': 0.905, '--line2': 0.79 }); put(t * 0.2, { '--ink2': 0.32 });
  }
  return v;
}

const KEYS = ['--ok0', '--ok1', '--ok2', '--ok-fg', '--go-bg', '--go-fg', '--go-ico', '--ac0', '--ac1', '--ac2', '--o700', '--bg', '--panel', '--panel2', '--panel3', '--line', '--line2', '--ink2'];
/** Pune (sau scoate) culorile accentului pe documentul curent. `null` = albastrul din foaia de stil; `tint` = fundal întunecat colorat; `done` = culoarea pentru „Gata” și „Servită” (null = la fel ca aplicația). */
export function applyAccent(color: string | null, dark: boolean, tint = false, done: string | null = null) {
  const st = document.documentElement.style;
  KEYS.forEach(k => st.removeProperty(k));
  const v = color ? accentVars(color, dark, tint) : dark && tint ? accentVars(BLUE, true, true) : null;
  if (v && !color) for (const k of ['--ac0', '--ac1', '--ac2', '--o700']) delete v[k];   // accentul rămâne exact cel din foaia de stil
  if (v) for (const [k, val] of Object.entries(v)) st.setProperty(k, val);
  const d = done && accentVars(done, dark); if (!d) return;
  [0, 1, 2].forEach(i => st.setProperty(`--ok${i}`, d[`--ac${i}`])); st.setProperty('--ok-fg', `rgb(${d['--o700']})`);
  st.setProperty('--go-bg', `rgb(${d['--ac2']})`); st.setProperty('--go-fg', '#fff'); st.setProperty('--go-ico', '#fff');
}
