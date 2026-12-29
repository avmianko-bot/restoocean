import { Loader2, Sparkles, type LucideProps } from 'lucide-react';

const MAP = { sparkles: Sparkles, loader: Loader2 } as const;
export type IconName = keyof typeof MAP;
/** Iconiță monocromă (stil linie, lucide) care preia culoarea textului și stă pe linia lui. */
export function Icon({ n, size = 18, ...p }: { n: IconName } & Omit<LucideProps, 'ref'>) {
  const C = MAP[n]; return <C size={size} strokeWidth={2} className="inline-block shrink-0 align-[-0.15em]" {...p} />;
}
