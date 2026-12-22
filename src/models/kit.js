/* Matières, textures dessinées et formes communes à l'établi et à la boutique. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const M = (color, rough = 0.6, metal = 0, more = {}) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, ...more }); m.userData.noLod = true; return m; };
export const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const tile = (t, x = 1, y = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
export const rand = (n) => () => { n = (n * 16807 + 11) % 2147483647; return n / 2147483647; };

/* ---------- textures ---------- */
const grain = (base, dark, seed) => tex(1024, 512, (c, w, h) => {
  const r = rand(seed); c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) { const y = r() * h, a = (r() - 0.5) * 26; c.strokeStyle = dark; c.globalAlpha = 0.03 + r() * 0.13; c.lineWidth = 0.6 + r() * 2.4; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + a, w * 0.6, y - a, w, y + a * 0.4); c.stroke(); }
  for (let i = 0; i < 3; i++) { const x = r() * w, y = r() * h; for (let k = 8; k > 0; k--) { c.globalAlpha = 0.09; c.beginPath(); c.ellipse(x, y, k * 7, k * 2.4, 0.05, 0, 7); c.stroke(); } }
  c.globalAlpha = 1;
});
const speck = (base, spread, seed, n = 9000) => tex(256, 256, (c, w, h) => { const r = rand(seed); c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = r() < 0.5 ? 0 : 255; c.fillStyle = `rgba(${v},${v},${v},${r() * spread})`; c.fillRect(r() * w, r() * h, 1.5, 1.5); } });
export const fuzz = tile(speck('#808080', 0.3, 5), 3, 3);
const pcbTex = tile(tex(1024, 1024, (c, w, h) => {
  const r = rand(21); c.fillStyle = '#123c30'; c.fillRect(0, 0, w, h); c.lineWidth = 3;
  for (let i = 0; i < 260; i++) { let x = Math.round(r() * 64) * 16, y = Math.round(r() * 64) * 16; c.strokeStyle = r() < 0.7 ? '#1c5443' : '#0d2d24'; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 3; k++) { const a = Math.floor(r() * 8) * Math.PI / 4, l = 20 + r() * 110; x += Math.cos(a) * l; y += Math.sin(a) * l; c.lineTo(x, y); } c.stroke(); c.fillStyle = '#c4a250'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); c.fillStyle = '#0c241d'; c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(226,232,224,.75)'; c.font = '600 15px monospace'; for (let i = 0; i < 90; i++) c.fillText('RCULQ'[Math.floor(r() * 5)] + Math.floor(100 + r() * 800), r() * w, r() * h);
  c.strokeStyle = 'rgba(226,232,224,.4)'; c.lineWidth = 1.5; for (let i = 0; i < 40; i++) c.strokeRect(r() * w, r() * h, 24 + r() * 60, 18 + r() * 40);
}));
const flexTex = tex(64, 64, (c, w, h) => { c.fillStyle = '#b06a28'; c.fillRect(0, 0, w, h); c.fillStyle = '#7d4317'; for (let i = 0; i < 9; i++) c.fillRect(4 + i * 6.6, 0, 2.4, h); });
const mesh = tile(tex(64, 64, (c, w, h) => { c.fillStyle = '#2a2d2f'; c.fillRect(0, 0, w, h); c.fillStyle = '#050606'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(8 + i * 16 + (j % 2) * 4, 8 + j * 16, 4.6, 0, 7); c.fill(); } }), 5, 2);
const chipTex = tex(256, 256, (c, w, h) => { c.fillStyle = '#15181a'; c.fillRect(0, 0, w, h); c.fillStyle = '#9aa2a4'; c.font = '600 40px monospace'; c.fillText('KX8450', 38, 104); c.font = '30px monospace'; c.fillText('2631-T', 38, 146); c.fillText('F72 04', 38, 186); c.beginPath(); c.arc(34, 34, 11, 0, 7); c.fill(); });
const brushed = tile(tex(256, 256, (c, w, h) => { const r = rand(9); c.fillStyle = '#c9cdcf'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = r() < 0.5 ? 0 : 255; c.fillStyle = `rgba(${v},${v},${v},${r() * 0.12})`; c.fillRect(0, r() * h, w, 1); } }));

export const mat = {
  steel: M(0xb9bec2, 0.3, 0.95), dark: M(0x17191b, 0.55), pcb: M(0x12382f, 0.5, 0.1), can: M(0xa4abae, 0.42, 0.85, { map: brushed }), chip: M(0x101214, 0.45), gold: M(0xc9a24a, 0.3, 0.9), tin: M(0xc4c8c9, 0.35, 0.9), capa: M(0x8a6a48, 0.6), blue: M(0x1f3e63, 0.5),
  flex: M(0xffffff, 0.45, 0.1, { map: flexTex, side: THREE.DoubleSide }), glass: M(0x07090b, 0.06, 0, { clearcoat: 1 }), plate: M(0x4c5256, 0.45, 0.7), cell: M(0x24282b, 0.5, 0.2, { bumpMap: fuzz, bumpScale: 0.4 }), label: M(0xd9dbd6, 0.7), film: M(0x4c8fd0, 0.3, 0, { transparent: true, opacity: 0.75 }),
  wood: M(0xffffff, 0.6, 0, { map: grain('#5b3c26', '#1f110a', 3) }), pale: M(0xffffff, 0.62, 0, { map: grain('#7d5838', '#3a2212', 8) }), wall: M(0x26343a, 0.95), rubber: M(0x1b1d1f, 0.9, 0, { bumpMap: fuzz, bumpScale: 0.6 }), red: M(0x8e2f27, 0.45), yellow: M(0xb9912f, 0.5, 0, { bumpMap: fuzz, bumpScale: 0.3 }),
  board: M(0xffffff, 0.42, 0.1, { map: pcbTex }), mesh: M(0xffffff, 0.6, 0.4, { map: mesh }), mark: M(0xffffff, 0.5, 0, { map: chipTex }), white: M(0xe6e6e0, 0.5), brass: M(0xb08a45, 0.35, 0.85),
};

/* ---------- formes ---------- */
const lit = (o) => { o.castShadow = o.receiveShadow = true; return o; };
export const box = (w, h, d, m, x = 0, y = 0, z = 0, r = 0.06) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m); o.position.set(x, y, z); return lit(o); };
/* petit bloc à arêtes vives, pour les composants minuscules */
export const cube = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return lit(o); };
export const cyl = (r, h, m, x = 0, y = 0, z = 0, r2 = r, n = 28) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, n), m); o.position.set(x, y, z); return lit(o); };
/* profil de bas en haut ; donné de haut en bas depuis l'axe, il est retourné, sinon la forme se voit de l'intérieur */
export const lathe = (pts, m, x = 0, y = 0, z = 0, n = 36) => { if (!pts[0][0] && pts[0][1] > pts.at(-1)[1]) pts = [...pts].reverse(); const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n), m); o.position.set(x, y, z); return lit(o); };
export const ring = (r, t, m, x, y, z, n = 40) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, n), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); return lit(o); };
export const tube = (pts, r, m, n = 40) => lit(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8), m));
function rr(w, d, r, P = THREE.Shape, cx = 0, cy = 0) { const s = new P(), x = w / 2, y = d / 2; s.moveTo(cx - x + r, cy - y); s.lineTo(cx + x - r, cy - y); s.absarc(cx + x - r, cy - y + r, r, -Math.PI / 2, 0); s.lineTo(cx + x, cy + y - r); s.absarc(cx + x - r, cy + y - r, r, 0, Math.PI / 2); s.lineTo(cx - x + r, cy + y); s.absarc(cx - x + r, cy + y - r, r, Math.PI / 2, Math.PI); s.lineTo(cx - x, cy - y + r); s.absarc(cx - x + r, cy - y + r, r, Math.PI, Math.PI * 1.5); return s; }
/* plaque à coins ronds, posée à plat ; hole : [largeur, longueur, rayon] évidé au centre */
export const slab = (w, d, r, h, m, hole, bevel = 0) => { const s = rr(w - bevel * 2, d - bevel * 2, r); if (hole) s.holes.push(rr(...hole, THREE.Path)); const g = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 14 }); g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return lit(new THREE.Mesh(g, m)); };
export const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
export const print = (w, d, t, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), t.isMaterial ? t : M(0xffffff, 0.75, 0, { map: t, transparent: true })); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); return o; };
/* carte imprimée : tranche verte et dessus gravé, texture à l'échelle réelle */
export function pcb(w, d, x, y, z) {
  const top = print(w, d, mat.board, x, y + 0.052, z), uv = top.geometry.attributes.uv; top.receiveShadow = true;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w + x) / 7, (uv.getY(i) * d - z) / 7);
  return [box(w, 0.1, d, mat.pcb, x, y, z, 0.03), top];
}
export const chip = (w, d, x, y, z, h = 0.12) => { const t = print(w * 0.96, d * 0.96, mat.mark, x, y + h / 2 + 0.002, z); t.receiveShadow = true; return [cube(w, h, d, mat.chip, x, y, z), t]; };
/* blindage métallique : capot, rebord et points de soudure */
export const can = (w, d, x, y, z, h = 0.16) => [box(w, h, d, mat.can, x, y, z, 0.05), box(w * 0.78, 0.02, d * 0.78, mat.can, x, y + h / 2 + 0.008, z, 0.01), cube(w + 0.08, 0.03, d + 0.08, mat.tin, x, y - h / 2 + 0.015, z)];
/* semis de petits composants (résistances, condensateurs) dans un rectangle */
export function smd(x0, z0, x1, z1, y, n, seed) {
  const r = rand(seed), out = [];
  for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), t = r() < 0.5, l = 0.13 + r() * 0.07, w = 0.08, m = [mat.capa, mat.chip, mat.capa, mat.blue][Math.floor(r() * 4)], h = 0.05 + r() * 0.03; out.push(t ? cube(l * 0.6, h, w, m, x, y + h / 2, z) : cube(w, h, l * 0.6, m, x, y + h / 2, z)); for (const s of [-1, 1]) out.push(t ? cube(l * 0.22, h * 0.94, w * 1.04, mat.tin, x + s * l * 0.4, y + h / 2, z) : cube(w * 1.04, h * 0.94, l * 0.22, mat.tin, x, y + h / 2, z + s * l * 0.4)); }
  return out;
}
/* clavier de bureau en mètres : une plaque et ses touches */
export function keyboard() {
  const k = new THREE.Group(); k.add(box(0.42, 0.014, 0.14, mat.dark, 0, 0.007, 0, 0.005));
  for (let j = 0; j < 5; j++) for (let i = 0; i < 15; i++) { if (j === 4 && i > 3 && i < 10) continue; k.add(cube(0.021, 0.007, 0.02, mat.rubber, -0.186 + i * 0.0266, 0.018, -0.05 + j * 0.025)); }
  k.add(cube(0.155, 0.007, 0.02, mat.rubber, -0.013, 0.018, 0.05)); return k;
}
/* nappe : ruban souple qui suit des points */
export function ribbon(w, pts, m = mat.flex) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), N = 18, P = [], U = [], I = [], up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const p = c.getPoint(i / N), t = c.getTangent(i / N); t.y = 0; if (t.lengthSq() > 1e-6) s.crossVectors(t, up).normalize().multiplyScalar(w / 2); P.push(p.x - s.x, p.y, p.z - s.z, p.x + s.x, p.y, p.z + s.z); U.push(0, i / N, 1, i / N); if (i < N) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return lit(new THREE.Mesh(g, m));
}
/* fusionne les maillages opaques d'un groupe par matière : mêmes images, bien moins d'appels de dessin */
export function weld(g) {
  g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(), by = new Map();
  g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.material.transparent || o.children.length || o.userData.keep) return; const k = o.material.uuid + o.castShadow + o.receiveShadow + JSON.stringify(o.userData); if (!by.has(k)) by.set(k, []); by.get(k).push(o); });
  for (const l of by.values()) {
    if (l.length < 2) continue;
    const parts = l.map((o) => { const a = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(a.attributes)) if (!['position', 'normal', 'uv'].includes(n)) a.deleteAttribute(n); a.morphAttributes = {}; return a.applyMatrix4(inv.clone().multiply(o.matrixWorld)); });
    const o = new THREE.Mesh(mergeGeometries(parts), l[0].material); o.castShadow = l[0].castShadow; o.receiveShadow = l[0].receiveShadow; Object.assign(o.userData, l[0].userData); l.forEach((x) => { x.removeFromParent(); x.geometry.dispose(); }); g.add(o);
  }
  return g;
}
/* même forme à normales lissées : une coque gonflée le long de ces normales reste fermée */
export function smooth(geo) { const g = geo.clone(); for (const n of Object.keys(g.attributes)) if (n !== 'position') g.deleteAttribute(n); const s = mergeVertices(g, 1e-3); s.computeVertexNormals(); return s; }
