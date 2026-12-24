import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppCtx, type Ctx, type Route } from './src/app-context';
import { STR } from './src/i18n';
import { learnAll } from './src/logic/collection';
import { FRANCE } from './src/logic/game';
import { France, Levels, Menu } from './src/screens/Browse';
import { Collection } from './src/screens/Collection';
import { Melange } from './src/screens/Melange';
import { Play } from './src/screens/Play';
import { Result } from './src/screens/Result';
import { setSound } from './src/sound';
import { beats, beatsPoints, bestKey, load, save, type Saved } from './src/store';
import { C, isWeb } from './src/theme';
import type { Lang, Mode } from './src/types';

const FONTS = {
  Fredoka_500Medium: require('./assets/fonts/Fredoka_500Medium.ttf'),
  Fredoka_600SemiBold: require('./assets/fonts/Fredoka_600SemiBold.ttf'),
  Nunito_600SemiBold: require('./assets/fonts/Nunito_600SemiBold.ttf'),
  Nunito_800ExtraBold: require('./assets/fonts/Nunito_800ExtraBold.ttf'),
};

const deviceLang = (): Lang => { try { return Intl.DateTimeFormat().resolvedOptions().locale.startsWith('fr') ? 'fr' : 'en'; } catch { return 'fr'; } };

export default function App() {
  // Sur le web, les polices sont intégrées à la page HTML.
  const [ok, err] = useFonts(isWeb ? {} : FONTS);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [route, setRoute] = useState<Route>({ s: 'menu' });
  const { width: w, height: h } = useWindowDimensions();
  useEffect(() => { void load().then((s) => { setSound(s.sound); setSaved(s); }); }, []);
  useEffect(() => {
    const b = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route.s === 'menu') return false;
      if (route.s === 'game') return false; // géré par l'écran de jeu, appelé ensuite
      setRoute(route.s === 'diff' && FRANCE.includes(route.mode) ? { s: 'france' } : route.s === 'result' && route.mode === 'melange' ? { s: 'melange' } : route.s === 'result' || route.s === 'col' ? { s: 'diff', mode: route.mode as Mode, reg: route.reg } : { s: 'menu' });
      return true;
    });
    return () => b.remove();
  }, [route]);
  const ctx = useMemo<Ctx | null>(() => {
    if (!saved) return null;
    const lang = saved.lang ?? deviceLang();
    const update = (p: Partial<Saved>) => { const n = { ...saved, ...p }; setSound(n.sound); setSaved(n); save(n); };
    const go = (r: Route) => {
      if (r.s === 'result') {
        // Les lieux contestés ne se collectionnent pas : leur niveau ne donne qu'une médaille.
        const k = bestKey(r.mode, r.reg, r.diff), record = r.diff === 'arcade' || r.diff === 'quiz' ? r.res.bonus > 0 && beatsPoints(r.res, saved.best[k]) : r.res.good > 0 && beats(r.res, saved.best[k]), l = learnAll(saved.col, r.seen);
        update({ col: l.col, ...(record && { best: { ...saved.best, [k]: r.res } }) });
        r = { ...r, record, fresh: l.fresh };
      }
      setRoute(r);
    };
    return { lang, t: STR[lang], saved, update, go, w, h };
  }, [saved, w, h]);
  if (!ctx || (!ok && !err)) return <View style={{ flex: 1, backgroundColor: C.cream }} />;
  return (
    <SafeAreaProvider>
      <AppCtx.Provider value={ctx}>
        <StatusBar style="dark" />
        {route.s === 'menu' ? <Menu /> : route.s === 'france' ? <France /> : route.s === 'diff' ? <Levels mode={route.mode} reg={route.reg} /> : route.s === 'melange' ? <Melange /> : route.s === 'col' ? <Collection mode={route.mode} reg={route.reg} />
          : route.s === 'game' ? <Play key={route.n} mode={route.mode} reg={route.reg} diff={route.diff} /> : <Result r={route} />}
      </AppCtx.Provider>
    </SafeAreaProvider>
  );
}
