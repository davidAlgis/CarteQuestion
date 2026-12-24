# CarteQuestion

Quiz de géographie sur carte : drapeaux, capitales, pays, fleuves, devises, villes, France, États-Unis, Liban, Japon, régions des États et un Grand mélange à composer. Français et anglais, hors ligne.

## Contenu du dépôt
Seuls les fichiers écrits à la main sont versionnés. Cartes, données, images, sons, polices, APK et page web se recréent avec les commandes ci-dessous.

| Dossier | Rôle |
|---|---|
| `app/src` | le jeu (React Native, Expo, MapLibre) |
| `app/modules/son` | petit module Android pour les sons |
| `app/outils` | images, polices, tables et page web unique |
| `app/tests` | tests du jeu |
| `donnees` | scripts qui téléchargent et préparent les données |
| `Couleurs.md` | palette de départ |

## Reconstruire
Il faut Node.js 22, et une connexion pour la première étape (environ 300 Mo de sources).
```bash
cd app
npm ci
npm run donnees      # télécharge les sources, recrée données, images, sons et polices
npm test
npm run typecheck
npm run build:web    # -> livrables/CarteQuestion.html, un seul fichier hors ligne
```
Android (JDK 17 et SDK Android) :
```bash
npx expo prebuild -p android --no-install
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a   # armeabi-v7a pour les appareils 32 bits
```
L'APK est dans `app/android/app/build/outputs/apk/release/`, signé avec une clé de test : parfait pour l'installer soi-même, pas pour le Play Store.
Sous Windows, le `ninja` du SDK (`cmake/3.22.1`) refuse les chemins de plus de 260 caractères : le remplacer par une version récente ou garder un chemin court.

iOS : le code est prêt mais n'a jamais été compilé. Sur un Mac avec Xcode : `npx expo run:ios`.

Les données viennent de services vivants (Wikidata, INSEE, Ville de Paris…) : une reconstruction peut différer légèrement de la précédente. Pour tout rafraîchir, supprimer `donnees/dl`, `donnees/fr`, `donnees/ne` et `donnees/cache-*.json`.

## Règles
| Niveau | Questions | Lieux |
|---|---|---|
| Facile | 10 | 80 % de lieux connus, 20 % de moyens |
| Normal | 25 | 35 % connus, 45 % moyens, 20 % rares |
| Difficile | 50 | 10 % connus, 35 % moyens, 55 % rares |
| Souveraineté (mode Pays seulement) | 36 | lieux contestés ou non reconnus |
| Arcade | jusqu'à 3 erreurs | des plus connus aux plus rares, un peu plus durs à chaque question ; 20 points affichés au départ, 100 à la 40e question |

20 secondes par question. Une première touche met le lieu en surbrillance, une seconde sur le même lieu, ou le bouton « Valider », donne la réponse ; à la fin du temps, le lieu en surbrillance compte comme réponse.
Chaque mode se joue sur une seule carte : on choisit le mode, puis le niveau.
Le bouton pause arrête le chrono et cache la carte.
Chaque lieu trouvé entre dans la collection du mode, même si la partie est abandonnée. Le menu affiche la part de lieux trouvés, et « Ma collection » les montre sur la carte. Les lieux contestés n'en font pas partie.
Une partie privilégie les lieux jamais posés, puis ceux posés il y a longtemps ; les lieux ratés reviennent, mais pas dès la partie suivante quand le mode a assez de lieux. Elle évite de concentrer les questions sur un continent ou un pays.
Chaque niveau donne une médaille selon le meilleur score : bronze à 50 %, argent à 75 %, or à 90 %.
Le score d'un niveau est le nombre de bonnes réponses. Les points, comptés à part, font le record en Arcade et dans le Grand mélange : 100 par bonne réponse, selon la rareté (×1 à ×3) et la rapidité (×0,5 à ×1).
Une erreur proche rapporte des points : la moitié pour un voisin ou un lieu tout près, un quart pour un lieu pas trop loin. Les distances dépendent de la carte (`app/src/logic/proximity.ts`). Elle reste une erreur, y compris en Arcade.
Le Grand mélange se compose en cochant les modes voulus, puis se joue en quiz de 10 questions ou en Arcade. Les modes du Liban et du Japon sont décochés au départ. En Arcade, les modes difficiles entrent peu à peu et les lieux contestés n'arrivent pas avant la 25e question (`app/src/logic/run.ts`).
Chaque partie se partage par un lien, avant ou après avoir joué. Il contient la graine, les questions et le score (`app/src/logic/share-code.ts`) : tout le monde a les mêmes questions et les mêmes cartes, sans serveur. Chacun joue quand il veut ; ouvrir le lien reçu en retour compare les deux scores. Une partie partagée ne donne ni record ni médaille.

Après une partie partagée, « Rejouer » lance la manche suivante, la même pour tous ceux qui ont le lien : elle se calcule à partir de la graine, qui porte le numéro de manche, sans rien échanger (`nextRound` dans `app/src/logic/run.ts`). Tous les joueurs doivent avoir la 1.9.0 ou plus récent.
Un lien n'est lisible que par une version du jeu ayant les mêmes lieux : l'adresse de la page web est dans `app/src/share.ts` et `app/src/share.web.ts`.
Les repères (routes, rivières, lacs) s'activent dans le menu ou pendant la pause. Le mode Fleuves n'affiche pas les rivières ; à Paris, les repères sont la Seine et le plan des rues. Les petites cartes ont un fond plus détaillé, tiré d'OpenStreetMap (`donnees/10-local.mjs`) : forêts, zones bâties, rail et routes secondaires en Alsace, parcs, bois, rail et grands axes à Paris. Le Liban a le même fond que l'Alsace (`donnees/11-liban.mjs`).
La notoriété vient des consultations de Wikipédia (QRank), tempérées par la population pour les pays et les villes, par la longueur pour les fleuves.

## Choix à connaître
- Pays : les 193 membres de l'ONU, le Vatican et la Palestine. Kosovo et Taïwan sont dans « Souveraineté ».
- Frontières : version française de Natural Earth (Crimée en Ukraine), Sahara occidental séparé, Golan en Syrie.
- France regroupe sept sous-modes. Pour une question d'outre-mer, la carte s'y déplace :
  - Départements : les 101, outre-mer compris.
  - Préfectures (101), et préfectures avec sous-préfectures (chefs-lieux d'arrondissement).
  - Villes de plus de 10 000 habitants, population communale INSEE, outre-mer compris (départements et régions seulement).
  - Villes d'Alsace : les 239 communes d'au moins 1 500 habitants, triées par notoriété.
  - Rues de Paris : les 400 voies les plus consultées sur Wikipédia. Longueurs officielles de la Ville.
  - Métro de Paris : toutes les stations du réseau, ligne 18 comprise. Les correspondances comptent dans la notoriété.
- États-Unis regroupe les États (avec Washington) et 261 villes : capitales d'État et villes d'au moins 75 000 habitants présentes dans Natural Earth.
- Liban regroupe les 26 districts (Beyrouth compris) et 161 villes choisies à la main dans `donnees/11-liban.mjs`.
- Japon regroupe les 47 préfectures et 258 villes : Tokyo, chefs-lieux, villes d'au moins 100 000 habitants et quelques villes très consultées. Les noms s'écrivent sans voyelles longues (Kochi, Hokkaido), absentes de la police des titres.
- Sur ces cartes, les questions et les points voisins sont choisis pour ne pas se chevaucher au départ ; au plus 100 lieux sont affichés (sauf Préfectures).
- Régions des États : États américains (et Washington), allemands et australiens, provinces canadiennes, 13 régions et 96 départements de métropole, régions anglaises et italiennes, 17 communautés espagnoles. La carte se place sur le pays de la question.
- Les textes des lieux contestés sont dans `donnees/contestes.mjs`, les régions dans `donnees/regions.mjs`.

## Sources
Natural Earth (domaine public), communes et populations geo.api.gouv.fr (IGN/INSEE, Licence Ouverte), voies et arrondissements de la Ville de Paris (ODbL), stations et tracés Île-de-France Mobilités (Licence Mobilités), Seine, Liban et fonds détaillés © contributeurs OpenStreetMap (ODbL), Wikidata et QRank (CC0), flag-icons (MIT), world-countries (ODbL), Wikimedia Commons (drapeaux non reconnus), MapLibre (BSD), polices Fredoka et Nunito (OFL).
