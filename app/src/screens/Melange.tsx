import { useState } from 'react';
import { View } from 'react-native';
import { useApp } from '../app-context';
import { num } from '../i18n';
import { choice, chosen, PICKS } from '../logic/run';
import { bestKey } from '../store';
import { C, F } from '../theme';
import type { Pick } from '../types';
import { DiffArt, Icon, ModeArt } from '../ui/Icons';
import { Pop, Press, st, T } from '../ui/Kit';
import { invite, InviteBox } from './Duel';
import { Head, Page, useGrid } from './Browse';

/** Grand mélange : on coche ce qu'on veut, puis on lance un quiz de 10 questions ou une Arcade. */
export function Melange() {
  const { t, lang, go, saved, update } = useApp(), g = useGrid(260, 2, 10);
  const mine = chosen(saved), n = mine.length;
  const [inv, setInv] = useState(false);
  const open = (d: 'quiz' | 'arcade') => go(inv ? { s: 'duel', code: invite('melange', d, saved.col, mine), host: true } : { s: 'game', mode: 'melange', reg: '', diff: d, n: Date.now() });
  const flip = (p: Pick) => update(choice(mine.includes(p) ? mine.filter((x) => x !== p) : [...mine, p])), full = n === PICKS.length;
  const best = (d: 'quiz' | 'arcade') => { const b = saved.best[bestKey('melange', '', d)]; return b ? `${t.best} ${num(b.bonus, lang)} ${t.pts}  ·  ${b.good} ${t.found}` : ''; };
  return (
    <Page>
      <Head title={t.modes.melange} sub={t.choose} onBack={() => go({ s: 'menu' })} />
      <View style={{ gap: 14 }}>
        <InviteBox on={inv} flip={() => setInv(!inv)} />
        {(['quiz', 'arcade'] as const).map((d, i) => (
          <Pop key={d} i={i}>
            <Press label={t.levels[d]} disabled={!n} color={d === 'quiz' ? C.tea : '#EBDDE8'} onPress={() => open(d)} inner={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 14 }}>
              <DiffArt d={d} />
              <View style={{ flex: 1 }}>
                <T style={[st.h2, { fontSize: 21 }]} lines={1} fit>{t.levels[d]}</T><T>{t.levelTxt[d]}</T>
                {best(d) ? <T style={{ color: C.slate, fontSize: 13, marginTop: 2 }}>{best(d)}</T> : null}
              </View>
              <Icon g="next" />
            </Press>
          </Pop>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 24, marginBottom: 12 }}>
        <T style={[st.h3, { flex: 1 }]}>{`${t.picked} (${n}/${PICKS.length})`}</T>
        <Press label={full ? t.none : t.all} onPress={() => update(choice(full ? [] : PICKS))} radius={14} depth={3} inner={{ paddingHorizontal: 14, height: 36, justifyContent: 'center' }}><T style={{ fontFamily: F.mid }}>{full ? t.none : t.all}</T></Press>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: g.gap }}>
        {PICKS.map((p) => {
          const on = mine.includes(p), name = p === 'souverainete' ? t.diffs.souverainete : t.modes[p];
          return (
            <Press key={p} label={name} checked={on} onPress={() => flip(p)} color={on ? C.paper : C.cream} radius={16} depth={3} style={{ width: g.cell }} inner={{ gap: 4, padding: 10, minHeight: 84 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ opacity: on ? 1 : 0.4 }}>{p === 'souverainete' ? <DiffArt d={p} size={36} /> : <ModeArt m={p} size={36} />}</View>
                <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: on ? C.fern : C.shadow, backgroundColor: on ? C.green : C.paper, alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon g="check" size={16} color={C.paper} /> : null}</View>
              </View>
              <T style={{ fontSize: 14, lineHeight: 17, color: on ? C.ink : C.slate }} lines={2}>{name}</T>
            </Press>
          );
        })}
      </View>
    </Page>
  );
}
