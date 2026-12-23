export type Snd = 'tap' | 'good' | 'bad' | 'tick' | 'end';
/** [fréquence Hz, début s, durée s, volume] */
export const RECIPES: Record<Snd, [number, number, number, number][]> = {
  tap: [[520, 0, 0.06, 0.18]],
  good: [[659, 0, 0.12, 0.25], [880, 0.08, 0.14, 0.25], [1319, 0.16, 0.28, 0.22]],
  bad: [[233, 0, 0.16, 0.3], [175, 0.12, 0.3, 0.3]],
  tick: [[990, 0, 0.04, 0.14]],
  end: [[523, 0, 0.16, 0.22], [659, 0.12, 0.16, 0.22], [784, 0.24, 0.16, 0.22], [1047, 0.36, 0.5, 0.25]],
};
