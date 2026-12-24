import { zonesOf } from '../data';
import type { Saved } from '../store';
import type { Diff, Level, Mode, Pick } from '../types';
import { EMPTY, learn, type Mem } from './collection';
import { buildGame, MODES, shuffle, type Game, type Question } from './game';

/** Une question et la carte qui va avec. Tant que `leg` ne change pas, la carte reste la même. */
export type Step = { game: Game; q: Question; leg: number };
export type Run = { /** Nombre de questions, ou null quand la partie n'a pas de fin prévue. */ total: number | null; lives: number | null; at: (i: number) => Step };
export const LIVES = 3;
/** Questions du Grand mélange. */
export const MIXED = 10;
/** Tout ce qu'on peut mélanger. */
export const PICKS: Pick[] = [...MODES, 'souverainete'];
const ramp = (i: number): Diff => (i < 10 ? 'facile' : i < 30 ? 'normal' : 'difficile');

/** Prépare une partie : un niveau, une Arcade sans fin ou un mélange de modes. */
export function makeRun(mode: Mode | 'melange', reg: string, level: Level, col: Saved['col'], picks: Pick[] = PICKS, rnd = Math.random): Run {
  if (mode === 'melange') return melange(level, col, picks, rnd);
  if (level !== 'arcade') {
    const game = buildGame(mode, reg, level as Diff, col[mode], rnd);
    return { total: game.questions.length, lives: null, at: (i) => ({ game, q: game.questions[i], leg: 0 }) };
  }
  // Arcade : des séries de plus en plus dures, sans reposer un lieu tant que la série en a d'autres.
  const steps: Step[] = [], asked = new Set<string>();
  let mem: Mem = col[mode] ?? EMPTY, leg = 0;
  const more = () => {
    const game = buildGame(mode, reg, ramp(steps.length), mem, rnd);
    let l = game.questions.filter((q) => !asked.has(q.id));
    if (!l.length) { asked.clear(); l = game.questions; }
    for (const q of l) { steps.push({ game, q, leg }); asked.add(q.id); }
    mem = learn(mem, l.map((q): [string, boolean] => [q.id, true])).mem;
    leg++;
  };
  return { total: null, lives: LIVES, at: (i) => { while (steps.length <= i) more(); return steps[i]; } };
}

function melange(level: Level, col: Saved['col'], picks: Pick[], rnd: () => number): Run {
  const arcade = level === 'arcade', steps: Step[] = [], asked = new Set<string>();
  let bag: Pick[] = [];
  const more = () => {
    // Chaque mode coché passe une fois avant qu'un autre ne revienne.
    if (!bag.length) { bag = shuffle(picks, rnd); const last = steps[steps.length - 1]; if (bag.length > 1 && last && bag[0] === kindOf(last.game)) bag.push(bag.shift()!); }
    const p = bag.shift()!, mode: Mode = p === 'souverainete' ? 'pays' : p, d: Diff = p === 'souverainete' ? p : arcade ? ramp(steps.length) : 'normal';
    const game = buildGame(mode, zonesOf(mode)[0].id, d, col[mode], rnd), free = shuffle(game.questions, rnd);
    const q = free.find((x) => !asked.has(p + x.id)) ?? free[0];
    asked.add(p + q.id);
    steps.push({ game, q, leg: steps.length });
  };
  return { total: arcade ? null : MIXED, lives: arcade ? LIVES : null, at: (i) => { while (steps.length <= i) more(); return steps[i]; } };
}
export const kindOf = (g: Game): Pick => (g.diff === 'souverainete' ? 'souverainete' : g.mode);
