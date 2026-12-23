import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Diff, Lang, Mode } from './types';
export type Best = { good: number; total: number; time: number; bonus: number };
export type Saved = { lang?: Lang; sound: boolean; best: Record<string, Best>; done: Record<string, 1> };
const KEY = 'cartequestion.v1';
export const bestKey = (m: Mode, r: string, d: Diff) => `${m}/${r}/${d}`;
/** Le record est le nombre de bonnes réponses ; le bonus départage les égalités. */
export const beats = (a: Best, b?: Best) => !b || a.good > b.good || (a.good === b.good && a.bonus > b.bonus);
export async function load(): Promise<Saved> {
  let s: Saved = { sound: true, best: {}, done: {} };
  try { s = { ...s, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch { /* sauvegarde illisible */ }
  // Les records d'avant la 1.1 prouvent que la partie a été terminée.
  return { ...s, done: { ...Object.fromEntries(Object.keys(s.best).map((k) => [k, 1 as const])), ...s.done } };
}
export const save = (s: Saved) => void AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
