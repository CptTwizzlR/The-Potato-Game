// Fysiskt lager (Next 7d): förvaringen står på fasta platser längs bakväggen och varje potatis i lagret syns.
// Bara utseende. Varje behållares innehåll kommer från G.potatoBins.
import * as THREE from 'three';
import { scene, M, mat, box } from './engine.js';
import { COL } from './collision.js';
import { G } from './state.js';
import { STORAGE_UNITS, ROOM_LEFT, PLACE, VARIETIES } from './config.js';
import { binItems } from './potatobins.js';
import { POTATO, potato, skinFor, stockShape } from './potato.js';
import { annexUnitSpot } from './storeroom.js';
import { potatoSack } from './inventoryfx.js';

let group = null, insts = {}, spots = [], cols = [], sig = '';
// Platserna framför förvaringen där man hämtar potatis med Q (Otto: man bär dem själv till vågen).
const targets = [];
export const storeTargets = () => targets;

// Platsernas x-läge längs bakväggen, i köpordning.
// Next 24: platserna efter lokalens egna står i förrådsrummet, längs dess bakvägg.
const physicalWidth = (id) => ({ sack: 0.88, pallet: 1.32, shelf: 2.16 }[id]);
export function unitPositions(list = G.storage) {
  const st = PLACE.store || {}, z = st.front ? PLACE.d / 2 - 0.9 : -PLACE.d / 2 + 0.9;
  // Startsäckarna står i en tät, gemensam rad. Om stora ersättare inte ryms får de en reservplats.
  const cluster = new Map();
  if (PLACE.shopDivider) {
    let edge = -3.76;
    for (let k = 0; k < Math.min(list.length, 3); k++) {
      const w = physicalWidth(list[k]);
      if (edge - w < -8.13) break;
      cluster.set(k, { x: edge - w / 2, z: 5.35, front: true });
      edge -= w + 0.14;
    }
  }
  let x = st.x0 !== undefined ? st.x0 : ROOM_LEFT + 0.9, ax = 0;
  return list.map((id, k) => {
    const w = STORAGE_UNITS[id].w;
    if (k >= PLACE.slots) { const p = annexUnitSpot(ax, w); ax += w + 0.35; return p; }
    if (cluster.has(k)) return cluster.get(k);
    if (st.positions?.[k]) return st.positions[k];
    const p = { x: x + w / 2, z, front: !!st.front }; x += w + 0.35; return p;
  });
}

// Punkter där potatisarna ligger i en förvaring (lokalt, botten först), lika många som kapaciteten.
function unitSpots(id) {
  const out = [];
  const {height} = POTATO;
  if (id === 'sack') {
    // Sex i varje lager. Det översta lagret är smalare vid öppningen.
    for (let i=0;i<25;i++) {
      const row = Math.floor(i/6), slot = i%6;
      out.push([.181*(slot%3-1), .035+height*row, i===24 ? 0 : (slot<3 ? -.072 : .072)]);
    }
  } else if (id === 'pallet') {
    for (let i=0;i<60;i++) out.push([.24*(i%5-2),.14+height*Math.floor(i/20),.22*(Math.floor(i/5)%4-1.5)]);
  } else {
    for (let y of [.12,.74,1.36]) for (let i=0;i<50;i++)
      out.push([.2*(i%10-4.5), y+height*Math.floor(i/30), .19*(Math.floor(i/10)%3-1)]);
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
    const p = pos[k], w = PLACE.shopDivider ? physicalWidth(id) : STORAGE_UNITS[id].w;
    buildUnit(id, p);
    targets.push({ store: true, k, id, x: p.x, z: p.z, w, sx: p.x, sz: p.z + (p.front ? -1.15 : 1.15) });
    spots.push(unitSpots(id).map((s) => [p.x + s[0], s[1], p.z + s[2]]));
    const [rx, rz] = PLACE.shopDivider
      ? { sack: [0.44, 0.39], pallet: [0.66, 0.525], shelf: [1.08, 0.33] }[id] : [w / 2, 0.45];
    const c = [p.x - rx, p.x + rx, p.z - rz, p.z + rz]; c.height = id === 'shelf' ? 2.1 : 0.8; COL.push(c); cols.push(c);
  });
  const capacity = spots.reduce((n, batch) => n + batch.length, 0);
  insts = {};
  for (const v of Object.keys(VARIETIES)) {
    insts[v] = Array.from({length:10}, (_,id) => {
      const im = new THREE.InstancedMesh(potato(id).whole, skinFor(v), Math.max(1, Math.ceil(capacity/10)));
      im.castShadow = true; im.count = 0; im.visible = false; group.add(im);
      return im;
    });
  }
  updateStorage();
}

// Varje behållare visar sitt verkliga innehåll, utan att potatis hoppar mellan platser.
const m4 = new THREE.Matrix4();
export function updateStorage() {
  if (!group) return;
  const bins = G.storage.map((_, k) => binItems(G, k).slice(0, spots[k].length).map((it) => it.v));
  const ns = JSON.stringify(bins);
  if (ns === sig) return; sig = ns;
  const used = Object.fromEntries(Object.keys(insts).map((v) => [v, Array(10).fill(0)]));
  let n = 0;
  bins.forEach((items, k) => {
    items.forEach((v, i) => {
      const s = spots[k][i], j = stockShape(n + i), im = insts[v]?.[j];
      if (!im) return;
      m4.makeTranslation(s[0], s[1], s[2]); im.setMatrixAt(used[v][j]++, m4);
    });
    n += spots[k].length;
  });
  for (const [v, ims] of Object.entries(insts)) ims.forEach((im, j) => {
    im.count = used[v][j]; im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true;
  });
}
