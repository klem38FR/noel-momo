# Chapitre 2 — « L'Atelier sens dessus dessous » : document de level design

Version 1.0 — destiné au développeur de `levels/02-atelier/index.html`. Ce document est suffisant pour implémenter le chapitre sans question ; les cartes ASCII ci-dessous sont la **source de vérité** (elles ont été vérifiées, voir §6).

## Légende des cartes ASCII (valable pour les 4 niveaux)

Origine en haut à gauche, `col` vers la droite, `rangée` (ligne) vers le bas, tout en indices à partir de 0. Une tuile = 32 × 32 px ; la position en pixels d'une tuile est `(col × 32, rangée × 32)`. Toutes les lignes d'une carte ont exactement la même largeur.

| Car. | Nom | Rôle |
|---|---|---|
| `.` | Air | Vide. |
| `#` | Solide | Mur, sol, caisse, bloc. Plein dans toutes les directions. |
| `=` | Plateforme traversable | Solide seulement par le dessus (on la traverse en montant ; `Bas + Saut` pour la traverser en descendant). |
| `>` `<` | Tapis roulant | Solide. Pousse le joueur au sol de +80 px/s (`>` vers la droite) ou −80 px/s (`<` vers la gauche). Sans effet en l'air. |
| `I` | Glace | Solide, glissant (§2.3). |
| `B` | Biscuit friable | Solide ; 0,5 s après le premier contact par le dessus il tremble puis s'effondre ; réapparaît 3 s plus tard (si le joueur n'est pas dessus). |
| `S` | Boîte à surprise (ressort) | Solide, 1 tuile ; rebond automatique quand on atterrit dessus (§2.4). |
| `^` | Houx piquant | Piège statique, une tuile pleine, mortel au toucher (voir « Dégâts », §1.3). |
| `i` | Glaçon | Piège qui tombe (§3.4). Une tuile ; accroché au plafond ou sous une dalle. |
| `1` `2` `3` `4` | Bouche de tuyau/cheminée | Solide. Les tuiles contiguës d'un même chiffre forment une bouche (2 tuiles de large). Chaque chiffre apparaît exactement deux fois (deux bouches liées) par niveau, voir « Tuyaux » dans chaque niveau. |
| `M` `V` | Plateforme mobile (départ) | Marque l'emplacement de départ d'une plateforme horizontale (`M`) ou verticale (`V`) ; les propriétés sont dans la table « Plateformes mobiles » du niveau (clé : tuile gauche). Au chargement, remplacer par `.`. |
| `@` | Départ du joueur | Le joueur apparaît centré sur la tuile, pieds au bas de la tuile. Remplacer par `.`. |
| `E` | Sortie | Porte de l'atelier (sprite 32 × 64 px qui monte d'une tuile au-dessus de la tuile `E`). Remplacer par `.`, zone de contact 32 × 32 px sur la tuile. |
| `K` | Point de contrôle | Guirlande lumineuse (sprite 32 × 48). Remplacer par `.`. |
| `G` | Cadeau (obligatoire) | Collectible 24 × 24 px centré sur la tuile. |
| `c` | Sucre d'orge (facultatif) | Collectible 16 × 16 px centré sur la tuile ; 10 points. |
| `?` | Mot du Père Fouettard | Papier froissé 20 × 20 px posé au sol (posé sur la tuile du dessous) ; lu automatiquement quand on le touche (§7.4). |
| `s` | Soldat de plomb | Ennemi (§3.1). |
| `p` | Peluche ensorcelée | Ennemi (§3.2). |
| `l` | Lutin du Fouettard | Ennemi lanceur (§3.3). |
| `n` | Casse-noix | Tourelle fixe, regarde à gauche (§3.5). |

Règle de chargement : les caractères `@ E K G c ? s p l n M V` sont lus pour créer des entités puis remplacés par `.` dans la grille de collision. Tous les autres restent des tuiles. Les entités marquées sont posées sur la tuile du dessous (pieds de l'ennemi au bas de la tuile). Hors des bords de la carte : colonnes < 0 ou ≥ largeur = solide ; rangée < 0 (au-dessus de la carte) = plafond invisible solide ; rangée ≥ hauteur = vide (on peut y tomber, voir « Chute »).

## 1. Résumé, objectif et règles générales

### 1.1 Résumé

Le Père Fouettard a saccagé l'atelier : les cadeaux sont éparpillés dans quatre salles piégées, de plus en plus hautes et glissantes. Le Père Noël (plateformer 2D, vue de côté, tuiles) traverse **4 niveaux** — L'Entrepôt, La Chaîne de montage, La Salle des jouets, Le Toit de l'atelier — ramasse **24 cadeaux obligatoires** (5 + 6 + 6 + 7) et jusqu'à **88 sucres d'orge facultatifs** (24 + 24 + 20 + 20) pour le score. Durée cible : **8 à 10 minutes** (moyenne attendue 9 min, voir §1.5).

Page unique `levels/02-atelier/index.html`, un seul `<canvas>`, les 4 niveaux s'enchaînent avec une carte intermédiaire. Pas de fichier externe obligatoire : les 4 cartes sont embarquées en chaînes dans le JS (copie exacte des blocs ci-dessous).

### 1.2 Objectif et conditions de victoire

* **Niveau terminé** : tous les cadeaux `G` du niveau sont ramassés ET le joueur touche la sortie `E`. Si le joueur touche `E` avec des cadeaux manquants, la porte reste fermée : bulle « Il manque N cadeau(x) ! », le compas du lutin guide (§7.1) s'affiche 6 s, et la partie continue.
* **Chapitre terminé** : niveau 4 terminé. On appelle alors `NM.victory('02-atelier', { score, stars, temps }, texte)` (§8).
* Les cadeaux ramassés restent ramassés même après une mort ; un cadeau n'est jamais perdu.

### 1.3 Pas de game over punitif

* **Cœurs** : 3 cœurs par niveau. Un contact avec un ennemi, un projectile, un houx ou un glaçon retire 1 cœur : recul (vx = ∓150 px/s, vy = −300 px/s) et **invulnérabilité de 1,5 s** (sprite clignotant, passe à travers tout dégât). Les cœurs se remplissent au point de contrôle atteint et à chaque réapparition.
* **Mort** = 0 cœur OU chute dans le vide (voir « Chute ») OU touche `R` / bouton « Recommencer au point de contrôle » : fondu au noir 0,4 s, réapparition au dernier point de contrôle (ou au départ `@`) avec 3 cœurs, 1 s d'invulnérabilité, fondu retour 0,3 s. **Vies infinies**, aucun compteur de vies.
* **Chute** : mort quand les pieds du joueur dépassent la ligne `y = (hauteur + 3) × 32` px (3 tuiles sous le bord bas de la carte). Les fosses sont donc mortelles mais coûtent seulement un retour au point de contrôle.
* Persistance : cadeaux, sucres d'orge et ennemis vaincus restent tels quels après une mort. Les pièges réarmables (glaçons, biscuits, plateformes mobiles) sont réinitialisés.
* **Aide discrète** : après 5 morts consécutives depuis le même point de contrôle sans en atteindre un nouveau, le joueur réapparaît avec une **bulle de neige** (absorbe un coup et les chutes dans le vide une seule fois : la bulle éclate et le replace sur le dernier sol sûr), et un message : « Le lutin guide te prête sa bulle. »
* Le temps passé dans les menus/pause n'est pas compté ; le temps de jeu continue pendant les morts.

### 1.4 Les quatre niveaux en un coup d'œil

| # | Nom | Dimensions (tuiles) | Cadeaux | Sucres | Nouveautés | Ennemis / pièges |
|---|---|---|---|---|---|---|
| 1 | L'Entrepôt | 130 × 16 | 5 | 24 | saut, saut variable, ressort, plateformes traversables, tapis roulants, fosse | soldats de plomb, peluche |
| 2 | La Chaîne de montage | 150 × 17 | 6 | 24 | tapis dans le sens du joueur, îlots sur fosse, plateforme mobile horizontale | + lutins lanceurs, casse-noix, houx |
| 3 | La Salle des jouets | 150 × 18 | 6 | 20 | biscuits friables, tuyaux (téléportation), ascenseur vertical | + enchaînements de pièges, ennemis sur plateformes |
| 4 | Le Toit de l'atelier | 160 × 18 | 7 | 20 | glace, glaçons, cheminées (tuyaux), ressorts en série, grenier secret | tous les ennemis, plus verticalité et plusieurs ressorts |

Progression de difficulté : les **longueurs de saut maximales utilisées par les cartes ne dépassent jamais 3 tuiles de vide** (le maximum physique est 4, voir §2.5) ; la difficulté croît par la combinaison des éléments (ennemis sur les plateformes, glace, glaçons, nombre d'étapes avant un point de contrôle), pas par des sauts à la limite.

### 1.5 Estimation de durée (à confirmer en playtest)

| Niveau | Chrono « par » (3 étoiles) | Temps moyen attendu (joueur moyen, avec ~3 morts) |
|---|---|---|
| 1 | 80 s | 110 s |
| 2 | 100 s | 130 s |
| 3 | 110 s | 140 s |
| 4 | 130 s | 160 s |
| **Total** | **420 s (7:00)** | **540 s (9:00)** + 4 cartes intermédiaires (~8 s) et notes ≈ **9 min 30** |

Si le playtest donne moins de 8 min, ralentir la course à 176 px/s ou rallonger les intermédiaires ; si plus de 10 min, réduire le nombre de morts coûteuses en ajoutant des points de contrôle (les emplacements `K` en réserve : voir note par niveau).

## 2. Physique exacte

Pas de temps **fixe** : `dt = 1/60 s` (accumulateur, 5 sous-pas maximum par image affichée). Intégration semi-implicite d'Euler : `v += a·dt` puis `pos += v·dt`. Collisions : déplacement horizontal d'abord (résolution contre les tuiles solides, `vx = 0` au contact), puis vertical. Les constantes ci-dessous ont servi à la vérification (§6) : les reprendre telles quelles.

### 2.1 Constantes

| Paramètre | Valeur | Remarque |
|---|---|---|
| Tuile | 32 px | |
| Hitbox joueur | 20 × 28 px | centrée horizontalement sur la position, pieds = bas de la boîte. Sprite dessiné 28 × 36 px (même ancrage pieds). |
| Vitesse de course max | 192 px/s | 6 tuiles/s |
| Accélération au sol | 1400 px/s² | 0 → 192 en 0,137 s ; même valeur pour un demi-tour |
| Décélération au sol (sans entrée) | 1800 px/s² | |
| Accélération en l'air | 1000 px/s² | |
| Décélération en l'air (sans entrée) | 500 px/s² | |
| Gravité en montée, Saut maintenu | 2000 px/s² | |
| Gravité en montée, Saut relâché | 5200 px/s² | **saut variable** (coupe l'élan) |
| Gravité en descente | 2800 px/s² | chute plus nerveuse que la montée |
| Vitesse de chute max | 900 px/s | |
| Impulsion de saut | vy = −700 px/s | |
| Coyote time | 6 images = 0,100 s | saut encore possible après avoir quitté un bord |
| Buffer de saut | 7 images = 0,117 s | une pression juste avant l'atterrissage déclenche le saut à l'atterrissage |
| Double saut / glissade / saut mural | **aucun** | volontairement simple |
| Rebond sur ennemi | vy = −520 (−650 si Saut maintenu) | |
| Ressort (boîte à surprise) | vy = −1000 (−1150 si Saut maintenu au contact) | gravité 2000 sans coupure jusqu'au sommet |
| Tapis roulant | ±80 px/s | déplacement ajouté pendant que le joueur est au sol dessus |
| Glace : accélération / décélération | 260 / 120 px/s² | §2.3 |

### 2.2 Saut variable, coyote et buffer

* Appui sur Saut au sol (ou dans le coyote time) : `vy = −700`, saut maintenu actif.
* Pendant la montée (`vy < 0`) : gravité 2000 tant que Saut est maintenu, 5200 dès qu'il est relâché.
* Plafond (tuile solide au-dessus) : `vy = 0`, la tête reste sous la tuile.
* Plateforme traversable `=` : on ne la touche que si `vy ≥ 0` et si les pieds étaient au-dessus ou au niveau de son sommet à l'image précédente. `Bas + Saut` au sol sur une `=` : traversée vers le bas (désactive la collision avec cette plateforme 0,2 s).
* Coyote : `coyote = 6` quand le joueur est au sol, décrémenté en l'air ; le saut est autorisé tant que `coyote > 0` et qu'aucun saut n'a été fait depuis.
* Buffer : retenir l'appui sur Saut 7 images ; s'il est encore valide à l'atterrissage, sauter immédiatement.

### 2.3 Glace

Sur une tuile `I` (les pieds posés sur une tuile glace) : accélération 260 px/s² quand une direction est tenue (y compris demi-tour), décélération 120 px/s² sans entrée (arrêt depuis 192 px/s ≈ 154 px ≈ 4,8 tuiles). Le tapis roulant n'agit pas sur la glace. L'élan est conservé au saut. Les cartes ne placent aucun saut précis à moins de 3 tuiles de glace d'élan.

### 2.4 Ressort (boîte à surprise)

Atterrir sur `S` par le dessus déclenche immédiatement le rebond (animation de ressort 0,15 s, son `NM.sfx.tone(300, 0.25, 0.12, 'sine', 0, 3)`). Le contrôle horizontal reste actif. Si le joueur marche contre le côté du ressort, c'est un mur solide.

### 2.5 Hauteur et longueur de saut (calculées avec ces constantes)

| Mesure | Valeur | En tuiles |
|---|---|---|
| Hauteur max (Saut maintenu jusqu'au sommet) | 116,7 px | **3,65** |
| Hauteur min (tap, relâché immédiatement) | 41,3 px | 1,29 |
| Durée en l'air d'un saut plein, retour au même niveau | 0,633 s | |
| Longueur d'un saut plein à pleine vitesse (retour au même niveau, sans coyote) | 121,6 px | **3,8** |
| Longueur avec relâche à 10 images | 92,8 px / 0,48 s / hauteur 96,1 px | 2,9 (hauteur 3,0) |
| Hauteur d'un ressort | 250 px / 330 px (maintenu) | **7,8 / 10,3** |
| Rebond sur ennemi | 67,6 px / 105,6 px | 2,1 / 3,3 |

Mesures par simulation de franchissement d'une fosse entre deux plateformes (course à vitesse max, coyote, toutes les positions de décollage) :

| Dénivelé de la plateforme d'arrivée | Fosse maximale franchissable (bord à bord) |
|---|---|
| 0, +1, +2 tuiles | **4 tuiles** |
| +3 tuiles | 3 tuiles |
| +4 tuiles | **impossible** (hauteur max 3,65) |

**Règles de conception utilisées dans toutes les cartes** : fosse ≤ 3 tuiles ; marche montante ≤ 3 tuiles (et fosse ≤ 3 si la marche vaut 3) ; rangée de houx ≤ 2 tuiles (3 tuiles de houx sont infranchissables : le joueur est déjà redescendu dans le piège) ; descente illimitée ; ressorts : montée utile ≤ 7 tuiles (7,8 disponibles sans maintenir Saut).

## 3. Éléments de jeu

Dans tous les cas : hitbox en pixels, centrée horizontalement sur la tuile, pieds posés sur le bas de la tuile (sauf mention contraire). Les ennemis vaincus restent vaincus jusqu'à la fin du niveau.

### 3.1 Soldat de plomb `s`
Hitbox 22 × 28. Marche à **48 px/s**, fait demi-tour contre un mur ou au bord d'un vide (ne tombe jamais). Écrasable : si `vy > 0` et que les pieds du joueur sont au-dessus du centre de l'ennemi → ennemi aplati 0,3 s puis disparaît, rebond du joueur (§2.1). Sinon, contact = 1 cœur. Poussé par les tapis roulants.

### 3.2 Peluche ensorcelée `p`
Hitbox 24 × 24. Dort (sprite immobile, yeux fermés) tant que le joueur est à plus de **7 tuiles** (224 px) ; sinon elle saute toutes les **1,1 s** : `vy = −420 px/s` (≈ 1,4 tuile de haut), `vx = ±72 px/s` vers le joueur. Ne se rend pas dans le vide volontairement : ne saute pas vers un bord (si la tuile d'arrivée est vide, elle reste sur place). Écrasable, 1 cœur sinon.

### 3.3 Lutin du Fouettard `l`
Hitbox 22 × 28. Immobile, regarde le joueur. Si le joueur est à moins de **9 tuiles** horizontalement et ±5 tuiles verticalement : toutes les **2,4 s** (premier tir après 1 s) il lance une boule de neige : hitbox 10 × 10, `vx = ±140 px/s` vers le joueur, `vy = −200 px/s`, gravité 800 px/s², disparaît au contact d'un solide ou à 3 s. 1 cœur. Écrasable. Deux lutins ne tirent jamais en même temps : décaler le premier tir de 0,6 s selon l'ordre de lecture de la carte.

### 3.4 Glaçon `i`
Hitbox 12 × 24 (centré sur la tuile, accroché en haut de la tuile). Se déclenche quand le joueur est sous lui à moins de ±40 px horizontalement (sans limite de hauteur vers le bas, dans la même colonne libre) : tremble 0,5 s, tombe (gravité 2000 px/s², vitesse max 700 px/s), se brise sur le premier solide (son `NM.sfx.noise(0.12, 3000, 0.12)`), réapparaît à sa place 4 s plus tard. 1 cœur au contact, qu'il soit accroché ou en train de tomber. Le danger est lisible : tremblement et petite lueur blanche avant la chute.

### 3.5 Casse-noix `n`
Tourelle posée sur la tuile marquée ; sprite 28 × 40 px qui dépasse vers le haut. **Non solide** : le joueur passe devant sans dégât (c'est la noisette qui blesse). **Regarde à gauche**. Tant que le joueur est à moins de 12 tuiles : tire toutes les **2,2 s** une noisette de 10 × 10 px à **150 px/s** vers la gauche, à 12 px au-dessus du sol (le saut l'évite). 1 cœur au contact de la noisette. Ni écrasable ni destructible (casque en bois épais). Son de tir : `NM.sfx.noise(0.05, 2500, 0.08)`.

### 3.6 Pièges
* **Houx `^`** : tuile pleine, 1 cœur au toucher (recul + invulnérabilité comme pour tout dégât).
* **Biscuits friables `B`** : 0,5 s de tremblement puis disparition, retour 3 s plus tard.
* **Fosses** : chute mortelle (voir §1.3).

### 3.7 Éléments d'aide à la navigation
* **Tapis roulants** : voir légende ; les sprites animent des chenilles vers la direction.
* **Plateformes mobiles** : va-et-vient entre le point de départ et `départ + portée` (en tuiles), vitesse constante donnée par la table du niveau, **pause 0,5 s à chaque extrémité**. Largeur 3 tuiles, épaisseur 1 tuile ; solide uniquement par le dessus (comme `=`). Elle emporte le joueur posé dessus (le joueur se déplace avec elle) ; au saut depuis une plateforme horizontale, `vx` hérite de sa vitesse (plafonnée à 230 px/s). Le départ coïncide avec la tuile au sol adjacente ; la portée mène au bord de la plateforme suivante.
* **Tuyaux / cheminées (`1`–`4`)** : debout sur une bouche, **maintenir Bas 0,25 s** (une jauge circulaire apparaît) téléporte le joueur sur la bouche liée : il apparaît centré au-dessus de l'autre bouche, pieds sur son sommet, avec 0,5 s d'invulnérabilité ; fondu de 0,15 s. Il faut relâcher Bas avant de pouvoir ré-entrer (anti ping-pong). Les tuyaux sont **bidirectionnels**. Sprite : cheminée de briques (niveau 4) ou tuyau en cuivre (niveau 3).

### 3.8 Collectibles
* **Cadeau `G`** (obligatoire) : boîte 24 × 24 px, 4 couleurs de papier (rouge `#d7263d`, vert `#1f7a4d`, or `#f4c95d`, neige `#f5f7fb`) selon `(col + rangée) % 4`, ruban or, petit scintillement toutes les 1,5 s. Son : `NM.sfx.ok()` puis `NM.sfx.bell(1568)`. +100 points. Le HUD « Cadeaux x/y » rebondit.
* **Sucre d'orge `c`** (facultatif) : 16 × 16 px, +10 points. Son : `NM.sfx.tone(1318, 0.07, 0.08, 'triangle')`, avec une hauteur qui monte de 6 % par sucre ramassé dans la même seconde (palier max : ×1,5).
* **Cœurs** : le Père Noël n'en ramasse pas ; ils se remplissent aux points de contrôle.

## 4. Les quatre niveaux

Convention des positions : `(col, rangée)` de la tuile. « Sur le sol » : position du dessus du sol = rangée de la tuile du sol, personnage debout dans la rangée au-dessus. Les tables sont générées à partir des cartes ci-dessous (cohérence garantie).

### 4.1 Niveau 1 — L'Entrepôt (130 × 16 tuiles, 5 cadeaux, 24 sucres)

**But pédagogique** : courir, sauter (variable), écraser un soldat, ressort, plateformes traversables, tapis roulants à contre-sens au-dessus du vide. Aucun piège mortel hors des fosses ; les trois ennemis sont des soldats lents et une peluche.

```
##################################################################################################################################
##..............................................................................................................................##
##..............................................................................................................................##
##..............................................................................................................................##
##..............................................................................................................................##
##................................................................c.G.cs........................................................##
##.............................................................##########...................................................G...##
##.............................................................##########..................................................===..##
##.................................c.c..........................................................................................##
##...................cc.............G......c.c.c...................................................c.G.................c........##
##..............cc.......cG.c......###............................................................c.....ccc....c......===.......##
##...................##.c....c....#####.........................................................................................##
##..@...?.....##....###..........#######.....s....?..K....S.................cc.....p.....K..........................K...s.....E.##
##########################..###############################################################..<<<<...<<<<...<<<<...################
##########################..###############################################################.......................################
###########################################################################################.......................################
```

* **Départ** : (4,12). **Sortie** : (126,12) (porte au bout de l'entrepôt).
* **Points de contrôle** : (53,12), (89,12), (116,12). Ils sont espacés d'environ 30 tuiles ; le dernier est juste avant la tour finale.
* **Cadeaux** : (68,5), (124,6), (36,9), (101,9), (26,10).
* **Mots du Fouettard** : (8,12), (50,12).
* **Ressort(s)** : (58,12). **Ennemis** : Soldat de plomb ×3 (71,5), (45,12), (120,12) ; Peluche ensorcelée ×1 (83,12).
* **Plateformes mobiles** : aucune. **Tuyaux** : aucun.

Déroulé : (a) colonnes 2–30 : didacticiel, une caisse basse à enjamber, un petit escalier de caisses, une **fosse peu profonde** (2 tuiles de profondeur, fond solide : on peut en ressortir en sautant, aucun risque) avec le premier cadeau suspendu au-dessus, qui enseigne le saut ; (b) colonnes 33–39 : pyramide de caisses (cadeau au sommet), puis premier soldat ; (c) colonne 58 : ressort vers l'étagère haute (cadeau + soldat, qui reste sur sa dalle) ; (d) colonnes 91–113 : grande fosse mortelle franchie par 3 îlots de tapis roulants à contre-sens (80 px/s) séparés par 3 tuiles de vide, cadeau au-dessus du vide central ; le point de contrôle est juste avant ; (e) colonnes 116–126 : tour de deux plateformes traversables (3 tuiles de dénivelé chacune) avec le dernier cadeau, puis la porte.

### 4.2 Niveau 2 — La Chaîne de montage (150 × 17 tuiles, 6 cadeaux, 24 sucres)

**But pédagogique** : lutins lanceurs, casse-noix, houx (rangées de 2), îlots de tapis sur une fosse mortelle, plateforme mobile horizontale.

```
######################################################################################################################################################
##..................................................................................................................................................##
##..................................................................................................................................................##
##..................................................................................................................................................##
##..............................................................................Gc..................................................................##
##.............................................................................####.....................................................c....c..E...##
##....................................................................................................................................<<<<..##########
##....................................................................c.c.l.G.......n.......................................................##########
##.................................................................###################...........................................G..................##
##.................................................................###################..........................................<<<<................##
##..................................................................................................................................................##
##..............................................G............................................................G..............c.......................##
##......................c.c.............cc.....c.c....c.....................................cc...cc.......cc.....c.c......<<<<......................##
##........c.c.....c......#..........................................................................................................................##
##..@..?.......s........##.....n...........................K.?.S........................K...^^...^^.p..................K......s......l........^^.G..##
########>>>>>>>>>>>>>#############..>>>>...>>>>...>>>>...##############################################MMM............################################
##################################.......................##############################################...............################################
```

* **Départ** : (4,14). **Sortie** : (144,5) (sur la galerie haute, colonnes 140–147).
* **Points de contrôle** : (59,14), (88,14), (119,14).
* **Cadeaux** : (80,4), (76,7), (129,8), (48,11), (109,11), (145,14).
* **Mots du Fouettard** : (7,14), (61,14).
* **Ressort(s)** : (63,14). **Ennemis** : Soldat de plomb ×2 (15,14), (126,14) ; Peluche ensorcelée ×1 (100,14) ; Lutin du Fouettard ×2 (74,7), (133,14) ; Casse-noix ×2 (84,7), (31,14).
* **Plateformes mobiles** (clé = tuile gauche de départ) :

| Départ (col,rangée) | Largeur (tuiles) | Orientation | Portée (tuiles) | Vitesse (px/s) |
|---|---|---|---|---|
| (103,15) | 3 | horizontale | 9 | 64 |

* **Tuyaux** : aucun.

Déroulé : (a) colonnes 8–20 : tapis dans le sens de la marche + soldat ; première rencontre avec un casse-noix colonne 31 (la noisette passe sous un saut) ; (b) colonnes 34–56 : fosse mortelle, 3 îlots de tapis dans le sens du joueur (vide de 2 à 3 tuiles), cadeau suspendu ; (c) colonne 63 : ressort vers l'étage supérieur (dalle colonnes 67–85) avec un lutin, un casse-noix en bout de dalle, deux cadeaux (un sur une dalle surélevée colonnes 79–82, 3 tuiles plus haut) ; (d) colonnes 88–101 : deux rangées de houx (2 tuiles chacune) puis une peluche ; (e) colonnes 103–117 : la **plateforme mobile** traverse la fosse (cadeau à mi-parcours) ; (f) colonnes 119–147 : escalier de trois tapis à contre-sens menant à la galerie de sortie (cadeau sur le deuxième), un soldat et un lutin au sol ; le dernier cadeau est dans une alcôve sous la galerie, derrière 2 houx.

### 4.3 Niveau 3 — La Salle des jouets (150 × 18 tuiles, 6 cadeaux, 20 sucres)

**But pédagogique** : biscuits friables, tuyaux (téléportation), ascenseur vertical, combinaison d'ennemis sur plateformes.

```
######################################################################################################################################################
##..................................................................................................................................................##
##..................................................................................................................................................##
##............................................................................................Gc..........................G.........................##
##...........................................................................................####........................===........................##
##...............................................................................cc...c.G...........................................................##
##..................................................................................p......S.......n..................c.............................##
##..........................................................................##11####################22#.............===.............................##
##..........................................................................###########################................................c.G..l.......##
##........................................................................................................................l...........########......##
##.................ccc..G.c.s.............G..............................................................................===..........########......##
##...............=============...............cc.....................................................................................................##
##..................................c.c..............................................................................c..............................##
##...........##....................................c........11....cc............................................22..===.............................##
##........##.##.c................c.......BBB................##..................................................##..................................##
##..@..?..##.##....................BBB.........BBB.....K.?..##..s...^^...VVV.............................K..p...##.............K...S.........n.^^.E.##
##################################...................#################################################################################################
##################################...................#################################################################################################
```

* **Départ** : (4,15). **Sortie** : (146,15).
* **Points de contrôle** : (55,15), (105,15), (127,15).
* **Cadeaux** : (94,3), (122,3), (88,5), (137,8), (24,10), (42,10).
* **Mots du Fouettard** : (7,15), (57,15).
* **Ressort(s)** : (91,6), (131,15). **Ennemis** : Soldat de plomb ×2 (28,10), (64,15) ; Peluche ensorcelée ×2 (84,6), (108,15) ; Lutin du Fouettard ×2 (140,8), (122,9) ; Casse-noix ×2 (99,6), (141,15).
* **Plateformes mobiles** :

| Départ (col,rangée) | Largeur (tuiles) | Orientation | Portée (tuiles) | Vitesse (px/s) |
|---|---|---|---|---|
| (73,15) | 3 | verticale | 8 | 80 |

  L'ascenseur part de la rangée 15 (marche d'1 tuile depuis le sol) et monte de 8 tuiles jusqu'au niveau du balcon (dessus de la dalle du balcon = rangée 7).
* **Tuyaux** (bouches liées, indiquées par la tuile gauche et la rangée de la bouche) :

| Chiffre | Bouche A | Bouche B |
|---|---|---|
| 1 | (78-79,7) | (60-61,13) |
| 2 | (100-101,7) | (112-113,13) |

Déroulé : (a) colonnes 10–30 : blocs-jouets puis rails du petit train (soldat dessus, cadeau) ; (b) colonnes 34–52 : fosse mortelle franchie par 3 îlots de **biscuits friables** (il faut avancer vite, aucun piège de timing : 0,5 s de tremblement suffit) ; cadeau suspendu au-dessus du deuxième ; (c) colonnes 56–80 : deux manières de monter au **balcon** (rangées 7–8, colonnes 76–102) : le **tuyau 1** (cheminée de 3 tuiles de haut colonne 60) ou l'**ascenseur** colonnes 73–75 ; sur le balcon : peluche, cadeau, ressort vers une dalle haute (cadeau), casse-noix en bout de balcon ; (d) colonnes 100–113 : le **tuyau 2** ramène en bas (raccourci) ou on saute simplement du balcon ; (e) colonnes 116–123 : tour en zigzag de 4 plateformes traversables (3 tuiles d'écart), lutin au milieu, cadeau au sommet ; (f) colonnes 127–146 : ressort vers une étagère (cadeau + lutin), puis un casse-noix, 2 houx et la porte.

### 4.4 Niveau 4 — Le Toit de l'atelier (160 × 18 tuiles, 7 cadeaux, 20 sucres)

**But pédagogique** : synthèse de tout, avec glace, glaçons, cheminées, ressorts en série et un grenier secret. Le ciel est ouvert : pas de plafond visuel (le plafond de collision est invisible, rangée −1).

```
##............................................................................................................................................................##
##............................................................................................................................................................##
##............................................................................................................................................................##
##............................................................................................................................................................##
##................c.c.G.......................................................................................................................................##
##............44#########.............................................................................................................................c.c..E..##
##............###########...............................G...............####..............................G.l..........................Gc...........############
##................................cGc...............#########............i.i..G.........................IIIIII.........................##...........############
##...............................#####..............#########.................33........................######.........................##........##...........##
##...............................#####...........==...i...i...................##.......................................................##........##...........##
##.......................................44.....................c.c...K...s...##..cc..p.?............................G.................##....###.##...........##
##.......................................##........c........c.......####IIIIIIIIIIIII######........................c.........K..p....S.....l.###.##...........##
##.......c....cc....c...c...K..S.......l.##.....###############MMM..#######################.......c........................#######33###############...........##
##..@..?..................###################...###############.....#######################.....K...S......................########################...........##
############IIIIII#####...###################...###############.....#######################...##################MMM........########################...........##
#######################...###################...###############.....#######################...##################...........########################...........##
#######################...###################...###############.....#######################...##################...........########################...........##
#######################...###################...###############.....#######################...##################...........########################...........##
```

* **Départ** : (4,13). **Sortie** : (155,5) (le traîneau du Père Noël, colonnes 148–157).
* **Points de contrôle** : (70,10), (125,11), (28,12), (96,13).
* **Cadeaux** : (22,4), (56,6), (106,6), (135,6), (35,7), (78,7), (117,10). Le cadeau de la rangée 4 (colonne 22) est dans le **grenier secret**, accessible par la cheminée `4` (bouche sur le pilier du toit 2, colonnes 41–42, rangée 10).
* **Mots du Fouettard** : (88,10), (7,13).
* **Ressort(s)** : (133,11), (31,12), (100,13). **Ennemis** : Soldat de plomb ×1 (74,10) ; Peluche ensorcelée ×2 (86,10), (128,11) ; Lutin du Fouettard ×3 (108,6), (139,11), (39,12). Glaçons : (54,9), (58,9), (73,7), (75,7).
* **Plateformes mobiles** (traîneaux-luges) :

| Départ (col,rangée) | Largeur (tuiles) | Orientation | Portée (tuiles) | Vitesse (px/s) |
|---|---|---|---|---|
| (63,12) | 3 | horizontale | 4 | 80 |
| (112,14) | 3 | horizontale | 5 | 72 |

* **Tuyaux** (cheminées) :

| Chiffre | Bouche A | Bouche B |
|---|---|---|
| 3 | (78-79,8) | (130-131,12) |
| 4 | (14-15,5) | (41-42,10) |

Déroulé : (a) colonnes 2–22 : premier toit avec un tronçon de glace d'initiation (colonnes 12–17) ; (b) colonnes 26–44 : ressort vers une corniche (cadeau), lutin, cheminée `4` vers le grenier ; (c) colonnes 48–62 : dalle enneigée avec deux glaçons à éviter (cadeau sur la dalle, accessible par une plateforme traversable) ; (d) colonnes 63–67 : **luge** sur le vide (4 tuiles de portée) ; (e) colonnes 68–90 : toit de glace (colonnes 72–84) avec glaçons sur une poutre, cheminée `3` et son cadeau, soldat et peluche ; (f) colonnes 94–111 : toit bas, ressort vers une corniche de glace avec lutin et cadeau ; (g) colonnes 112–122 : deuxième luge (5 tuiles de portée, cadeau au-dessus) ; (h) colonnes 123–147 : toit final, cheminée `3` (retour/raccourci), ressort vers un pilier haut (dernier cadeau), lutin, escalier de blocs ; (i) colonnes 148–157 : le traîneau, sortie, et l'épilogue du chapitre.

La cheminée `3` est un raccourci qui évite la section (f)–(g) ; comme tous les cadeaux sont obligatoires, le joueur qui l'emprunte devra revenir par la même cheminée pour les cadeaux des sections ignorées (le compas aide).

## 5. Caméra, vue et contrôles

### 5.1 Vue
* Canvas plein écran (redimensionné à chaque `resize`, `devicePixelRatio` pris en compte). Hauteur logique visible : **15 tuiles = 480 px**, largeur logique visible ≥ 640 px (si la fenêtre est plus étroite que 4:3, on réduit l'échelle pour garder 640 px de large visibles). `scale = min(innerHeight / 480, innerWidth / 640)`, canvas centré, rendu en pixels entiers à l'échelle (désactiver le lissage `imageSmoothingEnabled`, dessin vectoriel/procédural sinon).
* Aucun asset externe : tout se dessine en formes simples (tuiles procédurales par niveau, sprites en formes).

### 5.2 Caméra
* Cible x : `joueur.x + 64 × direction_regardée` (anticipation lissée à 4 s⁻¹). Suivi x : interpolation exponentielle `1 − exp(−8·dt)`.
* Cible y : pieds du joueur à 60 % de la hauteur de l'écran ; **zone morte verticale** de ±64 px autour de la cible (la caméra ne bouge pas tant que le joueur y reste) ; vitesse de rattrapage vertical `1 − exp(−3·dt)` en montée/au sol, `1 − exp(−6·dt)` en chute.
* Bornes : la caméra reste entièrement dans la carte (jamais d'espace hors carte visible, sauf en bas lors d'une chute mortelle : elle s'arrête à `hauteur × 32`).
* Après une réapparition ou un tuyau : coupure nette (pas de glissement), cachée par le fondu.
* Léger tremblement d'écran (3 px, 0,15 s) à la perte d'un cœur ; désactivable via `NM.load().settings.noShake`.

### 5.3 Contrôles
* **Clavier** (lecture par `e.code`) : gauche `ArrowLeft` / `KeyA` (affichage « Q » en AZERTY, « A » en QWERTY, donc libellé « ←/Q/A ») ; droite `ArrowRight` / `KeyD` ; saut `Space` / `ArrowUp` / `KeyW` (« Z » en AZERTY, « W » en QWERTY) ; bas `ArrowDown` / `KeyS` ; recommencer au point de contrôle `KeyR` ; pause `Escape` / `KeyP` (menu : Reprendre, Retour au hub, Recommencer le niveau) ; son `KeyM` (géré par `NM`).
* **Manette** (Gamepad API, mapping standard) : stick gauche ou croix (0 axe X seuil 0,3) pour gauche/droite ; bas = croix bas ou stick Y > 0,5 ; saut = bouton 0 (A) ou 1 (B) ; recommencer = bouton 3 (Y) maintenu 0,5 s ; pause = bouton 9 (Start).
* **Tactile** (affichés si `matchMedia('(pointer: coarse)')` ou au premier `touchstart`) : croix gauche/droite en bas à gauche (2 boutons de 72 px, écartés de 12 px), bouton **Saut** rond de 88 px en bas à droite, bouton **Bas** de 56 px au-dessus du bouton Saut, bouton pause de 44 px en haut à droite. Multi-touch obligatoire (course + saut simultanés), `touch-action: none`, zones tactiles étendues de 12 px invisibles.
* Un même état d'entrée `{ left, right, down, jumpHeld, jumpPressed }` est construit chaque image à partir des trois sources.

## 6. Vérification de faisabilité

### 6.1 Méthode
Script Python hors dépôt (`/tmp/nm/check.py`, simulation dans `/tmp/nm/phys.py`) qui :
1. charge les cartes ASCII et vérifie que toutes les lignes ont la même largeur ;
2. reprend **exactement** la physique du §2 (dt = 1/60, mêmes constantes, collisions pixel contre tuiles, `=` traversable, ressort, coyote, saut variable, houx et glaçons mortels, plateformes mobiles remplacées par leurs positions départ / mi-course / arrivée, tuyaux liés) ;
3. fait un BFS sur les positions debout (pas de 8 px) : depuis chaque position il simule 216 trajectoires (direction constante ou avec un changement en l'air, décollage après 0 à 24 images de marche pour couvrir le coyote, relâche du saut à 4, 10 ou 20 images ou jamais) ;
4. vérifie que chaque `G`, chaque `K` et `E` sont touchés par une trajectoire atteignable depuis `@`.

Limites assumées : les ennemis et les projectiles ne sont pas simulés (tous sont évitables ou écrasables) ; les tapis roulants et la glace sont traités comme du sol normal (les cartes ne placent pas de saut limite dessus) ; le buffer de saut n'est pas simulé (il ne fait qu'aider) ; les plateformes mobiles sont supposées présentes à leurs trois positions clés.

### 6.2 Résultats (physique nominale)

| Niveau | Largeur égale | Positions debout atteintes | Trajectoires simulées | Cadeaux inatteignables | Sortie | Points de contrôle |
|---|---|---|---|---|---|---|
| 1 L'Entrepôt | oui (130) | 557 | 109 172 | aucun (5/5) | atteignable | 3/3 |
| 2 La Chaîne de montage | oui (150) | 702 | 137 592 | aucun (6/6) | atteignable | 3/3 |
| 3 La Salle des jouets | oui (150) | 852 | 166 992 | aucun (6/6) | atteignable | 3/3 |
| 4 Le Toit de l'atelier | oui (160) | 764 | 149 744 | aucun (7/7) | atteignable | 4/4 |

**Résultat : les 4 cartes PASSENT.** Chaque carte a de plus été revérifiée avec une physique dégradée de **4 % sur l'impulsion de saut (−672 px/s) et 8 % sur la vitesse de course (177 px/s)** : les quatre passent aussi, donc les sauts ont une marge confortable. (À titre de contrôle de sensibilité, avec −12 % de saut et −15 % de vitesse les niveaux 1 et 4 échouent, ce qui prouve que le test mord.)

### 6.3 Corrections apportées pendant la vérification
* Niveau 2 : 3 tuiles de houx consécutives étaient infranchissables (le joueur retombe dans le piège avant de passer) → réduit à 2 tuiles ; règle ajoutée au §2.5.
* Niveau 4 : des glaçons placés trop près du pilier de la cheminée `3` empêchaient d'atteindre le cadeau → déplacés de 2 colonnes vers la gauche.

### 6.4 Vérification embarquée (à reproduire en test automatique)
Le développeur peut rejouer la partie « structure » en JS au chargement en mode `?debug=1` : largeurs égales, un seul `@`, un seul `E`, `K` ≥ 3, `G` conforme au tableau (5, 6, 6, 7), chaque chiffre de tuyau présent exactement en 2 bouches, chaque entité posée sur une tuile solide (sauf cadeaux, sucres, glaçons). Le script Python existe pour contrôler la faisabilité si une carte est modifiée.

## 7. Interface, sons, direction artistique, textes

### 7.1 HUD (canvas, Nunito 800, taille 20 px, ombre portée 2 px)
* Haut gauche : icône cadeau + « Cadeaux 2/5 » ; dessous : icône sucre d'orge + « ×12 » ; dessous : 3 cœurs (16 px, rouge `#d7263d` pleins / contour vides).
* Haut centre : nom du niveau (« 1 · L'Entrepôt »), s'efface 3 s après l'arrivée puis réapparaît en petit (14 px, 60 % d'opacité).
* Haut droite : chrono du niveau « mm:ss » (police à chiffres tabulaires) + bouton pause (≡). En dessous : « Par 1:20 » en petit, en or si le chrono est encore sous le par.
* **Compas du lutin guide** : après un contact avec `E` incomplet, ou si on appuie sur `KeyH` / bouton « ? » tactile, une flèche dorée au bord de l'écran pointe vers le cadeau manquant le plus proche pendant 6 s, avec la distance en tuiles.
* Cartes intermédiaires : carte de titre de niveau (2 s, passable par Espace/Entrée/touche) ; carte de fin de niveau : cadeaux x/y, sucres x/y, temps et « par », une phrase du Fouettard, bouton « Niveau suivant ».

### 7.2 Sons (tous via `NM.sfx`, coupables avec M)
| Événement | Son |
|---|---|
| Saut | `tone(440, 0.14, 0.08, 'square', 0, 1.7)` |
| Atterrissage (chute > 3 tuiles) | `noise(0.05, 300, 0.1, 'lowpass')` |
| Sucre d'orge | `tone(1318, 0.07, 0.08, 'triangle')` (montée de hauteur en série) |
| Cadeau | `ok()` puis `bell(1568)` |
| Écraser un ennemi | `noise(0.08, 500, 0.2)` + `tone(220, 0.08, 0.12, 'square', 0, 0.6)` |
| Coup reçu / mort | `ko()` |
| Ressort | `tone(300, 0.25, 0.12, 'sine', 0, 3)` |
| Point de contrôle | `bell(880)` |
| Tuyau | `tone(180, 0.3, 0.1, 'sawtooth', 0, 0.4)` |
| Biscuit qui s'effondre | `noise(0.15, 900, 0.1)` |
| Tir de noisette / boule de neige | `noise(0.05, 2500, 0.08)` / `noise(0.06, 1800, 0.06, 'lowpass')` |
| Glaçon qui se brise | `noise(0.12, 3000, 0.12)` |
| Porte fermée (cadeaux manquants) | `tone(180, 0.15, 0.1, 'square')` ×2 |
| Fin de niveau / chapitre | `fanfare()` |
| Ambiance (facultatif) | boîte à musique : une note de `tone(f, 0.5, 0.025, 'sine')` toutes les 0,6 s sur la gamme { 523, 659, 784, 659 } Hz, arrêtée en pause |

### 7.3 Direction artistique (palette du GDD : nuit `#0d1b2e`, rouge `#d7263d`, sapin `#1f7a4d`, or `#f4c95d`, neige `#f5f7fb`, bois `#8a5a3b`)
* **Père Noël** : manteau rouge, bordure et barbe neige, ceinture noire à boucle or, bottes noires ; animation 4 images de course, saut, chute, coup.
* **Niveau 1 — L'Entrepôt** : fond nuit `#0d1b2e` + briques brun foncé ; caisses bois `#8a5a3b` avec cerclages or ; lanternes or ; tapis roulants gris-bleu.
* **Niveau 2 — La Chaîne de montage** : acier bleu-gris `#3b5068`, tuyaux rouges `#d7263d`, engrenages or en arrière-plan qui tournent lentement, voyants verts.
* **Niveau 3 — La Salle des jouets** : fond vert sapin `#1f7a4d` sombre, blocs ABC rouges/or/neige, guirlandes, petit train sur rails de bois ; biscuits en pain d'épices bruns avec glaçage blanc.
* **Niveau 4 — Le Toit** : ciel de nuit `#0d1b2e` vers `#1b3a5c`, lune or, étoiles clignotantes, aurore verte `#1f7a4d` à 25 %, toits enneigés (neige `#f5f7fb`), cheminées de briques, neige qui tombe (`NM.snow()` ou équivalent en surimpression).
* Parallaxe : 3 couches (0,2 / 0,4 / 0,7 de la vitesse de la caméra). Tout est procédural ; rester sous 600 appels de dessin par image pour tenir 60 i/s.

### 7.4 Petits textes narratifs (bulle parchemin à l'écran 5 s, signature « — P. F. »)
Les mots du Fouettard sont affichés dans l'ordre de lecture de la carte (de gauche à droite) :

| Niveau | Mot n° 1 | Mot n° 2 |
|---|---|---|
| 1 | « Cher Père Noël, j'ai un peu rangé ton entrepôt. Bonne chance pour retrouver quoi que ce soit ! » | « Les soldats de plomb sont très disciplinés. Ils marchent droit. Pas toi. » |
| 2 | « La chaîne de montage tourne à l'envers. Tes cadeaux aussi. » | « Les casse-noix ont du caractère : ils lancent des noisettes quand on les regarde. » |
| 3 | « Les jouets s'ennuyaient. Je leur ai donné des idées. » | « Les biscuits de la fosse sont délicieux. Mais pas très solides. » |
| 4 | « Le toit est glissant. Je ne dis pas ça pour ton bien. » | « Tu n'as quand même pas cru que ce serait aussi facile ? » |

Cartes de titre : « Niveau 1 · L'Entrepôt — Retrouve les 5 cadeaux » ; « Niveau 2 · La Chaîne de montage — 6 cadeaux à rattraper » ; « Niveau 3 · La Salle des jouets — 6 cadeaux, attention aux biscuits » ; « Niveau 4 · Le Toit de l'atelier — 7 cadeaux avant le grand départ ».

Phrases de fin de niveau (une par niveau, signées P. F.) : 1 « Bah… tu as trouvé la porte. » ; 2 « Grr, la chaîne tournait pourtant très bien dans l'autre sens. » ; 3 « Mes jouets te détestent. Moi aussi. » ; 4 (épilogue, carte finale) « D'accord, d'accord, tu as gagné. Mais tes cadeaux ne sont pas emballés… et je n'ai jamais dit que les rennes étaient là. » — texte du `NM.victory` : titre « L'atelier est réparé ! », corps « Les 24 cadeaux sont retrouvés. Il faut maintenant les emballer… » + score et étoiles.

## 8. Intégration NM, score et étoiles

### 8.1 Appels
* En fin de niveau 4 (après la carte de fin) : `NM.victory('02-atelier', { score, stars, temps }, { title: "L'atelier est réparé !", body: "..." })`. `victory` appelle `NM.complete`, joue la fanfare et propose « Continuer : Le Grand Emballage » (`03-emballage`) et « Retour au hub ».
* `temps` = temps de jeu cumulé des 4 niveaux, **en secondes entières**.
* Progression intermédiaire (entre niveaux) : `NM.save({ atelier: { level: n, gifts: total, candies: total, temps: secondes } })` à chaque fin de niveau ; à l'ouverture du chapitre, si `NM.load().atelier` existe et que le chapitre n'est pas fini, proposer « Reprendre au niveau n » ou « Recommencer ». Effacer cette clé (`NM.save({ atelier: null })`) à la victoire.
* Bouton « Retour au hub » toujours disponible dans le menu pause (`NM.goHub()`).
* Mode test : `NM.debugButton(fn)` ; en `?debug=1`, le bouton « Terminer le niveau (debug) » termine **immédiatement le niveau en cours** avec des valeurs plausibles (tous les cadeaux comptés) ; au niveau 4 il appelle `NM.victory`. Paramètre additionnel `?debug=1&level=N` (1 à 4) pour démarrer au niveau N.
* En `?debug=1`, exposer `window.__atelier = { state, goToLevel(n), teleport(col, rangée), collectAllGifts(), finishLevel() }` où `state = { level, gifts, giftsTotal, candies, candiesTotal, time, deaths, hearts, x, y }` pour les tests automatisés.

### 8.2 Score
`score = 100 × cadeaux + 10 × sucres + max(0, 600 − temps) × 4` (temps total en secondes). Pas de pénalité de mort. Maximum théorique : 24 × 100 + 88 × 10 + 600 × 4 ≈ 5 680. `NM.complete` garde le meilleur score.

### 8.3 Étoiles du chapitre (sur le total des 4 niveaux)
* ★ : chapitre terminé (24 cadeaux).
* ★★ : au moins **53 sucres d'orge sur 88** (60 %).
* ★★★ : au moins 53 sucres d'orge ET temps total ≤ **450 s** (7:30).

Les chronos « par » par niveau (80 / 100 / 110 / 130 s) sont uniquement informatifs (affichage en or sous le par). Les étoiles ne dépendent que des totaux.

## 9. Critères d'acceptation testables

Chaque critère est vérifiable à la main ou par script (avec `?debug=1` et `window.__atelier`).

1. **AC-01** La page `levels/02-atelier/index.html` charge `../../shared/noel.css` et `../../shared/core.js`, sans erreur console, sans requête réseau autre que Google Fonts.
2. **AC-02** Les 4 cartes ont des lignes de largeur égale et correspondent exactement aux blocs de ce document ; dimensions 130×16, 150×17, 150×18, 160×18.
3. **AC-03** Chaque niveau démarre avec le joueur sur la tuile `@`, 3 cœurs, 0 cadeau ; le HUD affiche « Cadeaux 0/5 » (6, 6, 7 ensuite).
4. **AC-04** Hauteur de saut mesurée : maintenir Saut sur sol plat → apex à 116 ± 2 px au-dessus du sol ; tap bref → 41 ± 4 px ; un saut plein à pleine vitesse atterrit à 122 ± 4 px de son départ.
5. **AC-05** Coyote : sauter dans les 6 images (≈100 ms) après avoir quitté un bord fonctionne ; à 8 images, non. Buffer : appuyer sur Saut 5 images avant d'atterrir déclenche un saut à l'atterrissage.
6. **AC-06** Une fosse de 3 tuiles est franchissable à pleine vitesse en tenant Saut ; une marche de 3 tuiles est escaladable ; une marche de 4 tuiles ne l'est pas sans ressort.
7. **AC-07** Un ressort propulse le joueur de 250 ± 5 px (Saut non maintenu) ou 330 ± 5 px (maintenu).
8. **AC-08** Sur `>` / `<` un joueur immobile dérive de ±80 px/s ; en l'air aucune dérive.
9. **AC-09** Sur `I` la décélération sans entrée vaut 120 px/s² (arrêt depuis 192 px/s en 1,6 s ± 0,2).
10. **AC-10** Soldat : 48 px/s, demi-tour au bord ; écraser → disparaît et rebond ; contact latéral → −1 cœur, 1,5 s d'invulnérabilité clignotante.
11. **AC-11** Peluche immobile au-delà de 7 tuiles, saute toutes les 1,1 s en dessous ; lutin : une boule de neige toutes les 2,4 s dans le champ de tir ; casse-noix : une noisette toutes les 2,2 s à 150 px/s ; glaçon : tremblement 0,5 s puis chute, réarmement 4 s après.
12. **AC-12** Biscuit `B` : s'effondre 0,5 s après le contact, réapparaît après 3 s.
13. **AC-13** Plateforme mobile : va-et-vient avec pause de 0,5 s aux extrémités, emporte le joueur sans glissement.
14. **AC-14** Tuyaux : maintenir Bas 0,25 s téléporte sur la bouche liée ; relâcher/ré-appuyer pour revenir.
15. **AC-15** Mourir (0 cœur, chute sous `(hauteur+3)×32` px, ou `R`) ramène au dernier `K` avec 3 cœurs ; les cadeaux, sucres et ennemis vaincus sont conservés ; aucun écran « Game over ».
16. **AC-16** Après 5 morts consécutives au même point de contrôle, la bulle de neige apparaît.
17. **AC-17** Toucher `E` avec cadeaux manquants affiche « Il manque N cadeau(x) ! » et le compas ; avec tous les cadeaux, termine le niveau.
18. **AC-18** En `?debug=1`, le bouton « Terminer le niveau (debug) » (id `nm-debug-finish`) termine le niveau courant ; au niveau 4, `NM.victory('02-atelier', …)` est appelé et `NM.isDone('02-atelier')` devient vrai.
19. **AC-19** `NM.load().done['02-atelier']` contient `score`, `stars` (1 à 3) et `temps` (entier ≥ 1).
20. **AC-20** Étoiles : 53 sucres + temps ≤ 450 s → 3 ; 53 sucres + temps > 450 s → 2 ; < 53 sucres → 1.
21. **AC-21** Contrôles : clavier (ZQSD/WASD/flèches, Espace), manette (A, croix, Start), tactile (croix, Saut, Bas, pause) permettent chacun de finir le niveau 1 ; multi-touch course + saut fonctionne.
22. **AC-22** Pause (`Escape` / `P` / Start / bouton) gèle le jeu et le chrono ; « Retour au hub » appelle `NM.goHub()`.
23. **AC-23** Le son joue via `NM.sfx`, est coupé avec `M` ; aucun son avant le premier geste utilisateur.
24. **AC-24** Redimensionner la fenêtre (de 640×360 à 2560×1440, et en portrait) : le canvas s'adapte, la hauteur visible reste 15 tuiles, le HUD reste lisible et rien n'est coupé.
25. **AC-25** Performance : 60 i/s stables sur un portable moyen (aucune allocation par image dans la boucle principale).
26. **AC-26** Parcours complet de bout en bout par un joueur moyen : 8 à 10 minutes ; un test automatisé (téléportations `__atelier`) doit finir les 4 niveaux et produire une entrée `done['02-atelier']` valide en moins de 2 minutes.


## Niveau caché : le Back-office (« Services administratifs »)

- **Accès** : dans la Chaîne de montage (niveau 2), une porte de service terne sous la mezzanine (colonne 76). Bas (↓, S, stick ou ▼) devant la porte pour entrer.
- **Intention** : rupture volontaire avec la magie de Noël. Néons, moquette, affiches, lutins salariés ; ni neige, ni guirlande.
- **Salles** : entrée du personnel, salle de pause, ressources humaines, comptabilité, open space, bureau de M. Noël.
- **Mécaniques** : mêmes règles que l'atelier, rhabillées. Sol mouillé (glace), destructeurs de documents (houx), faux plancher (biscuits), chaise à vérin (ressort), cadre pressé (soldat), comptable (lutin lanceur), photocopieuse (casse-noix), borne à badge (point de contrôle).
- **Collecte** : 18 tickets resto, sans effet sur le score.
- **Musique** : *Jingle Bells* joué en bruits de pets (`NM_MUSIC.force('prout')`).
- **Retour** : le niveau 2 est figé à l'entrée puis repris à la porte, cadeaux et chrono conservés, cœurs rechargés. Rien de ce qui se passe au back-office ne compte dans le chrono ni dans les objectifs « Intouchable » et « Gourmande ».
- **Objectif secret** : `backoffice` (« Accès personnel »), validé à la sortie.
- **Fichiers** : carte dans `levels.js` (`ATELIER_BACKOFFICE`), textes et décor dans `backoffice.js`.
