import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, type Route } from '../app-context';
import { zonesOf } from '../data';
import { clock, levelName, num } from '../i18n';
import { medalOf, nextMedal } from '../logic/collection';
import { nextCode } from '../logic/share-code';
import { progress } from '../logic/progress';
import { play } from '../sound';
import { share } from '../share';
import { bestKey, duelOf } from '../store';
import { C, F } from '../theme';
import { DiffArt, Icon } from '../ui/Icons';
import { Bar, Confetti, Jolt, Medal, Pop, Press, st, T } from '../ui/Kit';

export function Result({ r }: { r: Extract<Route, { s: 'result' }> }) {
  const { t, lang, go, saved } = useApp();
  const ins = useSafeAreaInsets();
  // En Arcade et dans le Grand mélange, on joue pour les points ; ailleurs, pour les bonnes réponses.
  const arcade = r.diff === 'arcade', forPoints = arcade || r.diff === 'quiz', mode = r.mode === 'melange' ? null : r.mode, reg = r.reg || (mode ? zonesOf(mode)[0].id : ''), goalN = forPoints ? r.res.bonus : r.res.good;
  const [n, setN] = useState(0);
  const done = n >= goalN;
  useEffect(() => {
    const start = Date.now(), d = Math.min(1400, 250 + goalN * 80);
    const id = setInterval(() => { const k = Math.min(1, (Date.now() - start) / d); setN(Math.round(goalN * k)); if (k === 1) { clearInterval(id); play('end'); } }, 40);
    return () => clearInterval(id);
  }, []);
  const ratio = r.res.good / Math.max(1, r.res.total), won = medalOf(r.res), goal = forPoints || r.shared ? null : nextMedal(saved.best[bestKey(r.mode, r.reg, r.diff)], r.res), p = mode && r.diff !== 'souverainete' ? progress(saved.col, mode) : null, best = saved.best[bestKey(r.mode, r.reg, r.diff)];
  // Même règle que pour les records : les points en Arcade et en mélange, sinon les bonnes réponses puis les points.
  const duel = r.foe ? duelOf(r.res, r.foe, forPoints) : null;
  const shown = (b: typeof r.res) => (forPoints ? `${num(b.bonus, lang)} ${t.pts}` : `${b.good}/${b.total}`);
  const [copied, setCopied] = useState(false), [sent, setSent] = useState(false);
  /** Dès qu'un lien circule, « Rejouer » donne la même manche suivante à tous ceux qui l'ont. */
  const loop = r.shared || sent, again = () => go({ s: 'game', mode: r.mode, reg, diff: r.diff, n: Date.now(), code: (loop && nextCode(r.code)) || undefined });
  const send = async () => { setSent(true); if (await share(t.shareTxt(`${t.modes[r.mode]} · ${levelName(t, r.diff)}`, shown(r.res)), r.code)) setCopied(true); };
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(false), 2500); return () => clearTimeout(id); }, [copied]);
  const line = (k: string, v: string) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 5 }}><T style={{ color: C.slate }}>{k}</T><T style={{ fontFamily: F.bold }}>{v}</T></View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cream }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingTop: ins.top + 24, paddingBottom: ins.bottom + 24 }}>
      <View style={{ width: '100%', maxWidth: 460, gap: 14 }}>
        <Pop><T style={[st.soft, { textAlign: 'center' }]}>{`${t.modes[r.mode]} · ${levelName(t, r.diff)}${loop && r.round ? ` · ${t.round} ${r.round}` : ''}`}</T></Pop>
        <Pop i={2}><View style={{ backgroundColor: C.paper, borderRadius: 28, borderWidth: 3, borderColor: C.ink, padding: 22 }}>
          {forPoints || r.shared ? <View style={{ alignItems: 'center' }}><DiffArt d={r.diff} size={64} /></View> : <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>{[0, 1, 2].map((k) => <Pop key={k} i={6 + k * 5}><Medal k={k < won ? k + 1 : 0} size={50} /></Pop>)}</View>}
          <Jolt k={done ? 1 : 0} kind="bump" style={{ alignItems: 'center' }}><Confetti k={done && (duel ? duel === 'win' : forPoints ? r.record : ratio >= 0.6) ? 1 : 0} big /><T style={{ fontFamily: F.title, fontSize: 66, lineHeight: 76 }}>{forPoints ? num(n, lang) : `${n}/${r.res.total}`}</T></Jolt>
          <T style={{ textAlign: 'center', marginBottom: 12 }}>{forPoints ? t.points.toLowerCase() : t.score}</T>
          {duel && r.foe && done ? <Pop><View style={{ alignSelf: 'center', alignItems: 'center', backgroundColor: duel === 'win' ? C.gold : C.cream, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 6, marginBottom: 8 }}><T style={{ fontFamily: F.mid, fontSize: 18 }}>{t.duel[duel]}</T><T style={{ fontSize: 14 }}>{`${t.toBeat} ${shown(r.foe)}${forPoints || r.res.good !== r.foe.good ? '' : ` · ${num(r.foe.bonus, lang)} ${t.pts}`}`}</T></View></Pop> : null}
          {r.record && done ? <View style={{ alignSelf: 'center', backgroundColor: C.gold, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 8 }}><T style={{ fontFamily: F.mid }}>{!arcade && ratio === 1 ? t.perfect : t.newBest}</T></View> : null}
          {goal ? <T style={{ textAlign: 'center', color: C.slate, marginBottom: 8 }}>{t.short(goal.miss, goal.medal)}</T> : null}
          {line(t.time, `${clock(r.res.time)}  (${(r.res.time / Math.max(1, r.res.total)).toFixed(1).replace('.', lang === 'fr' ? ',' : '.')} s ${t.avg})`)}
          {forPoints ? line(t.scoreCap, arcade ? String(r.res.good) : `${r.res.good}/${r.res.total}`) : line(t.points, num(r.res.bonus, lang))}
          {forPoints && best && !r.record && !r.shared ? line(t.best, `${num(best.bonus, lang)} ${t.pts}`) : null}
          <T style={{ textAlign: 'center', color: C.shadow, fontSize: 12, marginTop: 4 }}>{t.pointsTxt}</T>
        </View></Pop>
        {mode && p ? <Pop i={4}><Press label={t.collection} onPress={() => go({ s: 'col', mode, reg })} inner={{ padding: 16, gap: 8 }}>
          <Jolt k={done && r.fresh ? 1 : 0} kind="bump"><T style={[st.h3, { textAlign: 'center', color: r.fresh ? C.fern : C.slate }]}>{r.fresh ? `+${r.fresh} ${t.gained}` : t.nothingNew}</T></Jolt>
          <Bar p={p} />
          <T style={{ textAlign: 'center', color: C.slate, fontSize: 13 }}>{`${num(p.done, lang)} / ${num(p.total, lang)} ${t.finished}`}</T>
        </Press></Pop> : r.fresh ? <Pop i={4}><T style={[st.h3, { textAlign: 'center', color: C.fern }]}>{`+${r.fresh} ${t.gainedAll}`}</T></Pop> : null}
        <Pop i={5}><Press label={t.again} color={C.gold} edge={C.orange} onPress={again} inner={{ height: 58, alignItems: 'center', justifyContent: 'center' }}><T style={st.h2}>{t.again}</T></Press>{loop ? <T style={{ textAlign: 'center', color: C.slate, fontSize: 13, marginTop: 6 }}>{t.loop}</T> : null}</Pop>
        <Pop i={6}><Press label={t.share} color={C.tea} onPress={() => void send()} inner={{ height: 54, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' }}><Icon g={copied ? 'check' : 'share'} /><T style={st.h3}>{copied ? t.copied : t.share}</T></Press>{r.shared && !r.foe ? <T style={{ textAlign: 'center', color: C.slate, fontSize: 13, marginTop: 6 }}>{t.exchange}</T> : null}</Pop>
        <Pop i={6}><Press label={t.menu} onPress={() => go({ s: 'menu' })} inner={{ height: 50, alignItems: 'center', justifyContent: 'center' }}><T style={st.h3}>{t.menu}</T></Press></Pop>
        {r.missed.length ? <Pop i={8}><T style={[st.h3, { marginTop: 8 }]}>{t.review}</T>{p || !mode ? <T style={[st.soft, { marginBottom: 6 }]}>{t.comeBack}</T> : null}
          <View style={{ backgroundColor: C.paper, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 8 }}>{r.missed.map((m) => <View key={m.id} style={{ paddingVertical: 4 }}><T><T style={{ fontFamily: F.bold }}>{m.label}</T>{m.answer !== m.label ? ' · ' + m.answer : ''}</T></View>)}</View></Pop> : null}
      </View>
    </ScrollView>
  );
}
