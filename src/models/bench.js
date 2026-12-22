/* L'établi : tapis, outils, station de chauffe, microscope, lampe. 1 unité = 1 cm. */
import * as THREE from 'three';
import { MODELS } from '../data/devices.js';
import { M, mat, tex, box, cube, cyl, lathe, ring, tube, slab, at, print, weld, rand, keyboard } from './kit.js';

const grip = (r, h, m, y = 0) => { const g = new THREE.Group(); g.add(lathe([[0, -h / 2], [r * 0.7, -h / 2], [r * 0.95, -h * 0.42], [r, -h * 0.2], [r * 0.88, h * 0.12], [r, h * 0.36], [r * 0.8, h / 2], [0, h / 2 + 0.05]], m, 0, y, 0, 24)); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.add(box(0.12, h * 0.6, 0.12, mat.dark, Math.cos(a) * r * 0.93, y - h * 0.04, Math.sin(a) * r * 0.93, 0.05)); } return g; };

export function buildBench(scene) {
  const g = new THREE.Group(), still = new THREE.Group(), deco = new THREE.Group(); scene.add(g); g.add(still, deco); // deco : objets rangés quand un ordinateur prend la place
  still.add(box(116, 2, 46, mat.wood, 0, -1.25, 2, 0.3));
  const grid = tex(2048, 1284, (c, w, h) => {
    const r = rand(4); c.fillStyle = '#1d3a42'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '200,230,230'},${r() * 0.07})`; c.fillRect(r() * w, r() * h, 2, 2); }
    const U = 64; for (let x = 64, i = 0; x <= w - 64; x += U / 2, i++) { c.strokeStyle = `rgba(223,230,228,${i % 2 ? 0.06 : 0.15})`; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 64); c.lineTo(x, h - 64); c.stroke(); } for (let y = 64, i = 0; y <= h - 64; y += U / 2, i++) { c.strokeStyle = `rgba(223,230,228,${i % 2 ? 0.06 : 0.15})`; c.beginPath(); c.moveTo(64, y); c.lineTo(w - 64, y); c.stroke(); }
    c.strokeStyle = 'rgba(223,230,228,.45)'; c.lineWidth = 3; c.strokeRect(64, 64, w - 128, h - 128); c.fillStyle = 'rgba(223,230,228,.5)'; c.font = '26px sans-serif'; c.textAlign = 'center'; for (let i = 1; i < 30; i++) c.fillText(i, 64 + i * 64, 46); for (let i = 0; i < 300; i++) c.fillRect(64 + i * 6.4, 52, 1, i % 10 ? 6 : 12);
    c.strokeStyle = 'rgba(210,225,225,.09)'; c.lineWidth = 1.5; for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 260, y + (r() - 0.5) * 160); c.stroke(); } // coups de lame
    c.textAlign = 'right'; c.font = '600 30px sans-serif'; c.fillText('ANTISTATIQUE', w - 90, h - 86);
  });
  const pad = box(46, 0.25, 29, M(0x1d3a42, 0.9), 0, -0.14, 3, 0.1); pad.castShadow = false; const top = print(45.6, 28.6, M(0xffffff, 0.82, 0, { map: grid }), 0, 0, 3); top.receiveShadow = true; still.add(pad, top);

  // coupelle aimantée
  mat.can.side = THREE.DoubleSide; const dish = new THREE.Group(); dish.add(lathe([[0, 0.06], [2, 0.06], [2.3, 0.5], [2.42, 0.52], [2.46, 0.47], [2.2, 0], [0, 0]], mat.can, 0, 0, 0, 48), ring(2.05, 0.03, mat.steel, 0, 0.08, 0)); g.add(dish);
  // côté gauche : tournevis, spatules, pince, pinceau ; côté droit : multimètre et cordons
  const left = new THREE.Group(), right = new THREE.Group(); g.add(left, right);
  const driver = new THREE.Group(); driver.add(grip(0.58, 4, mat.red, 5.2), cyl(0.3, 0.5, mat.dark, 0, 3.05, 0, 0.42), cyl(0.15, 2.9, mat.steel, 0, 1.6, 0), cyl(0.03, 0.3, mat.steel, 0, 0.1, 0, 0.15), cyl(0.44, 0.12, mat.steel, 0, 7.3, 0)); weld(driver); g.add(driver);
  const spud = (m, w, x) => { const s = new THREE.Shape([[-w / 2, -4], [w / 2, -4], [w * 0.42, 3.4], [w * 0.2, 4.4], [-w * 0.2, 4.4], [-w * 0.42, 3.4]].map((p) => new THREE.Vector2(...p))), o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }), m); o.rotation.set(-Math.PI / 2, 0, 0); o.position.set(x, 0.06, 4); o.castShadow = o.receiveShadow = true; return o; };
  const arm = (s) => { const o = tube([[s * 0.12, 0.2, -5], [s * 0.42, 0.3, -2], [s * 0.38, 0.3, 1], [s * 0.1, 0.2, 4], [s * 0.03, 0.14, 5.2]], 0.13, mat.steel, 30); return o; }, pince = new THREE.Group(); pince.add(arm(1), arm(-1), box(0.4, 0.22, 0.8, mat.steel, 0, 0.2, -4.9, 0.08)); at(pince, -17.6, 0, -4.4, 0.25);
  const brush = new THREE.Group(); brush.add(tube([[0, 0.3, -4], [0, 0.34, 0], [0, 0.3, 2.2]], 0.24, mat.pale, 16), box(0.62, 0.34, 1, mat.brass, 0, 0.3, 2.6, 0.08), box(0.56, 0.22, 1, mat.white, 0, 0.28, 3.5, 0.06)); at(brush, -21, 0, 6, -0.2);
  left.add(spud(mat.label, 1, -18), spud(mat.dark, 0.8, -19.4), pince, brush); weld(left);
  const face = tex(512, 840, (c, w, h) => { c.fillStyle = '#1a1c1e'; c.fillRect(0, 0, w, h); c.fillStyle = '#a9b687'; c.fillRect(50, 60, w - 100, 190); c.fillStyle = '#1b2116'; c.font = '600 128px monospace'; c.fillText('3.90', 96, 200); c.font = '600 30px monospace'; c.fillText('V  DC', 370, 110); c.strokeStyle = '#d9dbd6'; c.fillStyle = '#d9dbd6'; c.lineWidth = 3; c.font = '600 26px sans-serif'; c.textAlign = 'center'; ['OFF', 'V~', 'V⎓', 'mV', 'Ω', '))) ', 'µA', 'A'].forEach((t, i) => { const a = -Math.PI / 2 + (i - 3.5) * 0.62; c.fillText(t, 256 + Math.cos(a) * 205, 476 + Math.sin(a) * 180); c.beginPath(); c.moveTo(256 + Math.cos(a) * 150, 470 + Math.sin(a) * 150); c.lineTo(256 + Math.cos(a) * 168, 470 + Math.sin(a) * 166); c.stroke(); }); c.fillText('COM', 128, 800); c.fillText('VΩ', 384, 800); });
  const mm = new THREE.Group(); mm.add(box(6.4, 2, 11, mat.yellow, 0, 1, 0, 0.6), ...[-1, 1].map((s) => box(0.5, 1.5, 4, mat.dark, s * 3.1, 1, 1.4, 0.2)), box(5.4, 0.3, 9.8, mat.dark, 0, 2, 0, 0.12), print(5.1, 9.4, M(0xffffff, 0.45, 0, { map: face }), 0, 2.156, 0), lathe([[0, 0.5], [1, 0.5], [1.25, 0.35], [1.4, 0], [0, 0]], mat.rubber, 0, 2.15, 0.6), box(0.22, 0.1, 1.5, mat.label, 0, 2.66, 0.1, 0.04), ...[[mat.red, 1.28], [mat.dark, -1.28]].flatMap(([m, x]) => [cyl(0.5, 0.2, m, x, 2.2, 3.5), cyl(0.34, 0.9, m, x, 2.6, 3.5)])); at(mm, 18.5, 0, -1, -0.2); right.add(mm);
  for (const [m, z, x0] of [[mat.red, 9, 18.9], [mat.dark, 10.6, 16.6]]) { const p = new THREE.Group(); p.add(cyl(0.3, 3.4, m, 0, 0, 0, 0.36), ring(0.4, 0.08, m, 0, -1.2, 0), cyl(0.05, 1.2, mat.steel, 0, -2.2, 0, 0.07)); p.rotation.set(0, 0, -Math.PI / 2); p.position.set(12, 0.36, z); right.add(tube([[x0, 3, 2.6], [x0 + 0.6, 2.6, 4.6], [20.5, 0.3, 8], [17, 0.25, z + 1], [13.6, 0.36, z]], 0.16, m), p); }
  weld(right);
  // fond : tasse, ruban, crayon, tickets, flacon d'alcool
  deco.add(lathe([[0, 0], [2.6, 0], [2.8, 0.3], [2.9, 6.4], [2.75, 6.5], [2.6, 6.2], [2.5, 0.5], [0, 0.4]], M(0x7d8f8d, 0.35, 0, { clearcoat: 0.6 }), -27, -0.25, -6), cyl(2.55, 0.05, M(0x2a170d, 0.2), -27, 5, -6), tube([[-24.2, 5, -6], [-22.4, 4.6, -6], [-22.3, 2.4, -6], [-24.3, 1.4, -6]], 0.35, M(0x7d8f8d, 0.35, 0, { clearcoat: 0.6 }), 24));
  deco.add(lathe([[1.6, 0], [3, 0], [3, 1.4], [1.6, 1.4], [1.6, 0]], M(0xb98f3c, 0.35, 0, { transparent: false }), -25, -0.2, 14), lathe([[1.5, 0.02], [1.65, 0.02], [1.65, 1.38], [1.5, 1.38], [1.5, 0.02]], mat.pale, -25, -0.2, 14));
  deco.add(lathe([[0, 0], [1.5, 0], [1.6, 0.2], [1.6, 4], [0.7, 4.9], [0.7, 5.4], [0, 5.4]], M(0x8fb0b8, 0.1, 0, { clearcoat: 1 }), 25.5, -0.2, 11), cyl(0.85, 1, mat.white, 25.5, 5.6, 11), cyl(1.63, 1.8, mat.white, 25.5, 2, 11));
  { const p = cyl(0.33, 9, mat.yellow, -4.4, 0.32, -15.5, 0.33, 6); p.rotation.set(0, 0.12, Math.PI / 2); const t = cyl(0.33, 0.9, mat.pale, 0.55, 0.32, -15.5, 0.06, 6); t.rotation.z = -Math.PI / 2; still.add(p, t); }
  const note = tex(256, 340, (c, w, h) => { c.fillStyle = '#e8e4d2'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f5560'; c.fillRect(0, 0, w, 44); c.fillStyle = '#e8e4d2'; c.font = '600 26px sans-serif'; c.fillText('Fiche atelier', 16, 32); c.strokeStyle = '#a9b0a8'; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(16, 84 + i * 32); c.lineTo(w - 16, 84 + i * 32); c.stroke(); } c.strokeStyle = '#27364a'; c.lineWidth = 2.5; for (let i = 0; i < 5; i++) { c.beginPath(); for (let x = 20; x < 120 + (i * 53) % 100; x += 5) c.lineTo(x, 78 + i * 32 - (x * 7 + i * 13) % 12); c.stroke(); } });
  { const n = new THREE.Group(); n.add(box(6, 0.5, 8, mat.white, 0, 0, 0, 0.04), print(5.96, 7.96, M(0xffffff, 0.85, 0, { map: note }), 0, 0.252, 0)); at(n, -14.5, 0, -16, 0.15); still.add(n); }

  // station de chauffe : bloc, molettes, afficheur, pistolet
  const heat = new THREE.Group(), num = tex(256, 96, (c, w, h) => { c.fillStyle = '#160806'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff6a3c'; c.font = '600 78px monospace'; c.fillText('180°', 30, 74); });
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.3), new THREE.MeshBasicMaterial({ map: num })); f.position.set(-1.2, 4, 4.06); const knob = (x) => { const k = cyl(0.75, 0.7, mat.dark, x, 1.8, 4.2, 0.65); k.rotation.x = Math.PI / 2; return k; }; heat.add(box(9, 6, 8, mat.blue, 0, 3, 0, 0.5), box(8.2, 5.2, 0.2, mat.dark, 0, 3, 3.95, 0.2), f, knob(-2.4), knob(0), knob(2.4), ...[-3, -1.5, 0, 1.5, 3].map((x) => box(0.7, 0.1, 5, mat.chip, x, 6.02, 0, 0.04))); at(heat, -14, -0.2, -13.5, 0.3); weld(heat); g.add(heat); }
  const gun = new THREE.Group(); { const cone = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); cone.position.y = -2.3; cone.raycast = () => {}; gun.add(cone, lathe([[0.42, -0.4], [0.5, 0], [0.62, 0.3], [0.62, 2.4], [0.95, 2.6], [1, 7.5], [0.7, 8.2], [0, 8.2]], mat.steel, 0, 0, 0, 28), lathe([[1.02, 2.8], [1.12, 3], [1.12, 7.4], [1.02, 7.6]], mat.blue, 0, 0, 0, 28)); gun.cone = cone; g.add(gun); }
  // microscope : socle, colonne, tête, deux oculaires, anneau de lumière
  const scope = new THREE.Group(); { const eye = (x) => { const o = cyl(0.85, 3.4, mat.dark, x, 17.4, 2.6, 0.95); o.rotation.x = 0.7; return o; }; scope.add(box(13, 0.9, 11, mat.white, 0, 0.2, 0, 0.4), box(9, 0.1, 7, mat.dark, 0, 0.7, 1, 0.04), cyl(0.9, 18, mat.steel, 0, 9, -4), box(3, 3.4, 3.2, mat.dark, 0, 13, -3.6, 0.4), box(4.6, 4.6, 6.4, mat.white, 0, 14.6, 0, 0.8), cyl(1.7, 3, mat.dark, 0, 11, 0.6), ring(2, 0.35, mat.white, 0, 9.4, 0.6), eye(-1.35), eye(1.35), ...[-1, 1].map((s) => { const k = cyl(0.9, 0.9, mat.dark, s * 1.9, 13, -3.6); k.rotation.z = Math.PI / 2; return k; })); at(scope, 10, -0.2, -15.5, -0.25); weld(scope); g.add(scope); }

  // poste d'essai : écran, clavier, souris
  const desk = new THREE.Group(), cv = document.createElement('canvas'), cx = cv.getContext('2d'); cv.width = 512; cv.height = 288; const shot = new THREE.CanvasTexture(cv); shot.colorSpace = THREE.SRGBColorSpace;
  { const kb = keyboard(); kb.scale.setScalar(38); at(kb, 29, 0, 16.5, -0.12); const pane = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 8.7), new THREE.MeshBasicMaterial({ map: shot, toneMapped: false })), top = new THREE.Group(); top.add(box(16.4, 9.8, 0.8, mat.dark, 0, 0, 0, 0.2), box(9, 6, 0.8, mat.dark, 0, 0, -0.6, 0.3), pane); pane.position.z = 0.42; pane.userData.keep = true; top.position.set(1, 7.6, -17); top.rotation.x = -0.42; desk.add(box(7, 0.4, 5, mat.dark, 1, 0, -17.6, 0.15), box(1.4, 6, 0.7, mat.steel, 1, 3, -18, 0.1), top, kb, at(lathe([[0, 0], [1.1, 0], [1.15, 0.5], [0.8, 1.15], [0, 1.3]], mat.dark, 0, 0, 0, 24), 39, 0, 16.8)); weld(desk); g.add(desk); }

  // mur, étagère, cartons, lampe loupe
  const wall = box(120, 60, 1, mat.wall, 0, 28, -22, 0.1); wall.castShadow = false; still.add(wall, box(52, 0.8, 7, mat.wood, 6, 15, -18.2, 0.1), box(52, 0.8, 7, mat.wood, 6, 24, -18.2, 0.1), box(0.6, 3, 5, mat.steel, -14, 22.2, -18.8), box(0.6, 3, 5, mat.steel, 26, 22.2, -18.8), box(0.6, 3, 5, mat.steel, -14, 13.2, -18.8), box(0.6, 3, 5, mat.steel, 26, 13.2, -18.8));
  for (const [x, y, w, h, c] of [[-27, 0, 9, 6, 0x3b4a4f], [-27, 6, 9, 5, 0x5a4a35], [-38, 0, 8, 7, 0x32464d]]) still.add(box(w, h, 8, M(c, 0.85), x, y + h / 2 - 0.25, -15, 0.2), box(w * 0.5, h * 0.35, 0.05, mat.label, x, y + h / 2, -10.98, 0.02));
  const rod = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = cyl(0.35, A.distanceTo(B), mat.dark); o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); still.add(o); };
  still.add(cyl(3.4, 0.9, mat.dark, 28, 0.2, -11)); rod([28, 0.5, -11], [30, 20, -13]); rod([30, 20, -13], [15, 30, -9]);
  const head = ring(4.6, 0.9, mat.label, 12, 29, -8, 48), glow = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.25, 10, 48), new THREE.MeshBasicMaterial({ color: 0xffe9c4 })); glow.position.set(12, 28.3, -8); glow.rotation.x = Math.PI / 2; still.add(head, glow);
  weld(still); weld(deco);
  scene.add(new THREE.HemisphereLight(0x9fb8c4, 0x2a1d14, 0.5));
  const key = new THREE.SpotLight(0xffe2b8, 5200, 110, 0.85, 0.7, 2); key.position.set(12, 29, -2); key.target.position.set(0, 0, 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 8; key.shadow.camera.far = 70; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; scene.add(key, key.target);
  // appareils réparés, debout sur l'étagère
  const shelf = MODELS.map((m, i) => { const o = new THREE.Group(), t = m.kind === 'tab', [w, h, d] = { lap: [4.6, 3.1, 0.5], pc: [2.6, 5.4, 4.6], mont: [2.6, 5.4, 4.6], tab: [4, 6, 0.5] }[m.kind] || [3.1, 6.3, 0.5], b = M(m.color, 0.35, 0.15, { clearcoat: 0.6 }); if (d > 1) o.add(box(w, h, d, b, 0, h / 2, 0, 0.12), box(w * 0.86, h * 0.9, 0.1, mat.dark, 0, h / 2, d / 2, 0.04)); else { const q = slab(w, h, 0.45, d, b, null, 0.06); q.rotation.x = Math.PI / 2; q.position.set(0, h / 2, -0.2); o.add(q); if (m.kind !== 'lap') { const l = cyl(0.42, 0.12, mat.glass, t ? -1.4 : m.kind === 'smart' ? -0.8 : 0, h * 0.83, 0.32); l.rotation.x = Math.PI / 2; o.add(l); } o.rotation.x = -0.12; } o.position.set(-16.6 + (i % 8) * 6.4, 15.4 + Math.floor(i / 8) * 9, -18); g.add(o); return [m.id, o]; });

  const q = new THREE.Vector3(), rest = { driver: { p: new THREE.Vector3(), r: new THREE.Euler(Math.PI / 2, 0, 0.35) }, gun: { p: new THREE.Vector3(), r: new THREE.Euler(0, 0, 1.1) } }, e = new THREE.Quaternion(), up = new THREE.Quaternion(), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, 0, -0.25));
  return {
    shelf(ids) { for (const [id, o] of shelf) o.visible = ids.includes(id); },
    /* fait de la place selon l'appareil et montre les machines achetées */
    setup(ups, kind, z) {
      const big = kind === 'lap' || kind === 'pc', d = kind === 'tab' ? 9 : kind === 'mtel' ? 14 : kind === 'pc' ? 17 : 0;
      left.visible = deco.visible = !big; right.visible = kind !== 'lap'; desk.visible = kind === 'pc'; left.position.x = -d; right.position.x = d; dish.position.set(0, 0, z);
      heat.visible = gun.visible = ups.includes('chauffe') && kind !== 'pc'; scope.visible = ups.includes('microscope') && kind !== 'pc';
      if (big) rest.driver.p.set(-17, 0.6, 18.5); else rest.driver.p.set(-13.4 - d, 0.6, 4.5); rest.gun.p.set(-6.5, 1.1, -14.5);
    },
    /* image de l'écran d'essai : off, err, logo, pub ou home */
    screen(v, name, msg) {
      if (this.seen === v + name + msg) return; this.seen = v + name + msg; const c = cx, w = cv.width, h = cv.height; c.fillStyle = '#050708'; c.fillRect(0, 0, w, h); c.textAlign = 'center';
      if (v === 'err') { c.textAlign = 'left'; c.fillStyle = '#d6dad4'; c.font = '20px monospace'; c.fillText(msg, 20, 44); c.fillText('_', 20, 76); }
      else if (v === 'logo') { c.fillStyle = '#e6e9e4'; c.font = '600 54px sans-serif'; c.fillText(name, w / 2, h / 2 + 16); }
      else if (v !== 'off') { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2d5563'); q.addColorStop(1, '#14242b'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#cfd9d6'; for (let i = 0; i < 5; i++) c.fillRect(22, 20 + i * 46, 28, 28); c.fillStyle = 'rgba(10,16,19,.7)'; c.fillRect(0, h - 26, w, 26); if (v === 'pub') for (const [x, y] of [[120, 40], [230, 90], [170, 140]]) { c.fillStyle = '#f0e3a0'; c.fillRect(x, y, 200, 90); c.fillStyle = '#222'; c.font = '600 26px sans-serif'; c.fillText('GAGNÉ !', x + 100, y + 54); } }
      shot.needsUpdate = true;
    },
    /* l'outil tenu va sur la vis (tournevis) ou balaie la coque (air chaud), sinon il retourne à sa place */
    tool(dt, screw, heatOn, t) {
      const k = 1 - Math.exp(-dt * 14);
      const go = (o, r, to, turn) => { o.position.lerp(to || r.p, k); e.setFromEuler(r.r); o.quaternion.slerp(to ? turn : e, k); };
      go(driver, rest.driver, screw && q.copy(screw.position).setY(screw.position.y + 0.02), up.setFromAxisAngle(new THREE.Vector3(0, 1, 0), screw ? screw.rotation.y : 0));
      go(gun, rest.gun, heatOn && q.set(Math.sin(t * 2.2) * 2.2, 5.4, Math.cos(t * 1.3) * 4.5), tilt); gun.cone.visible = !!heatOn;
    },
  };
}
