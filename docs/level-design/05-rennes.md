# Chapitre 5 : La Traque des Rennes

Document de level design. Fichier cible : `levels/05-rennes/index.html` (page autonome, Canvas 2D, aucune dépendance). Durée cible : **6 à 8 minutes** (première partie).

## 1. Résumé, objectif, victoire

Le Père Fouettard a ouvert l'enclos : les neuf rennes se sont éparpillés dans la forêt enneigée. Le Père Noël, vu de dessus (style Zelda 1992 / Pokémon), parcourt la forêt, lit les panneaux et interroge les lutins pour savoir où chercher, puis résout une petite énigme par renne (25 à 45 s chacune) pour l'attraper et le ramener à l'enclos du village, au sud.

- **Objectif** : 9 rennes *livrés* à l'enclos (zone `ENCLOS`, voir la carte).
- **Victoire** : au 9e renne livré, écran de victoire (section 7).
- **Pas de défaite** : aucun game over, aucune perte de vie, aucun chrono qui expire. Les erreurs (mauvaise plaque, compliment raté, charge de Furie) sont toujours sans pénalité autre que quelques secondes perdues. Le chrono ne sert qu'aux étoiles.
- Progression sauvegardée (section 5) : on peut quitter et reprendre.

## 2. Déplacement, caméra, contrôles

| Paramètre | Valeur |
|---|---|
| Taille de tuile | **32 px** (monde de 80 x 56 tuiles = 2560 x 1792 px) |
| Vitesse de marche | **5,0 tuiles/s** (160 px/s) |
| Sprint | **7,5 tuiles/s**, jauge d'endurance de 2,5 s ; se recharge en 3 s (en 1,5 s à l'arrêt) ; relancer le sprint exige jauge >= 30 % |
| Boîte de collision du joueur | 20 x 20 px centrée sur les pieds (0,625 tuile) ; collisions par axe (X puis Y), glissement le long des murs |
| Neige profonde `,` | vitesse x 0,55 (sprint compris), traces de pas qui persistent 3 s, bruit de pas étouffé |
| Glace `~` | la vitesse tend vers la vitesse voulue avec `v += (cible - v) * (1 - exp(-1.2 * dt))` : environ 2,5 tuiles de glissade à l'arrêt ; sprint autorisé ; son de glisse |
| Trou d'eau `O`, sapin, rocher, falaise, clôture, mur | solides |
| Sol d'enclos `_`, chemin, grotte `g`, brouillard `f` | marchables, vitesse normale |
| Diagonales | vecteur normalisé (pas de vitesse diagonale accrue) |

**Caméra** : centrée sur le joueur, lissage `cam += (cible - cam) * (1 - exp(-8 * dt))`, bornée aux limites de la carte. Échelle d'affichage `s = clamp(min(innerWidth / (22*32), innerHeight / (13*32)), 1, 3)`, `imageSmoothingEnabled = false`, canvas redimensionné au `resize` (devicePixelRatio pris en compte).

**Contrôles** (touches lues par `e.code`) :

| Action | Clavier | Manette | Tactile |
|---|---|---|---|
| Se déplacer | ZQSD, WASD, flèches | stick gauche / croix | joystick virtuel à gauche |
| Action (parler, lire, prendre, interagir) | E, Espace, Entrée | A (bouton 0) | bouton A à droite |
| Sprint | Maj | B (bouton 1) ou gâchette | bouton B |
| Siffler (envoyer les rennes à l'enclos) | F | X (bouton 2) | bouton « Siffler » |
| Carte / boussole | Tab ou C (Tab : `preventDefault`) | Y (bouton 3) | bouton « Carte » |
| Pause (reprendre / retour au hub / aide) | Échap ou P | Start (bouton 9) | bouton ☰ en haut à droite |
| Muet | M (géré par `core.js`) | | |

Zone morte du stick : 0,25. Le joueur est « à portée » d'un objet/PNJ quand le centre de sa boîte est à moins de **1,4 tuile** ; une bulle `[E]` (ou `[A]` sur manette, « Toucher » sur tactile) s'affiche au-dessus de l'objet ciblé le plus proche. Le joueur fait face à la dernière direction (4 directions + marche à 2 images).

## 3. Carte de la forêt

Dimensions : **80 colonnes x 56 lignes** (tuiles 0 à 79 en x, 0 à 55 en y ; la ligne 0 est en haut). Coordonnées notées `(x,y)`. La carte ci-dessous est la **source de vérité** : le développeur l'embarque telle quelle en tableau de chaînes (`const MAP = [...]`).

### 3.1 Légende

| Car. | Sens | Marchable | Remarque |
|---|---|---|---|
| `.` | neige normale | oui | |
| `,` | neige profonde | oui | x 0,55 |
| `~` | glace du lac | oui | glissante |
| `_` | sol damé (village, chemin, intérieur de l'enclos) | oui | |
| `f` | brouillard du nord | oui | rendu spécial (3.4) |
| `g` | sol de la grotte | oui | obscur (3.4) |
| `G` | portail de l'enclos | oui | |
| `^ > v <` | plaques de danse de Danseur | oui | se déclenchent à l'entrée |
| `#` | forêt dense (sapins serrés) | non | |
| `T` | sapin isolé | non | |
| `R` | rocher / pilier | non | les piliers de la grotte comptent pour Furie |
| `O` | trou dans la glace | non | |
| `L` | falaise (colline) | non | |
| `X` | mur de la grotte | non | |
| `=` | clôture | non | |
| `B` | mur de cabane de lutin | non | |
| `P` | panneau (lisible depuis une tuile voisine) | non | tableau 3.3 |
| `E` | lutin PNJ (parle depuis une tuile voisine) | non | tableau 3.3 |
| `N` | bonhomme de neige | non | fournit la carotte |
| `d` | sapin à boule rouge (leurre de Rodolphe) | non | |
| `S` | départ du joueur (tuile `.` dessous) | oui | |
| `1` à `9` | position initiale des rennes (tuile `.` ou `f` dessous) | oui | 1 Tornade, 2 Danseur, 3 Furie, 4 Fringant, 5 Comète, 6 Cupidon, 7 Éclair, 8 Tonnerre, 9 Rodolphe |
| `l` | lanterne (objet à ramasser) | oui | |
| `b` | cloche à grelots (objet à ramasser) | oui | |

Les bords (2 tuiles) sont des sapins `#`. À l'exécution, les marqueurs `S`, `1`-`9`, `l`, `b` sont remplacés par la tuile `.` (ou `f`) après lecture ; `^ > v <` restent des plaques ; `N`, `P`, `E`, `d` restent des solides.

### 3.2 Carte

```
################################################################################
################################################################################
###..##.##..###..#ffffTffffTffffffTffffffffffTffffTfffTfffffTTf###########.#####
##..............#.ffffffffffffffffffffTffffffffffTfffffffffffff###.########T####
###.T..........#.#fffffTffffTffffTffffffffTfffffffdffffffffffff#######.#########
##..T..........#..fffffffffffTdfffffTfffffTfffffffTfffffTffffff###.#############
###T..5....T...###fTffffTffffffTffffffTTfffffffffffffTffTffffff###########.#####
##........T....###fffffffffffffffffffTfffTff9ffffffffffTffTffff#############.###
###.............##TffTffTfffffffffffffffffff..ffffffffffffffTff.####.####.######
##...T...........#TffffffffffTffffffdTffTfTfffffTffffffffffffff#####..###.######
###.............##ffffffffTffffffffffTffffffffffffffffdffffffff#################
##..............#.ffffffffTTfffffffffTfffffffffffffffffffffffTf#.#.#############
###.#.##......#...fffffffffTffTfffffTfffdfffffffffffffffffffTff#.##.#######.####
###....#..#.......ffffffTTffTfffffffffTfffff.TffffTffTffffTffTf#######..#####.##
##.XXXXXXXXXXXXXXXX...P...........T.................T..................,,,....##
##.XXXXXXXXXXXXXXXX.............###.#.P.####..#######....LLLLLLLLLLLLLLLLLLL..##
##.XXgggggggggggggX.............#####...####..#######....LL....,,,.....,,,.L..##
##.XXgggggg3ggggggXX....T......T############..#######,,,,LL...7,,,.....8...L..##
##.XXggRgggggggRggXX............########...#..#######,,,,LL................L..##
##.XXgggggggggggggXX............########.6....#######,,.TLLLLLLLLLLLLLLLL,,L..##
##.XXggggggRggggggXX............####.###......#######....LLLLLLLLLLLLLLLL,,L,.##
##.XXgggggggggggggXXT,,,........############..#######....LLLLLLLLLLLLLLLL,,L,.##
##.XXgggRgggggRgggXX,,,,........###...........#######...TLL,,,,,,,,,,,,,,,,L..##
##.XXgggggggggggggXX..T,..,.T...###..T...T....#######....LL,,,T,,TT,,,T,,,,L..##
##.XXgggggggggggggXX...,T,,...P.###..################....LL,,LLLLLLLLLLLLLLL..##
##.XXXXXXXXggXXXXXXX...........,###..########.#######....LL,,LLLLLLLLLLLLLLL..##
##.XXXXXXXXggXXXXXXX....T.......###T.################..T,LL,,LLLLLLLLLLLLLLL..##
##.XXXXXXXXggXXXXXXXTT..........###.......########.##....LL,,,,,,,,,,,,T,,,L..##
#####.....,,,T,,T.T,T.T,,T......###.......#########.#....LL,,,,,,,,T,,,,,,,L..##
###.###...,,,,.,,,,,,,,,,......T########,.#####.#####....LLLLLLLLL,,LLLLLLLL..##
##.##.#T....TT~~~~~~~~~~,,P.T...##T####..T#######.###..E,,....................##
##.####...,~~~~O~~~~~~~~~~~............TTT......T.......,,,,,.................##
#######.T,~~~~~~~~~~~~~~O~~~,,..,T....._..T...................................##
####..#.,~~~O~~~~OOOOO~~~~~~~,..,T.....__....T...,T,...........T...T..TT......##
##...#.,~~~~~~~~~O,..O~~~~~~~~,b...T..T__.TT.........,,T......................##
##..##,,~~~~~~~~~~.4.O~~~~~O~~,....T...__........T..T,,T.T..P..,,,,...........##
###..##,~O~~~R~~~O...O~R~~~~~~,.....T..__....................,,,,,,.......T...##
##.##.N,~~~~~~~~~OOOOO~~~~~~~~,.......T__....................,,,,,,..T........##
##.##.#.,~~~~~~~R~~~~~~~~O~~~T....,....__P.....T.............T.....T..........##
###...#T,,~~~~O~~~~~~~~~~~~~,,...,,....__............T..T.....................##
###.#.#...R~~~~~~~~~~~O~~~~,,..E.,.....__................T.....,,,^,.,,,T.....##
#######,....,,~~~~~~~~~~,,.,,.........,__,..........T..........,,,,,.,T,......##
######,,.......,,,,,,,,...............,__,....T.,,,,,......T...<,,2,.>.....,,.##
##......T...................T........P____......,,,,,.........................##
##......T...........T..........l......_S__E.....,,,,,.T...........v...........##
##...........,,...R.......BBBB.....,,,____......,,BBBB...T.....,,.T...........##
##..=====....,,....T..P...BBBB.....,,,____.T.....TBBBB,,,.............T.......##
##..=...,,,,R,,.....T....TBBBB....=====GG=====..TTBBBB,,,.....................##
##..=...,,T,,.1...............,,,,=__________=..............T.................##
##..=........................T,BBB=__________=BBB.......##################T##.##
##..=..T......T.R............,,BBB=__________=BBB.......####.##.####..##########
##..=====..R..T..,,,,......T...BBB=__________=BBB..T....#####.######.###.#######
##...............,,,,.............=__________=..........#####.##.#.######.######
##..#.##.#...#...#.###.##.##.#....============.##...######.#####################
################################################################################
################################################################################
```

### 3.3 Zones, panneaux et lutins

Les secteurs de la carte/boussole sont une grille de **8 x 7 secteurs de 10 x 8 tuiles** (secteur `(i,j)` = tuiles `x` de `10i` à `10i+9`, `y` de `8j` à `8j+7`).

| Zone | Rectangle (x0,y0)-(x1,y1) | Contenu |
|---|---|---|
| Village et enclos (`ENCLOS` = intérieur `_` du rectangle (35,48)-(44,52), portail en (39,47)-(40,47)) | (24,43)-(54,53) | départ, lanterne, 4 cabanes, lutin E1 |
| Clairière sud-ouest | (4,43)-(23,52) | Tornade, enclos de fortune (5,47)-(8,50) |
| Lac gelé | (6,28)-(33,43) | Fringant (île), cloche, bonhomme de neige (6,37) |
| Grotte | (3,14)-(19,27), entrée (11,27)-(12,25) | Furie |
| Bois de sapins central | (32,15)-(52,30) | Cupidon (nook (40,18)-(42,20)) |
| Colline de l'est | (57,15)-(75,29), 3 terrasses | Éclair et Tonnerre au sommet |
| Clairière sud-est | (58,36)-(74,48) | Danseur et ses 4 plaques |
| Clairière nord-ouest | (3,3)-(14,11) | Comète (au bout de la piste) |
| Brouillard du nord | (18,2)-(62,13) | Rodolphe, 5 leurres |

**Panneaux** (tuile `P` ; lecture par Action depuis une tuile voisine ; affiche une bulle de texte, ajoute un point « ? » sur la carte au secteur concerné) :

| Id | (x,y) | Texte |
|---|---|---|
| P1 | (37,43) | « Village du Pôle. Enclos : ici. Rennes trouvés : ramenez-les ! Sentiers : lac et grotte à l'ouest, colline à l'est, bois et brouillard au nord. » |
| P2 | (41,38) | « Sud-est : une clairière où quatre dalles chantent. Quelqu'un y danse chaque nuit. » (Danseur) |
| P3 | (26,30) | « Grotte de l'ouest. Danger : mauvaise humeur. Prévoyez une lanterne. » (Furie) |
| P4 | (60,35) | « Attention : bêtes jumelles au sommet de la colline. Elles n'écoutent qu'un grelot. » (Éclair et Tonnerre) |
| P5 | (30,24) | « Petits coeurs dans les sapins... suivez-les à travers le bois. » (Cupidon) |
| P6 | (38,15) | « Nord : le brouillard est épais. On n'y voit même pas son nez... sauf un. » (Rodolphe) |
| P7 | (22,14) | « Des empreintes de sabots mènent vers le nord-ouest. Ne vous trompez pas de piste ! » (Comète) |
| P8 | (22,46) | « Quelqu'un tourne en rond par ici, très vite. Rabattez-le vers l'enclos de fortune. » (Tornade) |

**Lutins** (tuile `E` ; dialogue de 2 à 3 lignes, le dernier message se répète ; chacun ajoute un « ? » sur la carte) :

| Id | (x,y) | Dialogue |
|---|---|---|
| E1 (Pipo) | (42,44) | « Ho ho... enfin, c'est moi qui le dis d'habitude ! Le Père Fouettard a ouvert l'enclos. Il manque neuf rennes ! Ramène-les et siffle (F) pour qu'ils rentrent seuls. J'ai laissé ma lanterne contre la cabane, prends-la : elle aide dans le noir et le brouillard. » |
| E2 (Grelot) | (31,40) | « Au bord du lac, Fringant se mire dans la glace, sur son île. Il adore les compliments. Passe par l'ouest, en ligne droite, la glace te portera. J'ai aussi vu des grelots briller sur la rive. » (Fringant, cloche) |
| E3 (Frimas) | (55,30) | « Cupidon a le coeur tendre et l'estomac vide : une carotte, et il te suit n'importe où. Le bonhomme de neige à l'ouest du lac n'a pas l'air d'y tenir tant que ça. » (carotte, Cupidon) |

L'ordre de visite est libre.

### 3.4 Rendu de la carte et ambiances

- **Sol** : neige `#f5f7fb` avec petit motif de bruit fixe (pixels `#e3e9f4`) ; neige profonde plus bleutée `#cfdcee` avec petites bosses ; glace `#bfe3f0` avec reflets blancs diagonaux ; sol damé `#d9c8ae` ; sol de grotte `#4a4458`.
- **Sapins** : triangle superposé vert sapin `#1f7a4d` (ombre `#155a38`) avec neige blanche sur chaque étage ; la forêt dense `#` est dessinée comme un tapis de sapins ; les sapins passent **devant** le joueur quand il est dessous (tri par `y`).
- **Falaises** : bloc `#8a9bb0` avec bande de neige au sommet. Murs de grotte : `#2c2838`. Cabanes : murs bois `#8a5a3b`, toit rouge `#d7263d` enneigé.
- **Brouillard (`f`)** : dessiné après le monde sur un canvas hors écran de la taille de la vue : remplissage `rgba(220,230,245,0.93)` puis effacement par dégradé radial autour du joueur, **rayon de visibilité 3,5 tuiles (6 avec la lanterne)** ; le nez de Rodolphe et les boules des leurres sont dessinés par-dessus (ils percent le brouillard). En dehors des tuiles `f`, aucun brouillard ; la transition est lissée sur 3 tuiles.
- **Grotte (`g`/`X`)** : même technique en sombre `rgba(8,6,16,0.94)`, rayon de visibilité 3,5 tuiles (6 avec la lanterne), halo orangé `#f4c95d` si lanterne.
- **Ambiance** : nuit bleue légère `rgba(13,27,46,0.18)` sur tout le monde, flocons au premier plan (`NM.snow({count: 80, z: 1})` ou équivalent interne), lueur dorée des fenêtres du village.

## 4. Les rennes

Règle commune : un renne est **attrapé** quand son énigme est résolue ; il passe alors en état `SUIT` (section 5), un jingle `NM.sfx.jingle()` retentit, la réplique de capture s'affiche en bulle (2,5 s) et le compteur HUD « en file » augmente. Distance de contact = **1,0 tuile** entre centres. Toutes les durées ci-dessous sont des cibles de 25 à 45 s hors trajet. Aucun renne ne peut être bloqué : s'il se retrouve coincé dans un solide, il est replacé à sa position initiale.

### 4.1 Tornade (1) : le coureur

- **Position** (14,48), clairière sud-ouest. Au repos : trottine en cercle de rayon 3 tuiles autour de (14,48) à 3 t/s.
- **Comportement** : si le joueur est à moins de **8 tuiles**, il fuit à **5,4 t/s** (joueur : 5 marche, 7,5 sprint). Choix de direction toutes les 0,15 s parmi 16 directions : maximiser `distance au joueur dans 0,5 s + 0,3 x longueur de course libre`, rejeter les directions bloquées.
- **Endurance** : après 4,0 s de course cumulée, il **halète** 2,5 s (immobile, bouffées de vapeur, sprite penché), puis reprend (endurance rechargée en 2 s à l'arrêt). Après 90 s sans capture, le halètement dure 5 s.
- **Pour l'attraper** : le **toucher** (contact < 1 tuile) quand il halète, ou quand il est *coincé* (aucune direction ne l'éloigne : par exemple au fond de l'enclos de fortune (5,47)-(8,50), ouvert à l'est). Astuce : arriver par l'est pour le rabattre vers l'ouest, sprinter quand il s'essouffle.
- **Répliques** : en fuite « Wouhouuu ! Attrape-moi si tu peux ! » ; essoufflé « Haa... haa... un point de côté... » ; capture « D'accord, d'accord, j'ai assez fait de tours ! ».
- **Indice** : panneau P8 ; en approchant, bruit de sabots rapides et nuage de neige.

### 4.2 Danseur (2) : le mini Simon

- **Position** (66,42), clairière sud-est, au centre de 4 plaques à 3 tuiles : `^` (66,40), `>` (69,42), `v` (66,44), `<` (63,42).
- **Interaction** : Action près de Danseur lance le défi. Il danse la séquence en sautant sur chaque plaque (0,6 s par pas, plaque qui s'illumine, note `NM.sfx.tone` : `^` 523 Hz, `>` 659 Hz, `v` 784 Hz, `<` 880 Hz, onde triangle). Le joueur la reproduit en **entrant sur chaque plaque** (transition hors plaque vers plaque).
- **Manches fixes** : 1) `^ > v` (3 pas) ; 2) `< ^ > ^` (4 pas) ; 3) `v < ^ > <` (5 pas). Entre deux manches : fanfare courte (`NM.sfx.ok()`) et Danseur rejoue la suivante après 1,2 s.
- **Erreur** : `NM.sfx.ko()`, plaques qui clignotent en rouge, la manche **recommence** (Danseur rejoue la même séquence), aucune pénalité. Action près de Danseur : rejoue la séquence en cours. Pendant la démonstration le joueur est libre de bouger mais les plaques sont inactives.
- **Répliques** : début « Suis mon rythme, Père Noël ! » ; erreur « Oups, un faux pas ! On reprend. » ; capture « Quel sens du rythme ! Je danse avec toi jusqu'au pôle. »
- **Indice** : panneau P2 ; musique de boîte à musique audible à moins de 12 tuiles.

### 4.3 Furie (3) : la tête brûlée

- **Position** (11,17), grotte de l'ouest. Cinq piliers `R` en (7,18), (15,18), (11,20), (8,22), (14,22). La grotte est sombre (rayon de vue 3,5 tuiles, 6 avec la lanterne).
- **Comportement** : quand le joueur est à moins de 9 tuiles, Furie **charge** par cycles : (a) *annonce* 0,9 s (elle gratte le sol, vapeur rouge, cri `NM.sfx.noise`), la direction se verrouille à la fin de l'annonce vers la position du joueur à cet instant ; (b) *charge* en ligne droite à **11 t/s** jusqu'à la première tuile solide ; (c) à l'impact (mur ou pilier) elle est **étourdie 3,5 s** (étoiles qui tournent) ; (d) pause 1,2 s puis nouveau cycle.
- **Pour l'attraper** : provoquer **3 impacts** (compteur affiché par 3 étoiles au-dessus d'elle). Au 3e, elle se calme, s'assoit ; Action pour lui faire un câlin : capture. Si le joueur est touché par la charge, il est repoussé de 2 tuiles, sans autre effet (le cycle de Furie continue).
- **Répliques** : à l'annonce « GRRRR ! » ; à l'étourdissement « Aïe... mes bois... » ; calmée « Bon... je me suis un peu emportée. » ; capture « Pardon, Père Noël. C'était la faute du Fouettard. »
- **Indice** : panneau P3 ; grognements audibles à moins de 10 tuiles de l'entrée.

### 4.4 Fringant (4) : le vaniteux

- **Position** (19,35), sur une île de glace (tuiles (18,34)-(20,36)) entourée de trous `O`. La seule entrée est la brèche **(17,35)** : il faut glisser depuis l'ouest le long de la ligne y = 35 (largeur d'une tuile : la glace aide à garder le cap).
- **Interaction** : Action près de lui lance **3 compliments**. Un anneau doré rétrécit en 1,2 s autour de lui ; appuyer sur Action quand l'anneau est dans la zone verte (+-0,25 s autour de la fin) réussit le compliment ; un échec relance l'anneau (« Hum, tu peux mieux faire. »), sans limite d'essais.
- **Compliments** : « Quelle ramure magnifique ! » ; « Votre pelage brille comme la neige ! » ; « Un vrai prince de la forêt ! ». Capture : « Bon, d'accord. Mais je passe devant. ».
- **Indice** : lutin E2 ; son de glissade et reflet scintillant visible depuis la rive.

### 4.5 Comète (5) : la piste

- **Position** (6,6), clairière nord-ouest, au bout d'une piste d'empreintes de sabots.
- **Piste principale** (points de passage, en tuiles, reliés par segments ; une empreinte tous les 2 tuiles, alternées gauche/droite) : (36,42), (34,40), (33,38), (32,36), (31,32), (30,28), (28,25), (27,22), (25,19), (22,16), (19,13), (15,10), (11,8), (7,6). Elle commence près de P1 sous le village (une première empreinte brille 2 s au contact du joueur à moins de 4 tuiles).
- **Fausses pistes** : (27,22) -> (25,23) -> (23,25) -> (21,26), où gît une chaussette de lutin (« La chaussette de Pipo ! ») ; (19,13) -> (20,11) -> (22,9), où gît un nid vide (« Un nid... vide. »). Les empreintes de la fausse piste sont plus petites (1 pixel de moins).
- **Visibilité** : une empreinte apparaît quand le joueur est à moins de **4 tuiles** (fondu 0,4 s) et reste visible à 50 % ensuite (mémorisée dans la sauvegarde).
- **Capture** : Comète est farouche. Si le joueur **sprinte à moins de 5 tuiles**, elle bondit vers (11,4) puis (12,10) (2 bonds max). À moins de 1,4 tuile et au pas : Action = capture.
- **Répliques** : bond « Chuuut ! Pas si vite ! » ; capture « Tu m'as suivie à la trace. Bravo ! ».
- **Indice** : P7 ; petites étincelles qui flottent près des vraies empreintes.

### 4.6 Cupidon (6) : le gourmand

- **Position** (41,19), dans une niche (40,18)-(42,20) au bout d'un couloir tortueux du bois central : entrée sud (40,31), puis (40,27), (35,27), (35,22), (44,22), (44,19), (41,19). Un second couloir part de (44,22) vers le nord et débouche sur le brouillard (44,13).
- **Objet requis** : la **carotte**, prise sur le bonhomme de neige `N` (6,37) (Action depuis une tuile voisine : « Tu retires le nez du bonhomme de neige. Il fait la moue. » ; le bonhomme perd sa carotte, un trait de bois remplace le nez). La carotte entre dans l'inventaire HUD.
- **Interaction** : sans carotte, Action donne « Cupidon fait la tête, le ventre vide. » avec des coeurs gris. Avec la carotte : Action la lui tend, animation de croquage de 2 s (`NM.sfx.ok()` x 3 croc), des coeurs roses jaillissent, capture. La carotte est consommée.
- **Répliques** : « J'ai le coeur gros... et surtout faim. » ; capture « Croc ! Tu as le coeur sur la main, Père Noël. ».
- **Indice** : P5, E3 ; de petits coeurs roses flottent dans le bois près du couloir (visibles à moins de 8 tuiles).

### 4.7 Éclair (7) et Tonnerre (8) : les jumeaux

- **Position** : Éclair (62,17), Tonnerre (71,17), sur le plateau du sommet de la colline (tuiles (59,16)-(74,18)). Accès par trois terrasses en neige profonde : entrée (66,29)-(67,29), terrasse (59,27)-(74,28), rampe (59,24)-(60,26), terrasse (59,22)-(74,23), rampe (73,19)-(74,21), sommet. Falaises `L` autour.
- **Objet requis** : la **cloche** `b` (31,34) sur la rive est du lac (Action pour ramasser : « Un grelot tinte doucement. »).
- **Interaction** : sans cloche, Action près de l'un des deux : « Ils ne bougent pas, ils attendent un son familier. » (Éclair : « On ne se sépare jamais. » ; Tonnerre : « Même pas sans notre cloche. »). Avec la cloche, Action à moins de 7 tuiles de l'un des deux **sonne la cloche** : les deux se calment **8 s** (immobiles, oreilles dressées, barre de temps au-dessus d'eux). Il faut **toucher les deux** pendant ces 8 s (chacun marqué d'un cercle doré une fois touché).
- **Échec** : si les 8 s expirent sans que les deux soient touchés, la marque disparaît (« Ne me laisse pas ! »), ils se rapprochent l'un de l'autre au centre (66,17) ; on peut resonner la cloche après 3 s. Aucune pénalité.
- **Réussite** : les deux deviennent suiveurs d'un coup (comptent pour 2 dans la file, qui peut donc contenir exceptionnellement jusqu'à 4 rennes) ; ils avancent toujours côte à côte.
- **Répliques** : capture « On vient ensemble, sinon on ne vient pas ! ».
- **Indice** : P4, E2 (cloche) ; coups de tonnerre étouffés et petits éclairs visibles depuis le bas de la colline.

### 4.8 Rodolphe (9) : le nez rouge dans le brouillard

- **Position de départ** (44,7). Il se déplace lentement (1,6 t/s) en boucle entre les points (44,7), (32,7), (52,6), (48,11), (40,10) avec 3 s de pause à chacun (chemin A* sur les tuiles `f` marchables).
- **Visibilité** : le brouillard du nord limite la vue à **3,5 tuiles (6 avec la lanterne)**. Le **nez de Rodolphe** est un halo rouge `#d7263d` (rayon 12 px, pulsation 1 Hz) visible à travers le brouillard de n'importe où dans la zone `f`. Cinq **leurres** (boules rouges sur les sapins `d` en (50,4), (30,5), (36,9), (54,10), (40,12)) brillent aussi à travers le brouillard mais **sans pulsation** et sans son.
- **Son** : toutes les 3 s, Rodolphe fait « pouet » (deux tons 660 Hz puis 880 Hz, 0,12 s chacun), pan stéréo selon la direction et volume selon la distance (`StereoPannerNode` si disponible).
- **Pour l'attraper** : s'approcher du halo qui pulse (< 1,4 tuile), Action. Action sur un leurre : « Ce n'est qu'une boule de Noël accrochée par un lutin farceur. »
- **Répliques** : « Mon nez brille plus fort que ta lanterne ! » ; capture « Enfin quelqu'un de lumineux pour guider le traîneau ! ».
- **Indice** : P6.

### 4.9 Tableau récapitulatif

| # | Renne | Départ (x,y) | Objet requis | Zone | Estimation |
|---|---|---|---|---|---|
| 1 | Tornade | (14,48) | aucun | clairière SO | 35 s |
| 2 | Danseur | (66,42) | aucun | clairière SE | 40 s |
| 3 | Furie | (11,17) | lanterne conseillée | grotte | 45 s |
| 4 | Fringant | (19,35) | aucun | lac gelé | 30 s |
| 5 | Comète | (6,6) | aucun | clairière NO | 45 s |
| 6 | Cupidon | (41,19) | carotte | bois central | 30 s |
| 7 | Éclair | (62,17) | cloche | colline | 40 s (avec 8) |
| 8 | Tonnerre | (71,17) | cloche | colline | (avec 7) |
| 9 | Rodolphe | (44,7) | lanterne conseillée | brouillard | 40 s |

Temps total estimé : 5 min de résolution (dont trajets locaux) + 2 à 3 min de trajets entre zones = **7 à 8 min** en première partie ; 4 à 5 min pour un joueur qui connaît la carte.

## 5. Suivi, livraison, carte, HUD

**Suivi en file** : un renne attrapé passe à l'état `SUIT`. Le joueur enregistre sa position toutes les 0,1 s dans un tampon ; le renne k (k = 1, 2, 3...) occupe la position du tampon à `k x 0,5 s` en arrière. La file contient **3 rennes au maximum** (4 si on vient de capturer Éclair et Tonnerre en dernière position). Si un 4e renne est attrapé alors que la file est pleine, **le plus ancien rentre seul** à l'enclos.

**Rentrer seul (siffler)** : touche F (ou bouton) : tous les rennes en file quittent la file et rejoignent l'enclos par un chemin A* (grille de la carte) vers l'intérieur de l'enclos, à **6 t/s**, en ignorant le joueur ; ils s'arrêtent à une case libre de `ENCLOS`. Un renne qui rentre seul est comptabilisé comme **livré** à son arrivée. Le sifflet joue un son (`tone(1400 -> 700, glissé)`).

**Livraison à pied** : quand le joueur entre dans `ENCLOS` avec des rennes en file, ils sont immédiatement livrés (ils trottent vers des cases libres de l'enclos). Chaque livraison : `NM.sfx.bell()`, texte flottant « +1 renne », compteur HUD mis à jour. Les rennes livrés restent dans l'enclos (animations d'attente : tête qui bouge, souffle).

**Carte / boussole** (Tab ou C) :
- **Mini-boussole permanente** (HUD, coin haut gauche, rayon 28 px) : l'aiguille pointe vers le **secteur non exploré le plus proche** qui contient au moins une tuile marchable ; elle disparaît quand tout est exploré (ou après 9 rennes). Elle ne révèle jamais la position des rennes.
- **Exploration** : chaque tuile à moins de **7 tuiles** (cercle) du joueur est marquée explorée (tableau de bits 80 x 56 sauvegardé).
- **Carte plein écran** : réduite à 3 px par tuile (240 x 168 px, zoom x2 ou x3 selon la fenêtre) : zones explorées en couleurs du terrain, non explorées en bleu nuit `#0d1b2e`, grille des secteurs en trait fin, position du joueur (point rouge qui clignote), enclos (icône de maison), rennes **livrés** (têtes brunes sur l'enclos), points « ? » dorés posés par les panneaux et lutins lus (au centre du secteur de la zone concernée), objets en inventaire (icônes en bas). Le jeu est en pause sur la carte ; Tab/C ou Échap la ferme.

**HUD** (Canvas ou DOM par-dessus) :
- haut droite : « Rennes : x/9 » (livrés) et « +n en file » ; chrono `m:ss` (démarre au premier mouvement, en pause pendant pause/carte/dialogues longs) ;
- haut gauche : boussole, jauge d'endurance fine sous elle (visible seulement si < 100 %) ;
- bas gauche : inventaire (lanterne, cloche, carotte) ;
- bas centre : bulles de dialogue (texte à 40 car/s, Action pour passer), en police `Nunito` 18 px dans un cadre bois `#8a5a3b`/neige ; la bulle ne bloque pas le mouvement des lutins mais fige le joueur.

**Sauvegarde** : toutes les 10 s et à chaque événement (capture, livraison, objet) : `NM.save({ c5: { delivered: [ids], following: [ids], items: [...], explored: base64, t: secondes, snowmanNose: bool } })`. À l'ouverture, si `c5` existe et le chapitre n'est pas terminé : proposer « Reprendre » / « Recommencer ». Après la victoire, `c5` est supprimé (`NM.save({ c5: null })`).

## 6. Sons, direction artistique, textes

**Sons** (WebAudio via `NM.sfx`, tous coupés par M) :

| Événement | Son |
|---|---|
| Pas dans la neige | `noise(0.05, 900, 0.04)` toutes les 0,28 s (0,4 s en neige profonde, plus grave) |
| Glace | `tone(1800, 0.2, 0.03, 'sine', 0, 0.5)` à l'entrée sur la glace |
| Ramasser un objet / lire un panneau | `NM.sfx.click()` / `NM.sfx.ok()` |
| Cloche sonnée | `NM.sfx.bell(1320)` + `bell(1760)` décalée de 0,12 s |
| Capture d'un renne | `NM.sfx.jingle()` |
| Livraison | `NM.sfx.bell()` |
| Erreur (Danseur, compliment) | `NM.sfx.ko()` |
| Sifflet | glissé 1400 -> 700 Hz, 0,35 s |
| Charge de Furie | bruit grave 0,4 s puis `tone(110, 0.3, 0.15, 'square')` à l'impact |
| Pouet de Rodolphe | 660 Hz puis 880 Hz, 0,12 s chacun, triangle |
| Victoire | `NM.victory` appelle déjà `NM.sfx.fanfare()` |

Une petite musique d'ambiance est facultative : boucle de 4 notes de célesta (`tone`, sinus, volume 0,03, toutes les 1,5 s), pentatonique, arrêtée à la pause.

**Palette** (GDD) : nuit `#0d1b2e`, rouge `#d7263d`, vert sapin `#1f7a4d`, or `#f4c95d`, neige `#f5f7fb`, bois `#8a5a3b`. Textes d'interface en `Nunito`, titres en `Mountains of Christmas`.

**Dessin des personnages en Canvas** (formes simples, 4 directions via miroir/variantes, 2 images de marche par oscillation de +-1 px) :
- **Père Noël** (24 x 28 px) : corps rouge `#d7263d` (rect arrondi), ceinture noire avec boucle or, bonnet rouge à pompon blanc, barbe blanche (ellipse), visage rose, bottes noires.
- **Renne standard** (28 x 24 px) : corps brun `#8a5a3b` (ellipse), 4 pattes (rects), tête (cercle) avec museau plus clair, bois (deux « Y » `#5a3a22`), queue blanche. Chaque renne a une **marque distincte** : Tornade traînées de vitesse blanches ; Danseur noeud papillon or ; Furie sourcils rouges et vapeur ; Fringant collier or et crinière lisse ; Comète queue d'étincelles or ; Cupidon petites ailes blanches et coeur ; Éclair éclair jaune sur le flanc ; Tonnerre nuage gris sur le flanc ; Rodolphe **nez rouge** `#d7263d` avec halo.
- **Lutins** : corps vert `#1f7a4d`, chapeau pointu rouge, oreilles pointues.
- **Bonhomme de neige** : 3 cercles blancs, chapeau noir, nez carotte orange `#f28c28`, bras en brindilles.
- **Panneau** : poteau bois avec planche et flèche.

**Textes narratifs** :
- Briefing d'entrée (écran avant le jeu) : « Le Père Fouettard a ouvert l'enclos pendant ton sommeil ! Les neuf rennes se sont dispersés dans la forêt. Retrouve-les, un par un, et ramène-les avant le départ. »
- À mi-parcours (5 rennes livrés) : « Plus que quatre ! Le traîneau commence à avoir de la gueule. »
- Dernier renne livré : « Les neuf rennes sont de retour ! Le traîneau peut décoller. »
- Texte de victoire : titre « Les neuf rennes sont là ! », corps « Tornade, Danseur, Furie, Fringant, Comète, Cupidon, Éclair, Tonnerre et Rodolphe attendent devant le traîneau. En route pour la tournée ! ».

## 7. Intégration NM, étoiles, debug

- Page `levels/05-rennes/index.html`, chargement de `../../shared/noel.css` et `../../shared/core.js`.
- Victoire : `NM.victory('05-rennes', { score, stars, temps }, { title: 'Les neuf rennes sont là !', body: ... })` où `temps` est en secondes (entier), `score = 3600 + max(0, 600 - temps) * 5 + round(pourcentageExploré) * 10` et `stars` selon le temps : **3 étoiles si temps <= 420 s (7:00)**, **2 si <= 600 s (10:00)**, **1 sinon**. L'écran de victoire affiche étoiles, temps, % exploré. Les boutons « Continuer » et « Retour au hub » sont ceux de `NM.victory`.
- Pause (Échap) : « Reprendre », « Aide (contrôles) », « Retour au hub » (`NM.goHub()`), toujours disponible, y compris sur tactile (bouton ☰).
- **Debug** (`?debug=1`) : `NM.debugButton(...)` affiche « Terminer le niveau (debug) » (`#nm-debug-finish`) qui marque les 9 rennes livrés et appelle la victoire avec le chrono courant. Ajouter l'objet de test `window.NM5` (uniquement si `NM.debug`) : `NM5.state()` renvoie `{ delivered: n, following: n, items: [...], pos: {x,y}, t }` ; `NM5.teleport(x,y)` (en tuiles) ; `NM5.give('lanterne'|'cloche'|'carotte')` ; `NM5.catch(id)` (1 à 9) capture directement ; `NM5.whistle()` ; `NM5.finish()`.

## 8. Critères d'acceptation

1. La page charge sans erreur console, sans requête réseau hors Google Fonts, et `NM` est défini.
2. La carte embarquée fait 56 lignes de 80 caractères ; toutes les tuiles marquantes (S, 1-9, l, b) sont lues puis remplacées par du sol.
3. Le joueur apparaît en (39,44) ; la marche vaut 5,0 t/s (+-5 %), le sprint 7,5 t/s ; la neige profonde ralentit à 0,55 ; la glace fait glisser ; un sapin, un rocher, un trou, une clôture bloquent.
4. La caméra suit le joueur, est bornée à la carte, et le jeu reste fluide (60 i/s) à 800 x 500 comme à 1920 x 1080.
5. Chacun des 9 rennes peut être attrapé en suivant sa règle (4.1 à 4.8) ; aucun renne ne reste bloqué ; aucune étape n'impose de recommencer le chapitre.
6. Tornade halète après 4 s de course et peut alors être touchée ; Danseur n'accepte que les séquences exactes et rejoue la même séquence après erreur ; Furie doit heurter un solide 3 fois ; Fringant exige 3 compliments réussis et n'est atteignable que par la brèche (17,35) ; Comète n'apparaît qu'au bout de la piste principale ; Cupidon refuse sans carotte ; la cloche est nécessaire pour Éclair et Tonnerre ; le nez de Rodolphe pulse et les leurres non.
7. Les rennes attrapés suivent en file (max 3, hors cas des jumeaux) ; F les renvoie seuls à l'enclos ; entrer dans l'enclos les livre ; le HUD affiche « Rennes : x/9 » et le chrono.
8. La carte (Tab/C) affiche les zones explorées, les « ? » des indices lus et l'enclos ; la boussole pointe un secteur non exploré.
9. Au 9e renne livré, l'écran de victoire s'affiche et `NM.load().done['05-rennes']` contient `score`, `stars`, `temps` ; `stars` vaut 3 si temps <= 420 s, 2 si <= 600 s, 1 sinon.
10. Clavier (ZQSD, WASD, flèches), manette (stick, A, B, X, Y, Start) et tactile (joystick + boutons) permettent tout ; Échap/Start mène au retour au hub.
11. Avec `?debug=1`, le bouton « Terminer le niveau (debug) » termine le chapitre immédiatement et `window.NM5` est disponible ; sans `?debug=1`, ni l'un ni l'autre.
12. Le son est coupé par M et la préférence persiste ; toutes les chaînes affichées sont en français.
13. Recharger la page en cours de partie propose de reprendre avec les rennes livrés, objets et zones explorées conservés.

## 9. Vérification de la carte

Script de vérification exécuté hors dépôt (`/tmp/rn/gen.py`) : toutes les lignes ont **80 caractères** (56 lignes) ; BFS à 4 voisins depuis `S` (39,44) sur les tuiles marchables (`. , ~ _ f g ^ > v < G S l b` et marqueurs de rennes) : 2695 tuiles atteignables ; les 9 rennes, la lanterne, la cloche, les 4 plaques, tous les points des pistes de Comète (principale et fausses) sont atteignables ; les panneaux P1 à P8, les lutins E1 à E3, le bonhomme de neige et les 5 leurres ont au moins une tuile voisine atteignable. **Résultat : aucun point inatteignable.** Contre-test : en bouchant la brèche (17,35), l'île de Fringant devient inatteignable (c'est voulu).

## 10. Révision v2 (retour de la commanditaire : moins de pancartes, plus de level design)

**Pancartes** : sur 8 panneaux, 7 sont retirés (tuiles `P` remplacées par de la neige) : P1 village, P2 clairière, P4 colline, P5 coeurs, P6 brouillard, P7 empreintes, P8 Tornade. Reste **un seul panneau**, déplacé à l'entrée de la zone dangereuse : `P3`, à la bouche de la grotte (12,28) : « Grotte. Il y fait noir, et quelqu'un y est de mauvaise humeur. »

**Les lutins portent l'information** (textes resserrés) : Pipo (départ) donne les quatre directions (lac et grotte à l'ouest, colline à l'est, brouillard au nord), « écoute bien : ils font du bruit », le sifflet (touche du périphérique actif) et la lanterne ; Grelot : Fringant, l'île, la glace, les grelots sur la rive ; Frimas : la carotte de Cupidon, le bonhomme de neige, les jumeaux de la colline et leur grelot (deux « ? » posés sur la carte).

**Lisibilité par le décor** : six pistes de sabots, sans chemin tracé au sol, mènent vers le nord (Cupidon, brouillard), la grotte, la clairière de Danseur, la colline, le lac et le sud-ouest (Tornade) ; des traces de sabots, de plus en plus nettes, mènent vers la bête au bout de chaque piste ; la piste de Comète est visible de plus loin et scintille ; la lanterne a un halo qui pulse et éclaire aussi le brouillard ; les rennes ont un cri spatialisé (stéréo, plus fort à l'approche) : Tornade (ébrouement), Fringant (hennissement aigu), Comète (tintement), Cupidon (roucoulement), jumeaux (grelot), en plus de la boîte à musique de Danseur, du grondement de Furie et du « pouet » de Rodolphe. Textes supprimés : bulles « Oups… », « Hum, tu peux mieux faire », « GRRRR ! », « Cupidon fait la tête », dialogue des jumeaux sans cloche, explications de la lanterne.

**Carte** : seuls changements : 7 `P` -> neige, 1 `P` déplacé en (12,28), et une zone secrète au nord-est (couloir (63..67,8) puis (67,7..6), clairière x 67..77 / y 3..6, cabane `BBBB` en x 71..74 / y 3..5). Vérification BFS (4 voisins) : 2742 tuiles atteignables ; les 9 rennes, lanterne, cloche, plaques, lutins, bonhomme de neige, leurres, panneau, clairière secrète et coffre (72,6) sont atteignables. La boussole ignore le coin nord-est (x >= 63, y <= 13).

**Objectifs secrets** (`secrets.json`, `NM.findSecret('05-rennes', ...)`) : `pas-de-course` « Marcheuse » (finir sans jamais sprinter ; mémorisé dans la sauvegarde) ; `planque` « Planque du Fouettard » (la cabane cachée du nord-est : couloir semé de traces de bottes noires dans le brouillard, fumée au-dessus des arbres ; fouiller le colis (72,6)) ; `nez` « Le nez retrouvé » (rendre la carotte au bonhomme de neige, qui la reprend) ; `attelage` « Attelage complet » (entrer dans l'enclos avec 4 rennes à la fois : deux seuls + les jumeaux pris en dernier). Rien n'est annoncé avant la découverte ; le mode `?debug=1` (`NM5.finish`) n'attribue aucun secret.

**Contrôles** : manette complète (stick/croix, A action, B sprint, X siffler, Y carte et B pour la fermer, Start pause ; fenêtres NM : croix, A, B) ; clic souris sur le jeu = action ; l'aide, le briefing, les invites `[E]`/`[A]`, la carte et les paroles de Pipo affichent les touches du dernier périphérique utilisé.

**Paramètres** : bouton « Paramètres » dans la pause (`NM.openSettings`), Échap/Start ferme d'abord les paramètres ; volumes via `NM.sfx` ; taille de texte appliquée au HUD ; animations réduites coupent la neige décorative ; vibrations (`NM.rumble`) à la capture, la livraison, les chocs de Furie, la cloche, la victoire. Difficulté : facile / normal / difficile -> vitesse de Tornade (0,8 / 1 / 1,15), de Furie (300 / 352 / 400 px/s) et de Rodolphe (40 / 51,2 / 64 px/s), fenêtre des compliments de Fringant (±0,36 / 0,25 / 0,17 s), durée de calme des jumeaux (11 / 8 / 6 s), rythme de Danseur (0,8 / 0,6 / 0,45 s par pas).
