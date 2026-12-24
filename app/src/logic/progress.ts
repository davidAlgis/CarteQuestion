import { zonesOf } from '../data';
import type { Saved } from '../store';
import type { Folder, Mode } from '../types';
import { countFound } from './collection';
import { FOLDERS, isFolder, placeCount } from './game';

export type Progress = { done: number; total: number };
/** Lieux trouvés sur lieux à trouver, pour un mode ou pour tout un dossier. */
export function progress(col: Saved['col'], entry: Mode | Folder): Progress {
  if (isFolder(entry)) return FOLDERS[entry].map((m) => progress(col, m)).reduce((a, b) => ({ done: a.done + b.done, total: a.total + b.total }));
  const total = placeCount(entry, zonesOf(entry)[0].id);
  return { done: Math.min(total, countFound(col[entry])), total };
}
/** Pourcentage lisible : une décimale au début, pour que chaque partie se voie ; 100 % seulement quand tout est trouvé. */
export function percent({ done, total }: Progress, lang: 'fr' | 'en'): string {
  const p = (100 * done) / total;
  const v = p > 0 && p < 10 ? String(Math.max(0.1, Math.floor(p * 10) / 10)) : String(Math.floor(p));
  return lang === 'fr' ? `${v.replace('.', ',')}\u00a0%` : `${v}%`;
}
