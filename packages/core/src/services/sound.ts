import { settings } from './settings';
import { toneById } from './tones';
let ctx: AudioContext | null = null;
function tone(freqs: number[], dur = 0.16, gap = 0.02, loud = false, wave: OscillatorType = 'sine') {
  const s = settings.get(); if (!s.soundOn) return;
  try {
    ctx = ctx ?? new (window.AudioContext || (window as any).webkitAudioContext)();
    let t = ctx.currentTime;
    for (const f of freqs) {
      if (!f) { t += dur + gap; continue; }
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = wave; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (loud ? 0.7 : 0.25) * Math.max(s.volume, loud ? 0.8 : 0)), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02); t += dur + gap;
    }
  } catch { /* audio indisponibil: ignorăm */ }
}
export function playTone(id: string) { const x = toneById(id); tone(x.notes, x.nd * 0.85, x.nd * 0.15, true, x.wave === 'saw' ? 'sawtooth' : x.wave); }
export const sound = {
  playTone,
  newOrder: () => { if (settings.get().soundNew) playTone(settings.get().ringtone); },
  alert: () => { if (settings.get().soundAlert) tone([520, 440, 520, 440], 0.2, 0.04, true, 'square'); },
  done: () => tone([740], 0.12),
  test: () => tone([660, 880, 990]),
};
