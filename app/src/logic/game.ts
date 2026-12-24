import COUNTS from '../data/nombres.json';
import { ADM, BOXES, CITIES, LISTS, OVERSEAS, SPOTS, COUNTRIES, CURRENCIES, REGIONS, RIVERS, SOVS, region as regions } from '../data';
import type { Diff, Entry, Folder, Group, Kind, Region, L10n, Mode, Pt } from '../types';
import { EMPTY, isFound, since, toReview, type Mem } from './collection';

export const MODES: Mode[] = ['drapeau', 'capitale', 'pays', 'fleuve', 'devise', 'ville', 'dept', 'usa', 'mix', 'pref', 'sspref', 'villefr', 'alsace', 'rues', 'metro', 'lbreg', 'lbville', 'usville', 'jppref', 'jpville'];
/** Sous-modes rangés dans un dossier du menu. */
export const FOLDERS: Record<Folder, Mode[]> = { france: ['dept', 'pref', 'sspref', 'villefr', 'alsace', 'rues', 'metro'], us: ['usa', 'usville'], liban: ['lbreg', 'lbville'], japon: ['jppref', 'jpville'] };
export const isFolder = (e: string): e is Folder => e in FOLDERS;
export const folderOf = (m: string) => (Object.keys(FOLDERS) as Folder[]).find((f) => FOLDERS[f].includes(m as Mode));
export const MENU: Entry[] = ['drapeau', 'capitale', 'pays', 'fleuve', 'devise', 'ville', 'france', 'us', 'mix', 'liban', 'japon', 'melange'];
export const DIFFS: Diff[] = ['facile', 'normal', 'difficile', 'souverainete'];
export const SECONDS = 20;
/** Questions par partie. */
export const COUNT: Record<Diff, number> = { facile: 10, normal: 25, difficile: 50, souverainete: 50 };

/** r = rareté mondiale, de 0 (très connu) à 1 (très rare), d'après les pages vues Wikipédia. */
export type Question = { id: string; label: L10n; flag?: string; answers: string[]; r: number; g?: Group; box?: Region['b'] };
export type Game = { mode: Mode; region: string; diff: Diff; kind: Kind; active: string[]; questions: Question[]; /** Vue « collection » : cibles déjà trouvées, colorées sur la carte. */ found?: string[] };
/** p = position des points, co = pays ou département, ct = continent ou pays découpé : servent à varier les questions. */
type Item = Question & { p?: Pt; co?: string; ct?: string };
const continent = new Map<string, string>();
for (const r of REGIONS) if (r.kind === 'c') for (const m of r.m) if (!continent.has(m)) continent.set(m, r.id);

export const shuffle = <T,>(a: T[], rnd = Math.random): T[] => {
  const o = [...a];
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
};

/** Vue d'ensemble de l'outre-mer : montre tous les territoires, sans désigner la réponse. */
const FAR: Region['b'] = [-75, -32, 70, 32];

function items(mode: Mode, reg: string, diff: Diff): { kind: Kind; all: Item[]; active: string[] } {
  const members = new Set(regions.get(reg)!.m);
  if (mode === 'dept' || mode === 'usa' || mode === 'mix' || mode === 'lbreg' || mode === 'jppref') {
    const l = diff === 'souverainete' ? [] : ADM.filter((a) => members.has(a.id));
    const mixed = l.some((a) => a.g !== l[0].g);
    return { kind: 'adm', active: l.map((a) => a.id), all: l.map((a) => ({ id: a.id, label: a.n, answers: [a.id], r: a.r, g: a.g, box: mode === 'dept' ? (OVERSEAS[a.id] ? FAR : undefined) : mixed ? BOXES[a.g] : undefined, ct: mode === 'mix' ? a.g : undefined })) };
  }
  const list = LISTS[mode];
  if (list) {
    const far = mode === 'sspref' || mode === 'villefr' || mode === 'usville' || mode === 'jpville';
    const l = diff === 'souverainete' ? [] : list.filter(([id]) => members.has(id));
    return { kind: mode === 'rues' ? 'street' : 'spot', active: [], all: l.map(([id, r]) => ({ id, label: { fr: SPOTS[id].n, en: SPOTS[id].e ?? SPOTS[id].n }, answers: [id], r, box: !OVERSEAS[SPOTS[id].d!] ? undefined : far ? OVERSEAS[SPOTS[id].d!] : FAR, p: SPOTS[id].p, co: far || mode === 'lbville' ? SPOTS[id].d : undefined })) };
  }
  if (diff === 'souverainete') {
    const l = SOVS.filter((s) => s.reg.includes(reg));
    return { kind: 'sov', active: l.map((s) => s.id), all: mode === 'pays' ? l.map((s) => ({ id: s.id, label: s.n, answers: [s.id], r: 1 })) : [] };
  }
  if (mode === 'fleuve') {
    const l = RIVERS.filter((x) => reg === 'monde' || x.reg.includes(reg));
    return { kind: 'river', active: [], all: l.map((x) => ({ id: x.id, label: x.n, answers: [x.id], r: x.r, co: x.co[0], ct: continent.get(x.co[0]) })) };
  }
  if (mode === 'ville') {
    const l = CITIES.filter((x) => members.has(x.co));
    return { kind: 'city', active: [], all: l.map((x) => ({ id: x.id, label: x.n, answers: [x.id], r: x.r, p: x.pt, co: x.co, ct: continent.get(x.co) })) };
  }
  const co = COUNTRIES.filter((c) => members.has(c.id));
  const active = co.map((c) => c.id);
  if (mode === 'devise') {
    const all = CURRENCIES.map((x) => ({ x, a: x.co.filter((c) => members.has(c)) })).filter((o) => o.a.length)
      .map(({ x, a }) => ({ id: x.id, label: x.q, answers: a, r: x.r, ct: continent.get(a[0]) }));
    return { kind: 'poly', all, active };
  }
  return {
    kind: 'poly', active,
    all: co.map((c) => ({ id: c.id, label: mode === 'capitale' ? c.cap : c.n, flag: mode === 'drapeau' ? c.id : undefined, answers: [c.id], r: mode === 'capitale' ? c.rc : c.r, ct: continent.get(c.id) })),
  };
}

/** Niveaux d'un mode : la souveraineté ne concerne que les pays. */
export const levelsOf = (mode: Mode): Diff[] => DIFFS.filter((d) => d !== 'souverainete' || mode === 'pays');

/** Table précalculée (outils/optimiser.mjs), pour ne rien recalculer à l'affichage des menus. */
export const questionCount = (mode: Mode, reg: string, diff: Diff): number => (COUNTS as any)[mode][reg][DIFFS.indexOf(diff)];
/** Lieux à collectionner dans un mode. Les lieux contestés n'en font pas partie. */
export const placeCount = (mode: Mode, reg: string): number => (COUNTS as any)[mode][reg][DIFFS.length];
export const computeCount = (mode: Mode, reg: string, diff: Diff): number => Math.min(items(mode, reg, diff).all.length, COUNT[diff]);
export const computePlaces = (mode: Mode, reg: string): number => items(mode, reg, 'facile').all.length;

/** Part de lieux connus, moyens et rares dans chaque niveau. */
const DOSE: Record<Diff, number[]> = { facile: [0.8, 0.2, 0], normal: [0.35, 0.45, 0.2], difficile: [0.1, 0.35, 0.55], souverainete: [1, 0, 0] };
/** Part de lieux jamais posés, à revoir et déjà trouvés. */
const MIX = [0.75, 0.15, 0.1];
/** Pénalité d'un lieu vu il y a peu : forte juste après, nulle quand assez d'autres lieux sont passés. */
const stale = (seen: number, cool: number) => 14 * Math.max(0, 1 - seen / cool);
/** Nombre de lieux « connus », puis « connus ou moyens », dans une liste de n lieux. */
export const tiers = (n: number): [number, number] => { const a = Math.min(n, 150, Math.max(15, Math.round(n * 0.28))); return [a, Math.min(n, a + Math.round(n * 0.35))]; };
export const tierOf = (rank: number, n: number) => { const [a, b] = tiers(n); return rank < a ? 0 : rank < b ? 1 : 2; };
/** Répartit n questions selon des parts, sans perdre d'unité à l'arrondi. */
const quotas = (parts: number[], n: number) => {
  const q = parts.map((x) => Math.floor(x * n)), rest = parts.map((x, i) => [x * n - q[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0, left = n - q.reduce((a, b) => a + b, 0); k < left; k++) q[rest[k][1]]++;
  return q;
};
const PER_AREA: Record<Diff, number> = { facile: 2, normal: 3, difficile: 5, souverainete: 99 };

/** Distance minimale entre deux points d'une même carte, en degrés : au-dessous, on ne pourrait plus les distinguer. */
function gap(mode: Mode, reg: string) {
  const zone = regions.get(reg)!.b, apart = mode !== 'pref' && mode !== 'rues';
  return (a: Item, b: Item) => {
    if (!apart || !a.p || !b.p) return false;
    const z = a.box ?? zone, min = mode === 'ville' ? 3 : ((z[2] - z[0]) / 330) * 9, dy = (b.p[1] - a.p[1]) / Math.cos((a.p[1] * Math.PI) / 180);
    return Math.abs(dy) < min && Math.hypot(b.p[0] - a.p[0], dy) < min;
  };
}

/**
 * Choisit les questions une à une, en prenant à chaque fois le lieu qui respecte le mieux les dosages :
 * notoriété selon le niveau, lieux nouveaux d'abord, puis ceux qu'on n'a pas vus depuis longtemps, continents et pays variés, points bien séparés.
 */
function draw(sorted: Item[], n: number, mode: Mode, reg: string, diff: Diff, mem: Mem, rnd: () => number): Item[] {
  const N = sorted.length, tq = quotas(DOSE[diff], n), sq = quotas(MIX, n), close = gap(mode, reg);
  // Plus la collection se remplit, plus les lieux qui manquent passent avant les règles de variété.
  const late = 32 * Math.max(0, sorted.filter((x) => isFound(mem, x.id)).length / N - 0.4);
  const ctMax = Math.ceil(n / (mode === 'mix' ? 4 : 3)), ct: Record<string, number> = {}, co: Record<string, number> = {}, names = new Set<string>();
  // En facile, les lieux « moyens » se limitent aux plus connus, avec de quoi faire trois parties différentes.
  const [a, b] = tiers(N), easy = Math.max(a + Math.max(3, Math.round((b - a) * 0.3)), Math.min(3 * n, Math.round(N * 0.6)));
  const ago = since(mem), cool = Math.min(150, 0.7 * (diff === 'facile' ? easy : N));
  const c = sorted.map((x, i) => {
    const state = !(x.id in mem.s) ? 0 : toReview(mem, x.id) ? 1 : 2, tier = tierOf(i, N);
    return { x, i, state, tier, near: false, base: 3 * rnd() + stale(ago(x.id), cool) + (isFound(mem, x.id) ? 0 : -late) + (diff === 'facile' ? (i >= easy ? 30 : i / a) : 0) };
  });
  const out: typeof c = [];
  while (out.length < n) {
    let best = -1, low = Infinity;
    for (let k = 0; k < c.length; k++) {
      const o = c[k];
      const cost = o.base + (tq[o.tier] > 0 ? 0 : 8) + (sq[o.state] > 0 ? 0 : 4) + (o.near ? 14 : 0) + (o.x.ct && ct[o.x.ct] >= ctMax ? 12 : 0) + (o.x.co && co[o.x.co] >= PER_AREA[diff] ? 10 : 0) + (o.x.p && names.has(o.x.label.fr) ? 40 : 0);
      if (cost < low) { low = cost; best = k; }
    }
    const [o] = c.splice(best, 1);
    out.push(o); tq[o.tier]--; sq[o.state]--; names.add(o.x.label.fr);
    if (o.x.ct) ct[o.x.ct] = (ct[o.x.ct] ?? 0) + 1;
    if (o.x.co) co[o.x.co] = (co[o.x.co] ?? 0) + 1;
    for (const k of c) if (!k.near && close(o.x, k.x)) k.near = true;
  }
  return out.sort((a, b) => a.i - b.i).map((o) => o.x);
}

/** Lieux affichés au maximum sur une carte de points, de fleuves ou de rues. */
export const SHOWN = 100;
/** Choisit les lieux d'une partie, dans l'ordre des questions. */
export function pickIds(mode: Mode, reg: string, diff: Diff, mem: Mem = EMPTY, rnd = Math.random): string[] {
  const { all } = items(mode, reg, diff), n = questionCount(mode, reg, diff);
  if (diff === 'souverainete') return shuffle(all, rnd).slice(0, n).map((x) => x.id);
  const kept = draw([...all].sort((a, b) => a.r - b.r), n, mode, reg, diff, mem, rnd);
  let q: Item[] = [];
  // Facile : ordre libre. Ensuite : du plus connu au plus rare, par paquets mélangés.
  if (diff === 'facile') q = shuffle(kept, rnd); else for (let i = 0; i < kept.length; i += 8) q.push(...shuffle(kept.slice(i, i + 8), rnd));
  return q.map((x) => x.id);
}
/** Lieux contestés dont on parle le plus, à poser avant les autres. */
const SOV_KNOWN = ['TWN', 'PSE', 'CRI_', 'XKX', 'FLK', 'GIB', 'MAY', 'ESH', 'CYN', 'GOL', 'CEU'];
const pools = new Map<string, Item[]>();
/** Tous les lieux d'un mode, du plus connu au plus rare. */
function pool(mode: Mode, reg: string, sov: boolean): Item[] {
  const k = mode + sov;
  if (!pools.has(k)) {
    const known = (x: Item) => (SOV_KNOWN.indexOf(x.id) + SOV_KNOWN.length + 1) % (SOV_KNOWN.length + 1);
    pools.set(k, [...items(mode, reg, sov ? 'souverainete' : 'facile').all].sort((a, b) => (sov ? known(a) - known(b) : a.r - b.r)));
  }
  return pools.get(k)!;
}
/** Rangs parmi lesquels tirer, pour une difficulté t de 0 (les plus connus) à 1 (les plus rares) : la fenêtre glisse vers le rare. Elle est plus étroite dans un mélange, déjà varié. */
export function span(n: number, t: number, mixed: boolean): [number, number] {
  const w = mixed ? Math.min(n, Math.max(12, Math.min(30, Math.round(n * 0.1)))) : Math.max(Math.min(20, Math.ceil(n / 2)), Math.min(80, Math.round(n * 0.2)));
  return [Math.round((n - w) * t * 0.8), Math.round(w + (n - w) * t)];
}
/**
 * Choisit les questions d'une partie à difficulté progressive, une par valeur de `ts`, dans l'ordre.
 * `skip` écarte les lieux déjà posés dans la partie.
 */
export function pickRamp(mode: Mode, reg: string, sov: boolean, ts: number[], mem: Mem, skip: (q: Question) => boolean, rnd: () => number, mixed = false): string[] {
  const l = pool(mode, reg, sov), N = l.length, close = gap(mode, reg), ago = since(mem), out: Item[] = [];
  const skipped = l.map(skip), noise = l.map(() => 3 * rnd()), recent = (k: 'ct' | 'co', x: Item, n: number) => !!x[k] && out.slice(-n).some((o) => o[k] === x[k]);
  for (const t of ts) {
    const [lo, hi] = span(N, t, mixed), cool = 0.7 * (hi - lo);
    let best = -1, low = Infinity;
    for (let i = 0; i < N; i++) {
      const x = l[i];
      if (out.includes(x)) continue;
      const off = i < lo ? lo - i : i >= hi ? i - hi + 1 : 0;
      const cost = noise[i] + (off ? 2 + (90 * off) / N : 0) + stale(ago(x.id), cool) + (isFound(mem, x.id) ? 1.5 : 0) + (skipped[i] ? 200 : 0)
        + (recent('ct', x, 1) ? 1.5 : 0) + (recent('co', x, 6) ? 4 : 0) + (x.p && out.some((o) => o.label.fr === x.label.fr) ? 100 : 0) + (out.some((o) => close(o, x)) ? 60 : 0);
      if (cost < low) { low = cost; best = i; }
    }
    if (best < 0) break;
    out.push(l[best]);
  }
  return out.map((x) => x.id);
}
/** Tous les lieux d'un mode, dans un ordre qui ne dépend que des données. */
export const idsOf = (mode: Mode, reg: string, sov: boolean): string[] => items(mode, reg, sov ? 'souverainete' : 'facile').all.map((x) => x.id).sort();

/** Met en place la carte et les questions de lieux déjà choisis, avec au plus `max` points ou tracés affichés. */
export function layGame(mode: Mode, reg: string, diff: Diff, ids: string[], rnd = Math.random, max = SHOWN): Game {
  const { kind, all, active } = items(mode, reg, diff), byId = new Map(all.map((x) => [x.id, x])), kept = ids.map((id) => byId.get(id)!);
  const strip = ({ p: _p, co: _co, ct: _ct, ...q }: Item): Question => q;
  let shown = active;
  if (!active.length) {
    // Les autres lieux affichés sont des leurres, tirés au sort et jamais collés à une réponse ni du même nom.
    const on = [...kept], own = new Set(ids), names = new Set(on.map((x) => x.label.fr)), close = gap(mode, reg), full = mode === 'pref' && max >= SHOWN;
    for (const x of shuffle(all, rnd)) {
      if (!full && on.length >= max) break;
      if (own.has(x.id) || (!full && x.p && names.has(x.label.fr)) || on.some((o) => close(o, x))) continue;
      on.push(x); names.add(x.label.fr);
    }
    shown = on.map((x) => x.id);
  }
  return { mode, region: reg, diff, kind, active: shown, questions: kept.map(strip) };
}
export const buildGame = (mode: Mode, reg: string, diff: Diff, mem: Mem = EMPTY, rnd = Math.random): Game => layGame(mode, reg, diff, pickIds(mode, reg, diff, mem, rnd), rnd);

/** Tous les lieux d'un mode, avec ceux déjà trouvés, pour la carte de collection. Les lieux trouvés passent en premier. */
export function buildCollection(mode: Mode, reg: string, mem: Mem = EMPTY): Game {
  const { kind, all, active } = items(mode, reg, 'facile'), ok = all.filter((x) => isFound(mem, x.id));
  const questions = [...ok, ...all.filter((x) => !isFound(mem, x.id))];
  return { mode, region: reg, diff: 'facile', kind, active: active.length ? active : all.map((x) => x.id), questions, found: [...new Set(ok.flatMap((x) => x.answers))] };
}

/** part = part des points gardée par une erreur toute proche (voir proximity.ts). */
export type Outcome = { ok: boolean; seconds: number; r: number; part?: number };
/** Points : 100 par bonne réponse, x1 à x3 selon la rareté, x0,5 à x1 selon la rapidité. */
export const bonus = (o: Outcome) => (o.ok || o.part ? Math.round((o.ok ? 100 : 100 * o.part!) * (1 + 2 * o.r) * (1 - 0.5 * Math.min(1, o.seconds / SECONDS))) : 0);
export function summary(l: Outcome[]) {
  const good = l.filter((o) => o.ok).length;
  const time = l.reduce((a, o) => a + o.seconds, 0);
  return { good, total: l.length, time, bonus: l.reduce((a, o) => a + bonus(o), 0) };
}
export type { Pt };
