// Next 24: kryddlager och förrådsrum (Otto 2026-12-14).
// Kryddan står som burkar i smakens färg på kryddhyllor, och ett förrådsrum bakom en dörr i högra gaveln
// ger plats för mer potatisförvaring och fler kryddhyllor. Bara utseende och mål för spelaren.
// Vad man äger (G.spiceRacks, G.annex) och hur mycket krydda man har (G.stock.spice) ändras i logic.js.
import * as THREE from 'three';
import { scene, renderer, M, mat, box, cyl, ctex } from './engine.js';
import { COL } from './collision.js';
import { G } from './state.js';
import { ROOM_LEFT, ROOM_RIGHT, PLACE, SPICE_RACKS, SPICE_JAR, ANNEX, FLAVORS } from './config.js';
import { RIGHT_WALL, WEST_WALL, openWestAnnexWall, clipShell, planks } from './world.js';

const hd = () => PLACE.d / 2;

// Förrådsrummets yta: Plan B delar västgaveln; övriga layouter delar östgaveln.
export function annexBox() {
  const d = Math.min(ANNEX.d, PLACE.d), z0 = Math.max(-hd(), Math.min(hd() - d, PLACE.annexDoor - d / 2));
  const side = PLACE.annexWall === 'west' ? -1 : 1, wall = side < 0 ? ROOM_LEFT : ROOM_RIGHT;
  const near = wall + side * 0.3, far = near + side * ANNEX.w;
  return { x0: Math.min(near, far), x1: Math.max(near, far), z0, z1: z0 + d, door: PLACE.annexDoor, near, far, side, wall };
}
// Är punkten inne i förrådsrummet? Används av kameran i tredjeperson.
export const inAnnex = (x, z) => { if (!G.annex) return false; const b = annexBox(); return x > b.x0 - (b.side > 0 ? 0.3 : 0) && x < b.x1 + (b.side < 0 ? 0.3 : 0) && z > b.z0 && z < b.z1; };

// Platser för potatisförvaring i förrådsrummet: längs rummets bakvägg, i köpordning efter lokalens egna platser.
export function annexUnitSpot(x, w) {
  const b = annexBox();
  return { x: b.x0 + 1.0 + x + w / 2, z: b.z0 + 0.9, front: false };
}

// ---------- kryddhyllor ----------
const targets = [];
export const rackTargets = () => targets;
const spiceRackFront = r => r.sz + .84;
export function spiceRackReach(r,p) {
  return r?.spiceRack && p.z <= r.sz + 1.04 &&
    Math.hypot(Math.max(0,Math.abs(p.x-r.x)-r.w/2),p.z-spiceRackFront(r)) <= 2.45;
}
// The player can aim at the whole front of the shelf, not just a small jar.
export function spiceRackAim(r,p,fx,fz,eye=null,fy=0) {
  if (!spiceRackReach(r,p) || fz < .12) return null;
  const along = (spiceRackFront(r)-(eye?.z ?? p.z))/fz;
  if (along <= 0) return null;
  const x = (eye?.x ?? p.x) + fx*along, y = eye && eye.y+fy*along;
  const off = Math.abs(x-r.x);
  return off<=r.w/2+.24 && (!eye || (y>=.18 && y<=2.16)) ? {along,off} : null;
}
let rGroup = null, jars = null, lids = null, spots = [], sig = '';
// Otto 2026-12-15: burkarna plockas som potatisar, man tittar på en burk och den markeras.
// slotF = smaken som står på varje plats (-1 = tom). Platserna ligger kvar, så att bara burken man tar försvinner.
let slotF = [], takeHint = -1;
const shown = [];
export const jarSpots = () => shown; // { i, f, g: { position } } för burkarna som syns
export const markJarTaken = (i) => { takeHint = i; };

// Hyllornas lägen: först lokalens platser längs framväggen, sedan förrådsrummets längs dess framvägg.
export function rackPositions(list = G.spiceRacks) {
  const sp = PLACE.spice, out = [];
  let x = sp.x0, ax = annexBox().x0 + 1.4;
  list.forEach((id, k) => {
    const w = SPICE_RACKS[id].w;
    if (k < sp.slots) { out.push({ x: x + w / 2, z: hd() - 0.35 }); x += w + 0.4; }
    else { out.push({ x: ax + w / 2, z: annexBox().z1 - 0.35 }); ax += w + 0.4; }
  });
  return out;
}

// Hyllplan (y-lägen) och antal burkar per plan för en hylla.
const SHELF_Y = { small: [0.9, 1.35], rack: [0.3, 0.75, 1.2, 1.65] };
function buildRack(id, p, g, rack) {
  const r = SPICE_RACKS[id], w = r.w, ys = SHELF_Y[id] || SHELF_Y.rack, top = ys[ys.length - 1] + 0.35;
  const frame = id === 'small' ? mat.wood : M(0x8a3a2a, { roughness: 0.7, metalness: 0.2 });
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) box(0.05, top, 0.3, frame, p.x + x, top / 2, p.z);
  box(w, top, 0.02, M(0x6b4a2a, { roughness: 1 }), p.x, top / 2, p.z + 0.14); // bakstycke mot väggen
  for (const y of ys) box(w, 0.03, 0.3, mat.wood, p.x, y - 0.015, p.z);
  const per = Math.ceil(r.jars / ys.length), step = (w - 0.14) / per;
  for (let k = 0; k < r.jars; k++) {
    const y = ys[Math.floor(k / per)], i = k % per;
    spots.push([p.x - w / 2 + 0.07 + step * (i + 0.5), y, p.z - 0.02, rack]);
  }
  // skylt ovanpå
  const t = ctex(256, 64, (c, W, H) => { c.fillStyle = '#2a1c10'; c.fillRect(0, 0, W, H); c.fillStyle = '#f6c418'; c.font = '700 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SPICES', W / 2, H / 2 + 2); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w, 0.9), 0.22), new THREE.MeshBasicMaterial({ map: t }));
  sign.position.set(p.x, top + 0.14, p.z + 0.12); sign.rotation.y = Math.PI; g.add(sign);
}

// Bygg om hyllorna när man köper en ny (eller förrådsrummet blir klart).
export function buildSpiceRacks() {
  if (rGroup) scene.remove(rGroup);
  rGroup = new THREE.Group(); scene.add(rGroup);
  for (const c of rCols) { const i = COL.indexOf(c); if (i >= 0) COL.splice(i, 1); }
  rCols.length = 0; spots = []; sig = ''; targets.length = 0; slotF = []; shown.length = 0;
  const pos = rackPositions();
  const start = new Set(scene.children);
  G.spiceRacks.forEach((id, k) => {
    const p = pos[k], w = SPICE_RACKS[id].w;
    buildRack(id, p, rGroup,k);
    targets.push({ spiceRack: true, k, id, x: p.x, w, sx: p.x, sz: p.z - 1.0 });
    const c = [p.x - w / 2, p.x + w / 2, p.z - 0.17, p.z + 0.2]; COL.push(c); rCols.push(c);
  });
  for (const o of scene.children.filter((o) => !start.has(o) && o !== rGroup)) rGroup.attach(o); // box() lägger delarna direkt i scenen
  // burkarna: en InstancedMesh för burkarna (färg per burk) och en för locken
  const n = Math.max(1, spots.length);
  jars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.15, 12), M(0xffffff, { roughness: 0.35, metalness: 0.05 }), n);
  lids = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.058, 0.058, 0.035, 12), M(0x2a2a2a, { roughness: 0.6, metalness: 0.4 }), n);
  jars.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); // färg per burk (skapas i full storlek)
  jars.castShadow = true; jars.count = lids.count = 0;
  rGroup.add(jars); rGroup.add(lids);
  slotF = spots.map(() => -1);
  updateSpiceRacks();
}
const rCols = [];

// En burk per påbörjad SPICE_JAR portioner. Burkar som redan står kvar flyttas inte: en tagen burk lämnar en lucka,
// och nya burkar ställs på första lediga plats.
const m4 = new THREE.Matrix4(), col = new THREE.Color();
export function updateSpiceRacks() {
  if (!jars) return;
  const fl = FLAVORS.map((f, i) => i).filter((i) => !FLAVORS[i].none), counts = fl.map((f) => Math.ceil(((G.stock.spice && G.stock.spice[f]) || 0) / SPICE_JAR));
  const ns = counts.join(',');
  if (ns === sig) return; sig = ns;
  fl.forEach((f, k) => {
    let cur = slotF.filter((x) => x === f).length;
    if (cur > counts[k] && takeHint >= 0 && slotF[takeHint] === f) { slotF[takeHint] = -1; cur--; }
    for (let i = slotF.length - 1; i >= 0 && cur > counts[k]; i--) if (slotF[i] === f) { slotF[i] = -1; cur--; }
  });
  fl.forEach((f, k) => {
    let cur = slotF.filter((x) => x === f).length;
    for (let i = 0; i < slotF.length && cur < counts[k]; i++) if (slotF[i] < 0) { slotF[i] = f; cur++; }
  });
  takeHint = -1;
  drawJarSlots();
}
function drawJarSlots() {
  let n = 0; shown.length = 0;
  slotF.forEach((f, i) => {
    if (f < 0) return;
    const s = spots[i];
    col.set(FLAVORS[f].c);
    m4.makeTranslation(s[0], s[1] + 0.075, s[2]); jars.setMatrixAt(n, m4); jars.setColorAt(n, col);
    m4.makeTranslation(s[0], s[1] + 0.165, s[2]); lids.setMatrixAt(n, m4);
    shown.push({ jar: true, i, f, rack:s[3], g: { position: new THREE.Vector3(s[0], s[1], s[2]) } });
    n++;
  });
  jars.count = lids.count = n;
  jars.instanceMatrix.needsUpdate = lids.instanceMatrix.needsUpdate = true;
  if (jars.instanceColor) jars.instanceColor.needsUpdate = true;
}

// Aggregate stock is authoritative for servings; the host also chooses the actual visible jar slots.
export function spiceRackLayout() {
  updateSpiceRacks();
  return [...slotF];
}
export function applySpiceRackLayout(layout) {
  if (!jars || !Array.isArray(layout) || layout.length !== slotF.length ||
      layout.some(f => f !== -1 && (!Number.isInteger(f) || !FLAVORS[f] || FLAVORS[f].none))) return;
  sig = FLAVORS.flatMap((f,i)=>f.none?[]:[Math.ceil((G.stock.spice?.[i] || 0)/SPICE_JAR)]).join(',');
  takeHint = -1;
  if (layout.some((f,i)=>f!==slotF[i])) {
    slotF = [...layout];
    drawJarSlots();
  }
}

// En burk i handen (Q vid hyllan). Visas i spelaren.js.
const jarMats = {};
export function jarMesh(f) {
  const g = new THREE.Group();
  const m = jarMats[f] || (jarMats[f] = M(FLAVORS[f].c, { roughness: 0.35 }));
  cyl(0.055, 0.055, 0.15, m, 0, 0, 0, g);
  cyl(0.058, 0.058, 0.035, M(0x2a2a2a, { roughness: 0.6, metalness: 0.4 }), 0, 0.09, 0, g);
  box(0.112, 0.06, 0.005, M(0xf4ecd8, { roughness: 0.9 }), 0, 0, -0.056, g); // etikett
  return g;
}

// ---------- förrådsrummet ----------
let annexBuilt = false;
export const annexLight = { spot: null };
// Lampan skapas från början (släckt) så att ljusantalet inte ändras när rummet byggs.
export function initAnnexLight() {
  const b = annexBox(), sl = new THREE.SpotLight(0xffcf96, 0, 12, 1.2, 0.7, 2);
  sl.position.set((b.x0 + b.x1) / 2, PLACE.wallH - 0.4, (b.z0 + b.z1) / 2); sl.target.position.set(sl.position.x, 0, sl.position.z);
  scene.add(sl); scene.add(sl.target); annexLight.spot = sl;
  if (G.annex) buildAnnex();
}

export function buildAnnex() {
  if (annexBuilt || !G.annex) return;
  annexBuilt = true;
  const b = annexBox(), W = b.x1 - b.x0, D = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, H = Math.min(PLACE.wallH, 4.2);
  const doorW = PLACE.annexDoorW ?? ANNEX.doorW, dz0 = b.door - doorW / 2, dz1 = b.door + doorW / 2, dh = 2.6, gx = b.wall;
  const wood = PLACE.style === 'wood';
  // golv och väggar
  const ft = wood ? planks(256, 256, 1, 8, false) : null; if (ft) { ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(W / 4, D / 4); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.3, D), M(wood ? 0xffffff : 0x8c8c88, { roughness: 1, map: ft }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(cx - b.side * 0.15, 0.002, cz); fl.receiveShadow = true; scene.add(fl);
  const wt = wood ? planks(256, 256, 3, 10, true) : null; if (wt) { wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(2, 1); }
  const wm = M(wood ? 0xffffff : PLACE.style === 'metal' ? 0x5d7184 : 0xc9ccc8, { roughness: 0.95, map: wt });
  box(0.3, H, D + 0.6, wm, b.far + b.side * 0.15, H / 2, cz); // bortre gaveln
  box(W + 0.3, H, 0.3, wm, cx + (b.side < 0 ? 0.15 : 0), H / 2, b.z0 - 0.15); // bakvägg
  box(W + 0.3, H, 0.3, wm, cx + (b.side < 0 ? 0.15 : 0), H / 2, b.z1 + 0.15); // framvägg
  const roof = box(W + 0.9, 0.2, D + 0.9, M(wood ? 0x4a3020 : 0x4f5a64, { roughness: 1 }), cx, H + 0.1, cz); roof.receiveShadow = true;
  for (let x = b.x0 + 1.5; x < b.x1; x += 3) box(0.15, 0.15, D, M(0x5a3a22, { roughness: 1 }), x, H - 0.1, cz).castShadow = false; // takbjälkar
  // dörröppningen i gaveln: hål i skalet, karm och en uppställd dörr
  if (b.side < 0) openWestAnnexWall(dz0, dz1, dh);
  else clipShell([
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), gx - 0.25), new THREE.Plane(new THREE.Vector3(1, 0, 0), -(gx + 0.6)),
    new THREE.Plane(new THREE.Vector3(0, 0, -1), dz0), new THREE.Plane(new THREE.Vector3(0, 0, 1), -dz1),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.02), new THREE.Plane(new THREE.Vector3(0, 1, 0), -dh),
  ]);
  if (b.side > 0) renderer.localClippingEnabled = true;
  const frame = M(0x2a1c10, { roughness: 1 });
  for (const z of [dz0, dz1]) box(0.45, dh, 0.12, frame, gx + b.side * 0.15, dh / 2, z);
  box(0.45, 0.14, dz1 - dz0 + 0.12, frame, gx + b.side * 0.15, dh + 0.07, b.door);
  const door = box(0.06, dh - 0.1, doorW - 0.1, M(0x3a2616, { roughness: 1 }), b.near + b.side * (doorW - 0.1) / 2, (dh - 0.1) / 2, dz0 + 0.05);
  door.rotation.y = Math.PI / 2; // uppställd mot rummets bakvägg
  // skylt ovanför dörren, på fabrikssidan
  const t = ctex(256, 64, (c, w, h) => { c.fillStyle = '#f6c418'; c.fillRect(0, 0, w, h); c.fillStyle = '#14161a'; c.font = '700 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STORE ROOM', w / 2, h / 2 + 2); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({ map: t }));
  sign.position.set(gx - b.side * 0.06, dh + 0.45, b.door); sign.rotation.y = -b.side * Math.PI / 2; scene.add(sign);
  // en glödlampa i taket
  cyl(0.06, 0.06, 0.12, M(0xfff2c8, { emissive: 0xffd890, emissiveIntensity: 1.5 }), cx, H - 0.5, cz);
  if (annexLight.spot) annexLight.spot.intensity = 2.2;
  // krockrutor: gaveln får en dörröppning, rummet får väggar
  const i = COL.indexOf(b.side < 0 ? WEST_WALL.col : RIGHT_WALL.col); if (i >= 0) COL.splice(i, 1);
  if (b.side < 0) {
    COL.push([b.near - 0.075, gx + 0.075, -hd() - 5, dz0 + 0.06], [b.near - 0.075, gx + 0.075, dz1 - 0.06, hd() + 0.3]);
    COL.push([b.near - doorW + 0.1, b.near, dz0 + 0.02, dz0 + 0.08]);
    COL.push([b.x0 - 5, b.x0, b.z0 - 5, b.z1 + 5], [b.x0 - 5, gx, b.z0 - 5, b.z0], [b.x0 - 5, gx, b.z1, b.z1 + 5]);
  } else {
    COL.push([gx, b.near, -hd() - 5, dz0], [gx, b.near, dz1, hd() + 5]);
    COL.push([b.x1, b.x1 + 5, b.z0 - 5, b.z1 + 5], [gx, b.x1 + 5, b.z0 - 5, b.z0], [gx, b.x1 + 5, b.z1, b.z1 + 5]);
  }
}
