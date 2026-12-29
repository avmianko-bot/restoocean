import type { CSSProperties } from 'react';
import { useSettings, type Cook } from '@ro/core';

/** Culorile bucătarilor la Casier (RGB), în ordinea numerelor lor, cu numărul scris închis pe ele. Fără roșu (la pachet), galben (întârzie) și verdele etichetei „+”, ca o culoare să aibă un singur înțeles. */
export const COOK_COLORS = ['141 123 255', '255 134 54', '255 93 149', '38 198 183', '122 162 255', '205 164 116', '154 163 175'];
const GONE = COOK_COLORS.length - 1;   // un bucătar șters: gri
const styleOf = (i: number) => ({ '--ck': COOK_COLORS[i % COOK_COLORS.length] }) as CSSProperties;

/** Culoarea unui bucătar, de pus ca `style` lângă clasa `ck` sau `cook-mini`: cea aleasă la „Bucătari” sau, dacă nu s-a ales niciuna, cea a numărului lui. */
export function useCookColor() {
  const { cookColors } = useSettings(); const at = (k: Pick<Cook, 'id' | 'n'>) => cookColors[k.id] ?? (k.n - 1) % COOK_COLORS.length;
  return { at, style: (k?: Pick<Cook, 'id' | 'n'>) => styleOf(k ? at(k) : GONE), styleOf };
}
