/* La boutique et sa rue. 1 unité = 1 m. Vitrine côté +z, établi au fond (-z), étagère à gauche (-x). */
import * as THREE from 'three';
import '../../../../assets/building-kit.js';
import { M, box, cube, cyl, lathe, ring, tube, slab, at, print, tex, mat, rand, fuzz, weld, keyboard } from './kit.js';
import { MODELS } from '../data/devices.js';
import { SLOTS } from '../logic/game.js';
import { SHOW } from '../logic/expo.js';
import { glow } from './computers.js';

export const ROOM = { x0: -4, x1: 4, z0: -4.5, z1: 3.5, h: 3.1 };
export const DOOR = { x: 2.2, z: 3.5, w: 1.05 };
export const SEAT = { x: 3.6, z: 1.75, y: 0.46, at: [1.4, 2.1] }; // banc d'attente et ses places (z)
export const BACK = { x: -2.5, z: -4.6, w: 1.05 }; // porte de l'arrière-salle, où travaillent réparateurs et monteur
export const SPOT = { x: 0.3, z: 1.45 };       // où le client attend, devant le comptoir
/* emprises au sol infranchissables : [x0, x1, z0, z1] */
export const WALLS = [
  [-4.2, -4, -9.2, 3.6], [4, 4.2, -9.2, 3.6], [-4.2, BACK.x - BACK.w / 2, -4.7, -4.5], [BACK.x + BACK.w / 2, 4.2, -4.7, -4.5], [-4.2, 4.2, -9.2, -9],
  [-4.2, DOOR.x - DOOR.w / 2, 3.42, 3.58], [DOOR.x + DOOR.w / 2, 4.2, 3.42, 3.58],
  [-4, 1.9, 0.25, 0.95], [-1.2, 2.6, -4.5, -3.65], [-4, -3.5, -3.7, -0.5], [3.45, 4, -4.5, -3.3], [3.34, 4, 1.05, 2.45], [-4, 1.05, 2.86, 3.42],
];
export const CRATE = { x: -3.3, z: -8.4 }, DESKS = [{ x: 2.7, z: -5.8 }, { x: 2.7, z: -7.8 }, { x: 0.3, z: -7.8 }]; // arrière-salle ; le dernier : monteur
const b = (w, h, d, m, x, y, z, r = 0.008) => box(w, h, d, m, x, y, z, r);
const stand = (i) => ({ x: -3.62 + i * 0.86, y: 0.7, z: 3.1 }); // places de la vitrine
const slotAt = (place, i) => ({ x: -3.72, y: 0.72 + Math.floor(i / 2) * 0.5, z: (place === 'todo' ? -3.25 : -1.65) + (i % 2) * 0.55 });

/* appareil tenu, rangé ou posé, debout, écran vers +z, avec son ticket */
const SIZE = { tel: [0.077, 0.154, 0.012], smart: [0.073, 0.152, 0.009], mtel: [0.073, 0.152, 0.009], tab: [0.138, 0.204, 0.009] };
const wall0 = tex(128, 256, (c, w, h) => { c.fillStyle = '#07090b'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.45, 'rgba(255,255,255,.02)'); g.addColorStop(0.46, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
const dark0 = M(0xffffff, 0.1, 0, { map: wall0, clearcoat: 1 });
/* ticket à coller sur la face avant */
const ticket = (n, y, z) => { const t = print(0.06, 0.036, tex(128, 76, (c, W, H) => { c.fillStyle = '#e4e0cf'; c.fillRect(0, 0, W, H); c.fillStyle = '#2f5560'; c.fillRect(0, 0, W, 9); c.fillStyle = '#1b2116'; c.font = '700 54px sans-serif'; c.textAlign = 'center'; c.fillText(n + 1, W / 2, 62); }), 0, y, z); t.rotation.x = 0; t.rotation.z = 0.05; return t; };
/* portable fermé debout sur sa charnière, PC debout façade vers +z */
function computer(model, n, build) {
  const g = new THREE.Group(), body = M(model.color, 0.42, 0.4), c = new THREE.Color(model.color).getHSL({}, THREE.SRGBColorSpace).l > 0.45 ? '#1b2a30' : '#dfe6e4', name = (w, h, y, z) => { const o = print(w, h, tex(256, 64, (x, W) => { x.fillStyle = c; x.globalAlpha = 0.7; x.font = '600 40px sans-serif'; x.textAlign = 'center'; x.fillText(model.name.split(' ')[0], W / 2, 46, W); }), 0, y, z); o.rotation.x = 0; return o; };
  if (model.kind === 'lap') { const s = (z, d) => { const o = slab(0.33, 0.225, 0.012, d, body, null, 0.002); o.rotation.x = Math.PI / 2; o.position.set(0, 0.1125, z); return o; }; g.add(s(-0.011, 0.012), s(0.002, 0.007), box(0.24, 0.012, 0.016, mat.dark, 0, 0.004, 0, 0.004)); weld(g); g.add(name(0.09, 0.0225, 0.125, 0.0095)); if (n !== undefined) g.add(ticket(n, 0.05, 0.0105)); return g; }
  { const z = build?.boitier === 'compact' ? -0.161 : -0.191; g.add(cube(0.05, 0.12, 0.004, mat.steel, -0.05, 0.24, z), ...Array.from({ length: 5 }, (_, i) => cube(0.03, 0.008, 0.006, i % 2 ? mat.blue : mat.chip, -0.05, 0.2 + i * 0.02, z)), ring(0.036, 0.003, mat.steel, 0.04, 0.24, z, 24).rotateX(Math.PI / 2), ...Array.from({ length: 5 }, (_, i) => cube(0.1, 0.004, 0.004, mat.steel, -0.02, 0.1 + i * 0.012, z)), cube(0.1, 0.045, 0.004, mat.can, 0.02, 0.05, z)); if (build?.boitier !== 'vitre') { const x = build?.boitier === 'compact' ? 0.1 : 0.095; g.add(...Array.from({ length: 9 }, (_, i) => cube(0.003, 0.1, 0.007, mat.chip, x, 0.24, -0.1 + i * 0.015)), box(0.003, 0.05, 0.008, mat.dark, x, 0.17, 0.12, 0.001)); } }
  const kase = build?.boitier, rgb = model.rgb && build ? glow(model.rgb) : null;
  if (kase === 'vitre') { // flanc de verre côté +x : carte mère, carte graphique, ventirad et ventilateurs se voient
    const hoop = (r, x, y, z, side) => { const o = ring(r, 0.004, rgb || mat.steel, x, y, z, 24); o.rotation.set(0, side ? Math.PI / 2 : 0, 0); return o; }, pane = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), SIDE); pane.rotation.y = Math.PI / 2; pane.position.set(0.096, 0.205, 0);
    g.add(box(0.012, 0.39, 0.38, body, -0.089, 0.205, 0, 0.004), box(0.19, 0.012, 0.38, body, 0, 0.394, 0, 0.004), box(0.19, 0.03, 0.38, body, 0, 0.025, 0, 0.004), box(0.19, 0.39, 0.012, body, 0, 0.205, -0.184, 0.004), box(0.14, 0.07, 0.34, mat.dark, -0.01, 0.075, 0, 0.006), box(0.01, 0.26, 0.25, mat.chip, -0.078, 0.25, -0.04, 0.003), box(0.09, 0.03, 0.27, mat.plate, -0.03, 0.18, -0.03, 0.006), box(0.09, 0.006, 0.25, rgb || mat.brass, -0.028, 0.162, -0.03, 0.002), box(0.08, 0.09, 0.09, mat.can, -0.03, 0.28, -0.06, 0.004), cyl(0.045, 0.02, mat.dark, 0.02, 0.28, -0.06).rotateZ(Math.PI / 2), hoop(0.044, 0.031, 0.28, -0.06, true), ...[0, 1].map((i) => box(0.05, 0.1, 0.008, rgb || mat.steel, -0.05, 0.28, 0.01 + i * 0.016, 0.002)),
      box(0.17, 0.36, 0.006, mat.glass, 0, 0.205, 0.186, 0.003), ...[0, 1, 2].map((i) => hoop(0.052, 0, 0.1 + i * 0.112, 0.191)));
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(0.03, 0.02, 0.04, mat.rubber, x * 0.07, 0.004, z * 0.15, 0.004));
    weld(g); g.add(pane); const o = name(0.08, 0.02, 0.026, 0.192); o.material.color.set(0xdfe6e4); g.add(o); if (n !== undefined) g.add(ticket(n, 0.27, 0.195)); return g;
  }
  if (kase === 'compact') {
    g.add(box(0.2, 0.31, 0.32, body, 0, 0.17, 0, 0.012), box(0.03, 0.27, 0.008, mat.wood, -0.07, 0.17, 0.161, 0.003), ...Array.from({ length: 7 }, (_, i) => cube(0.1, 0.004, 0.004, mat.chip, 0.025, 0.06 + i * 0.012, 0.16)), cyl(0.008, 0.006, mat.steel, 0.075, 0.3, 0.161).rotateX(Math.PI / 2), ...(rgb ? [box(0.19, 0.005, 0.005, rgb, 0, 0.032, 0.161, 0.002)] : []), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.03, 0.02, 0.04, mat.rubber, x * 0.07, 0.01, z * 0.12, 0.004))));
    weld(g); const o = name(0.08, 0.02, 0.26, 0.1615); o.position.x = 0.02; g.add(o); if (n !== undefined) g.add(ticket(n, 0.2, 0.163)); return g;
  }
  g.add(box(0.19, 0.39, 0.38, body, 0, 0.205, 0, 0.008), box(0.172, 0.37, 0.012, mat.dark, 0, 0.205, 0.192, 0.005), ...(kase === 'tour' ? [-1, 1].map((x) => box(0.012, 0.34, 0.012, rgb || mat.steel, x * 0.076, 0.205, 0.198, 0.004)) : []), ...Array.from({ length: 12 }, (_, i) => cube(0.13, 0.004, 0.004, mat.rubber, 0, 0.06 + i * 0.012, 0.199)), cyl(0.009, 0.006, mat.steel, 0.055, 0.365, 0.199).rotateX(Math.PI / 2), ...[0, 1].map((i) => cube(0.014, 0.006, 0.003, mat.tin, -0.01 - i * 0.024, 0.365, 0.1985)), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.03, 0.02, 0.04, mat.rubber, x * 0.07, 0.01, z * 0.15, 0.004))));
  weld(g); const o = name(0.08, 0.02, 0.32, 0.1985); g.add(o); o.material.color.set(0xdfe6e4); if (n !== undefined) g.add(ticket(n, 0.27, 0.2)); return g;
}
/* caisse d'un contrat : le nom de l'entreprise et quelques appareils qui dépassent */
export function crateBox(c, left) {
  const g = new THREE.Group(), W = 0.84, D = 0.56, H = 0.34;
  g.add(b(W, 0.02, D, mat.pale, 0, 0.03, 0), ...[-1, 1].flatMap((s) => [b(W, H, 0.02, mat.pale, 0, H / 2 + 0.02, s * D / 2), b(0.02, H, D, mat.pale, s * W / 2, H / 2 + 0.02, 0)])); weld(g);
  g.add(print(0.56, 0.17, tex(512, 156, (x, w, h) => { x.fillStyle = '#e4e0cf'; x.fillRect(0, 0, w, h); x.fillStyle = '#2f5560'; x.fillRect(0, 0, w, 14); x.fillStyle = '#1b2116'; x.textAlign = 'center'; x.font = '700 46px sans-serif'; x.fillText(c.firm, w / 2, 76, w - 30); x.font = '36px sans-serif'; x.fillText(`${left} sur ${c.count} dans la caisse`, w / 2, 128); }), 0, 0.2, D / 2 + 0.012));
  g.children.at(-1).rotation.x = 0;
  const m = MODELS.find((x) => x.id === c.model), pc = m.kind === 'pc';
  for (let i = 0; i < Math.min(left, pc ? 3 : 4); i++) { const o = mini(m); o.position.set(pc ? -0.26 + i * 0.26 : 0, pc ? 0.04 : 0.16, pc ? 0 : -0.18 + i * 0.12); if (!pc) o.rotation.x = -0.12; g.add(o); }
  g.position.set(CRATE.x, 0, CRATE.z); return g;
}
/* chariot du transporteur, poussé devant lui : plateau à 0,75 m */
export function trolley() {
  const g = new THREE.Group();
  g.add(b(0.5, 0.03, 0.4, mat.steel, 0, 0.73, 0), b(0.5, 0.03, 0.4, mat.steel, 0, 0.25, 0), b(0.5, 0.03, 0.03, mat.dark, 0, 0.92, -0.22), ...[-0.23, 0.23].flatMap((x) => [b(0.025, 0.2, 0.025, mat.dark, x, 0.83, -0.21), ...[-0.17, 0.17].flatMap((z) => [b(0.025, 0.66, 0.025, mat.dark, x, 0.4, z), cyl(0.045, 0.03, mat.rubber, x, 0.045, z).rotateZ(Math.PI / 2)])]));
  return weld(g);
}
/* poste d'un employé, dans l'arrière-salle : bureau à panneau plein, l'employé derrière, face à la salle */
export function staffDesk(i) {
  const g = new THREE.Group(), { x, z } = DESKS[i];
  g.add(b(0.66, 0.04, 1.25, mat.wood, x, 0.9, z), b(0.03, 0.86, 1.17, mat.wall, x - 0.27, 0.45, z), ...[-0.59, 0.59].map((k) => b(0.58, 0.88, 0.04, mat.dark, x, 0.44, z + k)), b(0.4, 0.006, 0.66, mat.rubber, x, 0.923, z), ...[0, 1, 2].map((k) => cyl(0.009, 0.15, k % 2 ? mat.red : mat.yellow, x - 0.2, 1.0, z - 0.5 + k * 0.03)), cyl(0.04, 0.1, mat.dark, x - 0.2, 0.97, z - 0.47), cyl(0.07, 0.02, mat.dark, x + 0.1, 0.93, z + 0.52), cyl(0.009, 0.34, mat.steel, x + 0.1, 1.1, z + 0.52), b(0.1, 0.025, 0.2, mat.dark, x + 0.08, 1.27, z + 0.44));
  return weld(g);
}
export function mini(model, n, build) {
  if (!SIZE[model.kind]) return computer(model, n, build);
  const g = new THREE.Group(), k = 1.25, [w, h, d] = SIZE[model.kind].map((v) => v * k), body = M(model.color, build?.coque && build.coque !== 'verre' ? 0.75 : 0.4, 0.15, { clearcoat: build?.coque && build.coque !== 'verre' ? 0 : 0.6 });
  const up = (o, z) => { o.rotation.x = Math.PI / 2; o.position.set(0, h / 2, z); return o; };
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.93), dark0); face.position.set(0, h / 2, d / 2 + 0.0012);
  g.add(up(slab(w, h, 0.012, d, body, null, 0.0012), -d / 2), up(slab(w * 0.96, h * 0.975, 0.01, 0.001, mat.glass), d / 2 - 0.0002), face, cube(0.0015, 0.018, 0.004, mat.steel, w / 2 + 0.0004, h * 0.68, 0), cube(0.012, 0.002, 0.004, mat.chip, 0, 0, 0), cube(0.014, 0.0012, 0.0008, mat.dark, 0, h * 0.955, d / 2 + 0.0014));
  const L = (x, y, q) => { const o = cyl(q, 0.003, mat.glass, x, y, -d / 2 - 0.001, q, 20), c = ring(q, 0.0009, mat.steel, x, y, -d / 2 - 0.0022, 20); o.rotation.x = Math.PI / 2; c.rotation.x = 0; g.add(o, c); };
  if (model.kind === 'tel') L(0, h * 0.8, 0.012); else if (model.kind === 'mtel') { for (let i = 0; i < ({ c12: 1, c108: 3 }[build?.camera] || 2); i++) L(w * (i === 2 ? 0.06 : 0.27), h * (i === 2 ? 0.855 : 0.9 - i * 0.09), 0.008); if (model.rgb) g.add(cube(0.0025, h * 0.4, 0.001, glow(model.rgb), -w * 0.4, h * 0.4, -d / 2 - 0.0008)); if (build?.coque === 'solide') for (const x of [-1, 1]) for (const y of [0.05, 0.95]) g.add(box(0.02, 0.02, d + 0.005, mat.rubber, x * w * 0.44, h * y, 0, 0.005)); }
  else if (model.kind === 'smart') { L(w * 0.24, h * 0.9, 0.007); L(w * 0.24, h * 0.8, 0.007); } else L(w * 0.38, h * 0.92, 0.007);
  weld(g);
  if (n !== undefined) g.add(ticket(n, 0.045, d / 2 + 0.0025));
  return g;
}
/* appareil en vitrine : socle, et étiquette lisible de la rue comme de la boutique ; text : prix ou « Exposé » */
export function exhibit(model, build, text) {
  const g = new THREE.Group(), pc = !SIZE[model.kind], m = mini(model, undefined, build), t = tex(256, 128, (c, w, h) => { c.fillStyle = '#e4e0cf'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f5560'; c.fillRect(0, 0, w, 10); c.fillStyle = '#1b2116'; c.textAlign = 'center'; c.font = '600 34px sans-serif'; c.fillText(model.name, w / 2, 50, w - 16); c.font = '700 54px sans-serif'; c.fillText(text, w / 2, 108, w - 16); }), tag = M(0xffffff, 0.75, 0, { map: t });
  if (pc) m.rotation.y = 0.9; /* façade vers la rue, flanc de verre vers la boutique */ else { m.scale.setScalar(1.5); m.position.y = 0.03; m.rotation.x = -0.2; g.add(b(0.14, 0.03, 0.12, mat.dark, 0, 0.015, 0), b(0.012, 0.18, 0.012, mat.steel, 0, 0.11, -0.04)); }
  for (const s of [1, -1]) { const o = print(0.13, 0.065, tag, 0.23, 0.045, s * 0.012 + 0.12); if (s < 0) { o.position.set(-0.23, 0.045, -0.15); } o.rotation.set(0, s < 0 ? Math.PI : 0, 0); g.add(o, b(0.14, 0.07, 0.008, mat.dark, o.position.x, 0.04, o.position.z - s * 0.006, 0.003)); }
  g.add(m); return g;
}
const SIDE = M(0x9fb4b8, 0.05, 0, { transparent: true, opacity: 0.14, depthWrite: false, clearcoat: 1 });
const sign = (w, h, W, H, draw, x, y, z, ry = 0) => { const o = print(w, h, tex(W, H, draw), x, y, z); o.rotation.set(0, ry, 0); return o; };
const plate = (text, size = 60) => (c, w, h) => { c.fillStyle = '#18262c'; c.fillRect(0, 0, w, h); c.fillStyle = '#dfe6e4'; c.font = `600 ${size}px 'Familjen Grotesk', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2); };

export function buildShop(scene) {
  const root = new THREE.Group(), g = new THREE.Group(), city = new THREE.Group(); scene.add(root); root.add(g, city); // g : décor fixe, fusionné à la fin
  const wall = M(0x5a6b6c, 0.95, 0, { bumpMap: fuzz, bumpScale: 0.25 }), low = M(0x24353b, 0.8), wood = mat.pale, frame = M(0x1d2b30, 0.5, 0.3), ceil = M(0xb9bdb8, 0.95), pane = M(0xa9c4c8, 0.05, 0, { transparent: true, opacity: 0.14, depthWrite: false }), lampM = new THREE.MeshBasicMaterial({ color: 0xffe6bf });
  const floorT = tex(1024, 1024, (c, w, h) => { for (let i = 0; i < 8; i++) for (let j = -1; j < 3; j++) { const v = ((i * 37 + j * 71 + 100) % 23) - 11; c.fillStyle = `rgb(${104 + v},${76 + v * 0.8},${52 + v * 0.6})`; c.fillRect(i * 128, j * 512 + (i % 3) * 170, 126, 510); c.strokeStyle = 'rgba(30,18,10,.12)'; for (let k = 0; k < 7; k++) { c.beginPath(); const x = i * 128 + 10 + k * 17; c.moveTo(x, j * 512 + (i % 3) * 170); c.bezierCurveTo(x + 6, j * 512 + 200, x - 6, j * 512 + 340, x + 2, j * 512 + (i % 3) * 170 + 510); c.stroke(); } } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(5, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), M(0xffffff, 0.55, 0, { map: floorT })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.001, -0.5); floor.receiveShadow = true; g.add(floor);
  // murs, plinthes, soubassement, plafond et dalles lumineuses
  g.add(b(0.2, 3.1, 8.2, wall, -4.1, 1.55, -0.5), b(0.2, 3.1, 8.2, wall, 4.1, 1.55, -0.5), b(8.4, 0.12, 8.2, ceil, 0, 3.16, -0.5));
  const span = (x0, x1, h, y, d, m, z) => g.add(b(x1 - x0, h, d, m, (x0 + x1) / 2, y, z)), L0 = BACK.x - BACK.w / 2, R0 = BACK.x + BACK.w / 2; // morceaux du mur percé
  span(-4.2, L0, 3.1, 1.55, 0.2, wall, BACK.z); span(R0, 4.2, 3.1, 1.55, 0.2, wall, BACK.z); span(L0, R0, 0.8, 2.7, 0.2, wall, BACK.z);
  for (const [x0, x1] of [[-4, L0], [R0, 4]]) { span(x0, x1, 1, 0.5, 0.03, low, -4.485); span(x0, x1, 0.1, 0.05, 0.05, frame, -4.47); span(x0, x1, 0.035, 1.01, 0.05, wood, -4.47); }
  span(-4, 4, 0.07, 3.06, 0.07, ceil, -4.47);
  for (const x of [L0, R0]) g.add(b(0.07, 2.3, 0.24, frame, x, 1.15, BACK.z)); span(L0, R0, 0.07, 2.3, 0.24, frame, BACK.z);
  g.add(sign(0.9, 0.18, 500, 100, plate('Réparateurs', 58), BACK.x, 2.47, -4.49));
  { const t = floorT.clone(); t.repeat.set(5, 2.8); const f = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), M(0xffffff, 0.55, 0, { map: t })); f.rotation.x = -Math.PI / 2; f.position.set(0, 0.001, -6.75); f.receiveShadow = true; g.add(f); }
  g.add(b(0.2, 3.1, 4.5, wall, -4.1, 1.55, -6.85), b(0.2, 3.1, 4.5, wall, 4.1, 1.55, -6.85), b(8.4, 3.1, 0.2, wall, 0, 1.55, -9.1), b(8.4, 0.12, 4.5, ceil, 0, 3.16, -6.85));
  for (const x of [-2, 2]) { g.add(b(1.3, 0.05, 0.3, frame, x, 3.07, -6.8)); const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.22), lampM); l.position.set(x, 3.04, -6.8); g.add(l); }
  const back = new THREE.Group(); back.position.set(L0, 0, BACK.z); back.add(b(BACK.w - 0.06, 2.24, 0.05, mat.pale, BACK.w / 2, 1.13, 0), ...[-0.05, 0.05].map((z) => cyl(0.014, 0.16, mat.steel, BACK.w - 0.14, 1.05, z))); weld(back); root.add(back);
  for (const [w, d, x, z] of [[0.03, 8, -3.985, -0.5], [0.03, 8, 3.985, -0.5]]) g.add(b(w, 1, d, low, x, 0.5, z));
  for (const [w, d, x, z] of [[0.05, 8, -3.97, -0.5], [0.05, 8, 3.97, -0.5]]) g.add(b(w, 0.1, d, frame, x, 0.05, z), b(w, 0.035, d, wood, x, 1.01, z), b(w * (w < 1 ? 1.4 : 1), 0.07, d * (d < 1 ? 1.4 : 1), ceil, x, 3.06, z));
  for (const [x, z] of [[-2, -2.6], [2, -2.6], [-2, 1.9], [2, 1.9]]) { g.add(b(1.3, 0.05, 0.3, frame, x, 3.07, z)); const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.22), lampM); l.position.set(x, 3.04, z); g.add(l); }

  /* devanture : soubassement, montants, vitres, bandeau, enseigne, store, porte */
  const fz = 3.5;
  g.add(b(5.4, 0.55, 0.22, low, -1.4, 0.275, fz), b(5.6, 0.06, 0.34, wood, -1.4, 0.58, fz), b(8.4, 0.75, 0.24, low, 0, 2.78, fz), b(8.5, 0.07, 0.4, frame, 0, 2.38, fz), b(8.6, 0.1, 0.46, frame, 0, 3.2, fz));
  for (const x of [-4.05, -2.35, -0.55, 1.25, 1.62, 2.78, 4.05]) g.add(b(0.1, 2.4, 0.16, frame, x, 1.2, fz));
  g.add(b(1.2, 2.4, 0.14, low, 3.42, 1.2, fz));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.76), pane); glass.position.set(-1.4, 1.48, fz); pane.side = THREE.DoubleSide; g.add(glass);
  g.add(sign(5.6, 0.56, 1400, 140, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#e9ece4'; c.font = "600 104px 'Familjen Grotesk', sans-serif"; c.textBaseline = 'middle'; c.fillText('Atelier informatique', 16, h / 2 + 4); }, -0.9, 2.8, fz + 0.125));
  const awn = tex(512, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#d9ddd3' : '#2f5560'; c.fillRect(i * 32, 0, 32, h); } });
  const store = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 1.05), M(0xffffff, 0.9, 0, { map: awn, side: THREE.DoubleSide })); store.position.set(-1.4, 2.22, fz + 0.55); store.rotation.x = -1.18; store.castShadow = true; g.add(store);
  { const fr = tex(1024, 64, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#d9ddd3' : '#2f5560'; c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 64, 0); c.lineTo(i * 64 + 64, 34); c.arc(i * 64 + 32, 34, 32, 0, Math.PI); c.fill(); } }), o = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.16), M(0xffffff, 0.9, 0, { map: fr, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })); o.position.set(-1.4, 1.94, fz + 1.035); g.add(o); }
  for (const x of [-4, 1.2]) { const o = cyl(0.015, 1.02, frame, x, 2.2, fz + 0.55); o.rotation.x = -1.18 + Math.PI; g.add(o); }
  const door = new THREE.Group(); door.position.set(1.68, 0, fz); // pivot à gauche
  const dg = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.95), pane); dg.position.set(0.52, 1.25, 0);
  door.add(b(0.09, 2.3, 0.06, frame, 0.05, 1.17, 0), b(0.09, 2.3, 0.06, frame, 0.99, 1.17, 0), b(1.03, 0.1, 0.06, frame, 0.52, 2.28, 0), b(1.03, 0.24, 0.06, frame, 0.52, 0.14, 0), cyl(0.014, 0.5, mat.steel, 0.92, 1.1, 0.06), cyl(0.014, 0.5, mat.steel, 0.92, 1.1, -0.06), dg, sign(0.4, 0.16, 256, 102, plate('Ouvert', 56), 0.5, 1.62, 0.035), sign(0.3, 0.3, 256, 256, (c, w) => { c.fillStyle = 'rgba(233,236,228,.92)'; c.font = "600 30px 'Familjen Grotesk', sans-serif"; c.textAlign = 'center'; ['Horaires', 'Lun. au sam.', '9 h à 19 h'].forEach((t, i) => c.fillText(t, w / 2, 70 + i * 46)); }, 0.5, 1.25, 0.012), b(0.03, 0.05, 0.03, mat.brass, 0.92, 2.2, -0.05)); weld(door); root.add(door);

  /* vitrine : présentoirs */
  g.add(b(4.8, 0.08, 0.5, wood, -1.4, 0.64, fz - 0.4));
  for (let i = 0; i < SHOW; i++) { const p = stand(i); g.add(slab(0.62, 0.4, 0.03, 0.02, low, null, 0.004).translateX(p.x).translateY(0.68).translateZ(p.z), b(0.62, 0.008, 0.008, mat.brass, p.x, 0.69, p.z + 0.2)); }
  /* comptoir : panneaux, plateau, caisse, ordinateur, sonnette */
  g.add(b(5.8, 0.98, 0.5, low, -1.1, 0.49, 0.58), b(5.95, 0.05, 0.74, wood, -1.08, 1.005, 0.6), b(0.05, 0.98, 0.62, wood, 1.86, 0.49, 0.6));
  for (let i = 0; i < 6; i++) g.add(b(0.86, 0.72, 0.02, wall, -3.5 + i * 0.96, 0.5, 0.84));
  g.add(slab(0.34, 0.44, 0.02, 0.008, mat.rubber).translateX(0.3).translateY(1.031).translateZ(0.6), b(5.8, 0.03, 0.03, mat.brass, -1.1, 0.08, 0.86));
  const pc = new THREE.Group(); pc.position.set(-1.35, 1.03, 0.6); pc.rotation.y = Math.PI + 0.25;
  pc.add(slab(0.24, 0.18, 0.03, 0.012, mat.dark, null, 0.003), b(0.04, 0.2, 0.025, mat.steel, 0, 0.11, -0.03), b(0.57, 0.35, 0.02, mat.dark, 0, 0.33, 0), b(0.4, 0.2, 0.03, mat.dark, 0, 0.33, -0.02, 0.012), cube(0.004, 0.004, 0.002, M(0xb7f08a, 0.4, 0, { emissive: 0x7fd04a }), 0.26, 0.163, 0.0105), at(keyboard(), 0, 0, 0.24), lathe([[0, 0.034], [0.018, 0.03], [0.03, 0.014], [0.03, 0], [0, 0]], mat.dark, 0.3, 0, 0.24, 24), tube([[0.3, 0.012, 0.21], [0.31, 0.006, 0.12], [0.24, 0.006, 0.02], [0.05, 0.02, -0.08]], 0.0025, mat.dark, 24));
  const scr = sign(0.545, 0.32, 1090, 640, (c, w, h) => { c.fillStyle = '#1b2b32'; c.fillRect(0, 0, w, h); c.fillStyle = '#24383f'; c.fillRect(0, 0, w, 92); c.fillStyle = '#dfe6e4'; c.font = "600 52px 'Familjen Grotesk', sans-serif"; c.fillText('Fournisseur, outils', 48, 64); [['Tournevis électrique', '80 €'], ['Banc de test', '120 €'], ['Station de chauffe', '120 €'], ['Branchement auto', '150 €'], ['Microscope', '200 €']].forEach(([t, v], i) => { const y = 122 + i * 98; c.fillStyle = '#24383f'; c.fillRect(48, y, w - 96, 82); c.fillStyle = '#3d5a62'; c.fillRect(60, y + 11, 60, 60); c.fillStyle = '#dfe6e4'; c.font = "500 38px 'Familjen Grotesk', sans-serif"; c.fillText(t, 146, y + 54); c.fillStyle = '#d99a6c'; c.fillText(v, w - 190, y + 54); }); }, 0, 0.33, 0.0115); scr.material = new THREE.MeshBasicMaterial({ map: scr.material.map }); pc.add(scr); weld(pc); root.add(pc);
  // caisse : tiroir, clavier, afficheur, ticket ; terminal de carte, sonnette, carnet, stylos, cartes de visite
  const till = new THREE.Group(); till.add(b(0.38, 0.09, 0.36, mat.dark, 0, 0.045, 0), b(0.34, 0.06, 0.012, mat.rubber, 0, 0.045, -0.182), cyl(0.009, 0.01, mat.steel, 0, 0.05, -0.19).rotateX(Math.PI / 2), b(0.34, 0.05, 0.24, mat.can, 0, 0.115, -0.02, 0.015), b(0.22, 0.09, 0.03, mat.dark, -0.06, 0.2, 0.09), b(0.03, 0.08, 0.02, mat.dark, -0.06, 0.15, 0.09), b(0.09, 0.06, 0.1, mat.dark, 0.12, 0.165, 0.04, 0.012), b(0.06, 0.07, 0.001, mat.label, 0.12, 0.22, 0.03));
  for (let i = 0; i < 20; i++) till.add(b(0.026, 0.012, 0.022, i % 5 === 4 ? mat.red : mat.label, -0.13 + (i % 5) * 0.034, 0.146, -0.1 + Math.floor(i / 5) * 0.03, 0.004));
  till.add(sign(0.2, 0.07, 200, 70, (c, w, h) => { c.fillStyle = '#0c1512'; c.fillRect(0, 0, w, h); c.fillStyle = '#9fe08a'; c.font = '600 50px monospace'; c.fillText('0,00 €', 14, 52); }, -0.06, 0.2, 0.0735, Math.PI)); at(till, -2.5, 1.03, 0.6); g.add(till);
  const tpe = new THREE.Group(); tpe.add(b(0.08, 0.03, 0.16, mat.dark, 0, 0.02, 0, 0.012), b(0.06, 0.004, 0.045, M(0x8fa38c, 0.3), 0, 0.036, -0.045, 0.002)); for (let i = 0; i < 12; i++) tpe.add(b(0.014, 0.006, 0.012, i === 9 ? mat.red : i === 11 ? M(0x4f8a4a, 0.5) : mat.label, -0.02 + (i % 3) * 0.02, 0.037, 0 + Math.floor(i / 3) * 0.017, 0.003)); at(tpe, 0.75, 1.03, 0.72, 0.2); g.add(tpe);
  g.add(lathe([[0, 0.052], [0.02, 0.05], [0.042, 0.034], [0.05, 0.012], [0.054, 0.01], [0.054, 0.006], [0, 0.006]], mat.brass, 1.2, 1.03, 0.72, 40), cyl(0.058, 0.008, mat.dark, 1.2, 1.034, 0.72), cyl(0.006, 0.014, mat.steel, 1.2, 1.087, 0.72));
  g.add(at(b(0.15, 0.018, 0.21, mat.white, 0, 0, 0, 0.003), -0.35, 1.04, 0.55, 0.2), at(b(0.15, 0.003, 0.03, mat.red, 0, 0, 0, 0.001), -0.33, 1.051, 0.46, 0.2), lathe([[0, 0], [0.036, 0], [0.036, 0.09], [0.032, 0.09], [0.032, 0.006], [0, 0.006]], mat.steel, 1.55, 1.03, 0.5));
  [mat.red, mat.yellow, mat.blue, mat.dark].forEach((m, i) => { const o = cyl(0.0045, 0.15, m, 1.55 + Math.cos(i * 1.7) * 0.016, 1.11, 0.5 + Math.sin(i * 1.7) * 0.016, 0.0045, 8); o.rotation.set(Math.sin(i * 1.7) * 0.16, 0, -Math.cos(i * 1.7) * 0.16); g.add(o); });
  g.add(b(0.1, 0.03, 0.06, mat.dark, 1.62, 1.045, 0.76, 0.004), b(0.085, 0.05, 0.025, mat.white, 1.62, 1.065, 0.76, 0.001));

  /* étagère : deux travées, À réparer et Prêts */
  for (const [z, t] of [[-2.97, 'À réparer'], [-1.37, 'Prêts']]) {
    for (const dz of [-0.62, 0.62]) for (const x of [-3.95, -3.52]) g.add(b(0.03, 2.05, 0.03, frame, x, 1.02, z + dz));
    for (const y of [0.2, 0.7, 1.2, 1.7]) { g.add(b(0.46, 0.025, 1.27, wood, -3.74, y, z), b(0.012, 0.035, 1.27, frame, -3.508, y, z)); for (const dz of [-0.6, 0.6]) g.add(cyl(0.008, 0.02, mat.steel, -3.5, y, z + dz).rotateZ(Math.PI / 2)); if (y > 0.5) for (const dz of [-0.28, 0.27]) g.add(b(0.003, 0.026, 0.09, mat.label, -3.5, y, z + dz, 0.001)); }
    g.add(b(0.02, 0.16, 1.2, frame, -3.5, 2.08, z), sign(1.1, 0.14, 550, 70, plate(t, 46), -3.488, 2.08, z, Math.PI / 2));
    for (const [dz, c] of [[-0.3, 0x3b4a4f], [0.28, 0x5a4a35]]) { const m = M(c, 0.85); g.add(b(0.36, 0.26, 0.48, m, -3.74, 0.345, z + dz), b(0.38, 0.05, 0.5, m, -3.74, 0.49, z + dz), b(0.004, 0.09, 0.16, mat.label, -3.557, 0.35, z + dz), b(0.012, 0.02, 0.09, mat.steel, -3.553, 0.43, z + dz, 0.004)); }
  }
  const slots = {}; for (const p of ['todo', 'ready']) slots[p] = Array.from({ length: SLOTS }, (_, i) => slotAt(p, i));
  slots.expo = Array.from({ length: SHOW }, (_, i) => stand(i));

  /* établi du fond : plateau, pieds, tiroirs, tapis, lampe, panneau d'outils */
  g.add(b(3.7, 0.06, 0.8, wood, 0.7, 0.93, -4.08), b(0.6, 0.86, 0.7, low, -0.75, 0.45, -4.1), b(0.07, 0.9, 0.7, frame, 2.45, 0.45, -4.1), b(0.8, 0.012, 0.52, M(0x1d3a42, 0.9), 0.6, 0.966, -4.0));
  for (let i = 0; i < 3; i++) g.add(b(0.54, 0.24, 0.02, wall, -0.75, 0.18 + i * 0.27, -3.74), b(0.16, 0.02, 0.03, mat.steel, -0.75, 0.24 + i * 0.27, -3.72));
  const peg = tex(1200, 400, (c, w, h) => { c.fillStyle = '#2f4249'; c.fillRect(0, 0, w, h); c.fillStyle = '#141d21'; for (let x = 20; x < w; x += 40) for (let y = 20; y < h; y += 40) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } });
  g.add(b(3.06, 1.06, 0.02, frame, 0.7, 1.75, -4.475), sign(3, 1, 1200, 400, (c) => c.drawImage(peg.image, 0, 0), 0.7, 1.75, -4.463));
  const hook = (x, y) => g.add(cyl(0.004, 0.05, mat.steel, x, y, -4.44).rotateX(Math.PI / 2));
  [[mat.red, 0.2], [mat.yellow, 0.17], [mat.dark, 0.22], [mat.red, 0.15], [mat.blue, 0.24], [mat.yellow, 0.2]].forEach(([m, h], i) => { const x = -0.6 + i * 0.13; hook(x, 2.13); g.add(lathe([[0, 0], [0.012, 0], [0.017, 0.02], [0.015, 0.06], [0.018, 0.085], [0.01, 0.1], [0, 0.1]], m, x, 2.02, -4.42, 16), cyl(0.0035, h, mat.steel, x, 2.02 - h / 2, -4.42, 0.0035, 10)); });
  const plier = (x, m) => { hook(x, 2.13); for (const q of [-1, 1]) g.add(tube([[x + q * 0.004, 2.12, -4.42], [x + q * 0.018, 2.04, -4.42], [x + q * 0.03, 1.95, -4.42], [x + q * 0.022, 1.88, -4.42]], 0.008, m, 12), b(0.014, 0.07, 0.012, mat.steel, x + q * 0.006, 2.15, -4.42, 0.004)); g.add(cyl(0.013, 0.02, mat.steel, x, 2.115, -4.42).rotateX(Math.PI / 2)); }; plier(0.32, mat.red); plier(0.46, mat.blue); plier(0.6, mat.yellow);
  // rouleaux, câbles pendus, loupe
  [[0.8, mat.yellow], [0.93, mat.dark], [1.06, mat.label]].forEach(([x, m]) => { hook(x, 2.1); g.add(ring(0.045, 0.014, m, x, 2.055, -4.42, 24).rotateX(-Math.PI / 2)); });
  [[1.3, mat.dark], [1.48, mat.red], [1.66, mat.label]].forEach(([x, m], i) => { hook(x, 2.13); for (let k = 0; k < 3; k++) { const o = ring(0.075 + k * 0.004, 0.0045, m, x, 2.05 - k * 0.006, -4.43 + k * 0.008, 28); o.rotation.set(0, 0.1 * (k - 1), 0); o.scale.y = 1.25; g.add(o); } g.add(b(0.022, 0.04, 0.02, m, x + 0.02, 1.945 - i * 0.01, -4.42, 0.005)); });
  // bacs à pièces ouverts, étiquetés et garnis
  { const r2 = rand(3), ms = [M(0x2f5560, 0.5), M(0x8a7a55, 0.5), M(0x5a6b6c, 0.5)]; for (let i = 0; i < 12; i++) { const x = -0.6 + (i % 6) * 0.17, y = 1.4 + Math.floor(i / 6) * 0.15, m = ms[i % 3]; g.add(b(0.15, 0.008, 0.14, m, x, y - 0.045, -4.385, 0.003), b(0.15, 0.05, 0.008, m, x, y - 0.022, -4.315, 0.003), b(0.15, 0.1, 0.008, m, x, y, -4.45, 0.003), b(0.008, 0.075, 0.14, m, x - 0.071, y - 0.012, -4.385, 0.003), b(0.008, 0.075, 0.14, m, x + 0.071, y - 0.012, -4.385, 0.003), b(0.06, 0.022, 0.002, mat.label, x, y - 0.022, -4.31, 0.0005)); for (let k = 0; k < 9; k++) g.add(cube(0.012 + r2() * 0.02, 0.008 + r2() * 0.01, 0.012 + r2() * 0.02, [mat.gold, mat.steel, mat.chip, mat.pcb][Math.floor(r2() * 4)], x + (r2() - 0.5) * 0.1, y - 0.03 + r2() * 0.014, -4.385 + (r2() - 0.5) * 0.09)); } }
  g.add(cyl(0.09, 0.02, mat.dark, 1.5, 0.97, -4.25)); { const a = cyl(0.01, 0.62, mat.dark, 1.36, 1.26, -4.22); a.rotation.z = 0.45; const h = cyl(0.11, 0.05, mat.label, 1.12, 1.5, -4.15); g.add(a, h, cyl(0.09, 0.01, lampM, 1.12, 1.472, -4.15)); }
  const mm = b(0.085, 0.17, 0.035, mat.yellow, 0, 0, 0, 0.01); mm.position.set(1.25, 0.985, -3.95); mm.rotation.set(Math.PI / 2, 0, 0.2); g.add(mm);
  // sur le plateau : cahier, tasse, multiprise ; chaise d'atelier
  g.add(at(b(0.21, 0.012, 0.29, mat.white, 0, 0, 0, 0.002), 1.75, 0.967, -4, 0.3), lathe([[0, 0], [0.036, 0], [0.04, 0.09], [0.036, 0.09], [0.033, 0.008], [0, 0.008]], M(0xb08a45, 0.4, 0, { clearcoat: 0.6 }), 2.1, 0.96, -4.2), ring(0.024, 0.006, M(0xb08a45, 0.4, 0, { clearcoat: 0.6 }), 2.158, 1.005, -4.2, 20).rotateX(-Math.PI / 2), b(0.36, 0.035, 0.05, mat.white, -0.3, 0.978, -4.38, 0.008), tube([[-0.13, 0.97, -4.38], [0.3, 0.965, -4.4], [1.2, 0.965, -4.36], [1.5, 0.97, -4.28]], 0.005, mat.dark));
  for (let i = 0; i < 5; i++) g.add(cyl(0.016, 0.004, mat.dark, -0.43 + i * 0.065, 0.996, -4.38, 0.016, 16));
  g.add(cyl(0.19, 0.06, mat.rubber, 1.9, 0.62, -3.35, 0.18), cyl(0.025, 0.5, mat.steel, 1.9, 0.34, -3.35)); for (let i = 0; i < 5; i++) { const a = i * 1.257; g.add(at(b(0.26, 0.03, 0.035, mat.dark, 0, 0, 0), 1.9 + Math.cos(a) * 0.13, 0.08, -3.35 + Math.sin(a) * 0.13, -a), cyl(0.025, 0.03, mat.rubber, 1.9 + Math.cos(a) * 0.26, 0.026, -3.35 + Math.sin(a) * 0.26).rotateX(Math.PI / 2)); }
  /* mur droit : accessoires suspendus ; meuble de stock ; banc d'attente ; plante */
  g.add(b(0.03, 1.4, 2.8, M(0x2b3d43, 0.9), 3.97, 1.7, -0.4));
  const pack = [['Câble USB-C', '#2f5560', (c) => { c.lineWidth = 9; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(64, 104, 34 - i * 9, 26 - i * 7, 0, 0, 7); c.stroke(); } c.fillRect(54, 130, 20, 26); }], ['Chargeur', '#8e6a3a', (c) => { c.fillRect(38, 76, 52, 60); c.fillRect(48, 60, 7, 18); c.fillRect(74, 60, 7, 18); }], ['Écouteurs', '#55665f', (c) => { c.lineWidth = 6; c.beginPath(); c.arc(64, 108, 34, Math.PI, 0); c.stroke(); c.fillRect(22, 104, 18, 34); c.fillRect(88, 104, 18, 34); }], ['Coque', '#7a3a34', (c) => { c.lineWidth = 7; c.strokeRect(40, 62, 48, 84); c.beginPath(); c.arc(54, 78, 6, 0, 7); c.fill(); }]].map(([t, col, pic]) => M(0xffffff, 0.45, 0, { clearcoat: 0.5, map: tex(128, 200, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#10181b'; c.beginPath(); c.ellipse(64, 13, 13, 5, 0, 0, 7); c.fill(); c.fillStyle = '#e9ece4'; c.font = '600 19px sans-serif'; c.textAlign = 'center'; c.fillText(t, 64, 44); c.fillStyle = 'rgba(12,18,20,.35)'; c.fillRect(12, 54, 104, 100); c.fillStyle = c.strokeStyle = '#e4e0cf'; pic(c); c.fillStyle = '#e4e0cf'; c.fillRect(74, 166, 46, 24); c.fillStyle = '#1b2116'; c.font = '700 17px sans-serif'; c.fillText({ 'Câble USB-C': 9, Chargeur: 19, Écouteurs: 15, Coque: 12 }[t] + ' €', 97, 184); }) }));
  const packG = new THREE.PlaneGeometry(0.13, 0.2).rotateY(-Math.PI / 2), hub = new THREE.Matrix4();
  pack.forEach((m, k) => { const im = new THREE.InstancedMesh(packG, m, 27); for (let i = 0; i < 9; i++) for (let d = 0; d < 3; d++) { const q = i * 4 + k; im.setMatrixAt(i * 3 + d, hub.makeRotationY((q * 7 % 5 - 2) * 0.03).setPosition(3.9 - d * 0.018, 1.22 + Math.floor(q / 9) * 0.32, -1.65 + (q % 9) * 0.31)); } im.castShadow = im.receiveShadow = true; root.add(im); });
  for (let q = 0; q < 36; q++) g.add(cyl(0.004, 0.12, mat.steel, 3.91, 1.312 + Math.floor(q / 9) * 0.32, -1.65 + (q % 9) * 0.31, 0.004, 8).rotateZ(Math.PI / 2));
  // affiches, horloge, extincteur, interrupteur
  g.add(sign(0.5, 0.7, 500, 700, (c, w, h) => { c.fillStyle = '#d9d3bd'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f5560'; c.fillRect(40, 40, w - 80, 380); c.strokeStyle = '#d9d3bd'; c.lineWidth = 10; c.strokeRect(180, 90, 140, 280); c.beginPath(); c.moveTo(180, 190); c.lineTo(240, 230); c.lineTo(215, 260); c.lineTo(320, 320); c.stroke(); c.fillStyle = '#1b2a30'; c.font = "600 58px 'Familjen Grotesk', sans-serif"; c.fillText('Réparer', 40, 510); c.fillText('avant de jeter', 40, 580); c.font = "500 28px 'Familjen Grotesk', sans-serif"; c.fillText('Devis gratuit au comptoir', 40, 640); }, 3.973, 1.85, 1.9, -Math.PI / 2), b(0.02, 0.74, 0.54, frame, 3.985, 1.85, 1.9));
  { const t = new Date(), H = new THREE.Group(), hand = (l, w, a, z) => { const p = new THREE.Group(); p.add(cube(w, l, 0.004, mat.dark, 0, l / 2, z)); p.rotation.z = -a; return p; }; H.add(cyl(0.17, 0.03, frame, 0, 0, 0).rotateX(Math.PI / 2), sign(0.31, 0.31, 256, 256, (c) => { c.fillStyle = '#e6e4da'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.fillStyle = '#1b2a30'; for (let i = 0; i < 60; i++) { c.save(); c.translate(128, 128); c.rotate(i * Math.PI / 30); c.fillRect(i % 5 ? -1 : -3, -118, i % 5 ? 2 : 6, i % 5 ? 8 : 20); c.restore(); } }, 0, 0, 0.0165), hand(0.08, 0.01, (t.getHours() % 12 + t.getMinutes() / 60) * Math.PI / 6, 0.02), hand(0.12, 0.007, t.getMinutes() * Math.PI / 30, 0.024)); H.position.set(-1.45, 2.35, -4.47); g.add(H); }
  g.add(cyl(0.07, 0.4, mat.red, -1.55, 1.05, -4.38), lathe([[0.07, 0], [0.05, 0.05], [0.02, 0.07], [0.02, 0.1], [0, 0.1]], mat.red, -1.55, 1.25, -4.38), b(0.1, 0.02, 0.03, mat.dark, -1.53, 1.36, -4.38), tube([[-1.55, 1.33, -4.34], [-1.45, 1.28, -4.32], [-1.45, 1.05, -4.32]], 0.009, mat.dark, 16), b(0.08, 0.1, 0.002, mat.label, -1.55, 1.05, -4.309));
  for (const [x, y] of [[-1.5, 0.35], [2.75, 0.35], [2.75, 1.25]]) g.add(b(0.085, 0.085, 0.012, mat.white, x, y, -4.468, 0.006), ...(y < 1 ? [cyl(0.026, 0.006, mat.label, x, y, -4.461).rotateX(Math.PI / 2), cyl(0.004, 0.003, mat.chip, x - 0.01, y, -4.457).rotateX(Math.PI / 2), cyl(0.004, 0.003, mat.chip, x + 0.01, y, -4.457).rotateX(Math.PI / 2)] : [b(0.034, 0.05, 0.01, mat.label, x, y, -4.461, 0.004)]));
  g.add(b(0.5, 2, 1.1, low, 3.72, 1, -3.9)); for (let i = 0; i < 4; i++) g.add(b(0.02, 0.44, 1.02, wall, 3.46, 0.27 + i * 0.48, -3.9), b(0.03, 0.02, 0.2, mat.steel, 3.44, 0.36 + i * 0.48, -3.9));
  for (const x of [3.42, 3.56, 3.7]) g.add(b(0.12, 0.04, 1.36, wood, x, SEAT.y - 0.02, SEAT.z)); for (const y of [0.64, 0.79]) g.add(b(0.03, 0.12, 1.36, wood, 3.82, y, SEAT.z)); // banc à lattes et dossier
  for (const z of [-0.56, 0.56]) g.add(b(0.4, 0.035, 0.05, frame, 3.57, SEAT.y - 0.055, SEAT.z + z), b(0.04, 0.42, 0.05, frame, 3.4, 0.21, SEAT.z + z), b(0.04, 0.86, 0.05, frame, 3.85, 0.43, SEAT.z + z), b(0.4, 0.03, 0.05, frame, 3.62, 0.12, SEAT.z + z));
  g.add(b(1.1, 0.012, 0.7, M(0x23282a, 1), 2.2, 0.008, 2.95));
  g.add(cyl(0.13, 0.32, M(0x8b5a42, 0.8), 3.6, 0.16, 2.9, 0.17)); const leaf = M(0x3f5f3a, 0.7, 0, { side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.07, 0.25, 0, 0.62); s.quadraticCurveTo(-0.07, 0.25, 0, 0); const o = new THREE.Mesh(new THREE.ShapeGeometry(s, 8), leaf); o.position.set(3.6, 0.3, 2.9); o.rotation.set(0.25 + (i % 4) * 0.16, i * 2.4, 0, 'YXZ'); o.castShadow = true; g.add(o); }

  /* rue : trottoirs, chaussée, lampadaire, immeubles du kit */
  const pave = tex(1024, 512, (c, w, h) => { const q = rand(6); for (let y = 0; y < 4; y++) for (let x = -1; x < 9; x++) { const v = 104 + q() * 16; c.fillStyle = `rgb(${v},${v + 3},${v + 4})`; c.fillRect(x * 128 + (y % 2) * 64 + 2, y * 128 + 2, 124, 124); } for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(0,0,0,${q() * 0.16})`; c.fillRect(q() * w, q() * h, 2, 2); } }), tar = tex(512, 512, (c, w, h) => { const q = rand(12); c.fillStyle = '#2a2d30'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const v = q() < 0.5 ? 0 : 190; c.fillStyle = `rgba(${v},${v},${v},${q() * 0.16})`; c.fillRect(q() * w, q() * h, 2, 2); } });
  for (const [t, x, y] of [[pave, 15, 1.7], [tar, 20, 2.4]]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); }
  const walk = M(0xffffff, 0.95, 0, { map: pave }), road = M(0xffffff, 0.92, 0, { map: tar });
  g.add(b(60, 0.14, 0.14, M(0x8b8f90, 0.9), 0, -0.065, 6.93), b(60, 0.14, 0.14, M(0x8b8f90, 0.9), 0, -0.065, 13.87));
  { const bin = lathe([[0.2, 0], [0.24, 0.8], [0.26, 0.82], [0.26, 0.86], [0.22, 0.86], [0.2, 0.1], [0, 0.1]], frame, 3.6, 0, 6.2); g.add(bin); const pot = (x) => { g.add(b(0.5, 0.42, 0.42, low, x, 0.21, 4), b(0.46, 0.03, 0.38, mat.wood, x, 0.41, 4)); const q = rand(x * 10 + 90), leafs = M(0x46653c, 0.8); for (let i = 0; i < 34; i++) { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 + q() * 0.05, 0), leafs); o.position.set(x + (q() - 0.5) * 0.4, 0.45 + q() * 0.26, 4 + (q() - 0.5) * 0.32); o.castShadow = true; g.add(o); } }; pot(1.3); pot(3.2); }
  g.add(b(60, 0.12, 3.4, walk, 0, -0.06, 5.2), b(60, 0.1, 7, road, 0, -0.17, 10.4), b(60, 0.12, 3, walk, 0, -0.06, 15.4));
  for (let i = 0; i < 12; i++) g.add(b(2, 0.01, 0.12, mat.label, -27 + i * 5, -0.115, 10.4, 0.002));
  for (const x of [-6.5, 7]) { const top = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), lampM); top.position.set(x, 4, 6.5); g.add(cyl(0.05, 4, frame, x, 2, 6.5, 0.035), cyl(0.12, 0.3, frame, x, 0.15, 6.5), top); }
  const K = globalThis.BuildingKit(THREE);
  const put = (x, z, yaw, o, m) => { const acc = K.acc(), mats = K.materials(m); acc.at(x, -0.02, z, yaw); K.building(acc, o); K.setNight(mats, 0.8); city.add(K.group(acc.geometries(), mats)); };
  [[-17, 11, 9, '#c9b28e', 'brick'], [-5, 12, 12, '#d6cbb5', 'stucco'], [7, 11, 9, '#b9897a', 'brick'], [18.5, 11, 12, '#cfc7b8', 'stucco']].forEach(([x, w, h, c, st], i) => put(x, 21.5, Math.PI, { w, d: 9, h, roof: 'gable', shop: i % 2 === 0, shutters: i % 2 === 1, door: '+z', balcony: i % 2 ? 'alt' : undefined }, { wall: c, style: st, roof: 'slate' }));
  put(-10.3, -1, 0, { w: 12, d: 9, h: 9, roof: 'gable', shutters: true, door: '+z' }, { wall: '#bfae94', style: 'stucco', roof: 'slate' });
  put(10.3, -1, 0, { w: 12, d: 9, h: 9, roof: 'gable', shop: true, door: '+z' }, { wall: '#a9796a', style: 'brick', roof: 'slate' });
  { const acc = K.acc(), mats = K.materials({ wall: '#cdbfa6', style: 'stucco', roof: 'slate' }); acc.at(0, 3.25, -1, 0); K.building(acc, { w: 8.5, d: 9, h: 6, roof: 'gable', shutters: true, door: false }); K.setNight(mats, 0.8); city.add(K.group(acc.geometries(), mats)); }
  weld(g);

  /* lumières : intérieur chaud, soir dehors */
  scene.add(new THREE.HemisphereLight(0xb9cdd6, 0x4a3a2c, 0.7));
  { const l = new THREE.PointLight(0xffe0b4, 21, 11, 1.7); l.position.set(0.3, 2.2, -1.6); scene.add(l); } // une lampe par salle : chaque lampe coûte environ 2 ms par image
  { const l = new THREE.PointLight(0xffe0b4, 16, 9, 1.7); l.position.set(0, 2.4, -6.8); scene.add(l); }
  const key = new THREE.SpotLight(0xffe2ba, 45, 12, 1.05, 0.8, 1.7); key.position.set(-0.4, 3, 1.7); key.target.position.set(-0.2, 0, 1.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 0.3; key.shadow.camera.far = 9; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02; scene.add(key, key.target);
  const street = new THREE.PointLight(0xffc98a, 40, 16, 1.7); street.position.set(-3, 4.2, 7.2); scene.add(street);
  const sky = tex(16, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0f1b27'); q.addColorStop(0.55, '#2c4152'); q.addColorStop(0.8, '#8a7466'); q.addColorStop(1, '#3a3a3c'); c.fillStyle = q; c.fillRect(0, 0, w, h); });
  scene.background = sky;
  return { door, back, slots, bench: { x: 0.6, y: 0.98, z: -4 }, pc };
}
