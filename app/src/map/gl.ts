import type * as ML from 'maplibre-gl';
/** MapLibre GL JS est inséré tel quel dans la page (voir outils/html-unique.mjs). */
export default (globalThis as any).maplibregl as typeof ML;
