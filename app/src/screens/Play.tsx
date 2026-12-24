import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Animated, BackHandler, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../app-context';
import { region } from '../data';
import { buzz } from '../haptics';
import { details, nameOf, pointOf } from '../logic/answer';
import { isFound, learn } from '../logic/collection';
import { buildGame, SECONDS, summary, type Outcome } from '../logic/game';
import { fit, near, px, type View as MView } from '../logic/geo';
import MapView from '../map/MapView';
import { play } from '../sound';
import { C, F, isWeb } from '../theme';
import type { Diff, Mode, Pt } from '../types';
import { Icon } from '../ui/Icons';
import { Confetti, Flag, Jolt, Pop, Press, st, T } from '../ui/Kit';

type Answer = { ok: boolean; hit: string | null; right: string };
const SHOW = { good: 4.5, bad: 7 };

export function Play({ mode, reg, diff }: { mode: Mode; reg: string; diff: Diff }) {
  const { t, lang, w, h, go, saved, update } = useApp();
  const ins = useSafeAreaInsets();
  const game = useMemo(() => buildGame(mode, reg, diff, saved.col[mode]), []);
  const land = useMemo(() => (game.kind === 'adm' ? [] : region.get(reg)!.m), [reg]);
  const pad = { t: ins.top + 78, b: ins.bottom + 170, s: 14 };

  const [i, setI] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const [ans, setAns] = useState<Answer | null>(null);
  const [focus, setFocus] = useState<MView | null>(null);
  /** Partie arrêtée : chrono figé et carte cachée, pour ne pas chercher la réponse hors du temps. */
  const [halt, setHalt] = useState<null | 'pause' | 'quit'>(null);
  const [hint, setHint] = useState(0);
  const out = useRef<Outcome[]>([]);
  const used = useRef(0);
  const q = game.questions[i];
  // Quand plusieurs pays sont mélangés, la carte se place d'elle-même sur le pays de la question.
  const home = useMemo(() => fit(q.box ?? region.get(reg)!.b, w, h, pad), [w, h, reg, q.box]);
  const good = out.current.filter((o) => o.ok).length;

  const answer = useCallback((hit: string | null) => {
    const ok = !!hit && q.answers.includes(hit);
    out.current.push({ ok, seconds: Math.min(SECONDS, used.current), r: q.r });
    // Parmi plusieurs bonnes réponses, montrer celle qui a été touchée ou la première.
    const right = ok ? hit! : q.answers[0];
    setAns({ ok, hit, right });
    setSel(null);
    play(ok ? 'good' : 'bad'); buzz(ok ? 'good' : 'bad');
    const p = pointOf(game.kind, right), a = px([near(p[0], home.center[0]), p[1]], home.zoom), c = px(home.center, home.zoom);
    const x = a[0] - c[0] + w / 2, y = a[1] - c[1] + h / 2;
    const seen = x > 40 && x < w - 40 && y > pad.t + 20 && y < h - pad.b - 60;
    if (!ok || !seen) {
      const zoom = Math.max(home.zoom, Math.min(home.zoom + 0.8, 5));
      const shift = ((pad.b + 60 - pad.t) / 2 / (512 * Math.pow(2, zoom))) * 360 * Math.cos((p[1] * Math.PI) / 180);
      setFocus({ center: [p[0], Math.max(-75, p[1] - shift)] as Pt, zoom });
    }
  }, [q, home, game]);

  const late = useCallback(() => answer(null), [answer]);

  const seen = () => out.current.map((o, k): [string, boolean] => [game.questions[k].id, o.ok]);
  /** Une partie abandonnée n'a pas de score, mais les lieux trouvés restent acquis. */
  const leave = () => {
    if (diff !== 'souverainete' && out.current.length) update({ col: { ...saved.col, [mode]: learn(saved.col[mode], seen()).mem } });
    go({ s: 'diff', mode, reg });
  };

  const next = useCallback(() => {
    if (i + 1 < game.questions.length) { used.current = 0; setSel(null); setAns(null); setFocus(null); setI(i + 1); return; }
    go({ s: 'result', mode, reg, diff, res: summary(out.current), record: false, seen: seen(), fresh: 0,
      missed: game.questions.filter((_, k) => !out.current[k].ok).map((x) => ({ id: x.id, label: x.label[lang], answer: x.answers.slice(0, 3).map((a) => nameOf(game.kind, a, lang)).join(', ') })) });
  }, [i, game, lang]);

  useEffect(() => {
    if (!ans || halt) return;
    const id = setTimeout(next, (ans.ok ? SHOW.good : SHOW.bad) * 1000);
    return () => clearTimeout(id);
  }, [ans, halt, next]);

  useEffect(() => {
    const b = BackHandler.addEventListener('hardwareBackPress', () => { setHalt((v) => (v ? null : 'quit')); return true; });
    return () => b.remove();
  }, []);

  const marks = useMemo(() => ({ sel, good: ans ? q.answers : [], bad: ans && !ans.ok && ans.hit ? [ans.hit] : [] }), [ans, q, sel]);
  const label = useMemo(() => (ans ? { pt: pointOf(game.kind, ans.right), text: nameOf(game.kind, ans.right, lang), ok: ans.ok } : null), [ans, lang]);
  // Première touche : le lieu s'allume. Seconde touche sur le même lieu : la réponse est validée.
  const tap = useRef<(id: string | null) => void>(() => {});
  tap.current = (id) => {
    if (ans || halt) return;
    if (!id) setHint((v) => v + 1);
    else if (id === sel) answer(id);
    else { setSel(id); play('tap'); buzz('tap'); }
  };
  const onTap = useCallback((id: string | null) => tap.current(id), []);

  return (
    <View style={{ flex: 1, backgroundColor: C.sky, overflow: 'hidden' }}>
      <MapView game={game} land={land} marks={marks} home={home} focus={focus} label={label} group={q.g} onTap={onTap} />

      <View pointerEvents="box-none" style={[s.top, { top: ins.top + 10 }]}>
        <Press label={t.leave} onPress={() => setHalt('quit')} radius={18} inner={s.round}><Icon g="close" /></Press>
        <View style={s.hud}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Jolt k={ans?.ok ? i + 1 : 0} kind="bump" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon g="star" size={22} color={C.gold} /><T style={[st.h3, { color: C.paper, fontSize: 21 }]}>{String(good)}</T></Jolt>
            <T style={{ color: C.cream, fontFamily: F.mid, fontSize: 16 }}>{`${i + 1} / ${game.questions.length}`}</T>
          </View>
          <View style={s.track}><View style={[s.fill, { width: `${((i + (ans ? 1 : 0)) / game.questions.length) * 100}%` }]} /></View>
        </View>
        <Press label={t.pause} onPress={() => setHalt('pause')} radius={18} inner={s.round}><Icon g="pause" /></Press>
      </View>

      {i === 0 && !ans && !hint ? <Hint text={t.explore} bottom={pad.b + 8} ms={3200} /> : null}
      {hint > 0 && !ans ? <Hint key={hint} text={game.kind === 'river' ? t.outsideR : game.kind === 'street' ? t.outsideS : game.kind === 'city' || game.kind === 'spot' ? t.outsideC : t.outside} bottom={pad.b + 8} /> : null}

      <View pointerEvents="box-none" style={[s.bottom, { bottom: ins.bottom + 12 }]}>
        <Jolt k={ans && !ans.ok ? i + 1 : 0} kind="shake" style={{ width: '100%', maxWidth: 560 }}>
          <Confetti k={ans?.ok ? i + 1 : 0} />
          <Pop key={i + (ans ? 'a' : 'q')} from={ans ? 10 : 40}>
            {ans ? <Reveal ans={ans} game={game} q={q} run={!halt} fresh={ans.ok && diff !== 'souverainete' && !isFound(saved.col[mode], q.id)} onNext={next} /> : (
              <View style={s.card}>
                {sel ? <Jolt k={1} kind="bump" key={sel}><T style={{ textAlign: 'center', fontFamily: F.mid, fontSize: 15 }}>{t.confirm}</T></Jolt> : <T style={[st.soft, { textAlign: 'center', fontSize: 15 }]}>{q.g ? t.askAdm[q.g] : t.ask[mode]}</T>}
                <View style={{ minHeight: 62, justifyContent: 'center', marginVertical: 4 }}>
                  {q.flag ? <Flag id={q.flag} h={72} /> : <T style={[st.h2, { fontSize: 29, textAlign: 'center' }]} lines={2} fit>{q.label[lang]}</T>}
                </View>
                <TimeBar run={!halt} used={used} onEnd={late} />
              </View>
            )}
          </Pop>
        </Jolt>
      </View>

      {halt ? (
        <View style={s.veil}><Pop key={halt} style={{ width: '88%', maxWidth: 380 }}>
          <View style={[s.card, { padding: 22, gap: 8 }]}>
            <T style={[st.h2, { textAlign: 'center' }]}>{halt === 'quit' ? t.quit : t.paused}</T><T style={[st.soft, { textAlign: 'center', marginBottom: 10 }]}>{halt === 'quit' ? t.quitTxt : t.pausedTxt}</T>
            <Press label={t.stay} color={C.gold} edge={C.orange} onPress={() => setHalt(null)} inner={s.btn}><T style={st.h3}>{t.stay}</T></Press>
            <Press label={t.leave} onPress={() => (halt === 'quit' ? leave() : setHalt('quit'))} inner={s.btn}><T style={st.h3}>{t.leave}</T></Press>
          </View>
        </Pop></View>
      ) : null}
    </View>
  );
}

/** Barre qui se remplit ou se vide par simple glissement : animée par le téléphone, sans recalcul de mise en page. */
function Slide({ from, to, ms, run = true, color, opacity }: { from: number; to: number; ms: number; run?: boolean; color: string; opacity?: number }) {
  const v = useRef(new Animated.Value(from)).current;
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!w) return;
    v.setValue(from);
    if (!run) return;
    const a = Animated.timing(v, { toValue: to, duration: ms, easing: Easing.linear, useNativeDriver: !isWeb });
    a.start();
    return () => a.stop();
  }, [w, run]);
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? <Animated.View style={{ width: w, height: '100%', borderRadius: 8, backgroundColor: color, opacity, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-w, 0] }) }] }} /> : null}
    </View>
  );
}

/** Chrono : isolé ici pour que chaque seconde ne redessine que lui, jamais la carte. */
function TimeBar({ run, used, onEnd }: { run: boolean; used: RefObject<number>; onEnd: () => void }) {
  const [left, setLeft] = useState(Math.ceil(SECONDS - used.current));
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    if (!run) return;
    let last = Date.now(), shown = Math.ceil(SECONDS - used.current);
    const id = setInterval(() => {
      const now = Date.now();
      used.current += (now - last) / 1000; last = now;
      const l = Math.max(0, SECONDS - used.current), c = Math.ceil(l);
      if (c !== shown) { shown = c; setLeft(c); if (c <= 5 && c > 0) play('tick'); }
      if (l <= 0) { clearInterval(id); end.current(); }
    }, 100);
    return () => clearInterval(id);
  }, [run]);
  const hot = left <= 5;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={s.time}><Slide from={1 - used.current / SECONDS} to={0} ms={(SECONDS - used.current) * 1000} run={run} color={hot ? C.red : C.gold} /></View>
      <Jolt k={hot ? 6 - left : 0} kind="bump"><T style={{ fontFamily: F.title, fontSize: 21, width: 46, textAlign: 'right', color: hot ? C.red : C.ink }}>{`${left} s`}</T></Jolt>
    </View>
  );
}

function Reveal({ ans, game, q, run, fresh, onNext }: { run: boolean; fresh: boolean; ans: Answer; game: ReturnType<typeof buildGame>; q: ReturnType<typeof buildGame>['questions'][0]; onNext: () => void }) {
  const { t, lang } = useApp();
  const d = details(game, q, lang);
  const same = game.mode === 'pays' || game.mode === 'drapeau' || game.kind === 'river' || game.kind === 'city' || game.kind === 'adm' || game.kind === 'spot' || game.kind === 'street';
  const main = same ? nameOf(game.kind, ans.right, lang) : `${q.label[lang]} · ${nameOf(game.kind, ans.right, lang)}`;
  return (
    <View style={[s.card, { borderColor: ans.ok ? C.green : C.red }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: ans.ok ? C.green : C.red, alignItems: 'center', justifyContent: 'center' }}><Icon g={ans.ok ? 'check' : 'cross'} color={C.paper} /></View>
        <View style={{ flex: 1 }}>
          <T style={{ color: ans.ok ? C.fern : C.red, fontFamily: F.mid }} lines={1}>{ans.ok ? (fresh ? t.goodNew : t.good) : ans.hit ? `${t.bad} ${t.youHit} : ${nameOf(game.kind, ans.hit, lang)}` : t.late}</T>
          <T style={{ fontFamily: F.title, fontSize: 20 }} lines={2}>{main}</T>
        </View>
        {d.flag ? <Flag id={d.flag} h={36} /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 1, marginTop: 8 }}>
        {d.facts.filter((f) => f[1]).map(([k, x]) => <T key={k} style={{ fontSize: 14 }}><T style={{ fontSize: 14, color: C.shadow }}>{k + ' '}</T>{x}</T>)}
      </View>
      {d.note ? <T style={{ fontSize: 14, marginTop: 2 }}>{d.note}</T> : null}
      <Press label={t.next} color={C.gold} edge={C.orange} onPress={onNext} radius={16} style={{ marginTop: 10 }} inner={{ height: 44, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, overflow: 'hidden' }}>
        <Slide from={0} to={1} ms={(ans.ok ? SHOW.good : SHOW.bad) * 1000} run={run} color={C.orange} opacity={0.35} />
        <T style={st.h3}>{t.next}</T><Icon g="next" size={20} />
      </Press>
    </View>
  );
}

function Hint({ text, bottom, ms = 1300 }: { text: string; bottom: number; ms?: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => { const id = setTimeout(() => setOn(false), ms); return () => clearTimeout(id); }, []);
  return on ? <View pointerEvents="none" style={{ position: 'absolute', bottom, left: 0, right: 0, alignItems: 'center' }}><Pop from={8}><View style={{ backgroundColor: C.ink, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7 }}><T style={{ color: C.paper }}>{text}</T></View></Pop></View> : null;
}

const s = StyleSheet.create({
  top: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', gap: 12, justifyContent: 'center' },
  hud: { flex: 1, maxWidth: 498, backgroundColor: C.ink, borderRadius: 18, paddingHorizontal: 16, paddingTop: 8, height: 53 },
  track: { height: 6, borderRadius: 3, backgroundColor: C.shadow, marginTop: 5, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: C.gold },
  round: { width: 50, height: 48, alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  card: { backgroundColor: C.paper, borderRadius: 24, padding: 14, borderWidth: 3, borderColor: C.ink },
  time: { flex: 1, height: 14, borderRadius: 8, backgroundColor: C.cream, overflow: 'hidden' },
  veil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  btn: { height: 50, alignItems: 'center', justifyContent: 'center' },
});
