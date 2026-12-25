/* Règles sans three : commandes, démontage, essais, logiciel, paiement, sauvegarde. Testé par test/logic.mjs. */
import { KINDS, EXT, SOFT, FAULTS, CLIENTS, MODELS, UPGRADES } from '../data/devices.js';

import { CATALOGUES, NEEDS, USES } from '../data/catalogue.js';
import { valid, clashes, cost, lacks, budget, power } from './build.js';
import { inLot, unitOrder, share, cleanFirm, lotValid } from './firm.js';
import { OWN, isOwn, ownOrder, cleanOwn, buyer } from './expo.js';

export const rng = (n) => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const FEES = { sait: 20, flou: 40, trompe: 50 };

/* une tablette est « elle » : seules les phrases qui commencent par Il parlent de l'appareil */
export const say = (text, kind) => (kind === 'tab' ? text.replace(/(^|[.!?…] )Il /g, '$1Elle ') : text);
export const faultsFor = (kind, lv) => Object.keys(FAULTS).filter((f) => (SOFT[f] && (f !== 'pilote' || KINDS[kind].parts.hp)) || KINDS[kind].parts[f] || (f === 'oxyde' && lv > 1 && KINDS[kind].ox) || (f === 'pate' && KINDS[kind].parts.radiateur));
/* réplique du client, propre à l'appareil : k = says, knows ou wrong */
export const line = (f, k, kind) => say(FAULTS[f][kind]?.[k] ?? FAULTS[f][k], kind);
/* niveau de l'atelier, donné par les outils achetés ; aucun client n'apporte un appareil qu'on ne peut pas ouvrir */
const POOL = [['tel'], ['tel', 'smart', 'smart', 'tab'], ['tel', 'smart', 'smart', 'tab'], ['tel', 'smart', 'tab', 'lap', 'lap', 'lap'], ['smart', 'tab', 'lap', 'lap', 'pc', 'pc', 'pc'], ['tab', 'lap', 'lap', 'pc', 'pc', 'mont', 'mont', 'mont']];
export const level = (save) => (save.ups.includes('montage') ? 5 : save.ups.includes('poste') ? 4 : save.ups.includes('portable') ? 3 : save.ups.includes('microscope') ? 2 : save.ups.includes('chauffe') ? 1 : 0);

/* commande n au niveau lv : toujours la même pour un même couple */
export function order(n, lv = 0) {
  const r = rng(n * 7919 + 17 + lv * 104729), pick = (a) => a[Math.floor(r() * a.length)];
  const device = lv ? pick(POOL[lv]) : 'tel';
  if (KINDS[device].build) { const k = Math.floor(r() * NEEDS.length), need = NEEDS[k], max = budget(k, r()); return { n, lv, device, fault: null, kind: 'mont', need, budget: max, says: `${need.says} J’ai ${max} € pour les pièces.`, client: pick(CLIENTS), model: need.model, pay: need.fee }; }
  const draw = pick(faultsFor(device, lv)), first = n === 0 && !lv, fault = first ? 'batterie' : draw, kind = first ? 'sait' : pick(['sait', 'flou', 'flou', 'trompe']);
  const says = line(fault, { sait: 'knows', flou: 'says', trompe: 'wrong' }[kind], device), K = KINDS[device];
  return { n, lv, device, fault, kind, says, client: pick(CLIENTS), model: pick(MODELS.filter((m) => m.kind === device)).id, pay: FEES[kind] + K.extra + (K.parts[fault]?.price ?? (fault === 'oxyde' || fault === 'pate' ? 35 : 15)) };
}
export const orderOf = (job) => (isOwn(job.n) ? ownOrder(job) : inLot(job.n) ? unitOrder(job.n) : order(job.n, job.lv));
export const modelOf = (o) => o.custom || MODELS.find((m) => m.id === o.model);
export const tag = (o) => (o.own ? `montage « ${o.own.name} »` : o.of ? `appareil ${o.unit + 1} sur ${o.of}` : `ticket ${o.n + 1}`);

const wires = (on) => Object.fromEntries(Object.keys(EXT).map((k) => [k, on]));
export const defs = (ph) => KINDS[ph.kind].parts;
export function newPhone(fault, kind = 'tel') {
  const parts = {}, zero = !!KINDS[kind].build;
  for (const [id, p] of Object.entries(KINDS[kind].parts)) parts[id] = { in: !zero, screws: p.screws.map(() => !zero), plug: !!p.plug && !zero, glue: !!p.glue, fresh: false, good: id !== fault };
  const ph = { kind, parts, soft: SOFT[fault] ? fault : null, ox: fault === 'oxyde' };
  if (parts.radiateur) ph.paste = fault === 'pate' ? 'sec' : 'ok'; // ok, sec, non, peu, trop
  if (KINDS[kind].ext) ph.ext = wires(false);
  if (zero) { ph.build = null; if (parts.radiateur) ph.paste = 'non'; ph.soft = 'vide'; } // rien de choisi, rien de monté, disque sans système
  return ph;
}

export const no = (why) => ({ ok: false, why }), yes = { ok: true };
/* une pièce est accessible quand tout ce qui la recouvre est déposé */
export const open = (ph, id) => defs(ph)[id].needs.every((d) => !ph.parts[d].in);
export function screw(ph, id, i, on) {
  const s = ph.parts[id];
  if (!s.in || !open(ph, id)) return no('Inaccessible pour l’instant.');
  s.screws[i] = on; return yes;
}
const shut = (ph, id) => (defs(ph)[id].cover || ['dos']).find((d) => ph.parts[d].in);
export function plug(ph, id, on) {
  const s = ph.parts[id];
  if (!defs(ph)[id].plug || !s.in || shut(ph, id)) return no('Inaccessible pour l’instant.');
  const to = defs(ph)[id].to; if (on && to && !ph.parts[to].in) return no(`Pose d’abord : ${defs(ph)[to].name}.`);
  s.plug = on; return yes;
}
/* chauffer (on = false) ou recoller en pressant (on = true) */
export function glue(ph, id, on) {
  const s = ph.parts[id];
  if (!defs(ph)[id].glue || !s.in || !open(ph, id)) return no('Inaccessible pour l’instant.');
  s.glue = on; return yes;
}
export function remove(ph, id) {
  const s = ph.parts[id];
  if (!s.in) return no('Déjà déposée.');
  if (!open(ph, id)) return no('Dépose d’abord : ' + defs(ph)[id].needs.filter((d) => ph.parts[d].in).map((d) => defs(ph)[d].name).join(', ') + '.');
  if (s.screws.some(Boolean)) return no('Il reste des vis.');
  if (s.glue) return no('Chauffe d’abord la colle.');
  if (s.plug) return no(`Débranche d’abord ${KINDS[ph.kind].lien ? 'le câble' : 'la nappe'}.`);
  const held = Object.keys(ph.parts).find((k) => defs(ph)[k].to === id && ph.parts[k].plug); if (held) return no(`Débranche d’abord : ${defs(ph)[held].name}.`);
  s.in = false; if (id === 'radiateur' && ph.paste === 'ok') ph.paste = 'sec'; // un radiateur ôté demande une pâte neuve
  return yes;
}
/* pâte thermique, radiateur ôté : essuyer, puis déposer une dose entre 0 et 1 */
export const DOSE = [0.35, 0.7];
export function wipe(ph) { if (ph.parts.radiateur.in) return no('Dépose d’abord le radiateur.'); ph.paste = 'non'; return yes; }
export function spread(ph, dose) {
  if (ph.parts.radiateur.in) return no('Dépose d’abord le radiateur.');
  if (!['non', 'peu'].includes(ph.paste)) return no('Essuie d’abord l’ancienne pâte.');
  ph.paste = dose < DOSE[0] ? 'peu' : dose > DOSE[1] ? 'trop' : 'ok'; return yes;
}
export function wire(ph, k, on) { if (!ph.ext || !(k in ph.ext)) return no('Rien à brancher ici.'); ph.ext[k] = on; return yes; }
/* fresh : pièce neuve ; sinon on remet celle d'origine */
export function install(ph, id, fresh, fault, ups = []) {
  const s = ph.parts[id];
  if (s.in) return no('Déjà posée.');
  if (ph.build === null) return no('Choisis d’abord les pièces.');
  const { on, to } = defs(ph)[id]; if (on && !ph.parts[on].in) return no(`Pose d’abord : ${defs(ph)[on].name}.`);
  if (id === 'dos') { const miss = Object.keys(ph.parts).filter((k) => k !== 'dos' && !ph.parts[k].in); if (miss.length) return no('Il manque : ' + miss.map((k) => defs(ph)[k].name).join(', ') + '.'); }
  else if (!open(ph, id)) return no('Dépose d’abord ce qui la recouvre.');
  s.in = true; s.fresh = fresh; s.good = fresh || id !== fault;
  s.screws.fill(ups.includes('rapide')); s.glue = !!defs(ph)[id].glue && ups.includes('rapide'); s.plug = !!defs(ph)[id].plug && ups.includes('nappes') && !shut(ph, id) && (!to || ph.parts[to].in);
  return yes;
}

const up = (ph, id) => { const s = ph.parts[id]; return s.in && s.good && (!defs(ph)[id].plug || s.plug); };
const down = (ph, id) => id in ph.parts && !up(ph, id);
export const powered = (ph) => (ph.ext ? ph.ext.secteur && up(ph, 'alim') && ph.parts.cm?.in !== false : !ph.ox && ph.parts.cm?.in !== false && up(ph, 'batterie') && up(ph, 'port'));
export const boot = (ph) => say(start(ph)[0], ph.kind);
/* ce que montre l'écran : off, err, logo, pub, home */
export const screen = (ph) => start(ph)[1];
/* [texte, écran, pièce mise en cause] */
function start(ph) {
  const P = ph.parts, E = ph.ext, lap = ph.kind === 'lap';
  if (E && !E.secteur) return ['Rien. Le câble secteur est débranché.', 'off'];
  if (!powered(ph)) return [E ? 'Rien. Aucun ventilateur ne tourne.' : 'Rien. L’appareil reste éteint.', 'off'];
  if (down(ph, 'cpu')) return ['Les ventilateurs tournent, pas d’image : il manque le processeur.', 'off'];
  if (P.radiateur && !P.radiateur.in) return ['Il s’éteint aussitôt : le processeur n’a plus de radiateur.', 'off'];
  if (down(ph, 'ram')) return [E ? 'Trois bips longs, pas d’image.' : 'Le voyant clignote trois fois, pas d’image.', 'off', 'ram'];
  if (down(ph, 'gpu')) return ['Un bip long, deux courts, pas d’image.', 'off', 'gpu'];
  if (E && !E.ecran) return ['Les ventilateurs tournent, mais aucun écran n’est branché.', 'off'];
  if (down(ph, 'ecran')) return [lap ? 'Le voyant s’allume, mais l’écran reste noir.' : 'Il vibre, mais l’écran reste noir.', 'off', 'ecran'];
  if (down(ph, 'bouton')) return ['Le bouton ne répond pas. Il démarre seulement avec le chargeur.', 'home', 'bouton'];
  if (down(ph, 'ventilo')) return ['Message : ventilateur du processeur arrêté.', 'err', 'ventilo'];
  if (down(ph, 'disque')) return ['Message : aucun disque de démarrage.', 'err', 'disque'];
  if (ph.soft === 'vide') return ['Il démarre. Aucun système trouvé : à installer.', 'logo'];
  if (ph.soft === 'systeme') return ['Le logo s’affiche… et ne bouge plus.', 'logo'];
  const miss = E && ['clavier', 'souris'].filter((k) => !E[k]); if (miss?.length) return [`Il démarre, mais ne réagit pas. À brancher : ${miss.join(' et ')}.`, 'home'];
  return ph.soft === 'virus' ? ['Il démarre, très lentement. Des pubs surgissent.', 'pub'] : ['Il démarre normalement.', 'home'];
}
/* système lancé, même sans image */
const running = (ph) => powered(ph) && !['systeme', 'vide'].includes(ph.soft) && !['cpu', 'ram', 'gpu', 'ventilo', 'disque'].some((id) => down(ph, id)) && ph.parts.radiateur?.in !== false;
const HEAT = { ok: '68 °C après dix minutes, stable.', sec: '97 °C, puis il s’éteint : la chaleur ne passe plus.', non: '104 °C, arrêt immédiat : pas de pâte thermique.', peu: '89 °C, puis il ralentit : pas assez de pâte.', trop: '91 °C, puis il ralentit : trop de pâte.' };
const seen = (ph) => running(ph) && !['off', 'err'].includes(screen(ph)), OFF = 'Impossible : l’appareil ne démarre pas.';
export const TESTS = {
  allumer: { name: 'Allumer', run: boot },
  chargeur: { name: 'Brancher le chargeur', part: 'port', run: (ph) => (up(ph, 'port') ? (ph.parts.batterie.in ? 'Le voyant de charge s’allume.' : 'Pas de batterie à charger.') : 'Aucune réaction au chargeur.') },
  son: { name: 'Jouer un son', part: 'hp', run: (ph) => (!running(ph) ? OFF : up(ph, 'hp') && ph.soft !== 'pilote' ? 'La mélodie sort, claire.' : 'Silence complet.') },
  photo: { name: 'Prendre une photo', part: 'camera', run: (ph) => (!running(ph) || !up(ph, 'ecran') ? OFF : up(ph, 'camera') ? 'Photo nette.' : 'Photo toute noire.') },
  touches: { name: 'Essayer le clavier', part: 'clavier', run: (ph) => (!seen(ph) ? OFF : up(ph, 'clavier') ? 'Chaque touche répond.' : 'La moitié des touches ne répond pas.') },
  charge: { name: 'Test de charge', part: 'radiateur', run: (ph) => (!seen(ph) ? OFF : HEAT[ph.paste]) },
  score: { name: 'Test de performances', run: (ph) => (!seen(ph) ? OFF : screen(ph) !== 'home' ? 'Impossible : le système n’est pas prêt.' : ph.paste && ph.paste !== 'ok' ? 'Résultats faussés : le processeur chauffe et ralentit.' : `Sur 10. ${Object.entries(power(ph.build)).map(([k, v]) => `${USES[k]} : ${String(v).replace('.', ',')}`).join('. ')}.`) },
  malim: { name: 'Testeur d’alimentation', inside: 'alim', tool: 'poste', run: (ph) => (!ph.ext.secteur ? 'Rien : le câble secteur est débranché.' : ph.parts.alim.good ? '12 V, 5 V et 3,3 V : alimentation saine.' : '0 V partout : alimentation morte.') },
  mbat: { name: 'Multimètre : batterie', inside: 'batterie', run: (ph) => { const b = ph.parts.batterie; const lap = ph.kind === 'lap'; return !b.good ? '0,4 V : batterie morte.' : ph.parts.port.good ? `${lap ? '11,6' : '3,9'} V : batterie saine.` : `${lap ? '9,2' : '3,1'} V : saine mais à plat.`; } },
  mport: { name: 'Multimètre : port', inside: 'port', run: (ph) => (ph.parts.port.good ? `${ph.kind === 'lap' ? '19,5' : '5,0'} V en sortie du port.` : '0,0 V : rien ne passe.') },
  mhp: { name: 'Multimètre : haut-parleur', inside: 'hp', run: (ph) => (ph.parts.hp.good ? '8 Ω : bobine intacte.' : 'Circuit ouvert : bobine coupée.') },
  micro: { name: 'Microscope : contacts', tool: 'microscope', run: (ph) => (ph.ox ? 'Dépôts verts : contacts oxydés.' : 'Contacts propres.') },
};
const board = (ph) => !ph.parts.dos.in && !ph.parts.cache?.in;
/* essais possibles sur cet appareil avec ces outils */
export const tests = (ph, ups = []) => Object.keys(TESTS).filter((k) => { const t = TESTS[k]; return (!t.part || ph.parts[t.part]) && (!t.inside || ph.parts[t.inside]) && (!t.tool || ups.includes(t.tool)) && (k !== 'micro' || KINDS[ph.kind].ox) && (k !== 'score' || !!ph.build); });
export const quick = (ph) => ['allumer', 'chargeur', 'son', 'photo', 'touches', 'charge', 'score'].filter((k) => tests(ph).includes(k));
export function runTest(ph, k) {
  const t = TESTS[k];
  if (t.inside && (!ph.parts[t.inside].in || !open(ph, t.inside))) return no('La pièce doit être en place et la coque ouverte.');
  if (k === 'micro' && !board(ph)) return no('La carte doit être découverte.');
  return { ok: true, text: t.run(ph) };
}
/* nettoyage des contacts à l'alcool, carte découverte et batterie débranchée */
export function scrub(ph) {
  if (!board(ph)) return no('La carte doit être découverte.');
  if (ph.parts.batterie.plug) return no('Débranche d’abord la batterie.');
  const was = ph.ox; ph.ox = false; return { ok: true, text: was ? 'Contacts nettoyés à l’alcool. Ils brillent.' : 'Rien à nettoyer.' };
}
export function software(ph, k) {
  if (['off', 'err'].includes(screen(ph)) || ph.ext && !(ph.ext.clavier && ph.ext.souris)) return no('Il faut un appareil qui démarre, avec de quoi le piloter.');
  if (ph.soft === 'vide' && k === 'systeme') { ph.soft = null; return { ok: true, text: 'Système installé. Tout est à jour.' }; }
  if (ph.soft !== k) return { ok: true, text: 'Terminé. Rien n’a changé.' };
  ph.soft = null; return { ok: true, text: 'Terminé. Le problème a disparu.' };
}
/* ce qui empêche de rendre le téléphone, dans les mots du client */
export function problems(ph) {
  const out = [];
  if (ph.build === null) return ['Les pièces ne sont pas choisies'];
  for (const [id, s] of Object.entries(ph.parts)) {
    if (!s.in) out.push(defs(ph)[id].name + ' : à remettre');
    else if (s.screws.includes(false)) out.push(defs(ph)[id].name + ' : vis manquantes');
    else if (defs(ph)[id].glue && !s.glue) out.push(defs(ph)[id].name + ' : à recoller');
    else if (defs(ph)[id].plug && !s.plug) out.push(defs(ph)[id].name + ' : ' + (KINDS[ph.kind].lien || 'nappe') + ' à rebrancher');
    else if (!s.good) out.push('La panne est toujours là');
  }
  if (ph.paste && ph.paste !== 'ok') out.push('Il chauffe et s’éteint : pâte thermique à refaire');
  if (ph.soft === 'vide') out.push('Aucun système installé');
  else if (ph.soft || ph.ox) out.push('La panne est toujours là');
  return [...new Set(out)];
}
export const bill = (ph) => Object.entries(ph.parts).reduce((t, [id, s]) => t + (s.in && s.fresh ? defs(ph)[id].price : 0), 0);

/* ---------- repérage : quoi enlever ----------
   hint : null (on ne sait pas), 'open' (ouvrir pour mesurer), 'carte' (découvrir la carte), 'pate' (refaire la pâte) ou la pièce reconnue fautive. */
export function learn(job, key) {
  if (KINDS[job.phone.kind].build) return;
  const ph = job.phone, P = ph.parts, bad = { mbat: 'batterie', mport: 'port', mhp: 'hp', malim: 'alim' }[key], dead = (id) => P[id]?.in && (P[id].plug || !defs(ph)[id].plug) && !P[id].good, blame = start(ph)[2];
  if (bad) { if (!P[bad].good) { if (bad !== 'alim' || ph.ext.secteur) job.hint = bad; } else if (['mbat', 'mport'].includes(key) && KINDS[ph.kind].ox && P.batterie.good && P.port.good && P.batterie.plug && P.port.plug && !powered(ph)) job.hint = 'carte'; return; }
  if (key === 'micro') { if (ph.ox) job.hint = 'carte'; return; }
  if (key === 'allumer' && blame && dead(blame)) job.hint = blame;
  else if (key === 'charge' && seen(ph) && ph.paste !== 'ok') job.hint = 'pate';
  else if (key === 'touches' && seen(ph) && dead('clavier')) job.hint = 'clavier';
  else if (key === 'photo' && powered(ph) && dead('camera')) job.hint = 'camera';
  else if (!job.hint && ((key === 'allumer' && !powered(ph) && ph.ext?.secteur !== false) || (key === 'son' && powered(ph) && /Silence/.test(TESTS.son.run(ph))))) job.hint = 'open';
}
/* prochains éléments à enlever, dans l'ordre physique : [{ screw, i }] ou [{ plug }] ou [{ part }] ou [{ paste }] */
/* montage de zéro : la prochaine chose à poser, visser ou brancher */
function assemble(ph) {
  if (!ph.build) return [];
  /* dégage la pièce : retire ce qui la recouvre, vis d'abord */
  const free = (id) => { for (let d; (d = defs(ph)[id].needs.find((x) => ph.parts[x].in));) id = d; const s = ph.parts[id], on = s.screws.flatMap((v, i) => (v ? [{ screw: id, i }] : [])); return on.length ? on : s.plug ? [{ plug: id }] : [{ part: id }]; };
  for (const id of KINDS[ph.kind].steps) {
    const s = ph.parts[id], left = s.screws.flatMap((on, i) => (on ? [] : [{ screw: id, i }]));
    if (id === 'radiateur' && !s.in && ph.paste !== 'ok') return [{ paste: true }];
    const to = defs(ph)[id].to, bare = defs(ph)[id].plug && !s.plug && (!to || ph.parts[to].in), lid = bare && s.in && shut(ph, id);
    if ((!s.in || left.length) && !open(ph, id)) return free(id);
    if (lid) return free(lid);
    if (!s.in) return [{ part: id }];
    if (left.length) return left;
    if (bare) return [{ plug: id }];
    if (defs(ph)[id].glue && !s.glue) return [{ part: id, glue: true }];
  }
  const k = ph.soft && ph.ext && Object.keys(ph.ext).find((x) => !ph.ext[x]); return k ? [{ ext: k }] : [];
}
/* choisit les pièces ; une pièce déjà posée ne change plus, le boîtier non plus dès qu'il contient quelque chose */
export const locked = (ph, slot) => (slot === 'boitier' || slot === 'coque' ? Object.values(ph.parts).some((s) => s.in) : ph.parts[slot].in);
export function compose(ph, o, b) {
  if (!valid(b, ph.kind)) return no('Il manque une pièce.');
  if (ph.build && Object.keys(b).some((k) => locked(ph, k) && ph.build[k] !== b[k])) return no('Dépose d’abord la pièce à changer.');
  const bad = clashes(b); if (bad.length) return no(bad[0]);
  if (cost(b) > o.budget) return no('Le budget est dépassé.');
  ph.build = { ...b }; return yes;
}
export function guide(ph, hint) {
  if (KINDS[ph.kind].build) return assemble(ph);
  if (!hint) return [];
  const P = ph.parts, D = defs(ph);
  if (hint === 'carte' && !ph.ox) return [];
  if (hint === 'carte' && board(ph)) return P.batterie.plug ? [{ plug: 'batterie' }] : [];
  if (hint === 'pate' && ph.paste === 'ok') return [];
  if (hint === 'pate' && !P.radiateur.in) return [{ paste: true }];
  let id = hint === 'open' ? 'dos' : hint === 'pate' ? 'radiateur' : hint === 'carte' ? (D.cache ? 'cache' : 'dos') : hint;
  if (!P[id].in || P[id].fresh && hint !== 'open' && hint !== 'pate') return [];
  for (let d; (d = D[id].needs.find((x) => P[x].in) || (P[id].plug && shut(ph, id)));) id = d;
  const s = P[id], left = s.screws.flatMap((on, i) => (on ? [{ screw: id, i }] : []));
  return left.length ? left : s.plug ? [{ plug: id }] : [{ part: id }];
}

/* ---------- boutique ----------
   job : { n, lv, phone, hint, place, slot }. place : 'hand', 'todo' (étagère À réparer), 'ready' (étagère Prêts), 'bench', 'team' (chez un employé), 'expo' (vitrine, créations seulement, voir expo.js). by : employé qui l'a réparé. */
export const SLOTS = 6;
export const fresh = () => ({ money: 0, rep: 0, next: 0, ups: [], shelf: [], jobs: [], team: [], crew: [], deal: null, deals: 0, made: 0, sold: 0 });
/* appareils en cours, qui occupent les six places */
export const busy = (save) => save.jobs.filter((x) => !['team', 'crew', 'expo'].includes(x.place)).length;
export const at = (save, place, slot) => save.jobs.find((j) => j.place === place && (slot === undefined || j.slot === slot));
export function accept(save, lv = level(save), place = 'hand', slot = 0) {
  if (at(save, place, slot)) return no('Pose d’abord l’appareil que tu tiens.');
  const o = order(save.next, lv), known = o.fault && KINDS[o.device].parts[o.fault] ? o.fault : { oxyde: 'carte', pate: 'pate' }[o.fault] || null;
  save.jobs.push({ n: save.next++, lv, phone: newPhone(o.fault, o.device), hint: o.kind === 'sait' ? known : null, place, slot });
  return yes;
}
export const refuse = (save) => { save.next++; };
export function put(save, place, slot = 0) {
  const j = at(save, 'hand');
  if (!j) return no('Tu n’as rien en main.');
  if (at(save, place, slot)) return no(place === 'bench' ? 'L’établi est déjà occupé.' : 'Cette place est prise.');
  if (place === 'ready' && isOwn(j.n)) return no('Ta création va en vitrine, côté rue.');
  if (place === 'ready' && inLot(j.n)) return no('Il va dans la caisse du contrat, dans l’arrière-salle.');
  if (j.phone.ext) j.phone.ext = wires(place === 'bench' && save.ups.includes('nappes'));
  j.place = place; j.slot = slot; return yes;
}
export function take(save, place, slot = 0) {
  if (at(save, 'hand')) return no('Tu as déjà un appareil en main.');
  const j = at(save, place, slot); if (!j) return no('Rien à prendre ici.');
  if (j.phone.ext) j.phone.ext = wires(false);
  j.place = 'hand'; j.slot = 0; return yes;
}
/* prochain visiteur : un propriétaire si son téléphone est prêt, sinon un acheteur si le tirage le veut, sinon un nouveau client tant que l'étagère À réparer a de la place */
/* seated : tickets des clients déjà assis sur le banc, ils ne reviennent pas par la porte */
export function visitor(save, roll = 1, seated = []) {
  const j = save.jobs.find((x) => x.place === 'ready' && !seated.includes(x.n)); if (j) return { back: true, n: j.n, lv: j.lv };
  return buyer(save, roll) || (busy(save) < SLOTS ? { back: false, n: save.next, lv: level(save) } : null);
}
/* le client n reprend le téléphone tenu en main */
export function deliver(save, n, j = at(save, 'hand')) {
  if (!j) return no(`Ticket ${n + 1} : son appareil n’est pas dans ta main.`);
  if (j.n !== n) return no(`Ce n’est pas le sien : il lui faut le ticket ${n + 1}.`);
  const o = orderOf(j), bad = problems(j.phone), b = j.phone.build, miss = b && lacks(b, o.need); if (miss) bad.push(miss);
  if (bad.length) { save.rep = Math.max(0, save.rep - 1); return { ok: false, bad }; }
  const parts = bill(j.phone), tip = b ? Math.floor((o.budget - cost(b)) / 4) : 0, pay = o.pay + tip, part = share(j, o.pay, parts); // un quart du budget économisé revient en pourboire
  save.money = Math.max(0, save.money + pay - parts - part); save.rep++; save.jobs.splice(save.jobs.indexOf(j), 1);
  if (!save.shelf.includes(o.model)) save.shelf.push(o.model);
  return { ok: true, pay, tip, cost: parts, part };
}
export function buy(save, id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || save.ups.includes(id)) return no('Déjà acheté.');
  if (u.after && !save.ups.includes(u.after)) return no('Achète d’abord l’outil précédent.');
  if (save.rep < (u.rep || 0)) return no(`Il faut ${u.rep} de réputation.`);
  if (save.money < u.price) return no('Pas encore assez d’argent.');
  save.money -= u.price; save.ups.push(id); return yes;
}
/* relit une sauvegarde sans lui faire confiance ; l'ancien format (un seul téléphone, `n` et `job`) est repris sur l'établi */
export function clean(raw) {
  const s = fresh(); if (!raw || typeof raw !== 'object') return s;
  const int = (v) => (Number.isInteger(v) && v >= 0 && v < 1e9 ? v : 0);
  s.money = int(raw.money); s.rep = int(raw.rep); s.next = int(raw.next ?? raw.n);
  if (Array.isArray(raw.ups)) s.ups = UPGRADES.map((u) => u.id).filter((i) => raw.ups.includes(i));
  if (Array.isArray(raw.shelf)) s.shelf = MODELS.map((m) => m.id).filter((i) => raw.shelf.includes(i));
  s.made = int(raw.made); s.sold = int(raw.sold); cleanFirm(raw, s, int);
  let jobs = Array.isArray(raw.jobs) ? raw.jobs : [];
  if (!raw.jobs && raw.job) jobs = [{ ...raw.job, n: s.next++, place: 'bench', slot: 0 }];
  for (const r of jobs) {
    const j = r?.phone?.parts; if (!j || !Number.isInteger(r.n) || r.n < 0 || (isOwn(r.n) ? r.n >= OWN + s.made || !cleanOwn(r.own) : inLot(r.n) ? !lotValid(s, r.n) : r.n >= s.next) || s.jobs.some((x) => x.n === r.n)) continue;
    const lv = [1, 2, 3, 4, 5].includes(r.lv) ? r.lv : 0, own = isOwn(r.n) && cleanOwn(r.own), o = orderOf({ n: r.n, lv, own }), ph = newPhone(o.fault, o.device), D = defs(ph);
    for (const [id, p] of Object.entries(ph.parts)) {
      const q = j[id]; if (!q) continue;
      p.in = q.in !== false; p.fresh = q.fresh === true; p.good = p.fresh || p.good; p.plug = q.plug === true && !!D[id].plug; p.glue = q.glue === true && !!D[id].glue;
      p.screws = p.screws.map((_, i) => q.screws?.[i] === true);
    }
    if (KINDS[ph.kind].build) { const b = r.phone.build; if (valid(b, ph.kind) && !clashes(b).length) ph.build = Object.fromEntries(Object.keys(CATALOGUES[ph.kind]).map((k) => [k, b[k]])); else Object.assign(ph, newPhone(null, ph.kind)); } // montage illisible : boîtier vide
    if (r.phone.soft === null && ph.build !== null) ph.soft = null; if (r.phone.ox === false) ph.ox = false;
    if (ph.paste && ph.build !== null && Object.hasOwn(HEAT, r.phone.paste)) ph.paste = r.phone.paste;
    if (ph.ext) for (const k of Object.keys(ph.ext)) ph.ext[k] = r.phone.ext?.[k] === true;
    let place = ['hand', 'todo', 'ready', 'bench', 'team', 'crew', 'expo'].includes(r.place) ? r.place : 'todo', slot = Number.isInteger(r.slot) && r.slot >= 0 && r.slot < SLOTS ? r.slot : 0;
    if (place === 'hand' || place === 'bench' || place === 'crew') slot = 0;
    if (at(s, place, slot) || place === 'team' && !s.team[slot] || place === 'crew' && !s.crew.some((m) => m.id === 'monteur') || place === 'ready' && (inLot(r.n) || own) || place === 'expo' && (!own || problems(ph).length > 0)) { place = 'todo'; slot = [0, 1, 2, 3, 4, 5].find((i) => !at(s, 'todo', i)); if (slot === undefined) continue; }
    s.jobs.push({ n: r.n, lv, phone: ph, hint: ['open', 'carte'].includes(r.hint) || r.hint === 'pate' && ph.paste || Object.hasOwn(D, r.hint) ? r.hint : null, place, slot, ...([...s.team, ...s.crew].some((m) => m.id === r.by) && { by: r.by }), ...(own && { own }), ...(own && int(r.price) > 0 && { price: Math.min(99999, r.price), sale: r.sale !== false }) });
  }
  return s;
}
