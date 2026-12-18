/** Soneriile disponibile (același tabel e folosit și de scripts/apply-icons.mjs pentru sunetul notificării de sistem). */
export type Wave = 'sine' | 'square' | 'saw';
export interface Tone { id: string; notes: number[]; nd: number; wave: Wave }
export const TONES: Tone[] = [
  { id: 'bell', notes: [988, 784, 988, 784, 988, 1319], nd: 0.28, wave: 'sine' },
  { id: 'alarm', notes: [880, 1320, 880, 1320, 880, 1320], nd: 0.2, wave: 'square' },
  { id: 'siren', notes: [600, 900, 600, 900, 600, 900], nd: 0.3, wave: 'saw' },
  { id: 'gong', notes: [196, 196, 294], nd: 0.7, wave: 'sine' },
  { id: 'beep', notes: [1000, 0, 1000, 0, 1000, 0, 1000], nd: 0.12, wave: 'square' },
  { id: 'classic', notes: [660, 880, 660, 880], nd: 0.3, wave: 'sine' },
];
export const toneById = (id: string) => TONES.find(x => x.id === id) ?? TONES[0];
