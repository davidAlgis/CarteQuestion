import { createContext, useContext } from 'react';
import type { STR } from './i18n';
import type { Best, Saved } from './store';
import type { Diff, Lang, Mode } from './types';
export type Route =
  | { s: 'menu' } | { s: 'france' } | { s: 'region'; mode: Mode } | { s: 'diff'; mode: Mode; reg: string }
  | { s: 'game'; mode: Mode; reg: string; diff: Diff; n: number }
  | { s: 'result'; mode: Mode; reg: string; diff: Diff; res: Best; record: boolean; missed: { id: string; label: string; answer: string }[] };
export type Ctx = { lang: Lang; t: (typeof STR)['fr']; saved: Saved; update: (p: Partial<Saved>) => void; go: (r: Route) => void; w: number; h: number };
export const AppCtx = createContext<Ctx>(null as any);
export const useApp = () => useContext(AppCtx);
