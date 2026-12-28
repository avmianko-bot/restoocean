# Fișe pentru magazinul propriu de aplicații · RestoOcean 1.1.0
Textele (RO / SK / 中文) sunt în `packages/core/src/changelog.ts` și apar și în aplicație la Setări › Despre.
Aplicații: `cashier` (.exe Windows) și `kitchen` (APK Android).

Capturi de ecran (2 / aplicație, 1920x1200, rulate din aplicațiile reale cu date de exemplu): `store/screenshots/<app>-1.png`, `<app>-2.png`.

Secțiunea „Ce e nou" din fișele `store/*.md` se regenerează cu `node scripts/gen-store.mjs` (din `changelog.ts`).
`store/noutati.md` e textul paginii de pe GitHub › Releases; îl scrie același script și îl folosește workflow-ul „Build RestoOcean”.
