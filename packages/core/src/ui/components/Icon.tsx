import { Archive, Ban, Camera, Check, Eye, Hourglass, Image, Lock, Monitor, Package, Pencil, Plus, Rocket, Smartphone, Sparkles, Timer, Trash2, TriangleAlert, Undo2, Utensils, UtensilsCrossed, Waves, X, Carrot, FolderTree, Loader2, CornerDownLeft, type LucideProps } from 'lucide-react';

const MAP = { waves: Waves, menu: UtensilsCrossed, food: Utensils, carrot: Carrot, folders: FolderTree, plus: Plus, edit: Pencil, camera: Camera, monitor: Monitor, phone: Smartphone,
  warn: TriangleAlert, box: Package, rocket: Rocket, archive: Archive, undo: Undo2, check: Check, x: X, ban: Ban, lock: Lock, hourglass: Hourglass, timer: Timer, trash: Trash2, eye: Eye, image: Image, sparkles: Sparkles, loader: Loader2, enter: CornerDownLeft } as const;
export type IconName = keyof typeof MAP;
/** Iconiță monocromă (stil linie, lucide) care preia culoarea textului. */
export function Icon({ n, size = 18, ...p }: { n: IconName } & Omit<LucideProps, 'ref'>) {
  const C = MAP[n]; return <C size={size} strokeWidth={1.75} className="inline-block shrink-0 align-[-0.15em]" {...p} />;
}
