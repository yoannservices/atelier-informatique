/* L'appareil sur l'établi, en pièces détachées. 1 unité = 1 cm. Dos vers +y, haut vers -z. Cotes des vis et nappes : src/data/devices.js. */
import * as THREE from 'three';
import { KINDS } from '../data/devices.js';
import { pieces } from '../logic/build.js';
import { COMPUTERS, lead, glow } from './computers.js';
import { M, mat, tex, box, cube, cyl, lathe, ring, slab, at, print, pcb, chip, can, smd, ribbon, weld, smooth, fuzz } from './kit.js';

/* ---------- contours ----------
   L'objet est inscrit au pochoir, puis sa coque gonflée n'est peinte qu'en dehors. Il faut un renderer avec stencil. */
const flat = (more) => { const m = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 1, ...more }); m.userData.noLod = true; return m; };
const MASK = flat({ colorWrite: false, stencilZPass: THREE.ReplaceStencilOp });
const hull = (color, w) => { const m = flat({ color, side: THREE.DoubleSide, stencilFunc: THREE.NotEqualStencilFunc }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(3)};`); }; m.customProgramCacheKey = () => 'hull' + w; return m; };
const GUIDE = hull(0xe2ff70, 0.14), HOVER = hull(0xffffff, 0.09), RING = new THREE.RingGeometry(0.42, 0.56, 40).rotateX(-Math.PI / 2);
/* les anneaux des vis ne passent pas par le pochoir : la coque survolée les effacerait */
const RINGS = new Map([GUIDE, HOVER].map((m) => [m, flat({ color: m.color, side: THREE.DoubleSide, stencilWrite: false })]));
class Outline {
  constructor(meshes, round) { this.round = round; this.set = meshes.flatMap((o) => { const twin = (g, m, r) => { const t = new THREE.Mesh(g, m); t.renderOrder = round ? r + 2 : r; t.raycast = () => {}; t.visible = false; t.userData.noLod = true; o.add(t); return t; }; return [twin(o.geometry, MASK, 50), twin(round ? RING : smooth(o.geometry), GUIDE, 51)]; }); }
  show(m) { if (m === this.m) return; this.m = m; this.set.forEach((t, i) => { t.visible = !!m; if (i % 2 && m) t.material = this.round ? RINGS.get(m) : m; }); }
}

/* ---------- morceaux ---------- */
const lens = (r, x, y, z) => [ring(r, r * 0.13, mat.steel, x, y + 0.05, z), cyl(r * 0.96, 0.08, mat.chip, x, y, z), cyl(r * 0.62, 0.1, mat.glass, x, y + 0.005, z), ring(r * 0.5, r * 0.05, mat.blue, x, y + 0.052, z), cyl(r * 0.22, 0.11, mat.blue, x, y + 0.004, z)];
const flash = (x, y, z, r = 0.2) => [cyl(r, 0.05, M(0xe9dcae, 0.35, 0, { clearcoat: 1 }), x, y, z), ring(r, 0.025, mat.steel, x, y + 0.02, z)];
const usb = (x, y, z) => { const s = slab(0.98, 0.4, 0.18, 0.95, mat.steel, [0.84, 0.27, 0.12]); s.rotation.x = Math.PI / 2; s.position.set(x, y, z - 0.45); return [s, cube(0.6, 0.06, 0.6, mat.chip, x, y, z - 0.1), cube(0.95, 0.36, 0.08, mat.chip, x, y, z - 0.42), ...[-0.42, 0.42].map((d) => cube(0.16, 0.05, 0.3, mat.tin, x + d * 1.25, y - 0.17, z - 0.2))]; };
const cellLabel = (model, lines) => tex(256, 384, (c, w, h) => { c.fillStyle = '#d9dbd6'; c.fillRect(0, 0, w, h); c.fillStyle = '#20262a'; c.font = '600 32px sans-serif'; c.fillText(model.name.split(' ')[0], 20, 50, 160); c.font = '21px sans-serif'; ['Li-ion', ...lines, '', 'Ne pas percer', 'Ne pas plier'].forEach((s, i) => c.fillText(s, 20, 88 + i * 30)); c.fillRect(20, 306, 216, 3); for (let i = 0; i < 44; i++) c.fillRect(20 + i * 5, 318, (i * 7) % 4 + 1, 44); c.strokeStyle = '#20262a'; c.lineWidth = 3; c.strokeRect(186, 20, 46, 46); c.beginPath(); c.moveTo(192, 60); c.lineTo(226, 26); c.stroke(); });
const cell = (w, d, x, z) => [box(w, 0.42, d, mat.cell, x, 0.5, z, 0.14), cube(w * 0.98, 0.3, 0.05, mat.dark, x, 0.5, z - d / 2 - 0.02), box(w * 0.7, 0.05, 0.34, mat.dark, x, 0.66, z - d / 2 + 0.14, 0.02), ...[-0.3, 0.3].map((k) => box(0.5, 0.02, 0.5, mat.white, x + k * w, 0.62, z + d / 2 + 0.12, 0.008))];
const back = (w, d, r) => { const foil = tex(256, 512, (c, W, H) => { c.fillStyle = '#3d4245'; c.fillRect(0, 0, W, H); c.fillStyle = '#565d60'; c.fillRect(14, 40, W - 28, H - 150); c.strokeStyle = '#2b2f31'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(14, 60 + i * 40); c.lineTo(W - 14, 60 + i * 40); c.stroke(); } c.fillStyle = '#c9cdca'; c.fillRect(160, 300, 74, 36); c.fillStyle = '#222'; for (let i = 0; i < 16; i++) c.fillRect(166 + i * 4, 306, (i * 5) % 3 + 1, 24); }), p = print(w - 0.7, d - 0.9, M(0xffffff, 0.5, 0.5, { map: foil }), 0, 0.212, 0); p.receiveShadow = true; return [slab(w, d, r, 0.12, mat.glass), box(w - 0.5, 0.08, d - 0.8, mat.plate, 0, 0.17, 0, 0.03), p]; };
const frame = (w, d, r, wall) => { const o = slab(w, d, r, 0.72, mat.steel, [w - wall, d - wall, r - 0.25], 0.06); o.position.y = 0.1; const x = w / 2; return [o, ...[-1, 1].flatMap((s) => [cube(0.02, 0.6, 0.12, mat.dark, s * (x + 0.002), 0.46, -d * 0.33), cube(0.02, 0.6, 0.12, mat.dark, s * (x + 0.002), 0.46, d * 0.33)]), box(0.12, 0.2, 1.5, mat.steel, x + 0.03, 0.45, -d * 0.2), box(0.12, 0.2, 0.8, mat.steel, x + 0.03, 0.45, -d * 0.07), ...[-1.9, -1.6, -1.3, 1.3, 1.6, 1.9].map((q) => { const h = cyl(0.07, 0.02, mat.chip, q, 0.46, d / 2 + 0.002, 0.07, 12); h.rotation.x = Math.PI / 2; return h; })]; };
const ink = (model, a) => (new THREE.Color(model.color).getHSL({}, THREE.SRGBColorSpace).l > 0.5 ? `rgba(20,28,32,${a})` : `rgba(255,255,255,${a})`);
const logo = (model, size = 44) => tex(512, 128, (c, w) => { c.fillStyle = ink(model, 0.6); c.font = `600 ${size * 1.3}px sans-serif`; c.textAlign = 'center'; c.fillText(model.name.split(' ')[0], w / 2, 82, w); });
const small = (model) => tex(512, 64, (c, w) => { c.fillStyle = ink(model, 0.4); c.font = '20px sans-serif'; c.textAlign = 'center'; c.fillText(`${model.name}   5 V 3 A   IMEI 35 2099 00 17614 8`, w / 2, 38); });

/* ---------- les trois appareils ----------
   fixed : châssis et carte. parts : maillages par pièce. film : place du film bleu des pièces neuves. tray : décalage une fois déposée.
   screwY : hauteur des vis. plug : [hauteur, dx, dz] vers où part la nappe. */
const SHAPES = {
  tel(model) {
    const body = M(model.color, 0.5, 0.05, { clearcoat: 0.35, clearcoatRoughness: 0.4, bumpMap: fuzz, bumpScale: 0.25 });
    return {
      fixed: [...frame(7.7, 15.4, 1.05, 0.6), ...pcb(6.6, 3.2, 0, 0.32, -4.95), ...pcb(1.1, 7.4, 2.75, 0.32, 0.3), ...can(1.4, 1.5, 2.45, 0.44, -4.2), ...can(1.2, 1.1, -2.5, 0.44, -5.7), ...chip(0.8, 0.8, -2.6, 0.42, -4.3), ...chip(0.55, 0.8, 2.8, 0.42, -1.6), ...can(0.6, 1.2, 2.8, 0.42, 0.5), ...smd(2.3, -3.1, 3.2, -2.2, 0.37, 12, 4), ...smd(2.3, 1.4, 3.2, 3, 0.37, 14, 7), ...smd(-1.9, -4.2, -0.8, -3.5, 0.37, 8, 9), ...smd(0.9, -4.5, 1.6, -3.5, 0.37, 8, 12)],
      parts: {
        ecran: back(7.3, 15, 0.95),
        batterie: [...cell(4.4, 6.4, -0.35, 0.35), print(3, 4.4, cellLabel(model, ['3,85 V', '3 200 mAh', '12,3 Wh']), -0.35, 0.716, 0.6)],
        port: [...pcb(5, 1.5, 0, 0.36, 6), ...usb(0, 0.52, 7), ...chip(0.5, 0.5, 1, 0.46, 5.7), ...can(0.5, 0.5, -1, 0.48, 5.7), ...smd(-0.6, 5.35, 0.6, 5.8, 0.41, 7, 3), cyl(0.22, 0.12, mat.tin, 2.2, 0.47, 5.6), cyl(0.05, 0.13, mat.chip, 2.2, 0.475, 5.6)],
        hp: [box(2.7, 0.3, 1.1, mat.dark, 0.1, 0.62, -5.6, 0.1), slab(1.7, 0.55, 0.2, 0.03, mat.mesh), box(1.9, 0.02, 0.75, mat.tin, -0.2, 0.775, -5.6, 0.008)].map((o, i) => (i === 1 ? at(o, -0.2, 0.785, -5.6) : o)),
        dos: [slab(7.5, 15.2, 1, 0.16, body, null, 0.05), slab(3.1, 3.1, 1.5, 0.05, body).translateY(0.14).translateZ(-4.6), ...lens(1.1, 0, 0.2, -4.6), ...flash(2.1, 0.17, -4.6), ...[-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((x) => slab(0.14, 0.7, 0.06, 0.01, mat.chip)).map((o, i) => at(o, -1.2 + i * 0.4, 0.156, 5.6)), print(4, 1, logo(model), 0, 0.166, 1), print(4.6, 0.58, small(model), 0, 0.166, 4.4)],
      },
      film: { ecran: [-2, 0.23, 4.4], batterie: [-0.35, 0.73, -2.3], port: [-1.9, 0.43, 5.5], hp: [-0.6, 0.83, -5.2], dos: [0, 0.18, 3] },
      tray: { dos: [-8.3, 0, 0], ecran: [8.3, 0, 0], batterie: [-8.3, 0.35, 2.4], port: [-5.2, 0, 5.6], hp: [4.6, -0.4, 17.2] },
      screwY: { dos: 0.98, port: 0.44, hp: 0.8 }, plug: { batterie: [0.46, 0, 0.7], port: [0.44, 0, 0.85], hp: [0.5, 0, -0.6], ecran: [0.46, 0, 1] },
    };
  },
  smart(model) {
    const body = M(model.color, 0.16, 0.1, { clearcoat: 1, clearcoatRoughness: 0.05 }), isle = slab(3, 3.2, 0.75, 0.1, body, null, 0.03);
    return {
      fixed: [...frame(7.3, 15.2, 1.1, 0.5), box(0.12, 0.2, 0.9, mat.dark, 3.68, 0.45, 1, 0.03)],
      board: [...pcb(6.5, 4, 0, 0.32, -5.1), ...pcb(0.9, 7.2, 2.85, 0.32, 0.5), ...can(1.2, 1.1, -2.4, 0.44, -3.75), ...chip(0.7, 0.7, -0.9, 0.42, -3.7), ...can(0.6, 1.6, 2.85, 0.42, -1.6), ...chip(0.5, 0.7, 2.85, 0.42, 0.2), ...smd(2.55, 0.8, 3.15, 3.8, 0.37, 26, 5), ...smd(0.2, -6.9, 3, -6.6, 0.37, 9, 8), ...smd(-0.2, -3.6, 2.4, -3.3, 0.37, 9, 14), ...chip(0.7, 0.6, 1.9, 0.42, -5.6), ...smd(1.4, -5.2, 3, -4.9, 0.37, 12, 6)],
      parts: {
        ecran: back(6.9, 14.8, 1),
        batterie: [...cell(5.1, 6.9, -0.65, 0.5), print(3.2, 4.8, cellLabel(model, ['3,88 V', '4 600 mAh', '17,8 Wh']), -0.65, 0.716, 0.8)],
        port: [...pcb(4.1, 2.2, -1.1, 0.36, 5.75), ...usb(0, 0.52, 7), ...chip(0.55, 0.55, -1.9, 0.46, 5.8), ...can(0.7, 0.7, 0.2, 0.48, 5.3), ...smd(-2.4, 6.3, -0.7, 6.7, 0.41, 14, 2), cyl(0.2, 0.12, mat.tin, -2.4, 0.47, 5.2), cyl(0.05, 0.13, mat.chip, -2.4, 0.475, 5.2)],
        hp: [box(2, 0.34, 1.9, mat.dark, 2.2, 0.58, 5.9, 0.12), at(slab(1.2, 0.7, 0.2, 0.03, mat.mesh), 2.1, 0.75, 6.1), box(0.8, 0.02, 0.5, mat.tin, 1.8, 0.752, 5.3, 0.008)],
        camera: [box(2.4, 0.3, 2.6, mat.dark, -1.9, 0.52, -5.75, 0.08), box(2.2, 0.03, 2.4, mat.can, -1.9, 0.67, -5.75, 0.01), ...[-6.4, -5.1].flatMap((z) => [cyl(0.5, 0.12, mat.steel, -1.9, 0.72, z), cyl(0.4, 0.14, mat.glass, -1.9, 0.72, z), ring(0.24, 0.02, mat.blue, -1.9, 0.79, z)])],
        cache: [slab(3.3, 3, 0.2, 0.05, mat.can), box(1.4, 0.03, 0.7, mat.steel, 1.9, 0.8, -5.7, 0.01), box(2.2, 0.03, 0.6, mat.dark, 1.5, 0.8, -4.4, 0.01)].map((o, i) => (i ? o : at(o, 1.55, 0.74, -5.05))),
        dos: [slab(7.1, 15, 1.05, 0.14, body, null, 0.05), at(isle, -1.75, 0.12, -5.4), ...lens(0.62, -1.75, 0.24, -6.1), ...lens(0.62, -1.75, 0.24, -4.7), ...flash(-0.75, 0.22, -5.4, 0.15), cyl(0.05, 0.02, mat.chip, -0.75, 0.215, -4.8), print(4, 1, logo(model), 0, 0.146, 1.4), print(4.2, 0.52, small(model), 0, 0.146, 5.6)],
      },
      film: { ecran: [-2, 0.23, 4.4], batterie: [-0.65, 0.73, -2.4], port: [-1.2, 0.43, 4.95], hp: [2.2, 0.77, 6.7], camera: [-1.9, 0.7, -5.75], cache: [0.6, 0.8, -4], dos: [0, 0.16, 3.4] },
      tray: { dos: [-8.1, 0, 0], ecran: [8.1, 0, 0], batterie: [-7.6, 0.2, 1.6], port: [-4.4, -0.2, 5.9], hp: [2.6, -0.3, 5.9], camera: [-7.8, -0.3, 17.5], cache: [7.6, -0.65, 16.8] },
      screwY: { cache: 0.82, port: 0.44, hp: 0.78 }, plug: { batterie: [0.46, 0, 1.5], port: [0.44, 0, 0.6], hp: [0.46, 0, 0.7], ecran: [0.46, 0, 1.4], camera: [0.46, -1.2, 0] },
    };
  },
  /* téléphone créé de zéro : le smartphone, carte mère en pièce, selon les pièces choisies */
  mtel(model, build) {
    const S = SHAPES.smart(model), p = pieces(build, 'mtel'), rgb = model.rgb ? glow(model.rgb) : null, eyes = { c12: 1, c50: 2, c108: 3 }[p.camera?.id] || 2, coque = p.coque?.id, spots = [[-1.75, -6.1], [-1.75, -4.7], [-0.75, -5.4]].slice(0, eyes);
    const body = coque === 'verre' || !coque ? M(model.color, 0.12, 0.1, { clearcoat: 1, clearcoatRoughness: 0.04 }) : M(model.color, coque === 'solide' ? 0.85 : 0.5, 0.05, { bumpMap: fuzz, bumpScale: coque === 'solide' ? 0.5 : 0.2 });
    S.parts.cm = S.board; S.sock = { ecran: 'cm', batterie: 'cm', camera: 'cm' };
    S.parts.camera = [box(2.4, 0.3, 2.6, mat.dark, -1.9, 0.52, -5.75, 0.08), box(2.2, 0.03, 2.4, mat.can, -1.9, 0.67, -5.75, 0.01), ...[[-2.35, -6.35], [-2.35, -5.15], [-1.25, -5.75]].slice(0, eyes).flatMap(([x, z]) => [cyl(0.46, 0.12, mat.steel, x, 0.72, z), cyl(0.36, 0.14, mat.glass, x, 0.72, z), ring(0.22, 0.02, mat.blue, x, 0.79, z)])];
    S.parts.batterie = [...cell(5.1, 6.9, -0.65, 0.5), print(3.2, 4.8, cellLabel(model, ['3,88 V', p.batterie ? p.batterie.name : '', p.port ? `Charge ${p.batterie.w} W` : '']), -0.65, 0.716, 0.8)];
    if (p.hp?.id === 'stereo') S.parts.hp.push(ring(0.55, 0.05, mat.brass, 2.1, 0.79, 6.1));
    S.parts.dos = [slab(7.1, 15, 1.05, 0.14, body, null, 0.05), at(eyes === 1 ? slab(1.9, 1.9, 0.94, 0.1, body, null, 0.03) : slab(3, 3.2, 0.75, 0.1, coque === 'verre' ? mat.glass : body, null, 0.03), -1.75, 0.12, eyes === 1 ? -6.1 : -5.4), ...spots.flatMap(([x, z]) => lens(eyes === 3 ? 0.52 : 0.62, x, 0.24, z)), ...flash(eyes === 1 ? -0.35 : -0.72, eyes === 1 ? 0.16 : 0.22, eyes === 1 ? -6.1 : -6.45, 0.13), print(4, 1, logo(model), 0, 0.146, 1.4), print(4.2, 0.52, small(model), 0, 0.146, 5.6),
      ...(coque === 'solide' ? [-1, 1].flatMap((x) => [-1, 1].map((z) => box(1.7, 0.34, 1.7, mat.rubber, x * 2.85, 0.1, z * 6.8, 0.16))) : []), ...(rgb ? [ring(eyes === 1 ? 1.05 : 0.2, 0.05, rgb, -1.75, 0.2, eyes === 1 ? -6.1 : -3.95), box(0.12, 0.05, 6, rgb, 3, 0.15, 1.5, 0.02)] : [])];
    S.film.cm = [1.9, 0.5, -5.6]; S.tray.cm = [16.4, 0, 1.4]; S.tray.dos = [-16.4, 0, 0]; S.tray.ecran = [8.4, 0, 0]; S.screwY.cm = 0.44; S.k = 1.3; S.dish = 13; return S;
  },
  tab(model) {
    const body = M(model.color, 0.38, 0.55, { bumpMap: fuzz, bumpScale: 0.12 });
    return {
      fixed: [...frame(13.8, 20.4, 1.2, 0.6), ...pcb(10, 4, -1, 0.32, -7.6), ...can(2, 1.7, 0.2, 0.44, -8.5), ...can(1.5, 1.3, 2.7, 0.44, -8.6), ...chip(1, 1, -1.6, 0.42, -6.4), ...chip(0.8, 0.8, 1.3, 0.42, -6.8), ...smd(-3, -9.4, -1, -8.3, 0.37, 26, 5), ...smd(-3.2, -6.7, -2.4, -5.8, 0.37, 10, 8), ...smd(1.9, -7.6, 3.6, -6.8, 0.37, 18, 14), ...pcb(1, 11, -6.2, 0.32, 0.2), ...smd(-6.5, -4, -5.9, 4.5, 0.37, 30, 11), ribbon(0.5, [[-6.2, 0.4, 5.6], [-6.1, 0.55, 6.1], [-5.8, 0.4, 6.6]])],
      parts: {
        ecran: back(13.2, 19.8, 1.1),
        batterie: [...cell(5.6, 10, -2.75, 0.4), ...cell(5.6, 10, 3.05, 0.4), print(3.4, 5.1, cellLabel(model, ['3,8 V', '7 800 mAh', '29,6 Wh']), -2.75, 0.716, 0.6), box(1.8, 0.1, 0.7, mat.blue, 0.1, 0.66, -4.9, 0.03)],
        port: [...pcb(4.6, 2.8, 1, 0.36, 8.1), ...usb(0, 0.52, 9.6), ...chip(0.7, 0.7, 2, 0.46, 8.4), ...can(0.8, 0.8, 0.1, 0.48, 8), ...smd(-1, 8.6, 2.9, 9.2, 0.41, 22, 2)],
        hp: [box(4.7, 0.4, 2.3, mat.dark, -4.1, 0.58, 8.3, 0.15), at(slab(3, 1, 0.3, 0.03, mat.mesh), -4.1, 0.78, 8.6), box(1.5, 0.02, 0.4, mat.tin, -4.1, 0.782, 7.6, 0.008)],
        camera: [box(1.7, 0.3, 1.7, mat.dark, -5.3, 0.52, -8.4, 0.08), box(1.5, 0.03, 1.5, mat.can, -5.3, 0.67, -8.4, 0.01), cyl(0.55, 0.12, mat.steel, -5.3, 0.72, -8.4), cyl(0.44, 0.14, mat.glass, -5.3, 0.72, -8.4), ring(0.27, 0.02, mat.blue, -5.3, 0.79, -8.4)],
        bouton: [...pcb(1, 2.6, 5.9, 0.36, -7), box(0.3, 0.3, 1.1, mat.steel, 6.4, 0.5, -7.6, 0.06), box(0.4, 0.2, 0.5, mat.chip, 6.05, 0.5, -7.6, 0.04), ...smd(5.55, -7, 5.8, -6.4, 0.41, 4, 2)],
        dos: [slab(13.6, 20.2, 1.15, 0.16, body, null, 0.05), cube(13.3, 0.012, 0.1, mat.plate, 0, 0.158, -7), ...lens(0.65, -5.3, 0.2, -8.4), ...flash(-3.9, 0.17, -8.4, 0.16), print(6, 1.5, logo(model), 0, 0.167, 0), print(6, 0.75, small(model), 0, 0.167, 8.4)],
      },
      film: { ecran: [-2, 0.23, 7], batterie: [3.05, 0.73, -2.8], port: [1, 0.43, 7.1], hp: [-4.1, 0.8, 7.1], camera: [-5.3, 0.7, -7.8], bouton: [5.9, 0.43, -6.6], dos: [0, 0.18, 4] },
      tray: { dos: [-14.6, 0, 0], ecran: [14.6, 0, 0], batterie: [-14.8, 0.35, 0], port: [5.4, -0.2, 6], hp: [-4.4, -0.3, 6.2], camera: [-10, -0.3, 22.6], bouton: [8, -0.25, 21.6] },
      screwY: { bouton: 0.44, port: 0.44, hp: 0.8 }, plug: { batterie: [0.46, 0, 1], port: [0.44, 0, 0.8], hp: [0.46, 0, 0.9], ecran: [0.46, 0, 1.3], camera: [0.46, -1.5, 0], bouton: [0.46, 1.2, 0] },
    };
  },
};

const THREAD = [[0, -0.44], [0.05, -0.4], ...Array.from({ length: 9 }, (_, i) => [i % 2 ? 0.095 : 0.07, -0.37 + i * 0.037]), [0.08, -0.03]];
const HEAD = [[0.07, -0.03], [0.19, -0.03], [0.215, 0], [0.205, 0.04], [0.15, 0.075], [0, 0.085]];

const CLAIM = { sec: M(0x8b8d89, 0.95), ok: M(0xb9bdbb, 0.45), peu: M(0xb9bdbb, 0.45), trop: M(0xb9bdbb, 0.45) }, SPREAD = { sec: 0.8, ok: 0.62, peu: 0.34, trop: 1.05, non: 0 };

export class DeviceModel {
  constructor(model, build) {
    const defs = KINDS[model.kind].parts, S = (SHAPES[model.kind] || COMPUTERS[model.kind])(model, build);
    this.root = new THREE.Group(); this.parts = {}; this.screws = {}; this.plugs = {}; this.film = {}; this.lines = {}; this.v = new THREE.Vector3(); this.tray = S.tray; this.kind = S.ext ? 'pc' : model.kind; this.build = build; this.k = S.k || (model.kind === 'tab' ? 1.32 : 1); this.dish = S.dish || (model.kind === 'tab' ? 14 : 11.7); this.lid = S.lid || 0.8; this.lift = S.lift || 0.3; this.tails = {}; this.rotors = []; this.ext = {};
    const fixed = new THREE.Group(); fixed.add(...S.fixed, ...(model.kind === 'smart' ? S.board : [])); this.root.add(weld(fixed));
    if (S.cpu) { // puce à nu sous le radiateur, et sa pâte
      const [x, y, z, w] = S.cpu, c = this.cpu = box(w, 0.14, w, mat.steel, x, y, z, 0.05); c.userData = { paste: true }; this.root.add(c); this.lines.paste = new Outline([c]);
      this.claim = cyl(w / 2, 0.05, CLAIM.ok, x, y + 0.09, z); this.claim.userData = { paste: true }; this.root.add(this.claim);
    }
    for (const [k, a] of Object.entries(S.ext || {})) { const g = this.ext[k] = lead(...a); g.children.forEach((o) => { o.userData = { ext: k }; }); this.lines['ext' + k] = new Outline(g.children.slice(0, 1)); g.position.x = -2.6; this.root.add(g); }
    for (const [id, p] of Object.entries(defs)) {
      const g = this.parts[id] = new THREE.Group(); g.add(...S.parts[id]); g.traverse((n) => { n.userData.part = id; }); weld(g); if (id === 'cpu') g.add(this.cpu, this.claim); this.root.add(g); g.traverse((o) => { if (o.name === 'rotor') this.rotors.push(o); });
      this.lines['part' + id] = new Outline(g.children.filter((o) => o.isMesh && o.geometry.type !== 'PlaneGeometry'));
      const f = this.film[id] = box(1.1, 0.02, 0.5, mat.film, ...S.film[id], 0.01); f.castShadow = false; f.userData.part = id; g.add(f);
      const y = S.screwY[id], home = id === 'dos' ? this.lid : 0;
      this.screws[id] = p.screws.map(([x, z], i) => {
        const hole = lathe([[0.3, 0.02], [0.24, 0.022], [0.2, -0.02], [0, -0.02]], mat.chip, x, y - home, z, 24); hole.material = mat.chip; hole.userData = { screw: id, i }; g.add(hole);
        const s = new THREE.Group(); s.add(lathe(HEAD, mat.steel, 0, 0, 0, 28), lathe(THREAD, mat.steel, 0, 0, 0, 14), box(0.25, 0.03, 0.05, mat.chip, 0, 0.073, 0, 0.005), box(0.05, 0.03, 0.25, mat.chip, 0, 0.073, 0, 0.005));
        s.children.forEach((o) => { o.userData = { screw: id, i }; }); s.userData.home = new THREE.Vector3(x, y, z); this.root.add(s); this.lines['screw' + id + i] = new Outline(s.children.slice(0, 1), true); return s;
      });
      if (p.plug) {
        const c = new THREE.Group(), [py, dx, dz] = S.plug[id], side = Math.abs(dx) > Math.abs(dz), W = 0.95, D = 0.46, wire = S.tail?.[id], q = (w, h, d, m, x, yy, z) => (side ? cube(d, h, w, m, z, yy, x) : cube(w, h, d, m, x, yy, z)), e = Math.sign(dx + dz) * 0.2;
        c.add(side ? box(D, 0.16, W, mat.chip, 0, 0.05, 0, 0.04) : box(W, 0.16, D, mat.chip, 0, 0.05, 0, 0.04), q(0.82, 0.02, 0.3, mat.tin, 0, 0.135, 0), ...Array.from({ length: 9 }, (_, i) => [-1, 1].map((s) => q(0.04, 0.03, 0.08, mat.gold, -0.36 + i * 0.09, 0.0, s * 0.24))).flat(),
          ...(wire ? [] : [ribbon(0.62, side ? [[e, 0.06, 0], [dx * 0.45, 0.13, 0], [dx, 0.02, 0]] : [[0, 0.06, e], [0, 0.13, dz * 0.45], [0, 0.02, dz]])]));
        c.children.forEach((o) => { o.userData = { plug: id }; }); if (wire) { const t = this.tails[id] = new THREE.Group(); t.add(...wire); t.position.set(-p.plug[0], -py, -p.plug[1]); t.children.forEach((o) => { o.userData = { plug: id }; }); weld(t); }
        weld(c); if (wire) c.add(this.tails[id]); c.position.set(p.plug[0], py, p.plug[1]); c.userData.y = py; g.add(c); this.plugs[id] = c;
        this.lines['plug' + id] = new Outline(c.children.filter((o) => o.material === mat.chip));
        if (S.lid || p.plug[1] < 0 || id === 'ecran') { const base = cube(1, 1, 1, mat.white); base.scale.set(side ? 0.5 : 1, 0.05, side ? 1 : 0.5); base.position.set(p.plug[0], S.lid ? py - 0.06 : 0.385, p.plug[1]); const on = this.parts[S.sock?.[id]]; if (on) base.userData.part = S.sock[id]; (on || this.root).add(base); } // embase restée sur la carte
      }
    }
  }
  /* entoure : les éléments à enlever (couleur de l'afficheur) et celui que vise la souris (blanc) */
  mark(guide, hover) {
    const key = (u) => (u.paste ? 'paste' : u.ext ? 'ext' + u.ext : u.screw ? 'screw' + u.screw + u.i : u.plug ? 'plug' + u.plug : 'part' + u.part), on = new Map(guide.map((u) => [key(u), GUIDE]));
    if (hover) on.set(key(hover), HOVER);
    for (const [k, l] of Object.entries(this.lines)) l.show(on.get(k) || null);
  }
  /* anime vers l'état ; hold : vis tenue ou dose de pâte ; spin : ventilateurs en marche */
  update(ph, dt, hold, spin) {
    const k = 1 - Math.exp(-dt * 9); let n = 0;
    for (const r of this.rotors) r.rotation.y += spin ? dt * 21 : 0;
    for (const [e, g] of Object.entries(this.ext)) g.position.x += ((ph.ext[e] ? 0 : -2.6) - g.position.x) * k;
    if (this.cpu) { const d = hold?.i === 'dose' ? 0.05 + hold.p * 1.05 : SPREAD[ph.paste]; this.claim.visible = ph.parts.cpu?.in !== false && d > 0; if (d) { this.claim.scale.set(d, 1, d); this.claim.material = CLAIM[ph.paste] || CLAIM.ok; } }
    for (const [id, g] of Object.entries(this.parts)) {
      const s = ph.parts[id];
      if (s.in) this.v.set(0, id === 'dos' ? this.lid + (s.glue || !('glue' in s) || this.screws.dos.length ? 0 : 0.12) : 0, 0); else this.v.set(...this.tray[id]);
      g.visible = ph.build !== null;
      const far = Math.hypot(this.v.x - g.position.x, this.v.z - g.position.z); this.v.y += Math.min(this.lid > 1 ? 9 : 3, far * 0.6);
      g.position.lerp(this.v, k); this.film[id].visible = s.fresh && s.in;
      const pl = this.plugs[id]; if (pl) { const on = s.plug && s.in; pl.position.y += (pl.userData.y + (on ? 0 : s.in ? this.lift : 0) - pl.position.y) * k; const t = this.tails[id]; if (t) t.children.forEach((o) => { o.visible = s.in; }); }
      this.screws[id].forEach((o, i) => {
        const h = o.userData.home, held = hold && hold.id === id && hold.i === i ? hold.p : 0, on = s.screws[i];
        if (on || held) { const up = on ? held : 1 - held; this.v.set(h.x, h.y + up * 0.55, h.z); o.rotation.set(0, up * 14, 0); } else { this.v.set(-1.2 + (n % 4) * 0.75 + (i % 2) * 0.1, 0.24, this.dish - 0.6 + Math.floor(n / 4) * 0.75); o.rotation.set(1.25, n * 1.9, 0, 'YXZ'); }
        o.visible = ph.build !== null; if (!on) n++;
        o.position.lerp(this.v, held ? 1 : k);
      });
    }
  }
}
