import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../app-context';
import { region, zonesOf } from '../data';
import { clock } from '../i18n';
import { DIFFS, FRANCE, MENU, questionCount, regionOpen } from '../logic/game';
import { progress } from '../logic/progress';
import { warm } from '../map/spec';
import { bestKey } from '../store';
import { C } from '../theme';
import type { Diff, Entry, Mode, Region, Zone } from '../types';
import { DiffArt, Icon, ModeArt, RegionArt } from '../ui/Icons';
import { Badge, Pop, Press, st, T } from '../ui/Kit';

const MAX = 940;

function Page({ children }: { children: React.ReactNode }) {
  const i = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cream }} contentContainerStyle={{ paddingTop: i.top + 18, paddingBottom: i.bottom + 32, paddingHorizontal: 18, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: MAX }}>{children}</View>
    </ScrollView>
  );
}
function Head({ title, sub, onBack }: { title: string; sub: string; onBack: () => void }) {
  const { t } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 }}>
      <Press label={t.back} onPress={onBack} radius={18} inner={s.round}><Icon g="back" /></Press>
      <View style={{ flex: 1 }}><T style={st.soft}>{sub}</T><T style={st.h2} lines={1} fit>{title}</T></View>
    </View>
  );
}
function useGrid(target: number, min = 2, gap = 14) {
  const { w } = useApp();
  const inner = Math.min(MAX, w - 36);
  const n = Math.max(min, Math.floor((inner + gap) / (target + gap)));
  return { n, cell: Math.floor((inner - gap * (n - 1)) / n), gap, inner };
}

/** Grille de modes : le menu principal ou les sous-modes de France. */
function Tiles({ list }: { list: Entry[] }) {
  const { t, saved, go } = useApp();
  const g = useGrid(260);
  const prog = useMemo(() => list.map((m) => progress(saved.done, m)), [saved.done, list]);
  return (
    <View style={[s.grid, { gap: g.gap }]}>
      {list.map((m, i) => (
        <Pop key={m} i={i + 1} style={{ width: g.cell }}>
          <Press label={t.modes[m]} onPress={() => go(m === 'france' ? { s: 'france' } : FRANCE.includes(m) ? { s: 'diff', mode: m, reg: zonesOf(m)[0].id } : { s: 'region', mode: m })} style={{ flexGrow: 1 }} inner={{ alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6 }}>
            <ModeArt m={m} size={Math.min(104, g.cell * 0.6)} /><T style={[st.h3, { fontSize: t.modes[m].length > 14 ? 16 : 20, lineHeight: 24, marginTop: 8, textAlign: 'center' }]} lines={2}>{t.modes[m]}</T>
            <Badge p={prog[i]} label={t.finished} style={{ marginTop: 6 }} />
          </Press>
        </Pop>
      ))}
    </View>
  );
}

export function France() {
  const { t, go } = useApp();
  return <Page><Head title={t.modes.france} sub={t.choose} onBack={() => go({ s: 'menu' })} /><Tiles list={FRANCE} /></Page>;
}

export function Menu() {
  const { t, lang, saved, update } = useApp();
  return (
    <Page>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
        <Press label={t.lang} onPress={() => update({ lang: lang === 'fr' ? 'en' : 'fr' })} radius={18} inner={s.round}><T style={st.h3}>{lang === 'fr' ? 'EN' : 'FR'}</T></Press>
        <Press label={t.sound} onPress={() => update({ sound: !saved.sound })} radius={18} inner={s.round}><Icon g={saved.sound ? 'sound' : 'mute'} /></Press>
      </View>
      <Pop><T style={[st.h1, { marginTop: 6 }]} lines={1}>CarteQuestion</T><T style={[st.soft, { fontSize: 16, marginBottom: 22 }]}>{t.tag}</T></Pop>
      <Tiles list={MENU} />
      <T style={{ color: C.shadow, fontSize: 12, textAlign: 'center', marginTop: 28 }}>{t.credits}</T>
    </Page>
  );
}

export function Regions({ mode }: { mode: Mode }) {
  const { t, lang, go, saved } = useApp();
  // Les sous-continents, hors écran, arrivent juste après l'ouverture pour qu'elle soit immédiate.
  const [rest, setRest] = useState(false);
  useEffect(() => { const id = setTimeout(() => setRest(true), 320); return () => clearTimeout(id); }, []);
  const big = useGrid(215), small = useGrid(165);
  const card = (r: Region, i: number, cw: number, ah: number) => {
    const open = regionOpen(mode, r.id);
    const Box = i < 7 ? Pop : View;
    return (
      <Box key={r.id} i={i} style={{ width: cw }}>
        <Press label={r.n[lang]} disabled={!open} onPress={() => go({ s: 'diff', mode, reg: r.id })} style={{ flexGrow: 1 }} inner={{ overflow: 'hidden' }}>
          <View style={{ backgroundColor: C.sky, height: ah, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' }}><RegionArt id={(r as Zone).art ?? r.id} w={cw} h={ah} /></View>
          <View style={{ paddingHorizontal: 10, paddingVertical: 10, alignItems: 'center' }}><T style={[st.h3, { fontSize: 16, textAlign: 'center' }]} lines={2}>{r.n[lang]}</T>{open ? <Badge p={progress(saved.done, mode, r.id)} label={t.finished} style={{ marginTop: 5 }} /> : <T style={{ fontSize: 12, color: C.slate, marginTop: 5 }}>{t.soon}</T>}</View>
        </Press>
      </Box>
    );
  };
  const zones = zonesOf(mode), world = zones.find((r) => r.kind === 'w')!, subs = zones.filter((r) => r.kind === 's');
  return (
    <Page>
      <Head title={t.where} sub={t.modes[mode]} onBack={() => go({ s: 'menu' })} />
      <View style={{ marginBottom: 20 }}>{card(world, 0, big.inner, Math.min(280, big.inner * 0.46))}</View>
      <T style={[st.h3, s.sec]}>{mode === 'mix' ? t.mixes : zones[0].id === 'monde' ? t.continents : t.cuts}</T>
      <View style={[s.grid, { gap: big.gap }]}>{zones.filter((r) => r.kind === 'c').map((r, i) => card(r, i + 1, big.cell, big.cell * 0.62))}</View>
      {subs.length ? <T style={[st.h3, s.sec]}>{mode === 'mix' ? t.byCountry : t.subs}</T> : null}
      <View style={[s.grid, { gap: small.gap }]}>{rest && subs.map((r, i) => card(r, i + 7, small.cell, small.cell * 0.62))}</View>
    </Page>
  );
}

export function Levels({ mode, reg }: { mode: Mode; reg: string }) {
  const { t, lang, go, saved } = useApp();
  // Prépare la carte pendant que le joueur choisit son niveau.
  useEffect(() => { const id = setTimeout(warm, 500); return () => clearTimeout(id); }, []);
  const tint: Record<Diff, string> = { facile: C.tea, normal: '#FFE3A1', difficile: '#FFD0C7', souverainete: '#CFE7F3' };
  return (
    <Page>
      <Head title={t.level} sub={FRANCE.includes(mode) ? t.modes[mode] : `${t.modes[mode]} · ${region.get(reg)!.n[lang]}`} onBack={() => go(FRANCE.includes(mode) ? { s: 'france' } : { s: 'region', mode })} />
      <View style={{ gap: 14 }}>
        {DIFFS.map((d, i) => {
          const n = questionCount(mode, reg, d), b = saved.best[bestKey(mode, reg, d)];
          return (
            <Pop key={d} i={i}>
              <Press label={t.diffs[d]} disabled={!n} color={tint[d]} onPress={() => go({ s: 'game', mode, reg, diff: d, n: Date.now() })} inner={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 14 }}>
                <DiffArt d={d} />
                <View style={{ flex: 1 }}>
                  <T style={st.h2} lines={1} fit>{t.diffs[d]}</T><T style={{ color: C.ink }}>{t.diffTxt[d]}</T>
                  <T style={{ color: C.slate, fontSize: 13, marginTop: 2 }}>{n ? `${n} ${t.questions}` : t.soon}{b ? `  ·  ${t.best} ${b.good}/${b.total} (${clock(b.time)})` : ''}</T>
                </View>
                {n ? <Badge p={progress(saved.done, mode, reg, d)} label={t.finished} style={{ backgroundColor: C.paper }} /> : null}
                <Icon g={n ? 'next' : 'lock'} />
              </Press>
            </Pop>
          );
        })}
      </View>
    </Page>
  );
}
const s = StyleSheet.create({
  round: { width: 50, height: 48, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  sec: { marginTop: 20, marginBottom: 12 },
});
