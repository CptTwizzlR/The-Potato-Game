// Fysiskt lager (Next 7d): förvaringen står på fasta platser längs bakväggen och varje potatis i lagret syns.
// Bara utseende. Vad man äger (G.storage) och hur mycket potatis man har (G.stock) ändras i logic.js.
import * as THREE from 'three';
import { scene, M, mat, box } from './engine.js';
import { COL } from './collision.js';
import { G } from './state.js';
import { STORAGE_UNITS, ROOM_LEFT, PLACE, VARIETIES } from './config.js';
import { potStock } from './recipes.js';
import { POT, potatoMat } from './models.js';
import { annexUnitSpot } from './storeroom.js';
import { potatoSack } from './inventoryfx.js';

const R = 0.11; // samma storlek som de potatisar man bär (Otto)
const VCOL = { russet: 0x8a5a2c, yukon: 0xb8902c, sweet: 0xa8481e };
let group = null, insts = {}, spots = [], cols = [], sig = '', withPot = false;
// Platserna framför förvaringen där man hämtar potatis med Q (Otto: man bär dem själv till vågen).
const targets = [];
export const storeTargets = () => targets;

// Platsernas x-läge längs bakväggen, i köpordning.
// Next 24: platserna efter lokalens egna står i förrådsrummet, längs dess bakvägg.
export function unitPositions(list = G.storage) {
  const st = PLACE.store || {}, z = st.front ? PLACE.d / 2 - 0.9 : -PLACE.d / 2 + 0.9;
  let x = st.x0 !== undefined ? st.x0 : ROOM_LEFT + 0.9, ax = 0;
  return list.map((id, k) => {
    const w = STORAGE_UNITS[id].w;
    if (k >= PLACE.slots) { const p = annexUnitSpot(ax, w); ax += w + 0.35; return p; }
    if (st.positions?.[k]) return st.positions[k];
    const p = { x: x + w / 2, z, front: !!st.front }; x += w + 0.35; return p;
  });
}

// Punkter där potatisarna ligger i en förvaring (lokalt, botten först), lika många som kapaciteten.
function unitSpots(id) {
  const out = [];
  if (id === 'sack') { // en hög i säcken: mitten + sex runtom per lager, toppen sticker upp ur säcken
    for (let l = 0; out.length < 25; l++) {
      const r = 0.21 - l * 0.02, o = l * 0.5;
      out.push([0, 0.11 + l * 0.15, 0]);
      for (let k = 0; k < 6 && out.length < 25; k++) out.push([Math.cos(o + k * 1.047) * r, 0.11 + l * 0.15, Math.sin(o + k * 1.047) * r]);
    }
  } else if (id === 'pallet') { // 5 × 4 per lager i backen, tre lager
    for (let l = 0; out.length < 60; l++) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if (out.length < 60) out.push([-0.5 + i * 0.25 + (l % 2) * 0.05, 0.22 + l * 0.15, -0.36 + j * 0.24 + (l % 2) * 0.04]);
  } else { // hyllan: 10 × 3 per lager, två lager per hyllplan, 50 per plan
    for (const y of [0.21, 0.83, 1.45]) { const n0 = out.length; for (let l = 0; l < 2; l++) for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) if (out.length - n0 < 50) out.push([-0.9 + i * 0.2 + l * 0.045, y + l * 0.14, -0.2 + j * 0.2 + l * 0.035]); }
  }
  return out;
}

function buildUnit(id, p) {
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); group.add(g);
  if (id === 'sack') {
    g.add(potatoSack(p.front, Math.round(p.x * 17)));
  } else if (id === 'pallet') {
    for (const z of [-0.45, 0, 0.45]) box(1.3, 0.1, 0.12, mat.wood, 0, 0.05, z, g);
    box(1.3, 0.04, 1.05, mat.wood, 0, 0.12, 0, g);
    const crate = M(0xc49a63, { roughness: 1 });
    for (const z of [-0.5, 0.5]) box(1.3, 0.4, 0.04, crate, 0, 0.34, z, g);
    for (const x of [-0.64, 0.64]) box(0.04, 0.4, 1.0, crate, x, 0.34, 0, g);
  } else {
    const steel = M(0x3d6f9e, { metalness: 0.4, roughness: 0.6 });
    for (const x of [-1.05, 1.05]) for (const z of [-0.3, 0.3]) box(0.06, 2.1, 0.06, steel, x, 1.05, z, g);
    for (const y of [0.1, 0.72, 1.34, 1.96]) box(2.16, 0.04, 0.66, mat.wood, 0, y, 0, g);
  }
  return g;
}

// Bygg om förvaringen när man köper ny. Potatisarna uppdateras i updateStorage.
export function buildStorage() {
  if (group) scene.remove(group);
  for (const c of cols) { const i = COL.indexOf(c); if (i >= 0) COL.splice(i, 1); }
  cols = []; spots = []; sig = '';
  group = new THREE.Group(); scene.add(group);
  const pos = unitPositions();
  targets.length = 0;
  G.storage.forEach((id, k) => {
    const p = pos[k], w = STORAGE_UNITS[id].w;
    buildUnit(id, p);
    targets.push({ store: true, k, id, x: p.x, z: p.z, w, sx: p.x, sz: p.z + (p.front ? -1.15 : 1.15) });
    for (const s of unitSpots(id)) spots.push([p.x + s[0], s[1], p.z + s[2], id]);
    const [rx, rz] = PLACE.shopDivider
      ? { sack: [0.44, 0.39], pallet: [0.66, 0.525], shelf: [1.08, 0.33] }[id] : [w / 2, 0.45];
    const c = [p.x - rx, p.x + rx, p.z - rz, p.z + rz]; c.height = id === 'shelf' ? 2.1 : 0.8; COL.push(c); cols.push(c);
  });
  // en InstancedMesh per sort, så att varje sort har sin färg
  // med Blender-potatisarna blir det en InstancedMesh per sort och form (tio former)
  insts = {}; withPot = POT.ready;
  const geo = new THREE.SphereGeometry(R, 8, 6); geo.scale(1, 0.75, 0.85);
  const shapes = POT.ready ? POT.nodes.map((n) => { let m = null; n.traverse((o) => { if (o.isMesh) m = o; }); return m; }) : [null];
  const poses = [];
  for (const v of Object.keys(VARIETIES)) {
    insts[v] = shapes.map((sm, index) => {
      const col = VCOL[v] || VCOL.russet;
      const im = new THREE.InstancedMesh(sm ? sm.geometry : geo, sm ? potatoMat(col) : M(col, { roughness: 0.9 }), Math.max(1, spots.length));
      im.userData.local = sm ? sm.matrix.clone() : null; // kvantiseringens skala och förskjutning
      if (PLACE.shopDivider) im.userData.poses = poses[index] ??= storagePoses(im);
      im.castShadow = true; im.count = 0; im.visible = false; group.add(im);
      return im;
    });
  }
  updateStorage();
}

// Visa lika många potatisar som det finns i lagret, sort för sort (en plats per potatis).
const sc = new THREE.Vector3(1, 1, 1); // Blender-potatisen i full storlek, som i händerna och på borden (Otto)
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v3 = new THREE.Vector3();
// Förberäkna åtta vridningar per form. Mät de faktiska hörnen så att även
// en avlång potatis vilar på hyllplanet och ryms mellan stolparna.
function storagePoses(im) {
  const pos = im.geometry.attributes.position, v = new THREE.Vector3();
  return Array.from({ length: 8 }, (_, j) => {
    const m = new THREE.Matrix4().makeRotationY(j * Math.PI / 4);
    if (im.userData.local) m.multiply(im.userData.local);
    const bounds = new THREE.Box3();
    for (let i = 0; i < pos.count; i++) bounds.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(m));
    const size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
    // Två lager om 14 cm. Behåll formens proportioner i horisontalplanet.
    const k = Math.min(1, 0.19 / Math.max(size.x, size.z));
    return new THREE.Matrix4().makeScale(k, 0.14 / size.y, k)
      .multiply(new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z)).multiply(m);
  });
}

export function updateStorage() {
  if (!group) return;
  if (POT.ready && !withPot) { buildStorage(); return; } // potatisformerna laddades efter att lagret byggdes
  const vs = Object.keys(VARIETIES), counts = vs.map((v) => potStock(v)), ns = counts.join(',');
  if (ns === sig) return; sig = ns;
  let n = 0;
  vs.forEach((v, k) => {
    const ims = insts[v], cs = ims.map(() => 0);
    for (let i = 0; i < counts[k] && n < spots.length; i++, n++) {
      const s = spots[n], j = (n * 7) % ims.length, im = ims[j];
      if (im.userData.poses && s[3] !== 'sack') {
        const y = s[3] === 'shelf' ? s[1] - 0.09 : s[1] - 0.08;
        m4.makeTranslation(s[0], y, s[2]).multiply(im.userData.poses[n % 8]);
      } else {
        e.set(0, (n * 2.39) % 6.28, ((n * 1.7) % 1) - 0.5); q.setFromEuler(e);
        m4.compose(v3.set(s[0], s[1], s[2]), q, im.userData.local ? sc : one);
        if (im.userData.local) m4.multiply(im.userData.local);
      }
      im.setMatrixAt(cs[j]++, m4);
    }
    ims.forEach((im, j) => { im.count = cs[j]; im.visible = cs[j] > 0; im.instanceMatrix.needsUpdate = true; });
  });
}
