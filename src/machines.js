// 3D-modeller för maskinerna. Byggs när en maskin köps och ersätter handarbetsbänken.
// s.sp får snurrande delar: [objekt, axel, hastighet].
import * as THREE from 'three';
import { M, mat, mesh, box, cyl, rnd } from './engine.js';
import { FLAVORS } from './config.js';
import { G } from './state.js';
import { addCollider } from './collision.js';
import { drawSign } from './world.js';

function frame(g, m, h) {
  for (const z of [-1.15, 1.15]) {
    box(2.6, 0.15, 0.15, m, 0, h, z, g);
    for (const x of [-1.2, 1.2]) box(0.15, h, 0.15, m, x, h / 2, z, g);
  }
}

const BUILDERS = {
  in(g, s) {
    const gm = M(0x3d8a5a, { metalness: 0.4, roughness: 0.45 });
    frame(g, gm, 2.2);
    cyl(1.6, 0.45, 2, gm, 0, 3.3, 0, g);
    for (let k = 0; k < 12; k++) mesh(new THREE.SphereGeometry(0.3, 10, 8), mat.potato, rnd(-1, 1), 4.35 + rnd(0, 0.3), rnd(-1, 1), g).scale.set(1, 0.8, 0.85);
    const dr = new THREE.Group(); dr.position.set(0, 2.6, 0); g.add(dr);
    cyl(0.35, 0.35, 2.4, mat.steel, 0, 0, 0, dr, 12).rotation.z = Math.PI / 2;
    for (let k = 0; k < 4; k++) box(2.4, 0.05, 0.06, mat.dark, 0, Math.cos(k * 1.57) * 0.36, Math.sin(k * 1.57) * 0.36, dr);
    s.sp.push([dr, 'x', 4]);
  },
  skal(g, s) {
    frame(g, mat.dark, 1.6);
    const dr = new THREE.Group(); dr.position.y = 2.6; g.add(dr);
    cyl(1.05, 1.05, 2.6, mat.steel, 0, 0, 0, dr, 20).rotation.z = Math.PI / 2;
    const rib = M(0x8e959c, { metalness: 0.6 });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; box(2.62, 0.08, 0.12, rib, 0, Math.cos(a) * 1.06, Math.sin(a) * 1.06, dr).rotation.x = -a; }
    for (const x of [-1.32, 1.32]) cyl(1.12, 1.12, 0.1, mat.dark, x, 0, 0, dr, 20).rotation.z = Math.PI / 2;
    s.sp.push([dr, 'x', 4]);
    cyl(0.7, 0.3, 0.8, mat.steel, -1.6, 2.4, 0, g);
    box(0.8, 0.6, 0.8, M(0x2f5f9e), 0, 3.95, 0, g);
  },
  skiv(g, s) {
    frame(g, mat.dark, 1.5);
    box(2.4, 1.3, 2.4, M(0xc8352c), 0, 2.2, 0, g);
    box(2.5, 0.12, 2.5, mat.steel, 0, 2.9, 0, g);
    const dg = new THREE.Group(); dg.position.y = 3.15; g.add(dg);
    cyl(0.95, 0.95, 0.25, mat.steel, 0, 0, 0, dg);
    for (let k = 0; k < 6; k++) box(1.8, 0.08, 0.12, mat.dark, 0, 0.15, 0, dg).rotation.y = k * 0.52;
    s.sp.push([dg, 'y', 9]);
    cyl(0.9, 0.35, 1, mat.steel, 0, 3.9, 0, g);
  },
  fry(g, s) {
    const fm = M(0x9aa2aa, { metalness: 0.7, roughness: 0.3 });
    box(4.4, 1.3, 2.6, fm, 0, 1.25, 0, g);
    s.oil = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.2), M(0xd99a2b, { emissive: 0xb0600c, emissiveIntensity: 0.55, roughness: 0.15 }));
    s.oil.rotation.x = -Math.PI / 2; s.oil.position.y = 1.91; g.add(s.oil);
    const pw = new THREE.Group(); pw.position.set(0, 2.15, 0); g.add(pw);
    for (let k = 0; k < 4; k++) box(0.08, 0.9, 2.1, mat.dark, 0, 0, 0, pw).rotation.z = k * 0.785;
    s.sp.push([pw, 'z', -1.5]);
    box(4.6, 0.8, 2.8, fm, 0, 4.1, 0, g);
    for (const x of [-2.2, 2.2]) for (const z of [-1.3, 1.3]) box(0.1, 2, 0.1, fm, x, 2.9, z, g);
    cyl(0.45, 0.45, 4.8, fm, 0, 6.9, 0, g, 14);
  },
  krydd(g, s) {
    frame(g, mat.dark, 1.6);
    const om = M(0xe6a11e, { metalness: 0.3 });
    const piv = new THREE.Group(); piv.position.y = 2.7; piv.rotation.z = -0.12; g.add(piv);
    const dr = new THREE.Group(); piv.add(dr);
    cyl(1.1, 1.1, 3.2, om, 0, 0, 0, dr, 20).rotation.z = Math.PI / 2;
    for (let k = 0; k < 3; k++) cyl(1.18, 1.18, 0.15, mat.steel, -1 + k, 0, 0, dr, 20).rotation.z = Math.PI / 2;
    s.sp.push([dr, 'x', 2.2]);
    cyl(0.8, 0.25, 1.4, mat.steel, -0.6, 4.6, 0, g);
    s.band = cyl(0.82, 0.82, 0.25, M(FLAVORS[G.flavor].c), -0.6, 5.1, 0, g);
  },
  pase(g, s) {
    const bm = M(0x2b5fae, { metalness: 0.3 });
    for (const z of [-1.15, 1.15]) box(2.4, 1.7, 0.2, bm, 0, 0.85, z, g);
    box(2.2, 3.4, 2.4, bm, 0, 3.4, 0, g);
    box(1.4, 1.6, 0.05, M(0x9ec8e8, { metalness: 0.4, roughness: 0.1, emissive: 0x2a4a66, emissiveIntensity: 0.5 }), 0, 3.4, 1.21, g).castShadow = false;
    const rl = new THREE.Group(); rl.position.set(0, 5.6, 0); g.add(rl);
    cyl(0.6, 0.6, 2, M(0xd8dde2, { metalness: 0.8, roughness: 0.25 }), 0, 0, 0, rl).rotation.x = Math.PI / 2;
    s.sp.push([rl, 'z', 2]);
    const wh = new THREE.Group(); wh.position.set(0, 6.7, 0); g.add(wh);
    cyl(0.35, 0.35, 0.8, mat.steel, 0, 0, 0, wh, 12);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; box(0.32, 0.5, 0.32, mat.steel, Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95, wh).rotation.y = -a; }
    s.sp.push([wh, 'y', 0.8]);
  },
  salj(g, s) {
    const tr = new THREE.Group(); tr.position.set(4.6, 0, -0.3); g.add(tr);
    box(2.3, 2.4, 4.2, M(0xf6c418), 0, 1.9, 0, tr);
    box(2.3, 1.8, 1.5, M(0x2b5fae), 0, 1.6, 2.9, tr);
    box(2, 0.7, 0.05, M(0x9ec8e8, { metalness: 0.4, roughness: 0.1 }), 0, 2.1, 3.66, tr);
    for (const x of [-1.05, 1.05]) for (const z of [-1.3, 1.3, 2.9]) cyl(0.45, 0.45, 0.3, mat.blk, x, 0.45, z, tr, 16).rotation.z = Math.PI / 2;
    box(2.6, 0.12, 0.8, mat.steel, 2.2, 1.05, 0, g);
    addCollider(s.x + 3.3, s.x + 5.9, s.z - 2.5, s.z + 3.8);
  },
};

// Byt maskinnivå på en station (0 = handarbete).
export function setTier(s, t) {
  s.data.tier = t;
  if (s.mg) { s.g.remove(s.mg); s.mg = null; }
  s.sp.length = 0; s.band = null; s.oil = null;
  if (t > 0) { s.mg = new THREE.Group(); s.g.add(s.mg); BUILDERS[s.d.id](s.mg, s); }
  s.mp.visible = t === 0;
  if (s.busy && t > 0) { s.busy.g.visible = false; s.frying = false; s.t = 0; }
  drawSign(s);
}
