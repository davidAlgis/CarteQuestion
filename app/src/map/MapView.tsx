import { Camera, GeoJSONSource, Layer, Map as MLMap, Marker, type CameraRef, type MapRef } from '@maplibre/maplibre-react-native';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { near, wrap } from '../logic/geo';
import { C } from '../theme';
import type { Pt } from '../types';
import { MapLabel } from './MapLabel';
import { scene, type MapProps } from './spec';

const STYLE: any = { version: 8, sources: {}, layers: [{ id: 'sea', type: 'background', paint: { 'background-color': C.sky } }] };
const android = Platform.OS === 'android';

/** Android et iOS : MapLibre Native. */
export default memo(function MapView({ game, land, guides, marks, home, focus, label, group, onTap }: MapProps) {
  const map = useRef<MapRef>(null), cam = useRef<CameraRef>(null);
  const [ready, setReady] = useState(false);
  const s = useMemo(() => scene(game, land, guides), [game, land, guides]);
  const hi = useMemo(() => s.hi(marks), [s, marks]);
  const center = useRef<Pt>(home.center);
  const first = useRef(true);
  const grp = useRef(group);
  grp.current = group;
  useEffect(() => {
    if (!ready) return;
    if (first.current) { first.current = false; if (!focus) return; }
    const v = focus ?? home;
    cam.current?.easeTo({ center: [near(v.center[0], center.current[0]), v.center[1]], zoom: v.zoom, duration: focus ? 700 : 450 });
  }, [focus, home, ready]);

  // Android : on lit le toucher directement, sans le délai de 300 ms que MapLibre garde pour guetter un double-tap.
  const down = useRef<{ x: number; y: number; t: number } | null>(null);
  const start = (e: GestureResponderEvent) => { const n = e.nativeEvent; down.current = n.touches.length > 1 ? null : { x: n.pageX, y: n.pageY, t: Date.now() }; };
  const end = async (e: GestureResponderEvent) => {
    const d = down.current, n = e.nativeEvent;
    down.current = null;
    if (!d || !map.current || Date.now() - d.t > 450 || Math.hypot(n.pageX - d.x, n.pageY - d.y) > 12) return;
    try {
      const [p, z] = await Promise.all([map.current.unproject([n.pageX, n.pageY]), map.current.getZoom()]);
      const at: Pt = [wrap(p[0]), p[1]];
      onTap(s.hit(at, z, grp.current), at);
    } catch { /* carte pas encore prête */ }
  };
  return (
    <View style={StyleSheet.absoluteFill} onTouchStart={android ? start : undefined} onTouchEnd={android ? end : undefined} onTouchCancel={() => { down.current = null; }}>
      <MLMap
        ref={map} style={StyleSheet.absoluteFill} mapStyle={STYLE} logo={false} attribution={false} compass={false} touchRotate={false} touchPitch={false} doubleTapZoom={false} doubleTapHoldZoom={false} androidView="surface"
        onDidFinishLoadingMap={() => setReady(true)}
        onRegionDidChange={(e) => { center.current = e.nativeEvent.center as Pt; }}
        onPress={android ? undefined : async (e) => {
          const [lng, lat] = (e.nativeEvent as any).lngLat as Pt;
          const at: Pt = [wrap(lng), lat];
          onTap(s.hit(at, await map.current!.getZoom(), grp.current), at);
        }}
      >
        <Camera ref={cam} initialViewState={{ center: home.center, zoom: home.zoom }} minZoom={0} maxZoom={s.maxZoom} />
        {Object.entries(s.sources).map(([id, data]) => (
          <GeoJSONSource key={id} id={id} data={(id === 'hi' ? hi : data) as any} tolerance={0.5} maxzoom={s.detail[id] ?? 7} buffer={32}>
            {s.layers.filter((l) => l.source === id).map((l) => <Layer key={l.id} id={l.id} type={l.type as any} paint={l.paint as any} layout={l.layout as any} filter={l.filter} minzoom={l.minzoom} />)}
          </GeoJSONSource>
        ))}
        {label ? <Marker key={label.text} lngLat={[near(label.pt[0], (focus ?? home).center[0]), label.pt[1]]} anchor="bottom"><MapLabel text={label.text} ok={label.ok} /></Marker> : null}
      </MLMap>
      {/* Couche quasi invisible : sans elle, Android n'affiche pas ce qui passe au-dessus de la carte (voile, confettis) hors des panneaux. */}
      {android ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#ffffff01' }]} /> : null}
    </View>
  );
});
