import { requireOptionalNativeModule } from 'expo';
import type { Snd } from './sound-recipes';
const Son = requireOptionalNativeModule<{ play(k: Snd): void }>('Son');
let on = true;
export const setSound = (v: boolean) => { on = v; };
export function play(k: Snd) { if (on) try { Son?.play(k); } catch { /* son indisponible */ } }
