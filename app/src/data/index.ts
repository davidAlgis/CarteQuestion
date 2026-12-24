import type { FeatureCollection } from 'geojson';
import type { Adm, City, Country, Currency, Region, River, Sov, Mode, Spot, Zone } from '../types';
const g = require('./game.json');
export const REGIONS: Region[] = g.regions;
export const COUNTRIES: Country[] = g.countries;
export const CURRENCIES: Currency[] = g.currencies;
export const RIVERS: River[] = g.rivers;
export const CITIES: City[] = g.cities;
export const SOVS: Sov[] = g.sovs;
export const country = new Map(COUNTRIES.map((c) => [c.id, c]));
export const currency = new Map(CURRENCIES.map((c) => [c.id, c]));
const d = require('./divisions.json');
const lb = require('./liban.json'), us = require('./usa.json'), jp = require('./japon.json');
export const ADM: Adm[] = [...d.adm, ...lb.adm, ...jp.adm];
const f = require('./france.json');
export const SPOTS: Record<string, Spot> = { ...f.spots, ...lb.spots, ...us.spots, ...jp.spots };
/** Lieux de chaque sous-mode de France, du Liban, des États-Unis ou du Japon, du plus connu au moins connu : [identifiant, rareté]. */
export const LISTS: Partial<Record<Mode, [string, number][]>> = { ...f.lists, ...lb.lists, ...us.lists, ...jp.lists };
export const OVERSEAS: Record<string, Region['b']> = { ...f.boxes, ...us.boxes, ...jp.boxes };
export const ZONES: Zone[] = [...d.zones, ...f.zones, ...lb.zones, ...us.zones, ...jp.zones];
/** Cadrage de chaque pays découpé, utilisé quand une partie mélange plusieurs pays. */
export const BOXES: Record<Adm['g'], Region['b']> = d.boxes;
export const region = new Map<string, Region>([...REGIONS, ...ZONES].map((r) => [r.id, r]));
const own = new Map<Mode, Zone[]>();
for (const z of ZONES) own.set(z.mode, [...(own.get(z.mode) ?? []), z]);
const WHOLE = REGIONS.filter((r) => r.kind === 'w');
/** Terrain de jeu d'un mode : le monde, ou le territoire propre au mode. */
export const zonesOf = (m: Mode): Region[] => own.get(m) ?? WHOLE;
export const FLAGS: Record<string, string> = require('./flags.json');
/** Cartes en texte GeoJSON : transmises telles quelles à MapLibre, décodées une seule fois pour savoir ce qu'on touche. */
export const GEOTXT: { monde: string; contestes: string; fleuves: string; divisions: string; alsace: string; paris: string; trame: string; rues: string; metro: string; reperes: string; reperesfr: string; localalsace: string; localparis: string; liban: string; localliban: string } = require('./cartes.json');
const parsed: Partial<Record<keyof typeof GEOTXT, FeatureCollection>> = {};
export const geo = (k: keyof typeof GEOTXT): FeatureCollection => (parsed[k] ??= JSON.parse(GEOTXT[k]));
