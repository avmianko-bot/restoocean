// Regenerează sloganul, descrierea și „Ce e nou" din fișele magazinului (store/*.md) din packages/core/src/changelog.ts.
// Rulează din rădăcina repo-ului:  node scripts/gen-store.mjs
import { build } from 'esbuild'; import { readFileSync, writeFileSync } from 'node:fs';
const out = await build({ entryPoints: ['packages/core/src/changelog.ts'], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error' });
const { APP_INFO } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const heads = { ro: 'Ce e nou în', sk: 'Čo je nové v', 'zh-CN': '新增内容 ·' };
const langOf = (h) => h.startsWith('## Rom') ? 'ro' : h.startsWith('## Slov') ? 'sk' : 'zh-CN';
for (const app of ['cashier', 'kitchen']) {
  const f = `store/${app}.md`; const ver = JSON.parse(readFileSync(`apps/${app}/package.json`, 'utf8')).version;
  const lines = readFileSync(f, 'utf8').split('\n'); const res = []; let lang = null; let descNext = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith('## ')) lang = langOf(l);
    if (lang && l.startsWith('**')) { res.push(`**${APP_INFO[app].tagline[lang]}**`); descNext = true; continue; }   // slogan
    if (lang && descNext && l.trim() !== '') { res.push(APP_INFO[app].description[lang]); descNext = false; continue; } // descriere
    if (lang && l.startsWith('### ')) {
      res.push(`### ${heads[lang]} ${ver}`); res.push(...APP_INFO[app].whatsNew.map(w => `- ${w[lang]}`));
      while (i + 1 < lines.length && lines[i + 1].startsWith('- ')) i++;
      continue;
    }
    res.push(l);
  }
  writeFileSync(f, res.join('\n').replace(/(# RestoOcean [^·]*· versiunea )[\d.]+/, `$1${ver}`).replace(/(-Setup-)[\d.]+(\.exe)/g, `$1${ver}$2`));
}
console.log('✔ fișe magazin actualizate');
