import { zonesOf } from '../data';
import type { Best } from '../store';
import type { Level, Mode, Pick } from '../types';
import { DIFFS, idsOf, levelsOf, MODES } from './game';
import { MIXED, modeOf, nextRound, PICKS, pickOf, roundOf, type Leg, type Plan } from './run';

/**
 * Code d'une partie : graine, questions et score à battre, serrés en base 64 pour tenir dans un lien.
 * En cas de changement de format, augmenter FORMAT : les anciens codes seront refusés proprement.
 * L'Arcade a son propre numéro : la suite des questions et les points affichés viennent de la graine (4 depuis la 1.8.0).
 * Le quiz du mélange aussi : il dépend de la liste des modes (3 depuis le Liban).
 * Depuis la 1.9.0, tous les numéros ont changé : les versions d'avant ne savent pas enchaîner les manches et doivent demander une mise à jour.
 * Les liens de la 1.8.0 restent lisibles.
 */
const FORMAT = { fixe: 5, quiz: 6, arcade: 7 }, BEFORE: Record<number, number> = { 5: 1, 6: 3, 7: 4 }, formatOf = (m: Mode | 'melange', l: Level) => (l === 'arcade' ? FORMAT.arcade : m === 'melange' ? FORMAT.quiz : FORMAT.fixe), AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LEVELS: Level[] = [...DIFFS, 'arcade', 'quiz'], /** L'ordre compte : un nouveau mode s'ajoute à la fin, pour que les anciens liens restent lisibles. */
  ALL: (Mode | 'melange')[] = [...MODES.slice(0, 15), 'melange', ...MODES.slice(15)];
const MAX_LEGS = 127, MAX_IDS = 63;
export type Shared = Plan & { /** Score de la personne qui partage, absent quand la partie est envoyée avant d'être jouée. */ foe?: Best; /** Numéro de manche, absent des liens d'avant la 1.9.0. */ round?: number };

const lists = new Map<Pick, string[]>();
/** Lieux d'un mode dans un ordre fixe : une question s'écrit par son rang. */
const list = (p: Pick) => { if (!lists.has(p)) { const m = modeOf(p); lists.set(p, idsOf(m, zonesOf(m)[0].id, p === 'souverainete')); } return lists.get(p)!; };
const width = (p: Pick) => Math.ceil(Math.log2(list(p).length));
const hash = (s: string, h = 5381) => { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h; };
/** Empreinte des lieux : si les données ont changé, les rangs ne désignent plus les mêmes lieux. */
const print = (picks: Pick[]) => picks.reduce((h, p) => hash(list(p).join(), h), 5381) % 4096;
const used = (mode: Mode | 'melange', level: Level): Pick[] => (mode === 'melange' ? PICKS : [pickOf(mode, level)]);

export function encode(p: Plan, res: Best = { good: 0, total: 0, bonus: 0, time: 0 }): string {
  const bits: number[] = [], put = (v: number, n: number) => { const x = Math.max(0, Math.min(2 ** n - 1, Math.round(v))); for (let i = n - 1; i >= 0; i--) bits.push(Math.floor(x / 2 ** i) % 2); };
  const mixed = p.mode === 'melange', legs = p.legs.slice(0, MAX_LEGS);
  put(formatOf(p.mode, p.level), 4); put(ALL.indexOf(p.mode), 5); put(LEVELS.indexOf(p.level), 3); put(print(used(p.mode, p.level)), 12); put(p.seed, 30);
  put(res.good, 10); put(res.total, 10); put(res.bonus, 18); put(res.time, 14);
  if (mixed) for (const x of PICKS) put(p.picks.includes(x) ? 1 : 0, 1);
  put(legs.length, 7);
  for (const l of legs) {
    if (mixed) put(PICKS.indexOf(l.pick), 5); else put(l.ids.length, 6);
    for (const id of l.ids) put(list(l.pick).indexOf(id), width(l.pick));
  }
  let s = '';
  for (let i = 0; i < bits.length; i += 6) s += AB[[0, 1, 2, 3, 4, 5].reduce((a, k) => a * 2 + (bits[i + k] ?? 0), 0)];
  // Deux signes de contrôle repèrent un code tronqué ; le « z » final évite de finir par un tiret, que certaines messageries retirent.
  const h = hash(s) % 4096;
  return s + AB[h >> 6] + AB[h & 63] + 'z';
}

/** Retrouve le code dans un lien, un message entier ou un code seul. */
export function findCode(text: string): string | null {
  return /(?:[#?&]p=|cartequestion:\/\/p\/)([\w-]+)/.exec(text)?.[1] ?? (/^[\w-]{20,}$/.test(text.trim()) ? text.trim() : null);
}

/** Relit un code. « old » : la partie vient d'une version du jeu qui n'a pas les mêmes lieux. */
export function decode(code: string): Shared | 'bad' | 'old' {
  const s = code.slice(0, -3), h = hash(s) % 4096;
  if (!s || code.slice(-3) !== AB[h >> 6] + AB[h & 63] + 'z') return 'bad';
  let i = 0;
  const take = (n: number) => { let v = 0; for (let k = 0; k < n; k++, i++) v = v * 2 + ((AB.indexOf(s[Math.floor(i / 6)] ?? 'A') >> (5 - (i % 6))) & 1); return v; };
  const format = take(4), mode = ALL[take(5)], level = LEVELS[take(3)];
  if (!mode || !level) return 'bad';
  const now = formatOf(mode, level);
  if (format !== now && format !== BEFORE[now]) return 'old';
  if ( !(mode === 'melange' ? ['arcade', 'quiz'] : [...levelsOf(mode), 'arcade']).includes(level)) return 'bad';
  if (take(12) !== print(used(mode, level))) return 'old';
  const seed = take(30), foe = { good: take(10), total: take(10), bonus: take(18), time: take(14) }, mixed = mode === 'melange';
  const picks = mixed ? PICKS.filter(() => take(1)) : PICKS, n = take(7), legs: Leg[] = [];
  for (let k = 0; k < n; k++) {
    const pick = mixed ? PICKS[take(5)] : pickOf(mode, level), l = list(pick), c = mixed ? 1 : take(6);
    legs.push({ pick, ids: Array.from({ length: c }, () => l[take(width(pick))]) });
  }
  if (i > s.length * 6 || !picks.length || !legs.length || legs.some((l) => !l.ids.length || l.ids.length > MAX_IDS || l.ids.includes(undefined as any) || new Set(l.ids).size !== l.ids.length)) return 'bad';
  if (level !== 'arcade' && mixed && legs.length !== MIXED) return 'bad';
  return { mode, level, seed, picks, legs, foe: foe.total ? foe : undefined, round: format === now ? roundOf(seed) : undefined };
}

/** Code de la manche suivante : le même pour tous ceux qui ont joué celle-ci. */
export function nextCode(code: string): string | null {
  const d = decode(code);
  return typeof d === 'object' ? encode(nextRound(d)) : null;
}
