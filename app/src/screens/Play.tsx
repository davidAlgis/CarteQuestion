import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Animated, BackHandler, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../app-context';
import { region } from '../data';
import { buzz } from '../haptics';
import { closeness, type Close } from '../logic/proximity';
import { chosen, makeRun } from '../logic/run';
import { decode, encode } from '../logic/share-code';
import { details, nameOf, pointOf } from '../logic/answer';
import { isFound, learnAll } from '../logic/collection';
import { bonus, SECONDS, summary, type Game, type Outcome, type Question } from '../logic/game';
import { fit, near, px, type View as MView } from '../logic/geo';
import MapView from '../map/MapView';
import { play } from '../sound';
import { C, F, isWeb } from '../theme';
import { dist, num } from '../i18n';
import type { Level, Mode, Pt } from '../types';
import { Icon } from '../ui/Icons';
import { Confetti, Flag, Jolt, Pop, Press, st, T } from '../ui/Kit';

type Answer = { ok: boolean; hit: string | null; right: string; pts: number; close: Close | null };
const SHOW = { good: 4.5, bad: 7 };

export function Play({ mode, reg, diff, code }: { mode: Mode | 'melange'; reg: string; diff: Level; code?: string }) {
  const { t, lang, w, h, go, saved, update } = useApp();
  const ins = useSafeAreaInsets();
  const { run, foe, shared, round } = useMemo(() => {
    const d = code ? decode(code) : null;
    if (d && typeof d === 'object') return { run: makeRun(d.mode, d.level, {}, d.picks, d.seed, d.legs), foe: d.foe, shared: true, round: d.round };
    return { run: makeRun(mode, diff, saved.col, chosen(saved)), foe: undefined, shared: false, round: 1 };
  }, []);
  const pad = { t: ins.top + 78, b: ins.bottom + 206, s: 14 };

  const [i, setI] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const [ans, setAns] = useState<Answer | null>(null);
  const [focus, setFocus] = useState<MView | null>(null);
  /** Partie arrêtée : chrono figé et carte cachée, pour ne pas chercher la réponse hors du temps. */
  const [halt, setHalt] = useState<null | 'pause' | 'quit'>(null);
  const [hint, setHint] = useState(0);
  const out = useRef<Outcome[]>([]);
  const used = useRef(0);
  const { game, q, leg } = run.at(i);
  const land = useMemo(() => (game.kind === 'adm' ? [] : region.get(game.region)!.m), [game]);
  // Quand plusieurs pays sont mélangés, la carte se place d'elle-même sur le pays de la question.
  const home = useMemo(() => fit(q.box ?? region.get(game.region)!.b, w, h, pad), [w, h, game, q.box]);
  const good = out.current.filter((o) => o.ok).length, points = out.current.reduce((a, o) => a + bonus(o), 0), lives = run.lives === null ? null : run.lives - (out.current.length - good);

  const answer = useCallback((hit: string | null, at?: Pt) => {
    const ok = !!hit && q.answers.includes(hit), close = !ok && hit && at ? closeness(game, q, hit, at) : null;
    const o: Outcome = { ok, seconds: Math.min(SECONDS, used.current), r: q.r, part: close?.part };
    out.current.push(o);
    // Parmi plusieurs bonnes réponses, montrer celle qui a été touchée ou la première.
    const right = ok ? hit! : q.answers[0];
    setAns({ ok, hit, right, pts: bonus(o), close });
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

  // À la fin du chrono, le lieu en surbrillance compte comme réponse.
  const at = useRef<Pt | undefined>(undefined), late = useCallback(() => answer(sel, sel ? at.current : undefined), [answer, sel]);

  const seen = () => out.current.map((o, k) => ({ g: run.at(k).game, q: run.at(k).q, ok: o.ok }));
  /** Les lieux contestés ne se collectionnent pas. */
  const learnt = () => seen().filter((x) => x.g.diff !== 'souverainete').map((x): [Mode, string, boolean] => [x.g.mode, x.q.id, x.ok]);
  /** Une partie abandonnée n'a pas de score, mais les lieux trouvés restent acquis. */
  const leave = () => {
    if (learnt().length) update({ col: learnAll(saved.col, learnt()).col });
    go(shared ? { s: 'menu' } : mode === 'melange' ? { s: 'melange' } : { s: 'diff', mode, reg });
  };

  const next = useCallback(() => {
    if (run.total === null ? out.current.filter((o) => !o.ok).length < run.lives! : i + 1 < run.total) { used.current = 0; setSel(null); setAns(null); setFocus(null); setI(i + 1); return; }
    const res = summary(out.current);
    go({ s: 'result', mode, reg, diff, res, record: false, code: encode(run.plan(), res), seed: run.plan().seed, shared, round, foe, seen: learnt(), fresh: 0,
      missed: seen().filter((x) => !x.ok).map(({ g, q: x }, k) => ({ id: k + x.id, label: x.label[lang], answer: x.answers.slice(0, 3).map((a) => nameOf(g.kind, a, lang)).join(', ') })) });
  }, [i, lang, saved]);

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
  // Première touche : le lieu s'allume. Seconde touche sur le même lieu, ou bouton « Valider » : la réponse est donnée.
  const tap = useRef<(id: string | null, at: Pt) => void>(() => {});
  tap.current = (id, pt) => {
    if (ans || halt) return;
    if (!id) setHint((v) => v + 1);
    else if (id === sel) answer(id, pt);
    else { at.current = pt; setSel(id); play('tap'); buzz('tap'); }
  };
  const onTap = useCallback((id: string | null, at: Pt) => tap.current(id, at), []);

  return (
    <View style={{ flex: 1, backgroundColor: C.sky, overflow: 'hidden' }}>
      <MapView key={`${leg}${saved.guides}`} guides={saved.guides} game={game} land={land} marks={marks} home={home} focus={focus} label={label} group={q.g} onTap={onTap} />

      <View pointerEvents="box-none" style={[s.top, { top: ins.top + 10 }]}>
        <Press label={t.leave} onPress={() => setHalt('quit')} radius={18} inner={s.round}><Icon g="close" /></Press>
        <View style={[s.hud, run.total === null && { justifyContent: 'center', paddingTop: 0 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Jolt k={ans?.ok ? i + 1 : 0} kind="bump" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon g="star" size={22} color={C.gold} /><T style={[st.h3, { color: C.paper, fontSize: 21 }]}>{String(good)}</T></Jolt>
            <Jolt k={ans?.pts ? i + 1 : 0} kind="bump"><T style={{ color: C.gold, fontFamily: F.mid, fontSize: 16 }}>{`${num(points, lang)} ${t.pts}`}</T></Jolt>
            {lives === null ? <T style={{ color: C.cream, fontFamily: F.mid, fontSize: 16 }}>{`${i + 1} / ${run.total}`}</T>
              : <Jolt k={ans && !ans.ok ? i + 1 : 0} kind="shake" style={{ flexDirection: 'row', gap: 3 }}>{[0, 1, 2].map((k) => <Icon key={k} g="heart" size={20} color={k < lives ? C.coral : C.shadow} />)}</Jolt>}
          </View>
          {run.total === null ? null : <View style={s.track}><View style={[s.fill, { width: `${((i + (ans ? 1 : 0)) / run.total) * 100}%` }]} /></View>}
        </View>
        <Press label={t.pause} onPress={() => setHalt('pause')} radius={18} inner={s.round}><Icon g="pause" /></Press>
      </View>

      {i === 0 && !ans && !hint ? <Hint text={t.explore} bottom={pad.b + 8} ms={3200} /> : null}
      {i > 0 && leg > 0 && mode !== 'melange' && run.at(i - 1).leg !== leg && !ans && !hint ? <Hint key={'l' + leg} text={t.harder} bottom={pad.b + 8} ms={2200} /> : null}
      {hint > 0 && !ans ? <Hint key={hint} text={game.kind === 'river' ? t.outsideR : game.kind === 'street' ? t.outsideS : game.kind === 'city' || game.kind === 'spot' ? t.outsideC : t.outside} bottom={pad.b + 8} /> : null}

      <View pointerEvents="box-none" style={[s.bottom, { bottom: ins.bottom + 12 }]}>
        <Jolt k={ans && !ans.ok ? i + 1 : 0} kind="shake" style={{ width: '100%', maxWidth: 560 }}>
          <Confetti k={ans?.ok ? i + 1 : 0} />
          <Pop key={i + (ans ? 'a' : 'q')} from={ans ? 10 : 40}>
            {ans ? <Reveal ans={ans} game={game} q={q} run={!halt} fresh={ans.ok && game.diff !== 'souverainete' && !isFound(saved.col[game.mode], q.id)} onNext={next} /> : (
              <View style={s.card}>
                <T style={[st.soft, { textAlign: 'center', fontSize: 15 }]}>{q.g ? t.askAdm[q.g] : t.ask[game.mode]}</T>
                <View style={{ minHeight: 54, justifyContent: 'center', marginVertical: 2 }}>
                  {q.flag ? <Flag id={q.flag} h={72} /> : <T style={[st.h2, { fontSize: 29, textAlign: 'center' }]} lines={2} fit>{q.label[lang].replace(/-/g, '-\u200b')}</T>}
                </View>
                <TimeBar run={!halt} used={used} onEnd={late} />
                {/* Toujours présent, pour que la fiche ne change pas de hauteur sous le doigt. */}
                <Press label={t.confirm} disabled={!sel} color={sel ? C.gold : C.cream} edge={sel ? C.orange : C.shadow} onPress={() => { if (sel && !halt) answer(sel, at.current); }} radius={16} style={{ marginTop: 8 }} inner={s.ok}>
                  {sel ? <Icon g="check" size={20} /> : null}<T style={st.h3}>{sel ? t.confirm : t.pickMap}</T>
                </Press>
              </View>
            )}
          </Pop>
        </Jolt>
      </View>

      {halt ? (
        <View style={s.veil}><Pop key={halt} style={{ width: '88%', maxWidth: 380 }}>
          <View style={[s.card, { padding: 22, gap: 8 }]}>
            <T style={[st.h2, { textAlign: 'center' }]}>{halt === 'quit' ? t.quit : t.paused}</T><T style={[st.soft, { textAlign: 'center', marginBottom: 10 }]}>{halt === 'quit' ? t.quitTxt : t.pausedTxt}</T>
            {halt === 'pause' ? <Press label={t.guides} checked={saved.guides} onPress={() => update({ guides: !saved.guides })} inner={[s.btn, { flexDirection: 'row', gap: 10 }]}><View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: saved.guides ? C.fern : C.shadow, backgroundColor: saved.guides ? C.green : C.paper, alignItems: 'center', justifyContent: 'center' }}>{saved.guides ? <Icon g="check" size={16} color={C.paper} /> : null}</View><T style={{ fontFamily: F.mid }}>{t.guides}</T></Press> : null}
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

function Reveal({ ans, game, q, run, fresh, onNext }: { run: boolean; fresh: boolean; ans: Answer; game: Game; q: Question; onNext: () => void }) {
  const { t, lang } = useApp();
  const d = details(game, q, lang);
  const near = ans.close?.next ? t.neighbour : ans.close?.part === 0.5 ? t.almost : ans.close?.part ? t.close : null, tone = ans.ok ? C.green : near ? C.orange : C.red;
  const same = game.mode === 'pays' || game.mode === 'drapeau' || game.kind === 'river' || game.kind === 'city' || game.kind === 'adm' || game.kind === 'spot' || game.kind === 'street';
  const main = same ? nameOf(game.kind, ans.right, lang) : `${q.label[lang]} · ${nameOf(game.kind, ans.right, lang)}`;
  return (
    <View style={[s.card, { borderColor: tone }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}><Icon g={ans.ok ? 'check' : 'cross'} color={C.paper} /></View>
        <View style={{ flex: 1 }}>
          <T style={{ color: ans.ok ? C.fern : near ? '#B85A00' : C.red, fontFamily: F.mid }}>{ans.ok ? (fresh ? t.goodNew : t.good) : ans.hit ? near ?? t.bad : t.late}</T>
          <T style={{ fontFamily: F.title, fontSize: 20 }}>{main}</T>
        </View>
        {ans.pts ? <Pop from={14}><T style={{ fontFamily: F.title, fontSize: 18, color: ans.ok ? C.fern : '#B85A00' }}>{`+${ans.pts}`}</T></Pop> : null}
        {d.flag ? <Flag id={d.flag} h={36} /> : null}
      </View>
      {!ans.ok && ans.hit ? <T style={{ fontSize: 14, color: C.slate, marginTop: 6 }}>{`${t.youHit} : ${nameOf(game.kind, ans.hit, lang)}, ${t.away(dist(ans.close?.km ?? 0, lang))}`}</T> : null}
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
  hud: { flex: 1, maxWidth: 498, backgroundColor: C.ink, borderRadius: 18, paddingHorizontal: 14, paddingTop: 8, height: 53 },
  track: { height: 6, borderRadius: 3, backgroundColor: C.shadow, marginTop: 5, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: C.gold },
  round: { width: 50, height: 48, alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  card: { backgroundColor: C.paper, borderRadius: 24, padding: 14, borderWidth: 3, borderColor: C.ink },
  ok: { height: 44, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  time: { flex: 1, height: 14, borderRadius: 8, backgroundColor: C.cream, overflow: 'hidden' },
  veil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  btn: { height: 50, alignItems: 'center', justifyContent: 'center' },
});
