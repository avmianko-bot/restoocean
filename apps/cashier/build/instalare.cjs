// Rulat de electron-builder înainte de împachetare („beforePack”).
// Programul de instalare făcut de electron-builder 25 se poate închide singur la prima instalare pe un calculator (0xC0000005): copiază 16 KB dintr-un text
// mult mai scurt, adică și din memorie care nu e a lui. Ce copiază nici nu folosește, așa că rândul acela iese.
// În electron-builder 26 e reparat: la trecerea la el, fișierul acesta nu mai e de folos.
const fs = require('node:fs'), path = require('node:path');
const FILE = path.join(path.dirname(require.resolve('app-builder-lib/package.json')), 'templates', 'nsis', 'multiUser.nsh');
const BAD = "System::Call '*$2(&w${NSIS_MAX_STRLEN} .s)'", NOTE = '# scos de apps/cashier/build/instalare.cjs';

module.exports = function beforePack() {
  const text = fs.readFileSync(FILE, 'utf8');
  if (text.includes(BAD)) fs.writeFileSync(FILE, text.replace(BAD, () => NOTE));
  else if (!text.includes(NOTE)) throw new Error('multiUser.nsh arată altfel decât în electron-builder 25: vezi dacă mai e nevoie de build/instalare.cjs');
};
