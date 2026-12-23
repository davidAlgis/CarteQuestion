import type { Diff, Entry, Group, Lang, Mode } from './types';
const fr = {
  tag: 'Le monde au bout du doigt', choose: 'À quoi on joue ?', where: 'Où ça ?', continents: 'Continents', subs: 'Sous-continents', level: 'Quel niveau ?',
  soon: 'Trop peu de lieux', best: 'Record', questions: 'questions', back: 'Retour', next: 'Suivant', good: 'Bien joué !', bad: 'Raté !', late: 'Temps écoulé !',
  youHit: 'Tu as touché', itWas: 'C’était', quit: 'Quitter la partie ?', quitTxt: 'Ta progression sera perdue.', stay: 'Continuer', leave: 'Quitter',
  score: 'bonnes réponses', time: 'Temps', bonus: 'Bonus rareté & vitesse', again: 'Rejouer', menu: 'Menu', newBest: 'Nouveau record !', review: 'À revoir', perfect: 'Sans faute !',
  capital: 'Capitale', pop: 'Population', area: 'Superficie', cur: 'Devise', len: 'Longueur', mouth: 'Se jette dans', country: 'Pays', countries: 'Pays', hab: 'hab.',
  avg: 'par question', explore: 'Glisse et zoome pour explorer', outside: 'Touche une zone claire', outsideR: 'Touche un fleuve', outsideC: 'Touche un point', credits: 'Cartes : Natural Earth · Données : Wikidata, IGN/INSEE, Ville de Paris, Île-de-France Mobilités, © OpenStreetMap · Carte : MapLibre',
  sound: 'Son', lang: 'Langue', open: 'Carte introuvable sur cet appareil',
  modes: { drapeau: 'Drapeaux', capitale: 'Capitales', pays: 'Pays', fleuve: 'Fleuves', devise: 'Devises', ville: 'Villes', dept: 'Départements', usa: 'États-Unis', mix: 'Grand mélange', france: 'France', pref: 'Préfectures', sspref: 'Préfectures et sous-préfectures', villefr: 'Villes de plus de 10\u00a0000\u00a0hab.', alsace: 'Villes d’Alsace', rues: 'Rues de Paris', metro: 'Métro de Paris' } as Record<Entry, string>,
  status: 'Statut', subprefecture: 'Sous-préfecture', department: 'Département', line: 'Ligne', lines: 'Lignes', arr: 'Arrondissement', suburb: 'Banlieue', outsideS: 'Touche une rue bleue',
  number: 'Numéro', prefecture: 'Préfecture', region: 'Région', cuts: 'Secteurs', mixes: 'Mélanges', byCountry: 'Par pays',
  askAdm: { US: 'Trouve cet État américain', DE: 'Trouve ce Land allemand', AU: 'Trouve cet État australien', CA: 'Trouve cette province du Canada', FRR: 'Trouve cette région française', FRD: 'Trouve ce département français', EN: 'Trouve cette région anglaise', IT: 'Trouve cette région italienne', ES: 'Trouve cette région espagnole' } as Record<Group, string>,
  admCountry: { US: 'États-Unis', DE: 'Allemagne', AU: 'Australie', CA: 'Canada', FRR: 'France', FRD: 'France', EN: 'Royaume-Uni', IT: 'Italie', ES: 'Espagne' } as Record<Group, string>,
  confirm: 'Touche encore pour valider', finished: 'terminées',
  ask: { drapeau: 'À quel pays est ce drapeau ?', capitale: 'De quel pays est-ce la capitale ?', pays: 'Où se trouve…', fleuve: 'Trouve ce cours d’eau', devise: 'Où paie-t-on en…', ville: 'Quel point est cette ville ?', dept: 'Trouve ce département', usa: 'Trouve cet État américain', mix: 'Où se trouve…', pref: 'Trouve cette préfecture', sspref: 'Trouve cette ville', villefr: 'Trouve cette ville', alsace: 'Trouve cette ville d’Alsace', rues: 'Trouve cette voie de Paris', metro: 'Trouve cette station' } as Record<Mode, string>,
  diffs: { facile: 'Facile', normal: 'Normal', difficile: 'Difficile', souverainete: 'Souveraineté' } as Record<Diff, string>,
  diffTxt: { facile: 'Les plus connus', normal: 'On creuse un peu', difficile: 'Jusqu’aux plus rares', souverainete: 'Lieux contestés ou non reconnus' } as Record<Diff, string>,
};
const en: typeof fr = {
  tag: 'The world at your fingertip', choose: 'What shall we play?', where: 'Where to?', continents: 'Continents', subs: 'Subregions', level: 'Which level?',
  soon: 'Too few places', best: 'Best', questions: 'questions', back: 'Back', next: 'Next', good: 'Well done!', bad: 'Missed!', late: 'Time’s up!',
  youHit: 'You tapped', itWas: 'It was', quit: 'Leave the game?', quitTxt: 'Your progress will be lost.', stay: 'Keep playing', leave: 'Leave',
  score: 'correct answers', time: 'Time', bonus: 'Rarity & speed bonus', again: 'Play again', menu: 'Menu', newBest: 'New best!', review: 'To review', perfect: 'Flawless!',
  capital: 'Capital', pop: 'Population', area: 'Area', cur: 'Currency', len: 'Length', mouth: 'Flows into', country: 'Country', countries: 'Countries', hab: 'people',
  avg: 'per question', explore: 'Drag and zoom to explore', outside: 'Tap a bright area', outsideR: 'Tap a river', outsideC: 'Tap a dot', credits: 'Maps: Natural Earth · Data: Wikidata, IGN/INSEE, Ville de Paris, Île-de-France Mobilités, © OpenStreetMap · Map: MapLibre',
  sound: 'Sound', lang: 'Language', open: 'Map unavailable on this device',
  modes: { drapeau: 'Flags', capitale: 'Capitals', pays: 'Countries', fleuve: 'Rivers', devise: 'Currencies', ville: 'Cities', dept: 'Départements', usa: 'US states', mix: 'Big mix', france: 'France', pref: 'Prefectures', sspref: 'Prefectures and sub-prefectures', villefr: 'Towns over 10,000 people', alsace: 'Towns of Alsace', rues: 'Paris streets', metro: 'Paris metro' },
  status: 'Status', subprefecture: 'Sub-prefecture', department: 'Department', line: 'Line', lines: 'Lines', arr: 'Arrondissement', suburb: 'Suburbs', outsideS: 'Tap a blue street',
  number: 'Number', prefecture: 'Prefecture', region: 'Region', cuts: 'Areas', mixes: 'Mixes', byCountry: 'By country',
  askAdm: { US: 'Find this US state', DE: 'Find this German state', AU: 'Find this Australian state', CA: 'Find this Canadian province', FRR: 'Find this French region', FRD: 'Find this French department', EN: 'Find this English region', IT: 'Find this Italian region', ES: 'Find this Spanish region' },
  admCountry: { US: 'United States', DE: 'Germany', AU: 'Australia', CA: 'Canada', FRR: 'France', FRD: 'France', EN: 'United Kingdom', IT: 'Italy', ES: 'Spain' },
  confirm: 'Tap again to confirm', finished: 'completed',
  ask: { drapeau: 'Whose flag is this?', capitale: 'Which country has this capital?', pays: 'Where is…', fleuve: 'Find this river', devise: 'Where do they pay in…', ville: 'Which dot is this city?', dept: 'Find this French department', usa: 'Find this US state', mix: 'Where is…', pref: 'Find this prefecture', sspref: 'Find this town', villefr: 'Find this town', alsace: 'Find this town in Alsace', rues: 'Find this Paris street', metro: 'Find this station' },
  diffs: { facile: 'Easy', normal: 'Normal', difficile: 'Hard', souverainete: 'Sovereignty' },
  diffTxt: { facile: 'The best known', normal: 'Digging deeper', difficile: 'Down to the rarest', souverainete: 'Disputed or unrecognised places' },
};
export const STR: Record<Lang, typeof fr> = { fr, en };
export const num = (n: number, l: Lang) => { try { return n.toLocaleString(l === 'fr' ? 'fr-FR' : 'en-US'); } catch { return String(n); } };
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
