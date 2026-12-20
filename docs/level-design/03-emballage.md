# Chapitre 3 : Le Grand Emballage (level design)

Fichiers liés : `docs/level-design/03-emballage-grilles.json` (données chargées telles quelles), page cible `levels/03-emballage/index.html`.
Durée cible : 7 à 9 minutes (joueur moyen), 7 grilles obligatoires + 1 bonus.

## 1. Pitch et déroulé

Le Père Noël a récupéré les cadeaux à l'atelier, mais le Père Fouettard les a laissés nus. Le Lutin Emballeur (vert, bonnet à grelot, parle beaucoup) pose chaque jouet sur l'établi : il est caché sous un voile de cases. Le joueur résout le picross, le dessin du jouet se révèle en couleurs, puis une animation l'emballe (papier + ruban). Le cadeau emballé part sur le tas à droite de l'écran (compteur visuel de N cadeaux). Après la 7e grille : victoire. La 8e grille (Rodolphe, 12x12) est un bonus proposé sur l'écran de fin, qui ne bloque jamais la progression.

Courbe (temps moyen estimé, animation incluse) :

| # | Grille | Taille | Rôle | Temps visé |
|---|---|---|---|---|
| 1 | Étoile dorée | 5x5 | tutoriel (indices guidés) | 0:30 |
| 2 | Cloche de Noël | 5x5 | consolider | 0:40 |
| 3 | Sapin scintillant | 7x7 | première grille moyenne | 1:00 |
| 4 | Canne en sucre d'orge | 8x8 | lignes creuses, diagonale | 1:15 |
| 5 | Bonhomme de neige | 8x8 | grandes lignes pleines | 1:15 |
| 6 | Ours en peluche | 10x10 | première grande grille | 2:00 |
| 7 | Soldat de plomb | 10x10 | finale | 2:15 |
| (8) | Rodolphe | 12x12 | bonus facultatif, hors temps/étoiles | 3:30 |

Total des 7 grilles : environ 9 min au pire, 7 min pour un joueur à l'aise.

## 2. Règles et contrôles

Règle : les nombres à gauche d'une ligne (et au-dessus d'une colonne) donnent les longueurs des blocs de cases remplies consécutives, dans l'ordre, séparés par au moins une case vide.

Trois états de case : vide, remplie (carré), croix (marque « vide sûr », purement aide-mémoire).

| Entrée | Remplir | Croix | Autres |
|---|---|---|---|
| Souris | clic gauche | clic droit (menu contextuel désactivé sur la grille) | glisser pour peindre une ligne : le premier clic fixe l'action (remplir, effacer ou croix) et l'axe (horizontal ou vertical) est verrouillé après 1 case de déplacement |
| Clavier | Espace (ou Entrée) | X (ou `KeyX`) | flèches ou ZQSD/WASD déplacent le curseur ; maintenir Espace/X + flèche peint ; Retour arrière/Suppr efface ; H = indice ; Échap = pause |
| Tactile | bouton bascule « Carré / Croix » en bas | idem | toucher et glisser pour peindre ; zoom pincé inutile (la grille s'adapte) ; cases d'au moins 36 px ; bouton indice |
| Manette | A | B | croix directionnelle ou stick = curseur ; maintenir A/B + direction peint ; Y = indice ; Start = pause |

Toucher une case déjà remplie avec « remplir » l'efface (bascule). Une croix se pose seulement sur une case vide. Touches lues par `e.code`. Annuler : Ctrl+Z / `KeyZ` + Ctrl, et bouton « Annuler » (pile de 50 coups, un glisser = un coup).

Aides :
- Indices barrés automatiquement : un indice de ligne/colonne devient gris barré dès que la ligne contient exactement les blocs attendus (même sans croix) ; la ligne entière se grise légèrement. Cela ne dit rien sur la validité du placement.
- Vérification d'erreur : choix = vérification immédiate activée par défaut (« Lutin vigilant »). Une case remplie à tort est refusée : elle devient une croix rouge qui clignote, avec le son `NM.sfx.ko()` doux, et le Lutin lâche une phrase. Aucune pénalité de temps ni d'étoile. Justification : toutes les grilles sont résolubles par déduction pure, donc l'erreur vient d'une étourderie ; la signaler tout de suite évite de passer 2 minutes à chercher une faute dans une grille, ce qui est le principal motif d'abandon des enfants (public familial, jamais punitif). Les cases refusées sont comptées (`erreurs`) mais seulement affichées en fin de niveau. Option dans la pause : désactiver (« Mode expert »), auquel cas l'erreur n'est révélée qu'à la fin (le bouton « Vérifier » surligne les fautes, sans pénalité). Le mode est enregistré dans `NM.save({settings:{picrossStrict:true}})`.
- Bouton indice (Lutin conseiller) : 3 par grille (4 sur la grille 7, 5 sur le bonus). Il choisit la première ligne (haut en bas, puis colonnes) où une case est déductible avec l'état actuel du joueur et la remplit ou la croise de façon correcte, avec un halo doré ; si le joueur a une erreur en mode expert, l'indice la signale à la place. Chaque indice utilisé compte pour les étoiles. Compteur « Indices : 2/3 ».
- Pré-remplissage doux : au début de la grille 1 seulement, le Lutin surligne la 1re ligne pleine (5 cases) pour montrer comment faire.

## 3. Grilles

Convention : `#` rempli, `.` vide ; la grille « Couleurs » donne la lettre de palette de chaque case remplie (même forme). Ordre de jeu = ordre ci-dessous (taille croissante, bonus à la fin). Les couleurs de papier/ruban reprennent la palette du GDD.

Vérification : voir la section 4. Les 8 grilles sont uniques et résolubles par déduction ligne par ligne.

#### etoile : Étoile dorée (5x5)
Papier `#d7263d`, ruban `#f4c95d`. Palette : `y` #f4c95d.
```
..#..
#####
.###.
.#.#.
#...#
```
Couleurs :
```
..y..
yyyyy
.yyy.
.y.y.
y...y
```

#### cloche : Cloche de Noël (5x5)
Papier `#1f7a4d`, ruban `#d7263d`. Palette : `y` #f4c95d, `b` #8a5a3b.
```
..#..
.###.
.###.
#####
..#..
```
Couleurs :
```
..y..
.yyy.
.yyy.
yyyyy
..b..
```

#### sapin : Sapin scintillant (7x7)
Papier `#f5f7fb`, ruban `#1f7a4d`. Palette : `y` #f4c95d, `g` #1f7a4d, `r` #d7263d, `b` #8a5a3b.
```
...#...
..###..
.#####.
..###..
.#####.
#######
...#...
```
Couleurs :
```
...y...
..ggg..
.gggrg.
..ggg..
.grggg.
ggggggr
...b...
```

#### canne : Canne en sucre d'orge (8x8)
Papier `#1f7a4d`, ruban `#f5f7fb`. Palette : `r` #d7263d, `w` #f5f7fb.
```
..####..
.##..##.
.##..##.
.....##.
....##..
...##...
..##....
.##.....
```
Couleurs :
```
..rwrw..
.rw..rw.
.wr..wr.
.....rw.
....wr..
...rw...
..wr....
.rw.....
```

#### bonhomme : Bonhomme de neige (8x8)
Papier `#d7263d`, ruban `#f4c95d`. Palette : `w` #f5f7fb, `k` #0d1b2e, `o` #e8833a, `r` #d7263d.
```
..####..
.######.
..####..
...##...
.######.
########
########
.######.
```
Couleurs :
```
..kkkk..
.wwwwww.
..wowo..
...oo...
.wrrrrw.
wwwkwwww
wwwkwwww
.wwwwww.
```

#### ours : Ours en peluche (10x10)
Papier `#f4c95d`, ruban `#d7263d`. Palette : `n` #b07a4f, `r` #d7263d.
```
.##....##.
###....###
.########.
.########.
.##.##.##.
.########.
..######..
.########.
.##.##.##.
.###..###.
```
Couleurs :
```
.nn....nn.
nnn....nnn
.nnnnnnnn.
.nnnnnnnn.
.nn.nn.nn.
.nnnnnnnn.
..nnrrnn..
.nnnrrnnn.
.nn.nn.nn.
.nnn..nnn.
```

#### soldat : Soldat de plomb (10x10)
Papier `#1f7a4d`, ruban `#f4c95d`. Palette : `k` #0d1b2e, `r` #d7263d, `p` #f2c6a0, `y` #f4c95d, `b` #2d5fa8.
```
...####...
..######..
...####...
...####...
..######..
.########.
.##.##.##.
.########.
..##..##..
..##..##..
```
Couleurs :
```
...kkkk...
..rrrrrr..
...pppp...
...pppp...
..rrrrrr..
.rrrrrrrr.
.rr.yy.rr.
.rrrrrrrr.
..bb..bb..
..kk..kk..
```

#### rodolphe : Rodolphe, le renne au nez rouge (12x12) (bonus)
Papier `#d7263d`, ruban `#f4c95d`. Palette : `b` #8a5a3b, `r` #d7263d.
```
#..#....#...
#.##....##.#
.##.....#.#.
..###..###..
...######...
.#########..
..##.##.##..
..########..
..###..###..
...######...
....####....
.....##.....
```
Couleurs :
```
b..b....b...
b.bb....bb.b
.bb.....b.b.
..bbb..bbb..
...bbbbbb...
.bbbbbbbbb..
..bb.bb.bb..
..bbbbbbbb..
..bbb..bbb..
...bbrrbb...
....bbbb....
.....bb.....
```

## 4. Vérification des grilles (résultat)

Script : `/tmp/pic/solve.py` (hors dépôt). Pour chaque solution, les indices de lignes et de colonnes sont calculés, puis un solveur de propagation est lancé : à chaque passe, pour chaque ligne et colonne, on énumère toutes les dispositions compatibles avec les cases déjà connues et on fixe les cases communes à toutes. Aucune hypothèse, aucun backtracking. Une grille est acceptée si toutes les cases sont déterminées et égales à la solution.

Résultat : **8 grilles sur 8 acceptées** : étoile, cloche, sapin, canne, bonhomme, ours, soldat, rodolphe : 0 case indéterminée, aucune contradiction. Une grille résoluble par propagation de lignes est a fortiori unique. Deux dessins ont été retravaillés : un train a été abandonné (lignes de largeur incohérente) et Rodolphe, trop symétrique, restait ambigu ; il a reçu des bois dissemblables et une bouche, ce qui le rend résoluble.

Rappel pour le développeur : un test de non-régression est demandé (critère C1).

## 5. Écran et HUD

Mise en page (paysage ; en portrait la liste des cadeaux passe sous la grille) :
- Fond : nuit bleue `#0d1b2e` avec `NM.snow()` léger (z 0, 60 flocons), établi en bois `#8a5a3b` en bas de l'écran, lueur de guirlande.
- Centre : la grille dans un cadre « étiquette de cadeau » ; cases en carrés arrondis neige `#f5f7fb` sur fond nuit bleue claire ; remplies = or `#f4c95d` pendant la résolution (couleurs réelles révélées à la fin) ; croix = gris bleu ; curseur clavier/manette = contour rouge `#d7263d` épais. Lignes plus épaisses toutes les 5 cases (grilles 10 et 12). Indices : chiffres Nunito gras, colonnes empilées en haut, lignes alignées à droite ; l'indice barré passe en gris et est rayé ; surbrillance de la ligne et de la colonne sous le curseur. Taille des cases calculée pour tenir dans la fenêtre (min 28 px, 36 px en tactile).
- Haut gauche : titre « Le Grand Emballage » (Mountains of Christmas) et « Grille 3/7 » (HUD grille x/N, N = 7 ; le bonus affiche « Bonus »). Haut droit : chrono `m:ss` (démarre au premier coup sur la grille 1, continue entre les grilles, se met en pause avec le menu pause), compteur « Indices utilisés x » et boutons : indice, annuler, bascule Carré/Croix (tactile), pause, son (M).
- Droite : pile de cadeaux emballés (mini-icônes colorées avec leur papier). Bas gauche : bulle du Lutin Emballeur.
- Pause : « Reprendre », « Recommencer la grille » (le chrono n'est pas remis à zéro), « Mode expert on/off », « Retour au hub ». Pas de game over.

## 6. Animation d'emballage (par grille, environ 4 s, passable avec un clic)

1. (0,0-0,8 s) Les cases se colorent avec la palette du dessin, petite onde depuis le centre ; `NM.sfx.ok()` puis `NM.sfx.bell(1320)`. Le dessin pulse une fois.
2. (0,8-1,2 s) Les indices s'estompent, la grille se réduit au dessin seul au centre de la table (cases fusionnées en pixel art, bords nets, légère ombre portée).
3. (1,2-2,4 s) Le papier cadeau (couleur `papier`) glisse depuis les quatre côtés et enveloppe le dessin (rectangles qui se replient vers le centre, coins pliés) ; bruit froissé : `NM.sfx.noise(0.08, 3000, 0.1)` x 3.
4. (2,4-3,2 s) Le ruban (couleur `ruban`) se dessine en croix, un nœud se forme avec rebond ; `NM.sfx.jingle()`.
5. (3,2-4,0 s) Le cadeau est étiqueté du nom du jouet (« Ours en peluche »), puis glisse vers la pile à droite ; le compteur s'incrémente ; le Lutin commente ; la grille suivante apparaît sous un voile de neige.
Dernier cadeau : une petite fanfare puis l'écran de victoire. Prévoir `prefers-reduced-motion` : animation raccourcie à 1,5 s sans onde.

## 7. Sons (tous via `NM.sfx`)

| Événement | Son |
|---|---|
| Remplir | `NM.sfx.click()` |
| Croix | `NM.sfx.tone(520, 0.05, 0.06, 'triangle')` |
| Effacer | `NM.sfx.tone(380, 0.05, 0.05, 'triangle')` |
| Indice barré (ligne satisfaite) | `NM.sfx.tone(1320, 0.08, 0.08, 'sine')` |
| Case refusée | `NM.sfx.ko()` |
| Grille résolue | `ok()` + `bell()` puis `jingle()` (voir animation) |
| Victoire du chapitre | `NM.victory` joue `fanfare()` |
Aucune musique de fond (WebAudio synthétisé seulement) ; M coupe tout.

## 8. Textes narratifs (Lutin Emballeur, tutoiement, ton joyeux)

- Intro (avant la grille 1) : « Salut Père Noël ! Je suis le Lutin Emballeur. Le Père Fouettard a laissé tous les cadeaux tout nus ! Chaque nombre te dit combien de cases remplir d'affilée. Allez, on commence par une étoile ! »
- Tuto grille 1 : « Une ligne de 5 avec un "5" ? Tout se remplit ! », puis « Clic droit (ou X) pour marquer les cases vides. »
- Grille 2 : « Les cases du milieu sont toujours sûres quand un gros nombre prend presque toute la ligne. »
- Grille 3 : « Regarde les lignes et les colonnes en même temps : elles se complètent ! »
- Grille 4 : « Un petit coup de pouce ? Le bouton indice est là pour ça. »
- Grille 5 : « Ce bonhomme a un joli nez. Il va tenir chaud à quelqu'un. »
- Grille 6 : « Les grandes grilles, c'est comme les petites, mais avec plus de patience. »
- Grille 7 : « Dernier cadeau ! Les enfants vont adorer ! »
- Après chaque grille résolue : nom du jouet, par exemple « Une étoile dorée, emballée ! », « Une cloche de Noël, emballée ! », etc., en rotation avec « Superbe nœud ! », « Le papier te va bien ! », « Ho ho ho, quel talent ! ».
- Case refusée : « Oups, pas cette case-là ! », « Presque ! Essaie la case d'à côté. », « Même les lutins se trompent. »
- Indice : « Regarde cette ligne, je te chuchote la réponse. » ; plus d'indice : « Plus de conseils pour cette grille, mais tu peux y arriver ! »
- Inactivité 45 s : « Besoin d'aide ? Les lignes avec les plus grands nombres sont les plus faciles. »
- Victoire (écran `NM.victory`) : titre « Tous les cadeaux sont emballés ! », corps « Le Lutin Emballeur a tout rangé près du traîneau. Il ne manque plus que la liste des enfants sages... » Proposition bonus : « Un dernier cadeau pour Rodolphe ? » (bouton facultatif avant ou après la victoire ; le bonus est joué après l'enregistrement).

## 9. Intégration NM

- Chargement : `fetch('03-emballage-grilles.json')` n'existant pas en `file://` : copier le fichier dans `levels/03-emballage/grilles.json` et l'inclure aussi en variable JS (`const GRILLES = ...`) intégrée à la page pour fonctionner hors serveur. Les clés sont telles quelles dans le JSON ci-dessous.
- Fin : `NM.victory('03-emballage', { score, stars, temps }, { title:'Tous les cadeaux sont emballés !', body:'...' })`. `temps` en secondes entières (chrono cumulé des 7 grilles, pauses exclues). `NM.victory` appelle `NM.complete`.
- Score : `score = max(0, 7000 - 4*temps - 150*indices)` plus 100 par grille sans case refusée ; arrondi entier.
- Étoiles : 3 si `temps <= 540` (9 min) et `indices <= 3` ; 2 si `temps <= 840` (14 min) et `indices <= 8` ; sinon 1. (Au moins 1 étoile garantie.) Le bonus n'influe pas.
- Sauvegarde de progression intra-chapitre : `NM.save({ settings: Object.assign(NM.load().settings, { emballage: { grille, etat } }) })` à chaque fin de grille (effacée à la victoire) pour reprendre après un rechargement.
- Debug : `NM.debugButton(() => finish())` : le bouton `#nm-debug-finish` résout toutes les grilles instantanément, puis appelle la victoire avec `score: 5000, stars: 3, temps: 300`. Un second paramètre `?debug=1&grille=N` peut ouvrir la grille N.
- Retour au hub : touche Échap ouvre la pause avec « Retour au hub » (`NM.goHub()`).
- Format du JSON de données (exact) : objet `{ version:1, chapitre:'03-emballage', grilles:[...] }` ; chaque grille : `id` (chaîne), `nom` (français), `largeur`, `hauteur`, `bonus` (booléen), `solution` (tableau de `hauteur` chaînes de `largeur` caractères `#`/`.`), `couleurs` (même forme, `.` ou lettre de `palette`), `palette` (lettre vers `#rrggbb`), `papier` `{couleur, ruban}`, `indices` `{lignes:[[n,...]], colonnes:[[n,...]]}` (déjà calculés, un `[0]` pour une ligne vide), `difficulte` (`facile`, `moyen`, `difficile`). Le développeur peut utiliser `indices` directement ou les recalculer.

## 10. Critères d'acceptation testables

- C1 (données) : un script Node/Python recalcule les indices depuis `solution`, les compare à `indices`, et le solveur par lignes résout 8/8 grilles sans backtracking ; chaque `couleurs` a des lettres exactement là où `solution` a `#`.
- C2 : la page se charge sans erreur console, charge `noel.css` et `core.js`, affiche « Grille 1/7 » et un chrono à 0:00.
- C3 : clic gauche remplit, clic droit pose une croix sans menu contextuel, glisser peint plusieurs cases d'une même ligne ; ZQSD/flèches + Espace/X équivalents ; en tactile la bascule fonctionne.
- C4 : un indice de ligne/colonne se barre dès que la ligne est correcte ; une case remplie à tort en mode vigilant devient croix rouge et incrémente `erreurs` sans changer le chrono.
- C5 : l'indice remplit une case correcte, décrémente le compteur, et vaut 0 quand il n'en reste plus.
- C6 : résoudre une grille déclenche l'animation (couleurs, papier, ruban, pile +1) et passe à la suivante ; passer l'animation d'un clic marche.
- C7 : après les 7 grilles, `NM.victory` est appelé avec `score`, `stars` (1 à 3) et `temps` (nombre de secondes) ; `NM.isDone('03-emballage')` vrai ; le bouton Continuer mène à `04-quiz`.
- C8 : `?debug=1` affiche `#nm-debug-finish` ; un clic aboutit à l'écran de victoire en moins de 2 s.
- C9 : étoiles : 300 s et 0 indice donnent 3 ; 800 s et 5 indices donnent 2 ; 1200 s donnent 1.
- C10 : redimensionner la fenêtre (320x568 à 1920x1080) garde la grille entière visible, cases de 28 px minimum.
- C11 : M coupe le son ; la pause (Échap) arrête le chrono ; recharger après la grille 3 reprend à la grille 4.
- C12 : aucun texte en anglais visible ; aucune requête réseau hors Google Fonts.
