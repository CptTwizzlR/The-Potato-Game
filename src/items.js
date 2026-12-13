// Varorna på bandet: potatis (0), skalad (1), skivor (2), friterat (3), kryddat (4), påse (5).
import * as THREE from 'three';
import { BENCH_POS, toolSlot } from './benchfx.js';
import { M, mat, rnd, clamp } from './engine.js';
import { BELT_Y, FRY_IDEAL, FRY_ZONE, VARIETIES } from './config.js';
import { bagMats } from './world.js';
import { POT, potatoMat, potatoMesh } from './models.js';

// Storlekar i meter. Lite större än i verkligheten så att de syns, men små bredvid spelaren.
const potGeo = new THREE.SphereGeometry(0.11, 12, 8);
const sliceGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.02, 14);
const bagGeo = new THREE.BoxGeometry(0.28, 0.38, 0.1);
const peeled = M(0xf1d27a, { roughness: 0.7 });

export const C_PALE = new THREE.Color(0xf0dc98);
export const C_GOLD = new THREE.Color(0xe2a646);
const C_BURNT = new THREE.Color(0x4a2810);

// ideal = sekunder för perfekt fritering (längre för kettle-chips)
export function fryColor(t, ideal = FRY_IDEAL) {
  return t <= ideal
    ? C_PALE.clone().lerp(C_GOLD, clamp(t / ideal, 0, 1))
    : C_GOLD.clone().lerp(C_BURNT, clamp((t - ideal) / 3.5, 0, 1));
}
// I det gröna fältet (FRY_ZONE) blir chipsen bäst, närmast mitten allra bäst. Utanför sjunker kvaliteten.
export function fryQuality(t, ideal = FRY_IDEAL) {
  const d = Math.abs(t - ideal);
  return d <= FRY_ZONE ? 1 + 0.04 * (1 - d / FRY_ZONE) : clamp(1 - (d - FRY_ZONE) / 2.5, 0.1, 1);
}
const varMats = {};
const varMat = (v) => varMats[v] || (varMats[v] = M(VARIETIES[v].c, { roughness: 0.85 }));

export function setStage(it, st) {
  it.stage = st;
  const g = it.g;
  while (g.children.length) g.remove(g.children[0]);
  if (st < 2) {
    if (it.shape === undefined) it.shape = Math.floor(Math.random() * 10); // potatisar ser olika ut
    if (POT.ready) { // Blender-potatis: en av tio former, färgad efter sort eller skalad
      const hex = st ? 0xf1d27a : it.r && it.r.variety !== 'russet' ? VARIETIES[it.r.variety].c : 0xa8783e;
      const m = potatoMesh(it.shape, potatoMat(hex));
      m.position.y = 0.09;
      m.rotation.set(Math.random() * 0.4 - 0.2, Math.random() * 6.28, Math.random() * 0.4 - 0.2);
      g.add(m);
    } else {
      const m = new THREE.Mesh(potGeo, st ? peeled : it.r && it.r.variety !== 'russet' ? varMat(it.r.variety) : mat.potato);
      m.scale.set(1, 0.78, 0.85);
      m.position.y = 0.09;
      m.rotation.y = Math.random() * 3;
      m.castShadow = true;
      g.add(m);
    }
  } else if (st < 5) {
    if (!it.mat) it.mat = M(0xf3e2a6, { roughness: 0.6 });
    for (let k = 0; k < 6; k++) {
      const m = new THREE.Mesh(sliceGeo, it.mat);
      m.position.set(-0.1 + k * 0.04, 0.02 + k * 0.006, rnd(-0.05, 0.05));
      m.rotation.set(rnd(-0.15, 0.15), 0, -0.35);
      m.castShadow = true;
      g.add(m);
    }
  } else {
    const m = new THREE.Mesh(bagGeo, bagMats[it.fl]);
    if (it.r && it.r.bag === 'maxi') m.scale.set(1.35, 1.35, 1.4);
    m.position.y = 0.19;
    m.castShadow = true;
    g.add(m);
  }
}

export function placeOnBelt(it, line) {
  it.g.visible = true;
  it.g.rotation.set(0, 0, 0);
  it.g.position.set(it.x, BELT_Y + 0.07, line.z);
}

// i = plats i ordningen när flera varor ligger på bänken (Next 21: handverktyg tar flera åt gången)
export function placeOnBench(it, s, i = 0) {
  const b = BENCH_POS[s.d.id] || [0, 0.92];
  const ts = s.data.tool && !s.data.tier ? toolSlot(s.d.id, i) : null;
  it.g.visible = true;
  it.g.rotation.set(0, 0, 0);
  if (ts) it.g.position.set(s.x + ts[0], ts[1], s.z + ts[2]);
  else it.g.position.set(s.x + b[0] + i * 0.16, b[1], s.z + (s.d.id === 'fry' ? 1.0 : 1.05));
}
