# CarteQuestion

Quiz de géographie sur carte : drapeaux, capitales, pays, fleuves, devises, villes, France, États américains et un grand mélange d'États et de régions. Français et anglais, hors ligne.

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
Il faut Node.js 22, et une connexion pour la première étape (environ 250 Mo de sources).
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
| Facile | 10 | les plus connus |
| Normal | 25 | on creuse un peu |
| Difficile | jusqu'à 50 | tous, en favorisant les plus rares |
| Souveraineté | tous | 36 lieux contestés ou non reconnus |

20 secondes par question. Une première touche met le lieu en surbrillance, une seconde sur le même lieu valide ; un lieu choisi mais non validé à la fin du temps compte comme une erreur.
Les pastilles (3/90) comptent les difficultés terminées, quel que soit le score.
Le score est le nombre de bonnes réponses. Un bonus séparé tient compte de la rareté (×1 à ×3) et de la rapidité (×0,5 à ×1).
La notoriété vient des consultations de Wikipédia (QRank), tempérées par la population pour les pays.
Un niveau est grisé s'il compte moins de 3 lieux (par exemple les fleuves des Caraïbes).

## Choix à connaître
- Pays : les 193 membres de l'ONU, le Vatican et la Palestine. Kosovo et Taïwan sont dans « Souveraineté ».
- Frontières : version française de Natural Earth (Crimée en Ukraine), Sahara occidental séparé, Golan en Syrie.
- France regroupe sept sous-modes, qui mènent directement au choix du niveau (pas de sous-régions ni de Souveraineté). Pour une question d'outre-mer, la carte s'y déplace :
  - Départements : les 101, outre-mer compris.
  - Préfectures (101), et préfectures avec sous-préfectures (chefs-lieux d'arrondissement).
  - Villes de plus de 10 000 habitants, population communale INSEE, outre-mer compris (départements et régions seulement).
  - Villes d'Alsace : les 239 communes d'au moins 1 500 habitants, triées par notoriété.
  - Rues de Paris : les 400 voies les plus consultées sur Wikipédia. Longueurs officielles de la Ville.
  - Métro de Paris : toutes les stations du réseau, ligne 18 comprise. Les correspondances comptent dans la notoriété.
- Sur ces cartes, les questions et les points voisins sont choisis pour ne pas se chevaucher au départ ; au plus 100 lieux sont affichés (sauf Préfectures).
- Grand mélange : États américains (et Washington), allemands et australiens, provinces canadiennes, 13 régions et 96 départements de métropole, régions anglaises et italiennes, 17 communautés espagnoles. La carte se place sur le pays de la question.
- Les textes des lieux contestés sont dans `donnees/contestes.mjs`, les régions dans `donnees/regions.mjs`.

## Sources
Natural Earth (domaine public), communes et populations geo.api.gouv.fr (IGN/INSEE, Licence Ouverte), voies et arrondissements de la Ville de Paris (ODbL), stations et tracés Île-de-France Mobilités (Licence Mobilités), Seine © contributeurs OpenStreetMap (ODbL), Wikidata et QRank (CC0), flag-icons (MIT), world-countries (ODbL), Wikimedia Commons (drapeaux non reconnus), MapLibre (BSD), polices Fredoka et Nunito (OFL).
