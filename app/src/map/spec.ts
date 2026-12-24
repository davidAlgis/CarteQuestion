import type { Feature, FeatureCollection } from 'geojson';
import { ADM, CITIES, COUNTRIES, geo, GEOTXT, region, SOVS, SPOTS } from '../data';
import type { Game } from '../logic/game';
import { hitDot, hitLine, hitShape, lines, shapes, type Dot, type View } from '../logic/geo';
import { C, mix } from '../theme';
import type { Group, Mode, Pt, Zone } from '../types';

export type Marks = { sel: string | null; good: string[]; bad: string[] };
export type LayerDef = { id: string; source: string; type: 'fill' | 'line' | 'circle'; paint: Record<string, any>; layout?: Record<string, any>; filter?: any; minzoom?: number };
export type MapProps = {
  /** Affiche routes, rivières et lacs. */ guides: boolean;
  game: Game; land: string[]; marks: Marks; home: View; focus: View | null; label: { pt: Pt; text: string; ok: boolean } | null;
  /** Groupe attendu : dans un mélange, on touche soit une région française, soit un département. */
  group?: Group;
  /** Lieu touché, et endroit exact du doigt. */
  onTap: (id: string | null, at: Pt) => void;
};

const OWNER: Record<Group, string> = { US: 'USA', DE: 'DEU', AU: 'AUS', CA: 'CAN', FRR: 'FRA', FRD: 'FRA', EN: '', IT: 'ITA', ES: 'ESP', LB: 'LBN', JP: 'JPN' };
/** Villes d'un pays découpé, hors de France. */
const TOWNS: Partial<Record<Mode, Group>> = { usville: 'US', jpville: 'JP' };
const dots = (l: Dot[]) => JSON.stringify({ type: 'FeatureCollection', features: l.map((d) => ({ type: 'Feature', properties: { id: d.id }, geometry: { type: 'Point', coordinates: d.pt } })) });
const only = (fc: FeatureCollection, ids: Set<string>): FeatureCollection => ({ ...fc, features: fc.features.filter((f) => ids.has(f.properties!.id)) });
const isIn = (ids: string[]) => ['in', ['get', 'id'], ['literal', ids]];
export const NONE = '{"type":"FeatureCollection","features":[]}';

let world: ReturnType<typeof shapes> | null = null;
/** Décode la carte du monde à l'avance (appelé pendant que le joueur choisit son niveau). */
export const warm = () => (world ??= shapes(geo('monde')));

/**
 * Tout ce que la carte doit dessiner et comprendre pour une partie donnée.
 * Le fond ne change jamais pendant la partie : seule la petite source « hi » (lieux en surbrillance) est mise à jour.
 */
export function scene(game: Game, land: string[], guides = false) {
  const act = new Set(game.active), { kind } = game;
  const sources: Record<string, string> = { world: GEOTXT.monde };
  let hit: (tap: Pt, z: number, group?: Group) => string | null;
  let fc: FeatureCollection | null = null, pts: Dot[] = [];
  let hide: string[] = [];
  const spot = kind === 'spot' || kind === 'street', { mode } = game, city = mode === 'rues' || mode === 'metro', liban = mode === 'lbreg' || mode === 'lbville', away = TOWNS[mode];
  /** Niveau de détail des sources fines, et zoom maximal autorisé. */
  const detail: Record<string, number> = {}, maxZoom = city ? 16 : away || mode === 'jppref' ? 10 : spot || liban ? 12 : 9;
  // Petites cartes : un fond bien plus fourni (forêts, bâti, rail, routes secondaires).
  const close = guides && (city || liban || mode === 'alsace');
  if (liban) { hide = ['LBN']; sources[spot ? 'base' : 'adm'] = GEOTXT.liban; detail[spot ? 'base' : 'adm'] = 11; if (close) { sources.local = GEOTXT.localliban; detail.local = 12; } }
  if (spot) {
    if (!liban) { hide = [away ? OWNER[away] : 'FRA']; sources.adm = GEOTXT.divisions; }
    if (mode === 'alsace') { sources.base = GEOTXT.alsace; detail.base = 11; }
    if (city) { sources.base = GEOTXT.paris; detail.base = 14; }
    // Placé ici, car sur téléphone les couches s'empilent dans l'ordre des sources : les parcs passent sous les rues.
    if (close && !liban) { sources.local = city ? GEOTXT.localparis : GEOTXT.localalsace; detail.local = city ? 14 : 12; }
    if (mode === 'rues' || (guides && mode === 'metro')) { sources.trame = GEOTXT.trame; detail.trame = 13; }
    if (mode === 'rues') { sources.rivers = GEOTXT.rues; detail.rivers = 14; }
    if (mode === 'metro') { sources.metro = GEOTXT.metro; detail.metro = 13; }
    if (kind === 'street') {
      fc = only(geo('rues'), act);
      const l = lines(fc);
      hit = (t, z) => hitLine(t, z, l, 26);
    } else {
      pts = game.active.map((id) => ({ id, pt: SPOTS[id].p }));
      hit = (t, z) => hitDot(t, z, pts, 32)?.id ?? null;
    }
    if (city || liban || mode === 'alsace') detail.hi = 14;
  } else if (kind === 'adm') {
    const l = ADM.filter((a) => act.has(a.id)), of = new Map(ADM.map((a) => [a.id, a.g]));
    pts = l.filter((a) => a.small).map((a) => ({ id: a.id, pt: a.pt }));
    fc = geo(liban ? 'liban' : 'divisions');
    if (liban) detail.hi = 14; else sources.adm = GEOTXT.divisions;
    hide = [...new Set(l.map((a) => OWNER[a.g]))];
    const s = shapes(only(fc, act)), sets = new Map<string, Set<string>>();
    const other = (g?: Group) => (g === 'FRR' ? 'FRD' : 'FRR');
    hit = (t, z, g) => {
      const k = other(g);
      if (!sets.has(k)) sets.set(k, new Set(l.filter((a) => a.g !== k || !l.some((x) => x.g === (k === 'FRR' ? 'FRD' : 'FRR'))).map((a) => a.id)));
      const ok = sets.get(k)!;
      return hitShape(t, z, s, ok, pts.filter((p) => ok.has(p.id) && of.has(p.id)));
    };
  } else if (kind === 'poly') {
    pts = COUNTRIES.filter((c) => c.small && act.has(c.id)).map((c) => ({ id: c.id, pt: c.pt }));
    fc = geo('monde');
    hit = (t, z) => hitShape(t, z, warm(), act, pts);
  } else if (kind === 'sov') {
    pts = SOVS.filter((c) => c.small && act.has(c.id)).map((c) => ({ id: c.id, pt: c.pt }));
    fc = only(geo('contestes'), act);
    sources.sov = JSON.stringify(fc);
    const s = shapes(fc);
    hit = (t, z) => hitShape(t, z, s, act, pts);
  } else if (kind === 'river') {
    sources.rivers = GEOTXT.fleuves;
    fc = only(geo('fleuves'), act);
    const l = lines(fc);
    hit = (t, z) => hitLine(t, z, l, 26);
  } else {
    pts = CITIES.filter((c) => act.has(c.id)).map((c) => ({ id: c.id, pt: c.pt }));
    hit = (t, z) => hitDot(t, z, pts, 32)?.id ?? null;
  }
  const local = (spot && !away) || mode === 'dept';
  if (guides && !close) { sources.guides = local ? GEOTXT.reperesfr : GEOTXT.reperes; detail.guides = local ? 9 : 7; }
  if (pts.length) sources.dots = dots(pts);

  const line = kind === 'river' || kind === 'street', poly = kind === 'poly', town = kind === 'city' || (kind === 'spot' && mode !== 'metro'), on = isIn(land), off = hide.length ? ['!', isIn(hide)] : ['!', on];
  // Vue « collection » : les lieux trouvés passent en vert, sans source supplémentaire.
  const got = game.found ? isIn(game.found) : null, lit = <X,>(yes: X, no: X): any => (got ? ['case', got, yes, no] : no);
  const dim = mix(C.sky, C.shadow, 0.38), round = { 'line-cap': 'round', 'line-join': 'round' };
  /** Frontières : épaisseur vue de loin, puis de près. */
  const edge = (a: number, b: number) => ['interpolate', ['linear'], ['zoom'], 1, a, 5, b];
  const L: LayerDef[] = [
    { id: 'off', source: 'world', type: 'fill', filter: off, paint: { 'fill-color': dim, 'fill-antialias': false } },
    { id: 'offl', source: 'world', type: 'line', filter: off, layout: round, paint: { 'line-color': mix(dim, C.paper, 0.35), 'line-width': edge(0.7, 1.3) } },
    { id: 'on', source: 'world', type: 'fill', filter: on, paint: { 'fill-color': poly ? lit(C.green, C.cream) : C.cream, 'fill-antialias': false } },
    { id: 'onl', source: 'world', type: 'line', filter: on, layout: round, paint: { 'line-color': mix(C.cream, poly ? C.ink : C.shadow, poly ? 0.75 : 0.9), 'line-width': poly ? edge(1.3, 2.4) : edge(1.1, 2) } },
  ];
  /** Fond détaillé des petites cartes. */
  const finely = () => {
    const is = (x: string) => ['==', ['get', 't'], x], g = (t: string, k: number) => ['all', is(t), ['==', ['get', 'k'], k]], road = mix(C.cream, C.shadow, city ? 0.5 : 0.62), pale = mode === 'metro' ? 0.18 : 0.3;
    const w = (a: number, b: number) => ['interpolate', ['linear'], ['zoom'], city ? 11 : 8, a, city ? 15 : 12, b];
    const add = (id: string, filter: any, color: string, width: any, minzoom?: number) => L.push({ id, source: 'local', type: 'line', filter, layout: round, paint: { 'line-color': color, 'line-width': width }, ...(minzoom ? { minzoom } : null) });
    L.push(
      { id: 'lf', source: 'local', type: 'fill', filter: is('f'), paint: { 'fill-color': mix(C.cream, C.fern, pale), 'fill-antialias': false } },
      { id: 'lb', source: 'local', type: 'fill', filter: is('b'), paint: { 'fill-color': mix(C.cream, C.shadow, 0.42), 'fill-antialias': false } },
      { id: 'lw', source: 'local', type: 'fill', filter: is('w'), paint: { 'fill-color': C.sky, 'fill-antialias': false } });
    add('le2', g('e', 2), C.sky, w(0.8, 2.4)); add('le1', g('e', 1), C.sky, w(1.4, 3.4)); add('le0', g('e', 0), C.sky, w(2.6, 7));
    if (!city) add('lr3', g('r', 3), road, w(0.4, 1.3), 9);
    // Pour le métro, les routes se confondraient avec les lignes : seul le périphérique reste, en gris.
    if (mode !== 'metro') add('lr2', g('r', 2), road, w(0.6, city ? 4 : 1.9));
    add('lr1', g('r', 1), mode === 'metro' ? mix(C.cream, C.shadow, 0.42) : mix(C.cream, C.orange, city ? 0.45 : 0.6), w(1.2, city ? 5 : 3.2));
    add('lv', is('v'), mix(C.cream, C.ink, mode === 'metro' ? 0.22 : city ? 0.4 : 0.6), w(0.6, 1.4));
  };
  // Le contour fin du Liban ne colle pas à la carte du monde : une bande sombre comble l'écart le long de la frontière.
  if (liban) L.push({ id: 'gap', source: spot ? 'base' : 'adm', type: 'line', filter: ['==', ['get', 't'], 'bord'], layout: round, paint: { 'line-color': dim, 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 7, 8, 12, 256] } });
  if (spot) {
    const frd = ['==', ['get', 'g'], away ?? 'FRD'], is = (x: string) => ['==', ['get', 't'], x];
    const near = mode === 'metro' ? ['FR-75', 'FR-77', 'FR-78', 'FR-91', 'FR-92', 'FR-93', 'FR-94', 'FR-95'] : (region.get(game.region) as Zone).land ?? [];
    const own = mode === 'alsace' ? ['FR-67', 'FR-68'] : [], bright = isIn(near);
    if (sources.adm) L.push(
      { id: 'fo', source: 'adm', type: 'fill', filter: ['all', frd, ['!', isIn([...near, ...own])]], paint: { 'fill-color': dim, 'fill-antialias': false } },
      { id: 'fol', source: 'adm', type: 'line', filter: ['all', frd, ['!', isIn([...near, ...own])]], layout: round, paint: { 'line-color': mix(dim, C.paper, 0.35), 'line-width': 1.2 } },
      { id: 'fi', source: 'adm', type: 'fill', filter: ['all', frd, bright], paint: { 'fill-color': mode === 'metro' ? mix(C.cream, C.shadow, 0.16) : C.cream, 'fill-antialias': false } },
      { id: 'fil', source: 'adm', type: 'line', filter: ['all', frd, bright], layout: round, paint: { 'line-color': mix(C.cream, C.shadow, 0.85), 'line-width': edge(1.1, 1.8) } });
    // Le contour fin de l'Alsace ne colle pas au pixel près à la carte du monde : on bouche les interstices.
    if (own.length) L.push({ id: 'gap', source: 'adm', type: 'line', filter: isIn(own), layout: round, paint: { 'line-color': dim, 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 7, 10, 12, 320] } });
    if (sources.base) L.push(
      { id: 'ba', source: 'base', type: 'fill', filter: is('land'), paint: { 'fill-color': C.cream, 'fill-antialias': false } },
      { id: 'bal', source: 'base', type: 'line', filter: is('land'), layout: round, paint: { 'line-color': mix(C.cream, C.shadow, city ? 0.6 : 0.9), 'line-width': city ? 1.6 : 2 } });
    if (close) finely();
    if (sources.trame) L.push({ id: 'tr', source: 'trame', type: 'line', paint: { 'line-color': mix(C.cream, C.shadow, 0.3), 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.5, 15, 3] } });
    if (city) L.push({ id: 'eau', source: 'base', type: 'fill', filter: is('eau'), paint: { 'fill-color': mode === 'metro' ? mix(C.sky, C.cream, 0.55) : C.sky, 'fill-antialias': false } });
    if (sources.metro) L.push({ id: 'me', source: 'metro', type: 'line', layout: round, paint: { 'line-color': ['get', 'c'], 'line-width': 3 } });
  } else if (sources.adm) {
    // Les pays découpés remplacent leur silhouette ; les morceaux hors jeu restent voilés. Les régions françaises se dessinent par-dessus leurs départements.
    const groups = [...new Set(ADM.filter((a) => act.has(a.id)).map((a) => a.g))], shown = ['in', ['get', 'g'], ['literal', groups]], play = isIn(game.active);
    const both = groups.includes('FRR') && groups.includes('FRD'), thin = both ? ['all', play, ['!=', ['get', 'g'], 'FRR']] : play;
    L.push(
      { id: 'admo', source: 'adm', type: 'fill', filter: ['all', shown, ['!', play]], paint: { 'fill-color': dim, 'fill-antialias': false } },
      { id: 'admol', source: 'adm', type: 'line', filter: ['all', shown, ['!', play]], layout: round, paint: { 'line-color': mix(dim, C.paper, 0.35), 'line-width': edge(0.7, 1.3) } },
      { id: 'adm', source: 'adm', type: 'fill', filter: thin, paint: { 'fill-color': lit(C.green, C.cream), 'fill-antialias': false } },
      { id: 'adml', source: 'adm', type: 'line', filter: thin, layout: round, paint: { 'line-color': mix(C.cream, C.ink, both ? 0.6 : 0.75), 'line-width': both ? edge(0.9, 1.5) : edge(1.3, 2.4) } });
    // Fond détaillé sous les frontières des districts, qui doivent rester nettes.
    if (liban && close) { const top = L.pop()!; finely(); L.push(top); }
    if (both && got) L.push({ id: 'admf', source: 'adm', type: 'fill', filter: ['all', ['==', ['get', 'g'], 'FRR'], got], paint: { 'fill-color': C.green, 'fill-opacity': 0.35 } });
    if (both) L.push({ id: 'admr', source: 'adm', type: 'line', filter: ['==', ['get', 'g'], 'FRR'], layout: round, paint: { 'line-color': C.ink, 'line-width': edge(1.8, 3.2) } });
  }
  if (sources.guides) {
    // Repères : discrets, sous les lieux à trouver. Pas de rivières quand ce sont elles qu'on cherche.
    const is = (x: string, k: number) => ['all', ['==', ['get', 't'], x], ['==', ['get', 'k'], k]], road = mix(C.cream, C.shadow, 0.6), far = local ? 6.5 : 3.2;
    const wide = (a: number, b: number) => ['interpolate', ['linear'], ['zoom'], local ? 5 : 1, a, local ? 10 : 7, b];
    L.push({ id: 'gl', source: 'guides', type: 'fill', filter: is('l', 1), paint: { 'fill-color': C.sky, 'fill-antialias': false } });
    if (kind !== 'river') L.push(
      { id: 'ge', source: 'guides', type: 'line', filter: is('e', 1), layout: round, paint: { 'line-color': C.sky, 'line-width': wide(local ? 1.4 : 1, 3.2) } },
      { id: 'ge2', source: 'guides', type: 'line', minzoom: far, filter: is('e', 2), layout: round, paint: { 'line-color': C.sky, 'line-width': wide(local ? 0.9 : 0.6, 2.2) } });
    L.push(
      { id: 'gr', source: 'guides', type: 'line', filter: is('r', 1), layout: round, paint: { 'line-color': road, 'line-width': wide(local ? 0.9 : 0.45, 2) } },
      { id: 'gr2', source: 'guides', type: 'line', minzoom: far + 0.6, filter: is('r', 2), layout: round, paint: { 'line-color': road, 'line-width': wide(0.4, 1.2) } });
  }
  if (sources.sov) L.push(
    { id: 'sov', source: 'sov', type: 'fill', paint: { 'fill-color': C.gold, 'fill-antialias': false } },
    { id: 'sovl', source: 'sov', type: 'line', layout: round, paint: { 'line-color': C.ink, 'line-width': edge(1.4, 2.2) } });
  if (sources.rivers) L.push(
    { id: 'rivc', source: 'rivers', type: 'line', filter: isIn(game.active), layout: round, paint: { 'line-color': C.paper, 'line-width': 5.5 } },
    { id: 'riv', source: 'rivers', type: 'line', filter: isIn(game.active), layout: round, paint: { 'line-color': lit(C.green, C.teal), 'line-width': lit(4.5, got ? 2 : 3) } });
  // Surbrillance : t = forme (p surface, l tracé, d point), k = sens (s choisi, g juste, b faux).
  const t = (x: string) => ['==', ['get', 't'], x], tone = ['match', ['get', 'k'], 'g', C.green, 'b', C.red, kind === 'sov' || line ? C.orange : C.gold];
  if (fc && !line) L.push(
    { id: 'hp', source: 'hi', type: 'fill', filter: t('p'), paint: { 'fill-color': tone, 'fill-antialias': false } },
    { id: 'hpl', source: 'hi', type: 'line', filter: t('p'), layout: { 'line-join': 'round' }, paint: { 'line-color': C.ink, 'line-width': 3 } });
  if (line) L.push(
    { id: 'hlc', source: 'hi', type: 'line', filter: t('l'), layout: round, paint: { 'line-color': C.ink, 'line-width': 9 } },
    { id: 'hl', source: 'hi', type: 'line', filter: t('l'), layout: round, paint: { 'line-color': tone, 'line-width': 6 } });
  if (sources.dots) L.push(
    { id: 'dots', source: 'dots', type: 'circle', paint: { 'circle-color': lit(C.green, town ? (got ? mix(C.cream, C.shadow, 0.55) : C.orange) : kind === 'sov' ? C.gold : C.cream), 'circle-radius': got && (town || mode === 'metro') ? lit(6, 3) : town ? 7 : 6, 'circle-stroke-color': town ? C.paper : C.ink, 'circle-stroke-width': got ? 1 : town ? 2 : 1.4 } },
    { id: 'hd', source: 'hi', type: 'circle', filter: t('d'), paint: { 'circle-color': tone, 'circle-radius': 11, 'circle-stroke-color': C.ink, 'circle-stroke-width': 2.4 } });
  sources.hi = NONE;

  const shape = new Map<string, Feature>(fc?.features.map((f) => [f.properties!.id, f])), dot = new Map(pts.map((p) => [p.id, p.pt]));
  const hi = (m: Marks): string => {
    const f: Feature[] = [];
    const add = (id: string, k: string) => {
      const s = shape.get(id), d = dot.get(id);
      if (s) f.push({ type: 'Feature', properties: { k, t: line ? 'l' : 'p' }, geometry: s.geometry });
      if (d) f.push({ type: 'Feature', properties: { k, t: 'd' }, geometry: { type: 'Point', coordinates: d } });
    };
    for (const id of m.good) add(id, 'g');
    for (const id of m.bad) add(id, 'b');
    if (m.sel) add(m.sel, 's');
    return f.length ? JSON.stringify({ type: 'FeatureCollection', features: f }) : NONE;
  };
  return { sources, layers: L, hit, hi, detail, maxZoom };
}
