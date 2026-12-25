import assert from 'node:assert/strict';
import { KINDS, FAULTS, SOFT, UPGRADES, MODELS } from '../src/data/devices.js';
import * as G from '../src/logic/game.js';
import * as B from '../src/logic/build.js';
import { NEEDS, CATALOGUE } from '../src/data/catalogue.js';
import * as F from '../src/logic/firm.js';
import * as E from '../src/logic/expo.js';
import { Steady } from '../src/logic/steady.js';

const rngTest = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const ALL = ['chauffe', 'microscope', 'portable', 'poste'];
const wired = (ph) => { for (const k of Object.keys(ph.ext || {})) assert.ok(G.wire(ph, k, true).ok); return ph; };
const strip = (ph, id) => { const D = G.defs(ph)[id]; for (const d of [...D.needs, ...(D.cover || [])]) if (ph.parts[d].in) strip(ph, d); D.screws.forEach((_, i) => G.screw(ph, id, i, false)); if (D.plug) G.plug(ph, id, false); if (D.glue) { assert.equal(G.remove(ph, id).ok, false); G.glue(ph, id, false); } assert.ok(G.remove(ph, id).ok, id); };
const finish = (ph) => { // repose ce qui manque, rebranche, revisse, puis referme
  const D = G.defs(ph);
  for (const id of ['ecran', 'clavier', 'batterie', 'camera', 'bouton', 'port', 'hp', 'ram', 'disque', 'gpu', 'alim', 'radiateur', 'ventilo', 'cache', 'dos'].filter((k) => D[k])) {
    if (id === 'radiateur' && !ph.parts[id].in && ph.paste !== 'ok') { assert.ok(G.wipe(ph).ok); assert.ok(G.spread(ph, 0.5).ok); }
    if (!ph.parts[id].in) assert.ok(G.install(ph, id, false, null).ok, id);
    if (D[id].plug && !ph.parts[id].plug) assert.ok(G.plug(ph, id, true).ok, id);
    D[id].screws.forEach((_, i) => G.screw(ph, id, i, true)); if (D[id].glue) G.glue(ph, id, true);
  }
};

for (const kind of Object.keys(KINDS).filter((k) => !KINDS[k].build)) {
  const sig = new Map(), P = KINDS[kind].parts;
  for (const f of G.faultsFor(kind, 4)) {
    // détectée à la livraison, identifiable par une signature d'essais unique, réparable
    const ph = wired(G.newPhone(f, kind)), keys = G.tests(ph, ALL), run = () => keys.map((k) => { const r = G.runTest(ph, k); return r.ok ? r.text : ''; }).join('|');
    assert.ok(G.problems(ph).length, f);
    let key = run(); strip(ph, 'dos'); key += run(); if (P.cache) { strip(ph, 'cache'); key += run(); }
    assert.ok(!sig.has(key), `${kind} : ${f} identique à ${sig.get(key)}`); sig.set(key, f);
    if (P[f]) { if (ph.parts[f].in) strip(ph, f); assert.ok(G.install(ph, f, true, f).ok); }
    if (f === 'oxyde') { assert.equal(G.scrub(ph).ok, false); G.plug(ph, 'batterie', false); assert.ok(G.scrub(ph).ok); }
    if (f === 'pate') strip(ph, 'radiateur');
    finish(ph);
    if (SOFT[f]) assert.equal(G.software(ph, f).ok, true);
    assert.deepEqual(G.problems(ph), [], `${kind} ${f}`); assert.equal(G.bill(ph), P[f]?.price ?? 0);
    assert.match(G.boot(ph), /normalement/);
    // suivre les contours mène à la pièce fautive (ou à la carte découverte), sans jamais bloquer
    if (SOFT[f]) continue;
    const job = { phone: wired(G.newPhone(f, kind)), hint: null }, q = job.phone, done = () => (f === 'oxyde' ? G.scrub(q).ok : f === 'pate' ? q.paste === 'ok' : !q.parts[f].in);
    for (let k = 0; k < 60 && !done(); k++) {
      for (const id of keys) if (G.runTest(q, id).ok) G.learn(job, id);
      const g = G.guide(q, job.hint)[0]; assert.ok(g, `${kind} ${f} : rien d'indiqué`);
      if (g.paste) { G.wipe(q); G.spread(q, 0.5); continue; }
      if (g.part && q.parts[g.part].glue) { assert.ok(G.glue(q, g.part, false).ok); continue; }
      assert.ok((g.screw ? G.screw(q, g.screw, g.i, false) : g.plug ? G.plug(q, g.plug, false) : G.remove(q, g.part)).ok, f);
    }
    assert.ok(done(), `${kind} ${f}`); assert.equal(job.hint, f === 'oxyde' ? 'carte' : f);
  }
}
assert.deepEqual(G.guide(G.newPhone('virus'), null), []);

// commandes : toujours réparables avec les outils du niveau, et payées plus que la pièce utile
for (const lv of [0, 1, 2, 3, 4, 5]) for (let n = 0; n < 300; n++) {
  const o = G.order(n, lv), K = KINDS[o.device];
  if (K.build) { assert.equal(lv, 5); assert.ok(o.budget >= B.cost(B.cheapest(NEEDS.indexOf(o.need)))); assert.match(o.says, new RegExp(`${o.budget} €`)); continue; }
  assert.ok(K.lv <= lv && (o.fault !== 'oxyde' || lv >= 2)); assert.ok(o.pay > (K.parts[o.fault]?.price ?? 0));
}
assert.equal(G.say('Il rame. Il faut voir, il reste noir.', 'tab'), 'Elle rame. Elle faut voir, il reste noir.'); // d'où : ne jamais écrire « Il faut » en tête de phrase
for (const f of Object.values(FAULTS)) for (const t of [...Object.values(f), ...Object.values(f.pc || {})].filter((x) => typeof x === 'string')) assert.doesNotMatch(t, /(^|[.!?…] )Il (faut|y a)/);
// nappe oubliée : démarre mais ne marche pas
const p = G.newPhone(null); strip(p, 'dos'); G.plug(p, 'ecran', false); assert.match(G.boot(p), /noir/);

// PC : chaque câble oublié se voit ; pâte mal dosée ou oubliée : il chauffe
const pc = G.newPhone(null, 'pc'); assert.match(G.boot(pc), /secteur/); G.wire(pc, 'secteur', true); assert.match(G.boot(pc), /aucun écran/); G.wire(pc, 'ecran', true); assert.match(G.boot(pc), /clavier et souris/); G.wire(pc, 'clavier', true); assert.equal(G.software(pc, 'virus').ok, false); G.wire(pc, 'souris', true); assert.match(G.boot(pc), /normalement/);
for (const [id, re] of [['alim', /ventilateur/], ['gpu', /deux courts/], ['disque', /disque/], ['ventilo', /arrêté/]]) { const q = wired(G.newPhone(null, 'pc')); strip(q, 'dos'); G.plug(q, id, false); assert.match(G.boot(q), re); assert.ok(G.problems(q).some((t) => /câble/.test(t))); }
for (const [dose, st] of [[0.1, 'peu'], [0.5, 'ok'], [0.9, 'trop']]) { const q = G.newPhone(null, 'lap'); assert.equal(G.wipe(q).ok, false); strip(q, 'radiateur'); assert.equal(q.paste, 'sec'); assert.equal(G.spread(q, 0.5).ok, false); G.wipe(q); G.spread(q, dose); assert.equal(q.paste, st); G.install(q, 'radiateur', false, null); finish(q); assert.equal(G.problems(q).length, st === 'ok' ? 0 : 1); }

// PC sur mesure : compatibilité, budget, montage guidé, système, livraison
const ok = B.cheapest(0); assert.deepEqual(B.clashes(ok), []);
for (const [part, re] of [[{ cpu: 'orion6' }, /AM5/], [{ ram: 'd5-16' }, /DDR4/], [{ cm: 'z7', ram: 'd5-16', boitier: 'compact' }, /ATX/], [{ gpu: 'k9', boitier: 'compact', alim: 'w850' }, /335 mm/], [{ cpu: 'quarz8', radiateur: 'plat' }, /125 W/], [{ gpu: 'k9', boitier: 'tour', alim: 'w450' }, /Il faut environ/]]) { const c = B.clashes({ ...ok, ...part }); assert.equal(c.length, 1, c.join()); assert.match(c[0], re); }
NEEDS.forEach((need, k) => { const b = B.cheapest(k); assert.ok(b); assert.equal(B.lacks(b, need), null); });
for (let k = 0; k < NEEDS.length; k++) {
  const sv = { ...G.fresh(), ups: ['montage'] }; while (G.order(sv.next, 5).need !== NEEDS[k]) sv.next++; G.accept(sv); G.put(sv, 'bench');
  const j = sv.jobs[0], m = j.phone, o = G.orderOf(j), b = B.cheapest(k); assert.deepEqual(G.guide(m), []); assert.equal(G.install(m, 'cm', false, null).ok, false);
  assert.equal(G.compose(m, { budget: 100 }, b).ok, false); assert.ok(G.compose(m, o, b).ok); assert.equal(G.install(m, 'cpu', false, null).ok, false);
  for (let i = 0; ; i++) {
    assert.ok(i < 80, 'montage sans fin'); const g = G.guide(m)[0]; if (!g) break;
    if (i % 5 === 0) assert.deepEqual(G.clean(JSON.parse(JSON.stringify(sv))).jobs, sv.jobs);
    const r = g.paste ? (G.wipe(m), G.spread(m, 0.5)) : g.ext ? G.wire(m, g.ext, true) : g.screw ? G.screw(m, g.screw, g.i, true) : g.plug ? G.plug(m, g.plug, true) : G.install(m, g.part, false, null); assert.ok(r.ok, JSON.stringify(g) + r.why);
  }
  assert.match(G.boot(m), /Aucun système/); assert.match(G.runTest(m, 'score').text, /Impossible/); assert.deepEqual(G.problems(m), ['Aucun système installé']); assert.ok(G.software(m, 'systeme').ok); assert.match(G.boot(m), /normalement/); assert.match(G.runTest(m, 'charge').text, /stable/); assert.match(G.runTest(m, 'score').text, /Jeux : \d/); m.paste = 'peu'; assert.match(G.runTest(m, 'score').text, /faussés/); m.paste = 'ok'; assert.deepEqual(G.guide(m), []);
  assert.equal(G.compose(m, o, { ...b, disque: b.disque === 's2000' ? 's1000' : 's2000' }).ok, false); // pièce posée : verrouillée
  G.take(sv, 'bench'); const r = G.deliver(sv, j.n); assert.ok(r.ok); assert.equal(r.pay, NEEDS[k].fee + Math.floor((o.budget - B.cost(b)) / 4)); assert.equal(sv.money, r.pay); assert.ok(sv.shelf.includes(NEEDS[k].model));
}
{ const sv = { ...G.fresh(), ups: ['montage'] }; while (G.order(sv.next, 5).device !== 'mont') sv.next++; G.accept(sv); const bad = JSON.parse(JSON.stringify(sv)); bad.jobs[0].phone.build = { cpu: 'x' }; assert.deepEqual(G.clean(bad), sv); }
assert.ok(B.lacks(ok, NEEDS[4])); assert.ok(Object.values(CATALOGUE).every((c) => c.list.length > 1));

// entreprises et équipe
{
  for (let k = 0; k < 300; k++) { const c = F.contract(k); assert.deepEqual(c, F.contract(k)); assert.ok(c.count >= 4 && c.count <= 8 && c.bonus > 0); c.units.forEach((u, i) => { const o = G.orderOf({ n: F.LOT + k * 20 + i, lv: 4 }); assert.equal(o.fault, u.fault); assert.ok(o.pay - (KINDS[c.device].parts[u.fault]?.price || 0) >= 20, 'réparation à perte'); assert.ok(o.says.length > 5); }); }
  const same = (x) => assert.deepEqual(G.clean(JSON.parse(JSON.stringify(x))), x), s = { ...G.fresh(), money: 2000, rep: 40, next: 50 };
  assert.deepEqual(F.offers(s), []); assert.equal(F.hire(s, 'maya').ok, false);
  s.ups = UPGRADES.map((u) => u.id); assert.equal(F.offers(s).length, 2); assert.equal(F.sign(s, 9).ok, false); assert.ok(F.sign(s, 1).ok); assert.equal(F.sign(s, 0).ok, false); same(s);
  const c = F.contract(1); assert.ok(F.pull(s).ok); assert.equal(F.pull(s).ok, false); same(s); assert.equal(G.put(s, 'ready', 0).ok, false);
  assert.match(F.giveBack(s).why, /Pas encore prêt/);
  const j = s.jobs[0], o = G.orderOf(j); assert.equal(G.tag(o), `appareil 1 sur ${c.count}`); j.phone = G.newPhone(null, o.device); let gold = s.money; assert.ok(F.giveBack(s).ok); assert.equal(s.money, gold + o.pay); assert.equal(s.deal.done[0], true); same(s);
  assert.equal(F.hire(s, 'karim').ok, false); assert.ok(F.hire(s, 'maya').ok); assert.ok(F.hire(s, 'karim').ok); same(s);
  assert.equal(F.work(s, 1).length, 0); // ne connaît pas encore ce type d'appareil
  s.team[0].done = s.team[1].done = 12; assert.equal(F.work(s, 1).length, 0); assert.ok(F.hire(s, 'transport').ok); for (let t = 0; t < 60 && s.jobs.length < 2; t++) F.work(s, 1); assert.equal(s.jobs.length, 2); assert.notEqual(s.jobs[0].n, s.jobs[1].n); same(s);
  const need = c.units.slice(1).reduce((t, u) => { const w = u.pay - (KINDS[c.device].parts[u.fault]?.price || 0); return t + w - Math.round(w * F.SHARE); }, c.bonus); gold = s.money; let end = null;
  for (let t = 0; t < 2000 && s.deal; t++) { end = F.work(s, 1).find((e) => e.end) || end; if (t % 50 === 0) same(s); }
  assert.ok(end); assert.equal(s.money, gold + need); assert.equal(s.rep, 43); assert.equal(s.deals, 1); assert.equal(s.jobs.length, 0); same(s); assert.deepEqual(F.offers(s).map((x) => x.k), [2, 3]);
  // appareil client confié : réparé, rangé, rendu, part de l'employé retirée
  while (G.order(s.next, 5).device !== 'tab') s.next++; s.shelf = []; G.accept(s); assert.match(F.entrust(s, 0).why, /Répare d’abord/); s.shelf = MODELS.filter((m) => m.kind === 'tab').map((m) => m.id); assert.ok(F.entrust(s, 0).ok);
  const mine = s.jobs[0], q = G.orderOf(mine); let ev = []; for (let t = 0; t < 100 && !ev.length; t++) ev = F.work(s, 1); assert.equal(ev[0].type, 'fini'); assert.deepEqual(G.problems(mine.phone), []); for (let t = 0; t < 60 && mine.place !== 'ready'; t++) F.work(s, 1); assert.equal(mine.place, 'ready'); same(s);
  assert.equal(G.visitor(s).n, mine.n); G.take(s, 'ready'); gold = s.money; const r = G.deliver(s, mine.n); assert.ok(r.ok); assert.equal(s.money, gold + q.pay - r.cost - Math.round((q.pay - r.cost) * F.SHARE));
  while (G.order(s.next, 5).device !== 'mont') s.next++; G.accept(s); assert.match(F.entrust(s, 0).why, /sur mesure/);
  s.jobs[0].place = 'todo'; F.sign(s, 2); F.pull(s); const evil = JSON.parse(JSON.stringify(s)); evil.jobs.push({ ...evil.jobs[1], n: F.LOT + 9 * 20 }, { ...evil.jobs[1], n: F.LOT + 2 * 20 + 19 }); evil.team.push({ id: 'x' }); assert.deepEqual(G.clean(evil), s); evil.deal.k = 77; assert.equal(G.clean(evil).deal, null);
}

// créations : montage de zéro, vitrine, prix, vente, sauvegarde
{
  const same = (x) => assert.deepEqual(G.clean(JSON.parse(JSON.stringify(x))), x), s = { ...G.fresh(), money: 5000 };
  assert.match(E.create(s, 'mtel').why, /Station/); assert.match(E.create(s, 'mont').why, /Montage|montage/); s.ups = UPGRADES.map((u) => u.id).filter((u) => u !== 'nappes' && u !== 'rapide');
  const step = (m) => { const g = G.guide(m)[0]; if (!g) return false; const r = g.paste ? (G.wipe(m), G.spread(m, 0.5)) : g.ext ? G.wire(m, g.ext, true) : g.screw ? G.screw(m, g.screw, g.i, !m.parts[g.screw].screws[g.i]) : g.plug ? G.plug(m, g.plug, !m.parts[g.plug].plug) : g.glue ? G.glue(m, g.part, true) : m.parts[g.part].in ? (m.parts[g.part].glue ? G.glue(m, g.part, false) : G.remove(m, g.part)) : G.install(m, g.part, false, null); assert.ok(r.ok, JSON.stringify(g) + r.why); return true; };
  const builds = { mtel: { coque: 'fine', ecran: 'lcd60', cm: 'm3', batterie: 'b35', camera: 'c12', port: 'p15', hp: 'mono' }, mont: B.cheapest(0) };
  for (const kind of ['mtel', 'mont']) {
    const gold = s.money; assert.ok(E.create(s, kind).ok); const j = s.jobs.at(-1), m = j.phone; assert.equal(j.place, 'bench'); assert.deepEqual(G.guide(m), []); same(s);
    assert.equal(E.commission({ money: 3 }, j, builds[kind], j.own).ok, false); assert.equal(m.build, null);
    assert.ok(E.commission(s, j, builds[kind], { name: '<b>"Nova"', color: 'cuivre', rgb: 'cyan' }).ok); assert.equal(s.money, gold - B.cost(builds[kind])); assert.equal(j.own.name, 'bNova'); same(s);
    const other = { ...builds[kind], ...(kind === 'mtel' ? { hp: 'stereo' } : { disque: 's1000' }) }; assert.ok(E.commission(s, j, other, j.own).ok); assert.equal(s.money, gold - B.cost(other)); // échange : seulement la différence
    let i = 0; while (step(m)) { assert.ok(i++ < 90, 'montage sans fin'); if (i % 5 === 0) same(s); }
    assert.deepEqual(G.problems(m), ['Aucun système installé']); assert.match(G.boot(m), /Aucun système/); assert.ok(G.take(s, 'bench').ok); assert.match(E.show(s, 0).why, /système/); G.put(s, 'bench'); wired(m); assert.ok(G.software(m, 'systeme').ok); assert.match(G.boot(m), /normalement/);
    G.take(s, 'bench'); assert.equal(G.put(s, 'ready', 0).ok, false); const slot = kind === 'mtel' ? 0 : 1; assert.ok(E.show(s, slot).ok); assert.equal(j.price, E.advised(m.build)); assert.ok(j.price > B.cost(m.build)); same(s);
  }
  assert.equal(G.busy(s), 0); const [t] = s.jobs, base = E.chance(t); assert.equal(E.buyer(s, 1), null); assert.equal(E.buyer(s, 0).n, t.n); assert.equal(E.buyer(s, 0.71), null);
  E.price(t, t.price * 2); assert.ok(E.chance(t) < base / 50); E.price(t, 1); assert.ok(E.chance(t) > base); assert.equal(E.price(t, 'x').ok, false); assert.equal(E.price(t, -4).ok, false); assert.equal(t.price, 1);
  t.sale = false; assert.equal(E.chance(t), 0); assert.notEqual(E.buyer(s, 0)?.n, t.n); same(s); t.sale = true; E.price(t, 400); assert.match(E.wish(t, 400, () => 0.9).says, /bNova.*400 €/);
  { const bad = JSON.parse(JSON.stringify(s)); bad.jobs[0].own.kind = 'x'; bad.jobs[1].phone.soft = 'vide'; const c = G.clean(bad); assert.equal(c.jobs.some((x) => x.n === t.n), false); assert.ok(c.jobs.every((x) => x.place !== 'expo')); }
  // démontage au hasard, puis le guide remonte tout sans se bloquer
  const q = rngTest(7); for (let k = 0; k < 60; k++) { const m = JSON.parse(JSON.stringify(s.jobs[k % 2].phone)), ids = Object.keys(m.parts); for (let a = 0; a < 40; a++) { const id = ids[Math.floor(q() * ids.length)]; G.glue(m, id, false); if (G.open(m, id)) m.parts[id].screws.forEach((_, i) => q() < 0.8 && G.screw(m, id, i, false)); G.plug(m, id, false); if (q() < 0.5) G.remove(m, id); } let i = 0; while (step(m)) assert.ok(i++ < 200, 'guide sans fin ' + JSON.stringify(m)); assert.deepEqual(G.problems(m), []); }
  const gold = s.money, rep = s.rep, cost = B.cost(t.phone.build), r = E.sell(s, t.n, 400); assert.equal(r.gain, 400 - cost); assert.equal(s.money, gold + 400); assert.equal(s.rep, rep + 1); assert.equal(E.sell(s, t.n, 400).ok, false); same(s);
  assert.ok(G.take(s, 'expo', 1).ok); const g2 = s.money, back = B.cost(s.jobs[0].phone.build); E.scrap(s, s.jobs[0]); assert.equal(s.money, g2 + back); assert.equal(s.jobs.length, 0); same(s);
  for (const [part, re] of [[{ ecran: 'oled120' }, /120 Hz/], [{ camera: 'c108' }, /108 Mpx/], [{ batterie: 'b46' }, /n’entre pas/], [{ port: 'p80' }, /80 W/]]) { const c = B.clashes({ ...builds.mtel, ...part }); assert.equal(c.length, 1); assert.match(c[0], re); }
}

// souris : un saut inverse isolé est jeté, un vrai demi-tour est gardé
const sum = (l) => { const m = new Steady(); return l.reduce((a, d, i) => a + m.feed(d, 0, i * 16)[0], 0); };
assert.equal(sum([30, 40, -400, 40, 30]), 140); assert.equal(sum([30, 40, -120, -130, -90]), -270);

// boutique : accepter, étagère, établi, retour du client, paiement
const s = G.fresh();
assert.deepEqual(G.visitor(s), { back: false, n: 0, lv: 0 });
assert.ok(G.accept(s).ok); assert.equal(G.accept(s).ok, false); // une seule main
assert.ok(G.put(s, 'todo', 3).ok); assert.ok(G.take(s, 'todo', 3).ok); assert.ok(G.put(s, 'bench').ok);
const ph = s.jobs[0].phone; strip(ph, 'batterie'); G.install(ph, 'batterie', true, 'batterie'); finish(ph);
G.take(s, 'bench'); G.put(s, 'ready', 0); assert.deepEqual(G.visitor(s), { back: true, n: 0, lv: 0 }); assert.notEqual(G.visitor(s, 1, [4, 0])?.n, 0); // assis sur le banc : il ne revient pas par la porte
assert.equal(G.deliver(s, 0).ok, false); G.take(s, 'ready', 0);
assert.ok(G.deliver(s, 0).ok); assert.equal(s.money, 20); assert.equal(s.jobs.length, 0);
G.refuse(s); assert.equal(s.next, 2);
for (let k = 0; k < G.SLOTS; k++) { assert.ok(G.accept(s).ok); assert.ok(G.put(s, 'todo', k).ok); }
assert.equal(G.visitor(s), null); // étagère pleine : personne n'attend

// sauvegarde : aller-retour, abîmée, ancien format
assert.deepEqual(G.clean(JSON.parse(JSON.stringify(s))), s);
assert.deepEqual(G.clean('x'), G.fresh()); assert.equal(G.clean({ money: -5, next: 'a' }).money, 0);
const old = G.clean({ money: 20, n: 4, job: { phone: G.newPhone(G.order(4).fault), notes: [] } });
assert.equal(old.next, 5); assert.equal(old.jobs[0].place, 'bench');
assert.equal(G.buy(G.fresh(), 'pro').ok, false);
const rich = { ...G.fresh(), money: 999 }; assert.equal(G.buy(rich, 'chauffe').ok, false); rich.rep = 9; assert.ok(G.buy(rich, 'chauffe').ok); assert.ok(G.buy(rich, 'microscope').ok); assert.equal(G.level(rich), 2);
for (let k = 0; k < G.SLOTS; k++) { G.accept(rich); G.put(rich, 'todo', k); }
assert.deepEqual(G.clean(JSON.parse(JSON.stringify(rich))), rich);
const big = { ...G.fresh(), money: 9999, rep: 30, ups: ['chauffe', 'microscope'] }; for (const id of ['poste', 'portable', 'poste', 'nappes']) assert.equal(G.buy(big, id).ok, id !== 'poste' || big.ups.includes('portable')); assert.equal(G.level(big), 4);
while (G.order(big.next, 4).device !== 'pc') big.next++; G.accept(big); G.put(big, 'bench'); assert.ok(big.jobs[0].phone.ext.secteur); assert.deepEqual(G.clean(JSON.parse(JSON.stringify(big))).jobs, big.jobs); G.take(big, 'bench'); assert.equal(big.jobs[0].phone.ext.secteur, false);
// sans transport, un appareil fini reste au poste ; deux transporteurs ne prennent jamais la même course
{
  const s = { ...G.fresh(), money: 20000, rep: 40, ups: UPGRADES.map((u) => u.id), shelf: MODELS.map((m) => m.id) }, same = () => assert.deepEqual(G.clean(JSON.parse(JSON.stringify(s))), s);
  assert.ok(F.hire(s, 'maya').ok); assert.ok(F.hire(s, 'karim').ok);
  while (G.order(s.next, 1).device !== 'smart') s.next++; assert.ok(G.accept(s, 1, 'todo', 0).ok); while (G.order(s.next, 1).device !== 'smart') s.next++; assert.ok(G.accept(s, 1, 'todo', 1).ok);
  assert.ok(F.hire(s, 'transport').ok); assert.ok(F.hire(s, 'transport2').ok); F.work(s, 1); same();
  assert.notEqual(s.crew[0].job[0], s.crew[1].job[0]); assert.notEqual(s.crew[0].job[1], s.crew[1].job[1]);
  for (let t = 0; t < 30; t++) F.work(s, 1); assert.ok(s.jobs.every((j) => j.place === 'team'));
  s.crew = []; for (let t = 0; t < 200; t++) F.work(s, 1); assert.ok(s.jobs.every((j) => j.place === 'team' && F.finished(s, j))); same();
  assert.ok(G.take(s, 'team', 0).ok); assert.match(F.entrust(s, 0).why, /Déjà réparé/); assert.ok(G.put(s, 'ready', 0).ok); same();
}
// charge améliorée, deux transporteurs : un trajet n'emporte que des appareils allant dans le même sens
{
  const s = { ...G.fresh(), money: 20000, rep: 40, ups: UPGRADES.map((u) => u.id), shelf: MODELS.map((m) => m.id) };
  for (const id of ['maya', 'karim', 'transport', 'transport2']) assert.ok(F.hire(s, id).ok);
  for (let k = 0; k < 3; k++) { while (G.order(s.next, 1).device !== 'smart') s.next++; assert.ok(G.accept(s, 1, 'todo', k).ok); }
  assert.ok(F.upgrade(s, 'transport', 'know').ok); F.work(s, 1);
  const a = F.cargo(s, 'transport', false), b = F.cargo(s, 'transport2', false); assert.equal(a.length, 2); assert.ok(b.every((e) => a.every((x) => x.key !== e.key)));
  for (let t = 0; t < 200 && s.jobs.filter((j) => j.place === 'team').length < 2; t++) F.work(s, 1);
  s.team.forEach((m) => { m.left = 0.5; }); for (let t = 0; t < 300 && s.jobs.some((j) => j.place !== 'ready'); t++) { const before = s.jobs.map((j) => j.place); F.work(s, 1); s.jobs.forEach((j, i) => assert.ok(!(before[i] === 'todo' && j.place === 'ready'))); }
  assert.ok(s.jobs.every((j) => j.place === 'ready'));
}
// l'accueil prend les commandes de tous les types, à tous les niveaux d'atelier
{
  const s = { ...G.fresh(), money: 20000, rep: 60, ups: UPGRADES.map((u) => u.id) };
  assert.ok(F.hire(s, 'accueil').ok); const got = new Set();
  for (let i = 0; i < 60; i++) { got.add(G.order(s.next, 5).device); assert.equal(F.greet(s, { n: s.next, lv: 5 }).type, 'pris'); s.jobs = []; }
  assert.deepEqual([...got].sort(), ['lap', 'mont', 'pc', 'tab']);
  for (let i = 0; i < 5; i++) F.greet(s, { n: s.next, lv: 5 }); assert.equal(F.greet(s, { n: s.next, lv: 5 }).type, 'plein');
  assert.equal(F.upgrade(s, 'accueil', 'know').ok, false); const old = JSON.parse(JSON.stringify(s)); old.crew[0].know = 2; assert.equal(G.clean(old).money, s.money + 600); assert.equal(G.clean(old).crew[0].know, undefined);
}
// accueil, monteur, transport et niveaux
{
  const s = { ...G.fresh(), money: 20000, rep: 40, ups: UPGRADES.map((u) => u.id) }, same = () => assert.deepEqual(G.clean(JSON.parse(JSON.stringify(s))), s);
  assert.ok(F.hire(s, 'transport').ok); assert.ok(F.hire(s, 'accueil').ok); assert.equal(F.hire(s, 'accueil').ok, false); assert.ok(F.hire(s, 'monteur').ok); assert.ok(F.hire(s, 'maya').ok); same();
  while (G.order(s.next, 5).device !== 'mont' || G.order(s.next, 5).need !== NEEDS[0]) s.next++;
  const c = { n: s.next, lv: 5 }; // elle prend aussi les montages
  assert.equal(F.greet(s, c).type, 'pris'); assert.equal(s.jobs[0].place, 'todo'); same();
  for (let t = 0; t < 40 && s.jobs[0].place === 'todo'; t++) F.work(s, 1); assert.equal(s.jobs[0].place, 'crew'); same();
  for (let t = 0; t < 400 && s.jobs[0].place !== 'ready'; t++) F.work(s, 1); assert.equal(s.jobs[0].place, 'ready'); assert.deepEqual(G.problems(s.jobs[0].phone), []); same();
  const gold = s.money, r = F.greet(s, { ...c, back: true }); assert.equal(r.type, 'rendu'); assert.ok(r.ok && r.part > 0); assert.equal(s.money, gold + r.pay - r.cost - r.part); assert.equal(s.jobs.length, 0); same();
  s.shelf = MODELS.map((m) => m.id); while (G.order(s.next, 1).device !== 'smart') s.next++; assert.equal(F.greet(s, { n: s.next, lv: 1 }).type, 'pris');
  for (let t = 0; t < 40 && s.jobs[0].place === 'todo'; t++) F.work(s, 1); assert.equal(s.jobs[0].place, 'team');
  const slow = F.span(s.team[0], 'smart'); assert.ok(F.upgrade(s, 'maya', 'fast').ok); assert.ok(F.span(s.team[0], 'smart') < slow); same();
}
console.log('logique : ok');
