# QA indépendante - Noël Momo (dépôt /home/claude/noel-momo)

Méthode : Chrome (Playwright) servi sur http://localhost:8811, localStorage vide au départ, parcours hub -> prologue -> ch.1... (avec ?debug=1 pour avancer), 30-60 s de jeu réel (clavier/souris, bots simples) dans chaque chapitre, captures 1280x720, 844x390, 390x844.
Aucune erreur console / pageerror relevée nulle part (hub + 6 chapitres, desktop et mobile). Le jeu se parcourt de bout en bout sans blocage.

## BLOQUANT
Aucun.

## IMPORTANT

1. Les interludes du hub (interlude-2 à interlude-6) sont sautés quand on enchaîne avec « Continuer ».
   - Fichiers : shared/core.js (`NM.victory` : bouton « Continuer : <titre> » -> `NM.goLevel(nx.id)`), hub/hub.js l.183 (`lancer()` est le seul endroit qui joue `SCENES[...]` avant un chapitre).
   - Repro : localStorage vide, ?debug=1, hub > Commencer, passer le prologue, dans le chapitre 1 cliquer « Terminer le niveau (debug) » puis « Continuer : L'Atelier... » -> on arrive directement dans le chapitre 2. Idem 2->3, 3->4, 4->5, 5->6 (vérifié). localStorage final : `hub.seen = {prologue:true}` seulement.
   - Constaté : un parcours « naturel » (toujours Continuer) ne voit jamais les 5 interludes, ni l'arrivée de Fouettard dans le traîneau (interlude-6). Les interludes ne se jouent que si on repasse par la carte du hub (Chapitres > Jouer). Contredit le GDD (« Continuer » -> `NM.goHub()`) et la narration du hub.
   - Piste : faire que `NM.victory` renvoie au hub avec un paramètre (ex. `index.html?next=02-atelier`) et que le hub appelle `lancer(next)`, ou que « Continuer » aille au hub.

2. Tutoiement / vouvoiement incohérent (le jeu doit tutoyer Momo).
   - Vouvoiement trouvé : levels/01-tennis/index.html l.1614-1617 (écran « Commandes » : « Appuyez... », « Maintenez... », « Frappez... », « laissez-les rebondir ») et l.774 (« Votre balle est dehors »), l.1632 (« Votre progression du hub n'est pas touchée »), shared/core.js l.8 et l.11 (sous-titres affichés sur la carte du hub : « Récupérez les cadeaux éparpillés », « Retrouvez les neuf rennes dans la forêt ») ; levels/05-rennes/game.js l.27-34 (panneaux : « Ne vous trompez pas », « suivez-les », « ramenez-les », « Rabattez-le ») ; hub/scenes.js l.54 (Mère Noël « Visez bien », acceptable car elle parle aussi au Père Noël) ; levels/06-tournee/index.html l.114 (« Votre navigateur »).
   - Repro : tennis > Commandes ; hub > Chapitres, sélectionner chap. 2 et 5 (le sous-titre est en « vous » alors que tout le reste est en « tu »).

3. Rejouer un chapitre peut faire BAISSER les étoiles/le temps sauvegardés (score gardé au maximum, mais pas les étoiles).
   - Fichier : shared/core.js `NM.complete` (seul `score` est protégé par `prev.score > s.score`).
   - Repro (console) : `NM.complete('03-emballage',{score:7000,stars:3,temps:300}); NM.complete('03-emballage',{score:2000,stars:1,temps:900}); NM.load().done` -> `{score:7000, stars:1, temps:900}`. Dans le jeu : finir le chap. 3 avec 3 étoiles puis le rejouer en 1 étoile : la carte et le récapitulatif affichent 1 étoile avec le score du meilleur essai. Conserver `stars` et `temps` du meilleur essai (ou de celui du meilleur score).

4. Adresse au joueur incohérente : « Père Noël » dans les chapitres, « Momo » ailleurs.
   - Ch.3 (« Salut Père Noël ! », « Merci, Père Noël ! »), ch.5 (« Pardon, Père Noël », pause « La forêt t'attend, Père Noël »), ch.2 (lettre « Cher Père Noël »), pause ch.5 : la joueuse est appelée Père Noël ; ch.4 (« Bonjour Momo ! », « La liste est à toi, Momo ») et ch.6 (« Joyeux Noël, Momo ») et hub l'appellent Momo. Le GDD dit que Momo incarne le Père Noël ; à harmoniser (par ex. « Père Noël » dans les dialogues d'avatar, mais « Momo » dans les textes d'interface et de fin) ou à clarifier dans une réplique.

## MINEUR

5. Étiquette du bouton « Son » périmée dans les menus pause quand on appuie sur M pendant le menu.
   - ch.1 tennis (pause : bouton reste « Son activé ») et ch.4 quiz (bouton reste « Couper le son » après clic ou après M, `keep:true` sans mise à jour du libellé, levels/04-quiz/index.html l.417). Le son bascule bien (un seul basculement par appui dans tous les chapitres et le hub : vérifié), seul le libellé ment.

6. Incohérence de récit autour de Père Fouettard et de Rodolphe.
   - Interlude-6 : Fouettard monte dans le traîneau (« tu tiens le sac de cadeaux »), mais la cinématique du ch.6 le montre « perché sur une colline » (levels/06-tournee/game.js TEXTS) ; l'épilogue le fait parler comme s'il était à bord.
   - Interlude-5 : Rodolphe est listé comme renne disparu, puis « Rodolphe nous guidera » et il « répond » (*Prrr*) dans la scène ; au ch.5 il est à retrouver dans le brouillard.

7. Ton un peu méchant dans le ch.2 (contraire à la règle « jamais de moquerie méchante » de docs/level-design/00) : « Mes jouets te détestent. Moi aussi. » (levels/02-atelier/index.html l.60), « Pas toi. » après les soldats de plomb.

8. Quiz : le palier « Très simple » contient une question peu simple pour 8-10 ans (« Que se passe-t-il si tu essaies de dormir dans un lit dans le Nether ? »). Les pastilles de réponse affichent « 1 / Q », « 2 / W »... (codes QWERTY) alors que l'astuce dit aussi A Z E R ; sur clavier AZERTY la pastille « Q » correspond à la touche A. Sur 844x390 l'ensemble question + aides ne tient pas à l'écran (défilement nécessaire, la carte de question est coupée en haut après le focus).

9. Écrans courts / étroits :
   - 844x390 : l'écran titre du hub coupe le bouton « Crédits » (défilement nécessaire, sans indice visible) ; sur la carte, le panneau détail et le bouton « Jouer » sont sous la ligne de flottaison ; panneau Options : « Fermer » hors écran (défilement). Pas de scroll hint.
   - 390x844 (portrait) ch.6 : le nom du quartier en haut à gauche chevauche la barre de progression de la nuit (« Village des Flocon... ») et la barre des cadeaux en bas chevauche l'aide des touches ; ch.1 : bandeau bleu plein vide sous le court ; ch.2 : petit niveau centré avec grands vides.
   - 844x390 ch.6 : le tableau des touches de l'intro est masqué volontairement (media max-height 520px) -> aucune explication des commandes avant le départ sur mobile paysage (le HUD tactile existe).

10. Ch.6 : en appuyant à répétition sur Espace sans munitions, le message « Plus de cadeaux ! / Cherche un nuage magique ou le sapin » s'empile 3 fois (superposition de textes, levels/06-tournee/game.js `throwGift`/`addMsg`). Esthétique seulement.

11. Textes : tennis « Appuie sur Clic gauche avant qu'elle n'arrive » (tutoriel étape 2, formulation lourde : « Clic gauche » est un nom de bouton) ; M maintenu enfonce plusieurs basculements (shared/core.js l.118 sans `e.repeat`) ; « 1 pts » (pluriel après 1, carte du hub si score = 1, anecdotique).

12. Tennis : le premier clic sur « Jouer » lance obligatoirement l'échauffement de 6 étapes (long, ~1-2 min) ; l'astuce pour le passer (Entrée) n'est pas affichée dans le bandeau, seulement dans la pause (« Passer le tutoriel »).

## Vérifié et conforme
- Parcours complet : hub (Commencer) -> prologue (5 répliques) -> ch.1 -> ... -> ch.6 ; chaque victoire propose « Continuer : <bon chapitre suivant> » et « Retour au hub » ; progression enregistrée (done) ; la carte affiche les états Terminé / À jouer / Verrouillé et les étoiles corrects ; chapitres suivants verrouillés « ??? ».
- Après le ch.6 : retour au hub -> épilogue (6 répliques) joué automatiquement une seule fois, puis récapitulatif (étoiles, temps total, score, tableau) ; bouton principal « Revoir la fin ».
- Échap = pause avec « Retour au hub » dans les 6 chapitres (ch.6 : « Retour au hub » dans le menu pause). Touche M : un seul basculement par appui dans le hub, les options et les 6 chapitres.
- Gameplay réel : tennis (tutoriel étapes 1-3 validées par un bot, ballon, jauges), atelier (déplacements, saut, cadeaux, hints), picross (7 grilles résolues à la souris, animation d'emballage, victoire 7/7, bonus Rodolphe proposé), quiz (16 questions, paliers, nouvelles séries après échec, jokers visibles), rennes (déplacements, dialogue Pipo, carte Tab, pause), tournée 3D (vol, lancer, rechargement, quartier 4 avec la maison de Momo, cinématique) : fonctionnels.
- Noms des 9 rennes cohérents (Tornade, Danseur, Furie, Fringant, Comète, Cupidon, Éclair, Tonnerre, Rodolphe) entre hub, ch.5 et récapitulatif de victoire du ch.5.
