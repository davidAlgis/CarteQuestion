import type * as ML from 'maplibre-gl';
import maplibregl from './gl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { near, wrap } from '../logic/geo';
import { C, F } from '../theme';
import type { Pt } from '../types';
import { scene, type MapProps } from './spec';

/** Web : MapLibre GL JS, même scène que la version native. */
export default function MapView({ game, land, guides, marks, home, focus, label, group, onTap }: MapProps) {
  const box = useRef<HTMLDivElement>(null), map = useRef<ML.Map | null>(null);
  const [ready, setReady] = useState(false);
  const s = useMemo(() => scene(game, land, guides), [game, land, guides]);
  const tap = useRef(onTap);
  tap.current = onTap;
  const grp = useRef(group);
  grp.current = group;

  useEffect(() => {
    const m = new maplibregl.Map({
      container: box.current!, attributionControl: false, dragRotate: false, doubleClickZoom: false, pitchWithRotate: false, minZoom: 0, maxZoom: s.maxZoom, center: home.center, zoom: home.zoom, fadeDuration: 0,
      style: {
        version: 8,
        sources: Object.fromEntries(Object.entries(s.sources).map(([k, data]) => [k, { type: 'geojson', data: JSON.parse(data), tolerance: 0.5 }])) as any,
        layers: [{ id: 'sea', type: 'background', paint: { 'background-color': C.sky } }, ...s.layers.map(({ filter, layout, ...l }) => ({ ...l, ...(filter && { filter }), ...(layout && { layout }) } as any))],
      },
    });
    m.touchZoomRotate.disableRotation();
    m.keyboard.disableRotation();
    m.on('load', () => setReady(true));
    m.on('click', (e) => { const at: Pt = [wrap(e.lngLat.lng), e.lngLat.lat]; tap.current(s.hit(at, m.getZoom(), grp.current), at); });
    m.getCanvas().style.cursor = 'pointer';
    map.current = m;
    return () => { map.current = null; m.remove(); };
  }, [s]);

  useEffect(() => {
    if (!ready || !map.current) return;
    (map.current.getSource('hi') as ML.GeoJSONSource).setData(JSON.parse(s.hi(marks)));
  }, [marks, ready, s]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const v = focus ?? home;
    m.easeTo({ center: [near(v.center[0], m.getCenter().lng), v.center[1]], zoom: v.zoom, duration: focus ? 700 : 450 });
  }, [focus, home]);

  useEffect(() => {
    if (!label || !map.current) return;
    const el = document.createElement('div');
    el.textContent = label.text;
    Object.assign(el.style, { background: C.ink, color: C.paper, border: `2px solid ${label.ok ? C.green : C.gold}`, borderRadius: '14px', padding: '4px 12px', font: `500 15px ${F.mid}, sans-serif`, whiteSpace: 'nowrap', pointerEvents: 'none' });
    const mk = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -10] }).setLngLat([near(label.pt[0], (focus ?? home).center[0]), label.pt[1]] as Pt).addTo(map.current);
    return () => { mk.remove(); };
  }, [label]);

  return <div ref={box} style={{ position: 'absolute', inset: 0 }} />;
}
