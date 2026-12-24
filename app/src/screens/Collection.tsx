import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../app-context';
import { region } from '../data';
import { num } from '../i18n';
import { details, nameOf } from '../logic/answer';
import { isFound } from '../logic/collection';
import { buildCollection } from '../logic/game';
import { fit } from '../logic/geo';
import { progress } from '../logic/progress';
import MapView from '../map/MapView';
import { play } from '../sound';
import { C, F } from '../theme';
import type { Mode } from '../types';
import { Icon } from '../ui/Icons';
import { Bar, Flag, Pop, Press, st, T } from '../ui/Kit';

/** Carte d'un mode où les lieux déjà trouvés sont colorés. Toucher un lieu trouvé rappelle sa fiche. */
export function Collection({ mode, reg }: { mode: Mode; reg: string }) {
  const { t, lang, w, h, go, saved } = useApp();
  const ins = useSafeAreaInsets(), mem = saved.col[mode], p = progress(saved.col, mode);
  const game = useMemo(() => buildCollection(mode, reg, mem), [mode, reg, mem]);
  const land = useMemo(() => (game.kind === 'adm' ? [] : region.get(reg)!.m), [game, reg]);
  const home = useMemo(() => fit(mode === 'mix' ? [-11, 35, 20, 60] : region.get(reg)!.b, w, h, { t: ins.top + 78, b: ins.bottom + 120, s: 14 }), [w, h, reg]);
  const [sel, setSel] = useState<string | null>(null);
  const marks = useMemo(() => ({ sel, good: [], bad: [] }), [sel]);
  const onTap = useCallback((id: string | null) => { setSel(id); if (id) play('tap'); }, []);
  // Les lieux trouvés sont en tête de liste : une monnaie trouvée passe avant une autre du même pays.
  const q = sel ? game.questions.find((x) => x.answers.includes(sel)) : undefined, ok = !!q && isFound(mem, q.id), d = q && ok ? details(game, q, lang) : null;
  const place = q && ok ? nameOf(game.kind, sel!, lang) : '', name = q ? q.label[lang] : '';
  return (
    <View style={{ flex: 1, backgroundColor: C.sky, overflow: 'hidden' }}>
      <MapView guides={saved.guides} game={game} land={land} marks={marks} home={home} focus={null} label={null} onTap={onTap} />
      <View pointerEvents="box-none" style={{ position: 'absolute', top: ins.top + 10, left: 14, right: 14, flexDirection: 'row', gap: 12, justifyContent: 'center' }}>
        <Press label={t.back} onPress={() => go({ s: 'diff', mode, reg })} radius={18} inner={{ width: 50, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icon g="back" /></Press>
        <View style={{ flex: 1, maxWidth: 498, backgroundColor: C.paper, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, gap: 5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><T style={{ fontFamily: F.mid, flexShrink: 1 }} lines={1}>{t.modes[mode]}</T><T style={{ fontFamily: F.bold }}>{`${num(p.done, lang)} / ${num(p.total, lang)}`}</T></View>
          <Bar p={p} />
        </View>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 12, right: 12, bottom: ins.bottom + 12, alignItems: 'center' }}>
        <Pop key={sel ?? ''} from={10} style={{ width: '100%', maxWidth: 560 }}>
          <View style={{ backgroundColor: C.paper, borderRadius: 24, borderWidth: 3, borderColor: ok ? C.green : C.ink, padding: 14 }}>
            {d ? <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><T style={{ flex: 1, fontFamily: F.title, fontSize: 20 }} lines={2}>{place && place !== name ? `${name} · ${place}` : name}</T>{d.flag ? <Flag id={d.flag} h={36} /> : null}</View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, marginTop: 4 }}>{d.facts.filter((f) => f[1]).map(([k, x]) => <T key={k} style={{ fontSize: 14 }}><T style={{ fontSize: 14, color: C.shadow }}>{k + ' '}</T>{x}</T>)}</View>
            </> : <T style={{ textAlign: 'center' }}>{q ? t.notYet : t.tapCol}</T>}
          </View>
        </Pop>
      </View>
    </View>
  );
}
