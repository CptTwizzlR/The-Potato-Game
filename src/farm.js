// Potatisfältet utanför ytterdörren (Next 8): gräsyta, staket, rutor med plantor och maskiner.
// Bara utseende och mål för spelaren. Spelstatus (G.field) ändras i logic.js.
import * as THREE from 'three';
import { scene, M, mat, box, cyl, mesh } from './engine.js';
import { COL, addCollider } from './collision.js';
import { G } from './state.js';
import { FARM, PLACE } from './config.js';
import { DOOR } from './world.js';

export const plots = []; // körtidsobjekt per ruta: { plot: true, i, sx, sz, g, sprouts }
export const FIELD = { built: false, x0: 0, x1: 0, z1: 0, planter: null, harvester: null };
const soil = M(0x5a3b22, { roughness: 1 }), leaf = M(0x4f9a3a, { roughness: 0.9 }), ripe = M(0x9aa83a, { roughness: 0.9 });
const step = FARM.plot + FARM.gap;

export const plotPos = (i) => ({ x: DOOR.x - 1 + (i % 3) * step, z: DOOR.z + 3 + Math.floor(i / 3) * step });

// Bygg fältet om det är köpt. Kan anropas igen när fältet byggs ut.
export function buildFarm() {
  if (!G.field) return;
  if (!FIELD.built) {
    FIELD.built = true;
    scene.background = new THREE.Color(0x9cc4e4); // himmel syns genom dörren
    scene.fog.color.set(0x9cc4e4);
    const x0 = DOOR.x - 5, x1 = DOOR.x + 11, z1 = DOOR.z + 15;
    Object.assign(FIELD, { x0, x1, z1 });
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - DOOR.z), M(0x6f9e4a, { roughness: 1 }));
    gr.rotation.x = -Math.PI / 2; gr.position.set((x0 + x1) / 2, 0.005, (DOOR.z + z1) / 2); gr.receiveShadow = true; scene.add(gr);
    // staket runt fältet
    const wood = mat.wood;
    for (let x = x0; x <= x1; x += 2) box(0.1, 1, 0.1, wood, x, 0.5, z1);
    for (let z = DOOR.z + 1; z <= z1; z += 2) { box(0.1, 1, 0.1, wood, x0, 0.5, z); box(0.1, 1, 0.1, wood, x1, 0.5, z); }
    box(x1 - x0, 0.08, 0.06, wood, (x0 + x1) / 2, 0.8, z1); box(x1 - x0, 0.08, 0.06, wood, (x0 + x1) / 2, 0.45, z1);
    for (const x of [x0, x1]) { box(0.06, 0.08, z1 - DOOR.z, wood, x, 0.8, (DOOR.z + z1) / 2); box(0.06, 0.08, z1 - DOOR.z, wood, x, 0.45, (DOOR.z + z1) / 2); }
    addCollider(x0 - 1, x0, DOOR.z, z1 + 1); addCollider(x1, x1 + 1, DOOR.z, z1 + 1); addCollider(x0 - 1, x1 + 1, z1, z1 + 1);
    // dörren öppnas
    const i = COL.indexOf(DOOR.col); if (i >= 0) COL.splice(i, 1);
    if (DOOR.mesh) DOOR.mesh.rotation.y = Math.PI / 2;
  }
  while (plots.length < G.field.plots.length) {
    const i = plots.length, { x, z } = plotPos(i);
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    box(FARM.plot, 0.12, FARM.plot, soil, 0, 0.06, 0, g);
    for (let r = 0; r < 3; r++) box(FARM.plot - 0.2, 0.08, 0.22, soil, 0, 0.15, -0.6 + r * 0.6, g); // fåror
    const sprouts = new THREE.Group(); g.add(sprouts);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const p = new THREE.Group(); p.position.set(-0.6 + c * 0.6, 0.18, -0.6 + r * 0.6); sprouts.add(p);
      cyl(0.02, 0.03, 0.3, leaf, 0, 0.15, 0, p);
      mesh(new THREE.SphereGeometry(0.16, 8, 6), leaf, 0, 0.32, 0, p).scale.set(1, 0.6, 1);
    }
    plots.push({ plot: true, i, sx: x, sz: z, g, sprouts });
  }
  if (G.field.planter && !FIELD.planter) {
    FIELD.planter = new THREE.Group(); FIELD.planter.position.set(FIELD.x0 + 1.4, 0, DOOR.z + 4); scene.add(FIELD.planter);
    box(1.2, 0.6, 1.6, M(0x3f8a3a), 0, 0.6, 0, FIELD.planter); box(1.3, 0.5, 0.5, M(0x8a5a32), 0, 1.1, -0.5, FIELD.planter);
    for (const sx of [-0.6, 0.6]) for (const sz of [-0.55, 0.55]) cyl(0.25, 0.25, 0.15, mat.dark, sx, 0.25, sz, FIELD.planter).rotation.z = Math.PI / 2;
  }
  if (G.field.harvester && !FIELD.harvester) {
    FIELD.harvester = new THREE.Group(); FIELD.harvester.position.set(FIELD.x0 + 1.4, 0, DOOR.z + 7); scene.add(FIELD.harvester);
    box(1.3, 0.9, 2, M(0xc0392b), 0, 0.8, 0, FIELD.harvester); box(1.5, 0.3, 0.5, mat.yel, 0, 0.35, 1.1, FIELD.harvester);
    for (const sx of [-0.65, 0.65]) for (const sz of [-0.6, 0.6]) cyl(0.3, 0.3, 0.18, mat.dark, sx, 0.3, sz, FIELD.harvester).rotation.z = Math.PI / 2;
  }
}

// Plantornas storlek följer hur långt de har vuxit.
export function updateFarmVisuals(growth) {
  if (!G.field) return;
  for (const p of plots) {
    const d = G.field.plots[p.i];
    const k = d && d.v ? growth(d) : 0;
    p.sprouts.visible = !!(d && d.v);
    const sc = 0.2 + Math.min(1, k) * 0.9;
    p.sprouts.scale.set(sc, sc, sc);
    for (const c of p.sprouts.children) c.children[1].material = k >= 1 ? ripe : leaf;
  }
}

export const insideField = () => G.field && FIELD.built;
export const outdoorBounds = () => (G.field && FIELD.built ? { x0: FIELD.x0, x1: FIELD.x1, z1: FIELD.z1 } : null);
export { PLACE };
