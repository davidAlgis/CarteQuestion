import type { Diff, Entry, Group, Lang, Level, Mode } from './types';
const fr = {
  tag: 'Le monde au bout du doigt', choose: 'À quoi on joue ?', level: 'Quel niveau ?',
  best: 'Record', questions: 'questions', back: 'Retour', next: 'Suivant', good: 'Bien joué !', goodNew: 'Nouveau lieu trouvé !', neighbour: 'Presque, c’est le voisin !', almost: 'Presque, c’est juste à côté !', close: 'Pas loin !', away: (d: string) => `à ${d}`, bad: 'Raté !', late: 'Temps écoulé !',
  youHit: 'Tu as touché', itWas: 'C’était', quit: 'Quitter la partie ?', quitTxt: 'Le score sera perdu, mais les lieux trouvés restent dans ta collection.', stay: 'Continuer', leave: 'Quitter', pause: 'Pause', paused: 'En pause', pausedTxt: 'Le chrono est arrêté.',
  score: 'bonnes réponses', scoreCap: 'Bonnes réponses', time: 'Temps', points: 'Points', pts: 'pts', pointsTxt: 'Selon la rareté, la vitesse et la proximité', again: 'Rejouer', menu: 'Menu', newBest: 'Nouveau record !', review: 'À revoir', perfect: 'Sans faute !',
  capital: 'Capitale', pop: 'Population', area: 'Superficie', cur: 'Devise', len: 'Longueur', mouth: 'Se jette dans', country: 'Pays', countries: 'Pays', hab: 'hab.',
  avg: 'par question', explore: 'Glisse et zoome pour explorer', outside: 'Touche une zone claire', outsideR: 'Touche un fleuve', outsideC: 'Touche un point', credits: 'Cartes : Natural Earth · Données : Wikidata, IGN/INSEE, Ville de Paris, Île-de-France Mobilités, © OpenStreetMap · Carte : MapLibre',
  guides: 'Repères sur la carte', harder: 'Ça se corse !', picked: 'Dans le mélange', all: 'Tout cocher', none: 'Tout décocher', gainedAll: 'dans tes collections', found: 'trouvés',
  levels: { arcade: 'Arcade', quiz: 'Quiz' } as Record<Exclude<Level, Diff>, string>, levelTxt: { arcade: 'Jusqu’à 3 erreurs, un maximum de points', quiz: '10 questions tirées de ta sélection' } as Record<Exclude<Level, Diff>, string>,
  sound: 'Son', lang: 'Langue', open: 'Carte introuvable sur cet appareil',
  modes: { drapeau: 'Drapeaux', capitale: 'Capitales', pays: 'Pays', fleuve: 'Fleuves', devise: 'Devises', ville: 'Villes', dept: 'Départements', usa: 'États-Unis', mix: 'Régions des États', melange: 'Grand mélange', france: 'France', pref: 'Préfectures', sspref: 'Préfectures et sous-préfectures', villefr: 'Villes de plus de 10\u00a0000\u00a0hab.', alsace: 'Villes d’Alsace', rues: 'Rues de Paris', metro: 'Métro de Paris' } as Record<Entry, string>,
  status: 'Statut', subprefecture: 'Sous-préfecture', department: 'Département', line: 'Ligne', lines: 'Lignes', arr: 'Arrondissement', suburb: 'Banlieue', outsideS: 'Touche une rue bleue',
  number: 'Numéro', prefecture: 'Préfecture', region: 'Région',
  askAdm: { US: 'Trouve cet État américain', DE: 'Trouve ce Land allemand', AU: 'Trouve cet État australien', CA: 'Trouve cette province du Canada', FRR: 'Trouve cette région française', FRD: 'Trouve ce département français', EN: 'Trouve cette région anglaise', IT: 'Trouve cette région italienne', ES: 'Trouve cette région espagnole' } as Record<Group, string>,
  admCountry: { US: 'États-Unis', DE: 'Allemagne', AU: 'Australie', CA: 'Canada', FRR: 'France', FRD: 'France', EN: 'Royaume-Uni', IT: 'Italie', ES: 'Espagne' } as Record<Group, string>,
  confirm: 'Touche encore pour valider', finished: 'trouvés', collection: 'Ma collection', gained: 'dans ta collection', nothingNew: 'Rien de nouveau cette fois', notYet: 'Pas encore trouvé', tapCol: 'Les lieux trouvés sont en vert. Touche-les pour les revoir.', comeBack: 'Ces lieux reviendront dans tes prochaines parties.',
  medals: ['Pas encore de médaille', 'Médaille de bronze', 'Médaille d’argent', 'Médaille d’or'], short: (n: number, k: number) => `Il t’a manqué ${n} bonne${n > 1 ? 's' : ''} réponse${n > 1 ? 's' : ''} pour ${['', 'le bronze', 'l’argent', 'l’or'][k]}`,
  ask: { drapeau: 'À quel pays est ce drapeau ?', capitale: 'De quel pays est-ce la capitale ?', pays: 'Où se trouve…', fleuve: 'Trouve ce cours d’eau', devise: 'Où paie-t-on en…', ville: 'Quel point est cette ville ?', dept: 'Trouve ce département', usa: 'Trouve cet État américain', mix: 'Où se trouve…', pref: 'Trouve cette préfecture', sspref: 'Trouve cette ville', villefr: 'Trouve cette ville', alsace: 'Trouve cette ville d’Alsace', rues: 'Trouve cette voie de Paris', metro: 'Trouve cette station' } as Record<Mode, string>,
  diffs: { facile: 'Facile', normal: 'Normal', difficile: 'Difficile', souverainete: 'Souveraineté' } as Record<Diff, string>,
  diffTxt: { facile: 'Surtout des lieux connus', normal: 'On creuse un peu', difficile: 'Surtout des lieux rares', souverainete: 'Lieux contestés ou non reconnus' } as Record<Diff, string>,
};
export const levelName = (t: typeof fr, d: Level) => (d === 'arcade' || d === 'quiz' ? t.levels[d] : t.diffs[d]);
const en: typeof fr = {
  tag: 'The world at your fingertip', choose: 'What shall we play?', level: 'Which level?',
  best: 'Best', questions: 'questions', back: 'Back', next: 'Next', good: 'Well done!', goodNew: 'New place found!', neighbour: 'So close, that’s the neighbour!', almost: 'So close, right next to it!', close: 'Not far!', away: (d) => `${d} away`, bad: 'Missed!', late: 'Time’s up!',
  youHit: 'You tapped', itWas: 'It was', quit: 'Leave the game?', quitTxt: 'The score will be lost, but the places you found stay in your collection.', stay: 'Keep playing', leave: 'Leave', pause: 'Pause', paused: 'Paused', pausedTxt: 'The clock is stopped.',
  score: 'correct answers', scoreCap: 'Correct answers', time: 'Time', points: 'Points', pts: 'pts', pointsTxt: 'Based on rarity, speed and closeness', again: 'Play again', menu: 'Menu', newBest: 'New best!', review: 'To review', perfect: 'Flawless!',
  capital: 'Capital', pop: 'Population', area: 'Area', cur: 'Currency', len: 'Length', mouth: 'Flows into', country: 'Country', countries: 'Countries', hab: 'people',
  avg: 'per question', explore: 'Drag and zoom to explore', outside: 'Tap a bright area', outsideR: 'Tap a river', outsideC: 'Tap a dot', credits: 'Maps: Natural Earth · Data: Wikidata, IGN/INSEE, Ville de Paris, Île-de-France Mobilités, © OpenStreetMap · Map: MapLibre',
  guides: 'Landmarks on the map', harder: 'Getting tougher!', picked: 'In the mix', all: 'Select all', none: 'Clear all', gainedAll: 'in your collections', found: 'found',
  levels: { arcade: 'Arcade', quiz: 'Quiz' }, levelTxt: { arcade: 'Until 3 mistakes, as many points as you can', quiz: '10 questions from your selection' },
  sound: 'Sound', lang: 'Language', open: 'Map unavailable on this device',
  modes: { drapeau: 'Flags', capitale: 'Capitals', pays: 'Countries', fleuve: 'Rivers', devise: 'Currencies', ville: 'Cities', dept: 'Départements', usa: 'US states', mix: 'Regions of countries', melange: 'Big mix', france: 'France', pref: 'Prefectures', sspref: 'Prefectures and sub-prefectures', villefr: 'Towns over 10,000 people', alsace: 'Towns of Alsace', rues: 'Paris streets', metro: 'Paris metro' },
  status: 'Status', subprefecture: 'Sub-prefecture', department: 'Department', line: 'Line', lines: 'Lines', arr: 'Arrondissement', suburb: 'Suburbs', outsideS: 'Tap a blue street',
  number: 'Number', prefecture: 'Prefecture', region: 'Region',
  askAdm: { US: 'Find this US state', DE: 'Find this German state', AU: 'Find this Australian state', CA: 'Find this Canadian province', FRR: 'Find this French region', FRD: 'Find this French department', EN: 'Find this English region', IT: 'Find this Italian region', ES: 'Find this Spanish region' },
  admCountry: { US: 'United States', DE: 'Germany', AU: 'Australia', CA: 'Canada', FRR: 'France', FRD: 'France', EN: 'United Kingdom', IT: 'Italy', ES: 'Spain' },
  confirm: 'Tap again to confirm', finished: 'found', collection: 'My collection', gained: 'in your collection', nothingNew: 'Nothing new this time', notYet: 'Not found yet', tapCol: 'Places you found are green. Tap them to review.', comeBack: 'These places will come back in your next games.',
  medals: ['No medal yet', 'Bronze medal', 'Silver medal', 'Gold medal'], short: (n, k) => `${n} more correct answer${n > 1 ? 's' : ''} needed for ${['', 'bronze', 'silver', 'gold'][k]}`,
  ask: { drapeau: 'Whose flag is this?', capitale: 'Which country has this capital?', pays: 'Where is…', fleuve: 'Find this river', devise: 'Where do they pay in…', ville: 'Which dot is this city?', dept: 'Find this French department', usa: 'Find this US state', mix: 'Where is…', pref: 'Find this prefecture', sspref: 'Find this town', villefr: 'Find this town', alsace: 'Find this town in Alsace', rues: 'Find this Paris street', metro: 'Find this station' },
  diffs: { facile: 'Easy', normal: 'Normal', difficile: 'Hard', souverainete: 'Sovereignty' },
  diffTxt: { facile: 'Mostly well-known places', normal: 'Digging deeper', difficile: 'Mostly rare places', souverainete: 'Disputed or unrecognised places' },
};
export const STR: Record<Lang, typeof fr> = { fr, en };
export const num = (n: number, l: Lang) => { try { return n.toLocaleString(l === 'fr' ? 'fr-FR' : 'en-US'); } catch { return String(n); } };
/** Distance lisible, en mètres au-dessous du kilomètre. */
export const dist = (km: number, l: Lang) => (km < 1 ? `${Math.max(10, Math.round(km * 100) * 10)}\u00a0m` : `${num(km < 10 ? Math.round(km * 10) / 10 : Math.round(km), l)}\u00a0km`);
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
