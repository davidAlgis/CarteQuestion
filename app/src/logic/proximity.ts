import type { Position } from 'geojson';
import { ADM, CITIES, COUNTRIES, geo, SOVS, SPOTS } from '../data';
import type { Kind, Pt } from '../types';
import type { Game, Question } from './game';
import { lines, near, shapes } from './geo';

/** Une erreur « tout près » garde la moitié des points, une erreur « pas loin » un quart. */
export type Close = { part: 0 | 0.25 | 0.5; /** Distance entre le doigt et la bonne réponse. */ km: number; /** Frontière commune. */ next: boolean };

const rings = new Map<string, Map<string, Position[][]>>();
/** Contours ou tracés de chaque lieu, décodés une seule fois par carte. */
function outlines(kind: Kind): Map<string, Position[][]> | null {
  const src = { poly: 'monde', sov: 'contestes', adm: 'divisions', river: 'fleuves', street: 'rues' }[kind as 'poly'] as 'monde' | undefined;
  if (!src) return null;
  if (!rings.has(src)) {
    const fc = geo(src), more = kind === 'adm' ? geo('liban').features.filter((f) => f.properties!.t === 'land') : [], l = { ...fc, features: [...fc.features.filter((f) => f.geometry), ...more] };
    rings.set(src, new Map(kind === 'river' || kind === 'street' ? lines(l).map((x) => [x.id, x.lines]) : shapes(l).map((x) => [x.id, x.polys.flat()])));
  }
  return rings.get(src)!;
}
const adm = new Map(ADM.map((a) => [a.id, a])), points = new Map<string, Pt>([...CITIES, ...COUNTRIES, ...SOVS, ...ADM].map((x) => [x.id, x.pt]));
const DEG = 111.2;
/** Distance du point à une ligne brisée, sur un plan tangent au point : exacte de près, suffisante de loin. */
function kmTo(p: Pt, ls: Position[][]): number {
  const c = Math.cos((p[1] * Math.PI) / 180);
  let best = Infinity;
  for (const l of ls) {
    let ax = 0, ay = 0;
    for (let i = 0; i < l.length; i++) {
      const x = (near(l[i][0], p[0]) - p[0]) * c, y = l[i][1] - p[1];
      let qx = x, qy = y;
      // Un segment coupé par l'antiméridien n'a pas de sens ici : on ne garde que son extrémité.
      if (i && Math.abs(x - ax) < 180 * c) { const dx = x - ax, dy = y - ay, n = dx * dx + dy * dy, t = n ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / n)) : 0; qx = ax + t * dx; qy = ay + t * dy; }
      best = Math.min(best, qx * qx + qy * qy);
      ax = x; ay = y;
    }
  }
  return Math.sqrt(best) * DEG;
}
/** Distance sur la sphère, pour deux points éloignés. */
export function kmBetween(a: Pt, b: Pt): number {
  const r = Math.PI / 180, s = Math.sin(((b[1] - a[1]) * r) / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(((b[0] - a[0]) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
}
/** Deux territoires se touchent quand leurs contours partagent un sommet : les cartes sont simplifiées ensemble. */
export function neighbours(kind: Kind, a: string, b: string): boolean {
  const m = outlines(kind), x = m?.get(a), y = m?.get(b);
  if (!x || !y || kind === 'river' || kind === 'street') return false;
  const seen = new Set<string>();
  for (const l of x) for (const q of l) seen.add(q[0] + ',' + q[1]);
  return y.some((l) => l.some((q) => seen.has(q[0] + ',' + q[1])));
}
/** Distances en km jusqu'auxquelles une erreur est « tout près » puis « pas loin », à l'échelle de chaque carte. */
function reach(g: Game, q: Question): [number, number] {
  if (g.mode === 'rues') return [0.25, 0.7];
  if (g.mode === 'metro') return [0.7, 1.6];
  if (g.mode === 'alsace' || g.mode === 'lbville') return [6, 14];
  if (g.mode === 'usville') return [120, 300];
  if (g.mode === 'jpville') return [40, 110];
  if (g.kind === 'spot') return [35, 80];
  if (g.kind === 'adm') return { FRD: [30, 90], FRR: [50, 150], EN: [40, 120], DE: [40, 120], IT: [40, 120], ES: [50, 150], LB: [5, 15], JP: [40, 120] }[adm.get(q.answers[0])!.g as 'FRD'] as [number, number] ?? [100, 350];
  return g.kind === 'river' ? [120, 350] : g.kind === 'city' ? [250, 600] : [120, 400];
}
/** Mesure une erreur : `hit` est le lieu choisi, `tap` l'endroit touché. */
export function closeness(g: Game, q: Question, hit: string, tap: Pt): Close {
  const shape = outlines(g.kind);
  let km = Infinity, next = false;
  for (const a of q.answers) {
    const pt = g.kind === 'spot' ? SPOTS[a].p : points.get(a), l = shape?.get(a);
    const d = l ? kmTo(tap, l) : kmBetween(tap, pt!);
    km = Math.min(km, d > 1500 && pt ? Math.min(d, kmBetween(tap, pt)) : d);
    next ||= neighbours(g.kind, a, hit);
  }
  // Un voisin lointain n'en est pas un : la Guyane touche le Brésil, mais Rio n'est pas à côté de la France.
  next &&= km < 2000;
  const [a, b] = reach(g, q);
  return { part: next || km <= a ? 0.5 : km <= b ? 0.25 : 0, km, next };
}
