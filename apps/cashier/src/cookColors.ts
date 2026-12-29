import type { CSSProperties } from 'react';
import { useSettings, type Cook } from '@ro/core';

/** Culorile bucătarilor la Casier (RGB), în ordinea numerelor lor. Fără roșu (la pachet), galben (întârzie) și verdele etichetei „+”, ca o culoare să aibă un singur înțeles. */
export const COOK_COLORS = ['139 92 246', '234 88 12', '219 39 119', '13 148 136', '79 70 229', '146 100 44', '100 116 139'];
const GONE = COOK_COLORS.length - 1;   // un bucătar șters: gri
const styleOf = (i: number) => ({ '--ck': COOK_COLORS[i % COOK_COLORS.length] }) as CSSProperties;

/** Culoarea unui bucătar, de pus ca `style` lângă clasa `ck`, `cook-mini` sau `cook-box`: cea aleasă la „Bucătari” sau, dacă nu s-a ales niciuna, cea a numărului lui. */
export function useCookColor() {
  const { cookColors } = useSettings(); const at = (k: Pick<Cook, 'id' | 'n'>) => cookColors[k.id] ?? (k.n - 1) % COOK_COLORS.length;
  return { at, style: (k?: Pick<Cook, 'id' | 'n'>) => styleOf(k ? at(k) : GONE), styleOf };
}
