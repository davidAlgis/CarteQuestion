import { useEffect, useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useApp } from '../app-context';
import { clock, levelName, num } from '../i18n';
import { decode, encode, findCode, nextCode } from '../logic/share-code';
import { openApp, share } from '../share';
import { duelOf, type Best, type Saved } from '../store';
import { C, F } from '../theme';
import type { Level, Mode, Pick } from '../types';
import { makeRun } from '../logic/run';
import { DiffArt, Icon, ModeArt } from '../ui/Icons';
import { Pop, Press, st, T } from '../ui/Kit';
import { Head, Page } from './Browse';

/** Nouvelle partie à envoyer avant de jouer. Comme pour une partie normale, elle évite les lieux que son auteur vient de voir. */
export const invite = (mode: Mode | 'melange', level: Level, col: Saved['col'], picks?: Pick[]) => { const r = makeRun(mode, level, col, picks); if (level === 'arcade') r.at(24); return encode(r.plan()); };

/** Partie partagée : on colle un lien, on arrive par un lien ou on vient de créer la partie ; tout le monde a les mêmes questions. */
export function Duel({ code, host }: { code?: string; host?: boolean }) {
  const { t, lang, go, saved } = useApp();
  const [text, setText] = useState(''), [copied, setCopied] = useState(false), [stuck, setStuck] = useState(false);
  const found = code ?? findCode(text), d = useMemo(() => (found ? decode(found) : null), [found]);
  const bad = d === 'old' ? t.codeOld : d === 'bad' || (text.trim() && !found) ? t.codeBad : null, g = d && typeof d === 'object' ? d : null;
  const forPoints = g?.level === 'arcade' || g?.level === 'quiz', mine = g ? saved.duels?.['s' + g.seed] : undefined, verdict = g?.foe && mine ? duelOf(mine, g.foe, forPoints) : null;
  const start = () => g && found && go({ s: 'game', mode: g.mode, reg: '', diff: g.level, n: Date.now(), code: found });
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(false), 2500); return () => clearTimeout(id); }, [copied]);
  const send = async () => { if (g && found && await share(t.inviteTxt(`${t.modes[g.mode]} · ${levelName(t, g.level)}`), found)) setCopied(true); };
  const score = (who: string, b: Best) => (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <T style={{ color: C.slate }}>{who}</T>
      <T style={{ fontFamily: F.title, fontSize: 34, lineHeight: 42 }}>{forPoints ? num(b.bonus, lang) : `${b.good}/${b.total}`}</T>
      <T style={{ color: C.slate, fontSize: 13 }}>{forPoints ? `${t.pts} · ${b.good} ${t.found}` : `${num(b.bonus, lang)} ${t.pts} · ${clock(b.time)}`}</T>
    </View>
  );
  const row = { height: 54, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <Page>
      <Head title={host ? t.invite : t.join} sub={t.sameGame} onBack={() => go({ s: 'menu' })} />
      <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', gap: 14 }}>
        {code && g ? null : (
          <View style={{ backgroundColor: C.paper, borderRadius: 18, borderWidth: 2, borderColor: bad ? C.red : C.shadow, padding: 14 }}>
            <TextInput value={text} onChangeText={setText} placeholder={t.paste} placeholderTextColor={C.slate} accessibilityLabel={t.paste} multiline autoCapitalize="none" autoCorrect={false} spellCheck={false} style={{ minHeight: 78, fontSize: 16, color: C.ink, textAlignVertical: 'top', padding: 0 }} />
          </View>
        )}
        {bad ? <T style={{ color: C.red, textAlign: 'center' }}>{bad}</T> : null}
        {!g && !bad ? <T style={{ textAlign: 'center', color: C.slate }}>{t.howInvite}</T> : null}
        {g && found ? (
          <Pop key={found}><View style={{ gap: 14 }}>
            <View style={{ backgroundColor: C.paper, borderRadius: 28, borderWidth: 3, borderColor: C.ink, padding: 22, alignItems: 'center', gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><ModeArt m={g.mode} size={84} /><DiffArt d={g.level} size={56} /></View>
              <T style={[st.h3, { textAlign: 'center' }]}>{t.modes[g.mode]}</T><T style={st.soft}>{`${levelName(t, g.level)}${g.round ? ` · ${t.round} ${g.round}` : ''}`}</T>
              {verdict ? <T style={[st.h2, { marginTop: 10, color: verdict === 'win' ? C.fern : C.ink }]}>{t.duel[verdict]}</T> : null}
              {g.foe || mine ? <View style={{ flexDirection: 'row', gap: 12, marginTop: 10, alignSelf: 'stretch' }}>{mine ? score(t.you, mine) : null}{g.foe ? score(mine ? t.them : t.toBeat, g.foe) : null}</View> : null}
            </View>
            {host || !g.foe ? <Press label={t.send} color={host ? C.gold : C.tea} edge={host ? C.orange : undefined} onPress={() => void send()} inner={row}><Icon g={copied ? 'check' : 'share'} /><T style={st.h3}>{copied ? t.copied : t.send}</T></Press> : null}
            <Press label={mine ? t.again : host ? t.play : t.accept} color={host ? C.tea : C.gold} edge={host ? undefined : C.orange} onPress={start} inner={row}><T style={st.h3}>{mine ? t.again : host ? t.play : t.accept}</T></Press>
            {mine ? <Press label={t.nextRound} color={C.tea} onPress={() => go({ s: 'duel', code: nextCode(found) ?? found })} inner={row}><T style={st.h3}>{t.nextRound}</T><Icon g="next" /></Press> : null}
            {openApp && !host ? <Press label={t.openApp} onPress={() => { setStuck(false); void openApp!(found).then((ok) => setStuck(!ok)); }} inner={row}><T style={st.h3}>{t.openApp}</T><Icon g="next" /></Press> : null}
            {stuck ? <T style={{ textAlign: 'center' }}>{t.openFail}</T> : null}
            <T style={{ textAlign: 'center', color: C.slate, fontSize: 13 }}>{`${t.duelTxt} ${t.loop}`}</T>
          </View></Pop>
        ) : null}
      </View>
    </Page>
  );
}
/** Case « Inviter » des écrans de niveaux : une fois cochée, choisir un niveau crée un lien au lieu de lancer la partie. */
export function InviteBox({ on, flip }: { on: boolean; flip: () => void }) {
  const { t } = useApp();
  return (
    <Press label={t.invite} checked={on} color={on ? C.tea : C.paper} onPress={flip} radius={18} depth={4} inner={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, gap: 12 }}>
      <Icon g="share" /><View style={{ flex: 1 }}><T style={st.h3}>{t.invite}</T><T style={{ fontSize: 13, color: C.slate }}>{on ? t.inviteOn : t.inviteOff}</T></View>
      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: on ? C.fern : C.shadow, backgroundColor: on ? C.green : C.paper, alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon g="check" size={16} color={C.paper} /> : null}</View>
    </Press>
  );
}
