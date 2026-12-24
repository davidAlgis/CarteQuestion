export type Lang = 'fr' | 'en';
export type Mode = 'drapeau' | 'capitale' | 'pays' | 'fleuve' | 'devise' | 'ville' | 'dept' | 'usa' | 'mix' | 'pref' | 'sspref' | 'villefr' | 'alsace' | 'rues' | 'metro';
/** Entrées du menu : un mode, ou un dossier de sous-modes. */
export type Entry = Mode | 'france' | 'melange';
/** Ce qu'on peut cocher dans le Grand mélange. */
export type Pick = Mode | 'souverainete';
export type Diff = 'facile' | 'normal' | 'difficile' | 'souverainete';
/** Façon de jouer : un niveau, l'Arcade (jusqu'à 3 erreurs) ou le quiz du Grand mélange. */
export type Level = Diff | 'arcade' | 'quiz';
export type L10n = { fr: string; en: string };
export type Pt = [number, number];
export type Country = { id: string; n: L10n; cap: L10n; pop: number; area: number; cur: string[]; pt: Pt; small: boolean; r: number; rc: number };
export type Currency = { id: string; n: L10n; q: L10n; sym: string; co: string[]; r: number };
export type River = { id: string; n: L10n; len: number | null; mouth: L10n | null; co: string[]; reg: string[]; pt: Pt; r: number };
export type City = { id: string; n: L10n; co: string; pop: number; pt: Pt; r: number };
export type Sov = { id: string; n: L10n; reg: string[]; pt: Pt; small: boolean; flag: boolean; cap?: L10n; cur?: L10n; info: L10n };
export type Region = { id: string; n: L10n; kind: 'w' | 'c' | 's'; b: [number, number, number, number]; m: string[] };
export type Kind = 'poly' | 'sov' | 'river' | 'city' | 'adm' | 'spot' | 'street';
/** Lieu du mode France : commune (c…), station (m…) ou rue (r…). */
export type Spot = { n: string; p: Pt; d?: string; h?: number; s?: 1 | 2; a?: number[]; l?: number; m?: string[] };
/** Groupes de divisions : États, Länder, provinces, régions et départements. */
export type Group = 'US' | 'DE' | 'AU' | 'CA' | 'FRR' | 'FRD' | 'EN' | 'IT' | 'ES';
export type Adm = { id: string; g: Group; n: L10n; cap?: L10n; no?: string; up?: string; pop: number; area: number; pt: Pt; small?: boolean; r: number };
export type Zone = Region & { mode: Mode; land?: string[] };
