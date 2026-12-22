/* Entreprises et équipe. Un contrat = un lot d'appareils identiques, rangés dans une caisse, sans délai ni pénalité.
   save.deal = { k, done: [bool] } ; save.team = [{ id, done, left }] (rang = poste) ; un appareil du lot est un job dont n >= LOT. */
import { KINDS, MODELS, FIRMS, TEAM } from '../data/devices.js';
import { OWN } from './expo.js';
import { rng, faultsFor, line, FEES, newPhone, orderOf, problems, bill, at, SLOTS, no, yes } from './game.js';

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

/* ---------- équipe ---------- */
export const person = (id) => TEAM.find((t) => t.id === id);
export function hire(save, id) {
  const t = person(id);
  if (!t || !save.ups.includes('entreprise') || save.team.some((m) => m.id === id)) return no('Impossible.');
  if (TEAM.indexOf(t) !== save.team.length) return no('Embauche d’abord la personne précédente.');
  if (save.money < t.price) return no('Pas encore assez d’argent.');
  save.money -= t.price; save.team.push({ id, done: 0, left: 0 }); return yes;
}
/* un employé apprend un type tous les quatre appareils, et seulement ce que le joueur a déjà réparé lui-même */
const learnt = (m) => LEARN.slice(0, 2 + Math.floor(m.done / 4));
export const skills = (save, m) => learnt(m).filter((k) => MODELS.some((x) => x.kind === k && save.shelf.includes(x.id)));
export const span = (m, kind) => TIME[kind] * (1 - Math.min(0.4, m.done * 0.02));
export function entrust(save, i) {
  const m = save.team[i], j = at(save, 'hand'); if (!m || !j) return no('Tu n’as rien à confier.');
  const kind = j.phone.kind, who = person(m.id).name;
  if (at(save, 'team', i)) return no(`${who} a déjà un appareil.`);
  if (KINDS[kind].build) return no('Un montage de zéro, sur mesure ou à toi, ne se confie pas.');
  if (!skills(save, m).includes(kind)) return no(learnt(m).includes(kind) ? `Répare d’abord un appareil de ce type : ${KINDS[kind].name}.` : `${who} ne connaît pas encore : ${KINDS[kind].name}.`);
  j.place = 'team'; j.slot = i; m.left = span(m, kind); return yes;
}
function mend(j) {
  const o = orderOf(j), ph = newPhone(null, o.device);
  for (const [id, s] of Object.entries(ph.parts)) s.fresh = id === o.fault || j.phone.parts[id].fresh;
  j.phone = ph; j.hint = null;
}
/* fait avancer l'équipe de dt secondes ; renvoie ce qui vient de se passer */
export function work(save, dt) {
  const out = [];
  save.team.forEach((m, i) => {
    let j = at(save, 'team', i);
    if (!j) { if (crate(save).length && skills(save, m).includes(contract(save.deal.k).device)) { pull(save, 'team', i); j = at(save, 'team', i); m.left = span(m, j.phone.kind); out.push({ who: m.id, type: 'prend' }); } return; }
    if (!j.by || m.left > 0) { m.left = Math.max(0, m.left - dt); if (m.left) return; const n = learnt(m).length; mend(j); j.by = m.id; m.done++; if (learnt(m).length > n) out.push({ who: m.id, type: 'apprend', kind: learnt(m).at(-1) }); }
    const model = orderOf(j).model;
    if (inLot(j.n)) { out.push({ who: m.id, type: 'lot', model, ...settle(save, j) }); return; }
    const slot = Array.from({ length: SLOTS }, (_, k) => k).find((k) => !at(save, 'ready', k)); if (slot === undefined) return; // étagère pleine : l'appareil attend à son poste
    j.place = 'ready'; j.slot = slot; out.push({ who: m.id, type: 'pret', model, n: j.n });
  });
  return out;
}
/* sauvegarde : équipe et contrat relus sans leur faire confiance */
export function cleanFirm(raw, s, int) {
  s.deals = int(raw.deals); if (!s.ups.includes('entreprise')) return;
  if (Array.isArray(raw.team)) for (const t of TEAM) { const m = raw.team.find((x) => x?.id === t.id); if (!m) break; s.team.push({ id: t.id, done: int(m.done), left: m.left > 0 && m.left < 200 ? +m.left : 0 }); }
  const c = offers(s).find((x) => x.k === raw.deal?.k), d = raw.deal?.done;
  if (c && Array.isArray(d)) { const done = Array.from({ length: c.count }, (_, u) => d[u] === true); if (done.includes(false)) s.deal = { k: c.k, done }; }
}
export const lotValid = (s, n) => !!s.deal && Math.floor((n - LOT) / SPAN) === s.deal.k && s.deal.done[(n - LOT) % SPAN] === false;
