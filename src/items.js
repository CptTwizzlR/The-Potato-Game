import { stationPoint, stationYaw } from './station-space.js';
// Varorna på bandet: potatis (0), skalad (1), skivor (2), friterat (3), kryddat (4), påse (5).
import * as THREE from 'three';
import { BENCH_POS, toolSlot } from './benchfx.js';
import { M, mat, rnd, clamp, ctex } from './engine.js';
import { PLACE, BELT_Y, FRY_IDEAL, FRY_ZONE, VARIETIES } from './config.js';
import { bagMesh } from './bags.js';
import { RECIPES } from './config.js';
import { POT, potatoMat, potatoMesh } from './models.js';
import { productMesh } from './productfx.js';
import { G } from './state.js';
import { peelerBoard, peelerInputSlot } from './peelerfx.js';
import { aimedSeasoning, seasonSlot } from './seasonfx.js';
import { preciseFryer, fryBasketSpot } from './fryerfx.js';

// Storlekar i meter. Lite större än i verkligheten så att de syns, men små bredvid spelaren.
const potGeo = new THREE.SphereGeometry(0.11, 12, 8);
const sliceGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.02, 14);
// Ett friterat chips: en skiva som böjts upp i kanterna och fått en vågig kant.
const chipGeo = [0, 1, 2].map((v) => {
  const geo = new THREE.CylinderGeometry(0.085, 0.085, 0.01, 18, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r2 = x * x + z * z, a = Math.atan2(z, x);
    p.setY(i, p.getY(i) + r2 * (3.2 + v) + Math.sin(a * (2 + v)) * 0.008);
  }
  geo.computeVertexNormals();
  return geo;
});
// Kryddkornens färg per smak (inte påsfärgen). Salt syns som ljusa korn.
const SPICE_C = ['#fffdf5', '#5f9a3e', '#c0391b', '#4c7a2a', '#7a2f10', '#f4f6ea', '#5fae1e', '#2b2b2b', null]; // null = osaltat, inga korn
function seasonMat(it) {
  if (SPICE_C[it.fl] === null) return; // osaltade chips: inga kryddkorn
  const base = '#' + it.mat.color.clone().convertLinearToSRGB().getHexString(), sc = SPICE_C[it.fl] || '#c0391b';
  it.mat.map = ctex(64, 64, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 5 ? sc : 'rgba(255,255,255,.7)'; const r = 0.6 + Math.random() * 1.4; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, r, 0, 7); c.fill(); }
  });
  it.mat.color.set(0xffffff); it.mat.needsUpdate = true;
}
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
// zone = gröna fältets halva bredd i sekunder, krymper med gammal olja (fryZone i logic.js)
export function fryQuality(t, ideal = FRY_IDEAL, zone = FRY_ZONE) {
  const d = Math.abs(t - ideal);
  return d <= zone ? 1 + 0.04 * (1 - d / zone) : clamp(1 - (d - zone) / 2.5, 0.1, 1);
}
const varMats = {};
const varMat = (v) => varMats[v] || (varMats[v] = M(VARIETIES[v].c, { roughness: 0.85 }));

// En varas lokala origo ligger på underlaget. Anpassa bara den visade
// storleken när flera portioner samsas på en bricka eller i en låda.
export function fitPortion(g, width, depth = width) {
  const size = g.userData.portion;
  if (!size) return;
  g.scale.setScalar(Math.min(1, width / size.x, depth / size.z));
}

// Mät en gång per modellbyte, utan kamerans eller bänkens transform.
// Radien behövs eftersom potatis och skivor kan vridas på brickan.
function measurePortion(g, stage) {
  const local = new THREE.Matrix4(), v = new THREE.Vector3();
  let bottom = Infinity, radius = 0, depth = 0, width = 0;
  g.traverse(o => {
    if (!o.isMesh) return;
    local.identity();
    for (let node = o; node !== g; node = node.parent) {
      node.updateMatrix();
      local.premultiply(node.matrix);
    }
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(local);
      bottom = Math.min(bottom, v.y);
      radius = Math.max(radius, v.x * v.x + v.z * v.z);
      width = Math.max(width, Math.abs(v.x));
      depth = Math.max(depth, Math.abs(v.z));
    }
  });
  if (!Number.isFinite(bottom)) return;
  if (stage < 5) for (const child of g.children) {
    child.position.y -= bottom;
    if (child.userData.base) child.userData.base.y -= bottom;
  }
  if (stage < 5) width = depth = Math.sqrt(radius);
  g.userData.portion = { x: 2 * width, z: 2 * depth };
}

export function setStage(it, st) {
  if (it.stage !== st && PLACE.shopDivider) it.g.scale.setScalar(1);
  it.stage = st;
  const g = it.g;
  while (g.children.length) g.remove(g.children[0]);
  if (st >= 2 && it.r && it.r.product) { productMesh(it, st); if (PLACE.shopDivider) measurePortion(g, st); return; } // Next 26: pommes frites och vodka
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
    // Skivor (2): blanka och platta i en rad. Friterade (3): gyllene och böjda i en hög. Kryddade (4): med kryddkorn (Otto).
    if (!it.mat) { it.mat = M(0xf0dca0, { roughness: 0.32, metalness: 0.02 }); it.mat.color.convertSRGBToLinear(); }
    if (st >= 3) { it.mat.roughness = 0.5; it.mat.emissive.setHex(0x140a01); } // friterat: varmare och lite glöd så att det ser gyllene ut
    if (st === 4 && !it.mat.map) seasonMat(it);
    const n = st === 2 ? 6 : 7;
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(st === 2 ? sliceGeo : chipGeo[k % chipGeo.length], it.mat);
      if (st === 2) { m.position.set(-0.1 + k * 0.04, 0.02 + k * 0.006, rnd(-0.05, 0.05)); m.rotation.set(rnd(-0.15, 0.15), 0, -0.35); }
      else { const a = k * 2.4, r = k ? 0.05 + (k % 3) * 0.02 : 0; m.position.set(Math.cos(a) * r, 0.02 + (k ? 0.012 : 0.04) + (k % 2) * 0.012, Math.sin(a) * r); m.rotation.set(rnd(-0.5, 0.5), rnd(0, 6.28), rnd(-0.5, 0.5)); }
      m.userData.base = m.position.clone(); m.userData.rot = m.rotation.clone();
      m.castShadow = true;
      g.add(m);
    }
  } else {
    // Otto: unik påse per recept, smaken på påsen följer det som faktiskt kryddats (it.fl)
    const m = bagMesh({ ...(it.r || RECIPES[0]), flavor: it.fl ?? (it.r ? it.r.flavor : 0) });
    m.position.y = 0.2 * m.scale.y;
    g.add(m);
  }
  if (PLACE.shopDivider) measurePortion(g, st);
}

export function placeOnBelt(it, line) {
  it.g.visible = true;
  it.g.rotation.set(0, 0, 0);
  it.g.position.set(it.x, BELT_Y + 0.07, line.z);
}

// i = plats i ordningen när flera varor ligger på bänken (Next 21: handverktyg tar flera åt gången)
// Var vara nummer i ligger på bänken, [x, y, z]. Används också för den gula placeringsringen.
export function benchSpot(s, i = 0) {
  if (preciseFryer(s)) return fryBasketSpot(s, i);
  if (s.d.id === 'skal' && !s.data.tier && !G.lines[s.line.i].belt) return s.data.tool ? peelerInputSlot(s, i) : peelerBoard(s);
  const b = BENCH_POS[s.d.id] || [0, 0.92];
  if (aimedSeasoning(s)) return seasonSlot(s, i);
  const ts = s.data.tool && !s.data.tier ? toolSlot(s.d.id, i, s.data.tool.lv) : null;
  return ts ? stationPoint(s, ...ts) : stationPoint(s, b[0] + i * 0.16, b[1], s.d.id === 'fry' ? 1.0 : 1.05);
}
export function placeOnBench(it, s, i = 0) {
  if (PLACE.shopDivider) it.g.scale.setScalar(1);
  const p = benchSpot(s, i);
  it.g.visible = true;
  it.g.rotation.set(0, stationYaw(s), 0);
  it.g.position.set(p[0], p[1], p[2]);
}
