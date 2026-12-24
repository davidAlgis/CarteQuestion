import type { Best, Saved } from '../store';
import type { Mode } from '../types';

/** Mémoire d'un mode : nombre de parties jouées, et pour chaque lieu posé : partie x 4 + trouvé (1) + à revoir (2). */
export type Mem = { g: number; s: Record<string, number> };
export type Seen = [id: string, ok: boolean][];
export const EMPTY: Mem = { g: 0, s: {} };
export const isFound = (m: Mem | undefined, id: string) => !!m && ((m.s[id] ?? 0) & 1) === 1;
export const toReview = (m: Mem | undefined, id: string) => !!m && ((m.s[id] ?? 0) & 2) === 2;
/** Nombre de parties écoulées depuis que le lieu a été posé (1 = la partie précédente). */
export const age = (m: Mem, id: string) => m.g + 1 - (m.s[id] >> 2);
/** Nombre de lieux posés depuis chaque lieu, d'après l'ordre des parties : 0 = vu à la dernière partie, infini = jamais vu. */
export function since(m: Mem): (id: string) => number {
  const by = new Map<number, number>();
  for (const k in m.s) { const g = m.s[k] >> 2; by.set(g, (by.get(g) ?? 0) + 1); }
  const after = new Map<number, number>();
  let n = 0;
  for (const g of [...by.keys()].sort((a, b) => b - a)) { after.set(g, n); n += by.get(g)!; }
  return (id) => (id in m.s ? after.get(m.s[id] >> 2)! : Infinity);
}
export const countFound = (m?: Mem) => { let n = 0; if (m) for (const k in m.s) n += m.s[k] & 1; return n; };

/** Retient une partie. Un lieu trouvé reste acquis, même raté plus tard : il revient seulement à la révision. */
export function learn(m: Mem | undefined, seen: Seen): { mem: Mem; fresh: number } {
  const g = (m?.g ?? 0) + 1, s = { ...m?.s };
  let fresh = 0;
  for (const [id, ok] of seen) { if (ok && !(s[id] & 1)) fresh++; s[id] = g * 4 + (ok || s[id] & 1 ? 1 : 0) + (ok ? 0 : 2); }
  return { mem: { g, s }, fresh };
}

/** Range les lieux posés dans la collection de leur mode. */
export function learnAll(col: Saved['col'], seen: [Mode, string, boolean][]): { col: Saved['col']; fresh: number } {
  const out = { ...col };
  let fresh = 0;
  for (const m of new Set(seen.map((x) => x[0]))) { const l = learn(col[m], seen.filter((x) => x[0] === m).map((x): [string, boolean] => [x[1], x[2]])); out[m] = l.mem; fresh += l.fresh; }
  return { col: out, fresh };
}

/** Seuils de bonnes réponses pour le bronze, l'argent et l'or. */
export const MEDALS = [0.5, 0.75, 0.9];
export const medalOf = (b?: Pick<Best, 'good' | 'total'>) => (b ? MEDALS.filter((x) => b.good >= Math.ceil(b.total * x)).length : 0);
/** Prochaine médaille à gagner après le record, et bonnes réponses qui manquaient dans cette partie. */
export function nextMedal(best: Best | undefined, res: Best): { medal: number; miss: number } | null {
  const k = Math.max(medalOf(best), medalOf(res));
  return k === MEDALS.length ? null : { medal: k + 1, miss: Math.ceil(res.total * MEDALS[k]) - res.good };
}
