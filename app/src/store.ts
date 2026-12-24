import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Mem } from './logic/collection';
import type { Lang, Level, Mode, Pick } from './types';
export type Best = { good: number; total: number; time: number; bonus: number };
export type Saved = { lang?: Lang; sound: boolean; /** Routes, rivières et lacs sur les cartes. */ guides: boolean; /** Modes décochés du Grand mélange. */ off?: Pick[]; best: Record<string, Best>; /** Lieux posés et trouvés, par mode. */ col: Partial<Record<Mode, Mem>> };
const KEY = 'cartequestion.v1';
export const bestKey = (m: Mode | 'melange', r: string, d: Level) => `${m}/${r}/${d}`;
/** Le record est le nombre de bonnes réponses ; le bonus départage les égalités. */
export const beats = (a: Best, b?: Best) => !b || a.good > b.good || (a.good === b.good && a.bonus > b.bonus);
/** En Arcade et dans le Grand mélange, ce sont les points qui font le record. */
export const beatsPoints = (a: Best, b?: Best) => !b || a.bonus > b.bonus;
export async function load(): Promise<Saved> {
  let s: Saved = { sound: true, guides: true, best: {}, col: {} };
  try { s = { ...s, ...JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') }; } catch { /* sauvegarde illisible */ }
  return s;
}
export const save = (s: Saved) => void AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
