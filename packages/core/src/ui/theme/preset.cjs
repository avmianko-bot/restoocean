/** Preset Tailwind comun (Ocean Glass). Culorile „ocean" vin din variabile CSS, ca să existe și tema întunecată. */
const v = n => `rgb(var(--${n}) / <alpha-value>)`;
module.exports = {
  theme: { extend: { colors: { ocean: { 50: v('o50'), 100: v('o100'), 200: v('o200'), 500: v('o500'), 600: v('o600'), 700: v('o700'), ink: 'var(--ink)', ink2: 'var(--ink2)' } } } },
};
