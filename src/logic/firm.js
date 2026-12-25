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
  const m = member(save, id); if (!m || !['fast', 'know'].includes(stat) || id === 'accueil' && stat === 'know') return no('Impossible.');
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
  if (j.by) return no('Déjà réparé : range-le ou rends-le.');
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
/* accueil : elle prend toutes les commandes ; seule la place l'arrête */
export const GREET = 15;
export const greetTime = (m) => GREET * speed(m);
const unfit = (j) => problems(j.phone).length > 0 || !!j.phone.build && !!lacks(j.phone.build, orderOf(j).need);
const slotIn = (save, place) => Array.from({ length: SLOTS }, (_, k) => k).find((k) => !at(save, place, k));
/* c : le client au comptoir { n, lv, back, buy } ; { type: 'plein' } s'il n'y a plus de place, null si ce client n'est pas pour elle */
export function greet(save, c) {
  const m = member(save, 'accueil'); if (!m || c.buy) return null;
  if (c.back) {
    const j = save.jobs.find((x) => x.n === c.n && x.place === 'ready'); if (!j || unfit(j)) return null; // jamais de retour refusé à sa place
    return { type: 'rendu', ...deliver(save, c.n, j) };
  }
  const slot = slotIn(save, 'todo');
  if (c.n !== save.next) return null;
  if (slot === undefined || busy(save) >= SLOTS - 1 /* une place reste au joueur */) return { type: 'plein' };
  accept(save, c.lv, 'todo', slot); return { type: 'pris', n: c.n };
}
/* transport : ce qu'il y a à porter, un déplacement à la fois */
export const TRIP = 12;
export const tripTime = (m) => TRIP * speed(m);
export const load = (m) => 1 + (m.know || 0);
/* courses à faire, la plus urgente d'abord : vider les postes, puis les remplir. taken : objets et postes déjà pris par l'autre transporteur.
   { key, dest, from, to, j (null : appareil encore dans la caisse), go } ; from/to : 'todo', 'ready', 'bench', 'crate', 'monteur' ou rang du réparateur */
export const PORTERS = ['transport', 'transport2'];
export const finished = (save, j) => !!j?.by && !(member(save, j.place === 'crew' ? 'monteur' : save.team[j.slot]?.id)?.left > 0);
export function errands(save, atBench, taken = new Set()) {
  const out = [], add = (key, dest, from, to, j, go) => { if (!taken.has(key) && !(dest && taken.has(dest))) out.push({ key, dest, from, to, j, go }); };
  const shelve = (j, from) => {
    if (inLot(j.n)) return !unfit(j) && add(`j${j.n}`, null, from, 'crate', j, () => ({ type: 'lot', model: orderOf(j).model, ...settle(save, j) }));
    const slot = slotIn(save, 'ready'); if (j.own || unfit(j) || slot === undefined) return;
    add(`j${j.n}`, null, from, 'ready', j, () => { if (j.phone.ext) for (const k of Object.keys(j.phone.ext)) j.phone.ext[k] = false; j.place = 'ready'; j.slot = slot; });
  };
  for (const j of save.jobs) if ((j.place === 'team' || j.place === 'crew') && finished(save, j)) shelve(j, j.place === 'crew' ? 'monteur' : j.slot);
  const free = (m, i) => !at(save, 'team', i) && !taken.has(`d${i}`);
  for (const j of save.jobs) {
    if (j.place !== 'todo' && !(j.place === 'bench' && !atBench)) continue;
    if (!unfit(j) && !j.own) { shelve(j, j.place); continue; }
    if (j.place !== 'todo') continue;
    if (j.phone.kind === 'mont') { const m = member(save, 'monteur'); if (m && !at(save, 'crew', 0) && !j.own && !j.phone.build && NEEDS.indexOf(orderOf(j).need) < builds(m)) add(`j${j.n}`, 'dm', 'todo', 'monteur', j, () => { commit(save, j); }); continue; }
    const i = save.team.findIndex((m, k) => free(m, k) && !KINDS[j.phone.kind].build && skills(save, m).includes(j.phone.kind));
    if (i >= 0) add(`j${j.n}`, `d${i}`, 'todo', i, j, () => { give(save, j, i); });
  }
  if (crate(save).length) save.team.forEach((m, i) => {
    if (free(m, i) && skills(save, m).includes(contract(save.deal.k).device)) add(`c${i}`, `d${i}`, 'crate', i, null, () => { if (pull(save, 'team', i).ok) m.left = span(m, at(save, 'team', i).phone.kind); });
  });
  return out;
}
function mend(j) {
  const o = orderOf(j), ph = newPhone(null, o.device);
  for (const [id, s] of Object.entries(ph.parts)) s.fresh = id === o.fault || j.phone.parts[id].fresh;
  j.phone = ph; j.hint = null;
}
/* ce qu'un transporteur prend en un trajet : sa course, puis d'autres dans le même sens (mêmes salles de départ et d'arrivée), jamais celles de l'autre */
const back = (k) => typeof k === 'number' || k === 'monteur' || k === 'crate';
const same = (a, b) => back(a.from) === back(b.from) && back(a.to) === back(b.to) && (a.from === 'crate') === (b.from === 'crate');
export const takenBy = (save, id) => new Set(PORTERS.filter((x) => x !== id).flatMap((x) => member(save, x)?.job?.slice(0, 2) || []).filter(Boolean));
export function cargo(save, id, atBench) {
  const m = member(save, id), list = errands(save, atBench, takenBy(save, id)), first = list.find((e) => e.key === m.job?.[0]);
  return first ? [first, ...list.filter((e) => e !== first && same(e, first))].slice(0, load(m)) : [];
}
/* fait avancer l'équipe de dt secondes ; renvoie ce qui vient de se passer. atBench : le joueur travaille à l'établi.
   Rien ne bouge tout seul : un appareil fini reste au poste jusqu'à ce qu'un transporteur ou le joueur le prenne. */
export function work(save, dt, atBench = false) {
  const out = [];
  save.team.forEach((m, i) => {
    const j = at(save, 'team', i); if (!j || j.by && !(m.left > 0)) return;
    m.left = Math.max(0, m.left - dt); if (m.left) return;
    const n = learnt(m).length; mend(j); j.by = m.id; m.done++; out.push({ who: m.id, type: 'fini', n: inLot(j.n) ? null : j.n });
    if (learnt(m).length > n) out.push({ who: m.id, type: 'apprend', kind: learnt(m).at(-1) });
  });
  const b = member(save, 'monteur'), pc = at(save, 'crew', 0);
  if (b && pc && (!pc.by || b.left > 0)) { b.left = Math.max(0, b.left - dt); if (!b.left) { assembled(pc); pc.by = b.id; out.push({ who: b.id, type: 'fini', n: pc.n }); } }
  const porters = PORTERS.map((id) => member(save, id)).filter(Boolean);
  for (const t of porters) {
    const taken = takenBy(save, t.id);
    const list = errands(save, atBench, taken), kept = t.job && list.find((e) => e.key === t.job[0]), e = kept || list[0];
    if (!e) { t.left = 0; delete t.job; continue; }
    t.job = [e.key, e.dest, e.from, e.to];
    if (!kept || !t.left) { t.left = tripTime(t); out.push({ who: t.id, type: 'part', n: e.j && !inLot(e.j.n) ? e.j.n : null, to: e.to }); continue; }
    if ((t.left = Math.max(0, t.left - dt))) continue;
    // une course à la fois, liste relue à chaque fois : étagère et postes changent
    for (let n = 0, x = e; x && n < load(t); n++, x = errands(save, atBench, taken).find((y) => same(y, e))) { const r = x.go(); if (r) out.push({ who: t.id, ...r }); }
    delete t.job;
    out.push({ who: t.id, type: 'porte' });
  }
  return out;
}
/* sauvegarde : équipe et contrat relus sans leur faire confiance */
export function cleanFirm(raw, s, int) {
  s.deals = int(raw.deals); if (!s.ups.includes('entreprise')) return;
  const left = (m) => (m.left > 0 && m.left < 200 ? +m.left : 0), lv = (m) => Object.fromEntries(['fast', 'know'].filter((k) => m[k] === 1 || m[k] === 2).map((k) => [k, m[k]]));
  if (Array.isArray(raw.team)) for (const t of TEAM) { const m = raw.team.find((x) => x?.id === t.id); if (!m) break; s.team.push({ id: t.id, done: int(m.done), left: left(m), ...lv(m) }); }
  if (Array.isArray(raw.crew)) for (const m of raw.crew) {
    if (!CREW.some((t) => t.id === m?.id) || member(s, m.id)) continue;
    const stats = lv(m); if (m.id === 'accueil' && stats.know) { s.money += UPCOST.slice(0, stats.know).reduce((t, v) => t + v, 0); delete stats.know; } // ancien « Savoir » de l'accueil, devenu inutile : remboursé
    s.crew.push({ id: m.id, left: left(m), ...stats, ...(PORTERS.includes(m.id) && Array.isArray(m.job) && { job: m.job.slice(0, 4) }) });
  }
  const c = offers(s).find((x) => x.k === raw.deal?.k), d = raw.deal?.done;
  if (c && Array.isArray(d)) { const done = Array.from({ length: c.count }, (_, u) => d[u] === true); if (done.includes(false)) s.deal = { k: c.k, done }; }
}
export const lotValid = (s, n) => !!s.deal && Math.floor((n - LOT) / SPAN) === s.deal.k && s.deal.done[(n - LOT) % SPAN] === false;
