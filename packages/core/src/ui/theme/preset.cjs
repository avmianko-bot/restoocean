/** Preset Tailwind comun. Culorile vin din variabile CSS (vezi ocean.css), ca să existe tema întunecată și cea deschisă; mărimile sunt puțin mai mari decât cele obișnuite, pentru că scrisul aplicației e îngust. */
const v = n => `rgb(var(--${n}) / <alpha-value>)`;
module.exports = {
  theme: { extend: {
    colors: { ocean: { 50: v('o50'), 100: v('o100'), 200: v('o200'), 500: v('o500'), 600: v('o600'), 700: v('o700'), ink: 'var(--ink)', ink2: 'var(--ink2)' }, panel: 'var(--panel)', panel2: 'var(--panel2)', panel3: 'var(--panel3)', line: 'var(--line)', off: 'var(--off)' },
    fontSize: { xs: ['.8125rem', '1.2'], sm: ['.9375rem', '1.25'], base: ['1.0625rem', '1.25'], lg: ['1.1875rem', '1.25'], xl: ['1.3125rem', '1.2'], '2xl': ['1.5rem', '1.15'], '3xl': ['1.875rem', '1.1'], '4xl': ['2.25rem', '1.05'] },
    borderRadius: { md: '.375rem', lg: '.5rem', xl: '.5rem', '2xl': '.625rem', '3xl': '.875rem' },
  } },
};
