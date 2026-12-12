// Varorna på bandet: potatis (0), skalad (1), skivor (2), friterat (3), kryddat (4), påse (5).
import * as THREE from 'three';
import { M, mat, rnd, clamp } from './engine.js';
import { BELT_Y, FRY_IDEAL } from './config.js';
import { bagMats } from './world.js';

const potGeo = new THREE.SphereGeometry(0.3, 12, 8);
const sliceGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.04, 14);
const bagGeo = new THREE.BoxGeometry(0.55, 0.75, 0.22);
const peeled = M(0xf1d27a, { roughness: 0.7 });

export const C_PALE = new THREE.Color(0xf0dc98);
export const C_GOLD = new THREE.Color(0xe2a646);
const C_BURNT = new THREE.Color(0x4a2810);

export function fryColor(t) {
  return t <= FRY_IDEAL
    ? C_PALE.clone().lerp(C_GOLD, clamp(t / FRY_IDEAL, 0, 1))
    : C_GOLD.clone().lerp(C_BURNT, clamp((t - FRY_IDEAL) / 3.5, 0, 1));
}
export const fryQuality = (t) => clamp(1 - Math.abs(t - FRY_IDEAL) / 3, 0.1, 1);

export function setStage(it, st) {
  it.stage = st;
  const g = it.g;
  while (g.children.length) g.remove(g.children[0]);
  if (st < 2) {
    const m = new THREE.Mesh(potGeo, st ? peeled : mat.potato);
    m.scale.set(1, 0.78, 0.85);
    m.position.y = 0.24;
    m.rotation.y = Math.random() * 3;
    m.castShadow = true;
    g.add(m);
  } else if (st < 5) {
    if (!it.mat) it.mat = M(0xf3e2a6, { roughness: 0.6 });
    for (let k = 0; k < 6; k++) {
      const m = new THREE.Mesh(sliceGeo, it.mat);
      m.position.set(-0.22 + k * 0.09, 0.05 + k * 0.012, rnd(-0.12, 0.12));
      m.rotation.set(rnd(-0.15, 0.15), 0, -0.35);
      m.castShadow = true;
      g.add(m);
    }
  } else {
    const m = new THREE.Mesh(bagGeo, bagMats[it.fl]);
    m.position.y = 0.38;
    m.castShadow = true;
    g.add(m);
  }
}

export function placeOnBelt(it, line) {
  it.g.visible = true;
  it.g.rotation.set(0, 0, 0);
  it.g.position.set(it.x, BELT_Y + 0.06, line.z);
}

export function placeOnBench(it, s) {
  it.g.visible = true;
  it.g.position.set(s.x, s.d.id === 'fry' ? 1.05 : 0.92, s.z + 1.05);
}
