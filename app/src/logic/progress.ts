import { zonesOf } from '../data';
import { bestKey, type Saved } from '../store';
import type { Diff, Entry, Mode } from '../types';
import { FRANCE, levelsOf, questionCount } from './game';

export type Progress = { done: number; total: number };
/** Difficultés terminées sur difficultés jouables : pour un mode, une région d'un mode, ou une seule difficulté. */
export function progress(done: Saved['done'], entry: Entry, reg?: string, diff?: Diff): Progress {
  const p = { done: 0, total: 0 };
  if (entry === 'france') { for (const m of FRANCE) { const q = progress(done, m); p.done += q.done; p.total += q.total; } return p; }
  const mode: Mode = entry;
  for (const r of reg ? [reg] : zonesOf(mode).map((x) => x.id)) for (const d of diff ? [diff] : levelsOf(mode)) if (questionCount(mode, r, d)) { p.total++; if (done[bestKey(mode, r, d)]) p.done++; }
  return p;
}
