import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import type { Snd } from './sound-recipes';
const SRC: Record<Snd, number> = { tap: require('../assets/snd/tap.wav'), good: require('../assets/snd/good.wav'), bad: require('../assets/snd/bad.wav'), tick: require('../assets/snd/tick.wav'), end: require('../assets/snd/end.wav') };
const players: Partial<Record<Snd, AudioPlayer>> = {};
let on = true;
export const setSound = (v: boolean) => { on = v; };
void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
export function play(k: Snd) {
  if (!on) return;
  try {
    const p = (players[k] ??= createAudioPlayer(SRC[k]));
    void p.seekTo(0);
    p.play();
  } catch { /* son indisponible */ }
}
