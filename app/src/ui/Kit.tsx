import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { FLAGS } from '../data';
import { buzz } from '../haptics';
import { play } from '../sound';
import { useApp } from '../app-context';
import { percent, type Progress } from '../logic/progress';
import { C, F, isWeb } from '../theme';
import { Icon } from './Icons';

const nd = !isWeb;

/** Bouton « touche de clavier » : s'enfonce puis rebondit. */
export function Press({ children, onPress, color = C.paper, edge = C.shadow, style, inner, disabled, checked, label, radius = 22, depth = 5 }: {
  children: ReactNode; onPress: () => void; color?: string; edge?: string; style?: StyleProp<ViewStyle>; inner?: StyleProp<ViewStyle>; disabled?: boolean; /** Case à cocher. */ checked?: boolean; label: string; radius?: number; depth?: number;
}) {
  const v = useRef(new Animated.Value(0)).current;
  const to = (n: number) => Animated.spring(v, { toValue: n, useNativeDriver: nd, speed: n ? 60 : 16, bounciness: n ? 0 : 16 }).start();
  return (
    <Pressable accessibilityRole={checked === undefined ? 'button' : 'checkbox'} aria-checked={checked} accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, ...(checked !== undefined && { checked }) }} disabled={disabled} style={[{ opacity: disabled ? 0.45 : 1 }, style]}
      onPressIn={() => to(1)} onPressOut={() => to(0)} onPress={() => { play('tap'); buzz('tap'); onPress(); }}>
      <View style={{ backgroundColor: edge, borderRadius: radius, flexGrow: 1 }}>
        <Animated.View style={[{ backgroundColor: color, borderRadius: radius, flexGrow: 1, marginBottom: depth, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, depth] }) }] }, inner]}>{children}</Animated.View>
      </View>
    </Pressable>
  );
}

/** Apparition en rebond, décalée selon l'ordre. */
export function Pop({ i = 0, children, style, from = 26 }: { i?: number; children: ReactNode; style?: StyleProp<ViewStyle>; from?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.spring(v, { toValue: 1, delay: Math.min(i, 14) * 38, useNativeDriver: nd, speed: 13, bounciness: 9 });
    a.start();
    return () => a.stop();
  }, []);
  return <Animated.View style={[{ opacity: v.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }, style]}>{children}</Animated.View>;
}

/** Rebond (ok) ou secousse (erreur) quand `k` change. */
export function Jolt({ k, kind, children, style }: { k: number; kind: 'bump' | 'shake'; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!k) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: kind === 'bump' ? 420 : 380, easing: Easing.out(Easing.quad), useNativeDriver: nd }).start();
  }, [k]);
  const t = kind === 'bump'
    ? [{ scale: v.interpolate({ inputRange: [0, 0.3, 0.65, 1], outputRange: [1, 1.28, 0.95, 1] }) }]
    : [{ translateX: v.interpolate({ inputRange: [0, 0.15, 0.35, 0.55, 0.75, 1], outputRange: [0, -11, 10, -7, 4, 0] }) }];
  return <Animated.View style={[style, { transform: t }]}>{children}</Animated.View>;
}

const BITS = Array.from({ length: 18 }, (_, i) => ({ a: (i / 18) * Math.PI * 2 + (i % 3) * 0.3, d: 90 + ((i * 47) % 130), c: [C.gold, C.orange, C.coral, C.green, C.teal][i % 5], s: 7 + (i % 4) * 3, r: (i * 97) % 360 }));
/** Petite pluie de confettis, relancée quand `k` change. */
export function Confetti({ k, big }: { k: number; big?: boolean }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!k) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: big ? 1500 : 900, easing: Easing.out(Easing.cubic), useNativeDriver: nd }).start();
  }, [k]);
  if (!k) return null;
  const m = big ? 1.7 : 1;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%' }}>
      {BITS.map((b, i) => (
        <Animated.View key={i} style={{ position: 'absolute', width: b.s, height: b.s, borderRadius: i % 2 ? b.s : 2, backgroundColor: b.c, opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }), transform: [
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(b.a) * b.d * m] }) },
          { translateY: v.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, Math.sin(b.a) * b.d * m - 30, Math.sin(b.a) * b.d * m + 40] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${b.r}deg`] }) }] }} />
      ))}
    </View>
  );
}

export function Flag({ id, h }: { id: string; h: number }) {
  return <View style={{ borderRadius: 7, overflow: 'hidden', borderWidth: 1.5, borderColor: C.ink, alignSelf: 'center' }}><Image source={{ uri: 'data:image/webp;base64,' + FLAGS[id] }} fadeDuration={0} style={{ height: h, width: h * 1.5 }} resizeMode="stretch" /></View>;
}

/** Médaille d'un niveau : 0 = aucune, puis bronze, argent, or. */
export function Medal({ k, size = 36 }: { k: number; size?: number }) {
  const { t } = useApp();
  return (
    <View accessibilityLabel={t.medals[k]} style={{ width: size, height: size, borderRadius: size, borderWidth: 2.5, borderColor: k ? C.ink : '#D9CBB3', backgroundColor: [C.paper, '#D9955B', '#CBD5DC', C.gold][k], alignItems: 'center', justifyContent: 'center' }}>
      <Icon g="star" size={size * 0.58} color={k ? C.paper : '#E9DCC8'} />
    </View>
  );
}
export const Bar = ({ p }: { p: Progress }) => (
  <View style={{ height: 10, borderRadius: 5, backgroundColor: '#EFE2CE', overflow: 'hidden' }}><View style={{ height: 10, borderRadius: 5, backgroundColor: C.green, width: `${p.done ? Math.max(2, (100 * p.done) / p.total) : 0}%` }} /></View>
);

/** Pastille « trouvés / total ». */
export function Badge({ p, pct, label, style }: { p: Progress; pct?: boolean; label: string; style?: StyleProp<ViewStyle> }) {
  const { lang } = useApp();
  const all = p.done === p.total, txt = pct ? percent(p, lang) : `${p.done}/${p.total}`;
  return (
    <View accessibilityLabel={`${txt} ${label}`} style={[{ flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 11, paddingHorizontal: 8, height: 22, backgroundColor: all ? C.tea : p.done ? '#FFE3A1' : C.cream }, style]}>
      {all ? <Icon g="check" size={14} /> : null}<T style={{ fontFamily: F.bold, fontSize: 13, lineHeight: 18 }}>{txt}</T>
    </View>
  );
}

/** `fit` réduit le texte pour qu'il tienne : coûteux à mesurer, donc réservé aux rares textes qui en ont besoin. */
type TProps = { children: ReactNode; style?: StyleProp<TextStyle>; lines?: number; fit?: boolean };
export const T = ({ children, style, lines, fit }: TProps) => (isWeb && lines ? <FitWeb style={style} lines={lines}>{children}</FitWeb>
  : <Text style={[st.t, style]} numberOfLines={lines} adjustsFontSizeToFit={fit} minimumFontScale={fit ? 0.6 : undefined}>{children}</Text>);
/** Les navigateurs ne savent pas réduire un texte trop long, ils le coupent : on baisse ici sa taille jusqu'à ce qu'il tienne. */
function FitWeb({ children, style, lines }: TProps) {
  const ref = useRef<any>(null), { width } = useWindowDimensions(), size = StyleSheet.flatten([st.t, style])!.fontSize!;
  useLayoutEffect(() => {
    let live = true;
    const shrink = () => {
      const el = ref.current as { style: { fontSize: string }; scrollHeight: number; clientHeight: number; scrollWidth: number; clientWidth: number } | null;
      if (!el || !live) return;
      for (let s = size; s >= size * 0.55; s--) { el.style.fontSize = s + 'px'; if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth) break; }
    };
    shrink();
    void (globalThis as any).document?.fonts?.ready.then(shrink);
    return () => { live = false; };
  }, [children, size, width]);
  return <Text ref={ref} style={[st.t, style]} numberOfLines={lines}>{children}</Text>;
}
export const st = StyleSheet.create({
  t: { color: C.ink, fontFamily: F.body, fontSize: 15 },
  h1: { fontFamily: F.title, fontSize: 38, letterSpacing: -0.5 },
  h2: { fontFamily: F.title, fontSize: 25 },
  h3: { fontFamily: F.mid, fontSize: 18 },
  soft: { color: C.slate, fontSize: 14 },
});
