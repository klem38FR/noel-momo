# Chapitre 4 - Le Coffre du Lutin Archiviste (level design)

Dossier cible : `levels/04-quiz/index.html` (DOM, nouveau). Charge `../../shared/noel.css` et `../../shared/core.js`. Id de chapitre : `04-quiz`.
Banque de questions : `docs/level-design/04-quiz-questions.json` (à copier en `levels/04-quiz/questions.json`, ou à inliner dans le HTML si le chargement par `fetch` pose problème en `file://`).

## 1. Pitch et durée

Le Père Fouettard a enfermé la **liste des enfants sages** dans le coffre-fort du Lutin Archiviste, un grand fan de jeux vidéo. Le coffre a 4 verrous, un par palier de quiz. Durée cible : **6 à 8 minutes** (16 questions x environ 20 s de lecture et réponse, plus 5 s d'anecdote, plus intro et fin, plus quelques essais ratés).

Principe volontairement simple : un QCM à 4 propositions, rien d'autre.

## 2. Déroulé

| Palier | Nom | Contenu | Verrou |
|---|---|---|---|
| 1 | Facile | 12 questions sur des jeux variés + 1 seule sur Minecraft | Verrou 1, bronze |
| 2 | Intermédiaire | Franchises rétro, questions de culture générale du jeu | Verrou 2, argent |
| 3 | Difficile | Dates, studios, créateurs, chiffres | Verrou 3, or |
| 4 | Expert | Détails pointus de franchises rétro | Verrou 4, rouge Noël |

- **4 questions par palier, 16 au total.** Tirage aléatoire sans doublon dans le palier correspondant de la banque (13, 18, 19 et 21 questions disponibles, donc au moins 3 essais complets sans répétition).
- **Question Minecraft** (`mc-01`) : à la première partie d'une sauvegarde, elle est toujours la 3e question du palier 1. Une fois affichée (`quizMinecraftVu`), elle rejoint le tirage au hasard.
- Les **4 choix sont mélangés à l'affichage** (algorithme de Fisher-Yates). Dans le JSON, `bonne` est l'index dans `choix` avant mélange ; le jeu doit suivre la bonne réponse après mélange.
- **Seuil de réussite : 3 bonnes réponses sur 4** pour ouvrir le verrou et passer au palier suivant.
- **Échec : jamais punitif.** Le Lutin dit une réplique encourageante, le palier est rejoué avec **4 nouvelles questions** tirées parmi celles pas encore vues dans ce palier (si la réserve est épuisée, on remélange tout le palier). Les verrous déjà ouverts le restent.
- **Coup de pouce** : après 3 échecs d'affilée sur un même palier, le Lutin abaisse le seuil à 2/4 pour ce palier (message : « Je t'ouvre un peu la porte, c'est Noël ! »).
- **Retour de réponse** : dès qu'une réponse est choisie, la bonne réponse est surlignée (icône coche, et croix sur la mauvaise choisie, pas seulement la couleur), puis l'anecdote (1 phrase) s'affiche dans la bulle du Lutin. Bouton « Suivant » (ou Entrée/Espace/A manette) ; pas d'avance automatique, pour laisser le temps de lire.
- **Pas de chrono par question** : le public est familial, des enfants lisent à leur rythme et la lecture de 4 propositions ne doit pas être stressante. Seul un chrono global **invisible** mesure `temps` (secondes, hors pauses).

### Jokers (3 types, par partie)

| Joker | Nombre | Effet |
|---|---|---|
| 50/50 | 2 | Retire 2 mauvaises propositions (jamais la bonne). |
| Demander au lutin | 2 | Le Lutin désigne une proposition : la bonne dans 75 % des cas, une mauvaise au hasard sinon (« Hum, je crois... mais je n'en mettrais pas ma clochette à couper »). Avec `?debug=1&seed=N` le tirage est déterministe. |
| Passer | 2 | Remplace la question par une autre du palier, sans la compter ni bonne ni mauvaise. |

Un joker s'utilise une fois par question, et ne se recharge pas à l'échec d'un palier. Bouton grisé quand le stock est à 0.

### Score et étoiles

- `bonnes` = bonnes réponses du **dernier essai** de chaque palier (maximum 16). `jokers` = jokers utilisés au total.
- `score = bonnes x 100 + (jokers restants) x 50` (maximum 1 100 + 300 = 1 300, environ).
- Étoiles : 1 étoile = chapitre terminé ; 2 étoiles = au moins 13 bonnes ; 3 étoiles = au moins 15 bonnes **et** au plus 2 jokers utilisés.
- `temps` = secondes écoulées au total (essais ratés compris).

## 3. Présentation

### Écran de jeu (DOM, fond nuit `#0d1b2e`, neige `NM.snow()`)

- **Au centre-gauche** : le coffre-fort, en CSS/SVG, avec **4 verrous** alignés en haut (cadenas fermés). Un verrou s'ouvre à chaque palier réussi (animation : le cadenas s'ouvre et tombe, rayon doré, `NM.sfx.bell` + clic métallique).
- **À droite** : le **Lutin Archiviste** (lutin vert, lunettes rondes, bonnet avec une manette de jeu en pompon, pile de cartouches), bulle de dialogue en dessous du coffre.
- **Au centre** : la carte question (bandeau avec le nom du palier et la franchise, texte, 4 gros boutons de réponse numérotés 1 à 4), barre de progression « Question 2 / 4 » et indicateur des 4 verrous.
- **En bas** : les jokers (3 boutons avec leurs compteurs), bouton Pause (Échap).
- Responsive : sous 700 px de large, le Lutin passe au-dessus et le coffre se réduit à une bande de 4 verrous.

### Répliques du Lutin Archiviste (exemples, à varier)

- Intro : « Ho ho... pardon, hi hi ! Je suis l'Archiviste. Le Père Fouettard a verrouillé la liste des enfants sages. Réponds à mes questions de jeux vidéo et le coffre s'ouvrira ! »
- Palier 1 : « On commence en douceur, avec un peu de tout ce qui traîne sur mes étagères. »
- Palier 2 : « Les classiques ! Ma collection de cartouches t'attend. »
- Palier 3 : « Là, il faut avoir de la mémoire. Moi j'ai tout noté dans mes archives. »
- Palier 4 : « Le dernier verrou. Même moi, j'ai dû relire mes notes ! »
- Bonne réponse : « Exact ! », « Bien joué ! », « Tu m'impressionnes ! », « Ça mérite un biscuit ! »
- Mauvaise réponse : « Oh, presque ! », « Pas cette fois... », « Même les rennes se trompent de chemin. »
- Palier réussi : « Clic ! Le verrou n°N saute ! »
- Palier raté : « Ce n'est pas grave, je te donne d'autres questions. Respire un grand coup ! »
- Coup de pouce : « Je t'ouvre un peu la porte, c'est Noël ! »
- Joker Lutin : « Hum, je dirais... [choix]. »
- Dernière question gagnée : « Le dernier verrou cède ! Regarde ! »

### Sons (uniquement `NM.sfx`)

- Clic de bouton : `NM.sfx.click()`. Bonne réponse : `NM.sfx.ok()`. Mauvaise : `NM.sfx.ko()`.
- Verrou qui s'ouvre : `NM.sfx.noise(0.08, 400, 0.3, 'lowpass')` + `NM.sfx.tone(180, 0.1, 0.15, 'square')` + `NM.sfx.bell(1568)`.
- Palier réussi : `NM.sfx.jingle()`. Ouverture du coffre : `NM.sfx.fanfare()` (via `NM.victory`). Parchemin qui se déroule : `NM.sfx.noise(0.4, 3000, 0.1)`.
- Touche M pour couper le son (déjà gérée par `core.js`).

### Contrôles

- **Souris / tactile** : clic ou tap sur une réponse ; boutons ≥ 56 px de haut ; aucun survol obligatoire.
- **Clavier (`e.code`)** : `Digit1`-`Digit4` et `Numpad1`-`Numpad4` pour les réponses (les chiffres fonctionnent sans Maj sur AZERTY car on lit le code physique). Alternative lettres : `KeyQ`, `KeyW`, `KeyE`, `KeyR` (rangée du haut du clavier, qui donne A Z E R sur AZERTY et Q W E R sur QWERTY). Étiquette affichée sur chaque bouton : le chiffre, plus la lettre lue via `navigator.keyboard.getLayoutMap()` si disponible (sinon chiffre seul). `F` = 50/50, `L` = Lutin, `P` = Passer (ou `KeyP` seulement si pas de pause sur P : pause = Échap). Entrée/Espace = Suivant. Flèches haut/bas + Entrée : navigation et validation.
- **Manette (API Gamepad)** : croix directionnelle pour déplacer la sélection, A = valider/Suivant, X = 50/50, Y = Lutin, LB = Passer, Start = Pause. Boutons A/B/X/Y non assignés aux réponses pour éviter les validations accidentelles.

### Accessibilité

- Texte ≥ 18 px, contraste ≥ 4,5:1 ; réponses jamais signalées par la couleur seule (icônes coche et croix, libellé « Bonne réponse »).
- Zone `aria-live="polite"` pour la bulle du Lutin et le retour de réponse ; boutons de réponse en `<button>` avec focus visible ; ordre de tabulation logique.
- Pas de chrono ni de clignotement rapide. `prefers-reduced-motion` : animations réduites (verrou et parchemin apparaissent sans mouvement).
- Pause (Échap) : Reprendre, Couper le son, Retour au hub (`NM.goHub()`).

## 4. Fin du chapitre

1. Après la bonne réponse qui valide le palier 4 : le dernier verrou s'ouvre, le coffre tremble puis la porte pivote (environ 2 s).
2. Un **parchemin** sort du coffre et se déroule (animation CSS d'environ 3 s, sautable par clic ou Entrée) : titre « Liste des enfants sages », puis environ 30 prénoms qui apparaissent un à un (Léa, Hugo, Inès, Lucas, Emma, Louis, Jade, Gabriel, Alice, Nathan, Chloé, Arthur, Manon, Jules, Camille, Léo, Zoé, Raphaël, Lina, Adam, Anna, Noah, Mila, Tom, Sarah, Ethan, Eva, Théo... et « Momo » en dernier, en doré).
3. À la fin de l'animation, appel de :
   `NM.victory('04-quiz', { score, stars, temps }, { title: 'Le coffre est ouvert !', body: 'La liste des enfants sages est à toi. Plus qu'à retrouver les rennes.' })`
   (`NM.victory` enregistre via `NM.complete`, joue la fanfare et propose « Continuer : La Traque des Rennes » / « Retour au hub » ; ne pas appeler `NM.complete` en plus). Le panneau affiche aussi les étoiles et le détail (bonnes réponses, jokers, temps).
4. **Bouton debug** : `NM.debugButton(() => { stats factices { score: 1300, stars: 3, temps: 300 } ; ouvrir le coffre ; NM.victory(...) })` ; il a l'id `nm-debug-finish` fixé par `core.js`.
5. Sauvegarde intermédiaire facultative : `NM.save({ quiz04: { verrous } })` après chaque palier réussi, pour reprendre au bon verrou si la page est rechargée. Rejouer un chapitre terminé repart de zéro.

## 5. Banque de questions

`04-quiz-questions.json` : 71 questions, toutes à 4 propositions plausibles, une seule bonne réponse, anecdote d'une phrase, URL de source.

| Palier | Questions |
|---|---|
| 1 Facile | 13 |
| 2 Intermédiaire | 18 |
| 3 Difficile | 19 |
| 4 Expert | 21 |

Vérification : chaque fait a été confirmé sur les pages de référence indiquées dans `source` (minecraft.wiki, Wikipédia) lues au moyen de WebFetch. Les formulations sont restreintes à ce que la source confirme (jeu original, région précisée quand c'est utile, par exemple « au Japon »). Les mauvaises propositions sont des éléments réels d'autres jeux ou personnages, donc plausibles mais faux.

## 6. Critères d'acceptation (testables)

1. `levels/04-quiz/index.html` charge sans erreur console, avec `NM` défini, et affiche le coffre avec 4 verrous fermés et le Lutin.
2. Le jeu tire exactement 4 questions du palier 1 (sur une sauvegarde neuve, la 3e et elle seule est de franchise `Minecraft`), puis 4 des paliers 2, 3, 4 avec le `palier` correspondant, sans doublon.
3. Les 4 choix affichés d'une question sont ceux du JSON, dans un ordre mélangé ; cliquer sur le bouton correspondant à la bonne réponse est compté bon, quel que soit l'ordre.
4. Les touches `Digit1`-`Digit4` et `KeyQ`/`KeyW`/`KeyE`/`KeyR` sélectionnent la 1re à la 4e proposition affichée ; la manette (A, croix) et le tactile fonctionnent.
5. Après une réponse, la bonne proposition est marquée (coche) et l'anecdote s'affiche ; « Suivant » est obligatoire pour continuer.
6. Avec 3 bonnes sur 4 le verrou s'ouvre et le palier suivant commence ; avec 2 bonnes ou moins, le palier est rejoué avec 4 questions différentes, les verrous ouverts restent ouverts, et aucune réponse d'échec ne bloque la partie.
7. Après 3 échecs d'affilée au même palier, le seuil devient 2/4.
8. 50/50 masque exactement 2 mauvaises propositions et jamais la bonne ; Lutin affiche une suggestion ; Passer remplace la question sans modifier le compte de bonnes ou mauvaises ; les stocks (2/2/2) diminuent et se bloquent à 0.
9. Aucun chrono par question : laisser une question ouverte 60 s ne change rien.
10. Au 4e verrou ouvert, le parchemin s'affiche avec une liste de prénoms et `NM.victory('04-quiz', { score, stars, temps })` est appelé une seule fois ; après cela `NM.isDone('04-quiz') === true` et `NM.load().done['04-quiz']` contient `score`, `stars` (1 à 3) et `temps`.
11. Calcul : 16 bonnes et 0 joker utilisé = 3 étoiles et score 1 300 ; 13 bonnes = 2 étoiles ; 12 bonnes = 1 étoile.
12. Avec `?debug=1`, le bouton `#nm-debug-finish` est visible et termine le chapitre (parchemin puis victoire) ; sans le paramètre, il est absent.
13. Échap ouvre la pause avec « Retour au hub » qui appelle `NM.goHub()` ; M coupe le son.
14. Le jeu s'adapte de 360 px à 1920 px de large sans débordement ; `prefers-reduced-motion` désactive les animations de mouvement.
15. Une partie complète sans erreur dure entre 6 et 8 minutes pour un joueur moyen (test manuel chronométré).
