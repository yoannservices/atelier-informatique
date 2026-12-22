/* Portable et PC, en pièces détachées. Même format que SHAPES dans device.js, plus :
   lid (hauteur de la coque), lift (levée d'un câble débranché), tail (câble visible pièce posée), cpu, ext (câbles d'essai), k (recul de la caméra), dish (place de la coupelle). */
import * as THREE from 'three';
import { pieces } from '../logic/build.js';
import { M, mat, tex, box, cube, cyl, ring, slab, tube, at, print, pcb, chip, can, smd, weld, fuzz } from './kit.js';

const blade = M(0x23272a, 0.4), cable = M(0x141617, 0.75), copper = M(0xb06a3c, 0.32, 0.9);
/* ventilateur vu de dessus : cadre fixe et rotor (tourné par DeviceModel.update) */
function fan(r, h, x, y, z, square) {
  const rotor = new THREE.Group(); rotor.position.set(x, y, z); rotor.name = 'rotor';
  rotor.add(cyl(r * 0.34, h * 0.8, mat.dark, 0, 0, 0)); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, p = new THREE.Group(), b = box(r * 0.6, 0.05, r * 0.42, blade, r * 0.6, 0, 0, 0.02); b.rotation.x = 0.55; p.rotation.y = a; p.add(b); rotor.add(p); }
  weld(rotor); rotor.children.forEach((o) => { o.userData.keep = true; });
  const w = r * 2 + 0.25, shell = square ? slab(w, w, 0.35, h, mat.dark, [r * 1.96, r * 1.96, r * 0.97]) : slab(w, w, r * 0.7, h, mat.dark, [r * 1.96, r * 1.96, r * 0.97]);
  const arms = [0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + 0.78, o = cube(r, 0.06, 0.12, mat.dark, x + Math.cos(a) * r * 0.5, y - h * 0.42, z - Math.sin(a) * r * 0.5); o.rotation.y = a; return o; });
  const s = print(r * 0.56, r * 0.56, mat.mark, 0, h * 0.4 + 0.006, 0); s.userData.keep = true; rotor.add(s);
  return [at(shell, x, y - h / 2, z), ...arms, rotor];
}
const sticker = (lines, bg = '#d9dbd6', fg = '#20262a') => tex(512, 320, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = '600 46px sans-serif'; c.fillText(lines[0], 26, 62); c.font = '30px sans-serif'; lines.slice(1).forEach((t, i) => c.fillText(t, 26, 114 + i * 42)); for (let i = 0; i < 70; i++) c.fillRect(26 + i * 6, h - 58, (i * 7) % 4 + 1, 40); });
const tag = (w, d, x, y, z, lines, bg, fg) => { const o = print(w, d, M(0xffffff, 0.6, 0, { map: sticker(lines, bg, fg) }), x, y, z); o.receiveShadow = true; return o; };
const paint = (color, a) => (new THREE.Color(color).getHSL({}, THREE.SRGBColorSpace).l > 0.45 ? `rgba(20,28,32,${a})` : `rgba(255,255,255,${a})`);

/* matière lumineuse d'un éclairage : pas une lampe, donc sans coût */
export const glow = (rgb) => M(0x14181a, 0.4, 0, { emissive: rgb, emissiveIntensity: 1.7 });
/* longueur, épaisseur et ventilateurs de chaque carte graphique ; elle part de l'équerre, à x = -12,6 */
const CARD = { k3: [13.8, 1.6, 1], k5: [16, 1.9, 2], k7: [19, 2.2, 3], k9: [22.6, 2.5, 3] };
/* hauteur gagnée ou perdue par le ventilateur selon le radiateur */
const RISE = { plat: -1.1, haut: 0.5, double: 0.6 };
const GPU = { k3: 0x5b6b70, k5: 0x2f6a78, k7: 0x8e2f27, k9: 0x9a7a35 };
const PANE = M(0x9fb4b8, 0.05, 0, { transparent: true, opacity: 0.16, depthWrite: false, clearcoat: 1 });
/* carte graphique couchée sur la tranche : capot, ventilateurs vers l'avant du boîtier, tranche colorée */
function card(g, rgb) {
  const [L, T, n] = CARD[g?.id] || [13.8, 1.9, 2], x0 = -12.3, X = x0 + L / 2, z = 4.7 + T / 2, zf = 4.72 + T, paintM = g ? M(GPU[g.id], 0.45) : mat.red, top = g?.id === 'k9', step = (L - 1) / n;
  return [cube(Math.min(L, 15) - 0.4, 4.4, 0.16, mat.pcb, x0 + Math.min(L, 15) / 2, 3.7, 4.5), box(L, 4.5, T, top ? mat.plate : mat.dark, X, 3.75, z, 0.25), box(L, 4.5, 0.12, mat.plate, X, 3.75, 4.38, 0.04), cube(0.14, 5, 2.4, mat.steel, -12.6, 3.7, 5.3), cube(0.8, 0.1, 1.4, mat.steel, -12.3, 6.24, 5),
    ...Array.from({ length: n }, (_, i) => { const o = new THREE.Group(), r = Math.min(1.95, step / 2 - 0.15); o.add(fan(r, 0.3, 0, 0, 0).find((q) => q.name === 'rotor'), ring(r + 0.05, 0.1, rgb || (top ? mat.brass : mat.steel), 0, 0.1, 0), cyl(r, 0.04, mat.chip, 0, -0.14, 0)); o.rotation.x = Math.PI / 2; o.position.set(x0 + 0.5 + step * (i + 0.5), 3.75, zf + 0.1); return o; }),
    ...(n === 3 ? Array.from({ length: 2 }, (_, i) => { const o = box(0.3, 4.6, 0.14, paintM, x0 + 0.5 + step * (i + 1), 3.75, zf, 0.05); o.rotation.z = 0.35; return o; }) : []),
    box(8, 0.04, Math.min(0.8, T - 0.7), paintM, -6.4, 6.02, 5.8, 0.015), print(6, 1, tex(384, 64, (c, w) => { c.fillStyle = '#d6dad4'; c.font = '600 44px sans-serif'; c.textAlign = 'center'; c.fillText((g?.name || 'Kestrel 7').toUpperCase(), w / 2, 48); }), -6.4, 6.045, 5.8),
    ...Array.from({ length: Math.floor((L - 11.2) / 0.14) }, (_, i) => cube(0.05, 0.05, T - 0.6, mat.can, x0 + 10.9 + i * 0.14, 6.01, z)), ...(rgb ? [box(L - 1.2, 0.1, 0.16, rgb, X, 6.03, zf - 0.2, 0.03)] : top ? [box(L - 1.2, 0.1, 0.16, mat.brass, X, 6.03, zf - 0.2, 0.03)] : []), cube(8.8, 0.4, 0.16, mat.gold, -6.4, 1.5, 4.5)];
}
/* ailettes du radiateur : rondes et basses, en tour, ou deux tours noires */
function cooler(id, B, F) {
  const h = 2.9 + F, y = B + 1.05 + h / 2;
  if (id === 'plat') return [cyl(0.8, h, mat.steel, -5.5, y, -3.5), ...Array.from({ length: 44 }, (_, i) => { const a = i / 44 * Math.PI * 2; return at(cube(1.5, h, 0.07, mat.can), -5.5 + Math.cos(a) * 1.5, y, -3.5 - Math.sin(a) * 1.5, a); })];
  if (id === 'double') return [...[-1, 1].flatMap((s) => [...Array.from({ length: 13 }, (_, i) => cube(2.3, 0.06, 4.7, mat.dark, -5.5 + s * 1.5, B + 1.15 + i * (h - 0.2) / 12, -3.5)), box(2.36, 0.12, 4.76, mat.steel, -5.5 + s * 1.5, B + 1 + h, -3.5, 0.03)]), ...[-1.5, -0.5, 0.5, 1.5].flatMap((d) => [-1.5, 1.5].map((x) => cyl(0.17, h + 0.12, copper, -5.5 + x, y, -3.5 + d)))];
  return [...Array.from({ length: 17 }, (_, i) => cube(4.7, h, 0.08, mat.can, -5.5, y, -5.7 + i * 0.275)), ...[-1.4, 0, 1.4].map((d) => cyl(0.2, h + 0.2, copper, -5.5 + d, y, -3.5))];
}
export const COMPUTERS = {
  /* PC sur mesure : le PC, avec la carte mère et le processeur en pièces, et le nom des pièces choisies */
  mont(model, build) {
    const S = COMPUTERS.pc(model, pieces(build)), B = 1.05;
    S.fixed = S.box;
    S.parts.cm = S.board; S.parts.cpu = [box(2.9, 0.14, 2.9, mat.pcb, -5.5, B + 0.57, -3.5, 0.03), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => cube(0.2, 0.03, 0.2, mat.gold, -5.5 + x * 1.32, B + 0.65, -3.5 + z * 1.32)))];
    S.film.cm = S.film.cpu = [0, B, 0]; S.tray.cm = [-27.6, -0.7, -0.6]; S.tray.cpu = [20.4, -1.4, 23.4]; S.screwY.cm = B + 0.09; S.sock = { alim: 'cm', ventilo: 'cm', gpu: 'gpu', disque: 'disque' }; return S;
  },
  lap(model) {
    const body = M(model.color, 0.42, 0.5, { bumpMap: fuzz, bumpScale: 0.12 }), brand = model.name.split(' ')[0], Y = 0.32;
    const vents = Array.from({ length: 22 }, (_, i) => at(slab(0.22, 1.7, 0.1, 0.012, mat.chip), -11 + i * 0.52, 0.156, -4.8));
    const ribs = tex(1024, 360, (c, w, h) => { c.fillStyle = '#6d7478'; c.fillRect(0, 0, w, h); c.strokeStyle = '#4f5559'; c.lineWidth = 3; for (let j = 0; j < 5; j++) for (let i = 0; i < 14; i++) c.strokeRect(14 + i * 71.5, 14 + j * 68, 62, 58); c.fillStyle = '#33383b'; for (let j = 0; j < 4; j++) for (let i = 0; i < 13; i++) { c.beginPath(); c.arc(80 + i * 71.5, 78 + j * 68, 5, 0, 7); c.fill(); } });
    return {
      k: 1.72, lid: 0.8, dish: 12.6,
      fixed: [at(slab(26, 17.5, 1, 0.72, body, [25.1, 16.6, 0.6], 0.08), 0, 0.1, 0), ...pcb(17.6, 6.4, -0.6, Y, -3.9), ...pcb(5.6, 3.2, 9.6, Y, -2.6), ...can(1.6, 1.5, 2.2, 0.44, -6.1), ...chip(0.9, 0.9, 2.4, 0.42, -3.9), ...chip(0.7, 0.5, 2.6, 0.42, -2.2), ...can(1, 1, 7.2, 0.44, -5.4), ...smd(1.3, -5.1, 3.2, -4.6, 0.37, 14, 5), ...smd(0.8, -1.6, 4.4, -0.9, 0.37, 22, 8), ...smd(-5.4, -2.2, -0.6, -1, 0.37, 34, 14), ...smd(-6, -7, -4.2, -6.4, 0.37, 10, 3), box(5.9, 0.16, 0.36, mat.white, 5, 0.42, -4.5, 0.05), ...[-1, 1].map((s) => box(0.14, 0.26, 2.2, mat.steel, 5 + s * 2.95, 0.46, -3.3, 0.04)), box(1.9, 0.2, 0.4, mat.dark, 10.4, 0.44, -6, 0.05),
        ...[-1, 1].flatMap((s) => [box(2.4, 0.5, 0.9, mat.dark, s * 9.6, 0.32, -8.1, 0.15)]), ...[[-6, 2.05], [6, 2.05]].map(([x, z]) => cube(5, 0.24, 0.1, mat.plate, x, 0.3, z)), ...[3, 4.6, 6.2].map((x) => cube(0.9, 0.3, 0.12, mat.chip, x, 0.46, -8.77))],
      parts: {
        ecran: [slab(26, 17.5, 1, 0.12, body, null, 0.04), box(24.6, 0.06, 16, mat.plate, 0, 0.13, 0, 0.02), at(slab(1.7, 0.7, 0.15, 0.34, mat.steel), -9.6, 0.14, -7.9), at(slab(1.7, 0.7, 0.15, 0.34, mat.steel), 9.6, 0.14, -7.9)],
        clavier: [box(23.4, 0.1, 9.6, mat.plate, 0, 0.23, 3.4, 0.03), print(23, 9.2, M(0xffffff, 0.5, 0.5, { map: ribs }), 0, 0.283, 3.4)],
        batterie: [...[-6.4, 0, 6.4].flatMap((x) => [box(6.1, 0.42, 4.7, mat.cell, x, 0.52, 5.2, 0.14)]), box(19.4, 0.3, 0.7, mat.dark, 0, 0.5, 2.5, 0.06), ...[-1, 1].map((s) => box(1.1, 0.12, 0.8, mat.dark, s * 9.5, 0.42, 2.7, 0.04)), tag(4.6, 2.9, 0, 0.736, 5.3, [brand, 'Li-ion 11,6 V', '4 800 mAh, 56 Wh', 'Ne pas percer'])],
        ram: [...pcb(5.6, 2.3, 5, 0.52, -3.1), ...[-1.9, -0.65, 0.65, 1.9].flatMap((d) => chip(0.95, 1.2, 5 + d, 0.62, -2.9, 0.1)), ...Array.from({ length: 24 }, (_, i) => cube(0.14, 0.03, 0.24, mat.gold, 2.4 + i * 0.226, 0.575, -4.12)), tag(1.9, 0.62, 5, 0.676, -2.35, ['8 Go'], '#e6e6e0')],
        disque: [...pcb(1.7, 5, 10.4, 0.5, -3.2), ...chip(1.2, 1.2, 10.4, 0.6, -4.7), ...chip(1.2, 1.4, 10.4, 0.6, -3.2), tag(1.5, 1.2, 10.4, 0.58, -1.75, ['SSD', '512 Go'], '#2f5560', '#e6e9e4'), ...Array.from({ length: 7 }, (_, i) => cube(0.12, 0.03, 0.24, mat.gold, 9.8 + i * 0.2, 0.555, -5.55))],
        ventilo: [...fan(2.05, 0.42, -9, 0.6, -4.8), cube(0.5, 0.06, 0.6, mat.dark, -11.3, 0.42, -7), cube(0.6, 0.06, 0.5, mat.dark, -6.7, 0.42, -2.6)],
        radiateur: [box(4.1, 0.1, 4.1, copper, -1.6, 0.6, -4.7, 0.04), box(2.5, 0.12, 2.5, mat.steel, -1.6, 0.68, -4.7, 0.05), ...[-0.35, 0.35].map((d) => tube([[-1.6, 0.76, -4.9 + d], [-3.8, 0.74, -6.1 + d * 0.8], [-6, 0.7, -7.3 + d * 0.6], [-11.4, 0.7, -7.55 + d * 0.6]], 0.2, copper, 30)), ...Array.from({ length: 24 }, (_, i) => cube(0.05, 0.46, 0.8, mat.can, -11.4 + i * 0.2, 0.58, -7.85))],
        port: [box(2.7, 0.44, 1.2, mat.dark, 11.1, 0.54, -7.35, 0.08), cyl(0.3, 0.5, mat.steel, 12.2, 0.55, -7.4).rotateZ(Math.PI / 2), cube(0.9, 0.05, 0.7, mat.tin, 10.1, 0.42, -7.4)],
        hp: [-1, 1].flatMap((s) => [box(1.7, 0.4, 3.6, mat.dark, s * 11.4, 0.54, 5.6, 0.15), at(slab(1.1, 2, 0.2, 0.03, mat.mesh), s * 11.4, 0.74, 5.9), cube(0.9, 0.1, 0.9, mat.dark, s * 11.4, 0.4, 3.4)]).concat(tube([[-10.3, 0.45, 1.6], [-10.6, 0.5, 2.6], [-10.4, 0.4, 7.4], [-9.8, 0.4, 7.85], [-5, 0.4, 7.9], [5, 0.4, 7.9], [9.8, 0.4, 7.85], [10.4, 0.4, 7.4], [10.6, 0.45, 6]], 0.06, cable, 40)),
        dos: [slab(26, 17.5, 1, 0.16, body, null, 0.05), ...vents, ...[[-10.6, -6.9], [10.6, -6.9], [-10.6, 6.9], [10.6, 6.9]].map(([x, z]) => at(slab(2.4, 0.6, 0.28, 0.1, mat.rubber), x, 0.14, z)), ...[-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => at(slab(0.5, 0.14, 0.06, 0.012, mat.chip), s * (7 + i * 0.7), 0.156, 7.7))), print(6, 1.5, tex(512, 128, (c, w) => { c.fillStyle = paint(model.color, 0.6); c.font = '600 58px sans-serif'; c.textAlign = 'center'; c.fillText(brand, w / 2, 82, w); }), 0, 0.167, 0.4), tag(3.6, 2.2, 0, 0.168, 4.3, [model.name, '19,5 V  3,3 A', 'N° 7F21-0448'])],
      },
      film: { ecran: [-5, 0.18, 4], clavier: [-3, 0.3, 6.6], batterie: [-6.4, 0.75, 6.4], ram: [5, 0.7, -3.4], disque: [10.4, 0.68, -3.9], ventilo: [-9, 0.83, -2.9], radiateur: [-1.6, 0.76, -3.8], port: [11.3, 0.78, -7.1], hp: [11.4, 0.79, 6.6], dos: [6, 0.18, 2.5] },
      tray: { dos: [-27.4, 0, 0], ecran: [27.4, 0, 1.6], batterie: [0, -0.3, 13.8], clavier: [27.4, 0.3, 1], ram: [-28, -0.25, 5], disque: [-31.5, -0.2, 5], ventilo: [-24.5, -0.2, 1.5], radiateur: [-19.5, -0.3, 9.4], port: [2.4, -0.3, 19.6], hp: [0, -0.3, 8.4] },
      screwY: { dos: 0.98, batterie: 0.5, disque: 0.6, ventilo: 0.48, radiateur: 0.68, port: 0.47, hp: 0.48, ecran: 0.52 },
      plug: { batterie: [0.46, 0, 1.1], ventilo: [0.46, 0, -0.9], port: [0.46, 1.6, 0], hp: [0.46, 0, 0.8], clavier: [0.46, 0, 1.2], ecran: [0.46, 0, -0.9] },
      cpu: [-1.6, 0.45, -4.7, 1.5],
    };
  },
  pc(model, p = {}) {
    const body = M(model.color, 0.5, 0.35, { bumpMap: fuzz, bumpScale: 0.15 }), inner = M(0x3a4043, 0.55, 0.5), brand = model.name.split(' ')[0], B = 1.05, F = RISE[p.radiateur?.id] ?? 0, rgb = model.rgb ? glow(model.rgb) : null, lit = (...a) => (rgb ? a : []), kase = p.boitier?.id;
    const front = kase === 'compact' ? [box(1.3, 6.8, 21.6, body, 13.6, 3.6, 2.5, 0.5), ...Array.from({ length: 5 }, (_, i) => cube(0.1, 0.14, 8, mat.chip, 14.24, 2 + i * 0.5, 7)), box(0.16, 5.4, 1.2, mat.wood, 14.22, 3.6, -1.6, 0.05)]
      : kase === 'tour' ? [box(1, 6.8, 21.6, mat.dark, 13.4, 3.6, 2.5, 0.3), ...Array.from({ length: 27 }, (_, i) => box(0.8, 6.6, 0.24, i % 9 === 4 ? mat.steel : body, 14.1, 3.6, -7.6 + i * 0.78, 0.08))]
      : kase === 'vitre' ? [box(0.7, 6.9, 22.4, mat.dark, 13.4, 3.6, 2.5, 0.2), box(0.24, 6.3, 21.4, mat.glass, 13.9, 3.6, 2.5, 0.1), ...lit(...[-8.4, 13.4].map((z) => cube(0.2, 6, 0.24, rgb, 13.95, 3.6, z)))]
      : [box(1.3, 6.8, 21.6, mat.dark, 13.6, 3.6, 2.5, 0.4)];
    const wall = (w, d, x, z) => cube(w, 7.4, d, body, x, 3.7, z), stick = (x) => [cube(0.16, 2.2, 6, mat.pcb, x, B + 1.4, -3.5), ...lit(box(0.3, 0.2, 5.9, rgb, x, B + 2.74, -3.5, 0.08)), ...(p.ram?.ddr === 5 ? [-1, 1].map((s) => box(0.36, 0.5, 2.6, p.ram.go > 16 ? mat.brass : mat.red, x, B + 2.5, -3.5 + s * 1.6, 0.1)) : []), box(0.34, 1.7, 6.1, p.ram?.go > 16 ? mat.dark : mat.plate, x, B + 1.75, -3.5, 0.08), ...Array.from({ length: 5 }, (_, i) => cube(0.36, 0.06, 0.7, mat.dark, x, B + 2.62, -5.7 + i * 1.1))];
    const bus = (pts, n, w) => Array.from({ length: n }, (_, i) => tube(pts.map(([x, y, z]) => [x + (i - (n - 1) / 2) * w, y + (i % 2) * 0.12, z + (i - (n - 1) / 2) * w * 0.7]), 0.12, cable, 34));
    const S = {
      k: 1.85, lid: 7.5, dish: 18.2, lift: 0.9,
      sock: { gpu: 'gpu', disque: 'disque' },
      box: [cube(26, 0.24, 23, inner, 0, 0.12, 2.5), wall(0.3, 23, -12.95, 2.5), wall(0.3, 23, 12.95, 2.5), wall(26, 0.3, 0, -8.95), wall(26, 0.3, 0, 13.95), ...front, ...lit(cube(24.6, 0.16, 0.16, rgb, 0, 0.4, -8.7), cube(0.16, 0.16, 22, rgb, 12.7, 0.4, 2.5)), box(0.3, 1, 1, mat.steel, 14.3, 5.6, -6.4, 0.1),
        ...[-6.5, 0, 6.5].flatMap((x) => [cyl(0.2, 0.8, mat.brass, x - 5, 0.6, -7.6), cyl(0.2, 0.8, mat.brass, x - 5, 0.6, 7.4)]), at(slab(6.4, 4.6, 0.3, 0.3, inner), 8.5, 0.24, 10.6), ...[[10.2, -3.6], [10.2, 3.6]].flatMap(([x, z]) => { const o = new THREE.Group(); o.add(...fan(2.9, 1, 0, 0, 0, true).filter((q) => q.name !== 'rotor')); const f = fan(2.9, 1, 0, 0, 0, true).find((q) => q.name === 'rotor'); o.add(f); f.traverse((q) => { q.userData.keep = false; }); if (rgb) o.add(ring(2.75, 0.13, rgb, 0, 0.5, 0)); o.rotation.z = Math.PI / 2; o.position.set(x + 2, 3.7, z); return [o]; })],
      board: [...pcb(16, 16.6, -4.6, B, -0.1), ...(p.cm?.atx ? [box(1.1, 1.1, 6.6, mat.dark, -9.9, B + 0.75, -4.2, 0.2), box(6, 0.24, 1.7, mat.dark, -5, B + 0.75, 3.4, 0.1), ...lit(cube(0.12, 0.1, 15.6, rgb, 3.35, B + 0.1, -0.1))] : []),
        box(1.6, 1.5, 7.4, mat.steel, -12, B + 0.8, -4.2, 0.1), box(3, 0.9, 1.1, mat.can, -6, B + 0.5, -7.4, 0.15), ...Array.from({ length: 6 }, (_, i) => cube(0.7, 0.5, 0.7, mat.chip, -9.8, B + 0.3, -6.4 + i * 0.95)), ...Array.from({ length: 7 }, (_, i) => cyl(0.26, 0.6, mat.steel, -10.5, B + 0.35, -6.6 + i * 0.85, 0.26, 16)),
        ...[0.2, 1].flatMap((x) => [box(0.36, 0.5, 6.6, mat.chip, x, B + 0.28, -3.5, 0.05), cube(0.36, 0.7, 0.3, mat.white, x, B + 0.4, -6.95), cube(0.36, 0.7, 0.3, mat.white, x, B + 0.4, -0.05)]), box(9, 0.6, 0.55, mat.chip, -6.4, B + 0.32, 4.9, 0.06), box(4, 0.6, 0.45, mat.chip, -8.9, B + 0.32, 2.2, 0.06), ...can(2.4, 2.4, 0.6, B + 0.2, 5.9, 0.4), cyl(0.75, 0.2, mat.steel, -3.4, B + 0.16, 7), cyl(0.68, 0.02, mat.tin, -3.4, B + 0.27, 7), ...chip(1.1, 1.1, -10.6, B + 0.1, 6.8), ...smd(-9, 0.8, -1.5, 1.7, B + 0.05, 40, 5), ...smd(-9.4, 5.9, -4.6, 7.8, B + 0.05, 40, 9), ...smd(-2.2, 0.6, 3, 3.4, B + 0.05, 30, 12), ...Array.from({ length: 9 }, (_, i) => cyl(0.2, 0.5, i % 3 ? mat.steel : mat.blue, -8.6 + i * 0.85, B + 0.3, 0.5, 0.2, 14)),
        box(3.4, 0.7, 3.4, mat.tin, -5.5, B + 0.2, -3.5, 0.08)],
      parts: {
        alim: [box(8, 6.2, 4.4, mat.dark, -8.6, 3.4, 11.4, 0.15), tag(5.4, 3, -8, 6.512, 11.4, [p.alim ? p.alim.name : '550 W', '12 V  45 A', '5 V  20 A', '3,3 V  20 A'], { w650: '#2f5560', w850: '#6a4a24' }[p.alim?.id] || '#1c2022', '#d6dad4'), ...[9.6, 13].map((z) => cube(0.9, 0.12, 0.7, mat.steel, -12.1, 6.52, z)), box(0.3, 1.8, 2.6, mat.chip, -4.5, 3.6, 11.4, 0.05)],
        ram: [...stick(0.2), ...stick(1)],
        gpu: card(p.gpu, rgb),
        disque: [box(4.6, 0.45, 3.3, mat.plate, 8.5, 0.82, 10.6, 0.12), tag(3.6, 2.2, 8.5, 1.052, 10.7, [p.disque?.name || 'SSD 1 To', 'SATA 6 Gb/s', 'N° S5-20931'], '#2f5560', '#e6e9e4'), ...[-1, 1].map((s) => cube(0.7, 0.1, 0.9, mat.steel, 8.5 + s * 2.6, 0.66, 10.6))],
        ventilo: [...fan(2.35, 0.95, -5.5, 5.5 + F, -3.5, true), ...lit(ring(2.42, 0.1, rgb, -5.5, 6.02 + F, -3.5))],
        radiateur: [box(3, 0.4, 3, copper, -5.5, B + 0.8, -3.5, 0.06), ...cooler(p.radiateur?.id, B, F), box(7.6, 0.14, 0.9, mat.steel, -5.5, B + 0.75, -3.5, 0.05), ...[-8.8, -2.2].map((x) => cyl(0.3, 0.7, mat.steel, x, B + 0.4, -3.5))],
        dos: [slab(26, 23, 0.5, 0.2, body, kase === 'vitre' ? [21.6, 18.4, 0.6] : null, 0.05).translateZ(2.5), ...(kase === 'vitre' ? [at(slab(22, 18.8, 0.7, 0.08, PANE), 0, 0.02, 2.5)] : []), ...(kase === 'vitre' ? [] : kase === 'compact' ? Array.from({ length: 61 }, (_, i) => { const r = Math.ceil((Math.sqrt(12 * i + 9) - 3) / 6), k = i - 3 * r * (r - 1) - 1, a = r ? k / (6 * r) * Math.PI * 2 : 0; return cyl(0.26, 0.02, mat.chip, -5.5 + Math.cos(a) * r * 0.78, 0.2, -3.5 + Math.sin(a) * r * 0.78, 0.26, 6); }) : Array.from({ length: 15 }, (_, i) => at(slab(0.35, 5, 0.16, 0.012, mat.chip), -10.4 + i * 0.7, 0.197, -3.2))), box(0.5, 0.3, 4, mat.dark, 12.2, 0.2, 2.5, 0.1), print(8, 2, tex(512, 128, (c, w) => { c.fillStyle = paint(model.color, 0.55); c.font = '600 62px sans-serif'; c.textAlign = 'center'; c.fillText(brand, w / 2, 84, w); }), 3.6, 0.207, kase === 'vitre' ? 12.8 : 9.6)],
      },
      film: { alim: [-10.6, 6.55, 12.8], ram: [0.6, B + 2.68, -4.6], gpu: [-10.4, 6.07, 5.2], disque: [9.9, 1.08, 9.4], ventilo: [-5.5, 6 + F, -1.25], radiateur: [-5.5, B + 3.98 + F, -5.2], dos: [6, 0.21, 2] },
      tray: { dos: [-32, 0, -1], alim: [28.6, -0.25, -7], ram: [4.6, -1, 23.2], gpu: [27.6, -1.4, -9.5], disque: [1.2, -0.5, 9.6], ventilo: [-3.2, -5 - F, 22.8], radiateur: [-8.8, -1.7, 23.2] },
      screwY: { dos: 7.7, alim: 6.6, gpu: 6.3, disque: 0.72, ventilo: 5.99 + F, radiateur: B + 0.86 },
      plug: { alim: [B + 0.75, 0, 0.7], gpu: [6.15, 0, 0.6], disque: [0.95, 0, 0.6], ventilo: [B + 0.4, -0.6, 0] },
      tail: {
        alim: bus([[2.8, B + 0.95, -0.9], [4.3, 2.2, 1.2], [4.8, 0.75, 4], [4.6, 0.75, 7.4], [1, 1.8, 10.6], [-4.5, 3.6, 11.2]], 5, 0.26),
        gpu: bus([[0.4, 6.4, 4.8], [1.6, 7, 6.2], [2.4, 6, 9], [-1, 4.8, 11.4], [-4.5, 4.4, 11.6]], 3, 0.24),
        disque: bus([[8.5, 1.1, 8.3], [7.4, 0.9, 7.6], [5.4, 0.9, 8.6], [1, 1.6, 12.4], [-4.5, 2.8, 12.2]], 2, 0.24),
        ventilo: bus([[-1.7, B + 0.55, -7.4], [-2, 3, -7.4], [-3.4, 5.3 + F, -5.9]], 2, 0.2),
      },
      cpu: [-5.5, B + 0.62, -3.5, 2.4],
      ext: { clavier: [2.3, -6.6, 0.62, mat.white], souris: [2.3, -4.8, 0.62, mat.can], ecran: [3.6, 5, 1, mat.blue], secteur: [3.4, 11.4, 1.4, mat.chip] },
    };
    S.fixed = [...S.box, ...S.board]; return S;
  },
};
/* fiche d'un câble d'essai, à l'arrière du PC (x = -13), avec son fil qui part vers l'arrière */
export function lead(y, z, w, m) {
  const g = new THREE.Group(); g.add(box(1.3, 0.8, w, m, -14.1, y, z, 0.12), box(0.5, 0.5, w * 0.7, mat.steel, -13.3, y, z, 0.05), box(0.9, 0.5, w * 0.6, mat.dark, -15, y, z, 0.12), tube([[-15.2, y, z], [-16.8, y - 0.2, z], [-18.6, 0.4, z - 0.6], [-19.6, 0.25, z - 5], [-19, 0.25, -17]], 0.17, m === mat.white ? mat.label : cable, 40)); return g;
}
