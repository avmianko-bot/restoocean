/**
 * Pas PostCSS: regulile cu `:hover` se aplică doar unde există un mouse. Pe un ecran tactil `:hover` rămâne lipit de ultimul buton atins, de parcă ar fi încă apăsat.
 * Merge și pentru clasele Tailwind (`hover:…`), și pentru `ocean.css`; regulile puse deja într-un `@media (hover…)` rămân cum sunt.
 */
module.exports = () => ({
  postcssPlugin: 'hover-doar-cu-mouse',
  OnceExit(root, { AtRule }) {
    root.walkRules(/:hover/, rule => {
      for (let p = rule.parent; p; p = p.parent) if (p.type === 'atrule' && /hover/.test(p.params)) return;
      const hover = rule.selectors.filter(s => s.includes(':hover')), rest = rule.selectors.filter(s => !s.includes(':hover'));
      const media = new AtRule({ name: 'media', params: '(hover: hover)' }); media.append(rule.clone({ selectors: hover })); rule.after(media);
      if (rest.length) rule.selectors = rest; else rule.remove();
    });
  },
});
module.exports.postcss = true;
