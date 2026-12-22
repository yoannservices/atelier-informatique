/* PC sur mesure : compatibilité, puissance, prix et budget. Fonctions pures. Un montage = { catégorie: identifiant }. kind : 'mont' (PC) ou 'mtel' (téléphone, reconnu à sa coque). */
import { CATALOGUE, CATALOGUES, USES, NEEDS } from '../data/catalogue.js';

const SLOTS = Object.keys(CATALOGUE);
const kindOf = (b) => (b?.coque ? 'mtel' : 'mont');
export const item = (slot, id, kind = 'mont') => CATALOGUES[kind][slot]?.list.find((x) => x.id === id);
export const pieces = (b, kind = kindOf(b)) => Object.fromEntries(Object.keys(CATALOGUES[kind]).map((s) => [s, item(s, b?.[s], kind)]));
export const valid = (b, kind = 'mont') => !!b && typeof b === 'object' && Object.values(pieces(b, kind)).every(Boolean);
export const cost = (b) => Object.values(pieces(b)).reduce((t, x) => t + x.price, 0);
/* besoin en watts, avec 30 % de marge */
export const watts = (b) => { const p = pieces(b); return Math.ceil((p.cpu.w + p.gpu.w + 75) * 1.3 / 10) * 10; };
/* raisons pour lesquelles les pièces ne vont pas ensemble */
export function clashes(b) {
  const p = pieces(b), out = [];
  if (p.coque) {
    if (p.ecran.hz > p.cm.hz) out.push(`L’écran demande ${p.ecran.hz} Hz, la carte mère en gère ${p.cm.hz}.`);
    if (p.camera.mp > p.cm.mp) out.push(`La caméra fait ${p.camera.mp} Mpx, la carte mère en gère ${p.cm.mp}.`);
    if (p.batterie.mah > p.coque.mah) out.push(`La batterie de ${p.batterie.name} n’entre pas dans cette coque.`);
    if (p.port.w > p.batterie.w) out.push(`Le port charge à ${p.port.w} W, la batterie en supporte ${p.batterie.w}.`);
    return out;
  }
  if (p.cpu.sock !== p.cm.sock) out.push(`Le processeur est en ${p.cpu.sock}, la carte mère en ${p.cm.sock}.`);
  if (p.ram.ddr !== p.cm.ddr) out.push(`La carte mère prend de la DDR${p.cm.ddr}, pas de la DDR${p.ram.ddr}.`);
  if (p.cm.atx && !p.boitier.atx) out.push('La carte mère ATX n’entre pas dans ce boîtier.');
  if (p.gpu.len > p.boitier.gpu) out.push(`La carte graphique mesure ${p.gpu.len} mm, le boîtier en accepte ${p.boitier.gpu}.`);
  if (p.radiateur.h > p.boitier.cool) out.push(`Le radiateur mesure ${p.radiateur.h} mm, le boîtier en accepte ${p.boitier.cool}.`);
  if (p.cpu.w > p.radiateur.max) out.push(`Le processeur dégage ${p.cpu.w} W, ce radiateur en évacue ${p.radiateur.max}.`);
  if (watts(b) > p.alim.w) out.push(`Il faut environ ${watts(b)} W, l’alimentation en donne ${p.alim.w}.`);
  return out;
}
/* niveau de 0 à 10 par usage : la pièce la plus faible décide */
export function power(b) {
  const { cpu, gpu, ram, coque, cm, ecran, camera, batterie } = pieces(b), r = (v) => Math.round(Math.min(10, v) * 10) / 10;
  if (coque) return { jeu: r(Math.min(cm.p, ecran.hz / 12)), photo: r(Math.min(camera.p, cm.p * 1.4)), auto: r(batterie.mah / 500 - ecran.hz / 60) };
  return { bureau: r(Math.min(cpu.p * 1.7, ram.go / 4)), jeu: r(Math.min(gpu.p, cpu.p * 1.5)), crea: r(Math.min(cpu.p * 1.3, ram.go / 4, gpu.p * 1.8)) };
}
/* ce qui manque pour le besoin du client, ou null */
export function lacks(b, need) {
  if (power(b)[need.use] < need.min) return `Pas assez puissant pour l’usage « ${USES[need.use]} »`;
  return item('disque', b.disque).go < need.go ? 'Pas assez de stockage' : null;
}
const best = new Map();
/* montage le moins cher qui répond au besoin : il fixe le budget, donc chaque commande a une solution */
export function cheapest(k) {
  if (best.has(k)) return best.get(k);
  let win = null, price = Infinity;
  const walk = (i, b, sum) => { if (sum >= price) return; if (i === SLOTS.length) { if (!lacks(b, NEEDS[k]) && !clashes(b).length) { win = { ...b }; price = sum; } return; } for (const x of CATALOGUE[SLOTS[i]].list) walk(i + 1, { ...b, [SLOTS[i]]: x.id }, sum + x.price); };
  walk(0, {}, 0); best.set(k, win); return win;
}
export const budget = (k, margin) => Math.ceil(cost(cheapest(k)) * (1.08 + margin * 0.2) / 10) * 10;
