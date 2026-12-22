/* Chapitre 2 · niveau caché « Le Back-office ».
   Textes et décor du niveau : tout ce qui se personnalise est ici.
   c / r = colonne / ligne de la carte ATELIER_BACKOFFICE (levels.js), tuiles de 32 px. */
window.ATELIER_OFFICE = {
  porte: { c: 76, r: 14 },                       // porte de service dans le niveau 2
  meta: {
    name: 'Services administratifs', theme: 4, gifts: 0, candies: 0, par: 0, title: 'Accès réservé au personnel',
    movers: [], fakes: [],
    // notes de service, dans l'ordre de la carte (de gauche à droite)
    words: [
      'Le badge est obligatoire. Les personnes sans badge s\'adressent à l\'accueil. L\'accueil est fermé.',
      'Les congés de décembre sont refusés. Pour toute question, le service RH est en congés.',
      'Toute dépense sans justificatif sera refusée. Les lettres d\'enfants ne sont pas des justificatifs.',
      'La réunion de 14 h sur la réduction du nombre de réunions est reportée à une prochaine réunion.',
      'Courrier en attente : 3 relances de la mutuelle, 1 calendrier des poubelles. Le reste est publicitaire.',
    ],
    signature: '- La Direction',
  },
  licencies: ['Arrêt de travail !', 'Droit de retrait !', 'RTT posé !', 'J\'en parle au CSE !', 'C\'est noté au registre !'],
  // salles : c0 à c1, nom sur la plaque, teinte du mur
  salles: [
    { c0: 2,   c1: 17,  nom: 'ENTRÉE DU PERSONNEL',  mur: '#c9c5b6' },
    { c0: 20,  c1: 45,  nom: 'SALLE DE PAUSE',       mur: '#cfc6a8' },
    { c0: 48,  c1: 73,  nom: 'RESSOURCES HUMAINES',  mur: '#b9c4c2' },
    { c0: 76,  c1: 103, nom: 'COMPTABILITÉ',         mur: '#c4c1b2' },
    { c0: 106, c1: 125, nom: 'OPEN SPACE',           mur: '#bcc3c9' },
    { c0: 128, c1: 141, nom: 'M. NOËL, DIRECTEUR',   mur: '#c8bda9' },
  ],
  // lutins au travail : ils ne bougent pas et parlent quand on s'approche
  lutins: [
    { c: 11.5, r: 14, dir: -1, col: '#6f7c86', t: 'T\'as badgé ? Moi, j\'ai badgé.' },
    { c: 22,   r: 14, dir: 1,  col: '#8a7a5c', tasse: 1, t: 'La machine rend plus la monnaie depuis mars.' },
    { c: 29,   r: 14, dir: -1, col: '#7d6a78', tasse: 1, t: 'On a mangé mon yaourt. Y avait mon nom dessus.' },
    { c: 38.5, r: 10, dir: -1, col: '#66788a', t: 'Cassoulet hier. Cassoulet demain. Vous entendez ?' },
    { c: 70.5, r: 14, dir: -1, col: '#6c6f86', t: 'Il me manque votre visite médicale. Celle de 1897.' },
    { c: 81.5, r: 14, dir: 1,  col: '#7a7466', t: 'Il me manque un centime. Je le cherche depuis lundi.' },
    { c: 102.6,  r: 14, dir: -1, col: '#5f7a74', t: 'Le traîneau est amorti depuis longtemps, hein.' },
    { c: 110.5, r: 14, dir: 1, col: '#7d6f62', t: 'Je te mets en copie.' },
    { c: 137,  r: 14, dir: -1, col: '#707a68', t: 'Ah, vous travaillez ici ? Enchanté.' },
  ],
  // affiches : c = centre, y en tuiles ; f = fond
  affiches: [
    { c: 5,    y: 9,   w: 92,  l: ['ACCIDENTS', 'DU TRAVAIL', '0 jour sans'], f: '#f2efe6' },
    { c: 15,   y: 9,   w: 84,  l: ['SOURIEZ', 'non obligatoire'], f: '#e6ecef' },
    { c: 23,   y: 9,   w: 100, l: ['MENU', 'Lun. cassoulet', 'Mar. cassoulet', 'Mer. chou', 'Jeu. cassoulet'], f: '#fbf7e4' },
    { c: 34.5, y: 8,   w: 104, l: ['LAVEZ VOTRE TASSE', 'Ta mère travaille', 'à l\'expédition,', 'pas ici.'], f: '#f6e9a6' },
    { c: 43,   y: 9,   w: 88,  l: ['POT DE DÉPART', 'DE GÉRARD', 'jeudi 17 h', '(eau plate)'], f: '#e9e4f0' },
    { c: 52,   y: 9,   w: 92,  l: ['PRENEZ', 'UN TICKET', 'N° servi : 3', 'Votre n° : 847'], f: '#f2efe6' },
    { c: 62,   y: 7,   w: 108, l: ['ENTRETIENS ANNUELS', 'Objectif 2025 :', 'faire comme en 2024'], f: '#e6ecef' },
    { c: 70,   y: 8,   w: 88,  l: ['RAPPEL', 'Les grelots', 'sont interdits', 'en réunion'], f: '#f2efe6' },
    { c: 81,   y: 9,   w: 100, l: ['CLÔTURE LE 31/12', 'Oui, comme', 'chaque année.'], f: '#f6d9cf' },
    { c: 91,   y: 9.4, w: 96,  l: ['FAUX PLANCHER', 'Travaux prévus', 'en 2019'], f: '#f6e9a6' },
    { c: 109,  y: 9,   w: 92,  l: ['ICI ON EST', 'UNE FAMILLE', '(en CDD)'], f: '#e6ecef' },
    { c: 118,  y: 8,   w: 96,  l: ['PHOTOCOPIEUSE', 'Bourrage bac 2', 'Technicien prévenu', '(en 2021)'], f: '#f2efe6' },
    { c: 137,  y: 9,   w: 88,  l: ['EMPLOYÉ', 'DU MOIS', 'Poste non pourvu'], f: '#fbf7e4' },
  ],
  // mobilier posé devant les blocs pleins de la carte (k = dessin)
  meubles: [
    { k: 'pointeuse', c: 8, r: 11 }, { k: 'distrib', c: 31, r: 12 }, { k: 'plante', c: 21, r: 14 }, { k: 'panneau', c: 34, r: 14 }, { k: 'evier', c: 36, r: 11 },
    { k: 'armoire', c: 54, r: 13, h: 2 }, { k: 'armoire', c: 59, r: 12, h: 3 }, { k: 'armoire', c: 64, r: 13, h: 2 }, { k: 'plante', c: 73, r: 14 },
    { k: 'compta', c: 84, r: 13 }, { k: 'plante', c: 107.8, r: 14 },
    { k: 'cloisonnette', c: 112, r: 14, h: 1 }, { k: 'cloisonnette', c: 116, r: 13, h: 2 }, { k: 'plante', c: 141, r: 14 },
  ],
  bureaux: [                                       // plateaux traversables : colonnes, ligne, ce qu'il y a dessus
    { c0: 24, c1: 27, r: 13, sur: 'cafe' }, { c0: 36, c1: 40, r: 11, sur: '' }, { c0: 96, c1: 102, r: 8, sur: 'classeurs' }, { c0: 130, c1: 133, r: 13, sur: 'courrier' },
  ],
};
