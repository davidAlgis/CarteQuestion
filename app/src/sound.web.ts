import { RECIPES, type Snd } from './sound-recipes';
let ctx: AudioContext | null = null;
let on = true;
export const setSound = (v: boolean) => { on = v; };
export function play(k: Snd) {
  if (!on) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    for (const [f, t, d, v] of RECIPES[k]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + d + 0.02);
    }
  } catch { /* son indisponible */ }
}
