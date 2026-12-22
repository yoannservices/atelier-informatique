/* Créations du joueur et vitrine : monter sans commande, exposer, fixer un prix, vendre à qui passe.
   Une création est un job dont n >= OWN, avec own = { kind, name, color, rgb } ; exposée, elle a aussi price et sale. */
import { CLIENTS, UPGRADES } from '../data/devices.js';
import { COLORS, LIGHTS } from '../data/catalogue.js';
import { valid, cost, power, clashes } from './build.js';
import { newPhone, compose, problems, at, put, busy, SLOTS, no, yes } from './game.js';

export const OWN = 5e8, SHOW = 6, NEED = { mtel: 'chauffe', mont: 'montage' };
export const isOwn = (n) => n >= OWN;
/* le nom part dans du HTML et sur les coques : ni balise, ni guillemet */
export const naming = (t) => String(t ?? '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18) || 'Sans nom';
export const cleanOwn = (o) => (o && Object.hasOwn(NEED, o.kind) ? { kind: o.kind, name: naming(o.name), color: Object.hasOwn(COLORS, o.color) ? o.color : 'nuit', rgb: Object.hasOwn(LIGHTS, o.rgb) ? o.rgb : 'aucun' } : null);
export const ownOrder = ({ n, own }) => ({ n, own, device: own.kind, fault: null, kind: 'own', says: own.kind === 'mont' ? 'Un PC à toi : choisis les pièces, monte-le, puis expose-le.' : 'Un téléphone à toi : choisis les pièces, monte-le, puis expose-le.', client: 'Création', pay: 0, budget: Infinity, model: 'own', /* espaces insécables : les coques affichent le premier mot du nom */ custom: { id: 'own', kind: own.kind, name: own.name.replace(/ /g, '\u00a0'), color: COLORS[own.color][1], rgb: LIGHTS[own.rgb][1] } });

/* ce qui empêche d'en commencer une nouvelle, ou null */
export function blocked(save, kind) {
  if (!save.ups.includes(NEED[kind])) return `Il te faut d’abord : ${UPGRADES.find((u) => u.id === NEED[kind]).name}.`;
  if (at(save, 'hand')) return 'Pose d’abord l’appareil que tu tiens.';
  return busy(save) >= SLOTS ? 'Il y a déjà six appareils en cours.' : null;
}
export function create(save, kind) {
  const why = blocked(save, kind); if (why) return no(why);
  const n = OWN + save.made++;
  save.jobs.push({ n, lv: 0, own: { kind, name: `${kind === 'mont' ? 'Tour' : 'Mobile'} ${save.made}`, color: 'nuit', rgb: 'aucun' }, phone: newPhone(null, kind), hint: null, place: 'hand', slot: 0 });
  put(save, 'bench'); return yes; // établi pris : la création reste en main
}
/* commande des pièces : payées tout de suite, une pièce échangée est reprise à son prix */
export function commission(save, j, b, own) {
  const kind = j.own.kind; if (!valid(b, kind)) return no('Il manque une pièce.');
  const due = cost(b) - (j.phone.build ? cost(j.phone.build) : 0); if (due > save.money && !clashes(b).length) return no(`Il manque ${due - save.money} € en caisse.`);
  const r = compose(j.phone, { budget: Infinity }, b); if (!r.ok) return r;
  save.money -= due; j.own = cleanOwn({ ...own, kind }); return yes;
}
/* tout démonter : les pièces sont reprises à leur prix */
export function scrap(save, j) { save.money += j.phone.build ? cost(j.phone.build) : 0; save.jobs.splice(save.jobs.indexOf(j), 1); }

const top = (b) => Object.entries(power(b)).sort((x, y) => y[1] - x[1])[0];
export const advised = (b) => Math.round((cost(b) * 1.15 + 30 + 12 * top(b)[1]) / 5) * 5;
/* chance qu'un passant entre pour lui, à chaque tirage (toutes les 8 s au plus) */
export const chance = (j) => (j.sale ? Math.min(0.7, 0.5 * Math.exp(-5 * (j.price / advised(j.phone.build) - 1))) : 0);
export const pace = (j) => { const c = chance(j); return !j.sale ? 'Exposé seulement, pas à vendre.' : c > 0.64 ? 'Bonne affaire : il partira très vite.' : c > 0.29 ? 'Prix juste : il partira vite.' : c > 0.07 ? 'Un peu cher : il faudra patienter.' : 'Très cher : presque personne n’entrera pour lui.'; };
export function price(j, v) { const p = Math.round(+v); if (!(p >= 1 && p <= 99999)) return no('Prix entre 1 et 99 999 €.'); j.price = p; return yes; }
/* exposer l'appareil tenu en main */
export function show(save, slot) {
  const j = at(save, 'hand'); if (!j) return no('Tu n’as rien en main.');
  if (!isOwn(j.n)) return no('Seules tes créations vont en vitrine.');
  const bad = problems(j.phone); if (bad.length) return no(`Pas encore prêt : ${bad.join(', ').toLowerCase()}.`);
  const r = put(save, 'expo', slot); if (!r.ok) return r;
  j.price ??= advised(j.phone.build); j.sale ??= true; return yes;
}
/* acheteur éventuel ; roll : tirage de 0 à 1. Au plus un visiteur sur deux achète, pour laisser venir les réparations */
export function buyer(save, roll) {
  const l = save.jobs.filter((j) => j.place === 'expo'), k = Math.min(1, 0.7 / l.reduce((t, j) => t + chance(j), 0));
  for (const j of l) if ((roll -= chance(j) * k) < 0) return { buy: true, n: j.n, price: j.price };
  return null;
}
const LIKES = { bureau: 'Pour travailler, il est parfait.', jeu: 'Pour jouer, c’est exactement ce que je cherche.', crea: 'Pour mes montages vidéo, il me le faut.', photo: 'J’ai vu la fiche : les photos doivent être superbes.', auto: 'Une batterie qui tient, enfin !' };
/* ce que dit l'acheteur : l'usage où l'appareil est le meilleur, ou son allure */
export function wish(j, pay, r) {
  const o = ownOrder(j), look = j.own.rgb !== 'aucun' ? 'Ces lumières, on les voit depuis la rue !' : `Cette teinte ${COLORS[j.own.color][0].toLowerCase()}, quelle allure !`;
  return { client: CLIENTS[Math.floor(r() * CLIENTS.length)], device: o.device, says: `Le « ${j.own.name} » en vitrine… ${r() < 0.4 ? look : LIKES[top(j.phone.build)[0]]} Je le prends à ${pay} € ?` };
}
export function sell(save, n, pay) {
  const i = save.jobs.findIndex((j) => j.n === n && j.place === 'expo'); if (i < 0) return no('Il n’est plus en vitrine.');
  const spent = cost(save.jobs[i].phone.build); save.jobs.splice(i, 1); save.money += pay; save.rep++; save.sold++; return { ok: true, gain: pay - spent };
}
