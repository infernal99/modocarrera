
import { Team, Position, Player, PlayerStats, TransferStatus } from './types';

// --- Helpers ---

const generateStats = (pos: Position, rating: number): PlayerStats => {
  const r = (base: number, var_ = 5) => Math.min(99, Math.max(1, base + Math.floor(Math.random() * var_ * 2) - var_));
  switch (pos) {
    case Position.FWD: return { pac: r(rating+3), sho: r(rating+4), pas: r(rating-8), dri: r(rating+1), def: r(35,10), phy: r(rating-5) };
    case Position.MID: return { pac: r(rating-4), sho: r(rating-10), pas: r(rating+4), dri: r(rating+2), def: r(rating-5), phy: r(rating-5) };
    case Position.DEF: return { pac: r(rating-5), sho: r(45,10), pas: r(rating-10), dri: r(rating-15), def: r(rating+4), phy: r(rating+3) };
    case Position.GK:  return { pac: r(rating), sho: r(rating-5), pas: r(rating-5), dri: r(rating+5), def: r(50,10), phy: r(rating) };
    default: return { pac: 60, sho: 60, pas: 60, dri: 60, def: 60, phy: 60 };
  }
};

let pidCounter = 0;
const mkP = (name: string, pos: Position, rating: number, age: number, value: number, teamId: string, isStarter: boolean): Player => {
  pidCounter++;
  let status = TransferStatus.NONE;
  if (rating >= 90) status = TransferStatus.UNTOUCHABLE;
  else if (Math.random() < 0.05) status = TransferStatus.LISTED;

  return {
    id: `p_${teamId}_${pidCounter}`,
    name, position: pos, rating, age, form: 6,
    goals: 0, assists: 0, leagueGoals: 0, leagueAssists: 0, championsGoals: 0, championsAssists: 0,
    marketValue: value, teamId, isStarter,
    contractYears: Math.floor(Math.random() * 4) + 1,
    squadNumber: Math.floor(Math.random() * 99) + 1,
    refusedRenewal: false,
    stats: generateStats(pos, rating),
    matchRatings: [],
    transferStatus: status
  };
};

const mkT = (id: string, name: string, short: string, stadium: string, c1: string, c2: string, budget: number, att: number, def: number, isCL: boolean, rosterData: [string, Position, number, number, number][]): Team => {
  const players = rosterData.map((d, i) => mkP(d[0], d[1], d[2], d[3], d[4], id, i < 11));
  // Add some generic subs if roster is small
  if (players.length < 16) {
      const posList = [Position.DEF, Position.MID, Position.FWD, Position.GK, Position.DEF];
      posList.forEach((pos, i) => players.push(mkP(`${short} Sub ${i+1}`, pos, 70, 20, 5, id, false)));
  }
  
  return {
    id, name, shortName: short, stadium, primaryColor: c1, secondaryColor: c2,
    budget, strengthAttack: att, strengthDefense: def, isInChampionsLeague: isCL,
    players,
    played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0,
    clPlayed: 0, clWon: 0, clDrawn: 0, clLost: 0, clGoalsFor: 0, clGoalsAgainst: 0, clPoints: 0
  };
};

const GK=Position.GK, DF=Position.DEF, MD=Position.MID, FW=Position.FWD;

// --- LA LIGA TEAMS ---

const realMadrid = mkT('t1', 'Real Madrid', 'RMA', 'Santiago Bernabéu', '#F5F5F5', '#1E293B', 250, 94, 89, true, [
  ['T. Courtois',GK,90,32,45], ['D. Carvajal',DF,86,32,25], ['E. Militao',DF,86,26,60], ['A. Rudiger',DF,88,31,40], ['F. Mendy',DF,84,29,30],
  ['A. Tchouameni',MD,86,24,80], ['F. Valverde',MD,90,26,110], ['J. Bellingham',MD,91,21,160],
  ['Rodrygo',FW,87,23,90], ['K. Mbappe',FW,93,25,200], ['V. Junior',FW,92,24,180],
  ['L. Modric',MD,83,39,10], ['E. Camavinga',MD,87,21,90], ['Endrick',FW,80,18,50], ['A. Lunin',GK,82,25,25], ['Brahim',MD,83,25,40], ['A. Guler',MD,79,19,35], ['D. Alaba',DF,84,32,25], ['L. Vazquez',DF,80,33,10]
]);

const barcelona = mkT('t2', 'FC Barcelona', 'FCB', 'Spotify Camp Nou', '#A50044', '#004D98', 60, 89, 85, true, [
  ['M. ter Stegen',GK,88,32,35], ['J. Kounde',DF,85,25,60], ['P. Cubarsi',DF,81,17,50], ['I. Martinez',DF,82,33,15], ['A. Balde',DF,83,20,45],
  ['M. Casado',MD,77,20,20], ['Pedri',MD,87,21,90], ['Dani Olmo',MD,86,26,60],
  ['L. Yamal',FW,88,17,140], ['R. Lewandowski',FW,87,36,20], ['Raphinha',FW,86,27,55],
  ['Gavi',MD,85,20,80], ['F. de Jong',MD,86,27,65], ['R. Araujo',DF,86,25,65], ['I. Pena',GK,77,25,12], ['F. Lopez',MD,81,21,40], ['Ferran',FW,80,24,30], ['Christensen',DF,83,28,35], ['P. Victor',FW,74,22,10]
]);

const atletico = mkT('t3', 'Atletico Madrid', 'ATM', 'Cívitas Metropolitano', '#CB3524', '#FFFFFF', 90, 87, 86, true, [
  ['J. Oblak',GK,88,31,40], ['M. Llorente',DF,84,29,35], ['R. Le Normand',DF,84,27,45], ['J. Gimenez',DF,85,29,40], ['Reinildo',DF,81,30,20],
  ['Koke',MD,83,32,20], ['C. Gallagher',MD,83,24,50], ['R. De Paul',MD,85,30,35],
  ['A. Griezmann',FW,88,33,35], ['J. Alvarez',FW,87,24,90], ['A. Sorloth',FW,83,28,35],
  ['S. Lino',MD,82,24,40], ['A. Correa',FW,82,29,25], ['P. Barrios',MD,80,21,35], ['J. Musso',GK,79,30,10], ['A. Witsel',DF,80,35,8], ['G. Simeone',FW,77,21,20], ['C. Lenglet',DF,79,29,12]
]);

const athletic = mkT('t4', 'Athletic Club', 'ATH', 'San Mamés', '#DA291C', '#FFFFFF', 40, 82, 81, false, [
  ['Unai Simon',GK,85,27,45], ['O. De Marcos',DF,79,35,5], ['D. Vivian',DF,83,25,35], ['A. Paredes',DF,79,24,20], ['Yuri',DF,79,34,5],
  ['B. Prados',MD,78,23,20], ['Ruiz de Galarreta',MD,79,30,15], ['O. Sancet',MD,82,24,40],
  ['I. Williams',FW,82,30,30], ['G. Guruzeta',FW,80,27,25], ['N. Williams',FW,86,22,75],
  ['A. Agirrezabala',GK,77,23,15], ['Yeray',DF,79,29,15], ['M. Vesga',MD,78,31,10], ['A. Berenguer',FW,80,29,20], ['A. Djalo',FW,78,24,20]
]);

const sociedad = mkT('t5', 'Real Sociedad', 'RSO', 'Reale Arena', '#0067B1', '#FFFFFF', 45, 81, 80, false, [
  ['A. Remiro',GK,84,29,35], ['J. Aramburu',DF,76,22,12], ['I. Zubeldia',DF,81,27,30], ['N. Aguerd',DF,80,28,20], ['J. Lopez',DF,78,22,18],
  ['M. Zubimendi',MD,85,25,60], ['L. Sucic',MD,79,21,25], ['Brais Mendez',MD,82,27,35],
  ['T. Kubo',FW,84,23,60], ['M. Oyarzabal',FW,83,27,45], ['S. Becker',FW,78,29,15],
  ['U. Sadiq',FW,77,27,15], ['Barrenetxea',FW,79,22,25], ['Sergio Gomez',MD,78,23,20], ['Elustondo',DF,78,30,12], ['Turrientes',MD,77,22,15]
]);

const girona = mkT('t6', 'Girona FC', 'GIR', 'Montilivi', '#DA291C', '#FFFFFF', 35, 79, 78, true, [
  ['Gazzaniga',GK,80,32,10], ['A. Martinez',DF,76,21,12], ['D. Lopez',DF,78,34,5], ['D. Blind',DF,80,34,8], ['M. Gutierrez',DF,81,23,35],
  ['O. Romeu',MD,78,32,8], ['Y. Herrera',MD,80,26,25], ['I. Martin',MD,80,25,30],
  ['V. Tsygankov',FW,82,26,35], ['A. Ruiz',FW,78,24,20], ['B. Gil',FW,78,23,20],
  ['C. Stuani',FW,77,37,2], ['Portu',FW,78,32,10], ['D. van de Beek',MD,76,27,10], ['L. Krejci',DF,77,25,15], ['Asprilla',FW,76,20,15]
]);

const betis = mkT('t7', 'Real Betis', 'BET', 'Benito Villamarín', '#0BB363', '#FFFFFF', 30, 80, 78, false, [
  ['Rui Silva',GK,80,30,15], ['H. Bellerin',DF,78,29,12], ['D. Llorente',DF,79,30,12], ['Natan',DF,77,23,12], ['R. Perraud',DF,77,26,10],
  ['M. Roca',MD,79,27,18], ['J. Cardoso',MD,78,22,20], ['Isco',MD,84,32,25],
  ['P. Fornals',MD,80,28,20], ['V. Roque',FW,77,19,30], ['A. Ezzalzouli',FW,78,22,20],
  ['Chimy Avila',FW,79,30,15], ['G. Lo Celso',MD,82,28,30], ['Bartra',DF,78,33,5], ['Bakambu',FW,78,33,8], ['Adrian',GK,74,37,1]
]);

const villarreal = mkT('t8', 'Villarreal CF', 'VIL', 'La Cerámica', '#F5E216', '#00529F', 35, 79, 77, false, [
  ['D. Conde',GK,78,26,12], ['K. Femenia',DF,77,33,5], ['R. Albiol',DF,78,38,2], ['E. Bailly',DF,77,30,8], ['S. Cardona',DF,78,25,15],
  ['D. Parejo',MD,82,35,10], ['S. Comesana',MD,79,27,15], ['A. Baena',MD,83,23,45],
  ['I. Akhomach',FW,76,20,15], ['A. Perez',FW,80,31,15], ['Y. Pino',FW,79,21,30],
  ['Gerard',FW,83,32,25], ['P. Gueye',MD,77,25,12], ['J. Foyth',DF,80,26,25], ['T. Barry',FW,75,21,10], ['Denis Suarez',MD,77,30,10]
]);

const valencia = mkT('t9', 'Valencia CF', 'VAL', 'Mestalla', '#FFFFFF', '#000000', 25, 76, 76, false, [
  ['Mamardashvili',GK,85,23,45], ['T. Correia',DF,77,25,15], ['C. Mosquera',DF,78,20,25], ['Y. Gasiorowski',DF,74,19,10], ['J. Gaya',DF,81,29,25],
  ['Pepelu',MD,80,26,25], ['J. Guerra',MD,78,21,25], ['A. Almeida',MD,77,24,18],
  ['D. Lopez',FW,78,22,20], ['H. Duro',FW,79,24,25], ['L. Rioja',FW,76,30,8],
  ['R. Mir',FW,77,27,12], ['H. Guillamon',MD,76,24,15], ['Dimitrievski',GK,79,30,10], ['S. Canos',FW,75,27,8], ['Foulquier',DF,75,31,5]
]);

const sevilla = mkT('t10', 'Sevilla FC', 'SEV', 'Ramón Sánchez Pizjuán', '#FFFFFF', '#DA291C', 30, 77, 76, false, [
  ['O. Nyland',GK,77,33,5], ['J. Angel',DF,75,22,10], ['L. Bade',DF,80,24,25], ['Marcao',DF,76,28,8], ['A. Pedrosa',DF,77,26,12],
  ['L. Agoume',MD,75,22,10], ['D. Sow',MD,78,27,15], ['Saul',MD,79,29,15],
  ['D. Lukebakio',FW,79,26,18], ['I. Romero',FW,77,24,20], ['C. Ejuke',FW,76,26,12],
  ['J. Navas',DF,78,38,2], ['Suso',FW,78,30,10], ['Gudelj',DF,78,32,10], ['Montiel',DF,77,27,12], ['Iheanacho',FW,76,27,12]
]);

const osasuna = mkT('t11', 'CA Osasuna', 'OSA', 'El Sadar', '#DA291C', '#000033', 15, 75, 75, false, [
  ['S. Herrera',GK,78,30,10], ['A. Areso',DF,77,25,12], ['A. Catena',DF,78,29,10], ['F. Boyomo',DF,76,22,10], ['A. Bretones',DF,75,23,8],
  ['L. Torro',MD,77,30,10], ['J. Moncayola',MD,78,26,15], ['A. Oroz',MD,79,22,25],
  ['Ruben Garcia',FW,76,31,8], ['A. Budimir',FW,80,33,10], ['B. Zaragoza',FW,77,22,18],
  ['Moi Gomez',MD,77,30,10], ['Raul Garcia',FW,75,23,8], ['Unai Garcia',DF,75,31,5], ['Herrando',DF,75,23,8], ['I. Munoz',MD,74,22,8]
]);

const getafe = mkT('t12', 'Getafe CF', 'GET', 'Coliseum', '#0059CF', '#FFFFFF', 15, 74, 76, false, [
  ['D. Soria',GK,80,31,15], ['J. Iglesias',DF,75,26,8], ['Djene',DF,78,32,8], ['O. Alderete',DF,77,27,10], ['D. Rico',DF,76,31,5],
  ['M. Arambarri',MD,77,28,12], ['L. Milla',MD,78,29,12], ['C. Uche',MD,74,21,10],
  ['C. Perez',FW,76,26,10], ['B. Mayoral',FW,79,27,15], ['A. Sola',FW,75,21,10],
  ['B. Yildirim',FW,73,22,5], ['P. Nyom',DF,74,36,1], ['J. Santiago',MD,72,20,5], ['Domingos',DF,76,29,8], ['Letacek',GK,72,25,3]
]);

const mallorca = mkT('t13', 'RCD Mallorca', 'RCD', 'Son Moix', '#E20613', '#000000', 15, 74, 75, false, [
  ['D. Greif',GK,76,27,8], ['P. Maffeo',DF,77,27,12], ['M. Valjent',DF,77,28,10], ['A. Raillo',DF,78,32,8], ['J. Mojica',DF,76,31,5],
  ['Samu Costa',MD,78,23,15], ['O. Mascarell',MD,76,31,5], ['S. Darder',MD,79,30,12],
  ['T. Asano',FW,75,29,8], ['V. Muriqi',FW,80,30,15], ['Dani R.',FW,77,28,10],
  ['Abdon',FW,74,31,3], ['Morlanes',MD,75,25,8], ['Lato',DF,75,26,5], ['Copete',DF,75,24,6], ['Leo Roman',GK,73,24,5]
]);

const celta = mkT('t14', 'Celta Vigo', 'RCV', 'Abanca-Balaídos', '#8AC3EE', '#FFFFFF', 20, 76, 74, false, [
  ['V. Guaita',GK,78,37,2], ['O. Mingueza',DF,78,25,15], ['C. Starfelt',DF,77,29,10], ['Jailson',DF,74,28,5], ['H. Alvarez',DF,73,20,10],
  ['F. Beltran',MD,78,25,15], ['D. Sotelo',MD,74,20,10], ['I. Moriba',MD,75,21,8],
  ['I. Aspas',FW,84,37,10], ['B. Iglesias',FW,78,31,10], ['J. Bamba',FW,77,28,10],
  ['Douvikas',FW,77,25,12], ['Swedberg',FW,74,20,8], ['Manquillo',DF,75,30,5], ['Villar',GK,74,27,5], ['Cervi',MD,76,30,5]
]);

const rayo = mkT('t15', 'Rayo Vallecano', 'RAY', 'Vallecas', '#FFFFFF', '#DA291C', 12, 74, 74, false, [
  ['A. Batalla',GK,77,28,8], ['A. Ratiu',DF,76,26,10], ['F. Lejeune',DF,78,33,5], ['A. Mumin',DF,76,26,8], ['Chavarria',DF,74,26,5],
  ['O. Valentin',MD,78,29,10], ['U. Lopez',MD,76,28,8], ['I. Palazon',MD,79,29,15],
  ['J. de Frutos',FW,77,27,12], ['S. Camello',FW,76,23,12], ['A. Garcia',FW,78,31,8],
  ['Trejo',MD,76,36,2], ['Ciss',MD,75,30,5], ['Balliu',DF,76,32,5], ['Nteka',FW,74,26,5], ['Cardenas',GK,74,27,5]
]);

const alaves = mkT('t16', 'D. Alaves', 'ALA', 'Mendizorrotza', '#0059CF', '#FFFFFF', 10, 73, 74, false, [
  ['A. Sivera',GK,77,27,10], ['N. Tenaglia',DF,75,28,6], ['A. Abqar',DF,76,25,10], ['A. Sedlar',DF,74,32,3], ['M. Sanchez',DF,74,21,8],
  ['A. Guevara',MD,77,27,10], ['A. Blanco',MD,76,24,10], ['J. Guridi',MD,76,29,8],
  ['C. Vicente',FW,75,25,10], ['Kike Garcia',FW,74,34,2], ['T. Conechny',FW,74,26,6],
  ['Stoichkov',FW,75,30,6], ['Villalibre',FW,74,26,5], ['Benavidez',MD,73,26,5], ['Novoa',DF,72,21,5], ['Owono',GK,72,23,4]
]);

const laspalmas = mkT('t17', 'Las Palmas', 'LPA', 'Gran Canaria', '#FFD700', '#0059CF', 12, 73, 73, false, [
  ['J. Cillessen',GK,77,35,3], ['V. Rozada',DF,73,27,4], ['A. Suarez',DF,75,31,5], ['M. Marmol',DF,77,23,15], ['A. Munoz',DF,75,29,6],
  ['K. Rodriguez',MD,80,28,25], ['J. Munoz',MD,76,29,8], ['A. Moleiro',MD,78,20,30],
  ['S. Ramirez',FW,75,29,6], ['O. McBurnie',FW,74,28,6], ['A. Januzaj',FW,76,29,8],
  ['Fabio S.',FW,76,22,12], ['Loiodice',MD,75,23,8], ['McKenna',DF,74,27,5], ['Mata',FW,74,35,2], ['Horkas',GK,72,25,2]
]);

const leganes = mkT('t18', 'CD Leganes', 'LEG', 'Butarque', '#0059CF', '#FFFFFF', 10, 72, 73, false, [
  ['Soriano',GK,74,26,5], ['Rosier',DF,75,27,6], ['S. Gonzalez',DF,75,32,4], ['J. Saenz',DF,74,27,5], ['J. Hernandez',DF,74,26,5],
  ['Y. Neyou',MD,74,27,5], ['S. Cisse',MD,73,23,6], ['D. Brasanac',MD,74,32,3],
  ['J. Cruz',FW,74,23,6], ['De la Fuente',FW,75,25,8], ['E. Franquesa',FW,73,27,4],
  ['Munir',FW,75,29,6], ['Haller',FW,78,30,12], ['Tapia',MD,76,29,8], ['Nastasic',DF,75,31,3], ['Dmitrovic',GK,75,32,4]
]);

const valladolid = mkT('t19', 'R. Valladolid', 'VLD', 'José Zorrilla', '#56008C', '#FFFFFF', 10, 72, 72, false, [
  ['K. Hein',GK,73,22,6], ['L. Perez',DF,75,29,6], ['J. Bah',DF,72,20,4], ['E. Comert',DF,74,26,5], ['L. Rosa',DF,73,23,5],
  ['S. Juric',MD,73,26,4], ['V. Meseguer',MD,74,25,5], ['S. Amallah',MD,75,27,6],
  ['R. Moro',FW,74,21,8], ['J. Latasa',FW,73,23,5], ['A. Ndiaye',FW,73,22,5],
  ['Kenedy',FW,74,28,5], ['Sylla',FW,73,30,3], ['K. Perez',MD,74,32,4], ['J. Sanchez',DF,73,28,3], ['Ferreira',GK,72,28,3]
]);

const espanyol = mkT('t20', 'RCD Espanyol', 'ESP', 'RCDE Stadium', '#0059CF', '#FFFFFF', 15, 73, 73, false, [
  ['Joan Garcia',GK,76,23,15], ['O. El Hilali',DF,74,23,6], ['M. Kumbulla',DF,75,24,8], ['L. Cabrera',DF,76,33,3], ['C. Romero',DF,74,25,5],
  ['A. Kral',MD,76,26,8], ['J. Gragera',MD,75,24,6], ['A. Aguado',MD,75,28,6],
  ['J. Puado',FW,77,26,12], ['A. Veliz',FW,74,20,10], ['J. Carreras',FW,73,21,6],
  ['Cheddira',FW,75,26,8], ['P. Milla',FW,75,31,4], ['Tejero',DF,74,27,4], ['Calero',DF,74,28,4], ['Pacheco',GK,75,32,3]
]);

// --- EUROPEAN TEAMS (UCL) ---

const manCity = mkT('e1', 'Manchester City', 'MCI', 'Etihad Stadium', '#6CABDD', '#FFFFFF', 200, 93, 89, true, [
  ['Ederson',GK,88,31,45], ['K. Walker',DF,84,34,15], ['R. Dias',DF,88,27,80], ['M. Akanji',DF,86,29,45], ['J. Gvardiol',DF,86,22,85],
  ['Rodri',MD,92,28,130], ['K. De Bruyne',MD,90,33,50], ['B. Silva',MD,87,30,55], ['P. Foden',MD,89,24,120],
  ['E. Haaland',FW,92,24,200], ['J. Doku',FW,84,22,60],
  ['I. Gundogan',MD,85,33,20], ['Savinho',FW,83,20,50], ['J. Stones',DF,85,30,40], ['Kovacic',MD,83,30,30], ['Ortega',GK,80,31,15], ['Grealish',FW,84,29,45]
]);

const arsenal = mkT('e2', 'Arsenal', 'ARS', 'Emirates Stadium', '#EF0107', '#FFFFFF', 150, 90, 90, true, [
  ['D. Raya',GK,86,29,45], ['B. White',DF,85,26,55], ['W. Saliba',DF,89,23,100], ['Gabriel',DF,87,26,65], ['J. Timber',DF,82,23,45],
  ['D. Rice',MD,88,25,110], ['T. Partey',MD,83,31,25], ['M. Odegaard',MD,89,25,100],
  ['B. Saka',FW,90,23,140], ['K. Havertz',FW,85,25,70], ['G. Martinelli',FW,84,23,75],
  ['L. Trossard',FW,83,29,35], ['M. Merino',MD,83,28,40], ['Calafiori',DF,82,22,50], ['G. Jesus',FW,82,27,45], ['Sterling',FW,82,29,30], ['Jorginho',MD,80,32,10]
]);

const liverpool = mkT('e3', 'Liverpool', 'LIV', 'Anfield', '#C8102E', '#FFFFFF', 140, 90, 88, true, [
  ['Alisson',GK,89,31,50], ['Alexander-Arnold',DF,87,25,85], ['I. Konate',DF,84,25,55], ['V. van Dijk',DF,89,33,40], ['A. Robertson',DF,85,30,35],
  ['R. Gravenberch',MD,84,22,60], ['A. Mac Allister',MD,86,25,70], ['D. Szoboszlai',MD,85,23,75],
  ['M. Salah',FW,89,32,55], ['D. Jota',FW,84,27,50], ['L. Diaz',FW,86,27,75],
  ['D. Nunez',FW,83,25,65], ['C. Gakpo',FW,83,25,50], ['F. Chiesa',FW,82,26,35], ['C. Jones',MD,80,23,35], ['Quansah',DF,77,21,25], ['Kelleher',GK,79,25,20]
]);

const astonVilla = mkT('e4', 'Aston Villa', 'AVL', 'Villa Park', '#670E36', '#95BWE5', 80, 83, 82, true, [
  ['E. Martinez',GK,86,32,40], ['M. Cash',DF,79,27,20], ['E. Konsa',DF,81,26,30], ['P. Torres',DF,83,27,45], ['L. Digne',DF,80,31,15],
  ['A. Onana',MD,80,23,45], ['Y. Tielemans',MD,82,27,35], ['J. McGinn',MD,82,29,30],
  ['L. Bailey',FW,82,27,35], ['O. Watkins',FW,85,28,60], ['M. Rogers',FW,78,22,25],
  ['J. Duran',FW,79,20,35], ['I. Maatsen',DF,79,22,35], ['Barkley',MD,78,30,10], ['Kamara',MD,80,24,30], ['Mings',DF,78,31,10]
]);

const bayern = mkT('e5', 'Bayern Munich', 'BAY', 'Allianz Arena', '#DC052D', '#FFFFFF', 160, 91, 86, true, [
  ['M. Neuer',GK,86,38,10], ['R. Guerreiro',DF,82,30,20], ['D. Upamecano',DF,84,25,45], ['Kim Min-jae',DF,85,27,50], ['A. Davies',DF,85,23,65],
  ['J. Kimmich',MD,87,29,50], ['A. Pavlovic',MD,81,20,45], ['J. Musiala',MD,89,21,140],
  ['M. Olise',FW,84,22,65], ['H. Kane',FW,91,31,100], ['S. Gnabry',FW,83,29,35],
  ['L. Sane',FW,84,28,45], ['K. Coman',FW,83,28,40], ['Palhinha',MD,85,29,50], ['Muller',FW,82,35,10], ['Tel',FW,79,19,30], ['Ulreich',GK,75,36,2]
]);

const leverkusen = mkT('e6', 'B. Leverkusen', 'B04', 'BayArena', '#000000', '#E32221', 95, 87, 85, true, [
  ['L. Hradecky',GK,83,34,10], ['E. Tapsoba',DF,84,25,45], ['J. Tah',DF,85,28,40], ['P. Hincapie',DF,83,22,50],
  ['J. Frimpong',DF,86,23,65], ['G. Xhaka',MD,86,31,30], ['E. Palacios',MD,83,25,45], ['Alex Grimaldo',DF,86,28,55],
  ['F. Wirtz',MD,90,21,140], ['V. Boniface',FW,84,23,55], ['M. Terrier',FW,80,27,25],
  ['R. Andrich',MD,82,29,25], ['P. Schick',FW,81,28,25], ['A. Garcia',MD,81,26,30], ['Hofmann',MD,82,31,25], ['Mukiele',DF,79,26,15]
]);

const dortmund = mkT('e7', 'B. Dortmund', 'BVB', 'Signal Iduna Park', '#FDE100', '#000000', 90, 84, 83, true, [
  ['G. Kobel',GK,86,26,50], ['Y. Couto',DF,78,22,25], ['W. Anton',DF,81,28,25], ['N. Schlotterbeck',DF,84,24,50], ['J. Ryerson',DF,79,26,20],
  ['E. Can',MD,81,30,15], ['P. Gross',MD,80,33,10], ['M. Sabitzer',MD,83,30,25],
  ['J. Brandt',MD,84,28,40], ['S. Guirassy',FW,83,28,35], ['K. Adeyemi',FW,80,22,40],
  ['Malen',FW,81,25,30], ['Gittens',FW,78,20,30], ['Nmecha',MD,79,23,25], ['Sule',DF,81,29,20], ['Beier',FW,78,21,25]
]);

const psg = mkT('e8', 'Paris SG', 'PSG', 'Parc des Princes', '#004170', '#DA291C', 220, 88, 86, true, [
  ['G. Donnarumma',GK,88,25,75], ['A. Hakimi',DF,86,25,70], ['Marquinhos',DF,86,30,50], ['W. Pacho',DF,81,22,40], ['N. Mendes',DF,84,22,60],
  ['Vitinha',MD,86,24,65], ['J. Neves',MD,83,19,60], ['Zaire-Emery',MD,82,18,65],
  ['O. Dembele',FW,85,27,55], ['M. Asensio',FW,82,28,30], ['B. Barcola',FW,84,21,70],
  ['G. Ramos',FW,81,23,45], ['Kolo Muani',FW,81,25,40], ['F. Ruiz',MD,83,28,35], ['L. Hernandez',DF,83,28,40], ['Doue',FW,78,19,30], ['Safonov',GK,79,25,20]
]);

const inter = mkT('e9', 'Inter Milan', 'INT', 'San Siro', '#010E80', '#000000', 100, 88, 89, true, [
  ['Y. Sommer',GK,85,35,15], ['B. Pavard',DF,84,28,40], ['F. Acerbi',DF,84,36,5], ['A. Bastoni',DF,86,25,80],
  ['D. Dumfries',DF,83,28,30], ['N. Barella',MD,87,27,85], ['H. Calhanoglu',MD,87,30,50], ['H. Mkhitaryan',MD,83,35,10], ['F. Dimarco',DF,86,26,60],
  ['M. Thuram',FW,85,27,70], ['L. Martinez',FW,89,27,110],
  ['M. Taremi',FW,81,32,15], ['P. Zielinski',MD,82,30,30], ['Frattesi',MD,82,24,40], ['Bisseck',DF,79,23,25], ['Carlos Augusto',DF,80,25,25]
]);

const milan = mkT('e10', 'AC Milan', 'MIL', 'San Siro', '#FB090B', '#000000', 90, 84, 83, true, [
  ['M. Maignan',GK,87,29,60], ['Emerson',DF,78,25,20], ['F. Tomori',DF,83,26,40], ['S. Pavlovic',DF,80,23,30], ['T. Hernandez',DF,86,26,75],
  ['Y. Fofana',MD,81,25,35], ['T. Reijnders',MD,82,26,35], ['R. Loftus-Cheek',MD,81,28,25],
  ['C. Pulisic',FW,84,25,50], ['A. Morata',FW,82,31,20], ['R. Leao',FW,87,25,90],
  ['T. Abraham',FW,79,26,20], ['Chukwueze',FW,79,25,25], ['Bennacer',MD,81,26,30], ['Thiaw',DF,79,23,25], ['Calabria',DF,78,27,15]
]);

const juventus = mkT('e11', 'Juventus', 'JUV', 'Allianz Stadium', '#FFFFFF', '#000000', 110, 84, 85, true, [
  ['Di Gregorio',GK,81,27,20], ['N. Savona',DF,74,21,10], ['Bremer',DF,85,27,60], ['F. Gatti',DF,80,26,25], ['J. Cabal',DF,76,23,15],
  ['M. Locatelli',MD,82,26,35], ['K. Thuram',MD,80,23,35], ['T. Koopmeiners',MD,84,26,55],
  ['A. Cambiaso',MD,81,24,35], ['D. Vlahovic',FW,84,24,75], ['K. Yildiz',FW,79,19,45],
  ['Douglas Luiz',MD,83,26,45], ['N. Gonzalez',FW,82,26,35], ['F. Conceicao',FW,78,21,30], ['Danilo',DF,80,33,10], ['Kalulu',DF,79,24,25]
]);

const atalanta = mkT('e12', 'Atalanta', 'ATA', 'Gewiss Stadium', '#1A74E2', '#000000', 50, 83, 81, true, [
  ['Carnesecchi',GK,80,24,25], ['Djimsiti',DF,79,31,10], ['Hien',DF,78,25,15], ['Kolasinac',DF,79,31,8],
  ['Bellanova',DF,80,24,30], ['Ederson',MD,82,25,45], ['De Roon',MD,80,33,10], ['Ruggeri',DF,77,22,15],
  ['De Ketelaere',FW,81,23,40], ['Retegui',FW,79,25,25], ['Lookman',FW,83,26,45],
  ['Pasalic',MD,80,29,15], ['Zaniolo',FW,78,25,15], ['Samardzic',MD,79,22,30], ['Scalvini',DF,80,20,40], ['Scamacca',FW,80,25,30]
]);

const benfica = mkT('e13', 'Benfica', 'SLB', 'Estádio da Luz', '#DA291C', '#FFFFFF', 60, 82, 81, true, [
  ['Trubin',GK,80,23,25], ['Bah',DF,79,26,20], ['Otamendi',DF,80,36,5], ['Antonio Silva',DF,82,20,45], ['Carreras',DF,76,21,12],
  ['Florentino',MD,79,25,25], ['Kokcu',MD,82,23,40], ['Aursnes',MD,80,28,25],
  ['Di Maria',FW,83,36,10], ['Pavlidis',FW,81,25,30], ['Akturkoglu',FW,80,25,25],
  ['R. Sanches',MD,77,27,10], ['Rollheiser',FW,76,24,15], ['Cabral',FW,77,26,15], ['Beste',DF,77,25,15], ['Prestianni',FW,74,18,15]
]);

const sporting = mkT('e14', 'Sporting CP', 'SCP', 'José Alvalade', '#0BB363', '#FFFFFF', 55, 83, 82, true, [
  ['Israel',GK,76,24,10], ['Debast',DF,78,20,25], ['Diomande',DF,80,20,40], ['Inacio',DF,81,23,45],
  ['Quenda',MD,75,17,20], ['Hjulmand',MD,81,25,40], ['Morita',MD,79,29,15], ['N. Santos',DF,80,29,20],
  ['Trincao',FW,80,24,30], ['Gyokeres',FW,86,26,85], ['Pote',FW,82,26,45],
  ['Edwards',FW,78,25,20], ['Braganca',MD,77,25,15], ['Harder',FW,74,19,10], ['Reis',DF,77,24,15], ['Catamo',MD,77,23,20]
]);

const leipzig = mkT('e15', 'RB Leipzig', 'RBL', 'Red Bull Arena', '#FFFFFF', '#E32221', 85, 83, 82, true, [
  ['Gulacsi',GK,82,34,8], ['Geertruida',DF,80,24,30], ['Orban',DF,82,31,20], ['Lukeba',DF,81,21,45], ['Raum',DF,81,26,30],
  ['Haidara',MD,79,26,20], ['Seiwald',MD,77,23,20], ['Simons',MD,84,21,80],
  ['Baumgartner',MD,80,25,25], ['Openda',FW,84,24,60], ['Sesko',FW,80,21,45],
  ['Henrichs',DF,79,27,20], ['Kampl',MD,78,33,5], ['Nusa',FW,76,19,25], ['Poulsen',FW,77,30,8], ['Vermeeren',MD,76,19,20]
]);

const psv = mkT('e16', 'PSV', 'PSV', 'Philips Stadion', '#DA291C', '#FFFFFF', 45, 80, 79, true, [
  ['Benitez',GK,79,31,12], ['Karsdorp',DF,76,29,8], ['Flamingo',DF,75,21,12], ['Boscagli',DF,79,26,20], ['Dams',DF,72,20,5],
  ['Schouten',MD,80,27,30], ['Veerman',MD,81,25,35], ['Til',MD,77,26,12],
  ['Bakayoko',FW,80,21,40], ['L. de Jong',FW,81,34,10], ['Lang',FW,79,25,20],
  ['Pepi',FW,76,21,15], ['Saibari',MD,77,23,20], ['Tillman',MD,78,22,25], ['Lozano',FW,79,29,15], ['Drommel',GK,74,27,4]
]);

export const LIGA_TEAMS: Team[] = [realMadrid, barcelona, atletico, athletic, sociedad, girona, betis, villarreal, valencia, sevilla, osasuna, getafe, mallorca, celta, rayo, alaves, laspalmas, leganes, valladolid, espanyol];
export const EUROPEAN_TEAMS: Team[] = [manCity, arsenal, liverpool, astonVilla, bayern, leverkusen, dortmund, psg, inter, milan, juventus, atalanta, benfica, sporting, leipzig, psv];

export const INITIAL_TEAMS: Team[] = [...LIGA_TEAMS, ...EUROPEAN_TEAMS];
