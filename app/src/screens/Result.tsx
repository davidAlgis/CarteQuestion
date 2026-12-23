import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, type Route } from '../app-context';
import { region } from '../data';
import { clock, num } from '../i18n';
import { FRANCE } from '../logic/game';
import { play } from '../sound';
import { C, F } from '../theme';
import { Icon } from '../ui/Icons';
import { Confetti, Jolt, Pop, Press, st, T } from '../ui/Kit';

export function Result({ r }: { r: Extract<Route, { s: 'result' }> }) {
  const { t, lang, go } = useApp();
  const ins = useSafeAreaInsets();
  const [n, setN] = useState(0);
  const done = n >= r.res.good;
  useEffect(() => {
    const start = Date.now(), d = Math.min(1400, 250 + r.res.good * 80);
    const id = setInterval(() => { const k = Math.min(1, (Date.now() - start) / d); setN(Math.round(r.res.good * k)); if (k === 1) { clearInterval(id); play('end'); } }, 40);
    return () => clearInterval(id);
  }, []);
  const ratio = r.res.good / Math.max(1, r.res.total), stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : ratio >= 0.3 ? 1 : 0;
  const line = (k: string, v: string) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 5 }}><T style={{ color: C.slate }}>{k}</T><T style={{ fontFamily: F.bold }}>{v}</T></View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cream }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingTop: ins.top + 24, paddingBottom: ins.bottom + 24 }}>
      <View style={{ width: '100%', maxWidth: 460, gap: 14 }}>
        <Pop><T style={[st.soft, { textAlign: 'center' }]}>{FRANCE.includes(r.mode) ? `${t.modes[r.mode]} · ${t.diffs[r.diff]}` : `${t.modes[r.mode]} · ${region.get(r.reg)!.n[lang]} · ${t.diffs[r.diff]}`}</T></Pop>
        <Pop i={2}><View style={{ backgroundColor: C.paper, borderRadius: 28, borderWidth: 3, borderColor: C.ink, padding: 22 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>{[0, 1, 2].map((k) => <Pop key={k} i={6 + k * 5}><Icon g="star" size={k === 1 ? 58 : 46} color={k < stars ? C.gold : '#E9DCC8'} /></Pop>)}</View>
          <Jolt k={done ? 1 : 0} kind="bump" style={{ alignItems: 'center' }}><Confetti k={done && ratio >= 0.6 ? 1 : 0} big /><T style={{ fontFamily: F.title, fontSize: 66, lineHeight: 76 }}>{`${n}/${r.res.total}`}</T></Jolt>
          <T style={{ textAlign: 'center', marginBottom: 12 }}>{t.score}</T>
          {r.record && done ? <View style={{ alignSelf: 'center', backgroundColor: C.gold, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 8 }}><T style={{ fontFamily: F.mid }}>{ratio === 1 ? t.perfect : t.newBest}</T></View> : null}
          {line(t.time, `${clock(r.res.time)}  (${(r.res.time / Math.max(1, r.res.total)).toFixed(1).replace('.', lang === 'fr' ? ',' : '.')} s ${t.avg})`)}
          {line(t.bonus, num(r.res.bonus, lang))}
        </View></Pop>
        <Pop i={5}><Press label={t.again} color={C.gold} edge={C.orange} onPress={() => go({ s: 'game', mode: r.mode, reg: r.reg, diff: r.diff, n: Date.now() })} inner={{ height: 58, alignItems: 'center', justifyContent: 'center' }}><T style={st.h2}>{t.again}</T></Press></Pop>
        <Pop i={6}><Press label={t.menu} onPress={() => go({ s: 'menu' })} inner={{ height: 50, alignItems: 'center', justifyContent: 'center' }}><T style={st.h3}>{t.menu}</T></Press></Pop>
        {r.missed.length ? <Pop i={8}><T style={[st.h3, { marginTop: 8, marginBottom: 6 }]}>{t.review}</T>
          <View style={{ backgroundColor: C.paper, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 8 }}>{r.missed.map((m) => <View key={m.id} style={{ paddingVertical: 4 }}><T><T style={{ fontFamily: F.bold }}>{m.label}</T>{m.answer !== m.label ? ' · ' + m.answer : ''}</T></View>)}</View></Pop> : null}
      </View>
    </ScrollView>
  );
}
