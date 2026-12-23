import COUNTS from '../data/nombres.json';
import { ADM, BOXES, CITIES, LISTS, OVERSEAS, SPOTS, COUNTRIES, CURRENCIES, RIVERS, SOVS, region as regions } from '../data';
import type { Diff, Entry, Group, Kind, Region, L10n, Mode, Pt } from '../types';

export const MODES: Mode[] = ['drapeau', 'capitale', 'pays', 'fleuve', 'devise', 'ville', 'dept', 'usa', 'mix', 'pref', 'sspref', 'villefr', 'alsace', 'rues', 'metro'];
/** Sous-modes rangés dans « France ». */
export const FRANCE: Mode[] = ['dept', 'pref', 'sspref', 'villefr', 'alsace', 'rues', 'metro'];
export const MENU: Entry[] = ['drapeau', 'capitale', 'pays', 'fleuve', 'devise', 'ville', 'france', 'usa', 'mix'];
export const DIFFS: Diff[] = ['facile', 'normal', 'difficile', 'souverainete'];
export const SECONDS = 20;
export const MIN_ITEMS = 3;
export const COUNT: Record<Diff, number> = { facile: 10, normal: 25, difficile: Infinity, souverainete: Infinity };
/** Plafond de questions, même en difficile. */
export const CAP = 50;

/** r = rareté mondiale, de 0 (très connu) à 1 (très rare), d'après les pages vues Wikipédia. */
export type Question = { id: string; label: L10n; flag?: string; answers: string[]; r: number; g?: Group; box?: Region['b'] };
export type Game = { mode: Mode; region: string; diff: Diff; kind: Kind; active: string[]; questions: Question[] };
type Item = Question & { on: string[] };

export const shuffle = <T,>(a: T[], rnd = Math.random): T[] => {
  const o = [...a];
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
};

/** Vue d'ensemble de l'outre-mer : montre tous les territoires, sans désigner la réponse. */
const FAR: Region['b'] = [-75, -32, 70, 32];

function items(mode: Mode, reg: string, diff: Diff): { kind: Kind; all: Item[]; active: string[] } {
  const members = new Set(regions.get(reg)!.m);
  if (mode === 'dept' || mode === 'usa' || mode === 'mix') {
    const l = diff === 'souverainete' ? [] : ADM.filter((a) => members.has(a.id));
    const mixed = l.some((a) => a.g !== l[0].g);
    return { kind: 'adm', active: l.map((a) => a.id), all: l.map((a) => ({ id: a.id, label: a.n, answers: [a.id], r: a.r, g: a.g, box: mode === 'dept' ? (OVERSEAS[a.id] ? FAR : undefined) : mixed ? BOXES[a.g] : undefined, on: [a.id] })) };
  }
  const list = LISTS[mode];
  if (list) {
    const far = mode === 'sspref' || mode === 'villefr';
    const l = diff === 'souverainete' ? [] : list.filter(([id]) => members.has(id));
    return { kind: mode === 'rues' ? 'street' : 'spot', active: [], all: l.map(([id, r]) => ({ id, label: { fr: SPOTS[id].n, en: SPOTS[id].n }, answers: [id], r, box: !OVERSEAS[SPOTS[id].d!] ? undefined : far ? OVERSEAS[SPOTS[id].d!] : FAR, on: [id] })) };
  }
  if (diff === 'souverainete') {
    const inReg = SOVS.filter((s) => s.reg.includes(reg));
    const active = inReg.map((s) => s.id);
    const mk = (list: typeof SOVS, label: (s: (typeof SOVS)[0]) => L10n, flag = false): Item[] =>
      list.map((s) => ({ id: s.id, label: label(s), flag: flag ? s.id : undefined, answers: [s.id], r: 1, on: [s.id] }));
    const all =
      mode === 'pays' ? mk(inReg, (s) => s.n)
      : mode === 'drapeau' ? mk(inReg.filter((s) => s.flag), (s) => s.n, true)
      : mode === 'capitale' ? mk(inReg.filter((s) => s.cap), (s) => s.cap!)
      : mode === 'devise' ? groupCurrency(inReg)
      : [];
    return { kind: 'sov', all, active };
  }
  if (mode === 'fleuve') {
    const l = RIVERS.filter((x) => reg === 'monde' || x.reg.includes(reg));
    return { kind: 'river', active: [], all: l.map((x) => ({ id: x.id, label: x.n, answers: [x.id], r: x.r, on: [x.id] })) };
  }
  if (mode === 'ville') {
    const l = CITIES.filter((x) => members.has(x.co));
    return { kind: 'city', active: [], all: l.map((x) => ({ id: x.id, label: x.n, answers: [x.id], r: x.r, on: [x.id] })) };
  }
  const co = COUNTRIES.filter((c) => members.has(c.id));
  const active = co.map((c) => c.id);
  if (mode === 'devise') {
    const all = CURRENCIES.map((x) => ({ x, a: x.co.filter((c) => members.has(c)) })).filter((o) => o.a.length)
      .map(({ x, a }) => ({ id: x.id, label: x.q, answers: a, r: x.r, on: a }));
    return { kind: 'poly', all, active };
  }
  return {
    kind: 'poly', active,
    all: co.map((c) => ({ id: c.id, label: mode === 'capitale' ? c.cap : c.n, flag: mode === 'drapeau' ? c.id : undefined, answers: [c.id], r: mode === 'capitale' ? c.rc : c.r, on: [c.id] })),
  };
}

function groupCurrency(l: typeof SOVS): Item[] {
  const by = new Map<string, Item>();
  for (const s of l) {
    if (!s.cur) continue;
    const e = by.get(s.cur.fr);
    if (e) { e.answers.push(s.id); e.on.push(s.id); } else by.set(s.cur.fr, { id: 'cur-' + s.id, label: s.cur, answers: [s.id], r: 1, on: [s.id] });
  }
  return [...by.values()];
}

/** Lieux dans lesquels on pioche : des plus connus (facile) à tous (difficile). */
function pool(all: Item[], diff: Diff, free: boolean): Item[] {
  const s = [...all].sort((a, b) => a.r - b.r);
  if (diff === 'facile') return s.slice(0, Math.max(10, Math.min(25, Math.ceil(s.length * 0.3))));
  if (diff === 'normal') return s.slice(0, Math.max(25, Math.min(60, Math.ceil(s.length * 0.65))));
  return free ? s.slice(0, 100) : s;
}

/** Table précalculée (outils/optimiser.mjs), pour ne rien recalculer à l'affichage des menus. */
export const questionCount = (mode: Mode, reg: string, diff: Diff): number => (COUNTS as any)[mode][reg][DIFFS.indexOf(diff)];

export function computeCount(mode: Mode, reg: string, diff: Diff): number {
  const { all, kind } = items(mode, reg, diff);
  if (all.length < MIN_ITEMS) return 0;
  const free = kind === 'river' || kind === 'city';
  return Math.min(pool(all, diff, free).length, COUNT[diff], CAP);
}

export function regionOpen(mode: Mode, reg: string): boolean {
  return DIFFS.some((d) => questionCount(mode, reg, d) > 0);
}

export function buildGame(mode: Mode, reg: string, diff: Diff, rnd = Math.random): Game {
  const { kind, all, active } = items(mode, reg, diff);
  const free = kind === 'river' || kind === 'city';
  const p = pool(all, diff, free);
  const n = questionCount(mode, reg, diff);
  if (kind === 'spot' || kind === 'street') return { mode, region: reg, diff, kind, ...spread(p, n, mode, reg, diff, rnd) };
  let q: Item[];
  if (diff === 'facile' || diff === 'souverainete') q = shuffle(p, rnd).slice(0, n);
  else {
    // Tirage qui favorise les lieux moins connus, joués du plus connu au plus rare par paquets.
    const w = p.map((x, i) => ({ x, k: Math.pow(rnd(), 1 / (0.35 + i / p.length)) }));
    const kept = new Set(w.sort((a, b) => b.k - a.k).slice(0, n).map((o) => o.x));
    const sorted = p.filter((x) => kept.has(x));
    q = [];
    for (let i = 0; i < sorted.length; i += 8) q.push(...shuffle(sorted.slice(i, i + 8), rnd));
  }
  return { mode, region: reg, diff, kind, active: free ? p.map((x) => x.id) : active, questions: q.map(({ on: _on, ...x }) => x) };
}

/** Lieux affichés au maximum sur une carte de points ou de rues. */
export const SHOWN = 100;
/** Choisit les questions et les points « leurres » en évitant ceux qui se chevaucheraient à l'écran. */
function spread(p: Item[], n: number, mode: Mode, reg: string, diff: Diff, rnd: () => number): Pick<Game, 'active' | 'questions'> {
  const zone = regions.get(reg)!.b, all = mode === 'pref', apart = !all && mode !== 'rues';
  const w = p.map((x, i) => ({ x, k: diff === 'facile' ? rnd() : Math.pow(rnd(), 1 / (0.35 + i / p.length)) })).sort((a, b) => b.k - a.k).map((o) => o.x);
  const kept: Item[] = [], late: Item[] = [];
  const free = (x: Item) => {
    const b = x.box ?? zone, a = SPOTS[x.id].p, min = ((b[2] - b[0]) / 330) * 15, c = Math.cos((a[1] * Math.PI) / 180);
    return kept.every((k) => { const o = SPOTS[k.id].p; return Math.hypot(o[0] - a[0], (o[1] - a[1]) / c) > min; });
  };
  for (const x of w) { if (kept.length === n) break; if (!apart || free(x)) kept.push(x); else late.push(x); }
  while (kept.length < n) kept.push(late.shift()!);
  const chosen = new Set(kept), sorted = p.filter((x) => chosen.has(x)), q: Item[] = [];
  if (diff === 'facile') q.push(...shuffle(sorted, rnd)); else for (let i = 0; i < sorted.length; i += 8) q.push(...shuffle(sorted.slice(i, i + 8), rnd));
  for (const x of shuffle(w.filter((o) => !chosen.has(o)), rnd)) { if (!all && kept.length >= SHOWN) break; if (!apart || free(x)) kept.push(x); }
  return { active: kept.map((x) => x.id), questions: q.map(({ on: _on, ...x }) => x) };
}

export type Outcome = { ok: boolean; seconds: number; r: number };
/** Bonus : 100 points par bonne réponse, x1 à x3 selon la rareté, x0,5 à x1 selon la rapidité. */
export const bonus = (o: Outcome) => (o.ok ? Math.round(100 * (1 + 2 * o.r) * (1 - 0.5 * Math.min(1, o.seconds / SECONDS))) : 0);
export function summary(l: Outcome[]) {
  const good = l.filter((o) => o.ok).length;
  const time = l.reduce((a, o) => a + o.seconds, 0);
  return { good, total: l.length, time, bonus: l.reduce((a, o) => a + bonus(o), 0) };
}
export type { Pt };
