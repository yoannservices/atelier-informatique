/* Les appareils : pièces, vis, nappes, colle, dépendances ; pannes, clients, modèles, améliorations. Cotes en cm, dos vers le haut, haut vers -z.
   needs : pièces à déposer avant. cover : ce qui cache le connecteur (la coque si absent). glue : pièce collée, à chauffer. */
const TEL = {
  dos:      { name: 'Coque arrière', price: 12, screws: [[-3, -6.8], [3, -6.8], [-3, 6.8], [3, 6.8]], needs: [] },
  batterie: { name: 'Batterie',      price: 18, screws: [], plug: [0, -3.4], needs: ['dos'] },
  port:     { name: 'Port de charge', price: 9, screws: [[-1.8, 6.1], [1.8, 6.1]], plug: [-2.2, 4.4], needs: ['dos'] },
  hp:       { name: 'Haut-parleur',  price: 8,  screws: [[1.4, -5.6]], plug: [-1.2, -4.6], needs: ['dos'] },
  ecran:    { name: 'Écran',         price: 35, screws: [], plug: [2.4, 3.6], needs: ['dos', 'batterie'] },
};
const SMART = {
  dos:      { name: 'Vitre arrière', price: 22, screws: [], glue: true, needs: [] },
  cache:    { name: 'Cache des connecteurs', price: 4, screws: [[0.1, -6.3], [3, -6.3], [3, -3.8]], needs: ['dos'] },
  batterie: { name: 'Batterie',      price: 26, screws: [], plug: [0.75, -4.4], cover: ['dos', 'cache'], needs: ['dos'] },
  camera:   { name: 'Caméra',        price: 32, screws: [], plug: [0.9, -5.7], cover: ['dos', 'cache'], needs: ['dos', 'cache'] },
  port:     { name: 'Port de charge', price: 14, screws: [[-2.9, 4.9], [-2.9, 6.6]], plug: [-1.5, 4.6], needs: ['dos'] },
  hp:       { name: 'Haut-parleur',  price: 11, screws: [[2.9, 5.1]], plug: [1.5, 4.6], needs: ['dos'] },
  ecran:    { name: 'Écran',         price: 60, screws: [], plug: [2.25, -4.4], cover: ['dos', 'cache'], needs: ['dos', 'cache', 'batterie'] },
};
const TAB = {
  dos:      { name: 'Coque arrière', price: 30, screws: [], glue: true, needs: [] },
  batterie: { name: 'Batterie double', price: 38, screws: [], plug: [0, -5.9], needs: ['dos'] },
  camera:   { name: 'Caméra',        price: 24, screws: [], plug: [-3.2, -7.6], needs: ['dos'] },
  bouton:   { name: 'Bouton d’allumage', price: 11, screws: [[5.9, -5.9]], plug: [4.4, -7.4], needs: ['dos'] },
  port:     { name: 'Port de charge', price: 14, screws: [[-0.8, 7.5], [2.8, 7.5]], plug: [1.4, 6.5], needs: ['dos'] },
  hp:       { name: 'Haut-parleur',  price: 15, screws: [[-6, 7.5], [-2.2, 7.5]], plug: [-4.1, 6.3], needs: ['dos'] },
  ecran:    { name: 'Écran',         price: 75, screws: [], plug: [2.6, -5.9], needs: ['dos', 'batterie'] },
};
/* portable posé sur le capot d'écran, charnière vers -z ; PC couché, arrière vers -x, bas vers +z. Échelle réduite (environ 0,8 et 0,6). */
const LAP = {
  dos:      { name: 'Capot inférieur', price: 28, screws: [[-12, -7.9], [0, -7.9], [12, -7.9], [-12, 7.9], [0, 7.9], [12, 7.9]], needs: [] },
  batterie: { name: 'Batterie',      price: 48, screws: [[-9.5, 2.7], [9.5, 2.7]], plug: [2, 1.2], needs: ['dos'] },
  ram:      { name: 'Barrette de RAM', price: 30, screws: [], needs: ['dos'] },
  disque:   { name: 'SSD',           price: 45, screws: [[10.4, -0.7]], needs: ['dos'] },
  ventilo:  { name: 'Ventilateur',   price: 18, screws: [[-11.3, -7], [-6.7, -2.6]], plug: [-8, -1.3], needs: ['dos'] },
  radiateur: { name: 'Radiateur',    price: 24, screws: [[-3.4, -6.75], [0.1, -6.75], [-3.4, -3], [0.1, -3]], needs: ['dos'] },
  port:     { name: 'Prise de charge', price: 16, screws: [[10.1, -7.4]], plug: [8.2, -7.2], needs: ['dos'] },
  hp:       { name: 'Haut-parleurs', price: 14, screws: [[-11.4, 3.4], [11.4, 3.4]], plug: [-10.2, 1.2], needs: ['dos'] },
  clavier:  { name: 'Clavier',       price: 38, screws: [], plug: [-5.5, 1], needs: ['dos', 'batterie'] },
  ecran:    { name: 'Écran',         price: 95, screws: [[-9.6, -7.9], [9.6, -7.9]], plug: [5.4, -7.2], needs: ['dos', 'batterie'] },
};
const PC = {
  dos:      { name: 'Panneau latéral', price: 20, screws: [[-12.5, -7.5], [-12.5, 12.6]], needs: [] },
  alim:     { name: 'Alimentation',  price: 55, screws: [[-12.1, 9.6], [-12.1, 13]], plug: [2.8, -1], needs: ['dos'] },
  ram:      { name: 'Barrettes de RAM', price: 40, screws: [], needs: ['dos'] },
  gpu:      { name: 'Carte graphique', price: 140, screws: [[-12.3, 5]], plug: [0.4, 4.7], needs: ['dos'] },
  disque:   { name: 'SSD',           price: 45, screws: [[5.9, 10.6], [11.1, 10.6]], plug: [8.5, 8.4], needs: ['dos'] },
  ventilo:  { name: 'Ventilateur',   price: 16, screws: [[-7.7, -5.7], [-3.3, -1.3]], plug: [-1.7, -7.5], needs: ['dos'] },
  radiateur: { name: 'Radiateur',    price: 28, screws: [[-8.8, -3.5], [-2.2, -3.5]], needs: ['dos', 'ventilo'] },
};
/* PC sur mesure : mêmes emplacements, plus la carte mère et le processeur. on : pièce qui porte celle-ci. to : pièce où va son câble. */
const MONT = {
  dos:      { ...PC.dos },
  cm:       { name: 'Carte mère', screws: [[3, -8], [3, 7.8], [-12.2, 4.2], [-8.4, -8]], needs: ['dos', 'cpu', 'radiateur', 'ventilo', 'ram', 'gpu'] },
  cpu:      { name: 'Processeur', screws: [], needs: ['dos', 'radiateur', 'ventilo'], on: 'cm' },
  radiateur: { ...PC.radiateur, on: 'cpu' },
  ventilo:  { ...PC.ventilo, on: 'radiateur' },
  ram:      { ...PC.ram, on: 'cm' },
  disque:   { ...PC.disque },
  alim:     { ...PC.alim, to: 'cm' },
  gpu:      { ...PC.gpu, on: 'cm', to: 'alim' },
};
/* téléphone créé de zéro : le smartphone, carte mère comprise, monté depuis un châssis vide */
const MTEL = {
  cm:       { name: 'Carte mère', screws: [[-1.5, -3.4], [2.85, 3.75]], needs: ['dos', 'cache', 'camera'], on: 'ecran' },
  dos:      { ...SMART.dos, name: 'Coque arrière' },
  cache:    { ...SMART.cache, on: 'cm' },
  batterie: { ...SMART.batterie, on: 'ecran', to: 'cm' },
  camera:   { ...SMART.camera, on: 'cm', to: 'cm' },
  port:     { ...SMART.port, on: 'ecran' },
  hp:       { ...SMART.hp, on: 'ecran' },
  ecran:    { ...SMART.ecran, needs: ['dos', 'cache', 'batterie', 'camera', 'port', 'hp', 'cm'], to: 'cm' },
};
/* câbles du poste d'essai, à brancher à l'arrière du PC */
export const EXT = { secteur: 'Câble secteur', ecran: 'Câble d’écran', clavier: 'Clavier', souris: 'Souris' };
/* extra : supplément payé pour l'ouverture ; lv : niveau d'atelier requis (0 départ, 1 station de chauffe, 2 microscope, 3 kit portable, 4 poste d'essai, 5 coin montage). build : monté de zéro avec les pièces du catalogue. ox : craint l'eau. ext : essai avec câbles. lien : nom d'une connexion. steps : ordre de montage de zéro. */
export const KINDS = {
  tel:   { name: 'Téléphone',  parts: TEL,   extra: 0,  lv: 0 },
  smart: { name: 'Smartphone', parts: SMART, extra: 15, lv: 1, ox: true },
  tab:   { name: 'Tablette',   parts: TAB,   extra: 25, lv: 1, ox: true },
  lap:   { name: 'Portable',   parts: LAP,   extra: 35, lv: 3 },
  pc:    { name: 'PC',         parts: PC,    extra: 45, lv: 4, ext: true, lien: 'câble' },
  mont:  { name: 'PC sur mesure', parts: MONT, extra: 0, lv: 5, ext: true, lien: 'câble', build: true, steps: ['cm', 'cpu', 'radiateur', 'ventilo', 'ram', 'disque', 'alim', 'gpu', 'dos'] },
  mtel:  { name: 'Téléphone sur mesure', parts: MTEL, extra: 0, lv: 1, build: true, steps: ['ecran', 'cm', 'camera', 'port', 'hp', 'batterie', 'cache', 'dos'] },
};
export const SOFT = { virus: 'Antivirus', pilote: 'Réinstaller le pilote son', systeme: 'Réinstaller le système' };

/* says : ce que dit le client. knows : il nomme la pièce. wrong : il accuse autre chose. pc : réplique propre au PC. */
export const FAULTS = {
  batterie: { says: 'Il ne s’allume plus du tout.', knows: 'La batterie est morte, il faut la changer.', wrong: 'C’est sûrement l’écran : il reste noir.' },
  port:     { says: 'Il ne s’allume plus du tout.', knows: 'Le port de charge est cassé.', wrong: 'La batterie est foutue, changez-la.' },
  ecran:    { says: 'Je ne vois plus rien à l’écran.', knows: 'L’écran est mort, je l’ai fait tomber.', wrong: 'Je pense que la batterie est vide tout le temps.' },
  hp:       { says: 'Je n’ai plus aucun son.', knows: 'Le haut-parleur a grillé.', wrong: 'C’est une mise à jour qui a cassé le son.' },
  pilote:   { says: 'Je n’ai plus aucun son.', knows: 'Depuis la mise à jour, le pilote du son plante.', wrong: 'Le haut-parleur est grillé, c’est sûr.' },
  virus:    { says: 'Il rame et des pubs s’ouvrent toutes seules.', knows: 'J’ai attrapé un virus en installant un jeu.', wrong: 'La batterie doit fatiguer, tout est lent.', pc: { wrong: 'Il doit manquer de mémoire, tout est lent.' } },
  camera:   { says: 'Mes photos sont toutes noires.', knows: 'La caméra est morte, il faut la changer.', wrong: 'L’appli photo doit être cassée.' },
  bouton:   { says: 'Il ne s’allume plus quand j’appuie.', knows: 'Le bouton d’allumage est enfoncé.', wrong: 'La batterie ne tient plus la charge.' },
  oxyde:    { says: 'Il ne s’allume plus du tout.', knows: 'Il a pris l’eau, je l’ai fait sécher dans du riz.', wrong: 'C’est la batterie, elle est vieille.' },
  systeme:  { says: 'Il reste bloqué sur le logo.', knows: 'La mise à jour a planté, il faut réinstaller.', wrong: 'L’écran est figé, il faut le changer.' },
  ram:      { says: 'Il s’allume, mais rien ne s’affiche.', knows: 'La mémoire est morte, un ami l’a testée.', wrong: 'L’écran est mort, il reste noir.' },
  disque:   { says: 'Un message blanc sur fond noir, et rien d’autre.', knows: 'Le SSD a lâché, il faut le changer.', wrong: 'C’est un virus, il a tout effacé.' },
  ventilo:  { says: 'Un message d’erreur s’affiche au démarrage.', knows: 'Le ventilateur ne tourne plus.', wrong: 'Le système est cassé, il faut réinstaller.' },
  pate:     { says: 'Il s’éteint tout seul au bout de dix minutes.', knows: 'La pâte thermique est sèche, il chauffe trop.', wrong: 'C’est le ventilateur, il souffle à fond.' },
  clavier:  { says: 'La moitié des touches ne marche plus.', knows: 'J’ai renversé un café sur le clavier.', wrong: 'C’est un pilote, ça vient du système.' },
  alim:     { says: 'Il ne s’allume plus du tout.', knows: 'L’alimentation a claqué, ça sentait le brûlé.', wrong: 'La carte graphique est morte, c’est sûr.' },
  gpu:      { says: 'Il s’allume, mais rien ne s’affiche.', knows: 'La carte graphique est morte.', wrong: 'C’est mon écran qui ne marche plus.' },
};
export const FIRMS = ['Mairie de Valbrume', 'Lycée des Tilleuls', 'Transports Corvel', 'Clinique du Parc', 'Cabinet Morvan', 'Imprimerie Sabel', 'Hôtel Belrive', 'Médiathèque du Port'];
export const TEAM = [
  { id: 'maya', name: 'Maya', price: 400, desc: 'Sort de l’école, soigneuse et rapide à apprendre.' },
  { id: 'karim', name: 'Karim', price: 800, desc: 'Dix ans de bricolage derrière lui.' },
];
/* postes de la boutique, embauchés dans n'importe quel ordre */
export const CREW = [
  { id: 'accueil', name: 'Léa', role: 'Accueil', price: 600, desc: 'Prend les commandes au comptoir, rend les appareils prêts et encaisse.' },
  { id: 'monteur', name: 'Sami', role: 'Monteur', price: 900, desc: 'Monte de zéro les PC sur mesure des clients.' },
  { id: 'transport', name: 'Noé', role: 'Transport', price: 500, desc: 'Apporte les appareils et la caisse à l’arrière-salle, rapporte ceux qui sont finis.' },
  { id: 'transport2', name: 'Zoé', role: 'Transport', price: 800, desc: 'Un second chariot : deux courses à la fois.' },
];
export const CLIENTS = ['Mme Roux', 'M. Petit', 'Lina', 'Hugo', 'M. Garnier', 'Inès', 'Mme Blanc', 'Noah', 'M. Faure', 'Chloé'];
export const MODELS = [
  { id: 'brique', kind: 'tel', name: 'Kelto Brique 2', color: 0x2f4a5c },
  { id: 'galet', kind: 'tel', name: 'Orvane Galet', color: 0x7a2f2a },
  { id: 'lume', kind: 'tel', name: 'Lume S', color: 0x3f5a3c },
  { id: 'nimbe', kind: 'tel', name: 'Nimbe One', color: 0x8a7a55 },
  { id: 'vireo', kind: 'smart', name: 'Vireo 8', color: 0x24384f },
  { id: 'halden', kind: 'smart', name: 'Halden Air', color: 0xa9a499 },
  { id: 'folio', kind: 'tab', name: 'Kelto Folio', color: 0x6d767c },
  { id: 'pampa', kind: 'tab', name: 'Orvane Pampa', color: 0x74503f },
  { id: 'atlas', kind: 'lap', name: 'Kelto Atlas', color: 0x7b8388 },
  { id: 'mistral', kind: 'lap', name: 'Vireo Mistral', color: 0x2b3a4a },
  { id: 'bastion', kind: 'pc', name: 'Orvane Bastion', color: 0x2a2e31 },
  { id: 'beffroi', kind: 'pc', name: 'Nimbe Beffroi', color: 0x8f918b },
  { id: 'mbureau', kind: 'mont', name: 'PC de bureau', color: 0x83888a },
  { id: 'mjeu', kind: 'mont', name: 'PC de jeu', color: 0x26303a, rgb: 0x2fc8ff },
  { id: 'mcrea', kind: 'mont', name: 'PC de création', color: 0x5f4a3a },
];
export const UPGRADES = [
  { id: 'visseuse', name: 'Tournevis électrique', price: 80, desc: 'Les vis partent trois fois plus vite.' },
  { id: 'pro', name: 'Visseuse pro', price: 220, after: 'visseuse', desc: 'Un clic : toutes les vis de la pièce.' },
  { id: 'nappes', name: 'Branchement automatique', price: 150, desc: 'La pièce posée se branche seule, les câbles d’essai aussi.' },
  { id: 'rapide', name: 'Pose rapide', price: 260, desc: 'La pièce posée arrive vissée.' },
  { id: 'banc', name: 'Banc de test', price: 120, desc: 'Un bouton lance les essais courants d’un coup.' },
  { id: 'chauffe', name: 'Station de chauffe', price: 120, rep: 4, desc: 'Décolle les coques : amène smartphones et tablettes.' },
  { id: 'microscope', name: 'Microscope', price: 200, rep: 9, after: 'chauffe', desc: 'Montre les contacts oxydés : amène les appareils tombés dans l’eau.' },
  { id: 'portable', name: 'Kit portable', price: 240, rep: 14, after: 'microscope', desc: 'Embouts longs et pâte thermique : amène les ordinateurs portables.' },
  { id: 'poste', name: 'Poste d’essai', price: 380, rep: 20, after: 'portable', desc: 'Écran, clavier, souris et testeur d’alimentation : amène les PC.' },
  { id: 'montage', name: 'Coin montage', price: 500, rep: 28, after: 'poste', desc: 'Catalogue de pièces : amène les PC à monter de A à Z.' },
  { id: 'entreprise', name: 'Ligne entreprises', price: 600, rep: 34, after: 'montage', desc: 'Ouvre les contrats par lots et l’embauche.' },
  { id: 'dosette', name: 'Seringue doseuse', price: 160, after: 'portable', desc: 'La pâte thermique s’arrête à la bonne dose.' },
];
