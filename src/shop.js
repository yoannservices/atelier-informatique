/* La boutique jouée à la première personne : marche, visée, clients qui entrent, attendent et repartent. */
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { loadGLB, fitGLB } from '../../../assets/glb.js';
import { buildShop, mini, exhibit, crateBox, staffDesk, trolley, CRATE, DESKS, WALLS, DOOR, BACK, SPOT, SEAT } from './models/shop.js';
import { KINDS } from './data/devices.js';
import * as L from './logic/game.js';
import * as F from './logic/firm.js';
import * as E from './logic/expo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const span = (t) => { const s = Math.ceil(t); return s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s} s`; };
export const STAY = 120; // secondes d'attente sur le banc
const HOME = { accueil: [1.25, -0.08, 0], transport: [-2.85, -1.4, Math.PI / 2], transport2: [-2.85, -2.5, Math.PI / 2] }, LOOK = { accueil: 4, monteur: 31, transport: 8, transport2: 17 };
/* où le transporteur s'arrête, et son chemin : d'une salle à l'autre, toujours par la porte */
const STOP = { todo: [-2.9, -2.9], ready: [-2.9, -1.4], bench: [0.7, -3.2], crate: [CRATE.x + 0.85, CRATE.z], monteur: [DESKS[2].x - 0.75, DESKS[2].z] }, DOORS = [[BACK.x, -3.95], [BACK.x, -5.2]];
const stopAt = (k) => STOP[k] || [DESKS[k].x - 0.75, DESKS[k].z], AISLE = -6.7, deep = (p) => p[1] < AISLE - 0.05, byBench = (p) => p[0] > -1.5 && p[1] < -3 && p[1] > BACK.z; // allée du fond : on contourne le bureau du monteur ; devant l'établi : on contourne son coin
const route = (a, b) => { const A = a[1] < BACK.z, B = b[1] < BACK.z, via = [...(deep(a) ? [[a[0], AISLE]] : []), ...(byBench(a) && !byBench(b) ? [[-1.5, -3.2]] : []), ...(A === B ? [] : A ? [DOORS[1], DOORS[0]] : DOORS), ...(byBench(b) && !byBench(a) ? [[-1.5, -3.2]] : []), ...(deep(b) ? [[b[0], AISLE]] : [])]; return [...via, b]; };
const lengths = (p) => p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
const EYE = 1.66, SPEED = 2.6, REACH = 2.3;
/* tenues : [teinte des vêtements et cheveux, clarté, peau] appliquées à l'atlas du personnage */
const LOOKS = [[0.02, 1.1, 1], [0.12, 1, 0.62], [0.33, 0.9, 0.95], [0.55, 1.5, 0.45], [0.78, 1.1, 0.85], [0.62, 0.6, 0.7]];

function dress(img, [hue, light, skin]) { // visage sobre à la place du maquillage d'origine, habits et cheveux recolorés, teint
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 512, 512);
  // le visage occupe le coin haut gauche de l'atlas, tête en bas : on efface les peintures blanches et le noir des yeux
  const f = x.getImageData(0, 0, 192, 206), q = f.data;
  for (let i = 0; i < q.length; i += 4) { const y = (i / 4 / 192) | 0, X = (i / 4) % 192, w = q[i + 2] > 195, eye = y > 66 && y < 104 && X > 58 && X < 148 && q[i] < 215; if (w && q[i] > 225 || eye) { q[i] = 238; q[i + 1] = 203; q[i + 2] = 172; } }
  x.putImageData(f, 0, 0);
  for (const ex of [87, 126]) for (const [c2, rx, ry] of [['#f4efe8', 10, 5.5], ['#5b3d28', 5, 5], ['#15100c', 2.4, 2.4]]) { x.fillStyle = c2; x.beginPath(); x.ellipse(ex, 83, rx, ry, 0, 0, 7); x.fill(); }
  x.strokeStyle = '#4a3222'; x.lineWidth = 2.5; for (const ex of [87, 126]) { x.beginPath(); x.moveTo(ex - 11, 94); x.quadraticCurveTo(ex, 98, ex + 11, 94); x.stroke(); }
  const d = x.getImageData(0, 0, 512, 512), p = d.data, col = new THREE.Color(), hsl = {};
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2];
    const px = (i / 4) % 512, py = (i / 4 / 512) | 0;
    if (Math.min(r, g, b) > 170 && !(px < 192 && py < 206)) { col.setHSL(hue, 0.22, 0.3 * light); p[i] = col.r * 255; p[i + 1] = col.g * 255; p[i + 2] = col.b * 255; } // motifs blancs des habits
    else if (b > r + 12) { col.setRGB(r / 255, g / 255, b / 255).getHSL(hsl); col.setHSL(hue, hsl.s * 0.35, Math.min(0.85, hsl.l * light + 0.04)); p[i] = col.r * 255; p[i + 1] = col.g * 255; p[i + 2] = col.b * 255; }
    else if (r > b + 25) { p[i] = r * skin; p[i + 1] = g * skin * 0.98; p[i + 2] = b * skin * 0.95; }
  }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t;
}

/* les pointes de cheveux au-dessus du crâne sont rabattues plus ou moins : trois coiffures pour un même modèle */
function comb(geo, keep) {
  const g = geo.clone(), p = g.attributes.position, b = new THREE.Box3().setFromBufferAttribute(p), H = b.max.y - b.min.y, top = b.max.y - H * 0.165, back = b.min.z + (b.max.z - b.min.z) * 0.24;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); if (y > top) p.setY(i, top + (y - top) * keep); if (z < back && y > b.max.y - H * 0.36) p.setZ(i, back + (z - back) * keep); }
  g.computeVertexNormals(); return g;
}

/* phrase de paie d'un appareil de contrat */
export const paid = (r) => (r.end ? `Contrat terminé pour ${r.end.firm} : prime de ${r.end.bonus} €, réputation +3.` : `Appareil du contrat payé : ${r.pay - r.cost - r.part} € gagnés.`);

export class Shop {
  constructor(game, env) {
    this.g = game; this.scene = new THREE.Scene(); this.scene.environment = env; this.scene.environmentIntensity = 0.3;
    this.cam = new THREE.PerspectiveCamera(66, 1, 0.05, 120); this.cam.rotation.order = 'YXZ'; this.scene.add(this.cam);
    this.w = buildShop(this.scene); this.pos = V(0.3, 0, -1.3); this.yaw = Math.PI; this.pitch = -0.12; this.keys = new Set();
    this.phones = new Map(); this.hits = []; this.ray = new THREE.Raycaster(); this.ray.far = REACH; this.wait = 1.5; this.bob = 0; this.since = 0;
    const hit = (id, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); o.visible = false; o.position.set(x, y, z); o.userData.hit = id; o.updateMatrixWorld(); this.scene.add(o); o.updateWorldMatrix(true, false); this.hits.push(o); return o; };
    this.sitters = SEAT.at.map((z, i) => (hit(`sitter:${i}`, 0.8, 1.35, 0.66, SEAT.x - 0.1, 0.68, z), null)); this.body = hit('client', 0.7, 1.8, 0.7, SPOT.x, 0.9, SPOT.z); hit('bench', 1.7, 0.75, 0.8, 0.7, 1.15, -4.05); hit('pc', 0.75, 0.6, 0.6, -1.35, 1.25, 0.6);
    for (const p of ['todo', 'ready']) this.w.slots[p].forEach((s, i) => hit(`${p}:${i}`, 0.46, 0.46, 0.54, s.x, s.y + 0.22, s.z));
    this.w.slots.expo.forEach((s, i) => hit(`expo:${i}`, 0.8, 0.62, 0.5, s.x, s.y + 0.26, s.z));
    hit('crate', 0.9, 0.8, 0.7, CRATE.x, 0.4, CRATE.z); DESKS.forEach((d, i) => hit(`team:${i}`, 1.2, 1.8, 1.2, d.x + 0.2, 0.9, d.z)); this.staff = []; this.hands = {}; hit('monteur', 1.2, 1.8, 1.2, DESKS[2].x + 0.2, 0.9, DESKS[2].z);
    loadGLB(new URL('../../../assets/models/stylized_low_poly_animated_character.glb', import.meta.url).href).then((m) => { this.person = m; this.sync(); }).catch(() => this.g.ui.toast('Le modèle des clients n’a pas pu être chargé.'));
    loadGLB(new URL('../../../assets/models/npc/car-hatchback.glb', import.meta.url).href).then((m) => { const c = fitGLB(m, 4.1, Math.PI / 2); c.position.set(-10.5, -0.12, 8); this.scene.add(c); }).catch(() => {});
  }
  /* ---------- clients ---------- */
  /* personnage n : taille, coiffure et tenue propres */
  human(n) {
    const root = clone(this.person), k = n % LOOKS.length;
    root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(root), s = (1.8 + ((n * 7) % 5) * 0.04) / (bb.max.y - bb.min.y), c = bb.getCenter(V());
    const wrap = new THREE.Group(), grp = new THREE.Group(); wrap.add(root); wrap.scale.setScalar(s); wrap.position.set(-c.x * s, -bb.min.y * s, -c.z * s); grp.add(wrap);
    this.looks ||= {}; 
    root.traverse((m) => { if (!m.isMesh) return; m.castShadow = true; m.frustumCulled = false; const cut = n % 3; if (cut) m.geometry = (this.cuts ||= {})[cut + m.name] ||= comb(m.geometry, cut === 1 ? 0.28 : 0.6); m.material = m.material.clone(); m.material.userData.noLod = true; m.material.map = this.looks[k] ||= dress(m.material.map.image, LOOKS[k]); m.material.emissiveMap = null; m.material.emissive?.set(0); });
    const mixer = new THREE.AnimationMixer(root), act = (clip) => { const a = mixer.clipAction(this.person.animations.find((x) => x.name === clip)); a.play(); return a; };
    return { grp, mixer, act };
  }
  spawn(v) {
    const { grp, mixer, act } = this.human(v.buy ? Math.floor(Math.random() * 999) : v.n), sold = v.buy && this.g.save.jobs.find((j) => j.n === v.n), o = sold ? E.wish(sold, v.price, Math.random) : L.order(v.n, v.lv);
    const side = v.n % 2 ? 1 : -1; grp.position.set(side * 10, 0, 5.3); this.scene.add(grp);
    this.client = { ...v, order: o, grp, mixer, idle: act('Idle'), walk: act('Walk'), side, path: [...(sold ? [[Math.min(0.7, this.w.slots.expo[sold.slot].x), 4.55, 2.5]] : []), [DOOR.x, 5], [DOOR.x, 2.6], [SPOT.x, SPOT.z]], state: 'come', w: 1 }; this.client.walk.timeScale = 1.35; // pas calés sur 1,7 m/s
    if (!v.back && !v.buy) { const h = this.mini(v); h.position.set(SPOT.x, 1.045, 0.72); if (KINDS[this.client.order.device].ext) { h.position.set(SPOT.x + 0.3, 1.03, 0.55); h.rotation.y = Math.PI; } else h.rotation.x = -Math.PI / 2; h.visible = false; this.client.phone = h; }
  }
  mini(j) { const o = L.orderOf(j), b = j.phone?.build, m = j.place === 'expo' ? exhibit(L.modelOf(o), b, j.sale ? `${j.price} €` : 'Exposé') : mini(L.modelOf(o), o.own ? undefined : o.unit ?? j.n, b); this.scene.add(m); return m; }
  /* le client du comptoir va s'asseoir ; le comptoir se libère pour le suivant */
  stay() { const c = this.client, i = this.sitters.indexOf(null); if (i < 0) return; c.seat = i; c.z = SEAT.at[i]; if (c.phone) this.scene.remove(c.phone); c.state = 'sit'; c.left = STAY; c.sit = 0; c.path = [[1.6, 1.9], [SEAT.x - 0.55, c.z]]; this.sitters[i] = c; this.client = null; this.wait = 6; }
  stepSitter(c, dt) {
    const j = this.g.save.jobs.find((x) => x.n === c.n), seat = c.state === 'sit' && !c.path.length;
    c.sit = Math.max(0, Math.min(1, c.sit + (seat ? dt : -dt) * 1.6));
    if (c.state === 'sit' && !c.done) {
      if (seat && ['boutique', 'etabli'].includes(this.g.mode)) c.left = Math.max(0, c.left - dt);
      const near = j?.place === 'hand' && !L.problems(j.phone).length; // réparé et en main : il ne part pas sous ton nez
      if (!j || c.left <= 0 && !near) { this.leave(c); if (j) this.g.ui.toast(`${c.order.client} ne peut plus attendre et repassera.`); this.g.ui.shopHud(); if (this.g.mode === 'etabli') this.g.ui.refresh(); }
      this.g.ui.left(c);
    }
    if (seat || c.sit) this.pose(c, dt); else if (c.grp.position.y = 0, !this.walk(c, dt) && c.state === 'leave') { this.scene.remove(c.grp); c.mixer.stopAllAction(); this.sitters[c.seat] = null; }
  }
  /* assis : les os des jambes et des bras visent une direction, mélangée avec la pose debout */
  pose(c, dt) {
    const k = c.sit * c.sit * (3 - 2 * c.sit), g = c.grp; c.w *= Math.exp(-dt * 8); c.walk.setEffectiveWeight(c.w); c.idle.setEffectiveWeight(1 - c.w); c.mixer.update(dt);
    const a = -Math.PI / 2 - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 8));
    if (!c.bones) { c.bones = {}; g.traverse((o) => { const m = /^mixamorig(Hips|(?:Left|Right)(?:UpLeg|Leg|Foot|Arm|ForeArm|Hand))_/.exec(o.name); if (m) c.bones[m[1]] = o; }); g.updateMatrixWorld(true); c.hip = c.bones.LeftUpLeg.getWorldPosition(V()).y - g.position.y; }
    g.position.set(SEAT.x - 0.55 * (1 - k), k * (SEAT.y + 0.1 - c.hip), c.z); g.updateMatrixWorld(true);
    const q = new THREE.Quaternion(), w = new THREE.Quaternion(), aimAt = (bone, child, x, y, z) => { const o = c.bones[bone], from = c.bones[child].getWorldPosition(V()).sub(o.getWorldPosition(V())).normalize(); q.setFromUnitVectors(from, V(x, y, z).normalize().transformDirection(g.matrixWorld)); o.getWorldQuaternion(w).premultiply(q); q.copy(o.parent.getWorldQuaternion(q)).invert().multiply(w); o.quaternion.slerp(q, k); o.updateMatrixWorld(true); };
    for (const [s, e] of [['Left', 1], ['Right', -1]]) { aimAt(s + 'UpLeg', s + 'Leg', e * 0.12, -0.08, 1); aimAt(s + 'Leg', s + 'Foot', 0, -1, 0.05); aimAt(s + 'Arm', s + 'ForeArm', e * 0.22, -1, 0.25); aimAt(s + 'ForeArm', s + 'Hand', e * -0.12, -0.35, 1); }
  }
  leave(c = this.client) { if (!c) return; if (c.phone) this.scene.remove(c.phone); c.state = 'leave'; c.path = [c.z ? [2.55, c.z] : [1.6, 2.1], [DOOR.x, 2.8], [DOOR.x, 5], [-c.side * 11, 5.3]]; }
  stepClient(dt) {
    for (const c of this.sitters) if (c) this.stepSitter(c, dt);
    const c = this.client; this.since += dt;
    if (!c) { if (this.person && this.g.mode !== 'title' && (this.wait -= dt) <= 0) { const draw = this.since > 8; if (draw) this.since = 0; const v = L.visitor(this.g.save, draw ? Math.random() : 1, this.sitters.filter((x) => x?.state === 'sit').map((x) => x.n)); if (v) this.spawn(v); else this.wait = 2; } return; }
    if (this.walk(c, dt)) return;
    if (c.state === 'come') { c.state = 'wait'; if (c.phone) c.phone.visible = true; this.g.beep(880, 0.18, 'sine'); this.g.beep(1175, 0.3, 'sine'); this.g.ui.shopHud(); if (this.g.mode === 'etabli') this.g.ui.toast(c.buy ? 'Un acheteur attend au comptoir.' : 'Un client attend au comptoir.'); }
    else if (c.state === 'leave') { this.scene.remove(c.grp); c.mixer.stopAllAction(); this.client = null; this.wait = 1 + Math.random(); return; }
  }
  /* avance sur son chemin ; faux quand il est arrivé */
  walk(c, dt) {
    const p = c.grp.position, t = c.path[0]; let moving = 0, face = null;
    if (t) {
      const dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz), st = Math.min(d, 1.7 * dt); moving = 1;
      if (d < 0.05 && t[2] > 0) { t[2] -= dt; moving = 0; face = Math.PI; } else if (d < 0.05) c.path.shift(); else { p.x += (dx / d) * st; p.z += (dz / d) * st; face = Math.atan2(dx, dz); }
    }
    if (c.state === 'wait') face = Math.PI;
    if (face !== null) { let a = face - c.grp.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); c.grp.rotation.y += a * (1 - Math.exp(-dt * 8)); }
    c.w += (moving - c.w) * (1 - Math.exp(-dt * 8)); c.walk.setEffectiveWeight(c.w); c.idle.setEffectiveWeight(1 - c.w); c.mixer.update(dt); return !!t;
  }
  /* ---------- téléphones visibles ---------- */
  sync() {
    const s = this.g.save;
    s.team.forEach((m, i) => {
      if (this.staff[i] || !this.person) return;
      const h = this.staff[i] = this.human(m.id === 'maya' ? 13 : 22), d = DESKS[i]; h.act('Idle'); h.mixer.update(i * 1.3); h.grp.position.set(d.x + 0.62, 0, d.z); h.grp.rotation.y = -Math.PI / 2; this.scene.add(h.grp, staffDesk(i)); WALLS.push([d.x - 0.33, 4, d.z - 0.63, d.z + 0.63]);
    });
    for (const { id } of s.crew) {
      if (this.hands[id] || !this.person) continue;
      const h = this.hands[id] = this.human(LOOK[id]); h.idle = h.act('Idle'); h.walk = h.act('Walk'); h.walk.setEffectiveWeight(0); h.mixer.update(1);
      if (id === 'monteur') { const d = DESKS[2]; h.grp.position.set(d.x + 0.62, 0, d.z); h.grp.rotation.y = -Math.PI / 2; this.scene.add(staffDesk(2)); WALLS.push([d.x - 0.33, d.x + 0.85, d.z - 0.63, d.z + 0.63]); }
      else { const [x, z, r] = HOME[id]; h.grp.position.set(x, 0, z); h.grp.rotation.y = r; if (id === 'accueil') WALLS.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); else { const t = trolley(); t.position.z = 0.55; h.grp.add(t); } }
      this.scene.add(h.grp);
    }
    const left = F.crate(s).length, key = s.deal ? `${s.deal.k}/${left}` : '';
    if (key !== (this.crateKey || '')) { this.crateKey = key; this.crate?.removeFromParent(); this.crate = null; const w = WALLS.indexOf(this.crateWall); if (w >= 0) WALLS.splice(w, 1); if (s.deal) { this.scene.add(this.crate = crateBox(F.contract(s.deal.k), left)); WALLS.push(this.crateWall = [CRATE.x - 0.45, CRATE.x + 0.45, CRATE.z - 0.3, CRATE.z + 0.3]); } }
    const c = this.client, look = (j) => JSON.stringify([j.own, j.phone.build, j.place === 'expo' && [j.price, j.sale]]);
    if (c?.buy && c.state !== 'leave' && !c.done && !s.jobs.some((j) => j.n === c.n && j.place === 'expo' && j.sale)) this.leave(); // l'appareil n'est plus à vendre
    for (const [n, m] of this.phones) if (!s.jobs.some((j) => j.n === n && look(j) === m.userData.look)) { m.removeFromParent(); this.phones.delete(n); }
    for (const j of s.jobs) {
      const kind = j.phone.ext ? 'pc' : j.phone.kind;
      let m = this.phones.get(j.n); if (!m) { this.phones.set(j.n, m = this.mini(j)); m.userData.look = look(j); }
      if (j.place === 'hand') { this.cam.add(m); if (kind === 'pc') { m.position.set(0.3, -0.56, -0.72); m.rotation.set(-0.1, -0.5, 0); } else { m.position.set(kind === 'lap' ? 0.22 : 0.17, -0.24 - (kind === 'lap' ? 0.06 : 0), kind === 'lap' ? -0.52 : -0.42); m.rotation.set(-0.35, -0.35, 0.05); } continue; }
      this.scene.add(m);
      if (j.place === 'bench') { m.position.set(this.w.bench.x, this.w.bench.y, this.w.bench.z + 0.1); m.rotation.set(kind === 'pc' ? 0 : -Math.PI / 2, 0, 0); }
      else if (j.place === 'expo') { const p = this.w.slots.expo[j.slot]; m.position.set(p.x, p.y, p.z); m.rotation.set(0, 0, 0); }
      else if (j.place === 'team' || j.place === 'crew') { const d = DESKS[j.place === 'crew' ? 2 : j.slot]; m.position.set(d.x, 0.93, d.z); m.rotation.set(kind === 'pc' ? 0 : -Math.PI / 2, kind === 'pc' ? -Math.PI / 2 : 0, 0); }
      else { const p = this.w.slots[j.place][j.slot]; m.position.set(p.x, p.y, p.z); m.rotation.set(0, Math.PI / 2, 0); if (kind !== 'pc') m.rotateX(-0.16); }
    }
  }
  /* ---------- visée ---------- */
  aim() {
    const c = this.client, s = this.g.save, sit = (id) => this.sitters[+id[7]], on = (id) => (id === 'client' ? c?.state === 'wait' : id.startsWith('sitter') ? sit(id)?.sit === 1 && sit(id).state === 'sit' : id === 'crate' ? !!s.deal : id.startsWith('team') ? !!this.staff[+id[5]] : id === 'monteur' ? !!this.hands.monteur : true); this.body.visible = false;
    this.ray.setFromCamera({ x: 0, y: 0 }, this.cam);
    const h = this.hits.filter((o) => on(o.userData.hit)).map((o) => { const box = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox), q = this.ray.ray.intersectBox(box.clone().translate(o.position), V()); return q && { d: q.distanceTo(this.ray.ray.origin), id: o.userData.hit, p: q }; }).filter((x) => x && x.d < REACH && this.seen(x.p)).sort((a, b) => a.d - b.d)[0];
    return h?.id || null;
  }
  /* on ne vise pas à travers le mur de l'arrière-salle */
  seen(p) { const o = this.ray.ray.origin; if ((o.z < BACK.z) === (p.z < BACK.z)) return true; const x = o.x + (p.x - o.x) * (BACK.z - o.z) / (p.z - o.z); return Math.abs(x - BACK.x) < BACK.w / 2; }
  label(id) {
    if (!id) return '';
    const s = this.g.save, hand = L.at(s, 'hand'), t = (j) => L.tag(L.orderOf(j));
    if (id === 'client') return this.client.back && hand?.n === this.client.n ? 'Rendre l’appareil' : 'Parler';
    if (id.startsWith('sitter')) { const x = this.sitters[+id[7]]; return hand?.n === x.n ? 'Rendre l’appareil' : `${x.order.client}, ticket ${x.n + 1}, attend encore ${span(x.left)}`; }
    if (id === 'pc') return 'Outils et créations';
    if (id === 'bench') { const b = L.at(s, 'bench'); return b ? `Travailler sur le ${t(b)}` : hand ? 'Poser sur l’établi' : 'Établi vide : apporte un appareil'; }
    if (id === 'crate') { const n = F.crate(s).length; return hand ? (F.inLot(hand.n) ? 'Remettre dans la caisse' : 'Caisse du contrat : tes mains sont prises') : n ? `Prendre un appareil du contrat (${n} dans la caisse)` : 'Caisse vide : les derniers sont en réparation'; }
    if (id.startsWith('team')) { const m = s.team[+id[5]], who = F.person(m.id).name, x = L.at(s, 'team', +id[5]); return x ? `${who}, ${t(x)} : ${m.left ? Math.round(100 - 100 * m.left / F.span(m, x.phone.kind)) + ' %' : hand ? 'fini' : 'fini, à emporter'}` : hand ? `Confier à ${who}` : `${who} attend du travail`; }
    if (id === 'monteur') { const m = F.member(s, id), who = F.person(id).name, x = L.at(s, 'crew', 0); return x ? `${who}, ${t(x)} : ${m.left ? Math.max(0, Math.round(100 - 100 * m.left / (F.BUILD * F.speed(m)))) + ' %' : hand ? 'fini' : 'fini, à emporter'}` : hand ? `Confier à ${who}` : `${who} attend du travail`; }
    if (id.startsWith('expo')) { const x = L.at(s, 'expo', +id[5]); return x ? (hand ? `« ${x.own.name} » : tes mains sont prises` : `« ${x.own.name} », ${x.sale ? x.price + ' €' : 'exposé'} : régler ou reprendre`) : !hand ? 'Vitrine : place libre' : hand.own ? 'Exposer ici' : 'Vitrine : tes créations seulement'; }
    const [p, i] = id.split(':'), j = L.at(s, p, +i), n = p === 'todo' ? 'à réparer' : 'prêts';
    return j ? (hand ? `${t(j)} : tes mains sont prises` : `Prendre le ${t(j)}`) : hand ? `Ranger ici (${n})` : '';
  }
  use() {
    const id = this.aim(), s = this.g.save, g = this.g; if (!id) return;
    if (id === 'client') return g.do('parler');
    if (id.startsWith('sitter')) return g.do('assis', id[7]);
    if (id === 'pc') return g.do('ordi');
    if (id === 'bench') { if (!L.at(s, 'bench')) { const r = L.put(s, 'bench'); if (!r.ok) return g.ui.toast('L’établi est vide : prends un appareil sur l’étagère.'); g.changed(); } return g.do('etabli'); }
    if (id === 'crate') { const h = L.at(s, 'hand'); if (h && !F.inLot(h.n)) return; const r = h ? F.giveBack(s) : F.pull(s); if (!r.ok) return g.ui.toast(r.why); g.beep(h ? 660 : 320, h ? 0.2 : 0.06); if (h) g.ui.toast(paid(r)); return g.changed(); }
    if (id.startsWith('team') || id === 'monteur') { // confier ce qu'on tient, ou emporter ce qui est fini
      const at = id === 'monteur' ? ['crew', 0] : ['team', +id[5]], x = L.at(s, ...at);
      if (!!x === !!L.at(s, 'hand') || x && !F.finished(s, x)) return;
      const r = x ? L.take(s, ...at) : id === 'monteur' ? F.commit(s) : F.entrust(s, at[1]); if (!r.ok) return g.ui.toast(r.why); g.beep(320, 0.06); return g.changed();
    }
    if (id.startsWith('expo')) { const i = +id[5], h = L.at(s, 'hand'); if (L.at(s, 'expo', i)) return h ? undefined : g.do('expo', i); if (!h) return g.ui.toast('Crée un appareil depuis l’ordinateur du comptoir.'); const r = E.show(s, i); if (!r.ok) return g.ui.toast(r.why); g.beep(660, 0.12); g.changed(); return g.do('expo', i); }
    const [p, i] = id.split(':'), r = L.at(s, 'hand') ? L.put(s, p, +i) : L.take(s, p, +i);
    if (!r.ok) { if (L.at(s, p, +i) || L.at(s, 'hand')) g.ui.toast(r.why); return; }
    g.beep(320, 0.06); g.changed();
  }
  look(dx, dy) { this.yaw -= dx * 0.0022 * this.g.opt.sens; this.pitch = Math.max(-1.35, Math.min(1.2, this.pitch - dy * 0.0022 * this.g.opt.sens)); }
  update(dt, play) {
    if (play) for (const h of [...this.staff, ...Object.values(this.hands)]) h?.mixer.update(dt);
    this.carry(dt);
    this.stepClient(dt);
    const k = this.keys, near = (q) => Math.hypot(q.x - DOOR.x, q.z - DOOR.z) < 1.5, open = near(this.pos) && play || [this.client, ...this.sitters].some((c) => c && near(c.grp.position));
    this.w.door.rotation.y += ((open ? 1.45 : 0) - this.w.door.rotation.y) * (1 - Math.exp(-dt * 5));
    const through = [play && this.pos, ...F.PORTERS.map((id) => this.hands[id]?.grp.position)].some((p) => p && Math.hypot(p.x - BACK.x, p.z - BACK.z) < 1.4);
    this.w.back.rotation.y += ((through ? 1.6 : 0) - this.w.back.rotation.y) * (1 - Math.exp(-dt * 6));
    if (!play) return;
    const f = (k.has('KeyW') || k.has('ArrowUp')) - (k.has('KeyS') || k.has('ArrowDown')), r = (k.has('KeyD') || k.has('ArrowRight')) - (k.has('KeyA') || k.has('ArrowLeft')), n = Math.hypot(f, r) || 1, v = SPEED * (k.has('ShiftLeft') ? 1.5 : 1) * dt / n, S = Math.sin(this.yaw), C = Math.cos(this.yaw);
    this.move((-S * f + C * r) * v, (-C * f - S * r) * v);
    this.bob += (f || r) ? dt * 9 : 0;
    this.cam.position.set(this.pos.x, EYE + Math.sin(this.bob) * 0.012, this.pos.z); this.cam.rotation.set(this.pitch, this.yaw, 0);
  }
  /* les transporteurs vont chercher (chariot vide) puis livrent (chariot chargé), et rentrent quand il n'y a rien */
  carry(dt) { for (const id of F.PORTERS) this.porter(id, dt); }
  porter(id, dt) {
    const h = this.hands[id], m = F.member(this.g.save, id); if (!h || !m) return;
    const p = h.grp.position, job = m.left ? m.job : null, key = job ? job.join() : 'home', [hx, hz, hr] = HOME[id];
    if (h.key !== key) {
      h.key = key; const here = [p.x, p.z], first = job ? route(here, stopAt(job[2])) : route(here, [hx, hz]);
      h.path = [here, ...first, ...(job ? route(stopAt(job[2]), stopAt(job[3])) : [])]; h.seg = lengths(h.path);
      h.pick = h.seg.slice(0, first.length).reduce((a, v) => a + v, 0); h.total = h.seg.reduce((a, v) => a + v, 0); h.done = 0;
      h.proxy?.removeFromParent(); h.proxy = null;
    }
    const goal = job ? h.total * Math.max(0, Math.min(1, 1 - m.left / F.tripTime(m))) : h.total, before = h.done;
    h.done = Math.min(goal, h.done + 3 * dt);
    let d = h.done, i = 0; while (i < h.seg.length - 1 && d > h.seg[i]) d -= h.seg[i++];
    const a = h.path[i], b = h.path[i + 1] || a, k = h.seg[i] ? Math.min(1, d / h.seg[i]) : 1, moving = h.done > before + 1e-4;
    p.x = a[0] + (b[0] - a[0]) * k; p.z = a[1] + (b[1] - a[1]) * k;
    if (moving) h.grp.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); else if (!job) h.grp.rotation.y = hr;
    if (job && h.done >= h.pick - 0.05) this.load(h, id);
    h.w = (h.w || 0) + ((moving ? 1 : 0) - (h.w || 0)) * (1 - Math.exp(-dt * 8)); h.walk.setEffectiveWeight(h.w); h.idle.setEffectiveWeight(1 - h.w);
  }
  /* pose sur le chariot l'appareil de la course, puis ceux que sa charge permet d'emporter en plus */
  load(h, id) {
    const s = this.g.save;
    F.cargo(s, id, this.g.mode !== 'boutique').forEach((e, n) => {
      let item = e?.j && this.phones.get(e.j.n);
      if (!e?.j && n === 0 && s.deal) item = h.proxy ||= mini(L.modelOf(F.contract(s.deal.k)));
      if (!item) return; if (item.parent !== h.grp) h.grp.add(item);
      item.position.set((n % 2 ? 0.12 : n ? -0.12 : 0), n > 1 ? 0.28 : 0.76, 0.55); item.rotation.set(0, 0, 0);
    });
  }
  move(dx, dz) { // cercle de 0,26 m contre des rectangles, un axe à la fois
    const R = 0.26, p = this.pos, inside = ([a, b, c, d], x, z) => x > a - R && x < b + R && z > c - R && z < d + R, solid = (x, z) => WALLS.some((w) => inside(w, x, z) && !inside(w, p.x, p.z) /* meuble apparu sur le joueur : il en sort */) || [this.client, ...this.sitters].some((c) => c && Math.hypot(c.grp.position.x - x, c.grp.position.z - z) < 0.4 && Math.hypot(c.grp.position.x - p.x, c.grp.position.z - p.z) >= 0.4);
    if (!solid(p.x + dx, p.z)) p.x += dx; if (!solid(p.x, p.z + dz)) p.z += dz;
    p.x = Math.max(-8, Math.min(8, p.x)); p.z = Math.min(6.4, p.z);
  }
}
