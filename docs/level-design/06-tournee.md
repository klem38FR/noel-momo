# Chapitre 6 : La Tournée (phase finale)

Dossier de jeu : `levels/06-tournee/` (`index.html`, éventuellement `tournee.js`, `city.js`). Base technique : `reference/ciel-libre.html` (désigné « CL » ci-dessous). Durée cible : **8 à 10 min** de jeu, plus 1 min 30 de cinématique et de crédits.

Résumé : le joueur pilote le traîneau du Père Noël tiré par 9 rennes, de nuit, au-dessus d'une petite ville enneigée. Il lâche des cadeaux dans les cheminées marquées d'un faisceau lumineux. Quatre quartiers de difficulté croissante, un chrono de nuit (la lune avance), jamais de game over.

Conventions : unités en mètres et secondes ; repère monde `+X` est, `+Y` haut, `-Z` nord ; le « avant » d'un modèle est `-Z` (comme CL). Tous les nombres de ce document sont des valeurs de départ à mettre dans un objet `C` (constantes, en tête de fichier) pour être réglables.

---

## 1. Ce qu'on garde, modifie, retire de CL

### 1.1 À garder tel quel (copier)

| Élément de CL | Remarque |
|---|---|
| Maths : `clamp add sub mulS dot cross len norm lerp3`, `Q` (quaternions), `modelMat`, `perspective`, `viewMat`, `mat4mul`, `IDENT` | inchangé |
| `hash2`, `vnoise` | inchangé (sert au relief doux et aux étoiles) |
| `compile`, `P_MAIN`, `P_SKY`, `skyBuf`, `A_POS/A_NRM/A_COL/A_SKY`, `bindMesh`, `draw` | `P_MAIN` et `P_SKY` modifiés (voir 1.2) |
| `Builder` (`tri quad box sphere pyramid torus`), `Mesh` | inchangés ; ajouter `Builder.append(model, M, tint)` (voir 1.4) |
| `buildBall`, `buildCloud` | les nuages deviennent les « nuages magiques » (recharge) et le décor |
| `particles` (+ boucle dans `update`) | utilisées pour fumée, étincelles, confettis |
| Entrées : `keys`, `input`, `pad`, `readInputs`, `pollPad`, `dz`, pointer lock (`requestLock`), `stickMove/stickEnd`, tactile (`touch`, `tZone`, `holdBtn`, `updateTouchUI`), `rumble` | remappées (voir 4.1) |
| `resize`, `readSafe`/`SA` (zones de sécurité), `panel`, `roundRect`, `txt`, `project`, `fmtTime`, `escapeHtml` | HUD réutilise ces utilitaires |
| `Audio` (`init`, `apply`, `update`, `chime`), `mtof`, `Music` (séquenceur à pas de 16e) | branché sur `NM.sfx` (voir 6.5) ; `boom` supprimé ; alarme de décrochage `beep` supprimée |
| Boucle `frame(now)` et plafonnement `dt ≤ 0.05` | inchangé |
| `ensureTerrain` / `buildTerrain` (fenêtre de terrain recentrée sur le joueur, `terrainBuilder`, `triColor`) | modifiés (relief, couleurs, pas d'arbres procéduraux) |
| `updateCamera` (lissage `cam.off`, `cam.up`, `shake`) | décalages et vues modifiés |

### 1.2 À modifier

| Élément | Modification |
|---|---|
| `heightAt(x,z)` | remplacé par `cityHeight(x,z)` (voir 2.4). Plus de montagnes de 1500 m. `meshHeight` reste (hauteur exacte du maillage) mais appelle `cityHeight`. `groundAt = meshHeight` (plus de `max(...,0)` : pas d'eau). |
| `CELL, NCELL, HALF` | `CELL = 48`, `NCELL = 100` (fenêtre 4800 m, demi-fenêtre 2400 m = distance de brouillard). Seuil de reconstruction de `ensureTerrain` : 900 m au lieu de 1500. |
| `triColor(h,ny,x,z)` | neige : `[0.93,0.95,1.0]` (plat), pentes raides `[0.62,0.68,0.80]`, bois/roche affleurante jamais. Variation `hash2` ±0.03. |
| `SUN`, `FOG` (constantes) | deviennent `let MOON` (direction) et `let FOG` (couleur), recalculés chaque frame par `updateNight(t)` (voir 6.1). |
| `P_MAIN` fragment | éclairage nocturne : ajouter `uniform vec3 uSunCol, uAmbLo, uAmbHi`. `amb = mix(uAmbLo,uAmbHi,n.y*0.5+0.5)` ; `c = mix(base*(amb+uSunCol*d), base, uEmit)`. Valeurs : `uAmbLo=[0.10,0.12,0.20]`, `uAmbHi=[0.22,0.30,0.46]`, `uSunCol=[0.50,0.62,1.0]*0.55` (lune). Fog : garder `mix(c,uFog,f*(1.0-uEmit*0.6))`. |
| `P_SKY` fragment | zénith nuit, étoiles, lune, aurore (GLSL en 6.2). |
| `render()` | brouillard `uFogNear=300`, `uFogFar=2600` ; suppression de `M_WATER`, de `M_RING`, de l'avion ; ajout des chunks de ville, du convoi, des cibles, des cadeaux, du prédicteur ; nuages magiques. Plan proche de la caméra `0.4`, lointain `5000`. |
| `game` | nouvel objet d'état (voir 5.1). Les états : `'title' | 'intro' | 'playing' | 'paused' | 'district_end' | 'cinematic' | 'credits' | 'over'` (`'over'` = écran de victoire). Supprimer `'menu'`, `'crashed'`, `mode`. |
| `plane` | renommé `sleigh` : `{pos,q,speed,vs,throttle,pr,rr,yr,vel,visible,hit,inv,stun}` (voir 1.3). |
| `updateCamera` | vues : `cam 0` poursuite `[0,6.5,26]` (regarde 40 m devant), `cam 1` haute `[0,22,34]`, `cam 2` **plongeante** (pour viser) : œil à `+[0,38,14]` au-dessus du traîneau, regarde le point situé 26 m devant et 30 m en dessous. FOV : `1.08 + clamp((speed-22)/60,0,0.2)`. Plus de vue cockpit. Écran titre : orbite autour du traîneau au-dessus du sapin géant (garder `cam.orbit`). |
| `onKeyAction`, `onPadButton` | nouvelles touches (4.1). Supprimer la gestion de `KeyM` (déjà gérée par `NM`, sinon double bascule). |
| `drawHUD` | réécrit (section 5.4). |
| `settings` | `{invert,sens,aide}` stockés via `NM.save({settings: Object.assign({}, NM.load().settings, {tournee: {...}})})` (attention : `NM.save` fait un `Object.assign` superficiel, il écraserait les réglages des autres chapitres). Ne plus utiliser `localStorage` directement ni les clés `cielLibre.*`. |
| Écrans HTML (menu, pause, fin) | nouveaux textes en français, style `noel.css` (`.nm-panel`, `.nm-btn`). L'écran titre remplace `btnRings/btnFree` par un seul bouton « Commencer la tournée ». |

### 1.3 Nouveau vol : `stepSleigh(dt, thrDelta)` remplace `stepPlane`

Principe : vol **arcade sur rails souples**, aucun décrochage, aucune perte de portance, aucune gravité sur le traîneau.

Constantes :

```
SPEED_MIN=14  SPEED_CRUISE=22  SPEED_MAX=36        // m/s
ALT_MIN=10 (au-dessus du sol/toit)  ALT_MAX=240 (absolu, doux)
VS_MAX=18 (m/s)  YAW_RATE=1.15 (rad/s à plein braquage)
BANK_MAX=0.50 rad (cosmétique)  PITCH_VIS=0.26 rad (cosmétique)
```

Algorithme (par frame) :
1. `input.roll` (-1..1) commande le **lacet** : `P.yr += (input.roll*YAW_RATE*auth - P.yr)*sm` ; `auth = 1` (pas de dépendance à la vitesse). `input.yaw` (Q/E) s'ajoute avec un coefficient 0.6 (virage plat plus serré).
2. `input.pitch` (-1 = nez en haut) commande la **vitesse verticale cible** `vsT = -input.pitch*VS_MAX`. `P.vs += (vsT - P.vs)*(1-exp(-dt*3.5))`. Sans entrée, `vs` revient à 0 : le traîneau tient son altitude tout seul (pas de piqué involontaire).
3. Orientation `P.q` reconstruite chaque frame à partir de 3 angles lissés : `heading` (intégré depuis `yr`), `bank = -P.yr/YAW_RATE*BANK_MAX`, `pitchVis = clamp(P.vs/VS_MAX,-1,1)*PITCH_VIS`. `P.q = Q.mul(Q.axis([0,1,0],-heading), Q.mul(Q.axis([1,0,0],pitchVis), Q.axis([0,0,1],-bank)))` (même convention de signes que CL : roulis `Q.axis([0,0,1],-rr*dt)`, lacet `Q.axis([0,1,0],-yr*dt)`). Plus de `virage coordonné` ni de bloc `if(lift<1)`.
4. Vitesse : `thrDelta` (R/F, gâchettes, molette) modifie `P.throttle` 0..1 ; `speedTarget = lerp(SPEED_MIN, SPEED_MAX, P.throttle)` ; `P.speed += (speedTarget-P.speed)*(1-exp(-dt*1.2))`. Le **rappel au cruise** : sans entrée de vitesse pendant 2 s, `P.throttle` revient doucement vers `(22-14)/(36-14)=0.364` (vitesse de croisière). Valeur initiale 0.364. Suppression de `STALL, THRUST, DRAG, thin, lift, 9.81*fwd[1]`.
5. `fwd = Q.rot(P.q,[0,0,-1])` aplati : la vitesse horizontale suit le `heading` (pas l'assiette) ; `P.vel = [fwd.x*speed, P.vs, fwd.z*speed]` ; `P.pos += P.vel*dt`.
6. Altitude : `P.pos[1] = clamp(P.pos[1], ground+ALT_MIN, ALT_MAX)` (le plafond est « mou » : au-delà de 220 m, `vs` est amorti de 80 %). `ground = cityHeight` max des colliders sous le convoi (voir 1.5).
7. Hors zone : si le traîneau sort du rectangle jouable étendu de 350 m (voir 2.1), afficher « Retour vers la ville ! » et ajouter un virage automatique vers le centre (`P.yr` forcée à 0.8 rad/s vers le point de retour). Jamais de mort.

Suppressions complètes : `crash()`, `crashT`, état `'crashed'`, `finishGame()` de CL (remplacé par `finishDistrict`), `demoStep`, `startHeading`, `resetPlane` (réécrite : place le traîneau au point de départ du quartier), `makeRing`, `updateRings`, `RING_R`, `M_RING`, `M_PLANE*`, `M_PROP`, `M_WATER`, `buildPlane`, `buildProp`, `buildRing`, `buildWater`, les modes `rings/free`, la gestion d'altitude 4200 m, l'alarme de décrochage.

### 1.4 Chargement des modèles

```js
async function loadModel(name){            // retourne Mesh ; mémorise bounds
  try{
    const j=await (await fetch(NM.root+'assets/models/'+name+'.json')).json();
    const bin=atob(j.data), u8=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
    const f=new Float32Array(u8.buffer);                 // stride 9
    const b=new Builder(1); b.a=f; b.n=j.vertexCount;    // réutilise Mesh(b)
    const m=new Mesh(b); m.data=f; m.bounds=j.bounds; return m;
  }catch(e){ return placeholder(name); }               // file:// ou fichier absent
}
```

`placeholder(name)` construit un parallélépipède de la taille de la table de la section 7 avec `Builder.box` (le jeu reste jouable sans les modèles Blender). `Builder.append(data, M, tint, out)` : copie les sommets de `m.data` dans le Builder `out` en appliquant la matrice `M` aux positions, la partie 3×3 aux normales, et en multipliant les couleurs par `tint`. Sert à « cuire » la ville (2.5). Le chargement se fait pendant l'écran titre (barre de progression « Chargement des lutins… »).

### 1.5 Collisions et pénalités (pas de mort)

Le convoi est représenté par 3 sphères : `S0 = sleigh.pos` r 3.0 ; `S1 = pos + fwd*(-9)` r 3.0 ; `S2 = pos + fwd*(-17)` r 2.5.

`world.collide(p, r)` renvoie `{n, depth}` ou `null` :
- sol : `p.y - r < cityHeight(x,z)` → normale `[0,1,0]` ;
- bâtiments : grille spatiale de cases 64 m contenant des boîtes alignées sur les axes (`AABB` : centre, demi-tailles, hauteur de faîtage) ; test sphère/AABB ; normale = direction du plus petit enfoncement.
Les maisons sont représentées par leur boîte englobante (faîtage inclus) : volontairement un peu généreux.

Réaction `onSleighHit(n)` si `sleigh.inv <= 0` :
1. `vel` réfléchie : `v' = v - 1.6*(v·n)*n`, vitesse × 0.6 (jamais sous 14), le traîneau est repoussé de `depth + 1 m` ;
2. perte : **−2 cadeaux** (jusqu'à 0) et **−3 s** au chrono du quartier ; chaîne de combo remise à 0 ;
3. `sleigh.stun = 0.8 s` (commandes à 50 %), `sleigh.inv = 2.5 s` (clignotement, alpha 0.5, aucune collision) ;
4. effets : 40 particules blanches/dorées, `game.shake = 0.5`, `rumble(0.6,250)`, son `NM.sfx.ko()` + grelots désaccordés, message « Aïe ! On a frôlé un toit (−2 cadeaux, −3 s) ».
Si `sleigh.inv > 0`, aucune collision (on peut traverser). Si 3 collisions en moins de 15 s : assistance « Pilote automatique : le traîneau remonte à 80 m » (montée forcée 1.5 s) pour éviter la frustration.

---

## 2. La ville

### 2.1 Choix : plan fixe de quartiers, remplissage procédural déterministe

Les **quartiers, rues et monuments** sont à plan fixe (coordonnées ci-dessous, identiques à chaque partie). Les **maisons, arbres et lampadaires** sont générés par `genCity(1224)` avec un PRNG `mulberry32(1224)` : même ville à chaque partie, tests reproductibles. Les **cheminées cibles** sont choisies dans la liste générée par un échantillonnage de Poisson (distance mini 55 m, graine 1224) puis complétées par la liste fixe des cibles spéciales (2.6). Sortie de `genCity` :

```
city = { districts:[...], roads:[{x0,z0,x1,z1,w}], buildings:[{type,x,z,yaw,hx,hz,h,district,lit}],
         chimneys:[{id,x,y,z,r,kind,district,house}], trees:[{x,z,s}], lamps:[{x,z}],
         landmarks:{sapinGeant,eglise,maisonMomo}, clouds:[{x,y,z,s}] }
```

Le tout est cuit en **chunks** de 160×160 m (un `Mesh` corps, un `Mesh` lumineux `emit 0.9` pour les fenêtres/lampadaires), construits une seule fois avec `Builder.append` ; on ne dessine que les chunks à moins de 2200 m devant la caméra (test distance + `dot(f, dirChunk) > -0.3`). Budget : **≤ 220 000 triangles** de ville au total, **≤ 90 draw calls** par frame.

### 2.2 Rectangles des quartiers (mètres, repère monde)

Chaque quartier est entouré de 150 à 200 m de champs enneigés et de sapins (zone tampon).

| N° | Nom | x | z | Taille | Ambiance |
|---|---|---|---|---|---|
| 1 | Village des Flocons | `-400…300` | `-500…0` | 700×500 | petites maisons basses, toits à 5–8 m, rues douces |
| 2 | Ville de Neige-sur-Lac | `450…1250` | `-650…0` | 800×650 | grille de rues, place du sapin géant, mélange maisons/petits immeubles |
| 3 | Centre-Ville Scintillant | `450…1150` | `-1500…-800` | 700×700 | grands immeubles (30 et 46 m), rues-canyons, antennes |
| 4 | Colline du Clocher | `-450…250` | `-1500…-700` | 700×800 | colline 55 m, église au sommet, vent, maisons en terrasses |

Parcours en U : Q1 (ouest→est) → Q2 (puis nord) → Q3 → Q4 (est→ouest, montée vers la colline). Rectangle jouable global : `x -800…1600, z -1850…350` (les 350 m de marge sont décrits en 1.3).
Points de départ (`start[d]`, cap, altitude) : Q1 `(-520,-250)` cap est, 75 m ; Q2 `(330,-325)` cap est, 80 m ; Q3 `(800,-700)` cap nord, 90 m ; Q4 `(550,-1150)` cap ouest, 90 m. Chaque début de quartier replace le traîneau au point de départ avec 12 cadeaux (cinématique caméra de 3 s depuis `cam 1`).

### 2.3 Disposition détaillée

**Rues** (quads plats posés à `y = +0.06`, `polygonOffset(1,1)`, couleur neige tassée `[0.60,0.64,0.74]`, trottoirs `[0.82,0.85,0.92]` de 2 m de large de chaque côté, marquage absent) :

- Q1 : rue principale `x -400→300` à `z=-250`, largeur 8 ; 3 ruelles transversales `z -500→0` à `x=-250, -20, 150`, largeur 5 ; étang gelé 70×50 centré `(-100,-420)` (quad `[0.72,0.84,0.95]`, `y=0.08`).
- Q2 : avenues `x 450→1250` à `z=-130, -325, -520`, largeur 10 ; rues `z -650→0` à `x=600, 850, 1100`, largeur 8. **Place du Sapin** : carré 130×130 centré `(850,-325)` (aucun bâtiment, pavés `[0.78,0.80,0.88]`) avec le sapin géant au centre, 8 lampadaires en cercle de rayon 48 m et 4 bonhommes de neige décoratifs (optionnels).
- Q3 : grille de blocs de 100×100 séparés par des rues de 14 m (pas de 114 m), soit 6×6 blocs ; avenue centrale plus large (18 m) à `x=800`.
- Q4 : route en lacets montante (spirale grossière, largeur 6) depuis `(-100,-720)` jusqu'au parvis de l'église `(-100,-1100)` ; 3 terrasses de maisons autour.

**Maisons** (lots) : le long de chaque rue, des deux côtés, un lot tous les 26 m (Q1/Q2) ou 30 m (Q4) ; le centre de la maison est à 14 m de l'axe de la rue, `yaw` faisant face à la rue (±4° d'aléa) ; chaque lot a 15 % de chance d'être laissé vide (jardin avec 1–2 sapins). Type choisi par `rng` : Q1 `maison_a` 60 % / `maison_b` 40 % ; Q2 `maison_a` 25 %, `maison_b` 35 %, `maison_c` 30 %, `immeuble_a` 10 % (uniquement sur avenues) ; Q3 centre : `immeuble_b` et `immeuble_a` 50/50 sur les 4×4 blocs centraux (un immeuble par bloc, centre du bloc, `yaw` multiple de 90°), blocs périphériques : 2 `maison_c` par bloc ; Q4 : `maison_a/b` sur les terrasses (`y = cityHeight`), `eglise` au sommet, `maison_momo` en `(-380,-1350)`.
Effectifs attendus : Q1 ≈ 48 maisons, Q2 ≈ 70 bâtiments, Q3 ≈ 16 immeubles + 24 maisons, Q4 ≈ 40 maisons + église. Chaque bâtiment tire `lit` (fenêtres éclairées) avec 70 % de chance ; les maisons déjà livrées sont toujours éclairées.
**Arbres** : `sapin` dans les jardins, le long des champs tampon (≈ 450 au total) ; `sapin_geant` (1) place du Sapin. **Lampadaires** : tous les 40 m le long des rues principales (≈ 150), lumière chaude (`emit`).
**Neige au sol** : tout le terrain blanc-bleuté ; quelques congères (cônes aplatis, `Builder.sphere` écrasée en Y, 6 m × 1.5 m) le long des murs, sans collision.
**Lumières de Noël** : guirlandes (petits quads colorés alternés rouge/vert/or/bleu, `emit`) le long des corniches de 30 % des maisons (déjà dans les `_lum` des modèles) ; place du Sapin : 24 boules lumineuses clignotantes (`sin(t*3+i)`).

### 2.4 Relief

`cityHeight(x,z)` = `base(x,z) * edge(x,z) + hill(x,z)` avec :
- `base = vnoise(x/450, z/450) * 14 + vnoise(x/140, z/140) * 3` (champs vallonnés, 0 à 17 m) ;
- `edge = smoothstep(0, 1, dist(x,z, union des rectangles des quartiers) / 60)` : le relief vaut 0 dans les quartiers et monte doucement dans les 60 m qui suivent ;
- `hill = 55 * exp(-d² / (2*200²))` avec `d` = distance à `(-100,-1100)` ; la colline porte le rectangle Q4 (la pente y est limitée : ≤ 18°).
Les maisons posées sur la colline utilisent `y = cityHeight(x,z)` et ont un soubassement (voir modèles). Pas d'eau, pas de relief au-dessus de 70 m.

### 2.5 Budget triangles (indicatif)

Terrain 20 000 ; maisons 200 × 300 = 60 000 ; immeubles 16 × 350 = 5 600 ; arbres 450 × 110 = 50 000 ; lampadaires 150 × 60 = 9 000 ; sapin géant 1 500 ; église 900 ; sleigh + 9 rennes ≈ 5 000. Total ≈ 160 000.

### 2.6 Rôle des quartiers (difficulté croissante)

| Quartier | Cheminées marquées / quota | Altitude conseillée | Particularité | Réserve (nuages) |
|---|---|---|---|---|
| Q1 Village | 10 / **8** | 35–60 m | tutoriel guidé, cibles espacées, zone de capture généreuse, rien de bloquant | 2 nuages |
| Q2 Ville | 14 / **11** | 40–70 m | plus dense, sapin géant (recharge totale), 2 cheminées « bonus doré » | 2 nuages + sapin |
| Q3 Centre | 18 / **14** | 55–100 m | canyons d'immeubles, 6 cibles sur toits d'immeubles (cyan), 4 cibles intermittentes | 2 nuages |
| Q4 Colline | 22 / **17** | 50–110 m | vent latéral, cibles en pente, 6 intermittentes, église, maison de Momo | 2 nuages + nuage doré |

---

## 3. Cheminées cibles

### 3.1 Types

Chaque cheminée a `kind`, une couleur de faisceau, un rayon de capture et un multiplicateur.

| `kind` | Couleur faisceau (RGB 0..1) | Rayon de capture `r` | Mult. | Où |
|---|---|---|---|---|
| `std` standard | or `[1.0,0.80,0.30]` | 1.8 m | ×1 | tous quartiers |
| `tour` toit d'immeuble | cyan `[0.40,0.90,1.0]` | 2.2 m | ×1.5 | Q3 (6 cibles), Q4 église |
| `blink` intermittente | violet `[0.70,0.50,1.0]` | 1.8 m | ×1.5 | Q3 (4), Q4 (6) : active 4 s, éteinte 2 s ; le faisceau clignote 0.5 s avant d'éteindre |
| `or` bonus doré | blanc doré `[1.0,0.95,0.70]` + étincelles | 1.6 m | ×3 | Q2 (2), Q4 (3), **en plus** du quota, non obligatoires |
| `momo` Maison de Momo | alterne rouge `[0.9,0.15,0.2]` / vert `[0.2,0.8,0.4]` toutes les 0.5 s | 2.0 m | ×5, 1000 pts fixes | Q4 uniquement, hors quota, cadeau spécial |

Les chiffres « Marquées / quota » de 2.6 incluent les `or` : par exemple Q2 = 12 `std` + 2 `or` = 14 marquées, quota 11 (au choix parmi les 14). Q3 = 8 `std`, 6 `tour`, 4 `blink`. Q4 = 10 `std`, 3 `tour` (dont l'église), 6 `blink`, 3 `or` = 22 marquées, quota 17, et la maison de Momo en plus (hors quota). Les cibles `std/tour/blink/or` comptent dans le quota ; `momo` jamais.

### 3.2 Marqueurs visuels (sur chaque cheminée active)

1. **Faisceau** : cylindre à 8 faces, rayon 0.9 m, hauteur 70 m partant de la bouche, `emit 1`, `alpha 0.28 + 0.06*sin(t*4)`, couleur du tableau. Visible de loin pour guider le joueur (dessiné avec les transparents).
2. **Anneau** : tore plat (rayon extérieur 2.2 m, `capture r` + 0.4) tournant autour de l'axe, posé à la hauteur de la bouche, même couleur, `emit 0.9`.
3. **Fumée** : une particule blanc-gris `[0.8,0.8,0.85]` toutes les 0.25 s montant à 3 m/s, vie 2.5 s (toutes les cheminées émettent un peu de fumée, mais seules les actives ont faisceau et anneau). Cheminée active : fumée plus chaude `[1.0,0.85,0.55]`.
4. **Flèche directionnelle** (HUD) : pour la cible active la plus proche hors écran, un chevron sur le bord de l'écran (utilise `project`) coloré selon le type.
5. À la livraison : faisceau vert `[0.3,1.0,0.5]` 0.4 s puis éteint ; une petite étoile dorée flotte 3 s au-dessus du toit ; fenêtres de la maison allumées en chaud ; l'enfant (silhouette cuite) n'est pas affiché.

Cheminées non marquées : fumée grise légère, aucun faisceau. Y lâcher un cadeau donne « Pas d'enfant sage ici » (aucun point, aucune pénalité, le cadeau est perdu). 

### 3.3 Détection de livraison

Chaque cadeau en vol garde `prevY`. À chaque pas physique, pour chaque cheminée marquée **proche** (grille 64 m) : si `prevY > mouth.y && g.y <= mouth.y` alors `d = hypot(g.x - mouth.x, g.z - mouth.z)` (position interpolée au passage de plan) ; si `d <= r_capture(kind) * aide.capture` : livraison réussie, sinon le cadeau poursuit sa chute et rebondit/atterrit sur le toit.
`aide.capture` : mode Complète ×1.0, Standard ×0.8, Expert ×0.55 (voir 4.4). Pour des raisons de lisibilité les valeurs de `r` du tableau 3.1 sont celles du mode Complète.

### 3.4 Score et précision

Distance `d` en mètres, relative au rayon : `ratio = d / r`.

| Précision | Condition | Libellé affiché | Points de base |
|---|---|---|---|
| Parfait | `ratio < 0.30` | « PARFAIT ! » | 300 |
| Super | `ratio < 0.65` | « Super ! » | 200 |
| Bien | `ratio ≤ 1.0` | « Bien ! » | 100 |

Score d'une livraison = `base × mult_kind × mult_combo` arrondi à la dizaine. Cheminée `momo` : 1000 fixe. 

**Combo** : `chain` = nombre de livraisons d'affilée. `chain` augmente de 1 à chaque livraison réussie si la précédente date de moins de **12 s** ; il retombe à 0 si un cadeau tombe sans livrer, en cas de collision (1.5), ou après 12 s sans livraison. `mult_combo = min(1 + 0.5*(chain-1), 4.0)` (×1, ×1.5, ×2, … plafonné à ×4 à partir de la 7e). Affichage « COMBO ×2.5 » avec barre de temps (12 s) sous le score. Un cadeau lâché sur une cheminée non marquée ou à côté casse le combo ; lâcher un cadeau « dans le vide » mais pendant qu'il tombe encore ne compte pas comme raté avant son atterrissage.

**Bonus de fin de quartier** : `+10 pts × secondes restantes` du chrono, `+20 × cadeaux restants`, `+500` si aucun cadeau perdu en collision ni raté (« Tournée parfaite »), `+250` par cheminée `or` livrée en plus.

**Étoiles du jeu entier** (calculées à la fin de Q4) : 1 étoile si les 4 quartiers sont finis ; 2 étoiles si `score ≥ 15000` ; 3 étoiles si `score ≥ 28000` **et** aucun quartier terminé en prolongation (aube). Le score cumulé estimé d'un bon joueur est de 20 000 à 30 000 points.

### 3.5 Maison de Momo

`maison_momo` en `(-380,-1350)` (coin nord-ouest de Q4, sur une petite butte de 8 m, hors des rues). Elle est la **cible finale facultative** : guirlandes multicolores sur toute la façade (modèle `_lum`), faisceau alternant rouge/vert, et la cheminée porte une étoile. Elle n'apparaît qu'après avoir livré le quota de Q4 (« La lettre de Momo demande un cadeau spécial ! »). Le **cadeau spécial** (boîte dorée, ne consomme pas la réserve) est donné automatiquement : la touche de lancer lâche ce cadeau tant que la maison de Momo est active et que le traîneau est à moins de 140 m d'elle. Une fois livré (ou si le joueur choisit « Terminer » dans le menu qui s'affiche après le quota), la cinématique commence, avec une phrase supplémentaire si Momo a été livré (voir 8.1).

---

## 4. Lancer de cadeaux

### 4.1 Commandes

| Action | Clavier / souris | Manette | Tactile |
|---|---|---|---|
| Lancer un cadeau | `Espace` ou `Entrée` ; bouton gauche souris | A (bouton 0) ou RB/R1 (5) | gros bouton rond « Cadeau » en bas à droite |
| Virage + montée/descente | `A/D` ou flèches gauche/droite (virage) ; `W/S` ou flèches haut/bas (monter/descendre) (touches lues par `e.code` : `KeyA KeyD KeyW KeyS` ; afficher aussi « Q/D, Z/S » pour AZERTY) ; souris (pointer lock, comme CL) | stick gauche | stick virtuel gauche |
| Virage plat | `Q` / `E` (`e.code` `KeyQ`/`KeyE`) | stick droit X | boutons ◀ ▶ |
| Vitesse + / − | `R` / `F` ; `Maj` ; molette | gâchette droite (7) accélère, gauche (6) ralentit | curseur de vitesse (réutilise `tThr`) |
| Caméra | `C` | Y (3) | bouton « Vue » |
| Aide à la visée | `H` (bascule Complète → Standard → Expert) | — | menu pause |
| Pause | `P`, `Échap` | Start (9) | bouton pause |
| Son | `M` (géré par `NM`) | — | — |

`Espace` n'est plus la commande « gaz − » de CL : supprimer `k('Space')` dans le calcul de `thr` de `readInputs`. Tenir la touche de lancer = tir automatique à 0.5 s d'intervalle.

### 4.2 Balistique

Le cadeau est une particule ponctuelle : `{p, v, age, kind, tint, spin, prevY, state}`.

Création : `p = sleigh.pos + Q.rot(sleigh.q,[0,0.2,1.7])` (point de largage derrière le sac de cadeaux, voir modèle) ; `v = sleigh.vel * 0.92 + Q.rot(sleigh.q,[0,-2.0,0.0])` (vitesse héritée à 92 % + éjection de 2 m/s vers le bas). Intégration à pas fixe de 1/60 s :
```
v.y -= G*dt;            G = 14   (m/s², plus rapide que 9.81 pour la lisibilité)
v.xz *= exp(-K*dt);     K = 0.12 (frottement horizontal)
v.xz += wind.xz * 0.35 * dt      // vent : voir ci-dessous
p += v*dt
```
Le vent `wind = [vx,vz]` vaut `[0,0]` en Q1-Q3 ; en Q4 `wind = 3.5*[cos(t/9+0.7), sin(t/9)]` m/s (varie lentement, flèche dans le HUD). À 22 m/s et 60 m de hauteur : durée de chute ≈ 2.9 s, portée ≈ 55 m devant le traîneau.

Fin de vie : le cadeau touche `cityHeight` ou le toit (boîte du bâtiment) → rebond amorti 2 petits sauts, particules de neige, puis disparition en fondu (3 s) ; ou livraison (3.3).

### 4.3 Aide à la visée (dans CL : analogue de `predict()` de balle-de-break)

`predictDrop(sleigh)` reproduit exactement la même intégration (même `G`, `K`, vent) à pas de 1/30 s sur au plus 6 s, en partant des conditions du largage actuel ; elle s'arrête quand `y <= cityHeight(x,z)` ou quand `y <= hauteurTopBâtiment` si dans l'emprise d'un bâtiment. Retourne `{pts[], impact:[x,y,z], nearest}`.

Rendu (mode Complète) :
- anneau d'impact : `M_RING` couché (`Q.axis([1,0,0],-π/2)`), échelle 0.12 (rayon ≈ 2.6 m), blanc `[1,1,1]` ; devient **vert** `[0.3,1.0,0.5]` et grossit de 10 % en pulsation quand `impact` est à moins de `r_capture*1.2` en XZ d'une cheminée active (hauteur de bouche comprise) ;
- 14 points de trajectoire (`M_BALL` échelle 0.22, `emit 1`, alpha 0.6) répartis sur la parabole, du traîneau jusqu'à l'impact ;
- trait vertical fin entre le traîneau et l'impact (optionnel, vue 0/1).
La prédiction est recalculée chaque frame (coût négligeable : ≤ 180 pas).

**Magnétisme (mode Complète seulement)** : pendant les 18 derniers mètres de chute, si une cheminée active est à moins de 3 m en XZ, le cadeau reçoit une accélération horizontale de `6 m/s²` vers elle. Résultat : la zone de réussite effective est un peu plus large, sans que ce soit visible.

### 4.4 Niveaux d'aide (touche `H`, mémorisé dans `settings.tournee.aide`)

| Mode | Prédicteur (anneau + arc) | Magnétisme | Rayon de capture | Multiplicateur de score |
|---|---|---|---|---|
| Complète (défaut) | oui | oui | ×1.0 | ×1.0 |
| Standard | anneau seul | non | ×0.8 | ×1.15 |
| Expert | aucun | non | ×0.55 | ×1.3 |

### 4.5 Cadence, réserve, rechargement

- **Réserve** `ammo` max 12, valeur initiale 12 à chaque début de quartier. Affichée en bas de l'écran sous forme de 12 petits cadeaux (pleins/vides).
- **Cadence** : 1 cadeau par 0.35 s (délai de recharge `cool`), 1 cadeau par 0.5 s si la touche est tenue.
- À 0 cadeau : « Plus de cadeaux ! Cherche un nuage magique ou le sapin » ; la touche de lancer fait un petit « clic » sec (`NM.sfx.click()`), le traîneau est étourdi 0 s (aucune punition).
- **Nuages magiques** (`cloud.magic`) : nuages dorés/roses de 70 m de diamètre (échelle de `buildCloud` ×0.9, teinte `[1.0,0.85,0.75]`, `emit 0.55`, étincelles dorées), à `y` 70–95 m, 2 par quartier aux coordonnées suivantes : Q1 `(-250,75,-120)` et `(200,85,-400)` ; Q2 `(700,80,-500)` et `(1150,90,-80)` ; Q3 `(560,110,-1000)` et `(1050,110,-1400)` ; Q4 `(-300,120,-900)` et `(150,125,-1350)` ; nuage doré Q4 `(-100,160,-1100)`. Traverser le volume (sphère r = 32 m) recharge à 4 cadeaux/s jusqu'au maximum, avec un « tic » ascendant à chaque cadeau ; le nuage se vide (grisaille) pour 20 s puis revient.
- **Sapin géant** (Q2, `(850,-325)`) : voler dans un rayon de 40 m horizontal et sous 70 m d'altitude recharge entièrement d'un coup (+jingle), **+10 s** au chrono une seule fois par partie, et déclenche « Ho ho ho ! » ; la recharge sur le sapin est aussi disponible depuis les autres quartiers (il est visible de loin).
- Aucun blocage : il y a toujours un nuage à moins de 450 m de n'importe quelle cible. Test d'acceptation en section 9.

---

## 5. Objectif, chrono, fin

### 5.1 État du jeu

```js
game = { state, d:0 /*quartier 0..3*/, tNight, tLeft, score, scoreAtStart, deliv, quota,
         chain, chainT, ammo, cool, dawn:false, stats:{d:[{t,score,deliv,miss,hits}]},
         momo:false, wind:[0,0], aide:'complete', cam:0, shake, msgs:[], time /*temps total*/ }
```

### 5.2 Objectifs par quartier

| Quartier | Livraisons requises | Chrono (s) | Temps « 3 étoiles » (info) |
|---|---|---|---|
| Q1 | 8 / 10 | 150 | 110 |
| Q2 | 11 / 14 | 150 | 120 |
| Q3 | 14 / 18 | 160 | 130 |
| Q4 | 17 / 22 (+ Momo facultatif) | 170 | 140 |

Durée estimée : joueur moyen 8–10 min au total (Q1 ≈ 2 min, Q2 ≈ 2 min 10, Q3 ≈ 2 min 20, Q4 ≈ 2 min 30, minus la marge) ; cartes de quartier 3 s chacune.
Le quartier est terminé dès que `deliv >= quota` : fanfare 1 s, puis le bilan s'affiche (les cadeaux encore en vol sont comptés). Entre deux quartiers : carte « Quartier N terminé » (score, temps, précision moyenne, bonus), puis cinématique de transition de 3 s et départ.

### 5.3 Chrono de nuit

`tLeft` décroît de la valeur du tableau à 0 pendant `playing` seulement (pas en pause, pas pendant les cartes). La **lune avance** avec `nightProgress = (Σ temps écoulé des quartiers terminés + temps du quartier en cours) / 630` (630 = somme des chronos). Marge de l'interface : barre en haut avec 4 crans (un par quartier) et une petite lune qui avance.

**Si le temps manque (non punitif)** :
1. À `tLeft = 0` : message « L'aube approche… plus de bonus de temps » ; `game.dawn = true` ; le ciel vire doucement au rose (fondu 10 s, voir 6.1) ; musique +6 % de tempo ; le HUD affiche « Aube » à la place du chrono (+ chrono qui compte en positif en gris). Le joueur **continue sans limite** pour atteindre son quota.
2. Après 60 s de prolongation sans avancer (aucune livraison en 60 s), un menu non bloquant propose : « Un coup de main ? » → [Continuer] / [Réessayer le quartier] / [Passer ce quartier (1 étoile max)]. « Réessayer » restaure `scoreAtStart`, `ammo = 12`, les cibles, le chrono, et la position de lune du début du quartier. « Passer » donne le quartier comme fini avec les livraisons déjà faites (au moins 4) et le marque « en prolongation ».
3. Un quartier terminé en prolongation retire l'éventualité de la 3e étoile (3.4) mais rien d'autre.
Le temps total (`temps` dans `NM.victory`) est la somme des temps de jeu actifs (secondes arrondies).

### 5.4 Interface (HUD, dessinée sur le canvas 2D `hud`)

- Haut gauche : nom du quartier (« Quartier 2 : Neige-sur-Lac »), `Livrées 7 / 11`, étoiles d'objectif.
- Haut centre : barre de nuit avec lune ; sous la lune, chrono `mm:ss` (ou « Aube »).
- Haut droit : score (compteur animé) ; combo `×2.5` avec jauge de 12 s ; flèche de vent (Q4) avec vitesse en m/s.
- Bas centre : 12 icônes de cadeau (stock).
- Bas gauche : vitesse (km/h = m/s × 3.6) et altitude au-dessus du sol (m).
- Bas droit : touches rappelées (3 premières minutes, puis estompées) ; sur tactile : bouton « Cadeau ».
- Mini-carte 150×150 px en haut à droite sous le score (vue de dessus, nord en haut) : rectangle du quartier courant, points colorés des cibles actives, triangle du traîneau, cercles dorés des nuages magiques, étoile verte pour le sapin géant. Rayon visible 450 m autour du traîneau, ou carte entière du quartier.
- Chevrons au bord de l'écran vers la cible active la plus proche hors champ.
- Messages flottants (`game.msgs`) pour « PARFAIT ! +900 », « Pas d'enfant sage ici », etc.
- Pause : volet avec Reprendre, Recommencer le quartier, aide à la visée, inversion du tangage, sensibilité, « Retour au hub » (`NM.goHub()`).

### 5.5 Tutoriel dans Q1 (3 invites, une seule fois, sautables)

1. « Pilote avec ZQSD / WASD (ou la souris). Survole le faisceau doré. » (déclenche quand le traîneau est à moins de 300 m d'une cible.)
2. « Appuie sur Espace pour lancer un cadeau ! » (quand le traîneau est à moins de 120 m d'une cible.)
3. « L'anneau blanc montre où tombera le cadeau. Il devient vert au-dessus d'une cheminée. » (au premier lancer.)
Puis, quand `ammo ≤ 3` : « Traverse un nuage doré pour recharger. »

---

## 6. Ambiance nuit

### 6.1 Couleurs et cycle de la nuit

`updateNight(p)` avec `p = nightProgress` (0 début de Q1, 1 fin de Q4, plafonné à 1 ; en prolongation l'aube avance seule) :

| Valeur | Début (`p=0`) | Milieu (`p=0.5`) | Fin (`p≥0.9`, aube) |
|---|---|---|---|
| `FOG` (horizon) | `[0.05,0.08,0.18]` | `[0.07,0.11,0.24]` | `[0.55,0.38,0.46]` (rose) |
| zénith (`zen` dans `P_SKY`) | `[0.010,0.020,0.075]` | `[0.015,0.035,0.10]` | `[0.20,0.22,0.45]` |
| `MOON` direction (norm) | `[-0.55,0.25,-0.70]` | `[0.0,0.65,-0.70]` | `[0.60,0.20,-0.65]` |
| intensité étoiles | 1.0 | 1.0 | 0.1 |
| `uSunCol` (lumière lune) | `[0.28,0.34,0.55]` | `[0.30,0.37,0.60]` | `[0.70,0.55,0.50]` |

Interpolation `lerp3` par morceaux (0→0.5→1.0). `MOON` doit être renormalisé. Le brouillard se rapproche légèrement : `uFogFar` de 2600 à 2200 vers l'aube. Le sol (neige) reste bleuté : `uAmbHi` multiplié par `lerp(1,1.4,aube)`.

### 6.2 Ciel : étoiles, lune, aurore (extrait du `P_SKY`)

Ajouter les uniformes `uZen, uMoon, uStar (float), uAur (float), uTime`. Le corps du `main()` devient :

```glsl
vec3 d=normalize(uF+vUV.x*uTan.x*uR+vUV.y*uTan.y*uU);
vec3 c=mix(uFog,uZen,pow(clamp(d.y,0.0,1.0),0.5));
if(d.y<0.0)c=uFog*mix(1.0,0.85,clamp(-d.y*4.0,0.0,1.0));
// lune
float s=max(dot(d,uMoon),0.0);
c+=vec3(0.95,0.97,1.0)*(pow(s,2500.0)*2.2+pow(s,60.0)*0.25+pow(s,8.0)*0.05);
// étoiles
vec3 p=d*210.0, ip=floor(p);
float r=fract(sin(dot(ip,vec3(12.9898,78.233,37.719)))*43758.5453);
float tw=0.6+0.4*sin(uTime*3.0+r*40.0);
float st=step(0.9968,r)*smoothstep(0.42,0.05,length(fract(p)-0.5))*tw*smoothstep(0.0,0.25,d.y);
c+=vec3(1.0,0.97,0.9)*st*uStar;
// aurore boréale (bande verte-violette au nord, d.z<0)
float az=atan(d.x,-d.z);                       // 0 = plein nord
float band=smoothstep(0.12,0.28,d.y)*smoothstep(0.62,0.35,d.y);
float w=0.5+0.5*sin(az*5.0+uTime*0.35+sin(az*2.3+uTime*0.2)*2.0);
float a=band*pow(w,2.0)*smoothstep(1.6,0.2,abs(az));
vec3 ac=mix(vec3(0.15,0.95,0.55),vec3(0.55,0.25,0.9),smoothstep(0.25,0.55,d.y));
c+=ac*a*0.45*uAur;
gl_FragColor=vec4(c,1.0);
```
`uAur = 1` de `p=0` à `p=0.75`, puis s'efface (0 à l'aube). `uStar = intensité étoiles` du tableau. `uTime = performance.now()/1000`.

### 6.3 Neige qui tombe

Appeler `NM.snow({count:90, z:1})` au démarrage du chapitre (canvas placé derrière le HUD, neige 2D légère) ; ajouter 40 flocons 3D (`M_BALL` échelle 0.06, `emit 1`, alpha 0.8) recyclés dans une boîte de 50×30×50 m autour de la caméra, avec dérive `-6 m/s` en Y et vitesse relative du traîneau (donne l'impression de vitesse). Stop de `NM.snow` à la fin du chapitre (`.stop()`).

### 6.4 Lumières

- Fenêtres allumées (modèles `_lum`) chaudes `[1.0,0.78,0.35]` ; quelques-unes bleutées (télé) `[0.5,0.7,1.0]` (10 %).
- Lampadaires : halo en `M_BALL` échelle 1.4, alpha 0.22, `emit 1`, 1 par lampadaire dans les chunks.
- Guirlandes colorées sur 30 % des toits (rouge, vert, or, bleu alternés).
- Traîneau : deux lanternes d'avant (point lumineux `M_BALL` jaune `emit 1`) ; nez de Rodolphe rouge lumineux (`emit 1`, halo rouge alpha 0.35).
- Lueur d'arrière-plan : pas d'éclairage dynamique réel (le moteur n'a pas de lumières locales), tout passe par l'émissif.

### 6.5 Audio

**Raccordement** : `Audio.init` utilise `NM.sfx.ctx()` comme contexte (`this.ctx = NM.sfx.ctx()`, `this.master = NM.sfx._g`) pour que la touche `M` et la sauvegarde `muted` de `NM` coupent aussi la musique. `Audio.mus` (gain 0.45) et `Audio.sfx` (gain 1) se branchent sur `NM.sfx._g`. Garder le bruit du vent (très faible, `0.02 × speed/36`). Sons ponctuels via `NM.sfx` : `ok()` livraison « Bien » ; `bell(1568)` + `jingle()` livraison « Parfait » ; `ko()` collision ; `click()` plus de cadeaux ; `fanfare()` fin de quartier ; **lancer** : `NM.sfx.noise(0.12,1400,0.12)` + `NM.sfx.tone(520,0.1,0.1,'triangle',0,0.5)` ; **recharge** : `NM.sfx.tone(660*2^(n/12),0.07,0.08,'triangle')` avec `n` croissant avec l'ammo ; **« Ho ho ho »** : 3 `tone(130,0.22,0.12,'sine',i*0.28,0.85)` passés dans un `lowpass` 600 Hz, joué au combo ×3, à la recharge du sapin et à la fin de quartier. **Grelots** : tapis constant de `NM.sfx.noise(0.04,8500,0.03,'highpass')` + `tone(2600..3200)` joués à 4–8 Hz, dont la fréquence suit `speed` (plus on va vite, plus ça tinte).

**Musique** : adapter `Music`/`CHORDS`/`LEAD`/`play()` de CL. Tempo `bpm = 112` (swing léger : décaler de +0.03 s les pas impairs de croche), tonalité **sol majeur**, boucle de **16 mesures** (A = 8 mesures, B = 8 mesures), 16 pas par mesure.

Table d'accords (`{b: basse MIDI, n: triade}`) :

| Index | Accord | `b` | `n` |
|---|---|---|---|
| 0 | G | 43 | `[55,59,62]` |
| 1 | Em | 40 | `[55,59,64]` |
| 2 | C | 36 | `[55,60,64]` |
| 3 | D | 38 | `[54,57,62]` |
| 4 | Am | 45 | `[57,60,64]` |
| 5 | G/B | 47 | `[55,59,62]` |

Progression (`PROG`, une valeur par mesure) :
- A : `G, Em, C, D, G, Em, Am, D` → `[0,1,2,3,0,1,4,3]`
- B : `C, G/B, Am, D, C, G, Am→D, G` → `[2,5,4,3,2,0,4,0]` ; à la mesure B7 (n° 14 de la boucle), à partir du pas 8 l'accord devient D (3) ; la dernière (G) retombe sur A (boucle).

`play(s,t,sd)` : `bar = floor(s/16) % 16`, `st = s%16`, `ch = CHORDS[PROG[bar]]` (avec l'exception B7). Instruments :
- **Basse** « oom-pah » : racine `b` au pas 0 et 8, quinte `b+7` au pas 4 et 12 (sinusoïde+triangle, filtre passe-bas 500 Hz).
- **Accord** (contretemps) : `stab(ch.n)` aux pas 4 et 12 (triangle, doux, 0.18 s).
- **Grelots/shaker** : `hat(t)` remplacé par bruit passe-haut 9000 Hz à chaque croche (pas pairs), accent aux pas 0 et 8 ; `tone(3000,0.04,0.015)` au pas 2 et 10.
- **Kick** léger aux pas 0 et 8 ; **clap** doux (bruit 2000 Hz) aux pas 4 et 12 à partir de la mesure 4 ; rien avant (intro aérée).
- **Arpège** `pluck` (carré filtré 2600 Hz, très faible) : mesures 4 à 7, `ch.n[ARP[st%8]]+12`.
- **Mélodie** « célesta » : `lead(m,t,d)` = sinusoïde à `f` + sinusoïde à `4f` (×0.15), attaque 6 ms, décroissance 0.35 s. Mesures 8 à 15 (thème B) et A rejouée à l'octave (mesures 0 à 7 : mélodie absente les 2 premières mesures, puis entrée à la mesure 2).
Boucle `256 pas = 16 mesures`.

Mélodie ORIGINALE (format `[pas, note MIDI, durée en pas]`, notes en sol majeur, `67=Sol4 71=Si4 72=Do5 74=Ré5 76=Mi5 78=Fa♯5 79=Sol5`) :

```
A1 G : [0,67,2],[2,71,2],[4,74,4],[8,72,2],[10,71,2],[12,69,4]
A2 Em: [0,67,2],[2,71,2],[4,76,4],[8,74,2],[10,71,2],[12,67,4]
A3 C : [0,72,3],[3,76,1],[4,79,4],[8,76,2],[10,74,2],[12,72,4]
A4 D : [0,74,3],[3,78,1],[4,76,2],[6,74,2],[8,74,4],[12,78,4]
A5 G : [0,67,2],[2,71,2],[4,74,4],[8,79,4],[12,76,2],[14,74,2]
A6 Em: [0,76,3],[3,74,1],[4,71,4],[8,74,2],[10,71,2],[12,67,4]
A7 Am: [0,69,2],[2,72,2],[4,76,4],[8,74,2],[10,72,2],[12,69,4]
A8 D : [0,74,2],[2,72,2],[4,69,2],[6,72,2],[8,74,4],[12,78,4]
B1 C : [0,79,4],[4,76,2],[6,72,2],[8,76,4],[12,72,4]
B2 G/B: [0,79,3],[3,78,1],[4,74,4],[8,71,4],[12,74,4]
B3 Am: [0,76,2],[2,79,2],[4,76,2],[6,72,2],[8,69,4],[12,72,4]
B4 D : [0,74,4],[4,78,4],[8,81,4],[12,78,4]
B5 C : [0,79,3],[3,76,1],[4,72,4],[8,76,2],[10,79,2],[12,84,4]
B6 G : [0,79,2],[2,83,2],[4,79,4],[8,74,4],[12,71,4]
B7 Am→D: [0,72,2],[2,76,2],[4,74,2],[6,69,2],[8,78,4],[12,74,4]
B8 G : [0,74,4],[4,71,4],[8,67,8]
```
Cette mélodie est une composition originale ; elle n'emprunte aucun chant de Noël existant (pas de motif de trois notes répétées, pas de contour de chant connu). Variation d'intensité : la mélodie est silencieuse les 2 premières mesures de la boucle ; en prolongation (aube) le tempo passe à 119.

Musique d'écran titre : mêmes accords, tempo 100, seulement basse + arpège.
Volume : `mus.gain` 0.45 en jeu, 0.2 en pause, 0.6 sur les cartes de fin.

---

## 7. LISTE DES MODÈLES 3D (Blender → `assets/models/<nom>.json`)

**Format** : celui de `GDD.md` (`vertexCount`, `stride 9`, `layout "x y z nx ny nz r g b"`, `bounds`, `data` base64 d'un `Float32Array` little-endian), **non indexé, facettes planes** (une normale par triangle, flat shading), couleurs par sommet (aucune texture, aucun UV). Blender est Z vers le haut : l'export convertit `(bx, by, bz) → (x, y, z) = (bx, bz, -by)` ; le **dessus** du modèle est donc `+Z` Blender → `+Y` jeu, et l'**avant** du modèle (ce qui regarde vers `-Z` jeu) pointe vers `+Y` Blender. Vérifier les `bounds` après export. Les couleurs sont en **sRGB linéaire brut** (valeurs 0..1 telles que lues, pas de gamma ajouté ; le shader du jeu fait déjà son éclairage). Ne jamais fusionner des sommets (normales de facettes).

Conventions : origine au centre du pied du modèle sauf mention (`y=0` = sol) ; `tris` = triangles visés (±20 %). Les modèles avec fenêtres/lumière sont livrés en **deux fichiers** : `<nom>.json` (corps, fenêtres éteintes en gris-bleu foncé `[0.10,0.12,0.20]`) et `<nom>_lum.json` (uniquement les panneaux lumineux, légèrement saillants de 2 cm hors du mur, couleur chaude `[1.0,0.78,0.35]` ; dessinés avec `emit 0.9`). Le jeu choisit s'il dessine le `_lum`.

| # | Fichier | Dimensions (X × Y × Z, m) | Tris | Couleurs principales | Pièces |
|---|---|---|---|---|---|
| 1 | `traineau.json` | 1.7 × 2.1 × 3.8 (bounds Y de `-0.5` à `1.6`) ; origine : centre du plancher de la caisse, `y=0` | 750 | caisse rouge `[0.82,0.12,0.14]`, dorures `[0.95,0.75,0.25]`, patins argent `[0.70,0.72,0.78]`, assise brune `[0.35,0.20,0.12]`, sac `[0.60,0.10,0.10]` + noeud or | 2 patins recourbés vers le haut à l'avant (`z -1.9`), caisse arrondie, dossier haut à l'arrière, volute dorée à l'avant, 2 lanternes (petits cubes jaunes `[1.0,0.9,0.4]`), sac de cadeaux débordant derrière l'assise (`0, 0.7, 1.3`) ; **point de largage** `(0, 0.2, 1.7)` ; **points d'attelage** `(±0.3, 0.55, -1.9)` ; siège du Père Noël `(0, 0.15, 0.2)` |
| 2 | `traineau_lum.json` | idem | 40 | jaune chaud `[1.0,0.85,0.4]` | uniquement le verre des deux lanternes |
| 3 | `pere_noel_assis.json` | 0.95 × 1.15 × 0.95 ; origine : bassin à `y=0`, assis, regarde `-Z` | 360 | manteau rouge `[0.85,0.12,0.14]`, fourrure blanche `[0.96,0.96,0.98]`, peau `[0.95,0.72,0.60]`, ceinture noire `[0.12,0.12,0.14]` + boucle or, bottes noires, moustache/barbe blanche | bonnet à pompon, visage (nez rond), barbe volumineuse, corps, bras tenant les rênes (mains avancées vers `-Z`), ceinture, jambes pliées, bottes |
| 4 | `renne.json` | 0.8 × 2.2 × 2.4 ; origine : sous le centre du corps, `y=0` = sabots ; avant `-Z` | 460 | pelage brun `[0.45,0.28,0.16]`, ventre `[0.85,0.76,0.62]`, bois `[0.78,0.68,0.52]`, harnais rouge `[0.80,0.10,0.12]` + grelots or, sabots `[0.15,0.12,0.10]`, nez foncé `[0.15,0.10,0.10]` | corps, cou, tête avec museau, 2 oreilles, grands bois à 3 pointes par côté, 4 pattes en position de galop (avant tendues, arrière tendues vers l'arrière), queue courte, collier et sangle de harnais |
| 5 | `renne_rodolphe.json` | idem `renne.json` | 480 | idem + nez rouge lumineux `[1.0,0.15,0.15]` | identique à `renne` avec une sphère de nez rouge plus grosse (rayon 0.13) |
| 6 | `maison_a.json` (chalet) | 8.0 × 6.0 × 6.0 ; origine : centre du sol, `y=0` ; faîtage le long de X ; **façade/porte à `-Z`** | 260 | murs bois `[0.62,0.40,0.24]`, toit enneigé `[0.96,0.97,1.0]` (couche épaisse 0.35 m, bords arrondis en facettes), fenêtres foncées, porte rouge `[0.75,0.18,0.15]`, cheminée brique `[0.62,0.28,0.22]` + chapeau blanc | murs, toit à deux pans avec débord 0.5 m, cheminée 1.0×1.0 m, porte, 2 fenêtres en façade et 1 de côté, perron, soubassement de 0.4 m (pour poser sur pente) |
| 6b | `maison_a_lum.json` | idem | 24 | chaud | panneaux de fenêtres + vitre de porte |
| 7 | `maison_b.json` (maison à lucarne) | 10.0 × 7.8 × 7.0 ; origine centre du sol ; faîtage le long de X ; façade `-Z` | 320 | murs crème `[0.90,0.84,0.70]`, toit rouge tuile enneigé `[0.80,0.30,0.25]` + neige, porte verte `[0.15,0.45,0.28]`, volets bleu `[0.25,0.42,0.65]`, cheminée pierre `[0.55,0.52,0.50]` | murs, toit, lucarne en façade, cheminée, garage/appentis latéral bas, 4 fenêtres, porte, guirlande sur la corniche (petits cubes colorés `emit` dans le `_lum`) |
| 7b | `maison_b_lum.json` | idem | 40 | chaud + guirlande multicolore | fenêtres + guirlande |
| 8 | `maison_c.json` (maison de ville étroite) | 6.0 × 10.6 × 9.0 ; origine centre du sol ; faîtage le long de Z ; façade `-Z` | 380 | murs bleu-gris `[0.42,0.52,0.68]`, toit gris ardoise enneigé, portes blanches, balcons | 3 niveaux, balcon fer forgé au 2e, toit pentu, cheminée, perron |
| 8b | `maison_c_lum.json` | idem | 48 | chaud | fenêtres |
| 9 | `maison_momo.json` | 9.0 × 7.4 × 7.0 ; origine centre du sol ; faîtage X ; façade `-Z` | 420 | murs rose pâle `[0.95,0.80,0.80]`, toit vert enneigé `[0.25,0.55,0.38]`, volets rouges, cheminée à rayures rouges/blanches | version décorée de `maison_a` : grande étoile dorée sur la cheminée, couronne de Noël sur la porte, petit sapin devant, boîte aux lettres, banderole |
| 9b | `maison_momo_lum.json` | idem | 80 | multicolore + chaud | guirlandes sur toute la façade, fenêtres, étoile (emit) |
| 10 | `immeuble_a.json` | 14.0 × 31.5 × 14.0 (toit à `y=30.0`, antenne et cheminée au-dessus) ; origine centre du sol | 340 | béton `[0.55,0.58,0.64]`, accents brique `[0.62,0.32,0.26]`, toit plat enneigé, fenêtres sombres | 10 étages, grille de fenêtres 4×10 par façade, entrée avec auvent, parapet 0.6 m, toit plat enneigé, **cheminée de chaudière carrée** 1.6×1.6×1.4, petit édicule d'ascenseur |
| 10b | `immeuble_a_lum.json` | idem | 120 | chaud | 55 % des fenêtres (motif fixe) |
| 11 | `immeuble_b.json` | 12.0 × 47.6 × 12.0 (toit à `y=46.0`) ; origine centre du sol | 440 | verre bleuté `[0.30,0.45,0.62]`, structure gris foncé `[0.30,0.32,0.38]`, couronne dorée `[0.90,0.72,0.30]` | tour de 15 étages, retrait à mi-hauteur, couronne en haut, antenne rouge (clignotement dynamique côté jeu), cheminée technique 1.6×1.6×1.6 |
| 11b | `immeuble_b_lum.json` | idem | 160 | chaud + quelques bleus | fenêtres |
| 12 | `eglise.json` | 11.0 × 38.0 × 24.0 ; origine centre du sol (au centre de la nef) ; clocher à l'avant `-Z` | 900 | pierre claire `[0.78,0.74,0.68]`, toit ardoise enneigé, portail bois `[0.45,0.28,0.18]`, cloches or | nef (10×8 m, toit 2 pans), clocher carré 6×6 m jusqu'à 22 m avec arches ouvertes et cloche, flèche pyramidale jusqu'à 38 m + croix dorée, porche, 4 vitraux, sacristie annexe (4×5 m, toit bas à `y=9.0`) avec **cheminée** |
| 12b | `eglise_lum.json` | idem | 70 | multicolore chaud | vitraux (rouge, bleu, or) + horloge |
| 13 | `sapin.json` | 3.6 × 7.0 × 3.6 ; origine centre du pied | 110 | vert `[0.12,0.38,0.24]` (variantes foncées par étage), neige `[0.95,0.97,1.0]` sur chaque étage, tronc `[0.35,0.22,0.14]` | tronc, 4 cônes empilés à 6 faces avec charge de neige sur le dessus |
| 14 | `sapin_geant.json` | 28.0 × 64.0 × 28.0 ; origine centre du pied | 1500 | vert `[0.12,0.38,0.24]`, boules rouge/or/bleu/argent, guirlandes dorées, étoile dorée, pied en bois, neige | 10 étages (cônes à 10 faces), tronc, **grande étoile** en cime (haut à `y=64`), boules posées sur les pointes (~120), 3 guirlandes en spirale, cadeaux au pied (8 boîtes), socle en bois de 28 m de diamètre au sol |
| 14b | `sapin_geant_lum.json` | idem | 400 | or `[1.0,0.80,0.30]`, rouge, bleu, blanc | étoile, boules, guirlande lumineuse (émissifs) |
| 15 | `cadeau.json` | 0.9 × 0.8 × 0.9 ; origine centre du dessous | 36 | **papier blanc-gris** `[0.92,0.92,0.95]` (teinté dans le jeu) | boîte + couvercle débordant |
| 15b | `cadeau_ruban.json` | idem | 40 | **blanc** `[1.0,1.0,1.0]` (teinté dans le jeu) | rubans croisés sur la boîte + noeud à 2 boucles |
| 16 | `lampadaire.json` | 0.5 × 5.0 × 0.5 ; origine centre du pied | 60 | fonte `[0.18,0.20,0.24]`, neige sur le chapeau | poteau, base, bras, chapeau de lampe |
| 16b | `lampadaire_lum.json` | idem | 12 | chaud `[1.0,0.85,0.5]` | verre de la lampe |
| 17 (facultatif) | `bonhomme_neige.json` | 1.4 × 2.2 × 1.4 | 100 | blanc, nez orange, charbon, écharpe rouge, chapeau noir | 3 boules, bras en brindilles |
| 18 (facultatif) | `rondin_sapins.json` (groupe de 3 sapins) | 9.0 × 8.0 × 6.0 | 300 | comme `sapin` | optimisation du décor lointain |

**Emplacement local de la bouche de cheminée** (centre de l'ouverture supérieure, dans le repère du modèle, `y` = hauteur du bord du dessus de la cheminée) ; ces valeurs sont utilisées par le jeu pour poser les cibles (`chimney.pos = M * mouth`) :

| Modèle | `mouth` (x, y, z) | Section de la cheminée | Remarque |
|---|---|---|---|
| `maison_a` | `(2.2, 6.0, -1.0)` | 1.0 × 1.0 m | dépasse du toit de 1.3 m (toit à 4.67 m en ce point) |
| `maison_b` | `(-3.0, 7.8, 0.5)` | 1.0 × 1.0 m | dépasse de 1.4 m |
| `maison_c` | `(1.5, 9.4, 0.0)` | 0.9 × 0.9 m | dépasse de 1.5 m |
| `maison_momo` | `(-2.5, 7.4, -0.8)` | 1.1 × 1.1 m | étoile dorée au-dessus (hors ouverture) |
| `immeuble_a` | `(-3.5, 31.4, 3.5)` | 1.6 × 1.6 m | cheminée de chaufferie |
| `immeuble_b` | `(3.5, 47.6, -3.5)` | 1.6 × 1.6 m | cheminée technique |
| `eglise` | `(4.6, 10.2, 6.0)` | 1.0 × 1.0 m | sacristie ; cible `tour` à Q4 |

La bouche doit être une **ouverture sombre** (carré enfoncé de 0.15 m, couleur `[0.06,0.06,0.08]`) pour être lisible. Les valeurs ci-dessus sont des **contrats** : le modeleur doit les respecter à ±0.1 m, ou fournir la valeur réelle dans le `json` sous une clé facultative `"mouth":[x,y,z]` (que le chargeur lit en priorité s'il existe).

**Convoi** (références pour le code) : Rodolphe à `z = -17.3` ; rennes en 4 paires à `z = -4.5, -7.7, -10.9, -14.1`, `x = ±1.1`, `y = -0.9` (sabots sous le plancher du traîneau) avec oscillation `bob = sin(t*8 + phase)*0.25 m` et tangage `±0.08 rad` ; les traits d'attelage sont construits dans le code (`Builder.box`, section 0.06 m). Collisions et caméra utilisent les sphères de 1.5.

Budget total modèles en mémoire : < 20 000 triangles uniques ; instanciés (via chunks) : voir 2.5.

---

## 8. Fin du jeu entier

### 8.1 Cinématique de conclusion (≈ 35 s, texte sur fond de vol)

Déclenchée après le bilan de Q4 (et après le choix « Terminer » ou la livraison à Momo). Caméra en plan large automatique (`cam 1`, orbite lente, ciel qui passe à l'aube), traîneau en pilote automatique au-dessus de la ville illuminée (toutes les maisons livrées éclairées), neige douce, musique en tempo 100, mélodie B seule. 6 cartes de texte, 5 s chacune, apparition en fondu :

1. « Dans toute la ville, des fenêtres s'allument. Les enfants dorment encore, mais les cheminées chantent. »
2. « Le Père Fouettard, perché sur une colline, regarde passer le traîneau. Pour la première fois de l'année, il sourit un tout petit peu. »
3. « Rodolphe ralentit. Les neuf rennes soufflent des nuages de buée. Le Père Noël s'étire : "Ho ho ho ! Tout est livré." »
4. [seulement si la maison de Momo a été livrée] « Et à la maison de Momo, un cadeau tout doré attend sous le sapin. Il y a des surprises qu'on n'oublie pas. »
   [sinon] « Quelque part, une petite lettre n'a pas encore reçu de réponse. Il reste un peu de nuit pour y penser. »
5. « Au Pôle Nord, les lutins ont préparé le chocolat chaud. Le traîneau tourne, le soleil se lève sur les glaces. »
6. « Joyeux Noël, Momo ! »

Passable avec `Échap`/`Entrée`/bouton A (ou tapoter) ; 1re pression = carte suivante, maintien = tout passer.

### 8.2 Écran de crédits (≈ 45 s, défilant, passable)

Fond nuit étoilée (neige `NM.snow`), défilement vertical 40 px/s, texte centré, titres en `Mountains of Christmas`. Contenu :

```
NOËL MOMO

Un jeu de Noël, fait avec amour.

Chapitre 1 : Le Défi du Père Fouettard        <score>  <étoiles>
Chapitre 2 : L'Atelier sens dessus dessous    <score>  <étoiles>
Chapitre 3 : Le Grand Emballage               <score>  <étoiles>
Chapitre 4 : Le Coffre du Lutin Archiviste    <score>  <étoiles>
Chapitre 5 : La Traque des Rennes             <score>  <étoiles>
Chapitre 6 : La Tournée                       <score>  <étoiles>

Idée, direction et inspiration : Momo
Game design et level design : l'équipe de rédaction
Programmation : l'équipe de développement
Modèles 3D : Blender (scripts maison)
Musique et sons : synthèse WebAudio, composition originale
Moteur de vol : Ciel Libre ; moteur de tennis : Balle de Break

Remerciements : le Père Noël, Rodolphe, Tornade, Danseur, Furie,
Fringant, Comète, Cupidon, Éclair, Tonnerre, et le Père Fouettard (bon joueur).

Merci d'avoir joué. Joyeux Noël !
```
Les lignes « chapitre » sont lues depuis `NM.load().done[id]` (`score`, `stars`, `temps` si présents ; « — » sinon). Dernière ligne : « Appuie sur Entrée pour continuer ».

### 8.3 Victoire et sauvegarde

À la fin des crédits (ou dès « Passer » / `Échap`) :
```js
NM.victory('06-tournee', { score: game.score, stars, temps: Math.round(game.time) },
  { title: 'Joyeux Noël !', body: 'Tous les cadeaux sont livrés. Score : ' + game.score + ' · ' + '★'.repeat(stars) + ' · ' + fmtTime(game.time) });
```
`NM.victory` appelle `NM.complete` (donc `done['06-tournee']` est écrit, le meilleur score est conservé) puis affiche la fanfare et les boutons : « Retour au hub » (le chapitre 6 étant le dernier, `NM.next` renvoie `null`). La victoire doit être appelée **une seule fois** par partie (verrou `game.finished`).

### 8.4 Mode debug (`?debug=1`)

- `NM.debugButton(() => finishTour({ score: 12345, stars: 2, temps: 540 }))` : saute **directement** à `NM.victory('06-tournee', …)` (sans cinématique ni crédits) pour les tests automatisés. Le bouton a l'id `nm-debug-finish` (imposé par `NM.debugButton`).
- En plus, avec `debug=1`, exposer `window.__tournee = { game, skipTo(q), finishDistrict(), setAmmo(n), teleport(x,y,z), cinematic() }` : `skipTo(q)` démarre le quartier `q` (0..3) ; `finishDistrict()` force `deliv = quota` ; `cinematic()` lance la cinématique de fin ; `teleport` replace le traîneau. Un deuxième bouton visible « Aller à la cinématique (debug) » appelle `cinematic()`.

---

## 9. Critères d'acceptation (testables)

Les tests automatisés utilisent `?debug=1` et `window.__tournee`.

1. **Démarrage** : la page `levels/06-tournee/index.html?debug=1` se charge sans erreur console ; l'écran titre affiche « Commencer la tournée » ; si les fichiers `assets/models/*.json` sont absents (ou en `file://`), le jeu démarre quand même avec des placeholders.
2. **Dépendances** : la page charge `../../shared/noel.css` et `../../shared/core.js` ; aucun autre CDN que Google Fonts ; aucune écriture `localStorage` en dehors de `NM.save`.
3. **Perfs** : ≥ 55 i/s moyens sur un portable moyen pendant 30 s de vol dans Q3 (le quartier le plus dense) ; ≤ 90 draw calls ; ≤ 220 000 triangles de ville.
4. **Vol arcade** : aucune touche appuyée → le traîneau garde cap, altitude (±1 m) et vitesse de croisière (22 m/s ±0.5) pendant 60 s ; maintenir `S` (monter) ne fait jamais décrocher ni chuter ; la vitesse reste entre 14 et 36 m/s ; le traîneau ne peut pas passer sous `sol + 10 m` hors collision.
5. **Collision** : voler dans un immeuble de Q3 → rebond, `ammo` baisse de 2 (min 0), `tLeft` de 3 s, combo à 0 ; `sleigh.inv` ≈ 2.5 s ; pas de fin de partie, pas d'exception ; 3 collisions en 15 s déclenchent la remontée assistée.
6. **Lancer** : appuyer sur `Espace` crée un cadeau, `ammo` décrémente de 1, cadence mini 0.35 s ; tenir la touche donne ≤ 2 cadeaux/s ; à `ammo = 0`, aucun cadeau, message « Plus de cadeaux ! » ; la souris (bouton gauche), la manette (A) et le tactile lancent aussi.
7. **Balistique** : lâché à `y = 60 m` au-dessus d'un sol plat à 22 m/s, un cadeau atterrit à 55 m (±6 m) devant le point de largage et en 2.9 s (±0.3 s) en l'absence de vent.
8. **Prédicteur** : en mode Complète, l'anneau d'impact prédit est à moins de **1.0 m** du point d'atterrissage réel (sans vent, sans magnétisme, tir sans rien toucher) pour 20 lancers aléatoires ; il devient vert au-dessus d'une cheminée active.
9. **Livraison** : un cadeau passant le plan de la bouche à `d ≤ r × aide` d'une cheminée marquée incrémente `game.deliv`, ajoute `base × mult_kind × mult_combo` au score (valeurs de 3.4), ajoute au combo ; à `d > r` il ne livre pas ; sur une cheminée non marquée : aucun point, aucune pénalité.
10. **Combo** : 3 livraisons réussies à moins de 12 s d'intervalle → `mult_combo = 2.0` ; une 12e seconde sans livraison ou un cadeau raté ramène la chaîne à 0 ; le plafond est ×4.
11. **Cibles** : Q1 contient 10 cheminées marquées (10 `std`), Q2 14 (12 `std` + 2 `or`), Q3 18 (8 `std`, 6 `tour`, 4 `blink`), Q4 22 (10 `std`, 3 `tour`, 6 `blink`, 3 `or`) plus Momo ; les `blink` sont actives 4 s puis éteintes 2 s ; toute cible est à ≥ 55 m d'une autre de son quartier ; aucune cible ne se trouve dans un bâtiment ni à plus de 5 m d'une toiture de la mauvaise hauteur (la bouche coïncide avec `mouth` du modèle ± 0.1 m).
12. **Réserve** : un nuage magique rechargeant de 0 à 12 prend ≈ 3 s ; le sapin géant recharge d'un coup et donne +10 s au chrono une seule fois ; depuis n'importe quelle cible, un nuage magique ou le sapin se trouve à moins de 450 m (test par calcul sur les données de `city`).
13. **Quartiers** : finir un quartier (`deliv >= quota`) affiche le bilan puis charge le suivant avec 12 cadeaux et le chrono du tableau 5.2 ; la lune est plus avancée au début de Q2 qu'au début de Q1 ; Q4 est le seul à avoir du vent (le vent affecte la prédiction de l'aide visée).
14. **Non punitif** : laisser tomber le chrono à 0 ne termine pas le jeu : message « L'aube approche », ciel qui vire au rose en ≤ 15 s, le jeu continue ; après 60 s de prolongation sans livraison, le menu « Un coup de main ? » apparaît ; « Réessayer le quartier » restaure score, cadeaux et chrono d'avant quartier.
15. **Ambiance** : le fond du ciel au début de Q1 est proche de `FOG = [0.05,0.08,0.18]` (±0.03) ; on voit des étoiles et la lune ; l'aurore apparaît au nord ; les fenêtres éclairées restent lumineuses à 1500 m (non voilées par le brouillard).
16. **Audio** : musique en sol majeur à 112 BPM, 16 mesures bouclées ; grelots audibles, plus rapides à vitesse élevée ; `M` coupe tout (musique et sons) via `NM` ; aucune erreur WebAudio avant le premier geste utilisateur.
17. **Modèles** : chaque fichier de la section 7 existe, `vertexCount % 3 === 0`, `bounds` dans ±10 % des dimensions du tableau, `stride === 9`, normales unitaires (±0.01), nombre de triangles dans ±20 % de la cible, `mouth` valide pour les 7 modèles à cheminée.
18. **Fin du jeu** : finir Q4 déclenche la cinématique (6 cartes dont la carte 4 dépend de Momo) puis les crédits, puis l'appel unique de `NM.victory('06-tournee', { score, stars, temps })` ; `NM.isDone('06-tournee')` est vrai ensuite ; les étoiles suivent les seuils 15 000 et 28 000 (et l'absence de prolongation pour la 3e).
19. **Debug** : avec `?debug=1`, le bouton `#nm-debug-finish` appelle `NM.victory` immédiatement avec un `score` numérique, un `stars` entre 1 et 3 et un `temps` en secondes ; `window.__tournee.skipTo(3)` démarre Q4.
20. **Hub / pause** : la touche `Échap` met en pause avec « Retour au hub » fonctionnel ; le jeu s'adapte au redimensionnement de la fenêtre ; le clavier fonctionne en AZERTY et en QWERTY (les touches sont lues par `e.code`).


---

## Révision v2 (retours de la commanditaire)

Le chapitre s'appelle désormais `07-tournee` (dernier chapitre, dossier `levels/07-tournee/`) ; le présent fichier garde son ancien nom. Cette révision remplace les passages contraires des sections 1 à 9.

1. **Pilotage : simulateur de vol.** Le vol arcade est remplacé par le modèle de Ciel Libre (`stepPlane`) : tangage / roulis / lacet sur quaternions, virage coordonné par l'inclinaison, portance et décrochage doux (le nez tombe, bip et message), inertie, gaz réglables (`R`/`F`, `Maj`, molette, gâchettes RT/LT), vitesse de décrochage 15 m/s, vitesse maximale 42 m/s, croisière 23 m/s (gaz 30 %). Remise à l'échelle de la ville : `C.STALL, C.VMAX, C.TURNK`, etc. Entrées : clavier ZQSD/WASD + flèches + A/E (palonnier), souris en manche virtuel avec pointer lock (`NM.settings().sensibilite`, `inverserY`, en plus de l'option « Inverser le tangage » de l'écran titre), manette (stick gauche tangage/roulis, stick droit ou LB/RB lacet, RT/LT gaz, A cadeau, Y caméra, Start pause). Caméras poursuite / poursuite large / cockpit (`C`). HUD : horizon artificiel, vitesse, altitude, hauteur sol, vario, jauge de gaz, compas, échelle de tangage en cockpit, alarme de décrochage et de relief. Les collisions rebondissent toujours (pas de mort) ; une stabilisation douce du roulis dépend de la difficulté.
2. **Deux quartiers seulement** : Village des Flocons (8 cheminées, 170 s) puis Centre-Ville Scintillant (12 cheminées + cadeau doré de la maison de Momo, 220 s), avec le grand sapin au centre de la place, l'église et la maison de Momo sur une petite butte au nord-est. Durée cible 6 à 8 min, cinématique et crédits compris. Les quartiers « Neige-sur-Lac » et « Colline du Clocher » sont supprimés.
3. **Difficulté** (`NM.settings().difficulte`) : facile = +30 % de temps, cheminées 25 % plus larges, pas de vent, pas de pénalité de collision, stabilisation forte ; normale = vent de 2,5 m/s au centre-ville ; difficile = −20 % de temps, cheminées 20 % plus étroites, vent 4,5 m/s (1,8 au village), pénalité de collision plus forte. `aideVisee` (touche H) coupe l'anneau de visée, l'arc et l'aimant.
4. **Objectifs secrets** (`levels/07-tournee/secrets.json`, validés par `NM.findSecret('07-tournee', id, titre)`, jamais annoncés avant d'être trouvés) :
   - `sans-faute` : aucun cadeau perdu sur les deux quartiers (aucun lancer qui tombe ailleurs que dans une cheminée), sans passer de quartier ;
   - `arche` : passer sous l'arche de Noël qui enjambe l'avenue est-ouest avant la place du sapin (entre les piliers, sous le linteau) ;
   - `tir-parfait` : livrer le cadeau doré de la maison de Momo à moins de 0,8 m du centre de la cheminée (sans aimant de visée) ;
   - `tonneau` : un tour complet de roulis dans le même sens ;
   - `nuages` : toucher les trois nuages les plus hauts (altitude 360 à 372 m, plafond 420 m).
5. **Pause et fins** : Reprendre, Paramètres (`NM.openSettings`), Recommencer le quartier, Retour au hub, navigables clavier et manette (B = Reprendre). Cinématique : A / Entrée = suivant, B / Échap = passer ; crédits : A / Entrée. Musique routée vers `NM.sfx._mus`, effets vers `NM.sfx._g`.


## Mise à jour du 23/12/2026 (chapitre 7)

- **Vue plongeante** (`game.cam = 3`), vue par défaut : caméra 62 m au-dessus et 17 m derrière le traîneau, inclinée de 50°, stable (elle suit le cap, pas le roulis). `C` / Y / « Vue » passe à poursuite, large, cockpit ; le choix est mémorisé (`settings.tournee.vue`).
- **Verrouillage** : une cheminée éclairée gardée 1 s (`C.LOCK_T`) dans le viseur, à moins de 230 m, est verrouillée. Le cadeau suivant y est guidé et compte comme « Super ! » ; « PARFAIT » et le secret « Droit au cœur » restent réservés aux tirs manuels. Le verrou est perdu si la cible est dépassée depuis plus d'une seconde ou s'éloigne de plus de 330 m. Toujours actif, même sans l'aide à la visée. Une sortie brève du viseur fait redescendre la jauge au lieu de la remettre à zéro.
- **Viseur** : autour du point de chute en vue plongeante, sous le centre de l'écran dans les autres vues.
- **Montagnes** : 14 montagnes (3 modèles Blender) en couronne autour de la zone de jeu (`MONTS` et `genMountains` dans `city.js`), sans collision.
