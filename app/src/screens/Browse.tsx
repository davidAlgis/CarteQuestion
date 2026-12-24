import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../app-context';
import { zonesOf } from '../data';
import { clock, num } from '../i18n';
import { folderOf, FOLDERS, isFolder, levelsOf, MENU, questionCount } from '../logic/game';
import { progress } from '../logic/progress';
import { medalOf } from '../logic/collection';
import { warm } from '../map/spec';
import { bestKey } from '../store';
import { C } from '../theme';
import type { Diff, Entry, Folder, Level, Mode } from '../types';
import { DiffArt, Icon, ModeArt } from '../ui/Icons';
import { invite, InviteBox } from './Duel';
import { Badge, Bar, Medal, Pop, Press, st, T } from '../ui/Kit';

const MAX = 940;

export function Page({ children }: { children: React.ReactNode }) {
  const i = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cream }} contentContainerStyle={{ paddingTop: i.top + 18, paddingBottom: i.bottom + 32, paddingHorizontal: 18, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: MAX }}>{children}</View>
    </ScrollView>
  );
}
export function Head({ title, sub, onBack }: { title: string; sub: string; onBack: () => void }) {
  const { t } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 }}>
      <Press label={t.back} onPress={onBack} radius={18} inner={s.round}><Icon g="back" /></Press>
      <View style={{ flex: 1 }}><T style={st.soft}>{sub}</T><T style={st.h2} lines={1} fit>{title}</T></View>
    </View>
  );
}
export function useGrid(target: number, min = 2, gap = 14) {
  const { w } = useApp();
  const inner = Math.min(MAX, w - 36);
  const n = Math.max(min, Math.floor((inner + gap) / (target + gap)));
  return { n, cell: Math.floor((inner - gap * (n - 1)) / n), gap, inner };
}

/** Grille de modes : le menu principal ou les sous-modes d'un dossier. */
function Tiles({ list, pct }: { list: Entry[]; pct?: boolean }) {
  const { t, saved, go } = useApp();
  const g = useGrid(260);
  const prog = useMemo(() => list.map((m) => (m === 'melange' ? null : progress(saved.col, m))), [saved.col, list]);
  return (
    <View style={[s.grid, { gap: g.gap }]}>
      {list.map((m, i) => (
        <Pop key={m} i={i + 1} style={{ width: g.cell }}>
          <Press label={t.modes[m]} onPress={() => go(isFolder(m) ? { s: 'folder', f: m } : m === 'melange' ? { s: m } : { s: 'diff', mode: m, reg: zonesOf(m)[0].id })} style={{ flexGrow: 1 }} inner={{ alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6 }}>
            <ModeArt m={m} size={Math.min(104, g.cell * 0.6)} /><T style={[st.h3, { fontSize: t.modes[m].length > 14 ? 16 : 20, lineHeight: 24, marginTop: 8, textAlign: 'center' }]} lines={2}>{t.modes[m]}</T>
            {prog[i] ? <Badge p={prog[i]!} pct={pct} label={t.finished} style={{ marginTop: 6 }} /> : null}
          </Press>
        </Pop>
      ))}
    </View>
  );
}

export function Submenu({ f }: { f: Folder }) {
  const { t, go } = useApp();
  return <Page><Head title={t.modes[f]} sub={t.choose} onBack={() => go({ s: 'menu' })} /><Tiles list={FOLDERS[f]} /></Page>;
}

export function Menu() {
  const { t, lang, saved, update, go } = useApp();
  return (
    <Page>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
        <Press label={t.lang} onPress={() => update({ lang: lang === 'fr' ? 'en' : 'fr' })} radius={18} inner={s.round}><T style={st.h3}>{lang === 'fr' ? 'EN' : 'FR'}</T></Press>
        <Press label={t.guides} checked={saved.guides} color={saved.guides ? C.tea : C.paper} onPress={() => update({ guides: !saved.guides })} radius={18} inner={s.round}><Icon g="map" color={saved.guides ? C.ink : C.shadow} /></Press>
        <Press label={t.sound} onPress={() => update({ sound: !saved.sound })} radius={18} inner={s.round}><Icon g={saved.sound ? 'sound' : 'mute'} /></Press>
      </View>
      <Pop><T style={[st.h1, { marginTop: 6 }]} lines={1}>CarteQuestion</T><T style={[st.soft, { fontSize: 16, marginBottom: 22 }]}>{t.tag}</T></Pop>
      <Tiles list={MENU} pct />
      <Pop i={MENU.length + 1} style={{ marginTop: 14 }}><Press label={t.join} color={C.tea} onPress={() => go({ s: 'duel' })} inner={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 14 }}>
        <Icon g="share" size={30} /><View style={{ flex: 1 }}><T style={st.h3}>{t.join}</T><T style={st.soft}>{t.sameGame}</T></View><Icon g="next" />
      </Press></Pop>
      <T style={{ color: C.shadow, fontSize: 12, textAlign: 'center', marginTop: 28 }}>{t.credits}</T>
    </Page>
  );
}

export function Levels({ mode, reg }: { mode: Mode; reg: string }) {
  const { t, lang, go, saved } = useApp();
  const [inv, setInv] = useState(false);
  const open = (d: Level) => go(inv ? { s: 'duel', code: invite(mode, d, saved.col), host: true } : { s: 'game', mode, reg, diff: d, n: Date.now() });
  const up = folderOf(mode), p = progress(saved.col, mode), top = saved.best[bestKey(mode, reg, 'arcade')];
  // Prépare la carte pendant que le joueur choisit son niveau.
  useEffect(() => { const id = setTimeout(warm, 500); return () => clearTimeout(id); }, []);
  const tint: Record<Diff, string> = { facile: C.tea, normal: '#FFE3A1', difficile: '#FFD0C7', souverainete: '#CFE7F3' };
  return (
    <Page>
      <Head title={t.level} sub={t.modes[mode]} onBack={() => go(up ? { s: 'folder', f: up } : { s: 'menu' })} />
      <View style={{ gap: 14 }}>
        <InviteBox on={inv} flip={() => setInv(!inv)} />
        {levelsOf(mode).map((d, i) => {
          const n = questionCount(mode, reg, d), b = saved.best[bestKey(mode, reg, d)];
          return (
            <Pop key={d} i={i}>
              <Press label={t.diffs[d]} color={tint[d]} onPress={() => open(d)} inner={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 14 }}>
                <DiffArt d={d} />
                <View style={{ flex: 1 }}>
                  <T style={[st.h2, { fontSize: 21 }]} lines={1} fit>{t.diffs[d]}</T><T style={{ color: C.ink }}>{t.diffTxt[d]}</T>
                  <T style={{ color: C.slate, fontSize: 13, marginTop: 2 }}>{`${n} ${t.questions}`}{b ? `  ·  ${t.best} ${b.good}/${b.total} (${clock(b.time)})` : ''}</T>
                </View>
                <Medal k={medalOf(b)} />
                <Icon g="next" />
              </Press>
            </Pop>
          );
        })}
        <Pop i={levelsOf(mode).length}>
          <Press label={t.levels.arcade} color="#EBDDE8" onPress={() => open('arcade')} inner={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 14 }}>
            <DiffArt d="arcade" />
            <View style={{ flex: 1 }}>
              <T style={[st.h2, { fontSize: 21 }]} lines={1} fit>{t.levels.arcade}</T><T>{t.levelTxt.arcade}</T>
              {top ? <T style={{ color: C.slate, fontSize: 13, marginTop: 2 }}>{`${t.best} ${num(top.bonus, lang)} ${t.pts}  ·  ${top.good} ${t.found}`}</T> : null}
            </View>
            <Icon g="next" />
          </Press>
        </Pop>
        <Pop i={levelsOf(mode).length + 1}>
          <Press label={t.collection} onPress={() => go({ s: 'col', mode, reg })} inner={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 14 }}>
            <ModeArt m={mode} size={70} />
            <View style={{ flex: 1, gap: 6 }}>
              <T style={[st.h2, { fontSize: 21 }]} lines={1} fit>{t.collection}</T>
              <Bar p={p} /><T style={{ color: C.slate, fontSize: 13 }}>{`${num(p.done, lang)} / ${num(p.total, lang)} ${t.finished}`}</T>
            </View>
            <Icon g="next" />
          </Press>
        </Pop>
      </View>
    </Page>
  );
}
const s = StyleSheet.create({
  round: { width: 50, height: 48, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
