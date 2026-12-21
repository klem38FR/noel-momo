/* Textes définitifs du hub : scènes de narration, crédits, durées. */
window.HubText = (function () {
  const WHO = {
    noel: { name: 'Père Noël', color: '#ff7a8a' },
    fouettard: { name: 'Père Fouettard', color: '#d6b48b' },
    mere: { name: 'Mère Noël', color: '#ffb3c1' },
    lutin: { name: 'Un lutin', color: '#7be3a8', portrait: 'lutin' },
    archiviste: { name: 'Lutin Archiviste', color: '#9ec5ff' },
    rodolphe: { name: 'Rodolphe', color: '#ff9d6e' }
  };
  const SCENES = {
    prologue: { before: '01-tennis', icon: 1, lines: [
      ['mere', `Ho là ! C'est la veille de Noël, Momo, et quelqu'un frappe très fort à la porte.`],
      ['fouettard', `C'est moi ! Le Père Fouettard ! Chaque année, c'est toi qui reçois les bravos. Cette année, je veux gagner quelque chose, moi aussi.`],
      ['noel', `Gagner quoi, mon vieil ami ? Il y a des cadeaux pour tout le monde !`],
      ['fouettard', `Je te défie au tennis ! Un seul set. Si je gagne, Noël est annulé. Si tu gagnes, je boude dans mon coin.`],
      ['noel', `Ho ho ho ! Ça tombe bien, Momo et moi avons justement des raquettes. Que le meilleur gagne !`]
    ] },
    'interlude-2': { before: '02-atelier', icon: 2, lines: [
      ['noel', `Ho ho ho ! J'ai gagné le set ! Père Fouettard, tu es un bon joueur... Père Fouettard ? Où est-il passé ?`],
      ['lutin', `Père Noël ! Venez vite ! Quelqu'un a tout renversé dans l'atelier !`],
      ['mere', `Il a pris de l'avance, ce mauvais perdant. Les cadeaux sont partout : sur les étagères, sur les poutres, et même au-dessus du poêle.`],
      ['noel', `Alors on les rattrape un par un. Mes bottes sont prêtes à sauter !`],
      ['lutin', `Attention aux planches qui glissent et aux ressorts. Et ne touchez pas aux boules de neige, elles sont fâchées !`]
    ] },
    'interlude-3': { before: '03-emballage', icon: 3, lines: [
      ['lutin', `Bravo, Père Noël ! Tous les cadeaux sont rentrés.`],
      ['mere', `Mais regardez : ils sont tout nus, sans papier, sans ruban. Les enfants ne les trouveront pas jolis.`],
      ['noel', `Alors on les emballe ! Qui a du papier ?`],
      ['lutin', `Moi ! Mais le Père Fouettard a mélangé les rouleaux. Chaque cadeau a sa grille de motifs, et il faut remplir les bonnes cases.`],
      ['mere', `C'est un casse-tête, mais un joli. Les chiffres sur les côtés te disent combien de cases se suivent.`]
    ] },
    'interlude-4': { before: '04-quiz', icon: 4, lines: [
      ['noel', `Tous les cadeaux sont emballés. Il reste un souci : où est la liste des enfants sages ?`],
      ['archiviste', `Elle est là, dans mon coffre. Mais le Père Fouettard a changé le code. Le coffre ne s'ouvre plus qu'avec des réponses.`],
      ['mere', `Des réponses à quelles questions ?`],
      ['archiviste', `Des questions sur les jeux vidéo. Il sait que j'adore ça. Ça commence facile, et ça devient de plus en plus difficile. Eh oui, même moi, je ne les connais pas toutes.`],
      ['noel', `Ho ho ho ! Je suis prêt. J'ai joué avec mes petits-enfants, après tout.`]
    ] },
    'interlude-5': { before: '05-rennes', icon: 5, lines: [
      ['archiviste', `Voilà la liste ! Tous les enfants sages sont dedans. Il y en a beaucoup, vous savez.`],
      ['noel', `Merci ! Allons atteler les rennes au traîneau... Mais l'enclos est vide !`],
      ['mere', `La barrière est grande ouverte. Le Père Fouettard s'est vengé encore une fois.`],
      ['lutin', `Les neuf rennes sont partis dans la forêt. Tornade, Danseur, Furie, Fringant, Comète, Cupidon, Éclair, Tonnerre... et Rodolphe.`],
      ['noel', `Suivons les empreintes ! Et si on entend un *Prrr* dans le brouillard, c'est Rodolphe.`],
      ['lutin', `On voit déjà une petite lumière rouge clignoter tout au nord, dans le brouillard...`]
    ] },
    'interlude-6': { before: '06-bataille', icon: 6, lines: [
      ['rodolphe', `*Prrr, prrr !* (Les neuf rennes sont rentrés à l'enclos, couverts de givre et très fiers d'eux.)`],
      ['noel', `Ho ho ho ! Bravo, Momo, tu as retrouvé tout l'attelage ! Il ne reste qu'à charger le traîneau et...`],
      ['lutin', `Père Noël ! Père Noël ! Les lutins rebelles du Père Fouettard attaquent le village ! Ils lancent des boules de neige sur tout ce qui bouge !`],
      ['mere', `Même sur mes biscuits qui refroidissent ? Alors là, c'en est trop. Ils n'ont pas idée de ce que je peux faire avec une pelle à neige.`],
      ['noel', `Momo, le village a besoin de toi ! Ramasse de la neige, vise bien... et n'oublie pas de te baisser.`]
    ] },
    'interlude-7': { before: '07-tournee', icon: 7, lines: [
      ['fouettard', `Aïe ! Stop ! J'abandonne ! Mes lutins n'ont plus une seule boule de neige, et moi, j'en ai plein les bottes.`],
      ['mere', `Les rebelles sont rentrés au chaud, le village est sauvé, les neuf rennes sont attelés. Il est presque minuit.`],
      ['fouettard', `Je... je voulais juste dire... désolé pour le désordre. J'ai été jaloux, et j'ai fait n'importe quoi.`],
      ['noel', `Aucun problème, mon ami. Viens avec nous ! Tu tiens le sac de cadeaux, moi je conduis.`],
      ['fouettard', `Moi ? Dans le traîneau ? Bon... d'accord. Mais je ne chante pas.`],
      ['mere', `Bon vol ! Visez bien les cheminées, mes chéris. Joyeux Noël !`]
    ] },
    epilogue: { after: '07-tournee', icon: 'ville', lines: [
      ['fouettard', `Alors... on a livré tous les cadeaux ? Même ceux du dernier immeuble ?`],
      ['noel', `Tous, mon ami. Tu as une visée extraordinaire.`],
      ['fouettard', `Ah bon ? Moi qui croyais être mauvais perdant. Je suis peut-être un bon livreur... et un bien meilleur lanceur de boules de neige que de balles de tennis.`],
      ['mere', `(au loin, par radio de traîneau) Le chocolat chaud est prêt ! Il y en a pour tout le monde, y compris pour les rennes.`],
      ['rodolphe', `*Prrr ! Prrr !* (Il a déjà la tête dans la tasse.)`],
      ['noel', `Joyeux Noël, Momo, et à tous les enfants, petits et grands. Ho ho ho !`]
    ] }
  };
  const DUREES = ['environ 4 à 6 min', 'environ 8 à 10 min', 'environ 7 à 9 min', 'environ 6 à 8 min', 'environ 6 à 8 min', 'environ 8 à 10 min', 'environ 6 à 8 min'];
  const CREDITS = [
    ['NOËL MOMO', 'Un jeu de Noël fait avec amour'],
    ['Dédié à', 'Momo, notre joueuse préférée'],
    ['Conception du jeu et des niveaux', 'Une équipe d\'agents Claude'],
    ['Programmation', 'Une équipe d\'agents Claude'],
    ['Musique et sons', 'Synthétisés en direct avec WebAudio'],
    ['Modèles 3D', 'Créés avec Blender, exportés en JSON'],
    ['Polices', 'Mountains of Christmas et Nunito (Google Fonts)'],
    ['Merci à', 'Les lutins (même les rebelles), les rennes, Mère Noël,|le Père Fouettard, qui a fini par monter dans le traîneau,|et toi, Momo, qui as joué jusqu\'au bout.'],
    ['Joyeux Noël !', '']
  ];
  const MSG = [[0, 9, `Bravo Momo ! Tu as sauvé Noël. Pourquoi ne pas rejouer pour décrocher plus d'étoiles ?`],
    [10, 17, `Super boulot ! Beaucoup d'étoiles sont à toi.`],
    [18, 20, `Quasi parfait ! Il ne manque que quelques étoiles.`],
    [21, 21, `Incroyable ! Toutes les étoiles sont à toi. Tu es un vrai lutin de légende.`]];
  /* Adresses directes à Momo (joueuse), regroupées ici pour être faciles à modifier. */
  const MOMO = { titreSous: `Sauve Noël, une épreuve après l'autre`, dedicace: `Un jeu de Noël pour Momo`, carteTitre: `Ton voyage au Pôle Nord, Momo`, mission: `Mission accomplie, Momo !`,
    cent: `Momo, tu as tout vu, tout trouvé, tout fini. Même les lutins du Père Fouettard n'en reviennent pas. Joyeux Noël !`,
    centTitre: `Tu es à 100 %, Momo !` };
  return { MOMO, WHO, SCENES, DUREES, CREDITS, MSG };
})();
