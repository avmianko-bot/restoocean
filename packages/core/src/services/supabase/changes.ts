/**
 * Anunțuri locale de scriere.
 * Realtime trimite evenimente doar pentru tabelele din publicația bazei de date (comenzi, meniu, stații, stoc…).
 * Categoriile, ingredientele, extra-urile și restaurantul nu sunt acolo, așa că după o scriere lista nu se reîncărca singură
 * (de ex. săgețile de la categorii păreau că nu fac nimic). Fiecare scriere anunță tabela, iar `useLive` se reîncarcă imediat.
 */
type Listener = (table: string) => void;
const listeners = new Set<Listener>();
export function onLocalChange(fn: Listener): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function notifyLocalChange(table: string): void { listeners.forEach(fn => fn(table)); }
