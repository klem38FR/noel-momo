# 00 - Hub, narration et cohérence globale

Fichier cible : `index.html` (racine). Public : enfants de 7 ans et plus, familles. Tout le texte est en français, définitif, prêt à copier dans le code (les guillemets français « » et apostrophes typographiques sont conservés ; dans le JS, utiliser des chaînes entre backticks).

Règle de rédaction : phrases courtes (15 mots maximum en moyenne), pas d'ironie difficile, un mot d'esprit par réplique au plus, jamais de moquerie méchante. Le Père Fouettard est un mauvais perdant attachant, pas un méchant effrayant.

---

## 1. Écran titre du hub

### 1.1 Composition (de l'arrière vers l'avant)

Canvas ou CSS plein écran, ratio libre (le décor se recadre, le titre reste centré).

1. Ciel : dégradé vertical `--nuit` (#0d1b2e) en haut vers `--nuit-2` (#16294a) à l'horizon.
2. Étoiles : environ 90 points blancs/or de 1 à 2 px, scintillement lent (opacité 0,5 à 1 sur 3 à 6 s, phases aléatoires). Une étoile filante toutes les 12 s environ (désactivée en mouvement réduit).
3. Lune : disque `--neige` avec halo doux, en haut à droite (à 78 % de la largeur, 16 % de la hauteur).
4. Aurore boréale : 2 bandes ondulantes vert sapin clair et bleu, très transparentes (opacité maximale 0,25), lentes. Statique en mouvement réduit.
5. Collines enneigées : 2 silhouettes `--neige` / gris-bleu (#dfe7f3 et #c3d0e4), arrière-plan.
6. Village du Pôle Nord (plan moyen, bas de l'écran) : 5 à 6 maisons en bois (`--bois`) à toits enneigés, fenêtres jaune `--or` allumées ; au centre l'atelier (grande cheminée qui fume), un sapin décoré de guirlandes (points rouges, or) à gauche, un court de tennis minuscule à l'extrême gauche (clin d'oeil au chapitre 1). Cheminées : fumée = 3 cercles gris translucides qui montent et s'estompent.
7. Premier plan : sol de neige `--neige` avec bosses, le traîneau garé à droite (silhouette rouge et or, rennes absents : « ils sont dispersés »). Facultatif : Père Noël de dos devant le sapin.
8. Neige : `NM.snow({ count: 140, z: 1 })` en surimpression du décor, sous l'interface (`z` de l'interface supérieur à 1). Si `prefers-reduced-motion` : `count: 40` et pas de scintillement (voir section 6).
9. Titre : « Noël Momo » en `--f-titre`, taille `clamp(56px, 11vw, 140px)`, couleur `--or`, contour/ombre `#000a`, petit léger balancement (rotation +/- 1 degré sur 6 s, désactivé en mouvement réduit). Sous-titre en `--f-texte` 800 : « Sauve Noël, une épreuve après l'autre ».
10. Guirlande : fine ligne courbe en haut de l'écran avec 12 ampoules (rouge, or, vert) qui clignotent doucement (animation CSS d'opacité, désactivée en mouvement réduit).

### 1.2 Menu principal (colonne centrée sous le titre)

Boutons `.nm-btn` agrandis (hauteur minimale 52 px, largeur 280 px, police 20 px), espacés de 12 px, ordre de tabulation = ordre visuel.

| Bouton | Libellé | Comportement |
|---|---|---|
| Principal (or) | `Commencer` si aucun chapitre terminé et prologue jamais vu ; sinon `Continuer` | `Commencer` : lance le prologue puis le chapitre 1. `Continuer` : ouvre la carte, curseur sur le premier chapitre disponible non terminé (ou chapitre 1 si tout est terminé). |
| Secondaire | `Chapitres` | Ouvre la carte de progression (section 2). |
| Secondaire | `Options` | Ouvre le panneau Options (1.3). |
| Secondaire | `Crédits` | Ouvre les crédits (section 4.3) ; accessible sans avoir fini le jeu. |

Sous le menu, ligne discrète (14 px, `--gris`) : « Astuce : appuie sur M pour couper le son. » et l'indicateur de version `v1`.

Si tous les chapitres sont terminés : le bouton principal devient `Revoir la fin` (ouvre l'épilogue) et `Continuer` n'existe plus.

### 1.3 Panneau Options (via `NM.modal`, ou panneau dédié)

Contenu, dans cet ordre :

1. Case/bascule `Son` : Activé / Coupé (`NM.toggleMute()`, reflète la touche M ; libellé à jour en direct). Exemple : « Son : activé ».
2. Bascule `Taille du texte` : Normal / Grand / Très grand (100 %, 125 %, 150 %). Stockée dans `NM.save({ settings: { ...NM.load().settings, texte: 1.25 } })`. Applique `document.documentElement.style.fontSize`.
3. Bascule `Animations réduites` : Auto (suit le système) / Oui / Non. Clé `settings.mouvement`.
4. Bascule `Contraste renforcé` : Non / Oui. Clé `settings.contraste` (voir section 6).
5. Bouton `Réinitialiser la progression` (style `.alt`, texte rouge clair `#ff9aa8`). Au clic, ouvre une confirmation (deuxième `NM.modal`) :
   - Titre : « Tout effacer ? »
   - Texte : « Tes étoiles, tes scores et ton avancée seront effacés. Cette action est définitive. »
   - Boutons : `Non, je garde tout` (premier, focus par défaut) et `Oui, tout effacer` (`.alt`). Le second appelle `NM.reset()`, puis recharge le hub avec le message « C'est tout neuf ! » (toast de 3 s).
   - Échap = Non. La réinitialisation efface aussi `hub` (voir 7.1) car `NM.reset()` remet `defaults()`.
6. Bouton `Fermer` (retour au menu, focus rendu au bouton `Options`).

Les réglages `settings` ne sont PAS effacés par la réinitialisation : le hub les sauvegarde puis les réécrit après `NM.reset()` (`const s = NM.load().settings; NM.reset(); NM.save({ settings: s, muted: ancienMuted });`).

---

## 2. Carte de progression des 6 chapitres

### 2.1 Illustration

Vue horizontale défilante (ou adaptée à l'écran : sur écran étroit, disposition en S sur 2 lignes). Un chemin enneigé sinueux, pointillé or, relie 6 étapes de gauche à droite. Fond : même ciel nocturne que le titre, la neige reste active.

| # | Id | Décor de l'étape (icône ronde 96 px) | Position |
|---|---|---|---|
| 1 | `01-tennis` | Court de tennis enneigé vu de dessus, filet, raquette | Départ, à gauche |
| 2 | `02-atelier` | Atelier en bois, cheminée fumante, cadeaux qui dépassent | |
| 3 | `03-emballage` | Salle d'emballage : table, rouleau de papier rouge, ruban or | |
| 4 | `04-quiz` | Bureau de l'archiviste : coffre-fort, parchemin, lunettes | |
| 5 | `05-rennes` | Forêt de sapins enneigés, empreintes de sabots, nez rouge qui brille | |
| 6 | `06-tournee` | Piste d'envol : traîneau sur un tremplin de neige, étoile polaire | Arrivée, à droite |

Chaque étape est un vrai `<button>` (pas un `<div>` cliquable), avec `aria-label` complet (voir 2.4). Le chemin entre deux étapes est coloré en or si l'étape de départ est terminée, sinon gris `--ligne`.

Le curseur du joueur est un petit Père Noël (icône 40 px) posé sur le chapitre sélectionné ; il glisse vers un autre chapitre en 400 ms (instantané en mouvement réduit).

### 2.2 États d'une étape

Calculés avec `NM.isUnlocked(id)`, `NM.isDone(id)` et `NM.load().done[id]`.

| État | Condition | Rendu | Action |
|---|---|---|---|
| Verrouillé | `!NM.isUnlocked(id)` | Icône grisée (saturation 0, opacité 0,55), cadenas en coin, titre masqué en « ??? » sous le numéro | Clic/Entrée : joue `NM.sfx.ko()` et affiche le message « Termine d'abord le chapitre N-1 » (toast) ; ne lance rien. |
| Disponible | `NM.isUnlocked(id) && !NM.isDone(id)` | Icône en couleur, halo or pulsant (statique en mouvement réduit), pastille « À jouer » (vert `--vert`, texte blanc) | Lance le chapitre (avec interlude si première fois, section 3). |
| Terminé | `NM.isDone(id)` | Icône en couleur, coche verte, 3 emplacements d'étoiles (pleines en or, vides en contour), score en dessous, pastille « Terminé » | Rejouer : lance le chapitre directement, sans interlude (sauf bouton `Revoir l'histoire` du panneau de détail). |

Étoiles : `NM.load().done[id].stars` (entier de 0 à 3 ; si absent, afficher 0 étoile pleine et pas d'erreur). Score : `NM.load().done[id].score` affiché « 1 250 pts » (séparateur de milliers espace fine insécable `\u202f`) ; si absent : ne rien afficher.

### 2.3 Panneau de détail

Sélectionner une étape (clic, ou focus clavier) affiche sous la carte un panneau fixe de 3 lignes :

- Ligne 1 : « Chapitre N - titre » (depuis `NM.CHAPTERS`).
- Ligne 2 : sous-titre (`sub`) et durée estimée (voir tableau).
- Ligne 3 : boutons `Jouer` / `Rejouer` (principal) et, si l'interlude a déjà été vu, `Revoir l'histoire` (secondaire).

| Chapitre | Durée affichée |
|---|---|
| 1 | environ 8 à 10 min |
| 2 | environ 8 à 10 min |
| 3 | environ 7 à 9 min |
| 4 | environ 6 à 8 min |
| 5 | environ 6 à 8 min |
| 6 | environ 8 à 10 min |

Pour un chapitre verrouillé, le panneau affiche : « Pas encore ! » et « Termine d'abord : [titre du chapitre précédent]. » sans révéler la suite.

En-tête de la carte : « Ton voyage au Pôle Nord » et à droite le total d'étoiles « 7 / 18 » avec l'icône étoile.

### 2.4 Libellés d'accessibilité des étapes

- Verrouillé : `aria-label="Chapitre 3, verrouillé. Termine d'abord le chapitre 2."` et `aria-disabled="true"` (le bouton reste focusable pour que le lecteur d'écran l'annonce).
- Disponible : `aria-label="Chapitre 3, Le Grand Emballage, disponible."`
- Terminé : `aria-label="Chapitre 3, Le Grand Emballage, terminé, 2 étoiles sur 3, score 1 250 points."`

L'état n'est jamais indiqué par la couleur seule : cadenas, coche, texte de pastille.

---

## 3. Narration : prologue et interludes

### 3.1 Principe de fonctionnement

- 7 scènes : `prologue` (avant le chapitre 1), puis `interlude-2` à `interlude-6` (avant les chapitres 2 à 6). L'épilogue est traité en section 4.
- Déclenchement : au lancement d'un chapitre depuis le hub, si `NM.load().hub.seen[sceneId]` n'est pas vrai, le hub affiche la scène, la marque vue (`NM.save({ hub: { ...hub, seen: { ...hub.seen, [sceneId]: true } } })`), puis appelle `NM.goLevel(id)`. Si déjà vue : lancement direct.
- Le prologue précède le chapitre 1 lors de `Commencer`. Les interludes N précèdent le chapitre N (ils racontent ce qui vient de se passer et ce qu'on va faire). Un interlude est joué quand on lance le chapitre N pour la première fois, jamais en rejouant.
- Passer : bouton `Passer` toujours visible (touche Échap ou Tab jusqu'au bouton). Passer marque la scène comme vue.
- Revoir : bouton `Revoir l'histoire` dans le panneau de détail (3.4).

### 3.2 Présentation des cases de dialogue

- Un bandeau en bas de l'écran (largeur 90 %, maximum 900 px), fond `--nuit-2` à 95 %, bordure 2 px `--or`, coins arrondis 16 px.
- À gauche : portrait du personnage (rond 96 px, dessiné en CSS/SVG), nom du personnage au-dessus du texte en `--or` 800.
- Texte : `--f-texte`, taille `clamp(18px, 2.4vw, 26px)`, couleur `--neige`, interligne 1,5.
- Texte affiché en une fois (pas de machine à écrire par défaut ; effet lettre par lettre uniquement si mouvement non réduit, 30 caractères par seconde, et un clic/touche affiche tout de suite le texte entier).
- Bouton `Suite` (ou `Terminer` à la dernière réplique), indicateur « 2 / 5 », bouton `Passer`.
- Avancer : clic, Entrée, Espace, flèche droite, bouton A de la manette. Reculer : flèche gauche, bouton B. Passer : Échap.
- Couleurs de nom : Père Noël `#ff7a8a` (rouge clair lisible), Père Fouettard `#d6b48b`, Mère Noël `#ffb3c1`, Lutins `#7be3a8`, Lutin Archiviste `#9ec5ff`, Rodolphe `#ff9d6e`. Contraste vérifié sur `--nuit-2` (supérieur à 4,5:1).
- Le fond derrière le bandeau : un petit décor lié à la scène (voir chaque scène), avec la neige.
- Son : `NM.sfx.click()` à chaque réplique ; `NM.sfx.bell()` au début de chaque scène ; `NM.sfx.fanfare()` à la fin du prologue. Tout est facultatif pour comprendre.

### 3.3 Personnages (noms exacts à respecter partout)

| Nom affiché | Rôle | Aspect | Manière de parler |
|---|---|---|---|
| Père Noël | Héros joué | Rouge et blanc, grande barbe blanche | Chaleureux, rit souvent (« Ho ho ho ! »), optimiste |
| Père Fouettard | Rival, mauvais perdant | Manteau noir et brun, barbe noire, fouet de brindilles | Boudeur, théâtral, drôle malgré lui ; jamais cruel |
| Mère Noël | Voix de la raison | Robe rouge, lunettes rondes, tablier | Douce, pratique, fait de l'humour sec |
| Lutins (au pluriel, ou un lutin nommé « Un lutin ») | Ouvriers de l'atelier | Vert, bonnet pointu à grelot | Pressés, paniqués, enthousiastes |
| Lutin Archiviste | Gardien de la liste et du coffre | Lunettes, parchemin, grand bonnet bleu | Sérieux et pointilleux, adore les jeux vidéo en secret |
| Rodolphe | Renne au nez rouge | Brun, nez rouge lumineux | Ne parle pas : exprime ses répliques par des actions entre astérisques (voir ci-dessous) |

Rodolphe s'exprime par des sons et des gestes écrits entre astérisques, par exemple « *Prrr !* ». Les autres personnages le « traduisent ».

### 3.4 Textes définitifs

Chaque réplique est écrite « PERSONNAGE : texte ». Le décor entre parenthèses est une indication de mise en scène, pas du texte affiché.

#### Prologue (avant le chapitre 1) - décor : le village du Pôle Nord la nuit, jour du 24 décembre

1. **Mère Noël** : Ho là ! C'est la veille de Noël, et quelqu'un frappe très fort à la porte.
2. **Père Fouettard** : C'est moi ! Le Père Fouettard ! Chaque année, c'est toi qui reçois les bravos. Cette année, je veux gagner quelque chose, moi aussi.
3. **Père Noël** : Gagner quoi, mon vieil ami ? Il y a des cadeaux pour tout le monde !
4. **Père Fouettard** : Je te défie au tennis ! Un seul set. Si je gagne, Noël est annulé. Si tu gagnes, je boude dans mon coin.
5. **Père Noël** : Ho ho ho ! Ça tombe bien, j'ai justement une raquette. Que le meilleur gagne !

(5 répliques. Fin : `NM.sfx.fanfare()`, lancement du chapitre 1.)

#### Interlude 2 (avant le chapitre 2 : L'Atelier sens dessus dessous) - décor : devant l'atelier, la porte entrouverte, des cadeaux qui dépassent

1. **Père Noël** : Ho ho ho ! J'ai gagné le set ! Père Fouettard, tu es un bon joueur... Père Fouettard ? Où est-il passé ?
2. **Un lutin** : Père Noël ! Venez vite ! Quelqu'un a tout renversé dans l'atelier !
3. **Mère Noël** : Il a pris de l'avance, ce mauvais perdant. Les cadeaux sont partout : sur les étagères, sur les poutres, et même au-dessus du poêle.
4. **Père Noël** : Alors on les rattrape un par un. Mes bottes sont prêtes à sauter !
5. **Un lutin** : Attention aux planches qui glissent et aux ressorts. Et ne touchez pas aux boules de neige, elles sont fâchées !

(5 répliques.)

#### Interlude 3 (avant le chapitre 3 : Le Grand Emballage) - décor : la salle d'emballage, tas de cadeaux nus, rouleaux de papier

1. **Un lutin** : Bravo, Père Noël ! Tous les cadeaux sont rentrés.
2. **Mère Noël** : Mais regardez : ils sont tout nus, sans papier, sans ruban. Les enfants ne les trouveront pas jolis.
3. **Père Noël** : Alors on les emballe ! Qui a du papier ?
4. **Un lutin** : Moi ! Mais le Père Fouettard a mélangé les rouleaux. Chaque cadeau a sa grille de motifs, et il faut remplir les bonnes cases.
5. **Mère Noël** : C'est un casse-tête, mais un joli. Les chiffres sur les côtés te disent combien de cases se suivent.

(5 répliques.)

#### Interlude 4 (avant le chapitre 4 : Le Coffre du Lutin Archiviste) - décor : le bureau de l'archiviste, un gros coffre-fort, des piles de parchemins

1. **Père Noël** : Tous les cadeaux sont emballés. Il reste un souci : où est la liste des enfants sages ?
2. **Lutin Archiviste** : Elle est là, dans mon coffre. Mais le Père Fouettard a changé le code. Le coffre ne s'ouvre plus qu'avec des réponses.
3. **Mère Noël** : Des réponses à quelles questions ?
4. **Lutin Archiviste** : Des questions sur les jeux vidéo. Il sait que j'adore ça. Ça commence facile, et ça devient de plus en plus difficile. Eh oui, même moi, je ne les connais pas toutes.
5. **Père Noël** : Ho ho ho ! Je suis prêt. J'ai joué avec mes petits-enfants, après tout.

(5 répliques. Le Lutin Archiviste parle de lui à la première personne : il ne triche pas, il joue le rôle de l'animateur du chapitre 4.)

#### Interlude 5 (avant le chapitre 5 : La Traque des Rennes) - décor : l'enclos des rennes, vide, barrière ouverte, empreintes dans la neige

1. **Lutin Archiviste** : Voilà la liste ! Tous les enfants sages sont dedans. Il y en a beaucoup, vous savez.
2. **Père Noël** : Merci ! Allons atteler les rennes au traîneau... Mais l'enclos est vide !
3. **Mère Noël** : La barrière est grande ouverte. Le Père Fouettard s'est vengé encore une fois.
4. **Un lutin** : Les neuf rennes sont partis dans la forêt. Tornade, Danseur, Furie, Fringant, Comète, Cupidon, Éclair, Tonnerre... et Rodolphe.
5. **Père Noël** : Suivons les empreintes ! Rodolphe nous guidera avec son nez rouge.
6. **Rodolphe** : *Prrr ! Prrr !* (Il a l'air très content de servir de lampe.)

(6 répliques. La dernière réplique est affichée en italique ; la parenthèse fait partie du texte affiché, en `--gris`.)

#### Interlude 6 (avant le chapitre 6 : La Tournée) - décor : la piste d'envol, le traîneau chargé, les neuf rennes attelés, la ville en contrebas au loin

1. **Mère Noël** : Les neuf rennes sont là, le traîneau est chargé, la liste est dans ta poche. Il est presque minuit.
2. **Père Noël** : Ho ho ho ! Tout est prêt. Il ne reste plus qu'à faire le tour du monde.
3. **Père Fouettard** : Attendez ! Je... je voulais juste dire... désolé pour le désordre. J'ai été un peu jaloux.
4. **Père Noël** : Aucun problème, mon ami. Viens avec nous ! Tu tiens le sac de cadeaux, moi je conduis.
5. **Père Fouettard** : Moi ? Dans le traîneau ? Bon... d'accord. Mais je ne chante pas.
6. **Mère Noël** : Bon vol ! Visez bien les cheminées, mes chéris. Joyeux Noël !

(6 répliques. Le Père Fouettard accompagne désormais le Père Noël : c'est le fil narratif du chapitre 6, il peut commenter l'action avec des petites bulles, voir section 5.)

### 3.5 Revoir l'histoire

Dans le panneau de détail d'un chapitre dont l'interlude est vu, `Revoir l'histoire` rejoue la scène sans rien modifier. Pour le chapitre 1, il rejoue le prologue.

---

## 4. Épilogue et crédits

### 4.1 Déclenchement

- Après le chapitre 6, `NM.victory('06-tournee', ...)` propose `Continuer` / `Retour au hub`. Comme `NM.next('06-tournee')` est `null`, ce bouton devient `Retour au hub`, qui ramène à `index.html`. Au chargement, si `NM.isDone('06-tournee')` et `!hub.seen.epilogue`, le hub lance automatiquement l'épilogue au lieu de l'écran titre, puis marque `seen.epilogue = true`.
- Rejouable à tout moment via `Revoir la fin` (menu principal, quand tout est terminé) ou depuis la carte (bouton « Épilogue » sous l'étape 6, visible une fois terminée).
- Si le joueur a terminé le chapitre 6 sans avoir terminé les autres (impossible dans le parcours normal, possible si le stockage est modifié) : l'épilogue s'affiche quand même, le récapitulatif calcule seulement sur les chapitres terminés.

### 4.2 Texte de l'épilogue (cases de dialogue, même présentation que 3.2) - décor : la ville endormie en contrebas, le traîneau qui s'éloigne dans le ciel étoilé, premières lueurs du matin

1. **Père Fouettard** : Alors... on a livré tous les cadeaux ? Même ceux du dernier immeuble ?
2. **Père Noël** : Tous, mon ami. Tu as une visée extraordinaire.
3. **Père Fouettard** : Ah bon ? Moi qui croyais être mauvais perdant. Je suis peut-être un bon livreur.
4. **Mère Noël** : (au loin, par radio de traîneau) Le chocolat chaud est prêt ! Il y en a pour tout le monde, y compris pour les rennes.
5. **Rodolphe** : *Prrr ! Prrr !* (Il a déjà la tête dans la tasse.)
6. **Père Noël** : Joyeux Noël à tous les enfants, petits et grands. Ho ho ho !

(6 répliques. Fin : `NM.sfx.fanfare()` puis `NM.sfx.bell()`, la neige tombe plus fort pendant 5 s.)

### 4.3 Récapitulatif

Après l'épilogue, un écran « Ton aventure » (`NM.modal` ou panneau dédié) affiche :

- Titre : « Mission accomplie ! »
- Étoiles totales : somme des `stars` de tous les chapitres, format « 14 / 18 étoiles » avec 18 étoiles dessinées (pleines/vides, regroupées par chapitre : 6 groupes de 3).
- Temps total : somme des `temps` (en secondes, voir 7.1) des 6 chapitres, format « 52 min 14 s » (ou « 1 h 03 min » à partir de 60 min). Si un chapitre n'a pas de `temps` : il est ignoré, et le texte « (temps partiel) » est ajouté.
- Score total : somme des `score`, format « 12 450 pts ».
- Liste par chapitre : 6 lignes avec titre, étoiles, score, temps.
- Message selon étoiles totales :
  - 0 à 8 : « Bravo ! Tu as sauvé Noël. Pourquoi ne pas rejouer pour décrocher plus d'étoiles ? »
  - 9 à 15 : « Super boulot ! Presque toutes les étoiles sont à toi. »
  - 16 à 17 : « Quasi parfait ! Il ne manque que quelques étoiles. »
  - 18 : « Incroyable ! Toutes les étoiles sont à toi. Tu es un vrai lutin de légende. »
- Boutons : `Voir les crédits` (principal), `Retour à la carte`, `Menu principal`.

### 4.4 Crédits (texte définitif, défilement lent, ou pages avec `Suite`)

```
NOËL MOMO

Un jeu de Noël fait avec amour

Idée et direction
  Momo

Conception du jeu et des niveaux
  Une équipe d'agents Claude

Programmation
  Une équipe d'agents Claude

Musique et sons
  Synthétisés en direct avec WebAudio

Modèles 3D
  Créés avec Blender, exportés en JSON

Polices
  Mountains of Christmas et Nunito (Google Fonts)

Merci à
  Les lutins, les rennes, Mère Noël,
  et toi qui as joué jusqu'au bout.

Joyeux Noël !
```

Défilement automatique de 40 s, la neige derrière ; touche Échap, clic ou bouton `Fermer` pour quitter ; sans mouvement (mouvement réduit) : pages fixes de 4 blocs avec `Suite`. Le texte est focusable et lisible par un lecteur d'écran (liste `<ul>`/`<p>`, pas du texte dans un canvas).

---

## 5. Cohérence : ce que chaque chapitre doit respecter

Checklist obligatoire pour les 6 designers de chapitre et pour les développeurs.

### 5.1 Personnages et noms (orthographe exacte)

- « Père Noël », « Père Fouettard », « Mère Noël », « lutin(s) », « Lutin Archiviste », « Rodolphe ».
- Les 9 rennes : Tornade, Danseur, Furie, Fringant, Comète, Cupidon, Éclair, Tonnerre, Rodolphe (jamais les noms anglais).
- Le Père Fouettard n'est jamais cruel : il sabote pour se venger, il ne blesse personne.
- Le joueur est le Père Noël. Il parle peu : les répliques sont dans le hub. Dans un chapitre, au maximum 1 bulle de texte courte par événement (pas de longues cinématiques).
- Le Père Fouettard apparaît physiquement dans le chapitre 1 (adversaire) et, optionnellement, en commentaires dans le chapitre 6 (voir 3.4, interlude 6). Pas dans les chapitres 2 à 5, sauf traces de son passage (écriteaux « Ha ha ! », sacs renversés).
- Orthographe et typographie : espace insécable avant `: ; ! ?` (en HTML : `&nbsp;`), « » pour les citations, apostrophe typographique `'` ou droite, mais cohérente dans tout le jeu (le jeu utilise l'apostrophe droite `'` dans le code, rendue avec `&rsquo;` seulement dans le texte long).

### 5.2 Palette et typographie

- Couleurs : uniquement les variables de `noel.css` : `--nuit` #0d1b2e, `--nuit-2` #16294a, `--ligne` #2c4570, `--rouge` #d7263d, `--vert` #1f7a4d, `--or` #f4c95d, `--neige` #f5f7fb, `--bois` #8a5a3b, `--gris` #a9b8cf. Toute nouvelle teinte est une variante de celles-ci (éclaircie/foncée), jamais une nouvelle famille (pas de violet ni d'orange vif sauf Rodolphe/feu).
- Polices : `Mountains of Christmas` pour les titres, `Nunito` pour le reste, tailles minimum 16 px en jeu (14 px pour les mentions secondaires uniquement).
- Boutons : `.nm-btn` (principal or) et `.nm-btn.alt` (secondaire). Pas de nouveaux styles de bouton sans raison.
- Ambiance : nuit étoilée ou intérieur chaleureux, neige omniprésente ; pas d'horreur ni de violence (pas de sang, pas d'ennemis qui meurent ; les obstacles « font tomber » ou « font rebondir »).

### 5.3 Ton et vocabulaire

- Drôle et tendre, phrases courtes, vocabulaire compris à 7 ans ; pas de jargon, pas d'argot, pas de références adultes.
- Jamais de texte culpabilisant ; un échec est « Presque ! Réessaie. » ou « Pas de souci, on recommence ! ».
- Message de victoire (via `NM.victory`) : un titre court + une phrase qui fait avancer l'histoire (voir tableau 5.6).

### 5.4 Interface commune

| Élément | Règle |
|---|---|
| Touche M | Couper/rétablir le son (déjà géré par `core.js`). Ne pas lui donner d'autre usage. Afficher l'état du son dans l'interface du chapitre (icône haut-parleur, `aria-pressed`). |
| Touche Échap | Ouvre/ferme la pause. Menu de pause : `Reprendre` (focus par défaut), `Recommencer le niveau`, `Son : activé/coupé`, `Retour au hub`. Si une modale (`NM.modal`) est ouverte, Échap la ferme avant tout. |
| Bouton Retour au hub | Toujours accessible : icône maison en haut à gauche, libellé « Hub » avec `aria-label="Retour au hub"`, et dans le menu pause. Une confirmation n'est pas nécessaire ; la progression de la partie en cours est perdue, la progression globale reste. |
| Manette | Start = pause, B = retour dans les menus, A = valider. Quand le gameplay s'y prête. |
| Mode debug | `?debug=1` : `NM.debugButton(...)` pour terminer le niveau. Le hub conserve `?debug=1` quand il lance les chapitres (déjà fait par `NM.goLevel`) : le hub doit donc lui-même lire `NM.debug` et ne pas retirer le paramètre. |
| Fin de chapitre | `NM.victory(id, { score, stars, temps }, { title, body })` (ou `NM.complete` puis `NM.goHub`). `temps` en secondes entières. `stars` entier 0 à 3. |

### 5.5 Sons communs `NM.sfx`

Tous les chapitres utilisent ce vocabulaire sonore commun pour les mêmes événements, afin que le jeu soit cohérent ; les sons spécifiques d'un chapitre s'ajoutent, sans remplacer ceux-ci.

| Événement | Son |
|---|---|
| Clic / validation de menu | `NM.sfx.click()` |
| Bonne réponse, objet récupéré, case juste | `NM.sfx.ok()` |
| Erreur, mauvaise réponse, chute | `NM.sfx.ko()` |
| Collecte spéciale (cadeau, renne retrouvé), clochette | `NM.sfx.bell()` ou `NM.sfx.jingle()` |
| Victoire de chapitre | `NM.sfx.fanfare()` (déjà joué par `NM.victory`) |

Aucune information du jeu ne dépend du son seul : chaque son a toujours un équivalent visuel (voir section 6.5).

### 5.6 Messages de victoire (titre + corps) à utiliser dans `NM.victory`

| Chapitre | Titre | Corps |
|---|---|---|
| 1 | Jeu, set et match ! | Le Père Noël a gagné ! Mais le Père Fouettard a disparu et l'atelier semble très agité... |
| 2 | Tous les cadeaux sont là ! | Ils sont tout nus, il faut maintenant les emballer. |
| 3 | Emballés avec amour ! | Tous les cadeaux sont prêts. Reste à retrouver la liste des enfants sages. |
| 4 | Le coffre est ouvert ! | La liste des enfants sages est en sécurité. Il faut maintenant retrouver les rennes. |
| 5 | Les neuf rennes sont là ! | Le traîneau est attelé. Il est temps de partir. |
| 6 | Mission accomplie ! | Tous les cadeaux sont livrés. Joyeux Noël ! |

### 5.7 Échelle des étoiles (cohérence)

Chaque chapitre définit ses propres seuils, mais suit la même règle :

- 1 étoile : le niveau est terminé (obligatoire pour la progression ; on ne peut pas terminer avec 0 étoile via `victory`).
- 2 étoiles : bonne performance (environ 60 à 70 % du maximum).
- 3 étoiles : excellente performance (95 % ou perfection, mais atteignable par un enfant motivé).
- `stars` toujours entre 1 et 3 à la fin. Les 0 étoile apparaissent seulement en cas de données absentes (affichage de secours du hub).

---

## 6. Accessibilité et confort

### 6.1 Taille du texte et lisibilité

- Taille de base : `html { font-size: 16px }` ; toute taille du hub en `rem`/`clamp`. Le réglage Options (100 %, 125 %, 150 %) change `font-size` de `html`.
- Aucun texte porteur d'information en dessous de 14 px effectifs (au réglage « Normal »).
- Dialogues : `clamp(18px, 2.4vw, 26px)` ; interligne 1,5 ; largeur de ligne maximum 70 caractères.
- Les textes sont du vrai texte HTML (pas du texte dessiné en canvas), sélectionnable.

### 6.2 Contraste

- Texte normal : ratio minimum 4,5:1 (`--neige` sur `--nuit` : plus de 15:1 ; `--or` sur `--nuit` : plus de 10:1 ; `--gris` sur `--nuit` : plus de 7:1 ; `--gris` sur `--nuit-2` : supérieur à 5:1).
- Texte sur image/illustration : toujours posé sur un panneau `--nuit-2` à 90 % d'opacité minimum.
- Éléments d'interface (bordures de boutons, focus) : 3:1 minimum.
- Option « Contraste renforcé » : fond des panneaux `--nuit` opaque, bordures 3 px `--neige`, désactive halos et dégradés décoratifs ; texte en `--neige` seulement.
- Focus visible : `outline: 3px solid var(--neige); outline-offset: 2px` sur tout élément interactif (déjà dans `.nm-btn:focus-visible`), plus un contour `--or` sur les étapes de la carte.

### 6.3 Navigation clavier et manette dans le hub

- Tout est atteignable au clavier. Tab / Maj+Tab : ordre logique (menu, puis dans la carte : étapes de gauche à droite, puis panneau de détail).
- Menu principal : flèches haut/bas déplacent le focus entre les boutons (boucle), Entrée/Espace valident.
- Carte : flèches gauche/droite (et haut/bas) déplacent la sélection d'une étape à l'autre (y compris les verrouillées, pour pouvoir lire l'information), Entrée/Espace lancent l'étape sélectionnée ou affichent le message de verrouillage. Début/Fin : première/dernière étape. Échap : retour au menu principal.
- Manette (API Gamepad, interrogée par `requestAnimationFrame`) : croix directionnelle ou joystick gauche = flèches, A (bouton 0) = Entrée, B (bouton 1) = Échap, Start (bouton 9) = Continuer/Commencer. Un petit repère « Manette détectée » (toast 2 s) s'affiche à la première connexion. Répétition : 400 ms avant la répétition, 120 ms ensuite ; dead zone du joystick 0,5.
- Souris/tactile : toutes les zones cliquables font au moins 44 x 44 px (48 px recommandé). Pas d'action au survol seulement.
- Les modales piègent le focus (Tab ne sort pas), Échap les ferme, et le focus revient au bouton d'origine.
- Annonces : une zone `aria-live="polite"` (visuellement masquée) annonce « Chapitre 3 sélectionné, disponible » à chaque changement de sélection, et les toasts (verrouillé, réinitialisé).

### 6.4 Mouvement réduit (`prefers-reduced-motion`)

Le hub respecte `window.matchMedia('(prefers-reduced-motion: reduce)')` ET le réglage Options `Animations réduites` (Auto / Oui / Non ; Oui force le mode réduit, Non l'ignore).

En mode réduit :

- Neige : `NM.snow({ count: 40 })` et pas de clignotement (sinon neige très lente, ou statique si possible).
- Pas d'étoile filante, pas de scintillement, pas d'aurore ondulante (image fixe), pas de balancement du titre, pas de clignotement des guirlandes, pas de pulsation des halos.
- Déplacement du curseur sur la carte : instantané. Texte des dialogues : affiché en entier d'un coup.
- Défilement des crédits : pages fixes avec `Suite`.
- Transitions entre écrans : fondu de 150 ms maximum (ou aucune).
- Aucun contenu ne clignote plus de 3 fois par seconde, quel que soit le mode.

Pour les chapitres : même règle par défaut (secousses d'écran, flashes et parallaxe réduits ; les chapitres lisent `matchMedia` et le réglage `NM.load().settings.mouvement`).

### 6.5 Aucune dépendance au son

- Tous les sons ont un équivalent visuel (étincelle, texte, vibration de l'icône, changement de couleur + symbole).
- Aucun dialogue n'est parlé : tout est écrit.
- Le jeu se joue entièrement avec le son coupé (touche M, ou son coupé par défaut si le navigateur bloque l'audio).
- Les consignes importantes ne sont jamais données uniquement par un son.

### 6.6 Autres garde-fous

- Pas de flashs lumineux rapides ni de motifs à fort contraste qui clignotent.
- Les couleurs ne sont jamais le seul moyen d'information (cadenas, coche, étoiles, textes).
- Langue de la page : `<html lang="fr">`. Titre : `<title>Noël Momo</title>`. Un lien « Aller au menu » (skip link) est présent en haut de la page.
- Sauvegarde automatique ; aucun écran de perte de progression. Aucun chronomètre qui force le joueur dans le hub ; les chronomètres de chapitre (si présents) sont désactivables ou sans pénalité pour le passage au chapitre suivant.

---

## 7. Spécifications techniques du hub (pour le développeur)

### 7.1 Données

`NM.load()` renvoie `{ done, muted, settings, hub? }`. Le hub ajoute une clé `hub`, enregistrée par `NM.save({ hub })` :

```js
hub: {
  seen: { prologue: true, 'interlude-2': true, ... , epilogue: true },
  startedAt: 1734700000000 // première partie (facultatif)
}
```

Dérivations :

- `done[id] = { at, score, stars, temps }` ; `temps` est un nombre de secondes.
- Étoiles totales : somme de `done[id].stars || 0` sur les 6 chapitres, maximum 18.
- Temps total : somme de `done[id].temps || 0`.
- Premier chapitre à jouer : premier `c` de `NM.CHAPTERS` avec `NM.isUnlocked(c.id) && !NM.isDone(c.id)`.
- Libellé du bouton principal : `Commencer` si `!hub.seen.prologue && aucun chapitre terminé` ; sinon `Continuer` ; tout terminé : `Revoir la fin`.

Après `NM.reset()`, le hub restaure `settings` et `muted` (voir 1.3).

### 7.2 Table des scènes

```js
const SCENES = {
  prologue:      { before: '01-tennis' },
  'interlude-2': { before: '02-atelier' },
  'interlude-3': { before: '03-emballage' },
  'interlude-4': { before: '04-quiz' },
  'interlude-5': { before: '05-rennes' },
  'interlude-6': { before: '06-tournee' },
  epilogue:      { after: '06-tournee' }
};
```

`lancer(id)` : trouve la scène `before` correspondante ; si non vue, la joue, la marque vue, puis `NM.goLevel(id)`.

### 7.3 Événements

- Écouter `window` `nm:complete` (déclenché par `NM.complete`) uniquement si le hub est ouvert (cas rare) pour rafraîchir la carte.
- Rafraîchir la carte à chaque affichage de la page (`pageshow`, y compris quand on revient en arrière depuis un chapitre via le cache du navigateur).

---

## 8. Critères d'acceptation testables (hub)

Chaque ligne est vérifiable manuellement ou avec un test automatisé (par exemple Playwright, en injectant `localStorage['noel-momo-v1']`).

### Écran titre

1. Le titre « Noël Momo » est visible dans le DOM (texte réel) et le sous-titre « Sauve Noël, une épreuve après l'autre » aussi.
2. Une nouvelle partie (`localStorage` vide) affiche les boutons `Commencer`, `Chapitres`, `Options`, `Crédits`, dans cet ordre.
3. Avec `done = { '01-tennis': {...} }`, le bouton principal s'appelle `Continuer`.
4. Avec les 6 chapitres terminés, le bouton principal s'appelle `Revoir la fin`.
5. Le canvas de neige est présent (`.nm-snow`) ; sous `prefers-reduced-motion: reduce`, il contient 40 flocons ou moins (ou n'est pas animé).
6. Aucune erreur dans la console au chargement, même si `localStorage` est vide, corrompu (`"{"`) ou bloqué.

### Carte et progression

7. Avec `localStorage` vide : le chapitre 1 est « disponible », les chapitres 2 à 6 sont « verrouillés » (attribut `aria-disabled="true"` et cadenas visible).
8. Avec `done['01-tennis']` seul : le chapitre 1 est « terminé », le chapitre 2 « disponible », les chapitres 3 à 6 « verrouillés ».
9. Un chapitre terminé avec `stars: 2, score: 1250` affiche 2 étoiles pleines, 1 vide, et le texte « 1 250 pts ».
10. Un chapitre terminé sans `stars` ni `score` n'affiche pas d'erreur (0 étoile pleine, pas de score).
11. Cliquer un chapitre verrouillé ne change pas d'URL et affiche le message « Termine d'abord le chapitre N-1 ».
12. Cliquer `Jouer` sur un chapitre disponible navigue vers `levels/<id>/index.html` (en conservant `?debug=1` si présent).
13. Le compteur d'étoiles « X / 18 » correspond à la somme des étoiles de `done`.

### Narration

14. Lancer `Commencer` avec `localStorage` vide affiche le prologue (5 répliques), puis navigue vers `levels/01-tennis/`.
15. Après avoir vu le prologue, relancer le chapitre 1 ne rejoue pas le prologue (`hub.seen.prologue === true`).
16. Lancer le chapitre 2 pour la première fois affiche l'interlude 2 (5 répliques) ; le relancer ne l'affiche plus.
17. Les nombres de répliques sont : prologue 5, interlude 2 : 5, interlude 3 : 5, interlude 4 : 5, interlude 5 : 6, interlude 6 : 6, épilogue : 6.
18. `Passer` (clic ou Échap) ferme la scène, la marque vue et lance le chapitre.
19. `Revoir l'histoire` rejoue la scène sans changer la progression.
20. Les flèches droite/gauche, Entrée, Espace et le clic font avancer/reculer les répliques ; la dernière réplique affiche `Terminer`.

### Épilogue et crédits

21. Avec les 6 chapitres terminés et `seen.epilogue` faux, ouvrir `index.html` affiche l'épilogue (6 répliques), puis le récapitulatif.
22. Le récapitulatif affiche : étoiles totales « X / 18 », temps total (somme de `temps`) au format « N min S s », score total.
23. Les crédits sont accessibles depuis `Crédits` même sans avoir terminé le jeu, et se ferment avec Échap.

### Options

24. `Son` bascule `NM.load().muted` et reflète la touche M ; le libellé reste à jour.
25. `Réinitialiser la progression` ouvre une confirmation ; `Non, je garde tout` (focus par défaut) ne change rien ; `Oui, tout effacer` vide `done`, `hub` ; le hub se recharge avec uniquement le chapitre 1 disponible.
26. La réinitialisation conserve `settings` (taille du texte, mouvement, contraste) et `muted`.
27. Changer la taille du texte à « Grand » met `html` à 125 % et persiste après rechargement.

### Accessibilité

28. Tout le hub est utilisable au clavier seul (Tab, flèches, Entrée, Échap), sans piège de focus hors modale.
29. Le focus est toujours visible (contour 3 px) ; le focus revient au bouton d'origine à la fermeture d'une modale.
30. Tous les boutons font au moins 44 x 44 px.
31. Les étapes de la carte ont des `aria-label` conformes à la section 2.4 ; la zone `aria-live` annonce le changement de sélection.
32. Avec `prefers-reduced-motion: reduce` : aucune animation CSS en cours (`document.getAnimations().length === 0` sauf animations de transition de 150 ms ou moins).
33. Le jeu complet reste jouable avec le son coupé (aucune instruction exclusivement sonore dans les textes du hub).
34. Une manette simulée (axes/boutons) permet : naviguer dans le menu, lancer un chapitre, passer les dialogues.

### Cohérence

35. Les noms de personnages dans les textes du hub correspondent exactement à la liste de la section 3.3.
36. Les couleurs utilisées appartiennent à la palette de `noel.css` (variantes éclaircies autorisées pour les noms de personnages, section 3.2).
37. `grep -ri "game over" levels hub` ne retourne rien (jamais de game over définitif).
38. Chaque chapitre contient un bouton « Retour au hub », réagit à Échap (pause) et à M (mute), et appelle `NM.complete` / `NM.victory` avec `{ score, stars, temps }`.
