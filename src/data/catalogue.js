/* Pièces des PC sur mesure. Marques inventées, règles réelles : socket, DDR, format, longueur (mm), hauteur (mm), watts.
   p : puissance de calcul de 0 à 10. info : ce que le joueur lit pour vérifier la compatibilité. */
export const CATALOGUE = {
  boitier: { name: 'Boîtier', list: [
    { id: 'compact', name: 'Écrin compact', price: 50, atx: false, gpu: 280, cool: 155, info: 'micro-ATX, carte 280 mm, radiateur 155 mm' },
    { id: 'tour', name: 'Écrin tour', price: 85, atx: true, gpu: 360, cool: 170, info: 'ATX, carte 360 mm, radiateur 170 mm' },
    { id: 'vitre', name: 'Écrin vitré', price: 130, atx: true, gpu: 360, cool: 170, info: 'ATX, panneau de verre, carte 360 mm, radiateur 170 mm' }] },
  cpu: { name: 'Processeur', list: [
    { id: 'quarz4', name: 'Quarz 4', price: 110, sock: 'LGA1700', w: 65, p: 3, info: 'LGA1700, 65 W' },
    { id: 'orion6', name: 'Orion 6', price: 210, sock: 'AM5', w: 65, p: 5, info: 'AM5, 65 W' },
    { id: 'quarz8', name: 'Quarz 8', price: 290, sock: 'LGA1700', w: 125, p: 6, info: 'LGA1700, 125 W' },
    { id: 'orion12', name: 'Orion 12', price: 440, sock: 'AM5', w: 170, p: 9, info: 'AM5, 170 W' }] },
  cm: { name: 'Carte mère', list: [
    { id: 'b7', name: 'Socle B7', price: 95, sock: 'LGA1700', ddr: 4, atx: false, info: 'LGA1700, DDR4, micro-ATX' },
    { id: 'a6', name: 'Socle A6', price: 140, sock: 'AM5', ddr: 5, atx: false, info: 'AM5, DDR5, micro-ATX' },
    { id: 'z7', name: 'Socle Z7', price: 190, sock: 'LGA1700', ddr: 5, atx: true, info: 'LGA1700, DDR5, ATX' },
    { id: 'x6', name: 'Socle X6', price: 240, sock: 'AM5', ddr: 5, atx: true, info: 'AM5, DDR5, ATX' }] },
  ram: { name: 'Mémoire', list: [
    { id: 'd4-16', name: '16 Go DDR4', price: 45, ddr: 4, go: 16, info: 'deux barrettes de 8 Go' },
    { id: 'd5-16', name: '16 Go DDR5', price: 65, ddr: 5, go: 16, info: 'deux barrettes de 8 Go' },
    { id: 'd4-32', name: '32 Go DDR4', price: 80, ddr: 4, go: 32, info: 'deux barrettes de 16 Go' },
    { id: 'd5-32', name: '32 Go DDR5', price: 115, ddr: 5, go: 32, info: 'deux barrettes de 16 Go' }] },
  radiateur: { name: 'Refroidissement', list: [
    { id: 'plat', name: 'Brise 120', price: 25, max: 95, h: 120, info: 'jusqu’à 95 W, 120 mm de haut' },
    { id: 'haut', name: 'Brise 155', price: 45, max: 180, h: 155, info: 'jusqu’à 180 W, 155 mm de haut' },
    { id: 'double', name: 'Brise double', price: 80, max: 230, h: 160, info: 'jusqu’à 230 W, 160 mm de haut' }] },
  gpu: { name: 'Carte graphique', list: [
    { id: 'k3', name: 'Kestrel 3', price: 75, w: 50, len: 170, p: 2, info: '50 W, 170 mm' },
    { id: 'k5', name: 'Kestrel 5', price: 190, w: 130, len: 240, p: 4, info: '130 W, 240 mm' },
    { id: 'k7', name: 'Kestrel 7', price: 420, w: 220, len: 275, p: 7, info: '220 W, 275 mm' },
    { id: 'k9', name: 'Kestrel 9', price: 780, w: 320, len: 335, p: 10, info: '320 W, 335 mm' }] },
  disque: { name: 'SSD', list: [
    { id: 's500', name: 'SSD 500 Go', price: 40, go: 500, info: 'SATA' },
    { id: 's1000', name: 'SSD 1 To', price: 70, go: 1000, info: 'SATA' },
    { id: 's2000', name: 'SSD 2 To', price: 130, go: 2000, info: 'SATA' }] },
  alim: { name: 'Alimentation', list: [
    { id: 'w450', name: 'Volta 450 W', price: 45, w: 450, info: '450 W' },
    { id: 'w650', name: 'Volta 650 W', price: 75, w: 650, info: '650 W' },
    { id: 'w850', name: 'Volta 850 W', price: 120, w: 850, info: '850 W' }] },
};
/* Pièces des téléphones créés de zéro. hz, mp, mah, w : limites à respecter entre pièces. */
const PHONE = {
  coque: { name: 'Coque', list: [
    { id: 'fine', name: 'Coque fine', price: 25, mah: 4200, info: 'mate, batterie 4 200 mAh au plus' },
    { id: 'verre', name: 'Coque en verre', price: 45, mah: 5000, info: 'brillante, batterie 5 000 mAh au plus' },
    { id: 'solide', name: 'Coque renforcée', price: 60, mah: 6000, info: 'coins épais, batterie 6 000 mAh au plus' }] },
  ecran: { name: 'Écran', list: [
    { id: 'lcd60', name: 'Dalle LCD', price: 45, hz: 60, info: '60 Hz' },
    { id: 'oled90', name: 'Dalle OLED', price: 95, hz: 90, info: '90 Hz' },
    { id: 'oled120', name: 'Dalle OLED Pro', price: 160, hz: 120, info: '120 Hz' }] },
  cm: { name: 'Carte mère', list: [
    { id: 'm3', name: 'Quarz M3', price: 70, p: 3, hz: 60, mp: 50, info: '64 Go, écran 60 Hz, photo 50 Mpx' },
    { id: 'm5', name: 'Quarz M5', price: 130, p: 5, hz: 90, mp: 50, info: '128 Go, écran 90 Hz, photo 50 Mpx' },
    { id: 'm7', name: 'Orion M7', price: 230, p: 7.5, hz: 120, mp: 108, info: '256 Go, écran 120 Hz, photo 108 Mpx' },
    { id: 'm9', name: 'Orion M9', price: 340, p: 10, hz: 120, mp: 108, info: '512 Go, écran 120 Hz, photo 108 Mpx' }] },
  batterie: { name: 'Batterie', list: [
    { id: 'b35', name: '3 500 mAh', price: 22, mah: 3500, w: 45, info: 'charge 45 W au plus' },
    { id: 'b46', name: '4 600 mAh', price: 34, mah: 4600, w: 45, info: 'charge 45 W au plus' },
    { id: 'b54', name: '5 400 mAh', price: 48, mah: 5400, w: 80, info: 'charge 80 W au plus' }] },
  camera: { name: 'Caméra', list: [
    { id: 'c12', name: 'Capteur simple', price: 30, mp: 12, p: 3, info: '12 Mpx' },
    { id: 'c50', name: 'Double capteur', price: 75, mp: 50, p: 6, info: '50 Mpx' },
    { id: 'c108', name: 'Triple capteur', price: 140, mp: 108, p: 10, info: '108 Mpx' }] },
  port: { name: 'Port de charge', list: [
    { id: 'p15', name: 'USB-C 15 W', price: 12, w: 15, info: 'charge lente' },
    { id: 'p45', name: 'USB-C 45 W', price: 26, w: 45, info: 'charge rapide' },
    { id: 'p80', name: 'USB-C 80 W', price: 42, w: 80, info: 'charge très rapide' }] },
  hp: { name: 'Haut-parleur', list: [
    { id: 'mono', name: 'Haut-parleur mono', price: 11, info: 'son simple' },
    { id: 'stereo', name: 'Haut-parleur stéréo', price: 28, info: 'son ample' }] },
};
export const CATALOGUES = { mont: CATALOGUE, mtel: PHONE };
/* teintes et éclairages des créations : [nom, couleur] */
export const COLORS = { nuit: ['Bleu nuit', 0x26303a], craie: ['Craie', 0xd4d2ca], cuivre: ['Cuivre', 0x9a5f3f], foret: ['Vert forêt', 0x2f4a3a], brique: ['Brique', 0x7a2f2a], ocean: ['Océan', 0x2f5a78], lilas: ['Lilas', 0x7a6a8f], miel: ['Miel', 0xb08a35] };
export const LIGHTS = { aucun: ['Aucun', 0], cyan: ['Cyan', 0x2fc8ff], rose: ['Rose', 0xff3f8f], vert: ['Vert', 0x3fff7a], ambre: ['Ambre', 0xff9a2f], violet: ['Violet', 0x8a5aff], blanc: ['Blanc', 0xfff2e0] };
export const USES = { bureau: 'Bureau', jeu: 'Jeux', crea: 'Création', photo: 'Photo', auto: 'Autonomie' };
/* use et min : usage et niveau voulus ; go : stockage voulu ; fee : main-d'œuvre ; model : PC exposé une fois livré */
export const NEEDS = [
  { use: 'bureau', min: 4, go: 500, fee: 90, model: 'mbureau', says: 'Je veux un PC tout simple, pour les cours et les papiers.' },
  { use: 'jeu', min: 4, go: 1000, fee: 110, model: 'mjeu', says: 'C’est pour jouer avec mes amis, sans chercher l’image parfaite.' },
  { use: 'crea', min: 7, go: 2000, fee: 140, model: 'mcrea', says: 'Je monte des vidéos : il me faut de la mémoire et 2 To de stockage.' },
  { use: 'jeu', min: 7, go: 1000, fee: 140, model: 'mjeu', says: 'Je veux jouer en qualité haute, sans ralentissement.' },
  { use: 'jeu', min: 9, go: 2000, fee: 170, model: 'mjeu', says: 'Je veux tout au maximum dans les jeux, avec 2 To pour les installer.' },
];
