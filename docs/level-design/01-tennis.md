# Chapitre 1 - Le Défi du Père Fouettard (tennis)

Dossier : `levels/01-tennis/index.html` (page autonome, HTML + CSS + JS dans le fichier).
Base technique : `reference/balle-de-break.html` (BdB dans la suite). Id NM : `01-tennis`.
Durée cible : 8 à 10 minutes, tutoriel et cinématiques compris (première partie).

Convention de lecture : les noms en `code` sont ceux du fichier source BdB. « Santa » = le joueur, `P` (`side = -1`, au premier plan, vu de dos). « Fouettard » = l'IA, `A` (`side = +1`, au fond, vu de face).

---

## 1. Résumé, objectif, victoire/défaite

**Résumé.** Le Père Fouettard, jaloux, défie le Père Noël sur un court de glace du Pôle Nord. Un seul set. Le gameplay est celui de BdB (physique, service en deux appuis, charge, timing parfait, lob, slice/amortie, sprint, jauge de Focus) sans le roguelite.

**Objectif.** Gagner le set : être le premier à **4 jeux**.

**Victoire.** Le 4e jeu est gagné par Santa, écran de fin puis `NM.victory('01-tennis', ...)` (section 8).

**Défaite.** Le Fouettard atteint 4 jeux. Un panneau `NM.modal` s'affiche : titre « Le Père Fouettard l'emporte... de justesse ! », texte « Noël n'est pas perdu : demande la revanche ! », boutons `Revanche !` (relance un set à 0-0 immédiatement, sans tutoriel ni cinématique) et `Retour au hub` (`NM.goHub()`). Aucune punition : pas de perte de progression, pas de compteur d'échecs visible, **pas** d'appel à `NM.complete`.

**Aide discrète après défaite.** Chaque défaite dans la session incrémente `Game.assist` (max 2). Le Fouettard est alors affaibli (voir 4.4). Aucun message ne l'indique au joueur.

---

## 2. Format exact du set

| Paramètre | Valeur |
|---|---|
| Jeux pour gagner | 4 (`M.gamesToWin = 4`) |
| Jeux maximum | 7 (score final possible 4-0 à 4-3) |
| Tie-break | Aucun. À 3-3, le 7e jeu est un « Jeu en or » (affiché en bannière), il désigne le vainqueur |
| Points dans un jeu | Premier à 4 points, **point décisif à 40-40** (déjà dans BdB : `endPoint` teste `M.pts[wi] >= 4`, `deci` à 3-3). Pas d'avantage |
| Premier serveur | **Santa** (`M.server = -1` fixe, plus de `Math.random()` dans `startMatch`) |
| Alternance | Santa sert les jeux 1, 3, 5, 7 ; Fouettard les jeux 2, 4, 6 (`M.server = -M.server` dans `endPoint`, inchangé) |
| Changement de côté | Aucun (comme BdB) |
| Services | Deux balles (`M.serveNum`), double faute, let : inchangés |
| Limite de rallye | `M.rallyT > 40` : point à rejouer, inchangé |

Le 7e jeu étant servi par Santa, c'est un avantage volontaire (public familial).

### Budget de temps (estimation d'après BdB)

Durée d'un point : service 2,5 s (AI : `aiServeT` 0,9-1,3 s + lancer ; joueur : deux appuis) + échange moyen 5 s + pause de fin `M.timer = 1.7` s = **environ 9 à 10 s**. Un jeu à point décisif dure en moyenne 5,2 points (joueur légèrement favori), soit 50 s, plus 2,0 s de bannière de fin de jeu : **environ 55 s par jeu**.

| Bloc | Durée |
|---|---|
| Cinématique d'intro (3 cartes, passable) | 0:25 |
| Tutoriel intégré (5 étapes) | 1:45 |
| Set : moyenne 5,7 jeux x 55 s | 5:15 |
| Set : pire cas 7 jeux | 6:25 |
| Cinématique de fin + écran de victoire | 0:30 |
| **Total première partie** | **8:00 (moyenne) à 9:10 (pire cas), jusqu'à 10 min avec une revanche partielle** |

Si un playtest dépasse 10 min en moyenne, la seule variable à toucher est `TUNING.gamesToWin` (passer à 3 donne un total de 6:15 environ). Toutes les constantes du chapitre vivent dans un objet `TUNING` en tête du script.

---

## 3. Garder / modifier / retirer (par rapport à BdB)

### 3.1 GARDER tel quel
- Maths et utilitaires : `$`, `clamp`, `lerp`, `rand`, `pick`, `gauss`, `shuffle`.
- Court et projection : constantes `C`, `netAt`, `W`, `H`, `cam`, `cosP`, `sinP`, `proj`, `unproj`.
- Physique : `newBall`, `stepBall`, `predict`, `solveShot`, `solveApex`, `STEP` (1/240).
- Entrées : `Input`, `GAME_CODES`, `moveKeysLabel`, `setDevice`, listeners clavier/souris/manette, `pollPad`, `padPressed`, `padDown`, `readActions` (sauf `mute`, voir 3.2), `toLogical`.
- Règles : `idx`, `PT`, `inServiceBox`, `onBounce`, `secondBounce`, `onNet`, `scoreLine`, `fault`, `letServe`.
- Déroulé : `startPoint`, `holdBall`, `toss`, `serveHit`, `onShotLeaves`, `canHit`, `tryHit`, `executeHit`, `matchInput`, `playerStep`, `accelTo`, `simStep`.
- Visée : `playerAim`, `playerServeAim`.
- IA : `aiPlan`, `aiChooseShot`, `aiAfterHit`, `aiServeChoice`, `aiStep`.
- Effets et rendu : `spawnDust`, `floatText`, `banner`, `Render.frame`, `shade`, `quad`, `rectG`, `drawNet`, `shadowEllipse`, `seg`, `dot`, `drawMarks`, `drawFx`, `drawTexts`, `drawNight`, `resize`.
- Boucle : `frame` (avec `Game.cool`), `STEP`, `window.__bdb` renommé `window.__nmTennis` (pour les tests).
- UI : `UI.show/hide/items/paint/nav/activate/padConfirm/padBack/key`, `refreshHints`, `hintSet`, `esc`, listeners `UI.el` (navigation clavier/manette/souris des menus).
- Écrans : `Screens.controls`, `Screens.pause`, `Screens.confirmQuit` (adaptés, voir 3.2).

### 3.2 MODIFIER

| Élément | Modification |
|---|---|
| `SURF` | Supprimer `clay, grass, hard, indoor, night`. Ajouter `SURF.noel` (section 7.1). `Game.surf = SURF.noel` |
| `BASE_STATS` | Remplacée par `santaStats()` : valeurs en 5.1. Plus de `computeStats`, `RACKETS`, `PERKS`, `UPGRADES` |
| `ARCH` | Supprimer les 6 archétypes ; ajouter `ARCH.fouettard` (4.1) |
| `oppStats(o, r)` | Garder la formule, appelée avec `r = 2` fixe, puis `fouettardStats(rage, assist)` applique les multiplicateurs de colère (4.3-4.4) |
| `makePlayer` | Inchangé, mais `look` reçoit les nouveaux champs (7.3) |
| `startMatch(opp, surf, round)` | Devient `startSet()` : pas de `Game.run`, `server: -1`, `gamesToWin: TUNING.gamesToWin`, ajoute `M.rage = 0`, `M.santaStreak = 0`, `M.foStreak = 0`, `M.tauntT = 0`, `M.t0 = performance.now()`. Retirer `st.serveStart`. Bannière d'entrée : « Le Défi » / « Premier à 4 jeux » |
| `endPoint` | Retirer `Game.run.pointStars++`, `P.st.vampire` reste (Santa a `vampire = 1`). Remplacer les bannières par celles de 7.5 + répliques (4.5). Appeler `updateRage()` (4.3) |
| `finishMatch(won)` | Devient `onSetEnd(won)` : victoire -> cinématique de fin puis `NM.victory`; défaite -> modal de défaite (section 1) |
| `serveHit`, `executeHit` | Textes `'FOUDRE !'` -> `'BOULE DE NEIGE !'` (Santa) / `'COUP DE FOUET !'` (Fouettard) ; `'Ligne fantôme'` -> `'Coup de pouce du lutin'` ; sons (7.4) ; effets (4.2, 5.2) |
| `drawPlayer` | Ajouter : jambes `L.legs\|\|L.skin`, chaussures `L.shoe\|\|'#f4f4f0'`, ceinture, chapeau/capuche, barbe, yeux du Fouettard, pompon (spécification 7.3) |
| `drawBall` | Couleurs lues dans `Game.surf.ball` / `Game.surf.ballSpecial` au lieu de `'#dcef3a'` et `rgba(220,239,58,..)` ; traînée de la balle spéciale selon qui l'a frappée (`b.lastHitBy`) |
| `drawReticle` | Couleur `rgba(244,201,93,0.9)`, étiquette `special: 'BOULE DE NEIGE'`, `drive: 'FRAPPE'` |
| `drawGround` | Texte de panneau `'JOYEUX NOËL  ·  NOËL MOMO  ·  JOYEUX NOËL'` ; ajouter `drawGarland()` et `drawTrees()` (7.2) |
| `Render.buildCourt` | Tribune de lutins (7.2) ; reconstruite car `crowdSurf` change |
| `Render.frame` | Ajouter `drawSnow(dt)` après `drawTexts`, `drawGarland()`, entrées `ents` pour sapins et lutin arbitre |
| `UI.updateHUD` | Retirer `#upgstrip` et `Game.run` ; `#nm0` = « Père Noël », `#nm1` = « Père Fouettard » ; `#tagRound` = « Chapitre 1 » ; `#tagSurf` = « Court de glace · premier à 4 jeux » ; libellé jauge « Focus » -> « Magie » |
| `refreshHints` / `hintSet` | « Foudre » -> « Boule de neige » ; ajouter `[Échap, 'Pause']` (déjà présent) |
| `Screens.controls` | Texte « Foudre (Focus plein) » -> « Boule de neige (Magie pleine) » ; bloc « Focus » réécrit (« Chaque frappe remplit la jauge de Magie. Pleine, elle permet la Boule de neige : un coup très rapide que le Père Fouettard lit mal. ») |
| `Screens.pause` | Boutons : `Reprendre`, `Commandes`, `Son`, `Recommencer le set` (avec confirmation), `Retour au hub` (`NM.goHub()`). Pendant le tutoriel : `Passer le tutoriel` |
| `AudioFX` | Garder `unlock, noise, tone, hit, bounce, net, crowd, groan, whistle`. `special()` remplacé (7.4). Mute : voir ci-dessous |
| CSS `:root` | Variables recolorées (7.1) ; polices `Mountains of Christmas` (titres, bannières) + `Nunito` (texte, tableau de score) à la place de `Big Shoulders Display` / `Archivo` |

**Mute / touche M.** `core.js` gère déjà `KeyM` (`NM.toggleMute`). Il faut donc **supprimer** `mute: p('KeyM')` dans `readActions`, le `if (act.mute) UI.toggleMute()` dans `matchInput` et dans `frame`, ainsi que `UI.toggleMute`/`Meta.data.muted`. À la place, au début de `frame`, appeler `AudioFX.setMuted(NM.load().muted)` (peu coûteux). Le bouton « Son » des menus appelle `NM.toggleMute()`. Sans cela la touche M s'annule elle-même (double bascule).

### 3.3 RETIRER
- Roguelite et méta-progression : `UPGRADES`, `RACKETS`, `PERKS`, `Meta`, `SAVE_KEY`, `Run` (`start`, `play`, `onMatchEnd`, `afterResult`, `choose`, `reroll`, `abandon`), `rollUpgrades`, `prepNext`, `computeStats`, `setIdleScene` (remplacé par `setIdlePose()` qui place les deux personnages pour les cinématiques).
- Tournoi : `ROUNDS`, `OPP_NAMES`, `BOSS_NAME`, `SHIRTS`, `SKINS`, `HAIRS`, `roundLabel`, `Game.run`, `Game.demo`.
- Écrans : `Screens.title` (remplacé par l'écran d'accueil du chapitre, 8.1), `racket`, `locker`, `bracket`, `result`, `upgrade`, `confirmQuitBracket`, `runover`, `victory`.
- `UI.act` : cas `new`, `title`, `locker`, `racket`, `startRun`, `buyPerk`, `buyRacket`, `play`, `continue`, `pickUpg`, `reroll`, `quitYes`, `quitRun`, `quitRunYes`, `bracket`, `full` (le plein écran reste facultatif).
- HUD : `#upgstrip`, `.upg-strip`, CSS `.cards/.card/.bracket/.ladder/.opp/.bars/.ctrl-wrap` inutilisé hors `Screens.controls`.
- Étoiles et pièces : `BASE_STATS.coinMul`, `run.pointStars`, `run.stars`.
- Statistiques de `Game.M.stat` : **garder** (`won, lost, aces, winners, perfects`), elles servent au score (8.4).
- `BASE_STATS` : champs `dropDead`, `luckyNet`, `ghost`, `vampire`, `aiSlow`, `returnBoost`, `serveStart`, `specialReact`, `perfectWin`, `aiReactPen` **restent** dans `santaStats()` car le moteur les lit (`stepBall`, `executeHit`, `onShotLeaves`, `aiPlan`...) ; ne pas les supprimer, seulement fixer leurs valeurs (5.1).

---

## 4. Le Père Fouettard (IA)

### 4.1 Archétype et stats de base

```js
ARCH.fouettard = { name: 'Le Père Fouettard',
  desc: 'Frappe fort, lit bien le jeu, perd son sang-froid quand il est mené.',
  speed: 1.08, power: 1.10, err: 0.88, risk: 0.65, react: 0.90,
  net: 0.20, lob: 0.12, drop: 0.10, spin: 0.55, special: true };
```

`oppStats({arch:'fouettard'}, 2)` (r = 2 fixe) donne, arrondi :

| Stat | Valeur de base (colère 0) | Santa (comparaison) |
|---|---|---|
| `speed` | 5,84 | 5,80 |
| `accel` | 31 (26 + 2 x 2,5) | 31 (glace) |
| `power` | 24,2 | 23,5 |
| `err` | 0,72 | 0,62 |
| `reach` | 1,29 | 1,38 |
| `react` | 0,238 s | n/a (humain) |
| `servePower` | 26,4 | 28 |
| `serveErr` | 0,46 | 0,42 |
| `mistake` | 0,088 | n/a |
| `risk` / `net` / `lob` / `drop` / `spin` | 0,65 / 0,20 / 0,12 / 0,10 / 0,55 | n/a |
| `special` | true, `specialMul = 0.88` (coup plus lisible que la Foudre de BdB), `focusGain = 0.8` | |

Lecture du profil : légèrement plus puissant et un peu plus rapide, mais moins précis et moins endurant en tête que Santa. Il joue du fond de court, monte au filet 20 % du temps (il faut le lober), tente parfois une amortie quand Santa est reculé (`P.y < -11`), varie avec du slice (15 %).

### 4.2 Coup spécial : « Coup de Fouet »

- Mécanique inchangée : la jauge `A.focus` monte de `7 x focusGain` par frappe (5,6 avec 0,8) ; à 100, `aiChooseShot` remplace un `drive`/`slice` par `special` avec probabilité **0,55** (au lieu de 0,6). Cadence attendue : un Coup de Fouet environ tous les 5 à 6 points au départ, plus souvent en colère.
- Puissance : `power * 1.58 * 0.88` (environ x1,39 un drive normal). Dans `executeHit`, `err *= 1.45` et `reach` de l'IA x0,75 pour **les balles spéciales reçues** sont conservés (donc Santa renvoie la Boule de neige avec avantage).
- **Annonce (télégraphie)** : quand `A.focus >= 100`, ses yeux passent à `#d7263d` et pulsent (sinus 8 Hz, comme l'anneau de focus de `drawPlayer`), un fouet claque : `AudioFX.noise(0.12, 5200, 0.8, 0.35, 'highpass')` une seule fois à l'instant où la jauge atteint 100, et le texte flottant « Il prépare son fouet ! » (`floatText`, couleur `#d7263d`).
- À la frappe : bannière `COUP DE FOUET !` + réplique (4.5), `Game.shake = 0.35`, texte flottant « COUP DE FOUET ! » `#ff6a1a`. Balle : traînée orange braise `rgba(255,106,26,..)` (`Game.surf.ballFo`), halo `rgba(255,106,26,0.25)`.
- Son : claquement de fouet `noise(0.1, 5200, 0.8, 0.4, 'highpass')` + `tone(150, 0.3, 0.25, 'sawtooth', 0.4)`.

### 4.3 Évolution : la colère (rage)

`M.rage` entier de 0 à 3, recalculé par `updateRage()` à la fin de chaque point :

`rage = min(3, M.games[0] + (M.games[0] > M.games[1] && M.foStreak >= 2 ? 1 : 0))`

où `M.games[0]` = jeux de Santa, `M.foStreak` = points consécutifs perdus par le Fouettard dans le jeu en cours (remis à 0 quand il en gagne un). La colère ne redescend jamais pendant le set (sauf si le jeu est rejoué par une revanche).

Multiplicateurs appliqués à `A.st` au `startPoint` (reconstruit `A.st = fouettardStats(M.rage, Game.assist)`) :

| Colère L | `speed` | `power` | `react` | `err` | `mistake` | `focusGain` |
|---|---|---|---|---|---|---|
| 0 | x1 | x1 | x1 | x1 | x1 | 0,80 |
| 1 | x1,03 | x1,04 | x0,94 | x1,07 | x1,30 | 0,95 |
| 2 | x1,06 | x1,08 | x0,88 | x1,14 | x1,60 | 1,10 |
| 3 | x1,09 | x1,12 | x0,82 | x1,21 | x1,90 | 1,25 |

(avec `react >= 0,17`). Principe : il frappe plus fort et réagit plus vite, mais fait **bien plus de fautes** : le joueur qui tient le rythme est récompensé, le joueur qui s'affole aussi.

Signes visibles à chaque palier : L1 yeux `#d7263d` fixes + fumée grise (`spawnDust` avec `col '#8a8a8a'`, 2 particules/s au-dessus de la capuche) ; L2 + il tape du pied (léger `Game.shake = 0.08` à chaque début de point) ; L3 + étincelles orange (`col '#ff6a1a'`) et bannière « FURIE ! ». La bannière de montée de palier : voir 4.5.

### 4.4 Aide après défaite (`Game.assist`, 0 à 2)

Appliquée dans `fouettardStats` : `speed x(1 - 0.03a)`, `power x(1 - 0.04a)`, `err x(1 + 0.08a)`, `react x(1 + 0.08a)`. `Game.assist` est incrémenté à chaque défaite, remis à 0 à la victoire et au rechargement de la page.

### 4.5 Répliques et bannières

Toute infobulle de commentaire (réplique, colère, conseil, enjeu du point) **met le jeu en pause jusqu'au clic** (ou Entrée / J, ou A à la manette) ; les annonces brèves (score seul, faute, let) défilent sans pause. Toutes s'affichent avec `banner(titre, sous-titre)` : le **titre** est l'événement (« Point », « Ace ! »...), le **sous-titre** (`#banSub`) porte la réplique de 46 caractères maximum, préfixée du nom pour le Fouettard. Règles anti-lassitude : pas de réplique pendant le tutoriel ; maximum une réplique tous les **6 s** (`M.tauntT`) sauf jeu/set/coup spécial (toujours affichés) ; sur un point simple, probabilité 50 % (Fouettard marque) et 35 % (Santa marque) ; on tire sans répétition immédiate (garder l'indice précédent par catégorie).

Format du sous-titre : `Père Fouettard : « ... »` pour le Fouettard, `Père Noël : « ... »` pour Santa.

**Le Fouettard marque un point (3 variantes minimum, 5 fournies)**
1. « Même un lutin renverrait mieux ! »
2. « Ta liste de cadeaux va fondre ! »
3. « Des coups de fouet pour tout le monde ! »
4. « Ho ho... aïe ? Tu as mal, vieil homme ? »
5. « Pas de charbon ? Tiens, sers-toi ! »

**Santa marque un point**
1. « Ho ho ho ! Bien joué, moi. »
2. « Un petit cadeau pour toi ! »
3. « La magie de Noël, ça marche ! »
4. « Jingle bells, jingle balles ! »

**Le Fouettard fait une faute / double faute**
1. « Pfff ! Le court est glissant ! »
2. « C'est la faute du filet ! »
3. « Personne n'a vu, hein ? »
4. « Ce lutin juge de ligne est vendu ! »

**Le Fouettard prend un ace de Santa**
1. « Quoi ?! Il était où, ce lutin ? »
2. « Tricheur ! Triiicheur ! »
3. « Je n'ai même pas vu passer la balle ! »

**Santa subit un ace du Fouettard**
Santa : « Aïe ! Il sert comme un reptile... »
Santa : « Je vais devoir m'échauffer plus. »

**Coup de Fouet (à la frappe)**
1. « Sens le fouet de Noël ! »
2. « Prends ça, gros bonhomme rouge ! »
3. « HA HA HA ! Renvoie-moi ça ! »

**Boule de neige de Santa (à la frappe)**
Santa : « Prends une boule de neige ! »
Santa : « Ho ho HO ! »

**Fin de jeu gagné par le Fouettard**
1. « Un jeu pour moi, zéro cadeau pour toi ! »
2. « Noël rétrécit à vue d'œil ! »

**Fin de jeu gagné par Santa**
1. « Un jeu pour Noël ! »
2. « Père Fouettard : « Ça ne compte pas ! » » (sous-titre : « Il boude déjà. »)

**Break (Santa prend le service du Fouettard)** - titre « Break ! », sous-titre « Père Fouettard : « Impossible ! Mon fouet a glissé ! » »

**Montée de colère** (titres)
- L1 : « Il s'énerve ! » / sous-titre « Il serre son fouet... »
- L2 : « Il bout ! » / « De la fumée sort de sa capuche. »
- L3 : « FURIE ! » / « Père Fouettard : « JE VAIS TOUT CASSER ! » »

**Balle de set** : titre « Balle de set ! » (pour Santa : sous-titre « Plus qu'un point pour sauver Noël ! » ; pour le Fouettard : « Noël est en danger ! »). **Jeu en or** (7e jeu à 3-3) : titre « Jeu en or ! », sous-titre « Celui qui le gagne gagne Noël. »

**Défaite du set (modal)** et **victoire** : section 8.

---

## 5. Le Père Noël (joueur)

### 5.1 Stats (`santaStats()`)

```js
const santaStats = () => ({
  speed: 5.8, accel: 31, power: 23.5, err: 0.62, reach: 1.38, stamMax: 120, stamRegen: 22,
  servePower: 28, serveErr: 0.42, chargeTime: 0.8, focusGain: 1.15, topspin: 0.45,
  dropDead: false, luckyNet: true, ghost: 0.12, vampire: 1, aiSlow: 1, returnBoost: 0.08, serveStart: 0,
  coinMul: 1, specialMul: 1.1, specialReact: 0.15, perfectWin: 0.24, aiReactPen: 0,
});
```

Différences avec `BASE_STATS` et pourquoi : plus lent mais avec plus de portée et plus de Souffle (silhouette lourde, bras longs) ; timing parfait un peu plus large (0,24 s au lieu de 0,20) pour un public familial ; `focusGain` 1,15 pour que la Boule de neige arrive vers 12 frappes (ou 6 timings parfaits). `accel` baissé (31 vs 34) pour un léger effet « glace » (le Fouettard a la même).

### 5.2 Coup spécial : « Boule de neige »

- Remplace « Foudre » partout (touches inchangées : F / I / Y, jauge de **Magie** à la place de Focus).
- Mécanique : celle du `special` de BdB (`power x 1.58 x specialMul` donc x1,74, `err x 0.5`, `clear 0.06`, le Fouettard réagit plus tard : `specialReact` 0,15 s et sa `reach` x0,75, `err x1.45`).
- Rendu : balle blanc-bleu (`SURF.noel.ballSpecial = '#dff3ff'`), halo `rgba(190,230,255,0.28)` de rayon x2,6, traînée plus longue (16 points déjà prévus) en `rgba(223,243,255,..)`.
- Effets : `Game.shake = 0.3`, texte flottant « BOULE DE NEIGE ! » (`#dff3ff`), et à son premier rebond une gerbe de neige (`spawnDust(b.x, b.y, 16)` avec `col '#f5f7fb'`, durée x1,5).
- Son : `NM.sfx.jingle()` + `AudioFX.tone(1400, 0.35, 0.18, 'triangle', 0.4)` (swoosh descendant) + `AudioFX.noise(0.3, 3500, 0.6, 0.2, 'highpass')`.

### 5.3 Bonus et aides (tous passifs, sans écran de choix)

| Nom affiché | Mécanique BdB réutilisée | Effet |
|---|---|---|
| Bonne étoile | `luckyNet: true` | Les balles de Santa qui touchent la bande du filet passent toujours |
| Coup de pouce du lutin | `ghost: 0.12` | Les balles de Santa dehors de moins de 12 cm sont annoncées bonnes (texte flottant « Coup de pouce du lutin ») |
| Second souffle | `vampire: 1` | Chaque point gagné rend 40 de Souffle et 10 de Magie |
| Chocolat chaud | nouveau | À la fin de chaque jeu (gagné ou perdu), Souffle remis à 100 % et Magie +25 (bannière secondaire : « Chocolat chaud ! » en `floatText` sur Santa) |
| Cadeau de bienvenue | `returnBoost: 0.08` | +8 % de puissance sur retour de service |

Aucune de ces aides n'est nommée « bonus » à l'écran ; elles apparaissent seulement dans l'écran Commandes sous « L'équipement du Père Noël » (liste de 5 lignes).

---

## 6. Tutoriel intégré (échauffement)

**Déclenchement** : première visite du chapitre (`NM.load().settings.tennis.tutoDone` absent). Lancé après la cinématique d'intro, sur le même court. Toujours **passable** : touche `Entrée` pendant le tutoriel, ou bouton « Passer le tutoriel » dans l'écran de pause. Sur une revanche ou une rejouée, le tutoriel est sauté ; le bouton d'accueil « Échauffement » le relance à la demande.

**Mode technique** : `M.tuto = { step: 1..5, n: 0 }`. Aucun point n'est compté (`endPoint` est détourné vers `tutoAfterPoint()`). L'adversaire est le **Lutin Lanceur** (`A.look` = lutin : manteau vert `#1f7a4d`, bonnet rouge, pas de barbe), `A.st.react = 9` (il ne court jamais), `servePower 17`, `serveErr 0.12`, et il sert toujours dans la zone de Santa ; pas de retour ni de colère. Le HUD de score est masqué ; un bandeau `#tutoBox` (en haut au centre, 2 lignes) affiche le message, plus une pastille « Étape n/5 ». Un son `NM.sfx.ok()` joue à chaque réussite ; si l'étape n'est pas réussie au bout de **25 s**, le message pulse (animation `ban`) une fois et reste affiché.

Les libellés `{DEPL}`, `{FRAPPE}`, `{LOB}`, `{SLICE}`, `{SPEC}` suivent le périphérique détecté (`Input.device`) : clavier+souris : `ZQSD / WASD`, `Clic gauche`, `Clic droit`, `E`, `F` ; clavier seul : `flèches`, `J`, `K`, `L`, `I` ; manette : `Stick gauche`, `A`, `B`, `X`, `Y`. `{ESPACE}` = `Espace` / `RB`.

| # | Message exact (titre en gras, texte dessous) | Condition de réussite |
|---|---|---|
| 1 | **Bouge-toi, vieux bonhomme !** « Déplace-toi avec {DEPL}. Rejoins les 3 cercles dorés qui apparaissent sur le court. {ESPACE} : sprint (il use ton Souffle). » | Atteindre 3 cercles (rayon 0,6 m) apparus un à un en (0,-9), (3,-12), (-3,-5) |
| 2 | **Premier échange.** « Le Lutin Lanceur envoie une balle. Appuie sur {FRAPPE} avant qu'elle n'arrive : tu frappes tout seul quand elle passe à portée. » | 2 renvois qui retombent dans le court adverse (`onBounce`, 1er rebond côté Fouettard et dans les lignes) |
| 3 | **Vise le coin.** « Dirige la balle avec la souris (ou la direction tenue, ou le stick droit). Touche le cercle doré, côté adverse. » Un cercle doré de rayon 1,8 m apparaît en (±3, 9) (alterne gauche/droite) | 2 rebonds dans le cercle |
| 4 | **Puissance et lob.** « Maintiens {FRAPPE} pour charger : plus de puissance, mais tu ralentis. Relâche tout de suite avant l'impact pour un timing PARFAIT. Puis essaie {LOB} : le lob passe par-dessus l'adversaire. » (les deux phrases s'affichent successivement : 4a puis 4b) | 4a : une frappe avec `charge >= 0.5` OU un « PARFAIT ! ». 4b : un lob (kind `lob`) qui retombe dans le court |
| 5 | **Le service.** « Premier appui sur {FRAPPE} : tu lances la balle. Deuxième appui : tu frappes, juste au sommet du lancer. Vise la zone en diagonale. » Le Lutin Lanceur se place en retour (mais ne bouge pas) ; la zone de service ciblée est surlignée en doré | 2 services dans la bonne zone (`inServiceBox` via `onBounce`) |
| 6 | **La Boule de neige !** « Ta jauge de Magie est pleine (la voilà !). Appuie sur {SPEC} pour envoyer une Boule de neige : un coup très rapide que le Père Fouettard lit mal. » La jauge `P.focus` est forcée à 100 au début de l'étape | 1 frappe `special` effectuée |

(Six écrans pour cinq « étapes » comptées : le service et la Boule de neige comptent chacun comme une étape ; la pastille affiche « Étape n/6 ». Durée visée : 1:45 en tout.)

**Fin du tutoriel** : bannière « À toi de jouer ! » / sous-titre « Père Fouettard : « Enfin ! J'ai failli m'endormir. » », puis `startSet()`. Enregistrement : `settings.tennis.tutoDone = true` via `NM.save({ settings })` (copier l'objet `settings` complet, `NM.save` ne fait qu'un `Object.assign` superficiel).

**Conseil contextuel** pendant le premier jeu du vrai set (affiché une fois, en bas de l'écran, avant un service ; le jeu est figé jusqu'au clic) : « Si une balle va dehors, laisse-la rebondir : le point est à toi. »

---

## 7. Habillage Noël

### 7.1 Surface et palette

```js
SURF.noel = {
  id: 'noel', name: 'Court de glace du Pôle Nord',
  cin: '#4f86b8', cout: '#2f5b88', stripe: null,
  line: '#f5f7fb', bounce: 0.70, fric: 0.82, dust: '#f5f7fb',
  wall: '#0d1b2e',
  crowd: ['#d7263d', '#1f7a4d', '#f4c95d', '#f5f7fb', '#8a5a3b'],
  ball: '#f4c95d', ballSpecial: '#dff3ff', ballFo: '#ff6a1a',
  night: true
};
```

`bounce 0.70` et `fric 0.82` sont proches de `SURF.hard` (0,71 / 0,80) : la jeu garde exactement le « feeling » BdB, déjà équilibré, avec juste une balle qui glisse un peu plus après le rebond. `drawMarks` : `Game.surf.id === 'clay' ? 0.3 : 0.12` doit devenir `Game.surf.id === 'noel' ? 0.18 : 0.12` (traces de glace grattée).

Variables CSS (`:root`) :

| Variable BdB | Valeur Noël |
|---|---|
| `--ink` | `#0d1b2e` |
| `--panel` | `#14294a` |
| `--panel-2` | `#1c3a63` |
| `--line` | `#2f4a72` |
| `--chalk` | `#f5f7fb` |
| `--muted` | `#a9bdd6` |
| `--ball` | `#f4c95d` (accents or : service, boutons principaux, halo, bannière) |
| `--clay` | `#d7263d` (jauge de Charge) |
| `--good` | `#4fd18a` |
| `--f-display` | `"Mountains of Christmas","Trebuchet MS",cursive` (titres, bannières) |
| `--f-body` | `"Nunito","Segoe UI",system-ui,sans-serif` (tableau de score en `font-weight:800`, jamais en Mountains of Christmas pour la lisibilité des chiffres) |

Le fond de page est `--ink`. Si Google Fonts est indisponible, le repli système ne doit rien casser (largeurs en `ch`/`min-width`, pas en pixels figés).

### 7.2 Décor

- **Ciel et fond** : la tribune pré-rendue (`Render.buildCourt`, canvas 2600x700) reste, avec : dégradé `wall` `#0d1b2e` -> `#1a2f4d`, et des **lutins** à la place des spectateurs : corps `crowd`, tête (couleurs de peau de BdB), **bonnet pointu** sur 65 % des figures (rouge `#d7263d` ou vert `#1f7a4d`, triangle de largeur `0.7 x sz` et de hauteur `1.1 x sz` au-dessus de la tête), quelques pompons blancs (20 %). Quelques bras levés (8 %) à rendre statiques.
- **Panneaux de fond** : texte `JOYEUX NOËL  ·  NOËL MOMO  ·  JOYEUX NOËL` (remplace la ligne BdB dans `drawGround`).
- **Guirlande lumineuse** `drawGarland()` : une chaînette (catenary simple) de `x = -11` à `x = 11`, `y = 18.5`, `z = 1.9 - 0.25 sin(...)`, 24 ampoules (rayon `0.05 x k`) colorées en séquence `#d7263d`, `#f4c95d`, `#1f7a4d`, `#62adff`. Clignotement doux : intensité `0.55 + 0.45 sin(Game.time x 2 + i x 0.9)` (2 Hz maximum, respecter `prefers-reduced-motion` : intensité fixe 0,9). Deux guirlandes latérales analogues sur `x = ±11`.
- **Sapins** `drawTrees()` : 8 sapins hors du court, à `(x, y)` = `(-13.2, -8)`, `(-13.2, 2)`, `(-13.2, 12)`, `(13.2, -8)`, `(13.2, 2)`, `(13.2, 12)`, `(-9, 20)`, `(9, 20)`. Hauteur 3,2 m (les latéraux), 2,6 m (le fond), 3 étages de triangles (vert `#1f7a4d` assombri en haut avec `shade(..., -0.15)` + neige blanche sur les bords `#f5f7fb`), étoile or `#f4c95d` au sommet, 6 boules (rouge/or) aux positions fixes. Ils sont ajoutés à `ents` (tri par `y`) pour passer devant/derrière les joueurs.
- **Lutin arbitre** : petite chaise haute en `x = 7.4, y = 0`, lutin vert assis au-dessus (hauteur 1,9 m), qui tourne la tête vers la balle (`Math.sign(ball.x - 7.4)`). Bonnet rouge. Décor pur.
- **Neige** `drawSnow(dt)` : 90 flocons en coordonnées écran (`W` x `H`), vitesse 30-80 px/s, dérive sinusoïdale, rayon 0,8-2,6 px, `rgba(255,255,255,0.8)`. Pas d'`NM.snow()` pendant le match (un canvas HTML de plus ferait doublon) ; `NM.snow({ z: 5 })` seulement sur les écrans de menu et de cinématique, `.stop()` au lancement du set.
- **Sol** : neige amoncelée autour du court (`cout` plus clair sur les 2 premiers mètres : `rectG(-14, -20, 14, 18.5, shade(s.cout, 0.18))` avant le court).
- **Filet** : inchangé mais bande blanche et petite guirlande rouge/verte en `drawNet` (3 ampoules fixes sur la bande supérieure).

### 7.3 Personnages (`look` pour `makePlayer` / `drawPlayer`)

`drawPlayer` reçoit de nouveaux champs optionnels (valeur de repli = comportement BdB) : `legs`, `shoe`, `belt`, `buckle`, `coat` (longueur), `hat`, `hatTrim`, `pompon`, `beard`, `eyes`.

```js
const LOOK_SANTA = {
  name: 'Père Noël', skin: '#f1c9a5',
  shirt: '#d7263d',   // manteau
  shorts: '#d7263d',  // bas du manteau (quad z 0.98 -> 0.70)
  legs: '#d7263d', shoe: '#1a1a1a', belt: '#1a1a1a', buckle: '#f4c95d',
  hair: '#f5f7fb', beard: '#f5f7fb',
  hat: '#d7263d', hatTrim: '#f5f7fb', pompon: '#f5f7fb',
  band: '#d7263d'    // cadre de raquette
};
const LOOK_FOUETTARD = {
  name: 'Père Fouettard', skin: '#c9a27e',
  shirt: '#2b1d14', shorts: '#1b1f2a',
  legs: '#1b1f2a', shoe: '#3b2a1f', belt: '#8a5a3b', buckle: '#9aa3ad',
  hair: '#111111', beard: '#111111',
  hat: '#3b2a1f', hatTrim: '#111111', pompon: null,
  eyes: '#f4c95d',    // devient '#d7263d' dès rage >= 1 ou focus plein
  band: '#8a5a3b'
};
const LOOK_LUTIN = { name: 'Lutin Lanceur', skin: '#f1c9a5', shirt: '#1f7a4d', shorts: '#14532d', legs: '#14532d', shoe: '#8a5a3b', belt: '#8a5a3b', buckle: '#f4c95d', hair: '#8a5a3b', hat: '#d7263d', hatTrim: '#f5f7fb', pompon: '#f4c95d', band: '#f4c95d' };
```

Spécification de dessin (dans `drawPlayer`, ordre de peinture) :
1. Jambes : `seg(..., 0.13 x k, L.legs || L.skin)`, chaussures `dot(..., 0.08 x k, L.shoe || '#f4f4f0')`.
2. Bas du manteau (`L.shorts`) puis manteau (`L.shirt`) comme BdB. Ceinture : `seg(J(-0.2,0,0.96), J(0.2,0,0.96), 0.045 x k, L.belt)` + boucle `dot(J(0,0,0.96), 0.035 x k, L.buckle)` (visible seulement pour le Fouettard, de face). Bande de fourrure blanche sur la bordure basse du manteau de Santa : `seg(J(-0.2,0,0.7), J(0.2,0,0.7), 0.04 x k, '#f5f7fb')`.
3. Bras, raquette : inchangés. Le cadre de raquette est `L.band` ; pour le Fouettard le manche est marron (`#6b4a2f`) pour évoquer un fouet de brindilles (3 petits traits dépassant du manche : `seg(Hd, Hd + (±0.1, 0.1) , 0.015 x k, '#8a5a3b')`).
4. Tête : `dot(hd, 0.13 x k, L.skin)`. **Santa** (vu de dos, `f > 0`) : la « chevelure » BdB devient `L.hair` blanc ; **barbe** = ellipse `L.beard` rayon `0.15 x k` x `0.12 x k` centrée en `hd + (0, 0.1 x k)`, dessinée **avant** la tête pour dépasser sur les côtés et sous la tête ; **bonnet** : triangle `J(-0.14,0,1.70), J(0.14,0,1.70), J(0.03,-0.08,2.08)` (rempli `L.hat`), bandeau `seg(J(-0.14,0,1.70), J(0.14,0,1.70), 0.05 x k, L.hatTrim)`, pompon `dot(J(0.03,-0.08,2.08), 0.05 x k, L.pompon)`.
5. **Fouettard** (vu de face, `f < 0`) : capuche = grand demi-cercle `L.hat` sur le dessus et les côtés de la tête (`arc` rayon `0.17 x k`, de `PI x 0.9` à `PI x 2.1`) + liseré `L.hatTrim` ; **barbe noire** : ellipse `L.beard` rayon `0.13 x k` x `0.17 x k` centrée en `hd + (0, 0.12 x k)` ; **yeux** : 2 petits points `dot(hd + (±0.045 x k, -0.02 x k), 0.022 x k, L.eyes)` (rouge incandescent si colère, avec léger halo `rgba(215,38,61,0.5)`) ; **sourcils** : 2 segments obliques en colère >= 2.
6. Anneau « focus plein » (BdB) : or `rgba(244,201,93,0.7)` pour Santa, rouge `rgba(215,38,61,0.7)` pour le Fouettard.

### 7.4 Sons (grelots)

| Événement | Son |
|---|---|
| Frappe de Santa | `AudioFX.hit(...)` (BdB) + `NM.sfx.jingle()` à volume faible uniquement si la frappe est PARFAITE ou spéciale |
| Santa marque un point | `NM.sfx.jingle()` + `AudioFX.crowd(1)` |
| Fouettard marque un point | `AudioFX.groan()` (BdB) |
| Jeu gagné par Santa | `NM.sfx.bell(1320)` puis `NM.sfx.bell(1760)` 0,15 s après |
| Jeu gagné par le Fouettard | `NM.sfx.ko()` |
| Ace de Santa | `NM.sfx.bell(1760)` + `AudioFX.crowd(1.5)` |
| Timing parfait | `NM.sfx.bell(2093)` très court (0,25 s, volume 0,08) |
| Boule de neige | voir 5.2 |
| Coup de Fouet | voir 4.2 |
| Rebond | `AudioFX.bounce` avec une fréquence un peu plus aiguë (`tone(180, ...)` au lieu de 120) : son de glace |
| Pas de musique de fond obligatoire ; en option, `NM.sfx.jingle()` à volume réduit toutes les 18 à 25 s pendant la pause entre deux jeux uniquement |
| Fin de set (victoire) | `NM.sfx.fanfare()` (déjà appelé par `NM.victory`) |

### 7.5 Textes de bannières (hors répliques de 4.5)

| Événement | Titre | Sous-titre |
|---|---|---|
| Début du set | « Le Défi » | « Premier à 4 jeux · Père Fouettard » |
| Point gagné (Santa / Fouettard) | « Point ! » / « Point adverse » | score `scoreLine()` |
| Ace de Santa | « Ace de Noël ! » | score |
| Gagnant | « Gagnant ! » | score |
| Faute, double faute, let, second service | « Faute » / « Double faute » / « Let » / « Deuxième balle » | comme BdB |
| Jeu gagné par Santa / Fouettard | « Jeu Noël ! » / « Jeu Fouettard » | `M.games[0] + '–' + M.games[1]` |
| Break | « Break ! » | voir 4.5 |
| Point décisif | « Point décisif » (comme BdB) | `Père Noël ou Fouettard ?` |
| Chocolat chaud | `floatText` « Chocolat chaud ! » sur Santa | |
| Victoire | « Jeu, set et Noël ! » | `M.games[0] + '–' + M.games[1]` |
| Défaite | « Set perdu » | `M.games[0] + '–' + M.games[1]` |

---

## 8. Cinématiques et intégration NM

### 8.1 Écran d'accueil du chapitre
`Screens.title` remplacé par : titre « Le Défi du Père Fouettard », sous-titre « Un set de tennis pour sauver Noël », `NM.snow({ z: 5 })`. Boutons (même style `.btn` BdB) : `Jouer` (primary, `data-default`), `Échauffement` (relance le tutoriel), `Commandes`, `Son` (`NM.toggleMute`), `Retour au hub`. Le bouton `Jouer` lance la cinématique d'intro si `settings.tennis.introSeen` est absent, sinon le set directement (tutoriel inclus si `tutoDone` est absent).

### 8.2 Cinématique d'intro (3 cartes, 25 s, passable)
Fond : le court de nuit, personnages en pose (`setIdlePose` : Santa en `(1.2, -12.6)`, Fouettard en `(-1.4, 12.6)`), `NM.snow`. Cartes avec fondu de 0,4 s, auto-avance 7 s, touche `Espace`/`Entrée`/clic pour avancer, `Échap` ou bouton « Passer » pour sauter. Texte de la carte en Mountains of Christmas 32 px, fond `#0d1b2eee`.

1. « Veille de Noël, Pôle Nord. Le traîneau est prêt, les rennes aussi... »
2. « Soudain, un rire grinçant. Le Père Fouettard débarque, un fouet de brindilles à la main. »
   Père Fouettard : « Ho ho ho ? Plutôt HA HA HA ! Un set de tennis, vieux bonhomme. Si tu perds, Noël est annulé ! »
3. Père Noël : « Mon cher Fouettard, je relève le défi. Que la fête commence ! »

Enregistrement : `settings.tennis.introSeen = true`.

### 8.3 Cinématique de fin (victoire, 15 s, passable)
Après la balle de set, 2 cartes sur le court enneigé :

1. Père Fouettard (par terre, fouet cassé) : « Impossible ! Tu as triché avec ta magie de Noël ! »
2. Narration : « Mais le mauvais perdant n'a pas dit son dernier mot. Pendant le match, il a tout saboté à l'atelier... »

Puis `NM.victory`.

### 8.4 Intégration `NM`

```js
function winSet() {
  const M = Game.M, s = M.stat;
  const lost = M.games[1];
  const score = Math.max(0, s.won * 10 + s.aces * 50 + s.perfects * 25 + (4 - lost) * 100);
  const stars = lost <= 1 ? 3 : lost <= 2 ? 2 : 1;
  const temps = Math.round((performance.now() - M.t0) / 1000);   // durée du set seulement
  NM.victory('01-tennis', { score, stars, temps, jeux: M.games.join('-') }, {
    title: 'Noël est sauvé... pour l\'instant !',
    body: 'Set gagné ' + M.games[0] + '–' + M.games[1] + ' · ' + '★'.repeat(stars) + '☆'.repeat(3 - stars) +
          '<br>Mais le Père Fouettard a saboté l\'atelier. Direction le Pôle Nord !'
  });
}
```

- `NM.victory` appelle `NM.complete` (l'écran propose « Continuer : L'Atelier sens dessus dessous » et « Retour au hub » : rien à ajouter).
- `NM.complete` conserve le meilleur `score` sur rejouer (déjà géré par `core.js`).
- **Bouton debug** : `NM.debugButton(debugWin)` en bas du script, avec :
  ```js
  function debugWin() { if (!Game.M) { Game.M = { games: [4, 0], stat: { won: 20, aces: 2, perfects: 3, lost: 0, winners: 0 }, t0: performance.now() - 300000 }; } else { Game.M.games = [4, 0]; } winSet(); }
  ```
  Il fonctionne depuis n'importe quel écran (menu, tutoriel, match) et termine le chapitre sans cinématique.
- Paramètres de test (actifs seulement si `NM.debug`) : `?games=N` (jeux pour gagner), `?notuto=1` (saute intro et tutoriel), `?rage=N` (colère initiale).
- `window.__nmTennis = { Game, UI, Input, predict, santaStats, fouettardStats, TUNING }` exposé pour les tests automatisés (comme `window.__bdb` dans BdB).
- Retour au hub : bouton d'accueil, bouton de pause, fin de défaite. `NM.goHub()` partout, jamais de `location.href` en dur.
- Sauvegarde : uniquement via `NM.save` / `NM.load`, entourée de try/catch (déjà fait par `core.js`) ; clé `settings.tennis = { introSeen, tutoDone }`.
- Chargement : `<link rel="stylesheet" href="../../shared/noel.css">` et `<script src="../../shared/core.js">` avant le script du chapitre ; polices Google Fonts `Mountains of Christmas` et `Nunito` (seul CDN autorisé). Aucun autre fichier : le chapitre n'a pas d'assets.

---

## 9. Critères d'acceptation

Cocher chaque ligne lors du test.

### Structure et intégration
- [ ] `levels/01-tennis/index.html` s'ouvre sans erreur console, charge `../../shared/noel.css` et `../../shared/core.js`, aucune dépendance externe hors Google Fonts.
- [ ] L'écran d'accueil propose Jouer, Échauffement, Commandes, Son, Retour au hub ; neige visible ; tout se commande au clavier (flèches/Entrée), à la souris et à la manette.
- [ ] La victoire appelle `NM.victory('01-tennis', ...)` ; `NM.isDone('01-tennis')` devient vrai ; l'écran propose « Continuer : L'Atelier sens dessus dessous » et « Retour au hub ».
- [ ] La sauvegarde est écrite sous la clé `noel-momo-v1` uniquement (aucune clé `balle-de-break-v1` créée).
- [ ] `?debug=1` affiche un bouton `#nm-debug-finish` ; son clic termine le chapitre depuis le menu, le tutoriel et le match.
- [ ] La touche M coupe/rétablit le son **une seule fois par appui** et l'état est conservé après rechargement.
- [ ] Échap / P / Start ouvre la pause avec : Reprendre, Commandes, Son, Recommencer le set (confirmation), Retour au hub (et Passer le tutoriel pendant l'échauffement). Le jeu est vraiment arrêté en pause ; changer d'onglet déclenche la pause (`blur`).

### Format du set
- [ ] Le set démarre à 0-0, Santa sert le jeu 1 ; le Fouettard sert le jeu 2 ; l'alternance se poursuit.
- [ ] Un jeu se gagne à 4 points ; à 40-40 le bandeau « Point décisif » apparaît et le point suivant désigne le vainqueur du jeu.
- [ ] Le set s'arrête dès qu'un joueur atteint 4 jeux ; à 3-3 la bannière « Jeu en or ! » s'affiche et le 7e jeu est servi par Santa.
- [ ] Sans `?games`, aucun set ne dépasse 7 jeux (test sur 10 sets simulés avec `?debug=1&games=4`).
- [ ] Deux fautes de service consécutives = double faute et point adverse ; un let rejoue le service.
- [ ] Durée mesurée d'un jeu : entre 40 et 75 s en moyenne sur 10 jeux ; durée totale première partie : 7 à 10 min (intro + tutoriel + set + victoire).

### Gameplay conservé
- [ ] Déplacement ZQSD **et** WASD (testé sur AZERTY et QWERTY), flèches, stick ; sprint consomme 30 de Souffle ; charge ralentit à 55 % ; timing parfait affiche « PARFAIT ! ».
- [ ] Service en deux appuis (lancer puis frappe), balle 2 si faute, pas de double faute sur la balle 2 d'un service correct.
- [ ] Lob, slice, amortie (viser court avec slice) et smash (balle > 2,25 m en drive) fonctionnent comme BdB.
- [ ] Après un rebond valable, une touche contre le mur du fond du Père Fouettard compte comme la deuxième : point pour le Père Noël.
- [ ] La balle rebondit avec les valeurs `bounce 0.70` / `fric 0.82` (test : un drive neutre rebondit entre 0,7 et 0,9 m de haut au 1er rebond, comparable à `SURF.hard`).
- [ ] La Boule de neige se déclenche à Magie = 100 avec F / I / Y, affiche « BOULE DE NEIGE ! », balle blanc-bleu avec gerbe de neige au rebond ; « Focus insuffisant » reste affiché sous une autre forme (« Magie insuffisante ») quand la jauge n'est pas pleine.

### Père Fouettard
- [ ] `A.st` à colère 0 correspond au tableau 4.1 (tolérance 1 %).
- [ ] La colère passe à L1 après le premier jeu perdu, L2 après le second, L3 après le troisième ; `fouettardStats` applique les multiplicateurs de 4.3 (vérifier `Game.A.st.mistake` à chaque palier).
- [ ] Yeux rouges, fumée et bannière « Il s'énerve ! » / « Il bout ! » / « FURIE ! » apparaissent aux paliers correspondants.
- [ ] Le Coup de Fouet : annonce visuelle et sonore avant la frappe, bannière « COUP DE FOUET ! », balle orange, vitesse environ x1,39 un drive normal ; il survient en moyenne une fois par jeu (sur 5 jeux simulés).
- [ ] Au plus une réplique tous les 6 s sauf événements majeurs ; aucune réplique n'apparaît pendant le tutoriel ; aucune réplique identique deux fois de suite.
- [ ] Après 1 défaite, `Game.assist === 1` et les stats du Fouettard sont réduites selon 4.4 ; la victoire remet `assist` à 0.

### Habillage
- [ ] Court de glace bleu, lignes blanches, balle dorée lisible sur le court et dans la tribune ; sapins, guirlande clignotante (2 Hz max), lutins avec bonnets dans la tribune, lutin arbitre, neige qui tombe.
- [ ] Père Noël : manteau rouge, bonnet à pompon, barbe blanche visible ; Père Fouettard : manteau brun foncé, capuche, barbe noire, yeux dorés puis rouges.
- [ ] Textes en français partout (aucun « Foudre », « Focus », « Terre battue », « Tournoi », « Raquette » ne subsiste à l'écran) ; panneaux « JOYEUX NOËL ».
- [ ] Les grelots (`NM.sfx.jingle`) retentissent quand Santa marque ; la cloche à la fin d'un jeu gagné.
- [ ] Mise en page correcte de 1280x720 à 1920x1080 et en 390x844 en portrait ; aucun défilement parasite ; 60 i/s sur un portable moyen (pas de chute > 5 i/s lors des effets de neige).

### Tutoriel et cinématiques
- [ ] À la première visite : intro (3 cartes) puis tutoriel (6 écrans) puis set ; à la deuxième visite : intro et tutoriel sautés.
- [ ] Le tutoriel peut être passé par Entrée ou « Passer le tutoriel » ; une fois terminé ou passé, `settings.tennis.tutoDone` vaut `true`.
- [ ] Les libellés de touches du tutoriel changent selon clavier+souris / clavier seul / manette.
- [ ] Les messages sont exactement ceux de la section 6 (copier-coller du texte comme chaînes du code).
- [ ] La cinématique de fin apparaît avant l'écran `NM.victory` et peut être passée.

### Défaite sans punition
- [ ] En perdant le set (4 jeux du Fouettard), le modal de défaite s'affiche avec « Revanche ! » et « Retour au hub » ; aucun `NM.complete` n'est appelé et `NM.isDone('01-tennis')` reste inchangé.
- [ ] « Revanche ! » relance un set à 0-0 immédiatement (sans intro, sans tutoriel) ; le Fouettard est un peu affaibli (`assist`).
- [ ] Le score `NM.complete` après victoire conserve le meilleur score si le chapitre est rejoué.


## Mise à jour du 23/12/2026 : visée à la manette

Un viseur est affiché en permanence sur le court adverse, quels que soient le périphérique et le réglage d'aide à la visée. Le stick droit le déplace (lent si on pousse peu, rapide à fond ; sensibilité et inversion des Paramètres respectées), il reste où on le laisse et ne sort pas du court. Au service, il est limité au carré de service. Il se recentre au début de chaque point. Le stick gauche ne sert plus qu'à courir. Doré : la balle vient vers toi ou tu sers ; blanc : tu peux déjà placer le prochain coup.
