import { settings } from './settings';
let ctx: AudioContext | null = null;
function tone(freqs: number[], dur = 0.16, gap = 0.02) {
  const s = settings.get(); if (!s.soundOn) return;
  try {
    ctx = ctx ?? new (window.AudioContext || (window as any).webkitAudioContext)();
    let t = ctx.currentTime;
    for (const f of freqs) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.25 * s.volume), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02); t += dur + gap;
    }
  } catch { /* audio indisponibil: ignorăm */ }
}
export const sound = {
  newOrder: () => { if (settings.get().soundNew) tone([660, 880]); },
  alert: () => { if (settings.get().soundAlert) tone([520, 440]); },
  done: () => tone([740], 0.12),
  test: () => tone([660, 880, 990]),
};
