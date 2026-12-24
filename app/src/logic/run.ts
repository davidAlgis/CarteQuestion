import { zonesOf } from '../data';
import type { Saved } from '../store';
import type { Diff, Level, Mode, Pick } from '../types';
import { EMPTY, learn, type Mem } from './collection';
import { layGame, MODES, pickIds, shuffle, type Game, type Question } from './game';

/** Une question et la carte qui va avec. Tant que `leg` ne change pas, la carte reste la même. */
export type Step = { game: Game; q: Question; leg: number };
/** Une série de questions posées sur une même carte. Avec la graine, elle suffit à refaire la carte à l'identique. */
export type Leg = { pick: Pick; ids: string[] };
/** Tout ce qu'il faut pour rejouer la même partie (voir share-code.ts). */
export type Plan = { mode: Mode | 'melange'; level: Level; seed: number; picks: Pick[]; legs: Leg[] };
export type Run = { /** Nombre de questions, ou null quand la partie n'a pas de fin prévue. */ total: number | null; lives: number | null; at: (i: number) => Step; plan: () => Plan };
export const LIVES = 3;
/** Questions du Grand mélange. */
export const MIXED = 10;
/** Tout ce qu'on peut mélanger. */
export const PICKS: Pick[] = [...MODES, 'souverainete'];
/** Graines possibles : 30 bits. */
export const SEEDS = 2 ** 30;
export const newSeed = () => Math.floor(Math.random() * SEEDS);
const ramp = (i: number): Diff => (i < 10 ? 'facile' : i < 30 ? 'normal' : 'difficile');
export const modeOf = (p: Pick): Mode => (p === 'souverainete' ? 'pays' : p);
export const pickOf = (mode: Mode, level: Level): Pick => (level === 'souverainete' ? level : mode);

/** Hasard reproductible (mulberry32) : même graine et même série, mêmes tirages sur tous les appareils. */
export function rng(seed: number, k: number) {
  let a = Math.imul(seed ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b) | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Prépare une partie : un niveau, une Arcade sans fin ou un mélange de modes.
 * Les questions sont choisies d'après la collection du joueur. Pour une partie partagée, elles viennent de `plan.legs` ;
 * au-delà (Arcade), la graine seule décide, pour que tous ceux qui la rejouent aient la même suite.
 */
export function makeRun(mode: Mode | 'melange', level: Level, mine: Saved['col'], picks: Pick[] = PICKS, seed = newSeed(), given: Leg[] = []): Run {
  const arcade = level === 'arcade', mixed = mode === 'melange', col = given.length ? {} : mine;
  const legs: Leg[] = [], steps: Step[] = [], asked = new Set<string>();
  let bag: Pick[] = [], mem: Mem = (mixed ? undefined : col[mode]) ?? EMPTY;
  const diffAt = (p: Pick): Diff => (p === 'souverainete' ? p : arcade ? ramp(steps.length) : mixed ? 'normal' : (level as Diff));
  const choose = (rnd: () => number): Leg => {
    if (!mixed) {
      const pick = pickOf(mode, level), all = pickIds(mode, zonesOf(mode)[0].id, diffAt(pick), mem, rnd);
      let ids = all.filter((id) => !asked.has(pick + id));
      if (!ids.length) { asked.clear(); ids = all; }
      return { pick, ids };
    }
    // Chaque mode coché passe une fois avant qu'un autre ne revienne.
    if (!bag.length) { bag = shuffle(picks, rnd); if (bag.length > 1 && bag[0] === legs[legs.length - 1]?.pick) bag.push(bag.shift()!); }
    const pick = bag.shift()!, m = modeOf(pick), free = shuffle(pickIds(m, zonesOf(m)[0].id, diffAt(pick), col[m] ?? EMPTY, rnd), rnd);
    return { pick, ids: [free.find((id) => !asked.has(pick + id)) ?? free[0]] };
  };
  const more = () => {
    const k = legs.length, leg = given[k] ?? choose(rng(seed, 2 * k)), m = modeOf(leg.pick);
    const game = layGame(m, zonesOf(m)[0].id, diffAt(leg.pick), leg.ids, rng(seed, 2 * k + 1));
    legs.push(leg);
    for (const q of game.questions) { steps.push({ game, q, leg: k }); asked.add(leg.pick + q.id); }
    mem = learn(mem, leg.ids.map((id): [string, boolean] => [id, true])).mem;
  };
  more();
  return {
    total: arcade ? null : mixed ? MIXED : steps.length, lives: arcade ? LIVES : null,
    at: (i) => { while (steps.length <= i) more(); return steps[i]; },
    plan: () => ({ mode, level, seed, picks, legs }),
  };
}
