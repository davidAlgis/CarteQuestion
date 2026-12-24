import { createContext, useContext } from 'react';
import type { STR } from './i18n';
import type { Seen } from './logic/collection';
import type { Best, Saved } from './store';
import type { Diff, Lang, Mode } from './types';
export type Route =
  | { s: 'menu' } | { s: 'france' } | { s: 'diff'; mode: Mode; reg: string } | { s: 'col'; mode: Mode; reg: string }
  | { s: 'game'; mode: Mode; reg: string; diff: Diff; n: number }
  | { s: 'result'; mode: Mode; reg: string; diff: Diff; res: Best; record: boolean; seen: Seen; /** Lieux ajoutés à la collection. */ fresh: number; missed: { id: string; label: string; answer: string }[] };
export type Ctx = { lang: Lang; t: (typeof STR)['fr']; saved: Saved; update: (p: Partial<Saved>) => void; go: (r: Route) => void; w: number; h: number };
export const AppCtx = createContext<Ctx>(null as any);
export const useApp = () => useContext(AppCtx);
