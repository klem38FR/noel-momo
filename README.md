# Noël Momo

Un jeu de Noël pour Momo, dans le navigateur, en français. Sept chapitres, 45 minutes à 1 heure de jeu, et des objectifs secrets pour viser le 100 %.

La veille de Noël, le Père Fouettard défie le Père Noël au tennis. Ensuite, il faut réparer ses sabotages : récupérer les cadeaux dans l'atelier, les emballer, ouvrir le coffre qui contient la liste des enfants sages, et retrouver les neuf rennes. Il faut aussi repousser les lutins rebelles du Père Fouettard dans une bataille de boules de neige. Pour finir, on part en traîneau au-dessus de la ville pour lancer les cadeaux dans les cheminées.

| # | Chapitre | Gameplay |
|---|---|---|
| 1 | Le Défi du Père Fouettard | Tennis, un set au premier à 2 jeux (inspiré de *Balle de Break*) |
| 2 | L'Atelier sens dessus dessous | Plateformer 2D, 4 niveaux, 24 cadeaux, 1 niveau caché |
| 3 | Le Grand Emballage | Picross, 7 grilles + 1 bonus, toutes à solution unique |
| 4 | Le Coffre du Lutin Archiviste | Quiz de jeux vidéo à 4 paliers, des jeux Steam d'aujourd'hui aux classiques rétro, avec réponses sourcées |
| 5 | La Traque des Rennes | Exploration en vue de dessus, 9 rennes à capturer, chacun à sa manière |
| 6 | La Bataille de Boules de Neige | FPS familial en 3 niveaux enneigés contre les lutins rebelles (inspiré de *Soleil Rouge*) |
| 7 | La Tournée | Simulateur de vol de nuit en traîneau sur 2 quartiers, cadeaux à lancer dans les cheminées (inspiré de *Ciel Libre*) |

## Jouer

Le jeu se compose de pages statiques, sans build ni dépendance.

- **En ligne (GitHub Pages)** : dans les *Settings* du dépôt, ouvrir *Pages*, puis choisir *Source : Deploy from a branch*, *Branch : main* et le dossier */ (root)*. Le jeu est alors disponible à `https://klem38fr.github.io/noel-momo/`.
- **En local** : depuis la racine du dépôt, lancer `python3 -m http.server 8000`, puis ouvrir `http://localhost:8000`. Un serveur est nécessaire, car certains chapitres chargent leurs données avec `fetch`.

Contrôles : tout le jeu se joue au **clavier + souris** (AZERTY ou QWERTY) ou entièrement à la **manette** (A valider, B retour, Start pause). Toute manette reconnue par le navigateur convient : **Paramètres › Manette** permet de la tester et, si ses boutons sont mélangés, de la configurer (disposition mémorisée par modèle). Le tactile est disponible sur la plupart des chapitres. La touche **M** coupe le son et **Échap** met en pause. La progression est enregistrée dans le navigateur.

**Paramètres** (hub et pause de chaque chapitre) : volumes général, musique et effets ; sensibilité et inversion de la visée ; vibrations ; aide à la visée ; difficulté (facile, normale, difficile) ; taille du texte, animations réduites, contraste.

**Objectifs secrets** : chaque chapitre cache 4 à 6 objectifs (tout ramasser, ne rien rater, un passage caché, un exploit…). L'histoire se termine sans eux. L'écran « Objectifs secrets » du hub affiche un indice pour chacun et le pourcentage de complétion.

## Organisation du dépôt

```
index.html, hub/          hub : écran titre, carte, narration, options, crédits
levels/NN-nom/            un chapitre par dossier (page autonome)
shared/                   socle commun : core.js (API NM), noel.css, models.js, music.js (musique de Noël)
assets/models/            modèles 3D exportés depuis Blender (JSON triangles colorés)
tools/blender/            script Blender qui génère les modèles
tools/model-viewer.html   visionneuse WebGL des modèles
docs/GDD.md               document de conception
docs/level-design/        level design de chaque chapitre (équipe de designers)
reference/                jeux d'origine : Balle de Break, Ciel Libre
tests/smoke.js            test de fumée Playwright (hub + chapitres)
```

## Modèles 3D

`tools/blender/build_models.py` construit les 17 modèles low-poly (traîneau, renne, Rodolphe, Père Noël, Père Fouettard, 3 maisons, immeuble, église, sapins, cadeau, lampadaire, 3 montagnes) et les exporte dans `assets/models/`. Il s'exécute dans Blender 5.x (Scripting, puis Exécuter) ou avec `blender --background --python tools/blender/build_models.py -- <dossier_sortie>`.

![Modèles](docs/images/modeles-blender.png)

![Montagnes](docs/images/montagnes-blender.png)

## Personnaliser

- Les textes qui s'adressent à Momo se trouvent dans `hub/scenes.js` (bloc `MOMO`) et dans `levels/07-tournee/game.js` (constante `TEXTS`).
- Les questions du quiz se trouvent dans `levels/04-quiz/questions.json`, au même format que `docs/level-design/04-quiz-questions.json`. La vérification de chaque réponse est consignée dans `docs/level-design/04-quiz-verification.md`.
- Les crédits (hub et fin de La Tournée) se trouvent dans `shared/credits.js`.
- La liste des enfants sages (chapitre 4) se trouve en tête du script de `levels/04-quiz/index.html` : `NAMES` (tous les noms), `NB_SAGES` (nombre tiré au sort) et `PAS_TOI` (remarques pour le nom rayé).
- Les notes de service, affiches et répliques du back-office (chapitre 2) se trouvent dans `levels/02-atelier/backoffice.js`.
- À chaque mise en ligne, changer le suffixe `?v=...` des scripts et styles dans les pages HTML : les navigateurs rechargent alors les nouveaux fichiers.
- Le mode test : ajouter `?debug=1` à l'URL d'un chapitre affiche un bouton « Terminer le niveau ». `levels/02-atelier/index.html?debug=1&level=backoffice` ouvre directement le niveau caché.

## Musique

Le hub et les chapitres 1 à 6 jouent *Jingle Bells* (James Lord Pierpont, 1857, domaine public) dans des arrangements originaux entièrement synthétisés : voir `shared/music.js`. Les paroles françaises de « Vive le vent » sont protégées par le droit d'auteur : elles ne sont pas utilisées, la musique est instrumentale.

Le réglage **Style de Jingle Bells** (Paramètres) propose *Auto*, *Cloches*, *8-bits*, *Rock énergique*, *Jazz*, *Boîte à musique* et *Disco*. En *Auto*, chaque chapitre a son style :

| Hub | 1 Tennis | 2 Atelier | 3 Emballage | 4 Quiz | 5 Rennes | 6 Bataille |
|---|---|---|---|---|---|---|
| Cloches | Disco | 8-bits | Boîte à musique | Jazz | Cloches | Rock |

Cette répartition se change dans la table `PAR_CHAPITRE` de `shared/music.js`. Le back-office du chapitre 2 impose sa propre version. Le chapitre 7 garde sa propre musique. Le volume de la musique se règle dans les Paramètres, et la touche M coupe tout le son.
