/* Entreprises et équipe. Un contrat = un lot d'appareils identiques, rangés dans une caisse, sans délai ni pénalité.
   save.deal = { k, done: [bool] } ; save.team = [{ id, done, left }] (rang = poste) ; un appareil du lot est un job dont n >= LOT. */
import { KINDS, MODELS, FIRMS, TEAM, CREW } from '../data/devices.js';
import { NEEDS } from '../data/catalogue.js';
import { cheapest, lacks } from './build.js';
import { OWN } from './expo.js';
import { rng, faultsFor, line, FEES, newPhone, order, orderOf, accept, deliver, busy, problems, bill, at, SLOTS, no, yes } from './game.js';

export const LOT = 1e6, SHARE = 0.4;
const SPAN = 20, LEARN = ['tel', 'smart', 'tab', 'lap', 'pc'], TIME = { tel: 45, smart: 60, tab: 70, lap: 90, pc: 110 };
export const inLot = (n) => n >= LOT && n < OWN;

/* contrat k : toujours le même */
export function contract(k) {
  const r = rng(k * 6151 + 99), pick = (a) => a[Math.floor(r() * a.length)], device = pick(['smart', 'tab', 'lap', 'lap', 'pc', 'pc']);
  const firm = pick(FIRMS), model = pick(MODELS.filter((m) => m.kind === device)).id, count = 4 + Math.floor(r() * 5), list = faultsFor(device, 2), a = pick(list), b = pick(list.filter((f) => f !== a));
  const units = Array.from({ length: count }, () => { const fault = r() < 0.6 ? a : b; return { fault, pay: FEES.flou + KINDS[device].extra + (KINDS[device].parts[fault]?.price ?? 25) }; });
  const total = units.reduce((t, u) => t + u.pay, 0);
  return { k, firm, device, model, count, units, total, bonus: Math.round(total * 0.2 / 5) * 5 };
}
export function unitOrder(n) {
  const k = Math.floor((n - LOT) / SPAN), unit = (n - LOT) % SPAN, c = contract(k), { fault, pay } = c.units[unit];
  return { n, lv: 4, device: c.device, fault, kind: 'flou', says: line(fault, 'says', c.device), client: c.firm, model: c.model, pay, unit, of: c.count };
}
export const offers = (save) => (save.ups.includes('entreprise') && !save.deal ? [0, 1].map((i) => contract(save.deals * 2 + i)) : []);
export function sign(save, k) {
  const c = offers(save).find((x) => x.k === k); if (!c) return no('Cette offre n’est plus là.');
  save.deal = { k, done: Array(c.count).fill(false) }; return yes;
}
/* rangs des appareils encore dans la caisse */
export const crate = (save) => (save.deal ? save.deal.done.flatMap((d, u) => (d || save.jobs.some((j) => j.n === LOT + save.deal.k * SPAN + u) ? [] : [u])) : []);
export function pull(save, place = 'hand', slot = 0) {
  if (at(save, place, slot)) return no('Pose d’abord l’appareil que tu tiens.');
  const [u] = crate(save); if (u === undefined) return no('La caisse est vide : les derniers appareils sont en réparation.');
  const n = LOT + save.deal.k * SPAN + u, o = unitOrder(n);
  save.jobs.push({ n, lv: 4, phone: newPhone(o.fault, o.device), hint: null, place, slot }); return yes;
}
/* part de l'employé qui a fait la réparation, sur la main-d'œuvre : jamais de réparation à perte */
export const share = (j, pay, parts) => (j.by ? Math.round(Math.max(0, pay - parts) * SHARE) : 0);
/* appareil réparé remis dans la caisse : payé aussitôt, prime avec le dernier */
function settle(save, j) {
  const o = orderOf(j), c = contract(save.deal.k), cost = bill(j.phone), part = share(j, o.pay, cost), end = save.deal.done.filter(Boolean).length === c.count - 1;
  save.money = Math.max(0, save.money + o.pay - cost - part + (end ? c.bonus : 0)); save.jobs.splice(save.jobs.indexOf(j), 1); save.deal.done[o.unit] = true;
  if (!save.shelf.includes(o.model)) save.shelf.push(o.model);
  if (end) { save.deal = null; save.deals++; save.rep += 3; }
  return { ok: true, pay: o.pay, cost, part, end: end ? c : null };
}
export function giveBack(save) {
  const j = at(save, 'hand'); if (!j || !inLot(j.n)) return no('Cet appareil n’est pas dans le contrat.');
  const bad = problems(j.phone); return bad.length ? no(`Pas encore prêt : ${bad.join(', ').toLowerCase()}.`) : settle(save, j);
}

/* ---------- équipe ----------
   save.team : réparateurs [{ id, done, left }] (rang = poste) ; save.crew : accueil, monteur, transport [{ id, left }].
   fast et know : niveaux achetés, de 0 (absent) à 2. */
export const person = (id) => [...TEAM, ...CREW].find((t) => t.id === id);
export const member = (save, id) => [...save.team, ...save.crew].find((m) => m.id === id);
export const UPCOST = [200, 400];
const PACE = [1, 0.75, 0.55];
export const speed = (m) => PACE[m.fast || 0];
export function hire(save, id) {
  const t = person(id);
  if (!t || !save.ups.includes('entreprise') || member(save, id)) return no('Impossible.');
  const i = TEAM.indexOf(t); if (i > save.team.length) return no('Embauche d’abord la personne précédente.');
  if (save.money < t.price) return no('Pas encore assez d’argent.');
  save.money -= t.price; if (i < 0) save.crew.push({ id, left: 0 }); else save.team.push({ id, done: 0, left: 0 }); return yes;
}
export function upgrade(save, id, stat) {
  const m = member(save, id); if (!m || !['fast', 'know'].includes(stat)) return no('Impossible.');
  const l = m[stat] || 0, price = UPCOST[l]; if (price === undefined) return no('Déjà au niveau maximum.');
  if (save.money < price) return no('Pas encore assez d’argent.');
  save.money -= price; m[stat] = l + 1; return yes;
}
/* un réparateur apprend un type tous les quatre appareils (et un par niveau acheté), seulement ce que le joueur a déjà réparé */
const learnt = (m) => LEARN.slice(0, 2 + Math.floor(m.done / 4) + (m.know || 0));
export const skills = (save, m) => learnt(m).filter((k) => MODELS.some((x) => x.kind === k && save.shelf.includes(x.id)));
export const span = (m, kind) => TIME[kind] * (1 - Math.min(0.4, m.done * 0.02)) * speed(m);
function give(save, j, i) {
  const m = save.team[i]; if (!m || !j || at(save, 'team', i)) return no('Impossible.');
  const kind = j.phone.kind, who = person(m.id).name;
  if (KINDS[kind].build) return no('Un montage de zéro, sur mesure ou à toi, ne se confie pas aux réparateurs.');
  if (!skills(save, m).includes(kind)) return no(learnt(m).includes(kind) ? `Répare d’abord un appareil de ce type : ${KINDS[kind].name}.` : `${who} ne connaît pas encore : ${KINDS[kind].name}.`);
  j.place = 'team'; j.slot = i; m.left = span(m, kind); return yes;
}
export function entrust(save, i) {
  const m = save.team[i], j = at(save, 'hand'); if (!m || !j) return no('Tu n’as rien à confier.');
  if (at(save, 'team', i)) return no(`${person(m.id).name} a déjà un appareil.`);
  return give(save, j, i);
}
/* monteur : les commandes sur mesure encore vides ; NEEDS est classé du plus simple au plus exigeant */
export const BUILD = 150;
export const builds = (m) => [2, 4, NEEDS.length][m.know || 0];
export function commit(save, j = at(save, 'hand')) {
  const m = member(save, 'monteur'); if (!m || !j) return no('Tu n’as rien à confier.');
  const who = person(m.id).name;
  if (at(save, 'crew', 0)) return no(`${who} a déjà un montage.`);
  if (j.phone.kind !== 'mont' || j.own) return no(`${who} ne fait que les PC sur mesure des clients.`);
  if (j.phone.build) return no('Montage déjà commencé : finis-le.');
  if (NEEDS.indexOf(orderOf(j).need) >= builds(m)) return no(`${who} ne sait pas encore monter un PC aussi exigeant.`);
  j.place = 'crew'; j.slot = 0; m.left = BUILD * speed(m); return yes;
}
function assembled(j) {
  const ph = newPhone(null, 'mont');
  for (const [id, s] of Object.entries(ph.parts)) { s.in = true; s.screws = s.screws.map(() => true); s.plug = !!KINDS.mont.parts[id].plug; s.glue = !!KINDS.mont.parts[id].glue; }
  ph.build = { ...cheapest(NEEDS.indexOf(orderOf(j).need)) }; ph.soft = null; ph.paste = 'ok'; j.phone = ph;
}
/* accueil : ce qu'elle accepte, selon son niveau */
const TAKES = [['tel', 'smart', 'tab'], ['tel', 'smart', 'tab', 'lap', 'pc'], ['tel', 'smart', 'tab', 'lap', 'pc', 'mont']];
export const takes = (m) => TAKES[m.know || 0];
export const GREET = 15;
export const greetTime = (m) => GREET * speed(m);
const unfit = (j) => problems(j.phone).length > 0 || !!j.phone.build && !!lacks(j.phone.build, orderOf(j).need);
const slotIn = (save, place) => Array.from({ length: SLOTS }, (_, k) => k).find((k) => !at(save, place, k));
/* c : le client au comptoir { n, lv, back, buy } ; null si elle ne peut rien faire pour lui */
export function greet(save, c) {
  const m = member(save, 'accueil'); if (!m || c.buy) return null;
  if (c.back) {
    const j = save.jobs.find((x) => x.n === c.n && x.place === 'ready'); if (!j || unfit(j)) return null; // jamais de retour refusé à sa place
    return { type: 'rendu', ...deliver(save, c.n, j) };
  }
  const slot = slotIn(save, 'todo');
  if (c.n !== save.next || slot === undefined || busy(save) >= SLOTS - 1 /* une place reste au joueur */ || !takes(m).includes(order(c.n, c.lv).device)) return null;
  accept(save, c.lv, 'todo', slot); return { type: 'pris', n: c.n };
}
/* transport : ce qu'il y a à porter, un déplacement à la fois */
export const TRIP = 12;
export const tripTime = (m) => TRIP * speed(m);
export const load = (m) => 1 + (m.know || 0);
/* prochaine chose à porter : { j, to : 'ready' | 'monteur' | rang du réparateur, go } ou null */
export function errand(save, atBench) {
  for (const j of save.jobs) {
    if (j.place !== 'todo' && !(j.place === 'bench' && !atBench)) continue;
    const fixed = !j.own && !inLot(j.n) && !unfit(j), shelf = slotIn(save, 'ready');
    if (fixed && shelf !== undefined) return { j, to: 'ready', go: () => { if (j.phone.ext) for (const k of Object.keys(j.phone.ext)) j.phone.ext[k] = false; j.place = 'ready'; j.slot = shelf; } };
    if (j.place !== 'todo') continue;
    if (j.phone.kind === 'mont') { const m = member(save, 'monteur'); if (m && !at(save, 'crew', 0) && !j.own && !j.phone.build && NEEDS.indexOf(orderOf(j).need) < builds(m)) return { j, to: 'monteur', go: () => commit(save, j) }; continue; }
    const i = save.team.findIndex((m, k) => !at(save, 'team', k) && !KINDS[j.phone.kind].build && skills(save, m).includes(j.phone.kind));
    if (i >= 0) return { j, to: i, go: () => give(save, j, i) };
  }
  return null;
}
function mend(j) {
  const o = orderOf(j), ph = newPhone(null, o.device);
  for (const [id, s] of Object.entries(ph.parts)) s.fresh = id === o.fault || j.phone.parts[id].fresh;
  j.phone = ph; j.hint = null;
}
/* fait avancer l'équipe de dt secondes ; renvoie ce qui vient de se passer. atBench : le joueur travaille à l'établi */
export function work(save, dt, atBench = false) {
  const out = [];
  save.team.forEach((m, i) => {
    let j = at(save, 'team', i);
    if (!j) { if (crate(save).length && skills(save, m).includes(contract(save.deal.k).device)) { pull(save, 'team', i); j = at(save, 'team', i); m.left = span(m, j.phone.kind); out.push({ who: m.id, type: 'prend' }); } return; }
    if (!j.by || m.left > 0) { m.left = Math.max(0, m.left - dt); if (m.left) return; const n = learnt(m).length; mend(j); j.by = m.id; m.done++; if (learnt(m).length > n) out.push({ who: m.id, type: 'apprend', kind: learnt(m).at(-1) }); }
    const model = orderOf(j).model;
    if (inLot(j.n)) { out.push({ who: m.id, type: 'lot', model, ...settle(save, j) }); return; }
    const slot = slotIn(save, 'ready'); if (slot === undefined) return; // étagère pleine : l'appareil attend à son poste
    j.place = 'ready'; j.slot = slot; out.push({ who: m.id, type: 'pret', model, n: j.n });
  });
  const b = member(save, 'monteur'), pc = at(save, 'crew', 0);
  if (b && pc) {
    if (!pc.by || b.left > 0) { b.left = Math.max(0, b.left - dt); if (!b.left) { assembled(pc); pc.by = b.id; } }
    const slot = slotIn(save, 'ready');
    if (!b.left && slot !== undefined) { pc.place = 'ready'; pc.slot = slot; out.push({ who: b.id, type: 'pret', n: pc.n }); }
  }
  const t = member(save, 'transport');
  if (t) {
    if (!errand(save, atBench)) t.left = 0;
    else if (!t.left) t.left = tripTime(t);
    else if (!(t.left = Math.max(0, t.left - dt))) { let n = 0; for (let go; n < load(t) && (go = errand(save, atBench)); n++) go.go(); out.push({ who: t.id, type: 'porte' }); }
  }
  return out;
}
/* sauvegarde : équipe et contrat relus sans leur faire confiance */
export function cleanFirm(raw, s, int) {
  s.deals = int(raw.deals); if (!s.ups.includes('entreprise')) return;
  const left = (m) => (m.left > 0 && m.left < 200 ? +m.left : 0), lv = (m) => Object.fromEntries(['fast', 'know'].filter((k) => m[k] === 1 || m[k] === 2).map((k) => [k, m[k]]));
  if (Array.isArray(raw.team)) for (const t of TEAM) { const m = raw.team.find((x) => x?.id === t.id); if (!m) break; s.team.push({ id: t.id, done: int(m.done), left: left(m), ...lv(m) }); }
  if (Array.isArray(raw.crew)) for (const m of raw.crew) if (CREW.some((t) => t.id === m?.id) && !member(s, m.id)) s.crew.push({ id: m.id, left: left(m), ...lv(m) });
  const c = offers(s).find((x) => x.k === raw.deal?.k), d = raw.deal?.done;
  if (c && Array.isArray(d)) { const done = Array.from({ length: c.count }, (_, u) => d[u] === true); if (done.includes(false)) s.deal = { k: c.k, done }; }
}
export const lotValid = (s, n) => !!s.deal && Math.floor((n - LOT) / SPAN) === s.deal.k && s.deal.done[(n - LOT) % SPAN] === false;
