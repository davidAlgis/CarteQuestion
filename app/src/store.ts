import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Mem } from './logic/collection';
import type { Lang, Level, Mode, Pick } from './types';
export type Best = { good: number; total: number; time: number; bonus: number };
export type Saved = { /** Derniers scores, par graine : sert à comparer quand l'autre renvoie le sien. */ duels?: Record<string, Best>; lang?: Lang; sound: boolean; /** Routes, rivières et lacs sur les cartes. */ guides: boolean; /** Modes décochés du Grand mélange. */ off?: Pick[]; /** Modes facultatifs ajoutés au Grand mélange. */ on?: Pick[]; best: Record<string, Best>; /** Lieux posés et trouvés, par mode. */ col: Partial<Record<Mode, Mem>> };
const KEY = 'cartequestion.v1';
export const bestKey = (m: Mode | 'melange', r: string, d: Level) => `${m}/${r}/${d}`;
/** Le record est le nombre de bonnes réponses ; le bonus départage les égalités. */
export const beats = (a: Best, b?: Best) => !b || a.good > b.good || (a.good === b.good && a.bonus > b.bonus);
/** En Arcade et dans le Grand mélange, ce sont les points qui font le record. */
export const beatsPoints = (a: Best, b?: Best) => !b || a.bonus > b.bonus;
/** Résultat d'un défi, avec les mêmes règles que les records. */
export function duelOf(me: Best, foe: Best, forPoints: boolean): 'win' | 'tie' | 'lose' {
  const d = (forPoints ? 0 : me.good - foe.good) || me.bonus - foe.bonus;
  return d > 0 ? 'win' : d < 0 ? 'lose' : 'tie';
}
/** Garde les 30 derniers scores. Rejouer la même partie ne change pas le premier score. */
export function keepDuel(l: Record<string, Best> = {}, seed: number, res: Best): Record<string, Best> {
  const k = 's' + seed;
  return l[k] ? l : Object.fromEntries([...Object.entries(l), [k, res]].slice(-30));
}
export async function load(): Promise<Saved> {
  let s: Saved = { sound: true, guides: true, best: {}, col: {} };
  try { s = { ...s, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch { /* sauvegarde illisible */ }
  return s;
}
export const save = (s: Saved) => void AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
