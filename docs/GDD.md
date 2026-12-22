# Noël Momo - Game Design Document

## Vision

Un jeu web d'ambiance Noël, en français, jouable dans un navigateur (clavier + souris, manette, tactile quand c'est raisonnable). Durée cible : **40 minutes à 1 heure** pour une première partie complète. Ton : chaleureux, drôle, familial ; difficulté progressive mais jamais punitive (pas de game over définitif : on recommence le niveau, on garde sa progression).

## Histoire

**Momo est la joueuse** : le jeu lui est dédié et s'adresse directement à elle (au féminin) dans le hub, les interludes et la fin. Elle aide le Père Noël et l'incarne dans les chapitres. La « Maison de Momo » du chapitre 6 est sa maison.

La veille de Noël, le **Père Fouettard** débarque au Pôle Nord, jaloux. Il défie le **Père Noël** au tennis : s'il gagne, Noël est annulé. Le Père Noël l'emporte... mais le mauvais perdant a eu le temps de tout saboter :

- il a éparpillé les cadeaux dans l'atelier ;
- les cadeaux récupérés ne sont pas emballés ;
- il a caché la **liste des enfants sages** derrière le coffre-fort du Lutin Archiviste, protégé par un quiz de jeux vidéo ;
- il a ouvert l'enclos des **rennes**, qui se sont dispersés dans la forêt.

Une fois tout réparé, le Père Noël s'envole avec son traîneau et lance les cadeaux dans les cheminées de la ville endormie.

## Structure et budget de temps

| # | Chapitre | Dossier | Gameplay | Base technique | Durée cible |
|---|---|---|---|---|---|
| 1 | Le Défi du Père Fouettard | `levels/01-tennis/` | Tennis (1 set, premier à 2 jeux) | `reference/balle-de-break.html` | 4-6 min |
| 2 | L'Atelier sens dessus dessous | `levels/02-atelier/` | Plateformer 2D, collecte de cadeaux | Canvas 2D, nouveau | 8-10 min |
| 3 | Le Grand Emballage | `levels/03-emballage/` | Picross (nonogrammes) | DOM ou Canvas, nouveau | 7-9 min |
| 4 | Le Coffre du Lutin Archiviste | `levels/04-quiz/` | Quiz jeux vidéo (4 paliers) | DOM, nouveau | 6-8 min |
| 5 | La Traque des Rennes | `levels/05-rennes/` | Exploration top-down dans la forêt enneigée | Canvas 2D, nouveau | 6-8 min |
| 6 | La Bataille de Boules de Neige | `levels/06-bataille/` | FPS : 3 niveaux enneigés contre les lutins du Père Fouettard, boules de neige | `reference/soleil-rouge.html` (inspiration), moteur WebGL maison | 8-10 min |
| 7 | La Tournée | `levels/07-tournee/` | Simulateur de vol du traîneau (2 quartiers), lancer de cadeaux dans les cheminées | `reference/ciel-libre.html` + modèles Blender | 6-8 min |

Total visé : environ 40 à 50 minutes.

Le hub (`index.html`) raconte l'histoire, affiche la carte de progression et lance les chapitres dans l'ordre. Un chapitre terminé débloque le suivant ; on peut rejouer les chapitres déjà débloqués.

## Direction artistique

- Palette commune (voir `shared/noel.css`) : nuit bleu profond `#0d1b2e`, rouge Noël `#d7263d`, vert sapin `#1f7a4d`, or `#f4c95d`, neige `#f5f7fb`, bois `#8a5a3b`.
- Typographies : `Mountains of Christmas` (titres) et `Nunito` (texte), via Google Fonts, avec repli système.
- Personnages récurrents : Père Noël (rouge et blanc), Père Fouettard (manteau noir et brun, barbe noire, fouet de brindilles), lutins (vert), rennes (brun, Rodolphe au nez rouge).
- Les 9 rennes (noms français) : Tornade, Danseur, Furie, Fringant, Comète, Cupidon, Éclair, Tonnerre et Rodolphe.
- Neige qui tombe en surimpression sur les écrans de menu (`NM.snow()`).

## Conventions techniques (obligatoires pour chaque chapitre)

- Chaque chapitre est **une page autonome** `levels/NN-nom/index.html` (HTML + CSS + JS dans le fichier, ou fichiers locaux à côté). Aucun build, aucune dépendance npm, aucun CDN en dehors de Google Fonts.
- Chaque page charge `../../shared/noel.css` et `../../shared/core.js`, qui exposent l'objet global `NM`.
- À la fin du chapitre réussi : `NM.complete('NN-nom', { score, stars, temps })` puis bouton « Continuer » qui appelle `NM.goHub()`.
- Un bouton/touche « Retour au hub » est toujours disponible (pause).
- Texte du jeu **en français**. Touches lues par `e.code` (fonctionne en AZERTY et QWERTY) ; afficher les deux libellés quand c'est utile (ZQSD / WASD).
- Manette prise en charge via l'API Gamepad quand le gameplay s'y prête.
- Le son est synthétisé avec WebAudio (`NM.sfx.*`), coupable avec la touche M ; préférence enregistrée.
- Sauvegarde dans `localStorage` sous la clé `noel-momo-v1` uniquement via `NM.save` / `NM.load`, entourée de try/catch.
- Mode test : `?debug=1` dans l'URL affiche un bouton « Terminer le niveau » pour les tests automatisés.
- Le jeu doit tourner à 60 i/s sur un portable moyen, et s'adapter à toute taille de fenêtre.

## Modèles 3D

Les modèles du chapitre 6 sont générés par des scripts Blender (`tools/blender/`) et exportés au format JSON maison `assets/models/<nom>.json` :

```json
{ "name": "traineau", "vertexCount": 1234, "stride": 9,
  "layout": "x y z nx ny nz r g b (float32, little-endian)",
  "bounds": { "min": [..], "max": [..] },
  "data": "<base64 d'un Float32Array>" }
```

Ce format correspond directement au tampon de sommets de `ciel-libre.html` (position, normale, couleur, triangles à facettes).

### Modèles produits (Blender 5.3, `tools/blender/build_models.py`)

`traineau`, `renne`, `rodolphe`, `pere-noel`, `maison-a`, `maison-b`, `maison-c`, `immeuble`, `eglise`, `sapin`, `sapin-geant`, `cadeau`, `lampadaire`.

- Repère du jeu : +Y en haut, l'avant du modèle regarde -Z, unité = mètre, origine au sol.
- `data` : triangles normaux. `glow` (facultatif) : second tampon de triangles lumineux (fenêtres, lanternes, étoile, nez de Rodolphe) à dessiner avec une émission forte (`uEmit` ≈ 1).
- `anchors` : points locaux utiles. `cheminee` = centre de la bouche de cheminée des bâtiments ; `siege`, `attelage`, `lancer` pour le traîneau ; `harnais` pour les rennes.
- Aperçu : `tools/model-viewer.html` (servir le dépôt en HTTP local), capture dans `docs/images/modeles-blender.png`.


## Conventions ajoutées (v2)

### Objectifs secrets (100 %)

On peut finir l'histoire en « any% » ; le 100 % demande de terminer les 7 chapitres ET de trouver tous les objectifs secrets.

- Chaque chapitre déclare 3 à 5 objectifs secrets dans `levels/<id>/secrets.json` : `[{ "id": "sucres", "titre": "Gourmande", "indice": "Il ne doit rester aucun sucre d'orge." }]`. Le hub affiche « ??? » + l'indice tant que le secret n'est pas trouvé, puis le titre.
- Les secrets ne sont jamais annoncés en jeu avant d'être trouvés (pas de liste, pas de compteur dans le chapitre) : ils récompensent l'exploration, la maîtrise ou la curiosité (tout ramasser, ne rien rater, un passage caché, un exploit, un clin d'œil).
- Dès qu'un secret est accompli : `NM.findSecret('<id>', '<secretId>', '<titre>')` (sauvegarde immédiate, notification, une seule fois). Un secret peut être validé même si le chapitre n'est pas fini.
- `NM.completion()` renvoie `{ pct, got, tot, per }` pour le hub.

### Paramètres personnalisables

`NM.settings()` renvoie : `volGeneral`, `volMusique`, `volEffets`, `styleMusique` (`auto` ou un style de `NM_MUSIC.styles()`), `sensibilite` (0,3 à 2,5), `inverserY`, `vibration`, `difficulte` (`facile` | `normal` | `difficile`), `aideVisee`, `texte`, `mouvement`, `contraste`. L'événement `nm:settings` est émis à chaque changement. `NM.openSettings(onClose)` ouvre la fenêtre commune (souris, clavier, manette).

- Chaque chapitre propose un bouton « Paramètres » dans sa pause, applique la sensibilité / l'inversion à sa visée, la difficulté à son équilibrage, et route ses sons vers `NM.sfx._g` (effets) et `NM.sfx._mus` (musique) ou applique `volGeneral × volEffets` / `volGeneral × volMusique` à son propre contexte audio.
- Vibrations : `NM.rumble(force, ms)` (respecte le paramètre).

### Contrôles obligatoires

Tout le jeu (hub, menus, pauses, chapitres, fins de chapitre) doit être jouable entièrement **au clavier + souris** ET **entièrement à la manette** (mapping standard : A valider, B retour, Start pause, croix/stick gauche naviguer). Les fenêtres `NM.modal` / `NM.openSettings` sont déjà navigables à la manette par le socle. Le texte d'aide affiche les touches du périphérique utilisé en dernier.

### Design intuitif

Le level design doit guider la joueuse (lumière, composition, chemins, sons) plutôt que des pancartes ou des textes d'aide en surnombre.
