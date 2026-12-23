import type { FeatureCollection, Position } from 'geojson';
import type { Pt } from '../types';

const T = 512;
export const px = ([lng, lat]: Position, z: number): Pt => {
  const s = T * Math.pow(2, z);
  const l = Math.max(-85, Math.min(85, lat));
  return [((lng + 180) / 360) * s, (0.5 - Math.log(Math.tan(Math.PI / 4 + (l * Math.PI) / 360)) / (2 * Math.PI)) * s];
};
export const unpx = ([x, y]: Pt, z: number): Pt => {
  const s = T * Math.pow(2, z);
  return [(x / s) * 360 - 180, (Math.atan(Math.exp((0.5 - y / s) * 2 * Math.PI)) * 360) / Math.PI - 90];
};
export const wrap = (lng: number) => ((((lng + 180) % 360) + 360) % 360) - 180;
/** Longitude équivalente la plus proche de `ref` (la carte se répète horizontalement). */
export const near = (lng: number, ref: number) => ref + wrap(lng - ref);

export type View = { center: Pt; zoom: number };
export type Pad = { t: number; b: number; s: number };
/** Cadre une zone dans l'espace laissé libre par l'interface. */
export function fit(b: [number, number, number, number], w: number, h: number, p: Pad): View {
  const a = px([b[0], b[3]], 0), c = px([b[2], b[1]], 0);
  const fw = Math.max(80, w - 2 * p.s), fh = Math.max(80, h - p.t - p.b);
  const min = Math.log2(h / T) + 0.01;
  const zoom = Math.max(min, Math.min(14, Math.log2(Math.min(fw / (c[0] - a[0]), fh / (c[1] - a[1])))));
  const k = Math.pow(2, zoom), S = T * k;
  let y = ((a[1] + c[1]) / 2) * k + (p.b - p.t) / 2;
  y = Math.max(h / 2, Math.min(S - h / 2, y));
  const [lng, lat] = unpx([((a[0] + c[0]) / 2) * k, y], zoom);
  return { center: [wrap(lng), lat], zoom };
}

const dist = (a: Position, b: Position, z: number) => {
  const p = px([near(a[0], b[0]), a[1]], z), q = px(b, z);
  return Math.hypot(p[0] - q[0], p[1] - q[1]);
};
const inRing = (p: Position, r: Position[]) => {
  let k = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) k = !k;
  return k;
};
const segDist = (p: Pt, a: Pt, b: Pt) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};

export type Dot = { id: string; pt: Pt };
export type Shape = { id: string; polys: Position[][][]; box: number[] };
export type Line = { id: string; lines: Position[][]; box: number[] };

export function shapes(fc: FeatureCollection): Shape[] {
  return fc.features.map((f) => {
    const g = f.geometry as any;
    const polys: Position[][][] = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of polys) for (const [x, y] of p[0]) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
    return { id: f.properties!.id, polys, box };
  });
}
export const lines = (fc: FeatureCollection): Line[] =>
  fc.features.map((f) => {
    const l: Position[][] = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : (f.geometry as any).coordinates;
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const c of l) for (const [x, y] of c) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
    return { id: f.properties!.id, lines: l, box };
  });

export function hitDot(tap: Pt, z: number, dots: Dot[], tol: number): { id: string; d: number } | null {
  let best: { id: string; d: number } | null = null;
  for (const o of dots) { const d = dist(o.pt, tap, z); if (d <= tol && (!best || d < best.d)) best = { id: o.id, d }; }
  return best;
}
export function hitLine(tap: Pt, z: number, ls: Line[], tol: number): string | null {
  const p = px(tap, z);
  let best: string | null = null, bd = tol;
  const m = (tol / (T * Math.pow(2, z))) * 360;
  for (const l of ls) if (tap[0] > l.box[0] - m && tap[0] < l.box[2] + m && tap[1] > l.box[1] - m && tap[1] < l.box[3] + m) for (const c of l.lines) for (let i = 1; i < c.length; i++) {
    const d = segDist(p, px(c[i - 1], z), px(c[i], z));
    if (d < bd) { bd = d; best = l.id; }
  }
  return best;
}
/** Pays touché : petit État proche du doigt, sinon polygone, sinon côte la plus proche. */
export function hitShape(tap: Pt, z: number, all: Shape[], active: Set<string>, small: Dot[]): string | null {
  const within = (s: Shape) => tap[0] >= s.box[0] && tap[0] <= s.box[2] && tap[1] >= s.box[1] && tap[1] <= s.box[3] && s.polys.some((p) => inRing(tap, p[0]) && !p.slice(1).some((h) => inRing(tap, h)));
  const smallIds = new Set(small.map((s) => s.id));
  const inside = all.filter((s) => active.has(s.id) && within(s)).map((s) => s.id);
  const hitSmall = inside.find((id) => smallIds.has(id));
  if (hitSmall) return hitSmall;
  const dot = hitDot(tap, z, small, inside.length ? 13 : 26);
  if (dot) return dot.id;
  if (inside.length) return inside[inside.length - 1];
  let best: string | null = null, bd = 14;
  const p = px(tap, z), tol = (14 / (T * Math.pow(2, z))) * 360;
  for (const s of all) {
    if (!active.has(s.id) || tap[0] < s.box[0] - tol || tap[0] > s.box[2] + tol || tap[1] < s.box[1] - tol || tap[1] > s.box[3] + tol) continue;
    for (const poly of s.polys) for (let i = 1; i < poly[0].length; i++) {
      const d = segDist(p, px(poly[0][i - 1], z), px(poly[0][i], z));
      if (d < bd) { bd = d; best = s.id; }
    }
  }
  return best;
}
