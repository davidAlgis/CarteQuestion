import { zonesOf } from '../data';
import type { Saved } from '../store';
import type { Diff, Level, Mode, Pick } from '../types';
import { EMPTY, learn, learnAll, type Mem } from './collection';
import { layGame, MODES, pickIds, pickRamp, SHOWN, type Game, type Question } from './game';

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
/** Modes à cocher soi-même dans le Grand mélange. */
export const OPT_IN: Pick[] = ['lbreg', 'lbville', 'jppref', 'jpville'];
/** Modes cochés par le joueur. */
export const chosen = (s: Saved) => PICKS.filter((p) => (OPT_IN.includes(p) ? !!s.on?.includes(p) : !s.off?.includes(p)));
/** Ce qu'il faut enregistrer pour une sélection. */
export const choice = (l: Pick[]): Partial<Saved> => ({ off: PICKS.filter((p) => !OPT_IN.includes(p) && !l.includes(p)), on: OPT_IN.filter((p) => l.includes(p)) });
/** Graines possibles : 30 bits. */
export const SEEDS = 2 ** 30;
/** Manches d'une même suite. La graine porte le numéro de manche : ouvrir n'importe laquelle suffit pour retrouver les suivantes. */
export const ROUNDS = 32;
const SERIES = 8;
export const newSeed = () => Math.floor(Math.random() * (SEEDS / ROUNDS)) * ROUNDS;
export const roundOf = (seed: number) => (seed % ROUNDS) + 1;
/** Graine de la manche suivante. Après la dernière, une nouvelle suite commence, la même pour tous. */
const following = (seed: number) => (seed % ROUNDS < ROUNDS - 1 ? seed + 1 : Math.floor(rng(seed, 0)() * (SEEDS / ROUNDS)) * ROUNDS + 1);
/** Lieux posés dans une partie, sans ceux qui ne se collectionnent pas. En Arcade, on compte 24 questions, quel que soit le parcours des joueurs. */
const OPENING = 24;
const posed = (r: Run) => Array.from({ length: r.total ?? OPENING }, (_, i) => r.at(i)).filter((s) => s.game.diff !== 'souverainete').map((s): [Mode, string, boolean] => [s.game.mode, s.q.id, true]);
/**
 * Manche suivante d'une partie partagée. Elle ne dépend que du lien, jamais du joueur : tous ceux qui rejouent ont la même.
 * Les manches précédentes de la même série de 8 sont refaites pour ne pas reposer les mêmes lieux ; la première, choisie d'après
 * la collection de son auteur, ne peut pas l'être et n'est donc pas prise en compte.
 */
export function nextRound(p: Omit<Plan, 'legs'>): Plan {
  const seed = following(p.seed), at = seed % ROUNDS, first = seed - (at % SERIES) + (at < SERIES ? 1 : 0);
  let col: Saved['col'] = {};
  for (let s = first; ; s++) {
    const r = makeRun(p.mode, p.level, col, p.picks, s), l = posed(r);
    if (s === seed) return r.plan();
    col = learnAll(col, l).col;
  }
}
const ramp = (i: number): Diff => (i < 10 ? 'facile' : i < 30 ? 'normal' : 'difficile');
/** Difficulté de la question i, de 0 à 1 : elle monte à chaque question, jusqu'au maximum à la 40e en Arcade. Le quiz de 10 questions s'arrête aux deux tiers. */
const level01 = (i: number, arcade: boolean) => Math.min(1, i / (arcade ? 40 : 13));
/** Dans un mélange, difficulté à partir de laquelle un mode entre en jeu : les lieux contestés ou les stations de métro ne tombent pas au début. */
export const ENTRY: Record<Pick, number> = { pays: 0, drapeau: 0, capitale: 0, ville: 0, devise: 0.1, fleuve: 0.1, villefr: 0.1, usa: 0.2, usville: 0.15, pref: 0.2, dept: 0.25, mix: 0.35, rues: 0.35, metro: 0.4, alsace: 0.4, lbville: 0.35, lbreg: 0.4, jpville: 0.3, jppref: 0.35, sspref: 0.45, souverainete: 0.6 };
/** Questions posées sur une même carte en Arcade. */
const legSize = (i: number) => (i < 10 ? 5 : i < 20 ? 10 : i < 35 ? 15 : 25);
/** Points affichés en Arcade à partir de la question i : 20 au départ, 100 à la 40e. */
export const shownAt = (i: number) => Math.min(SHOWN, 20 + 2 * i);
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
  const lately: string[] = [], first = Math.min(...picks.map((p) => ENTRY[p]));
  let mem: Mem = (mixed ? undefined : col[mode]) ?? EMPTY;
  const diffAt = (p: Pick): Diff => (p === 'souverainete' ? p : arcade ? ramp(steps.length) : mixed ? 'normal' : (level as Diff));
  const choose = (rnd: () => number): Leg => {
    if (!mixed) {
      const pick = pickOf(mode, level), reg = zonesOf(mode)[0].id, i = steps.length;
      if (!arcade) return { pick, ids: pickIds(mode, reg, diffAt(pick), mem, rnd) };
      const ts = Array.from({ length: legSize(i) }, (_, k) => level01(i + k, true));
      const ids = pickRamp(mode, reg, false, ts, mem, (q) => asked.has(pick + q.id), rnd);
      // Tous les lieux sont passés : on repart, en évitant seulement ceux de la carte précédente.
      if (ids.some((id) => asked.has(pick + id))) { const last = new Set(legs[legs.length - 1].ids); asked.clear(); for (const id of last) asked.add(pick + id); }
      return { pick, ids };
    }
    // Les modes les plus durs n'entrent qu'en cours de route, et un mode ne revient qu'après la plupart des autres.
    const t = level01(steps.length, arcade), open = picks.filter((p) => ENTRY[p] - first <= t + 1e-9);
    const rest = new Set(legs.slice(-Math.min(open.length - 1, Math.ceil(open.length * 0.7)) || legs.length).map((l) => l.pick));
    const ready = open.filter((p) => !rest.has(p)), pick = ready[Math.floor(rnd() * ready.length)], m = modeOf(pick), start = ENTRY[pick] - first;
    // Un même pays ne revient pas tout de suite sous une autre forme : drapeau, puis capitale, puis devise.
    const skip = (q: Question) => asked.has(pick + q.id) || (q.answers.length < 4 && q.answers.some((a) => lately.includes(a)));
    return { pick, ids: pickRamp(m, zonesOf(m)[0].id, pick === 'souverainete', [(t - start) / Math.max(0.2, 1 - start)], col[m] ?? EMPTY, skip, rnd, true) };
  };
  const more = () => {
    const k = legs.length, leg = given[k] ?? choose(rng(seed, 2 * k)), m = modeOf(leg.pick);
    const game = layGame(m, zonesOf(m)[0].id, diffAt(leg.pick), leg.ids, rng(seed, 2 * k + 1), arcade ? shownAt(steps.length) : SHOWN);
    legs.push(leg);
    for (const q of game.questions) { steps.push({ game, q, leg: k }); asked.add(leg.pick + q.id); if (mixed) { lately.push(...(q.answers.length < 4 ? q.answers : [])); lately.splice(0, lately.length - 25); } }
    mem = learn(mem, leg.ids.map((id): [string, boolean] => [id, true])).mem;
  };
  more();
  return {
    total: arcade ? null : mixed ? MIXED : steps.length, lives: arcade ? LIVES : null,
    at: (i) => { while (steps.length <= i) more(); return steps[i]; },
    plan: () => ({ mode, level, seed, picks, legs }),
  };
}
