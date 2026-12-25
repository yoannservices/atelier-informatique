/* Atelier informatique : modes (titre, boutique, dialogue, établi), gestes de l'établi, caméra, sons.
   Règles dans src/logic/game.js ; boutique dans src/shop.js ; géométrie dans src/models. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { KINDS, EXT } from './data/devices.js';
import * as L from './logic/game.js';
import * as B from './logic/build.js';
import { CATALOGUES } from './data/catalogue.js';
import * as E from './logic/expo.js';
import * as F from './logic/firm.js';
import { Steady } from './logic/steady.js';
import { DeviceModel } from './models/device.js';
import { buildBench } from './models/bench.js';
import { Shop, paid, span } from './shop.js';
import { UI } from './ui/ui.js';
import { Q, save as saveQ } from '../../../assets/quality.js';

const KEY = 'atelier-informatique.v1';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage plein ou interdit */ } };
const VIEWS = [[0, 30, 18], [0, 35, 3.2], [-13, 17, 16], [13, 17, 16]];

const thanks = (r) => `Tout marche parfaitement, merci ! Voilà ${r.pay} €${r.cost ? `, dont ${r.cost} € de pièces` : ''}${r.part ? `${r.cost ? ' et' : ', dont'} ${r.part} € pour ton équipe` : ''}${r.tip ? `, dont ${r.tip} € de pourboire pour les économies` : ''}.`;
class Game {
  constructor() {
    const canvas = this.canvas = document.getElementById('gl');
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x0d1417);
    this.scene.environment = new THREE.PMREMGenerator(this.r).fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.35;
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.5, 200);
    this.ctl = new OrbitControls(this.cam, canvas); Object.assign(this.ctl, { enableDamping: true, dampingFactor: 0.14, enablePan: false, minDistance: 12, maxDistance: 95, maxPolarAngle: 1.35 });
    this.ctl.addEventListener('start', () => { this.goal = null; });
    this.save = L.clean(read(KEY)); this.opt = { vol: 0.6, sens: 1, ...read(KEY + '.opt') }; if (!(this.opt.vol >= 0 && this.opt.vol <= 1)) this.opt.vol = 0.6; if (!(this.opt.sens >= 0.3 && this.opt.sens <= 2.5)) this.opt.sens = 1;
    this.bench = buildBench(this.scene); this.ui = new UI(this); this.ray = new THREE.Raycaster(); this.ptr = new THREE.Vector2(); this.prog = {}; this.on = 'off'; this.view = 0; this.steady = new Steady(); this.shop = new Shop(this, this.scene.environment);
    this.resize(); addEventListener('resize', () => this.resize());
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => { this.mx = e.clientX; this.my = e.clientY; this.moved = true; if (this.hold?.i === 'glue' && this.press && Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > 6) this.drop(); });
    addEventListener('pointerup', (e) => this.up(e)); addEventListener('blur', () => this.drop());
    canvas.addEventListener('pointerleave', () => { this.hover = null; this.ui.tip(null); });
    addEventListener('keydown', (e) => {
      if (e.target.closest?.('select, input') && e.code !== 'Escape') return;
      const m = this.mode, k = this.shop.keys; if (m === 'boutique') { k.add(e.code); if (/Arrow|Space/.test(e.code)) e.preventDefault(); }
      if (e.repeat) return;
      if (e.code === 'Escape' || e.code === 'Tab' && (m === 'etabli' || m === 'boutique')) {
        e.preventDefault();
        if (m === 'etabli' || m === 'boutique') this.do('pause'); else if (m === 'pause') this.do(this.from); else if (m === 'parler' || m === 'ordi' || m === 'expo') this.do('boutique'); else if (m === 'choix') this.do('etabli');
      }
      if (e.code === 'KeyC' && m === 'etabli') { this.view = (this.view + 1) % VIEWS.length; this.frame(); }
      if (e.code === 'KeyE' && m === 'boutique') this.shop.use();
      if (m === 'parler' && /^(Digit|Numpad)[1-4]$/.test(e.code)) this.ui.talkEl.querySelectorAll('button')[e.code.at(-1) - 1]?.click();
    });
    addEventListener('keyup', (e) => this.shop.keys.delete(e.code));
    addEventListener('mousemove', (e) => { if (this.mode === 'boutique' && (this.locked || e.buttons & 1)) this.shop.look(...this.steady.feed(e.movementX, e.movementY, e.timeStamp)); });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === canvas, was = this.locked; this.locked = on; if (was && !on && this.mode === 'boutique') this.do('pause'); });
    window.__pauseOpen = () => this.mode === 'pause'; window.__menuOpen = () => !['etabli', 'boutique', 'parler'].includes(this.mode);
    this.do('title'); this.last_t = performance.now(); requestAnimationFrame((t) => this.loop(t));
    window.GameLoader?.ready();
  }
  resize() { this.wake(300); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.r.setSize(innerWidth, innerHeight, false); for (const c of [this.cam, this.shop.cam]) { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); } }
  /* établi : tant que ça bouge, résolution réglée par perf.js ; à l'arrêt, une seule image à pleine résolution, puis plus rien à dessiner */
  wake(ms) { this.until = Math.max(this.until || 0, performance.now() + ms); }
  paint(t, u) {
    const r = this.r, pr = Math.min(devicePixelRatio || 1, 2), eye = [...this.cam.position].map((v) => v.toFixed(2)).join(), over = JSON.stringify(u || null);
    if (eye !== this.eye) { this.eye = eye; this.wake(200); } if (this.hold) this.wake(700);
    if (over !== this.over) { this.over = over; this.due = 0; }
    if (t < this.until) { if (this.sharp) { this.sharp = false; r.setPixelRatio(pr); } this.due = 0; r.render(this.scene, this.cam); return; }
    if (t < this.due) return;
    const f = r.info.render.frame; r.render(this.scene, this.cam); if (r.info.render.frame === f) return; // image sautée par perf.js : au prochain tour
    if (this.canvas.width !== Math.floor(innerWidth * pr)) { r.setDrawingBufferSize(innerWidth, innerHeight, pr); r.render(this.scene, this.cam); }
    this.sharp = true; this.due = t + (this.spin ? 50 : 1500);
  }
  persist() { write(KEY, this.save); }
  frame() { const k = this.phone?.k || 1, z = this.phone?.kind === 'pc' ? 1.6 : 1; this.goal = { pos: new THREE.Vector3(...VIEWS[this.view]).multiplyScalar(k).add(new THREE.Vector3(0, 0, 2.4 * k * (z - 1))), at: new THREE.Vector3(0, 0, 2.4 * k * z) }; }
  get job() { return L.at(this.save, 'bench'); }
  load() { // appareil posé sur l'établi, en grand
    const j = this.job; this.order = L.orderOf(j); if (this.loaded === j && this.phone.build === (j.phone.build || undefined) && this.own === j.own) return; this.loaded = j; this.own = j.own;
    if (this.phone) this.scene.remove(this.phone.root);
    this.phone = new DeviceModel(L.modelOf(this.order), j.phone.build || undefined); this.scene.add(this.phone.root); this.phone.update(j.phone, 9); this.phone.update(j.phone, 9); this.prog = {}; this.on = 'off'; this.spin = false; this.last = null; this.hover = null;
  }
  /* l'équipe travaille tant qu'on joue, même pendant une réparation à l'établi */
  crew(dt) {
    this.desk(dt);
    const ev = F.work(this.save, dt, ['etabli', 'passage', 'choix'].includes(this.mode)); if (!ev.length) return; this.changed(); if (this.mode === 'ordi' && this.ui.tab !== 'outils') this.ui.ordi(this.save, this.ui.tab);
    for (const e of ev) { const who = F.person(e.who).name; if (e.type === 'lot') this.ui.toast(e.end ? paid(e) : `${who} a remis un appareil du contrat dans la caisse.`); else if (e.type === 'fini') this.ui.toast(`${who} a fini ${e.n === null ? 'un appareil du contrat' : `le ticket ${e.n + 1}`} : à emporter.`); else if (e.type === 'part') this.ui.toast(`${who} emporte ${e.n === null ? 'un appareil du contrat' : `le ticket ${e.n + 1}`} ${e.to === 'ready' ? 'vers l’étagère Prêts' : e.to === 'crate' ? 'vers la caisse' : 'à l’arrière-salle'}.`); else if (e.type === 'apprend') this.ui.toast(`${who} a appris : ${KINDS[e.kind].name}.`); }
  }
  /* l'accueil s'occupe du client qui attend, sauf si le joueur lui parle */
  desk(dt) {
    const m = F.member(this.save, 'accueil'), c = this.shop.client; if (!m || c?.state !== 'wait' || c.done || this.mode === 'parler') return;
    if ((c.greet = (c.greet ?? F.greetTime(m)) - dt) > 0) return;
    const r = F.greet(this.save, c), who = F.person(m.id).name;
    if (r?.type === 'plein' && !c.full) { c.full = true; this.ui.toast(`${who} ne peut rien prendre : trop d’appareils en attente. Répare ou fais répartir ceux de l’étagère.`); }
    if (!r || r.type === 'plein') { c.greet = 2; return; }
    this.shop.leave(); this.changed(); this.beep(520, 0.12);
    this.ui.toast(r.type === 'pris' ? `${who} a pris le ticket ${r.n + 1} : il est sur l’étagère À réparer.` : `${who} a rendu un appareil : ${r.pay - r.cost - r.part} € gagnés.`);
  }
  changed() { this.persist(); this.shop.sync(); this.ui.shopHud(); }
  lock() { if (this.locked) return; const c = this.canvas, ask = (o) => { try { return Promise.resolve(c.requestPointerLock(o)); } catch (e) { return Promise.reject(e); } }; ask({ unadjustedMovement: true }).catch((e) => (e?.name === 'NotSupportedError' ? ask() : null)).catch(() => {}); } // mouvement brut, sans les recentrages de Windows ; refusé : on regarde en glissant
  unlock() { if (document.pointerLockElement) { this.locked = false; document.exitPointerLock(); } }
  fade(fn) { const f = document.getElementById('fade'); f.classList.add('on'); setTimeout(() => { fn(); f.classList.remove('on'); }, 230); }
  beep(f = 420, d = 0.05, type = 'triangle', g = 0.12) {
    try { this.ac ||= new AudioContext(); const t = this.ac.currentTime, o = this.ac.createOscillator(), v = this.ac.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(g * this.opt.vol, t); v.gain.exponentialRampToValueAtTime(1e-4, t + d); o.connect(v).connect(this.ac.destination); o.start(t); o.stop(t + d); } catch { /* pas de son */ }
  }
  cfg(slot, id) {
    if (this.mode === 'expo') { const r = E.price(this.shown, id); this.ui.pace(this.shown, r.why); return; }
    if (this.mode === 'choix' && ['name', 'color', 'rgb'].includes(slot)) { this.look[slot] = id; return; }
    if (this.mode !== 'choix' || !B.item(slot, id, this.job.phone.kind)) return; this.draft[slot] = id; this.sure = false; this.ui.bilan(this.order, this.draft); }
  set(k, v) {
    if (k === 'vol' || k === 'sens') { this.opt[k] = +v; write(KEY + '.opt', this.opt); return; }
    Q[k] = k === 'shadows' ? v === '1' : v; saveQ(); this.wake(600); dispatchEvent(new CustomEvent('gamesettings', { detail: { ...Q } }));
  }

  /* boutons de l'interface */
  do(a, x) {
    this.wake(1300);
    const s = this.save, ph = this.job?.phone, c = this.shop.client;
    if (a === 'title') { this.drop(); this.unlock(); this.mode = 'title'; this.shop.sync(); this.ui.title(); }
    else if (a === 'boutique') { const from = this.mode; if (c?.done) { c.done = false; this.shop.leave(); } for (const q of this.shop.sitters) if (q?.done) { q.done = false; this.shop.leave(q); } this.drop(); const go = () => { this.mode = 'boutique'; this.shop.keys.clear(); this.ui.close(); this.changed(); this.canvas.focus(); }; if (from === 'etabli') { this.mode = 'passage'; this.hover = null; this.ui.tip(null); this.fade(go); } else go(); this.lock(); }
    else if (a === 'parler') this.talk();
    else if (a === 'details') this.ui.talk(c.order.client, c.order.kind === 'flou' ? 'Honnêtement, je n’y connais rien. Hier tout marchait, et puis plus rien de normal.' : L.line(c.order.fault, 'says', c.order.device), [...this.take(c), ['refuser', 'Refuser']]);
    else if (a === 'patienter') { const r = L.accept(s, c.lv); if (!r.ok) { this.ui.toast(r.why); return; } this.beep(520, 0.12); this.shop.stay(); this.do('boutique'); this.ui.toast(`${c.order.client} t’attend 2 minutes sur le banc.`); }
    else if (a === 'assis') this.seated(+x);
    else if (a === 'prendre') { const r = L.accept(s, c.lv); if (!r.ok) { this.ui.toast(r.why); return; } this.beep(520, 0.12); this.shop.leave(); this.do('boutique'); this.ui.toast(`Ticket ${s.next}. Range-le sur l’étagère.`); }
    else if (a === 'refuser') { L.refuse(s); this.shop.leave(); this.do('boutique'); }
    else if (a === 'plus-tard') { c.done = false; this.shop.leave(); this.do('boutique'); }
    else if (a === 'ordi') { this.unlock(); this.mode = 'ordi'; this.ui.ordi(s, x || 'outils'); }
    else if (a === 'ameliorer') { const [id, stat] = x.split('.'), r = F.upgrade(s, id, stat); if (!r.ok) this.ui.toast(r.why); else { this.beep(880, 0.15); this.persist(); } this.ui.ordi(s, this.ui.tab); }
    else if (a === 'signer' || a === 'embaucher') { const r = a === 'signer' ? F.sign(s, +x) : F.hire(s, x); if (!r.ok) this.ui.toast(r.why); else { this.beep(880, 0.15); this.changed(); this.ui.toast(a === 'signer' ? 'Contrat signé : la caisse est dans l’arrière-salle.' : 'Bienvenue dans la boutique !'); } this.ui.ordi(s, this.ui.tab); }
    else if (a === 'etabli') { const go = () => { this.mode = 'etabli'; this.load(); this.bench.shelf(s.shelf); this.bench.setup(s.ups, this.phone.kind, this.phone.dish); this.ui.close(); this.ui.refresh(); this.canvas.focus(); }; this.unlock(); if (this.mode === 'pause' || this.mode === 'choix') go(); else { this.mode = 'passage'; this.ui.aim(null); this.fade(() => { go(); this.frame(); this.cam.position.set(0, 44, 30); }); } }
    else if (a === 'choix') { this.drop(); this.mode = 'choix'; this.hover = null; this.sure = false; this.look = { ...this.order.own }; this.draft = { ...(ph.build || Object.fromEntries(Object.entries(CATALOGUES[ph.kind]).map(([k, c]) => [k, c.list[0].id]))) }; this.ui.choix(ph, this.order, this.draft); }
    else if (a === 'commander') { const had = ph.build, r = this.order.own ? E.commission(s, this.job, this.draft, this.look) : L.compose(ph, this.order, this.draft); if (!r.ok) { this.ui.toast(r.why); return; } this.beep(880, 0.15); this.persist(); this.do('etabli'); this.ui.toast(had && this.order.own ? 'C’est changé.' : 'Pièces livrées. Suis le contour vert.'); }
    else if (a === 'creer') { const r = E.create(s, x); if (!r.ok) { this.ui.toast(r.why); return; } this.beep(520, 0.12); this.persist(); if (this.job?.own && this.job.n === E.OWN + s.made - 1) this.do('etabli'); else { this.do('boutique'); this.ui.toast('L’établi est pris : ta création est dans tes mains.'); } }
    else if (a === 'demonter') { if (!this.sure) { this.sure = true; this.ui.bilan(this.order, this.draft); return; } E.scrap(s, this.job); this.scene.remove(this.phone.root); this.phone = this.loaded = null; this.beep(180, 0.2); this.do('boutique'); }
    else if (a === 'expo') { this.unlock(); this.shop.keys.clear(); this.shown = L.at(s, 'expo', +x); this.mode = 'expo'; this.ui.expo(this.shown); }
    else if (a === 'vendable') { this.shown.sale = !this.shown.sale; this.changed(); this.ui.expo(this.shown); }
    else if (a === 'retirer') { const r = L.take(s, 'expo', this.shown.slot); if (!r.ok) this.ui.toast(r.why); this.do('boutique'); }
    else if (a === 'vendre') { const r = E.sell(s, c.n, c.price); if (!r.ok) { this.ui.toast(r.why); return this.do('plus-tard'); } c.done = true; this.beep(660, 0.25); this.changed(); this.ui.talk(c.order.client, `Merci, j’en prendrai soin ! Voilà ${c.price} €.`, [['plus-tard', r.gain < 0 ? `Au revoir (perte : ${-r.gain} €)` : `Au revoir (bénéfice : ${r.gain} €)`]]); }
    else if (a === 'emporter') { this.drop(); const r = L.take(s, 'bench'); if (!r.ok) this.ui.toast('Tes mains sont prises.'); else this.do('boutique'); }
    else if (a === 'pause') { this.drop(); if (this.mode !== 'pause') this.from = this.mode; this.mode = 'pause'; this.unlock(); this.shop.keys.clear(); this.ui.pause(this.from); }
    else if (a === 'neuf') { if (!this.ui.sure) { this.ui.title(true); return; } this.save = L.clean(null); this.persist(); location.reload(); }
    else if (a === 'recharger') { this.persist(); location.reload(); }
    else if (a === 'reglages') this.ui.settings(x, this.opt);
    else if (a === 'acheter') { const r = L.buy(s, x); if (!r.ok) this.ui.toast(r.why); else { this.beep(880, 0.15); this.persist(); } this.ui.ordi(s); }
    else if (a === 'test') { const r = L.tests(ph, s.ups).includes(x) ? L.runTest(ph, x) : { ok: false }; if (r.ok) { L.learn(this.job, x); this.persist(); this.show(L.TESTS[x].name, r.text, L.quick(ph).includes(x)); } }
    else if (a === 'banc') { for (const k of L.quick(ph)) L.learn(this.job, k); this.persist(); this.show('Banc de test', L.quick(ph).map((k) => L.TESTS[k].run(ph)).join('<br>'), true); }
    else if (a === 'soft') { const r = L.software(ph, x); this.show('Système', r.ok ? r.text : r.why, true); this.persist(); }
    else if (a === 'nettoyer') { const r = L.scrub(ph); if (!r.ok) this.ui.toast(r.why); else { this.on = 'off'; this.spin = false; this.show('Nettoyage', r.text); this.persist(); } }
    else if (a === 'poser' || a === 'neuve') this.act(L.install(ph, x, a === 'neuve', this.order.fault, s.ups), 240);
  }
  /* façons d'accepter : le banc a deux places */
  take(c) { return [['prendre', `Le prendre, ${c.order.pay} €`], ...(!this.shop.sitters.includes(null) ? [] : [['patienter', 'Attendez ici, 2 min']])]; }
  /* client assis sur le banc : on lui rend l'appareil, il paie et s'en va */
  seated(i) {
    const c = this.shop.sitters[i], s = this.save; if (c?.state !== 'sit') return;
    this.mode = 'parler'; this.unlock(); this.shop.keys.clear(); const r = L.deliver(s, c.n);
    if (r.ok) { c.done = true; this.beep(660, 0.25); this.ui.talk(c.order.client, thanks(r), [['boutique', 'Au revoir']]); this.changed(); }
    else if (r.bad) { this.beep(180, 0.25); this.ui.talk(c.order.client, `Il y a encore un souci : ${r.bad.join(', ').toLowerCase()}. Je reste assis encore un peu.`, [['boutique', 'Je m’en occupe']]); this.changed(); }
    else this.ui.talk(c.order.client, `Je peux attendre encore ${span(c.left)}. Après, je repasserai.`, [['boutique', 'J’y retourne']]);
  }
  talk() { // au comptoir : dépôt, ou retour du propriétaire
    const c = this.shop.client, s = this.save; if (c?.state !== 'wait') return;
    this.mode = 'parler'; this.unlock(); this.shop.keys.clear();
    if (c.buy) return this.ui.talk(c.order.client, `« ${c.order.says} »`, [['vendre', `Vendre, ${c.price} €`], ['plus-tard', 'Le garder']]);
    if (!c.back) return this.ui.talk(c.order.client, `« ${c.order.says} »`, c.order.need ? [['prendre', `Accepter, ${c.order.pay} € de main-d’œuvre`], ['refuser', 'Refuser']] : [...this.take(c), ['details', 'Que s’est-il passé ?'], ['refuser', 'Refuser']]);
    const r = L.deliver(s, c.n); c.done = r.ok || !!r.bad; const bye = [['plus-tard', 'Au revoir']];
    if (r.ok) { this.beep(660, 0.25); this.ui.talk(c.order.client, thanks(r), bye); this.changed(); }
    else if (r.bad) { this.beep(180, 0.25); this.ui.talk(c.order.client, `Il y a encore un souci : ${r.bad.join(', ').toLowerCase()}. Je repasserai, prenez votre temps.`, [['plus-tard', 'Je m’en occupe']]); this.changed(); }
    else this.ui.talk(c.order.client, `Je viens chercher ma réparation, ticket ${c.n + 1}.`, [['boutique', 'Je vais le chercher'], ['plus-tard', 'Repassez plus tard']]);
  }
  show(name, text, boot) {
    const ph = this.job.phone; this.last = { name, text }; this.beep(1200, 0.06, 'sine');
    if (boot) { this.on = L.screen(ph); this.spin = L.powered(ph) && ph.parts.radiateur?.in !== false; }
    this.ui.refresh();
  }
  /* résultat d'un geste : un changement de matériel éteint le téléphone */
  act(r, f) { this.wake(1300); if (!r.ok) { this.ui.toast(r.why); this.beep(150, 0.12); return; } this.beep(f); this.on = 'off'; this.spin = false; this.moved = true; this.persist(); this.ui.refresh(); }

  /* souris */
  pick(x, y) {
    if (!this.phone) return null;
    this.ptr.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); this.ray.setFromCamera(this.ptr, this.cam);
    const u = this.ray.intersectObject(this.phone.root, true).find((h) => h.object.visible)?.object.userData; if (!u) return null;
    if (u.ext) return u; if (this.job.phone.build === null) return null; if (u.paste) { const P = this.job.phone.parts; return P.cpu && !P.cpu.in ? { part: 'cpu' } : P.radiateur.in ? null : u; }
    const id = u.part || u.plug || u.screw; if (!id) return null;
    return this.job.phone.parts[id].in ? u : { part: id };
  }
  label(u) {
    const ph = this.job.phone, dose = this.hold?.i === 'dose' && this.hold.p;
    if (u.ext) return `${EXT[u.ext]} : ${ph.ext[u.ext] ? 'débrancher' : 'brancher'}`;
    if (dose) return dose < L.DOSE[0] ? 'Pâte : encore un peu' : dose <= L.DOSE[1] ? 'Pâte : bonne dose, relâche' : 'Pâte : trop, ça va déborder';
    if (u.paste) return { ok: 'Pâte neuve : pose le radiateur', non: 'Maintenir : déposer la pâte', peu: 'Pas assez de pâte. Maintenir : en remettre', trop: 'Trop de pâte. Clic : essuyer', sec: 'Pâte sèche. Clic : essuyer' }[ph.paste];
    const id = u.part || u.plug || u.screw, s = this.job.phone.parts[id], D = L.defs(this.job.phone)[id], n = D.name;
    if (u.screw) return s.screws[u.i] ? 'Maintenir : dévisser' : 'Maintenir : visser';
    if (u.plug) return `${KINDS[this.job.phone.kind].lien ? 'Câble' : 'Nappe'}, ${n.toLowerCase()} : ${s.plug ? 'débrancher' : 'brancher'}`;
    if (D.glue && s.in) return s.glue ? `Maintenir : chauffer la colle` : 'Clic : ôter. Maintenir : recoller';
    return s.in ? n : `${n} : ${ph.build ? 'poser' : 'remettre'}`;
  }
  down(e) {
    if (this.mode === 'boutique' && !e.button) { if (!this.locked) this.lock(); this.shop.use(); return; }
    if (this.mode !== 'etabli' || e.button) return;
    const u = this.pick(e.clientX, e.clientY); this.press = { x: e.clientX, y: e.clientY, u };
    const g = u?.part && this.job.phone.parts[u.part];
    if (g?.in && L.defs(this.job.phone)[u.part].glue) { this.hold = { id: u.part, i: 'glue', on: !g.glue, p: this.prog[u.part + 'glue'] || 0, t: performance.now() }; return; }
    if (u?.paste && ['non', 'peu'].includes(this.job.phone.paste)) { this.press = null; this.ctl.enabled = false; this.hold = { id: 'pate', i: 'dose', p: this.job.phone.paste === 'peu' ? 0.25 : 0 }; return; }
    if (!u?.screw) return;
    const id = u.screw, ph = this.job.phone, on = !ph.parts[id].screws[u.i], can = L.open(ph, id);
    if (!can) return;
    this.press = null; this.ctl.enabled = false;
    if (this.save.ups.includes('pro')) { L.defs(ph)[id].screws.forEach((_, i) => { L.screw(ph, id, i, on); delete this.prog[id + i]; }); this.act({ ok: true }, 520); return; }
    this.hold = { id, i: u.i, on, p: this.prog[id + u.i] || 0 };
  }
  up(e) {
    const h = this.hold; if (h?.i === 'glue') { this.drop(); if (!h.on || performance.now() - h.t > 250) { this.press = null; return; } delete this.prog[h.id + 'glue']; }
    this.drop(); const p = this.press; this.press = null;
    if (!p?.u || this.mode !== 'etabli' || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) return;
    const ph = this.job.phone, u = p.u;
    if (u.ext) this.act(L.wire(ph, u.ext, !ph.ext[u.ext]), 620);
    else if (u.paste) { if (['sec', 'trop'].includes(ph.paste)) this.act(L.wipe(ph), 380); }
    else if (u.plug) this.act(L.plug(ph, u.plug, !ph.parts[u.plug].plug), 700);
    else if (u.part) { if (ph.parts[u.part].in) this.act(L.remove(ph, u.part), 320); else this.do('poser', u.part); }
  }
  drop() { this.ctl.enabled = true; const h = this.hold; if (h?.i === 'dose') { this.hold = null; this.act(L.spread(this.job.phone, h.p), 460); return; } if (h) { this.prog[this.hold.id + this.hold.i] = this.hold.p; this.hold = null; } }

  held() { const h = this.hold; return h && (h.i === 'dose' ? { paste: true } : h.i === 'glue' ? { part: h.id } : { screw: h.id, i: h.i }); }
  loop(t) {
    requestAnimationFrame((n) => this.loop(n));
    const real = Math.min(0.25, (t - this.last_t) / 1000), dt = Math.min(0.05, real); this.last_t = t;
    if (this.mode !== 'title' && this.mode !== 'pause') this.crew(real);
    if (this.hold) {
      const h = this.hold; const glue = h.i === 'glue', dose = h.i === 'dose'; h.p += real / (dose ? 2.4 : glue ? 1.6 : this.save.ups.includes('visseuse') ? 0.2 : 0.6);
      if ((this.tick = (this.tick || 0) + dt) > 0.09) { this.tick = 0; this.beep(glue ? 90 + h.p * 40 : 260 + h.p * 160, 0.03, glue ? 'sawtooth' : 'square', 0.03); }
      if (dose && h.p >= (this.save.ups.includes('dosette') ? 0.5 : 1)) this.drop();
      else if (h.p >= 1) { this.hold = null; delete this.prog[h.id + h.i]; if (glue) this.press = null; this.act(glue ? L.glue(this.job.phone, h.id, h.on) : L.screw(this.job.phone, h.id, h.i, h.on), 540); }
    }
    if (this.mode === 'etabli') {
      if (this.moved || this.hold) { this.moved = false; if (!this.hold) this.hover = this.pick(this.mx, this.my); }
      const u = this.held() || this.hover;
      this.ui.tip(u && this.label(u), this.mx, this.my, this.hold?.p); this.canvas.style.cursor = u ? 'pointer' : 'grab';
    }
    if (this.mode === 'boutique') this.ui.aim(this.shop.label(this.shop.aim()));
    const bench = this.mode === 'etabli' || this.mode === 'choix' || this.mode === 'pause' && this.from === 'etabli';
    this.shop.update(dt, this.mode === 'boutique');
    if (this.mode === 'title') { this.shop.cam.position.set(-4.6, 1.7, 10.2); this.shop.cam.rotation.set(0.03, -0.12, 0); }
    if (bench && this.job) {
      if (this.goal) { const k = 1 - Math.exp(-dt * 5); this.cam.position.lerp(this.goal.pos, k); this.ctl.target.lerp(this.goal.at, k); if (this.cam.position.distanceTo(this.goal.pos) < 0.05) this.goal = null; }
      this.ctl.update();
      const u = this.held() || this.hover;
      this.phone.mark(L.guide(this.job.phone, this.job.hint), this.mode === 'etabli' ? u : null); this.phone.update(this.job.phone, dt, this.hold, this.spin);
      if (this.phone.kind === 'pc') this.bench.screen(this.job.phone.ext.ecran ? this.on : 'off', L.modelOf(this.order).name.split(' ')[0], this.on === 'err' ? L.boot(this.job.phone) : '');
      this.bench.tool(dt, typeof this.hold?.i === 'number' && this.phone.screws[this.hold.id][this.hold.i], this.hold?.i === 'glue' && !this.hold.on, t / 1000);
      this.paint(t, u);
    } else { if (this.sharp) { this.sharp = false; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); } this.r.render(this.shop.scene, this.shop.cam); }
  }
}
new Game();
