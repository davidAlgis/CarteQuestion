import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, type Route } from '../app-context';
import { clock, num } from '../i18n';
import { medalOf, nextMedal } from '../logic/collection';
import { progress } from '../logic/progress';
import { play } from '../sound';
import { bestKey } from '../store';
import { C, F } from '../theme';
import { Bar, Confetti, Jolt, Medal, Pop, Press, st, T } from '../ui/Kit';

export function Result({ r }: { r: Extract<Route, { s: 'result' }> }) {
  const { t, lang, go, saved } = useApp();
  const ins = useSafeAreaInsets();
  const [n, setN] = useState(0);
  const done = n >= r.res.good;
  useEffect(() => {
    const start = Date.now(), d = Math.min(1400, 250 + r.res.good * 80);
    const id = setInterval(() => { const k = Math.min(1, (Date.now() - start) / d); setN(Math.round(r.res.good * k)); if (k === 1) { clearInterval(id); play('end'); } }, 40);
    return () => clearInterval(id);
  }, []);
  const ratio = r.res.good / Math.max(1, r.res.total), won = medalOf(r.res), goal = nextMedal(saved.best[bestKey(r.mode, r.reg, r.diff)], r.res), p = progress(saved.col, r.mode), col = r.diff !== 'souverainete';
  const line = (k: string, v: string) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 5 }}><T style={{ color: C.slate }}>{k}</T><T style={{ fontFamily: F.bold }}>{v}</T></View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cream }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingTop: ins.top + 24, paddingBottom: ins.bottom + 24 }}>
      <View style={{ width: '100%', maxWidth: 460, gap: 14 }}>
        <Pop><T style={[st.soft, { textAlign: 'center' }]}>{`${t.modes[r.mode]} · ${t.diffs[r.diff]}`}</T></Pop>
        <Pop i={2}><View style={{ backgroundColor: C.paper, borderRadius: 28, borderWidth: 3, borderColor: C.ink, padding: 22 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>{[0, 1, 2].map((k) => <Pop key={k} i={6 + k * 5}><Medal k={k < won ? k + 1 : 0} size={50} /></Pop>)}</View>
          <Jolt k={done ? 1 : 0} kind="bump" style={{ alignItems: 'center' }}><Confetti k={done && ratio >= 0.6 ? 1 : 0} big /><T style={{ fontFamily: F.title, fontSize: 66, lineHeight: 76 }}>{`${n}/${r.res.total}`}</T></Jolt>
          <T style={{ textAlign: 'center', marginBottom: 12 }}>{t.score}</T>
          {r.record && done ? <View style={{ alignSelf: 'center', backgroundColor: C.gold, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 8 }}><T style={{ fontFamily: F.mid }}>{ratio === 1 ? t.perfect : t.newBest}</T></View> : null}
          {goal ? <T style={{ textAlign: 'center', color: C.slate, marginBottom: 8 }}>{t.short(goal.miss, goal.medal)}</T> : null}
          {line(t.time, `${clock(r.res.time)}  (${(r.res.time / Math.max(1, r.res.total)).toFixed(1).replace('.', lang === 'fr' ? ',' : '.')} s ${t.avg})`)}
          {line(t.bonus, num(r.res.bonus, lang))}
        </View></Pop>
        {col ? <Pop i={4}><Press label={t.collection} onPress={() => go({ s: 'col', mode: r.mode, reg: r.reg })} inner={{ padding: 16, gap: 8 }}>
          <Jolt k={done && r.fresh ? 1 : 0} kind="bump"><T style={[st.h3, { textAlign: 'center', color: r.fresh ? C.fern : C.slate }]}>{r.fresh ? `+${r.fresh} ${t.gained}` : t.nothingNew}</T></Jolt>
          <Bar p={p} />
          <T style={{ textAlign: 'center', color: C.slate, fontSize: 13 }}>{`${num(p.done, lang)} / ${num(p.total, lang)} ${t.finished}`}</T>
        </Press></Pop> : null}
        <Pop i={5}><Press label={t.again} color={C.gold} edge={C.orange} onPress={() => go({ s: 'game', mode: r.mode, reg: r.reg, diff: r.diff, n: Date.now() })} inner={{ height: 58, alignItems: 'center', justifyContent: 'center' }}><T style={st.h2}>{t.again}</T></Press></Pop>
        <Pop i={6}><Press label={t.menu} onPress={() => go({ s: 'menu' })} inner={{ height: 50, alignItems: 'center', justifyContent: 'center' }}><T style={st.h3}>{t.menu}</T></Press></Pop>
        {r.missed.length ? <Pop i={8}><T style={[st.h3, { marginTop: 8 }]}>{t.review}</T>{col ? <T style={[st.soft, { marginBottom: 6 }]}>{t.comeBack}</T> : null}
          <View style={{ backgroundColor: C.paper, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 8 }}>{r.missed.map((m) => <View key={m.id} style={{ paddingVertical: 4 }}><T><T style={{ fontFamily: F.bold }}>{m.label}</T>{m.answer !== m.label ? ' · ' + m.answer : ''}</T></View>)}</View></Pop> : null}
      </View>
    </ScrollView>
  );
}
