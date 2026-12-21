# Chapitre 6 - La Bataille de Boules de Neige (level design)

Après la traque des rennes, les lutins rebelles du Père Fouettard attaquent le village à coups de boules de neige. Momo (la joueuse) les repousse dans un FPS familial inspiré de *Soleil Rouge* : **aucune violence**. Un lutin touché est « gelé » : il tombe assis dans la neige puis s'envole en flocons. Momo a des **cœurs de chaleur** (6 en facile, 5 en normal, 4 en difficile) : touchée, elle se « refroidit » ; à zéro, elle recommence le niveau (jamais de game over définitif).

Durée cible : **8 à 10 min** pour les 3 niveaux (environ 3 min chacun). Code : `levels/06-bataille/` (`maps.js` = cartes, `world.js` = monde et collisions, `actors.js` = lutins et IA, `game.js` = joueuse, armes, rendu, `ui.js` = entrées, HUD, menus). Moteur WebGL maison copié de `levels/07-tournee/engine.js`, modèles Blender (sapin, maisons, lampadaire) ; lutins et bonhomme de neige construits par code.

## Principes de lisibilité (aucune pancarte)

- **Un chemin de neige tassée dorée** (`+`) et des **lampadaires/lanternes** éclairent la route principale ; les culs-de-sac et recoins sont blancs et sombres.
- Une **colonne de lumière** marque la porte de sortie dès le départ : rouge tant qu'il reste des lutins, verte et plus large quand elle s'ouvre (cloches).
- Compteur « Lutins N » = lutins **obligatoires** restants. La porte s'ouvre quand il vaut 0. Les lutins cachés ne comptent pas (ils servent au 100 %).
- Murets de neige (`y`, 1,1 m) = abris : on s'accroupit derrière, les boules passent par-dessus la vue mais pas le muret. Tas de neige = munitions, chocolat chaud = 2 cœurs.

## Contrôles

| Action | Clavier / souris | Manette |
|---|---|---|
| Se déplacer | ZQSD / WASD (touches physiques, AZERTY et QWERTY) | stick gauche |
| Viser | souris (sensibilité et inversion Y des paramètres) ; flèches en secours | stick droit (sensibilité, inversion, aide à la visée légère si `aideVisee`) |
| Lancer | clic gauche (ou Entrée / F) | RT |
| Viser + charger la boule glacée | clic droit maintenu (ou E) | LT maintenu |
| Sauter / courir | Espace / Maj | A / RB ou L3 |
| Accroupi, glisser (en courant) | C ou Ctrl | B |
| Ramasser de la neige (maintenu, immobile) | R | X |
| Changer d'arme | 1, 2, molette, Q | Y ou LB |
| Pause | Échap ou P | Start |

La pause propose : Reprendre, Paramètres (`NM.openSettings`), Aide à la visée, Recommencer le niveau, Retour au hub.

## Armes

- **Boule de neige** (clic) : arc balistique visible (gravité 9 m/s², le réticule est compensé), 12 boules max. Recharge : tas de neige (`n`, instantané, revient après 14 s) ou « ramasser de la neige » (R / X, +1 boule toutes les 0,25 s).
- **Boule glacée** : maintenir *viser* 0,8 s (anneau qui se remplit, cloche, zoom), puis lancer : coûte 2 boules, plus rapide, dégâts 2, **brise la luge du costaud**.
- **Lance-boules mitrailleuse** (bonus, `m`, caché dans la forêt, conservé pour le niveau 3) : 9 tirs/s, munitions séparées (60, jusqu'à 120, ravitaillées par les tas de neige), dispersion légère ; inefficace contre la luge.

## Lutins

| Type | Carte | Comportement | Gel |
|---|---|---|---|
| Lanceur | `l` (`o` = caché, endormi) | lance toutes les 2,3 s (arme le bras 0,55 s : on le voit), se déplace latéralement, poursuit autour des maisons | 1 boule |
| Sniper (lance-pierre) | `s` | immobile, portée 50 m ; **reflet rouge au-dessus de sa tête 1,35 s** avant le tir (boule tassée rapide), recharge 3,6 s | 1 boule |
| Costaud (bouclier en luge) | `c` | avance lentement, tourne lentement, la luge bloque les boules de face ; donne un coup si on est collée | luge brisée par boule glacée, ou 3 boules de côté/dos |
| Bonhomme de neige géant (mini-boss) | `B` (niveau 3) | lobe une boule géante (2 cœurs, 1,3 s de préparation visible), appelle 2 lutins à 66 % et 34 %, point faible = tête (×2) | 12 coups (9 facile, 15 difficile) |

Difficulté : **facile** 6 cœurs, tirs ennemis plus lents et moins précis, 1 lanceur obligatoire sur 3 absent, costaud 2 PV, boss 9 PV, boss 1 cœur ; **normal** 5 cœurs ; **difficile** 4 cœurs, cadence +28 %, tirs précis, boss 15 PV.

## Objectifs secrets (`secrets.json`, validés par `NM.findSecret('06-bataille', id)`)

1. **Intouchable** (`intouchable`) : finir un niveau sans recevoir un seul coup.
2. **Derrière la cascade** (`cascade`) : niveau 2, l'impasse nord-ouest est fermée par un rideau de glace (`w`, traversable, translucide) qui laisse deviner un bonhomme de neige (`K`) ; s'approcher de lui valide.
3. **Givre total** (`givre`) : geler *tous* les lutins (cachés compris) dans chacun des 3 niveaux (progression mémorisée dans `bataille.full`).
4. **Tir de maître** (`lointain`) : geler un lutin d'un lancer parti à 38 m ou plus (le sniper de la grand-rue du niveau 1 est la cible idéale, boule glacée conseillée).

## Niveaux (1 caractère = 2 m)

Légende : `#` mur de neige/glace, `T` sapin, `h` maison (modèle Blender ajusté à l'emprise), `y` muret, `f` lampadaire/lanterne, `+` chemin tassé, `~` glace (glissant), `.` neige, `S` départ, `X` porte de sortie, `l s c B` lutins obligatoires, `o` lanceur caché (facultatif), `n` tas de neige, `v` chocolat chaud, `m` lance-boules, `w` cascade gelée, `K` bonhomme caché.

### Niveau 1 - Le Village (soir bleu, lampadaires)

Grand-rue éclairée de l'ouest à l'est, maisons de chaque côté, jardins reliés par des ruelles. 6 lanceurs, 1 costaud, 2 snipers (un au bout de la rue, un dans le jardin nord-est), 3 lanceurs cachés dans les jardins. Apprentissage : abris dans la rue, premier costaud au milieu, sniper lointain.

```
########################################
#......................................#
#.T.........T..y..........y.........T..#
#..T...o...v...y......T...y.....T....T.#
#..............yv.........y.........s..#
#..............y..........y............#
#......................................#
#...hhhhh.....hhhhh.....hhhhh....hhhh..#
#.T.hhhhh.....hhhhh.....hhhhh....hhhh..#
#.T.hhhhh.....hhhhh.....hhhhh....hhhhv.#
#...hhhhh.....hhhhh.....hhhhh....hhhh..#
#.....f.....f.....f.....f.....f....f...#
#++++++++n+++l+++++y+++l++n++++l++y+++X#
#+S+++++++y++++++++y+++++++++y++++++s+X#
#+++++++++y++++++n+++++++++c+y+++n++++X#
#+++++++++++++l+++++y+l+++++++++l+y+++X#
#........f.....f.....f.....f....ff.....#
#....hhhhh.....hhhhhh....hhhhh...hhhh..#
#.T..hhhhh.....hhhhhh....hhhhh...hhhh..#
#.T..hhhhh.....hhhhhh....hhhhh...hhhh..#
#....hhhhh.....hhhhhh....hhhhh...hhhh..#
#......................................#
#......................................#
#................y..........y.....######
#..T....T...v....y.....o....y..T.......#
#.T.........T....y....T..T..y....o..T..#
#................y..........y..........#
########################################
```

### Niveau 2 - La Forêt de Sapins (nuit, aurore boréale)

Sentier sinueux de lanternes du sud-ouest au nord-est, clairières séparées par des sapins, lac gelé glissant au centre. Un détour à l'ouest mène au lance-boules (et à l'impasse de la cascade). 8 lanceurs, 2 costauds, 2 snipers, 2 cachés.

```
########################################
#TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT#
#TTTTK.TTTTTTTTTTTTTTTTTTTTTTTTTTT....T#
#TTTT..TTTTTTTTTTTTTTT...............+X#
#TTTTwwTTTTTTTTTTTTTTT...y...T...+v..+X#
#TTT....TTTTTTTTTTTTTT.+++l++++y++.n.+X#
#TTT....TTTTTTTTTTTTTT......f....lf..TT#
#TTT....TTTTTTTTTTTTTTTTTTTTTT...T...TT#
#TTT....TTTTTTTTTTTTTTTT~~~~~~~~~+~~oTT#
#TTT....TTTTTTTTTTTTTTTT~~~~~~~~~+~y~TT#
#TTT......TTTTTTTTTTTTTT~~~~~s~~~+l~~TT#
#TTT.m....TTTTTTTTTTTTTT~~~~~~~~~+~~~TT#
#TTT.o....TTTTTTTTTTTTTT~~~~~~~~~nf~~TT#
#TTT......TTTTTTTTTTTTTT~~~~~~~~~+~~~TT#
#TTT......TTTTTTTTTTTTT..........+.y.TT#
#TTT...................f...T.y..f+...TT#
#TTT......f..T..l.f...++nyl++++T+++++TT#
#TTT......vyln++++++.s........c......TT#
#TTT........y..T.....y.TTTTTTTTTTTTTTTT#
#TTTTTTTTTTTTTTTTT.+T.TTTTTTTTTTTTTTTTT#
#TTTTTTTTTTTTTTTTT.+f.TTTTTTTTTTTTTTTTT#
#TTTTTTTTTTTTTTTTT.c..TTTTTTTTTTTTTTTTT#
#TTTTTTTTT...y.f.y.+..TTTTTTTTTTTTTTTTT#
#TTTTTTTT.++++l+T+.+..TTTTTTTTTTTTTTTTT#
#TTTTTTTT..n.....l....TTTTTTTTTTTTTTTTT#
#TTTTTTTv.+fTTTTTTTTTTTTTTTTTTTTTTTTTTT#
#TTTTTTTT.+.yTTTTTTTTTTTTTTTTTTTTTTTTTT#
#T..f.y..f+.TTTTTTTTTTTTTTTTTTTTTTTTTTT#
#T.S+n+++.+.TTTTTTTTTTTTTTTTTTTTTTTTTTT#
#T.....y....TTTTTTTTTTTTTTTTTTTTTTTTTTT#
#TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT#
########################################
```

### Niveau 3 - Le Fort de Glace (jour pâle, glace glissante)

Trois salles : cour d'entrée, cour intérieure (couvertures et piliers), salle du trône où attend le bonhomme de neige géant devant la porte. Sol glissant : on dérape, on se couche derrière les murets. 7 lanceurs, 2 costauds, 2 snipers, le boss, 2 cachés.

```
########################################
#.........~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#
#.........~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#
#.........~~~~l~~~~~~~l~~~~~~~~~~~##~~X#
#..##.....~~~~~~~~~~~~~~~~~~~~~~~~##~~X#
#..##.....~~n~v~~~~~~~~~n~~~~~~B~~~~v~X#
#.........~~~~~~~~yyy~~~~~~~yyy~~~~~~~X#
#.......yy~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#
#.........~f~~f~~~~~~~~~~~l~~~~~~~~~~~~#
#.........~~++~~~~~~~~~~~~~~~~~~~~~~~~~#
###########....#########################
#~~~~~~~~~~~~~~+~~~~~~~~~~~~~~~~~~~~~o~#
#~~~##~~~~f~+~~+~~~~~~~~~~~~~~~~~~~~~~~#
#~~~##~~~~~~+~~+~~~~yyy~~~~~~~~~~yyy~~~#
#~~~~~~~~~~~+~~+f~~~~~~~~~~~l~~~~yyy~~~#
#~~~~yyyy~~~+~~+~~~~~~~~~~~~~~~~~~~~~~~#
#~~v~~~~~~~~+f~+~~~~~c##~~~~~~~~~~~s~~~#
#~~~~~~~~l~~+~~+~~~~~~##~~yyyyy~~~~~~~~#
#~~~~~~~~~y+++++~~~~~~~~n~~~~~~~~~~~##~#
#~~~~~~~~~yy~~~+~~yyy~~~~~~~~~~~~~~~##~#
#~~~~~~~~~~~~~~+f~~~~~~~~~~~~~~~~~c~~~~#
#~~~~~~~~~~~~~~+~~~~~~~~~~~~~~~~~~~~~~~#
##############....######################
#~~~~~~~~~n~~~++~~~~~~~~~~~~~~~~~~~~~~~#
#~~~~~~~~~~~~f++f~~~~~~~~~l~~~~~~~~~~~~#
#~~~~~##~~~~~~++v~~~~~~~~~~~~~~~##~~~~~#
#~~~~~##l~~~~~++~~~~##~~~~~~~~~~##~~~~~#
#~~~~~~~~~~~~~++~~~~##~~~~~~~~~~~~~~~~~#
#~~~~~~~~~~~~f++f~n~~~~~~~~~~~s~~~~~~~~#
#~~o~~~~~~~~##+S~~~~~~~~~~~~~~~~~~~~~~~#
#~~~~~~~~~~~##++~~~~~~~~~~~~~~~~~~~~~~~#
########################################
```

## Vérification des cartes

Script `/tmp/bat/check.py` (BFS depuis `S`, cases `# T h y X` bloquantes ; `f` est franchissable) : bordures fermées, une seule case de départ, porte atteignable, tous les lutins, ramassables, `w` et `K` accessibles, et, au niveau 1, au moins une case de tir à plus de 38 m en ligne dégagée du sniper de la grand-rue. Résultat :

```
Niveau 1 Le Village 40x28 {'o': 3, 'v': 4, 's': 2, 'n': 4, 'l': 6, 'X': 4, 'S': 1, 'c': 1}
   sortie 4 inaccessibles: []
   secret cascade 0 inaccessibles: []
   lutins 12 inaccessibles: []
   ramassables 8 inaccessibles: []
   cascade 0 inaccessibles: []
   requis 9 cachés 3
   sniper (36, 4) cases de tir à >=38 m avec ligne dégagée: 58
   sniper (36, 13) cases de tir à >=38 m avec ligne dégagée: 101
Niveau 2 La Forêt de Sapins 40x32 {'K': 1, 'X': 3, 'w': 2, 'v': 3, 'l': 8, 'n': 6, 'o': 2, 's': 2, 'm': 1, 'c': 2, 'S': 1}
   sortie 3 inaccessibles: []
   secret cascade 1 inaccessibles: []
   lutins 14 inaccessibles: []
   ramassables 10 inaccessibles: []
   cascade 2 inaccessibles: []
   requis 12 cachés 2
Niveau 3 Le Fort de Glace 40x32 {'l': 7, 'X': 4, 'n': 5, 'v': 4, 'B': 1, 'o': 2, 'c': 2, 's': 2, 'S': 1}
   sortie 4 inaccessibles: []
   secret cascade 0 inaccessibles: []
   lutins 14 inaccessibles: []
   ramassables 9 inaccessibles: []
   cascade 0 inaccessibles: []
   requis 12 cachés 2
OK
```
