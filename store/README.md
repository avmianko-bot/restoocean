# Fișe pentru magazinul propriu de aplicații
Aplicații: `cashier` (.exe Windows) și `kitchen` (APK Android).

- **Texte** (RO / SK / 中文): descrierea scurtă, „Despre aplicație” și „Ce e nou” stau în `packages/core/src/changelog.ts` și apar și în aplicație, la Setări › Versiune. `node scripts/gen-store.mjs` le scrie în `store/cashier.md`, `store/kitchen.md` și în `store/noutati.md` (textul paginii de pe GitHub › Releases, folosit de workflow-ul „Build RestoOcean”).
- **Iconițe**: `store/icons/` (SVG, PNG 512 și 1024 cu colțuri rotunde, PNG 1024 pătrat). Le face `node scripts/gen-icons.mjs`, împreună cu iconița Windows și cu cele Android.
- **Capturi de ecran** (1920×1200, ecrane adevărate cu comenzi de exemplu, puse în ramă), în `store/screenshots/`: `kitchen-1.png` (tableta pe orizontală), `kitchen-2.png` (tableta pe vertical și telefonul), `cashier-1.png` („Comandă nouă”), `cashier-2.png` („Comenzi”). Celelalte imagini din dosar sunt din versiuni vechi.
