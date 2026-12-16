// Enkla partiklar (ånga, skal, kryddor, mynt) från en återanvänd pool.
import * as THREE from 'three';
import { scene, M, rnd, mat, cam } from './engine.js';
import { FLAVORS } from './config.js';

const geo = new THREE.SphereGeometry(1, 6, 4);
const pool = [];

export const pm = {
  steam: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }),
  peel: M(0x7a4a22),
  chip: M(0xf3e2a6),
  coin: M(0xf6c418, { metalness: 0.8, roughness: 0.3 }),
  potato: mat.potato,
  dust: FLAVORS.map((f) => new THREE.MeshBasicMaterial({ color: f.c, transparent: true, opacity: 0.75 })),
};

// o: s = spridning, v = sidohastighet, vy = upphastighet, g = gravitation, life = livslängd, size, grow = växer (ånga)
export function emit(x, y, z, m, n, o) {
  for (let i = 0; i < n; i++) {
    let p = pool.find((q) => !q.on);
    if (!p) {
      if (pool.length > 320) return;
      p = { m: new THREE.Mesh(geo, m) };
      scene.add(p.m);
      pool.push(p);
    }
    p.on = true;
    p.m.material = m;
    p.m.visible = true;
    p.m.position.set(x + rnd(-1, 1) * o.s, y, z + rnd(-1, 1) * o.s);
    p.v = new THREE.Vector3(rnd(-1, 1) * o.v, o.vy * rnd(0.6, 1.4), rnd(-1, 1) * o.v);
    p.gr = o.g || 0;
    p.life = p.max = o.life;
    p.size = o.size;
    p.grow = o.grow || 0;
    // En återanvänd partikel behöll sin gamla storlek (t.ex. en stor ångpuff) i en bildruta,
    // så att en jättelik fläck blinkade till framför kameran (Otto). Börja alltid från rätt storlek.
    p.m.scale.setScalar(p.grow ? 0.001 : p.size);
  }
}

export function updateParticles(dt) {
  for (const p of pool) {
    if (!p.on) continue;
    p.life -= dt;
    if (p.life <= 0) { p.on = false; p.m.visible = false; continue; }
    p.v.y -= p.gr * dt;
    p.m.position.addScaledVector(p.v, dt);
    const k = p.life / p.max;
    p.m.scale.setScalar(p.size * (p.grow ? (1 + (1 - k) * p.grow) * Math.min(1, k * 3) : k));
    // Partiklar precis framför kameran blir stora fläckar som flimrar (Otto). Dölj dem på nära håll.
    p.m.visible = p.m.position.distanceToSquared(cam.position) > 0.8 * 0.8;
  }
}
