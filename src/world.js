import { mountSeasoningLab } from './seasoning-lab.js';
import { mountFixturePlaque, mountFixtureStationSign, stationSignTexture } from './station-sign.js';
import { floorLevel } from './config.js';
import { flooringTexture } from './flooring.js';
import { mountPrototypeBench } from './prototype-bench.js';
import { anchoredPosition, customPosition } from './station-layout.js';
import { mountFurniture, placeFurniture, setFurnitureAttachment } from './furniture.js';
import { officeFurniture, registerOfficeFurniture } from './office-space.js';
import { largeMachineParcel } from './machine-parcels.js';
export { furnitureTargets, defaultFurniturePosition, applyFurniturePositions, serialiseFurniturePosition, furnitureCustomPosition, furnitureMoveBlock, furnitureYaw, setFurnitureCarried } from './furniture.js';
// Lokalen (träskjulet), produktionslinjerna och stationerna (handarbetsbänkar, skyltar, lampor).
import * as THREE from 'three';
import { scene, M, mat, mesh, box, cyl, ctex, rnd, lights } from './engine.js';
import { addCollider, COL, fitStationCol } from './collision.js';
import { G } from './state.js';
import { FLAVORS, STATIONS, TIERS, STATION_X, LINE_Z, BELT_Y, BELT_START, BELT_END, CRATE_X, OFFICE, PLACE, SHOP, ROOM_LEFT, ROOM_RIGHT, SHED_EXPANSION, entryOffset, bagShelfX, bagShelfZ, SHELF_W } from './config.js';
import { setTier } from './machines.js';
import { buildOilDisplay } from './oildisplay.js';
import { buildTools, buildPackTable, attachCartonLabel, cartonLabelMat } from './benchfx.js';
import { buildSpiceDisplay } from './spicedisplay.js';
import { buildCutBoard } from './cutboard.js';
import { buildFryBoard } from './fryboard.js';
import { lineRecipe } from './recipes.js';
import { stationDef } from './products.js';
import { loadModel, prepare, grab, swapDecoPotatoes } from './models.js';
import { buildShop } from './shop.js';
import { shopPoint, shopYaw } from './shop-space.js';
import { workBench, createSteelTray, stationLabel } from './workbench.js';
import { stationPoint, stationYaw } from './station-space.js';

export const lines = []; // körtidsobjekt per byggd linje
export const DOOR = { x: 0, z: 0, col: null, mesh: null }; // ytterdörren mot fältet
export let beltTex = null;

const FONT = '"Barlow Condensed",sans-serif';

// Gemensam emaljskylt för huvudskylten och kontoret i Plan B.
function enamelPlaque(label, width) {
  return ctex(width, 160, (g, w, h) => {
    g.fillStyle = '#f5ebce'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4a533d'; g.lineWidth = 5;
    g.beginPath(); g.roundRect(11, 11, w - 22, h - 22, 17); g.stroke();
    g.strokeStyle = '#a08251'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(22, 22, w - 44, h - 44, 11); g.stroke();
    for (const x of [51, w - 51]) {
      g.fillStyle = '#977749';
      g.beginPath(); g.arc(x, h / 2, 6, 0, 2 * Math.PI); g.fill();
    }
    g.fillStyle = '#374330'; g.font = '700 77px Georgia,serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, w / 2, h / 2 + 4, w - 164);
  });
}

// Plankor: ljusa och mörka brädor med fogar.
export function planks(w, h, base, n, vertical) {
  return ctex(w, h, (g) => {
    // Rita längs fiberriktningen. Samma bräda får samma ådring efter omladdning.
    if (vertical) g.transform(0, 1, 1, 0, 0, 0);
    const length = vertical ? h : w, step = (vertical ? w : h) / n;
    const tones = ['#ad7044', '#ba8051', '#9c6039', '#b57949', '#a96b40'];
    g.fillStyle = '#653d25';
    g.fillRect(0, 0, length, step * n);
    for (let i = 0; i < n; i++) {
      const y = i * step;
      g.fillStyle = tones[(i * 7 + base) % tones.length];
      g.fillRect(0, y, length, step - 1.6);
      g.fillStyle = 'rgba(255,215,155,.34)';
      g.fillRect(0, y, length, 1.5);
      const knot = length * (.18 + ((i * 37 + base * 11) % 65) / 100);
      for (let k = 1; k < 10; k++) {
        g.strokeStyle = k % 3 ? 'rgba(70,32,12,.13)' : 'rgba(255,227,169,.19)';
        g.beginPath();
        for (let x = 0; x <= length; x += 2) {
          const bend = Math.exp(-(((x - knot) / 36) ** 2));
          const ripple = Math.sin(x / length * Math.PI * 4 + i + k * .4);
          g.lineTo(x, y + step * (k / 11 + .022 * ripple + .085 * bend * Math.sin((k - 5) * .75)));
        }
        g.stroke();
      }
      g.fillStyle = 'rgba(81,39,18,.27)';
      g.beginPath(); g.ellipse(knot, y + step * .46, 9, 2.6, 0, 0, Math.PI * 2); g.fill();
    }
  });
}

// Betonggolv med fläckar och målade gångstråk.
function concrete(w, h, lines) {
  return ctex(w, h, (g) => {
    g.fillStyle = '#8d8f8c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 6, 6); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    if (lines) { g.fillStyle = '#e0b81c'; g.fillRect(0, h - 14, w, 6); }
  });
}
// Korrugerad plåt (verkstad) eller släta väggpaneler (fabrikshall).
function sheet(w, h, base, ribs) {
  return ctex(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < ribs; i++) {
      g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect((i * w) / ribs, 0, w / ribs / 3, h);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect((i * w) / ribs + w / ribs / 3, 0, 3, h);
    }
  });
}

// Next 24: högra gavelns krockruta (byts mot två bitar med en dörröppning när förrådsrummet byggs)
// och ett hål i skalets väggar där dörren går. clipShell(planes) skär bort det område som ligger på
// minussidan av alla planen (clipIntersection), också i skjulets Blender-modell som laddas senare.
export const RIGHT_WALL = { col: null };
export const WEST_WALL = { col: null, mesh: null };
// Endast Plan B har en procedurell dörröppning i västgaveln. Byt bara själva väggen, inte intilliggande modeller.
export function openWestAnnexWall(z0, z1, head) {
  const full = WEST_WALL.mesh, g = new THREE.Group(), hz = PLACE.d / 2;
  g.name = 'Plan B · West stockroom doorway'; scene.add(g);
  const x = full.position.x, h = PLACE.wallH, m = full.material;
  for (const [a, b] of [[-hz, z0], [z1, hz]]) box(0.3, h, b - a, m, x, h / 2, (a + b) / 2, g);
  box(0.3, h - head, z1 - z0, m, x, (h + head) / 2, (z0 + z1) / 2, g);
  full.visible = false;
}
const shellObjs = [];
let shellClip = null;
function applyClip(objs) {
  if (!shellClip) return;
  for (const o of objs) o.traverse((m) => {
    if (!m.isMesh) return;
    for (const x of Array.isArray(m.material) ? m.material : [m.material]) { x.clippingPlanes = shellClip; x.clipIntersection = true; x.clipShadows = true; x.needsUpdate = true; }
  });
}
export function clipShell(planes) { shellClip = planes; applyClip(shellObjs); }

// Låg avdelare mellan produktion och butik. Samma mått för modellen som för spelarens kollision.
function buildShopDivider(p, halfDepth) {
  const d = p.shopDivider;
  if (!d) return;
  const g = new THREE.Group(); g.name = 'Plan B · Shop divider'; scene.add(g);
  const dark = M(0x38584e, { roughness: 0.83 }), trim = M(0x77583e, { roughness: 0.84 });
  const panel = (x0, x1, z0, z1) => {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, dep = z1 - z0;
    box(w, 0.86, dep, dark, x, 0.43, z, g);
    box(w, 0.055, dep, trim, x, 0.887, z, g);
    addCollider(x0, x1, z0, z1, 0.915);
  };
  panel(d.left, d.staffFrom, d.z - 0.08, d.z + 0.08);
  panel(d.staffTo, d.right, d.z - 0.08, d.z + 0.08);
  panel(d.left - 0.08, d.left + 0.08, d.z + 0.08, halfDepth);
  // Den utbyggda hallen kan nås på östsidan norr om butiken, inte genom kundzonen.
  if (p.opening) panel(d.right - 0.08, d.right + 0.08, d.z + 0.08, halfDepth);
  // Avsluta disken mot dörrposten så att gångarna för personal och kunder inte korsas.
  const wall = p.salesWall, rightEdge = wall.doorX + wall.doorHalf - 0.12;
  const counterZ = wall.z - SHOP.counter.dz;
  panel(wall.x + SHOP.counter.w / 2, rightEdge, counterZ - 0.08, counterZ + 0.08);
  panel(rightEdge - 0.16, rightEdge, counterZ + 0.08, halfDepth);
  const width = d.staffTo - d.staffFrom;
  box(width, 0.009, 0.048, trim, (d.staffFrom + d.staffTo) / 2, 0.012, d.z, g);
  const label = ctex(256, 64, (c, w, h) => {
    c.fillStyle = '#d7e5dc'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#203b32'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 35px ${FONT}`;
    c.fillText('STAFF ENTRY', w / 2, h / 2);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.17), new THREE.MeshBasicMaterial({ map: label }));
  sign.position.set(d.staffFrom - 0.46, 0.69, d.z - 0.084); sign.rotation.y = Math.PI; g.add(sign);
}

// Skyltar som kan läsas från gården och inifrån skjulet, utan spegelvänd baksida.
function entranceSigns(group, text, width, x, y, innerZ, outerZ, front, color) {
  const doorSign = ctex(512, 96, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ede9d8'; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#fff8e4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 42px ${FONT}`;
    c.fillText(text, w / 2, h / 2 + 1);
  });
  const mat = new THREE.MeshBasicMaterial({ map: doorSign });
  for (const [z, yaw] of [[innerZ, front ? Math.PI : 0], [outerZ, front ? 0 : Math.PI]]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.35), mat);
    sign.position.set(x, y, z); sign.rotation.y = yaw; group.add(sign);
  }
}

let deedSign;
const deedSignMaterial = () => new THREE.MeshBasicMaterial({ map: ctex(512, 120, (c, w, h) => {
  c.fillStyle = '#f5ebce'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#4a533d'; c.lineWidth = 5;
  c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 11); c.stroke();
  c.fillStyle = '#374330'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 19px Georgia,serif'; c.fillText('THE POTATO SHED', w / 2, 34);
  c.font = '700 44px Georgia,serif'; c.fillText('PAID IN FULL', w / 2, 78, w - 52);
}) });
export function updateShedDeedSign() {
  if (!deedSign) return;
  deedSign.visible = G.shedDeed?.remaining === 0;
  if (deedSign.visible && !deedSign.material.map) {
    deedSign.material.dispose();
    deedSign.material = deedSignMaterial();
  }
}

let mainFloor, originalFloor, loadedShedShell = false;
const legacyFloorMeshes = [];
const floorFinishes = new Map();
// När ett golv installeras byts ytan, inte kolliderare, inredning eller lösa föremål.
export function updateMainFloor() {
  if (!mainFloor) return;
  const lv = floorLevel(G.flooring);
  if (lv && !floorFinishes.has(lv)) {
    const map = flooringTexture(lv);
    map.name = FLOOR_FINISH_NAMES[lv];
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(PLACE.w / 4, PLACE.d / 4);
    floorFinishes.set(lv, M(0xffffff, { map, roughness: lv === 1 ? .72 : .49, metalness: .035 }));
  }
  mainFloor.material = lv ? floorFinishes.get(lv) : originalFloor;
  mainFloor.visible = lv > 0 || !loadedShedShell;
  for (const o of legacyFloorMeshes) o.visible = lv === 0;
}
const FLOOR_FINISH_NAMES = ['Original floor', 'Sealed tile finish', 'Industrial epoxy finish'];

export function buildPremises() {
  const P = PLACE, left = ROOM_LEFT, right = ROOM_RIGHT, cx = (left + right) / 2, hd = P.d / 2, st = P.style;
  const shellStart = new Set(scene.children); // allt som byggs fram till dörren är skalet (golv, väggar, tak, lampor)

  // golv: plankor i skjulet, betong i verkstaden och hallen
  const ft = st === 'wood' ? planks(512, 512, 1, 8, false) : concrete(256, 256, st === 'factory');
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(P.w / 4, P.d / 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.d), M(0xffffff, { map: ft, roughness: 0.95 }));
  fl.position.x = cx; fl.name = 'Workshop floor';
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  mainFloor = fl; originalFloor = fl.material; updateMainFloor();

  // väggar: stående bräder, plåt eller paneler
  const wt = st === 'wood' ? planks(512, 512, 3, 10, true) : st === 'metal' ? sheet(256, 256, '#5d7184', 16) : sheet(256, 256, '#c9ccc8', 4);
  wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(P.w / 5, 1);
  const wm = M(0xffffff, { map: wt, roughness: 0.95 });
  const wt2 = wt.clone(); wt2.needsUpdate = true; wt2.repeat.set(P.d / 5, 1);
  const wm2 = M(0xffffff, { map: wt2, roughness: 0.95 });
  // bakväggen, med en lastport bakom försäljningen om lokalen har det (skåpbilen står utanför)
  const bay = P.loadingBay ? [STATION_X[6] - 1.8, STATION_X[6] + 3.2] : null;
  if (bay) {
    const bl = bay[0] - left, br = right - bay[1];
    box(bl, P.wallH, 0.3, wm, left + bl / 2, P.wallH / 2, -hd - 0.15);
    box(br, P.wallH, 0.3, wm, right - br / 2, P.wallH / 2, -hd - 0.15);
    box(bay[1] - bay[0], P.wallH - 3.2, 0.3, wm, (bay[0] + bay[1]) / 2, 3.2 + (P.wallH - 3.2) / 2, -hd - 0.15);
    const frame = M(0x2a1c10, { roughness: 1 }), stripe = M(0xf6c418);
    for (const x of bay) box(0.18, 3.2, 0.4, frame, x, 1.6, -hd - 0.1);
    box(bay[1] - bay[0] + 0.36, 0.18, 0.4, frame, (bay[0] + bay[1]) / 2, 3.2, -hd - 0.1);
    box(bay[1] - bay[0], 0.04, 0.3, stripe, (bay[0] + bay[1]) / 2, 0.02, -hd + 0.2);
    // grusplan utanför lastporten
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), M(0x6b6458, { roughness: 1 }));
    yard.rotation.x = -Math.PI / 2; yard.position.set((bay[0] + bay[1]) / 2, -0.01, -hd - 3.5); yard.userData.keep = true; scene.add(yard);
  } else box(P.w, P.wallH, 0.3, wm, cx, P.wallH / 2, -hd - 0.15);
  // framväggen har en öppning för ytterdörren (Next 8: dörren leder ut till potatisfältet)
  const dx = left + 7, dl = dx - 1 - left, dr = right - (dx + 1);
  box(dl, P.wallH, 0.3, wm, left + dl / 2, P.wallH / 2, hd + 0.15);
  if (P.salesWall) {
    const { doorX, doorHalf, doorHead: head = 2.65 } = P.salesWall, lo = doorX - doorHalf, hi = doorX + doorHalf;
    const strip = (a, b) => box(b - a, P.wallH, 0.3, wm, (a + b) / 2, P.wallH / 2, hd + 0.15);
    strip(dx + 1, lo); strip(hi, right);
    box(2 * doorHalf, P.wallH - head, 0.3, wm, doorX, (P.wallH + head) / 2, hd + 0.15);
    const trim = P.shopDivider ? M(0x856041, { roughness: 0.83 }) : mat.wood;
    const frame = P.shopDivider ? 0.18 : 0.10;
    for (const x of [lo, hi]) box(frame, head, 0.40, trim, x, head / 2, hd + 0.15);
    box(2 * doorHalf + frame * (P.shopDivider ? 2 : 1), frame, 0.40, trim, doorX, head, hd + 0.15);
    // En bred tröskel som i den gamla öppningen, med köstråket kvar i mitten bakom kassan.
    const porchDepth = 4.35;
    if (P.shopDivider) {
      const deck = M(0x7d654c, { roughness: 0.95, metalness: 0 });
      box(2 * doorHalf + frame, 0.06, 1.65, deck, doorX, -0.013, hd + 0.825);
      const entrance = new THREE.Group(); entrance.name = 'Plan B · Customer entrance'; scene.add(entrance);
      const edge = M(0xa98259, { roughness: 0.85 });
      box(2 * doorHalf - 0.20, 0.025, 0.56, edge, doorX, 0.007, hd + 0.06, entrance);
      const lampX = hi + 0.31, lampZ = hd + 0.53, lampY = head - 0.43;
      box(0.15, 0.29, 0.055, mat.dark, lampX, lampY + 0.19, hd + 0.32, entrance);
      box(0.055, 0.055, 0.21, mat.dark, lampX, lampY + 0.27, lampZ - 0.10, entrance);
      box(0.27, 0.10, 0.25, mat.dark, lampX, lampY + 0.205, lampZ, entrance);
      box(0.18, 0.23, 0.16, new THREE.MeshBasicMaterial({ color: 0xffc887 }), lampX, lampY + 0.047, lampZ, entrance);
      box(0.22, 0.055, 0.19, mat.dark, lampX, lampY - 0.091, lampZ, entrance);
      const lamp = new THREE.PointLight(0xffc17b, 1.55, 6, 2);
      lamp.name = 'Plan B · Warm entrance light'; lamp.position.set(lampX - 0.02, lampY - 0.15, lampZ + 0.07); entrance.add(lamp);
      entranceSigns(entrance, 'CUSTOMER ENTRANCE', 2.65, doorX, head + 0.39, hd - 0.07, hd + 0.38, true, '#315e4c');
    } else box(1.7, 0.07, porchDepth, mat.wood, doorX, -0.038, hd + porchDepth / 2);
  } else box(dr, P.wallH, 0.3, wm, right - dr / 2, P.wallH / 2, hd + 0.15);
  box(2, P.wallH - 3, 0.3, wm, dx, 3 + (P.wallH - 3) / 2, hd + 0.15);
  WEST_WALL.mesh = box(0.3, P.wallH, P.d, wm2, left - 0.15, P.wallH / 2, 0);
  box(0.3, P.wallH, P.d, wm2, right + 0.15, P.wallH / 2, 0);
  // gavlar (trianglar ovanför kortväggarna)
  const roofRun = P.shopDivider ? hd + 0.30 : hd; // till långväggens utsida, inte dess innerkant
  const gable = new THREE.Shape([new THREE.Vector2(-roofRun, 0), new THREE.Vector2(roofRun, 0), new THREE.Vector2(0, P.roofH - P.wallH)]);
  for (const x of [left - 0.15, right + 0.15]) {
    const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), M(st === 'wood' ? 0x7c5030 : st === 'metal' ? 0x52657a : 0xb9bcb8, { roughness: 0.95, side: THREE.DoubleSide }));
    gm.rotation.y = Math.PI / 2; gm.position.set(x, P.wallH, 0); scene.add(gm);
  }
  // I starttomten följer krockrutorna själva ytterväggen så att man kan gå runt huset.
  if(P.shopDivider){
    WEST_WALL.col=[left-.3,left,-hd-.3,hd+.3];COL.push(WEST_WALL.col);
    RIGHT_WALL.col=[right,right+.3,-hd-.3,hd+.3];COL.push(RIGHT_WALL.col);
    addCollider(left-.3,right+.3,-hd-.3,-hd);
    const lo=P.salesWall.doorX-P.salesWall.doorHalf,hi=P.salesWall.doorX+P.salesWall.doorHalf;
    addCollider(left-.3,dx-1,hd,hd+.3);
    addCollider(dx+1,lo+.18,hd,hd+.3);
    addCollider(hi-.18,right+.3,hd,hd+.3);
    addCollider(dx-1.15,dx-1+.04,hd-2,hd,3);
    DOOR.x=dx;DOOR.z=hd;DOOR.col=null;
  } else {
    WEST_WALL.col = [left - 5, left, -hd - 5, P.annexWall === 'west' ? hd + 0.3 : hd + 5]; COL.push(WEST_WALL.col);
    RIGHT_WALL.col = [right, right + 5, -hd - 5, hd + 5]; COL.push(RIGHT_WALL.col);
    addCollider(left - 5, right + 5, -hd - 5, -hd);
    addCollider(left - 5, dx - 1, hd, hd + 0.3); addCollider(dx + 1, right + 5, hd, hd + 0.3);
    DOOR.x = dx; DOOR.z = hd; DOOR.col = [dx - 1, dx + 1, hd, hd + 0.3]; COL.push(DOOR.col);
  }

  // sadeltak med takstolar (kastar inga skuggor så att solen lyser in)
  const slope = Math.hypot(roofRun, P.roofH - P.wallH), ang = Math.atan2(P.roofH - P.wallH, roofRun);
  if (P.shopDivider) {
    // De två skivorna delar taknock vid z=0 och följer takstolarnas fall mot takfoten.
    // Ett riktigt överhäng fortsätter längs samma fall ut förbi ytterväggen.
    const overhang = 0.26, span = roofRun + overhang, drop = span * Math.tan(ang);
    const roof = M(0x5e4128, { roughness: 1 }), fascia = M(0x4a321e, { roughness: 1 });
    for (const side of [-1, 1]) {
      const panel = box(P.w + 1, 0.085, Math.hypot(span, drop), roof, cx, P.roofH - drop / 2, side * span / 2);
      panel.name = 'Plan B · Roof panel'; panel.rotation.x = side * ang; panel.castShadow = false;
      const edge = box(P.w + 1.04, 0.15, 0.07, fascia, cx, P.roofH - drop - 0.022, side * span);
      edge.name = 'Plan B · Roof eave'; edge.castShadow = false;
    }
    const ridge = box(P.w + 1.04, 0.09, 0.22, fascia, cx, P.roofH + 0.016, 0);
    ridge.name = 'Plan B · Roof ridge'; ridge.castShadow = false;
  } else {
    const roofM = M(st === 'wood' ? 0x5e4128 : st === 'metal' ? 0x46505a : 0x6d7378, { roughness: 1, side: THREE.DoubleSide });
    for (const sgn of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(P.w + 1, slope + 0.6), roofM);
      r.rotation.order = 'YXZ'; r.rotation.x = -Math.PI / 2 + sgn * -ang;
      r.position.set(cx, (P.wallH + P.roofH) / 2, (sgn * hd) / 2);
      scene.add(r);
    }
  }
  const beam = st === 'wood' ? M(0x4a321e, { roughness: 1 }) : M(0x3d6f9e, { metalness: 0.5, roughness: 0.5 }); // träbjälkar eller blå stålbalkar
  for (let x = left + 2; x < right; x += 4) {
    box(0.18, 0.18, P.d, beam, x, P.wallH - 0.1, 0).castShadow = false;
    for (const sgn of [-1, 1]) {
      // I Plan B bär takstolen skivan underifrån, utan att sticka igenom utsidan.
      const below = P.shopDivider ? 0.115 : 0;
      const b = box(0.15, 0.15, slope, beam, x, (P.wallH + P.roofH) / 2 - below, (sgn * roofRun) / 2);
      b.rotation.x = sgn * ang; b.castShadow = false;
    }
  }
  box(P.w, 0.2, 0.2, beam, cx, P.roofH - 0.15, 0).castShadow = false;

  // glödlampor i taket
  // skjulet har glödlampor, större lokaler har lysrörsarmaturer
  const bulbM = M(0xfff2c0, { emissive: 0xffd27a, emissiveIntensity: 2 });
  const tubeM = M(0xffffff, { emissive: 0xeef4ff, emissiveIntensity: 1.6 });
  // skjulet: dämpat dagsljus, varma glödlampor med skärm över varje station och en över gången
  if (st === 'wood') {
    lights.set({ hemi: 0.40, sun: 0.21, exp: 1.09 }); // mest glödlampor; hemi fyller ut för att bara de närmaste lamporna lyser (lamp-budget.js)
    const shade = M(0x59683c, { roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
    const spots = STATION_X.map((x, k) => {
      const [wx, , wz] = k === 6 && P.salesWall
        ? shopPoint({ z: P.lineZ[0] }, 0, 0, 1.3)
        : stationPoint({ x, z: handBenchZ(P, k, P.lineZ[0]), turn: P.stationTurn?.[k] }, 0, 0, 1.3);
      return [wx, wz];
    }).concat([[OFFICE.x + 0.3, OFFICE.z + 0.6], [-4, hd - 1.6], [6, hd - 1.6]]);
    if (P.opening) spots.push([SHED_EXPANSION.usedSlicer.x, SHED_EXPANSION.usedSlicer.z]);
    for (const [x, lz] of spots) {
      const y = P.wallH - (P.shopDivider ? 0.39 : 0.7);
      const hangerTop = P.shopDivider ? P.roofH - Math.abs(lz) * Math.tan(ang) - 0.035 : P.roofH - 0.6;
      box(0.02, hangerTop - y, 0.02, mat.dark, x, (hangerTop + y) / 2, lz);
      const sh = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 16, 1, true), shade); sh.position.set(x, y, lz); scene.add(sh);
      mesh(new THREE.SphereGeometry(0.09, 10, 8), bulbM, x, y - 0.12, lz).castShadow = false;
      // varm ljuskägla under skärmen med mjuka skuggor, plus lite spill uppåt mot taket
      const sl = new THREE.SpotLight(0xffdeac, 2.05, 11, 1.15, 0.75, 2);
      sl.position.set(x, y - 0.2, lz); sl.target.position.set(x, 0, lz); scene.add(sl, sl.target);
      // Prestanda (Otto: spelet laggade): lamporna kastar inte egna skuggor och har inget extra punktljus.
      // Tidigare blev det 15 skuggkartor och 26 ljus som varje pixel räknade på. Miljöljuset fyller ut i stället.
    }
    // svalt dagsljus som faller in snett genom fönstren i bakväggen och ritar ljusfläckar på golvet
    for (let x = left + 6; x < right - 3; x += 9) {
      const w = new THREE.SpotLight(0xfff1d6, 2.1, 22, 0.32, 0.6, 1);
      w.position.set(x - 2, 7.5, -hd - 7); w.target.position.set(x + 0.5, 0, 0.6); scene.add(w, w.target);
      w.castShadow = true; w.shadow.mapSize.set(512, 512); w.shadow.bias = -0.002; w.shadow.radius = 3;
      Object.assign(w.shadow.camera, { near: 4, far: 24 });
      w.userData.window = true;
    }
  }
  const rows = st === 'wood' ? [] : P.lineZ.map((z) => z + 1);
  for (const lz of rows) for (let x = left + 5; x < right; x += 8) {
    box(0.02, 1.6, 0.02, mat.dark, x, P.roofH - 1, lz);
    if (st === 'wood') mesh(new THREE.SphereGeometry(0.14, 10, 8), bulbM, x, P.roofH - 1.9, lz).castShadow = false;
    else box(2.2, 0.08, 0.25, tubeM, x, P.roofH - 1.85, lz).castShadow = false;
    const pl = new THREE.PointLight(st === 'wood' ? 0xffd8a0 : 0xf2f6ff, st === 'wood' ? 0.55 : 0.5, st === 'wood' ? 16 : 22, 2);
    pl.position.set(x, P.roofH - 2.1, lz); scene.add(pl);
  }

  if (P.folded) {
    for (const x of [dx - 1.04, dx + 1.04]) box(0.13, 3.08, 0.13, beam, x, 1.54, hd - 0.05);
    box(2.2, 0.14, 0.13, beam, dx, 3.05, hd - 0.05);
  }
  // Två spröjsade fönster mellan skyltarna. Målad utsikt på den slutna bakväggen.
  if (P.shopDivider && st === 'wood') {
    const view = ctex(512,320,c => {
      const sky = c.createLinearGradient(0,0,0,235);
      sky.addColorStop(0,'#83c8ed'); sky.addColorStop(1,'#ffefbe');
      c.fillStyle=sky; c.fillRect(0,0,512,320);
      const oval=(x,y,w,h,color)=>{
        c.fillStyle=color; c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2); c.fill();
      };
      for (const x of [88,390]) {
        oval(x,85,65,11,'#fff8df'); oval(x-16,76,23,17,'#fff8df');
      }
      oval(390,300,460,149,'#96b495');
      oval(70,324,420,150,'#bfd075');
      oval(400,374,480,148,'#e6bb53');
      for (const x of [25,75,120,335,385,470]) {
        const y=224+12*Math.sin(x);
        c.fillStyle='#77532e'; c.fillRect(x-4,y-42,8,56);
        oval(x,y-48,26,38,'#527c43'); oval(x-8,y-57,20,28,'#84a444');
      }
      for(let x=0;x<512;x+=56){
        c.fillStyle='#f9edc9'; c.fillRect(x,263,7,45);
      }
      c.fillRect(0,275,512,6); c.fillRect(0,292,512,5);
    });
    const pane = new THREE.MeshBasicMaterial({map:view,toneMapped:false});
    const frame = M(0x754421,{roughness:.8,metalness:0});
    const clay = M(0xb85932), green = M(0x658442);
    for(const x of [-2.25,1.55]) {
      const z=-hd+.045;
      mesh(new THREE.PlaneGeometry(1.48,.93),pane,x,1.99,z).castShadow=false;
      for(const i of [-1,0,1]) box(i ? .085:.037,1,.08,frame,x+i*.74,1.99,z+.045);
      for(const i of [-1,0,1]) box(1.56,i ? .076:.036,.08,frame,x,1.99+i*.465,z+.05);
      box(1.7,.075,.29,mat.wood,x,1.49,z+.112);
      const px=x+.51;
      cyl(.102,.07,.155,clay,px,1.605,z+.14,scene,12);
      for(let i=-1;i<=1;i++) {
        const leaf=mesh(new THREE.SphereGeometry(1,8,5),green,px+i*.055,1.738,z+.14);
        leaf.scale.set(.045,.109,.029); leaf.rotation.z=-i*.75;
      }
    }
    // Kakel bakom fritösen och kryddskålen. En enda textur för båda stänkskydden.
    const tile = M(0xffffff,{metalness:0,roughness:.45,map:ctex(384,128,c=>{
      c.fillStyle='#b79873'; c.fillRect(0,0,384,128);
      for(let y=0;y<4;y++) for(let i=-1;i<6;i++) {
        c.fillStyle=['#f5e8cb','#eee0bd','#f9efd6'][(i+2*y+3)%3];
        c.fillRect(64*i+(y%2)*32+1,32*y+1,62,30);
      }
    })});
    for(const x of [-4.15,-.35]){
      box(2.04,.68,.03,tile,x,1.26,-hd+.02);
      box(2.08,.044,.058,frame,x,1.61,-hd+.03);
    }
  }
  // små fönster och en dörr
  const glass = M(0x9ec8e8, { emissive: 0x6a9cc4, emissiveIntensity: 0.7, roughness: 0.2 });
  for (let x = left + 6; x < right - 3; x += 9) if (!bay || x + 0.9 < bay[0] || x - 0.9 > bay[1]) {
    box(1.6, 1, 0.05, glass, x, 2.8, -hd + 0.02).castShadow = false;
    if (P.folded) {
      for (const dx of [-0.84, 0, 0.84]) box(0.09, 1.06, 0.1, beam, x + dx, 2.8, -hd + 0.07);
      for (const dy of [-0.51, 0.51]) box(1.75, 0.09, 0.1, beam, x, 2.8 + dy, -hd + 0.07);
    }
  }
  DOOR.mesh = new THREE.Group(); DOOR.mesh.position.set(dx - 1, 0, hd); scene.add(DOOR.mesh); // gångjärn i vänsterkanten
  box(2, 3, 0.06, M(0x3a2616, { roughness: 1 }), 1, 1.5, 0, DOOR.mesh);
  box(0.12, 0.12, 0.12, mat.yel, 1.7, 1.5, -0.1, DOOR.mesh);
  if (P.shopDivider) DOOR.mesh.rotation.y = Math.PI / 2;
  if (P.opening) {
    const { x, half, top } = P.opening;
    // De gamla bärande stolparna och överstycket blir kvar. Resten är samma, obrutna golv.
    for (const z of [-half, half]) {
      const post = box(0.27, top, 0.29, beam, x, top / 2, z);
      post.name = 'Original end wall post';
      addCollider(x - 0.15, x + 0.15, z - 0.16, z + 0.16);
    }
    const header = box(0.25, 0.25, 2 * half + 0.29, beam, x, top, 0);
    header.name = 'Original end wall header';
  }
  const shell = scene.children.filter((o) => !shellStart.has(o) && !o.isLight && !o.userData.keep);
  shellObjs.push(...shell); applyClip(shell);
  if (P.style === 'wood') {
    const propStart = new Set(scene.children);
    const sideTable=buildShedProps(right, hd, left);
    const props = scene.children.filter((o) => !propStart.has(o) && !o.isLight && !o.userData.fixture);
    useShedModels(shell, props, right, hd, P.folded, left,sideTable);
  }

  // På väggen intill fältdörren, utanför skalet som Blender-modellen kan ersätta.
  deedSign = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.24));
  deedSign.name = 'Shed deed plaque'; deedSign.position.set(dx - 1.65, 1.63, hd - 0.07);
  deedSign.rotation.y = Math.PI; scene.add(deedSign); updateShedDeedSign();

  // Huvudskylten i Plan B delar butikshyllans gräddvita emalj och olivgröna text.
  const shopSign = Boolean(P.shopDivider);
  const titleY = P.wallH - 0.8, titleZ = -hd + 0.05;
  const sg = shopSign ? enamelPlaque('THE POTATO GAME', 1024) : ctex(1024, 160, (g, w, h) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#2a1c10'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6c418'; g.font = `700 116px ${FONT}`;
    g.fillText('THE POTATO GAME', w / 2, h / 2 + 6);
  });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(shopSign ? 4.8 : 7, shopSign ? 0.75 : 1.1), new THREE.MeshBasicMaterial({ map: sg }));
  sm.name = 'Workshop title plaque';
  if (shopSign) box(4.86, 0.81, 0.065, M(0x485240, { roughness: 0.8 }), 0, titleY, titleZ);
  sm.position.set(0, titleY, titleZ + (shopSign ? 0.034 : 0)); scene.add(sm);

  // Kontoret är en möbel med eget sparat ankare, inklusive skylt, stol och utrustning.
  const desk = new THREE.Group(), fallback = new THREE.Group(); desk.add(fallback);
  box(1.8, .08, .8, mat.wood, 0, .85, 0, fallback);
  for (const x of [-.8,.8]) for (const z of [-.32,.32]) box(.07,.83,.07,mat.wood,x,.42,z,fallback);
  const pc=box(.7,.45,.06,M(0x111111,{emissive:0x29c4b0,emissiveIntensity:.8}),0,1.2,-.15,fallback);
  pc.rotation.x=-.1;
  box(.5,.03,.2,mat.dark,0,.9,.2,fallback);
  for (const x of [-.57,.57]) box(.028,1.2,.028,mat.dark,x,1.46,-.54,desk);
  mountFixturePlaque(desk,'OFFICE',{y:2.2,z:-.49,width:1.4});
  desk.add(ring(0,1.4,.6));
  const f=registerOfficeFurniture(mountFurniture({g:scene,z:0},{fixtureId:'office-desk',name:'Office desk',office:true,
    interaction:'office',group:desk,home:{x:OFFICE.x,z:OFFICE.z+1.4,facing:2},reach:1.4,
    width:1.9,depth:.9,height:2.4,attachments:[
      {id:'chair',x:PLACE.rearBenchZ?-1.23:1.25,z:.55,width:.6,depth:.6,height:1.12,reserve:true},
      {id:'clerk',x:PLACE.rearBenchZ?1.6:-1.6,z:PLACE.shopDivider?.225:.2,width:1,depth:PLACE.shopDivider?1.15:1.1,height:1.6,reserve:true},
    ]}));
  useDeskModel(f,fallback);
  buildOfficeExtras();
  buildShopDivider(P, hd);

  // lagret längs bakväggen byggs i storage.js (Next 7d)

  beltTex = ctex(128, 64, (g, w, h) => {
    g.fillStyle = '#2a2d30'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3c4044'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 7, h);
  });
  beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping;
  beltTex.repeat.set((BELT_END + 0.5 - BELT_START) / 1.4, 1);

  mountPrototypeBench();
  mountSeasoningLab(); // återställ den färdigforskade arbetsbänken nära kontoret

  // chipspåsarna ritas i bags.js (ett tryck per recept)
}

function ring(x, z, opacity) {
  const r = new THREE.Mesh(new THREE.RingGeometry(PLACE.shopDivider ? 0.59 : 1, PLACE.shopDivider ? 0.65 : 1.12, 40), new THREE.MeshBasicMaterial({ color: 0xf6c418, transparent: true, opacity }));
  r.rotation.x = -Math.PI / 2; r.position.set(x, 0.02, z);
  return r;
}

export function buildLine(i) {
  const z = LINE_Z[i], g = new THREE.Group();
  g.position.z = z; scene.add(g);
  const line = { i, z, g, items: [], crate: [], pile: [], st: [] };
  // utan band: en hylla före och efter varje station där varorna ställs och hämtas
  const sg = new THREE.Group(); g.add(sg); line.shelfG = sg; line.shelves = [];
  STATIONS.forEach((d, k) => {
    const xs = [], kg = new THREE.Group(); sg.add(kg); line.shelves[k] = kg; // visas bara när stationen har en maskin
    if (k > 0 && k < 6) xs.push([STATION_X[k] - entryOffset(k), 'in']);
    if (k < 6) xs.push([STATION_X[k] + entryOffset(k), 'out']);
    for (const [x, kind] of xs) {
      box(SHELF_W, 0.05, 0.8, mat.wood, x, BELT_Y, 0, kg);
      createSteelTray(kg, { x, z:0, w:SHELF_W-.07, d:.72, name:'Machine', side:kind }, BELT_Y+.025);
      stationLabel(kg, kind, kind.toUpperCase(), x, BELT_Y-.025, .4);
      for (const a of [-1, 1]) for (const b of [-0.33, 0.33]) box(0.05, BELT_Y, 0.05, mat.wood, x + a * (SHELF_W / 2 - 0.075), BELT_Y / 2, b, kg);
    }
  });

  // Ingen potatissäck vid intaget längre (Otto): potatisarna hämtas från lagret längs väggen.

  // Säljdisk med kassaapparat och chipshylla vid bandets slut (Otto 2026-12-16), byggs i shop.js.
  buildShop(line, g);
  // Stationernas hinder räknas fram ur det som står där (fitStationCol).

  // Packbord för kartonger (Next 7). Kartongerna i lagret staplas bredvid.
  const px = PLACE.cartonTable?.x ?? CRATE_X + 2.6, pz = PLACE.cartonTable ? PLACE.cartonTable.z - z : 2;
  const cardboard = M(0xb8895a, { roughness: 1 });
  const table=new THREE.Group();
  box(1.4, 0.06, 0.9, mat.wood, 0, 0.85, 0, table);
  for (const x of [-0.62, 0.62]) for (const z of [-0.38, 0.38]) box(0.06, 0.84, 0.06, mat.wood, x, 0.42, z, table);
  buildPackTable(line, table, -0.3, 0, cardboard); // Kartongen och packanimationen följer med bordet.
  table.add(ring(0, 1.4, 0.55));
  line.pack=mountFurniture(line,{fixtureId:'carton-table-'+i,name:'Carton packing table',pack:true,
    group:table,home:{x:px,z:z+pz,facing:0},reach:1.4,width:1.5,depth:1,height:1.55});
  line.pack.interaction=line.pack;
  const stack = PLACE.cartonTable?.stack;
  const [stackX, stackZ] = stack ? [stack.x, stack.z - z] : [px + 1.1, pz - 1.1];
  line.cartonG = new THREE.Group(); line.cartonG.position.set(stackX, stack ? 0.075 : 0, stackZ); g.add(line.cartonG);
  if (stack) {
    box(1.19, 0.075, 0.89, mat.wood, stackX + 0.30, 0.0375, stackZ + 0.22, g);
    addCollider(stackX - 0.30, stackX + 0.90, z + stackZ - 0.23, z + stackZ + 0.67);
  }
  line.cartonMat = cardboard;
  mountFixtureStationSign(table,'Carton Packing',{baseY:.88,z:-.38,width:1.38,postOffset:.62,material:mat.wood,caption:'Sales · Orders or Export'});

  lines[i] = line;
  STATIONS.forEach((d, k) => line.st.push(makeStation(line, k)));
  for(let slot=STATIONS.length;slot<G.lines[i].st.length;slot++)buildOwnedMachine(line,slot);
  line.stockTable.interaction=line.st[6];
  buildBagShelf(line);
  return line;
}

// Fristående maskiner tillhör receptlinjen men har egna fysiska brickor och id.
export function buildOwnedMachine(line,slot) {
  const d=G.lines[line.i].st[slot];if(!d?.machineId||d.kind>=6||d.kind<0)return null;
  const k=d.kind, group=new THREE.Group();line.shelfG.add(group);line.shelves[slot]=group;
  const offsets=k===0?[entryOffset(k)]:[-entryOffset(k),entryOffset(k)];
  for(const x of offsets){
    const kind=x<0?'in':'out';
    box(SHELF_W,.05,.80,mat.wood,x,BELT_Y,0,group);
    createSteelTray(group,{x,z:0,w:SHELF_W-.07,d:.72,name:'Machine',side:kind},BELT_Y+.025);
    stationLabel(group,kind,kind.toUpperCase(),x,BELT_Y-.025,.4);
    for(const a of [-1,1]) for(const b of [-.33,.33])box(.05,BELT_Y,.05,mat.wood,x+a*(SHELF_W/2-.075),BELT_Y/2,b,group);
  }
  const station=makeStation(line,k,slot);line.st[slot]=station;return station;
}
export function disposeOwnedMachine(line,slot){
  const s=line.st[slot];if(!s?.data?.machineId)return;
  for(const g of [s.g,line.shelves[slot],s.outSwapTray])g?.parent?.remove(g);
  for(const c of [s.col,s.binCol,s.loaderCol,...(s.trayCols||[])]){const i=COL.indexOf(c);if(i>=0)COL.splice(i,1);}
  // Förhindra att ett sent GLTF-svar bygger en kolliderare åt en borttagen maskin.
  s.mg=null;line.st.splice(slot,1);line.shelves.splice(slot,1);
  line.st.forEach((v,i)=>{v.slot=i;});
}
import { FACTORY_GRID } from './config.js';
import { stationBounds } from './station-space.js';

const shelfOverlap = (a,b,gap=0) => a[0]<b[1]+gap && a[1]>b[0]-gap && a[2]<b[3]+gap && a[3]>b[2]-gap;
const shelfContains = (bounds,x,z,r=0) => Number.isFinite(x) && Number.isFinite(z)
  && x+r>bounds[0] && x-r<bounds[1] && z+r>bounds[2] && z-r<bounds[3];
const shelfBounds = ({x,z,turned}) => turned ? [x-.27,x+.27,z-.87,z+.87] : [x-.87,x+.87,z-.27,z+.27];
function aisleShelfClear(line, place) {
  const box = shelfBounds(place), approach = [place.x-1.76, place.x-.62, place.z-.52, place.z+.52];
  // Inspektera byggda stationer och reservera plats att använda både dem och hyllan.
  if(COL.some(b=>shelfOverlap(box,b,.025)||shelfOverlap(approach,b,.025)))return false;
  if(line.st.some(s=>s.k<6 && customPosition(s) && shelfOverlap(box,stationBounds(s,0,2.13,1.06,1.16),.075)))return false;
  const {cell,beltWidth}=FACTORY_GRID;
  if((G.gridBelts||[]).some(b=>b.path?.some(([x,z])=>[box,approach].some(bounds=>shelfContains(bounds,x*cell,z*cell,beltWidth/2+.035))))
    || (G.gridArms||[]).some(a=>a.base && [box,approach].some(bounds=>shelfContains(bounds,a.base[0]*cell,a.base[1]*cell,.34)))) return false;
  // Befintliga positioner och lösa varor i nischen lämnas där spelaren sparade dem.
  // Marginalen är mindre än spelarens radie (0,4), så att den som sparar intill hyllan inte får den flyttad.
  if((G.floor||[]).some(it=>shelfContains(box,it.x,it.z,.12))
    || Object.values(G.players||{}).some(p=>p.at?.prem===G.premises && shelfContains(box,p.at.x,p.at.z,.35)))return false;
  return true;
}
function buildBagShelf(line) {
  const {i,z,g}=line, legacy={x:bagShelfX,z:z+bagShelfZ(i),turned:false}, preferred=PLACE.bagShelfAisle;
  const shelf=new THREE.Group(); shelf.name='Bag Shelf'; g.add(shelf);
  for (const y of [0.36, 0.92]) box(1.7, 0.04, 0.5, mat.wood, 0, y, 0, shelf);
  for (const a of [-0.82, 0.82]) for (const b of [-0.22, 0.22]) box(0.05, 1.45, 0.05, mat.wood, a, 0.725, b, shelf);
  box(1.7, 0.6, 0.02, mat.wood, 0, 1.15, 0.25, shelf);
  mountFixtureStationSign(shelf,'Bag Shelf',{baseY:1.45,z:.22,width:1.48,postOffset:.65,material:mat.wood,yaw:Math.PI,twoSided:true});
  const reach = PLACE.shopDivider ? 1.32 : 0.85;
  shelf.add(ring(0, -reach, 0.49));
  const home=aisle=>{const p=aisle?preferred:legacy;return {x:p.x,z:p.z,facing:p.turned?1:0};};
  const aisle=!!preferred&&aisleShelfClear(line,preferred);
  line.bagShelf=mountFurniture(line,{fixtureId:'bag-shelf-'+i,name:'Bag Shelf',bagShelf:true,group:shelf,
    home:home(aisle),aisle,reach:-reach,width:1.74,depth:.54,height:1.73});
  line.bagShelf.interaction=line.bagShelf;
  line.mountBagShelf = usePreferred => {
    const f=line.bagShelf, aisle=!!preferred&&usePreferred;
    if(f.aisle===aisle)return false;
    f.aisle=aisle;f.home=home(aisle);
    return placeFurniture(f);
  };
}

export function drawSign(s) {
  const d = s.d, t = s.data.tier;
  const caption = t ? TIERS[t].n + ' · level ' + (s.data.lvl + 1) : 'Manual';
  const tx = stationSignTexture(d.name, {caption,number:s.k+1});
  if (s.sign.material.map) s.sign.material.map.dispose();
  s.sign.material.map = tx;
  s.sign.material.needsUpdate = true;
}

function handBenchZ(p, k, lineZ, tier = 0) {
  if (!tier && p.rearBenchZ != null && k >= 3 && k <= 5) return p.rearBenchZ;
  return p.stationZ?.[k] ?? lineZ;
}

function alignStationMounts(s, tier = s.data.tier) {
  if (s.signRails) s.signRails.visible = !!tier;
  if (s.layoutPosts) s.layoutPosts.visible = !!customPosition(s);
  for (const r of s.ceilingRails || []) r.visible = !customPosition(s);
  if (s.layoutPosts && customPosition(s)) {
    s.sign.position.set(0, 2.04, .66);
    s.lampMount.visible = s.lamp.visible = false;
    return;
  }
  if (s.layoutPosts) {
    s.sign.position.set(0, PLACE.folded ? 2.62 : PLACE.loadingBay ? 3.35 : 4.1, PLACE.folded ? .40 : PLACE.loadingBay ? -1.38 : 1.75);
    s.lampMount.visible = s.lamp.visible = true;
  }
  if (s.lampMount && PLACE.shopDivider && s.k === 2 && tier) {
    s.sign.position.set(0, 3.64, 1.34);
    s.lampMount.position.set(1.26, 4.08, 1.34);
    s.lampMount.scale.y = 0.08;
    s.lamp.position.set(1.26, 4.18, 1.34);
    s.lamp.scale.setScalar(0.45);
    return;
  }
  if (s.lampMount && PLACE.shopDivider && s.k === 6) {
    // Kassans egen flagga visar köp. Här finns ingen maskin ovanför kartongbordet.
    s.lampMount.visible = s.lamp.visible = false;
    return;
  }
  if (s.lampMount && PLACE.shopDivider && s.k <= 5 && !tier) {
    // Sätt tavlan framför fönsterfodret och fäst statusljuset i tavlans övre hörn.
    const z = 0.61;
    s.sign.position.z = z;
    s.sign.material.side = THREE.FrontSide;
    s.lampMount.position.set(1.27, 3.05, z + 0.02);
    s.lampMount.scale.y = 0.075;
    s.lamp.position.set(1.27, 3.14, z + 0.02);
    s.lamp.scale.setScalar(0.42);
    return;
  }
  if (s.lampMount && PLACE.rearBenchZ != null && s.k >= 3 && s.k <= 5) {
    // De bakre skyltarna och statuslamporna ska sitta på rummets sida när bänken flyttas bak.
    s.sign.position.z = tier ? 0.40 : 0.54;
    s.lampMount.position.set(1.40, tier ? 4.20 : 3.22, tier ? -1.25 : 0.55);
    s.lampMount.scale.y = tier ? 1 : 0.20;
    s.lamp.position.set(1.40, tier ? 5.50 : 3.02, tier ? -1.25 : 0.63);
    s.lamp.scale.setScalar(tier ? 1 : 0.42);
    return;
  }
  if (!s.lampMount || !PLACE.folded || s.k > 2) return;
  // Väggbänkarna har sitt ankare bakom väggen. Fäst skylten och lampan på rummets sida.
  s.sign.position.z = s.turn ? 0.63 : 0.40;
  s.lampMount.position.z = s.lamp.position.z = s.turn ? 0.72 : -1.25;
}

export function placeStation(s, tier = s.data.tier) {
  const { k, line } = s;
  const bay = PLACE.opening && k === 2 && tier > 0 ? SHED_EXPANSION.usedSlicer : null;
  s.x = bay?.x ?? STATION_X[k];
  s.z = bay?.z ?? handBenchZ(PLACE, k, line.z, tier);
  s.turn = !bay && !!PLACE.stationTurn?.[k];
  s.facing = s.turn ? 1 : 0;
  const owned = tier>0 && s.data.machineId && s.data.position;
  if(owned)Object.assign(s,{x:owned.x,z:owned.z,facing:owned.facing,turn:!!(owned.facing%2)});
  const custom = !tier && customPosition(s);
  if (custom) Object.assign(s, anchoredPosition(s,custom));
  [s.sx, , s.sz] = k === 6 && PLACE.salesWall
    ? shopPoint(line, 0, 0, 2.35)
    : stationPoint(s, 0, 0, 2.45);
  s.g.position.set(s.x, 0, s.z - line.z);
  s.g.rotation.y = stationYaw(s);
  alignStationMounts(s, tier);
  s.inX = s.x - entryOffset(k); s.outX = s.x + entryOffset(k);
  if (s.outSwapTray) s.outSwapTray.position.set(s.outX, s.outSwapTray.position.y, s.z - line.z);
  const shelves = line.shelves[s.slot??k];
  if(s.data.machineId){
    shelves.position.set(s.x,0,s.z-line.z);shelves.rotation.y=stationYaw(s);shelves.visible=true;
    for(const c of s.trayCols||[]){const i=COL.indexOf(c);if(i>=0)COL.splice(i,1);}
    s.trayCols=[];
    for(const x of (k===0?[entryOffset(k)]:[-entryOffset(k),entryOffset(k)])){const c=stationBounds(s,x,0,SHELF_W,.80);c.height=1.15;COL.push(c);s.trayCols.push(c);}
    if(s.outSwapTray){const [x,,z]=stationPoint(s,entryOffset(k),0,0);s.outSwapTray.position.set(x,s.outSwapTray.position.y,z-line.z);s.outSwapTray.rotation.y=stationYaw(s);}
  } else shelves.position.set(s.x - STATION_X[k], 0, s.z - line.z);
  if (PLACE.folded && !s.data.machineId) shelves.visible = tier > 0 && k === 2;
  if (PLACE.shopDivider && k === 2 && !s.data.machineId) {
    for (const c of s.trayCols || []) {
      const index = COL.indexOf(c);
      if (index >= 0) COL.splice(index, 1);
    }
    s.trayCols = [];
    if (bay) for (const x of [s.inX, s.outX]) {
      const c = [x - SHELF_W / 2, x + SHELF_W / 2, s.z - 0.4, s.z + 0.44];
      c.height = 1.15;
      COL.push(c); s.trayCols.push(c);
    }
  }
}

// En gemensam mjuk kontaktskugga följer bänken vid ombyggnad.
const benchShade = new THREE.MeshBasicMaterial({
  transparent: true, depthWrite: false, toneMapped: false,
  map: ctex(128, 128, c => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(48,22,6,.58)');
    grad.addColorStop(.58, 'rgba(48,22,6,.35)');
    grad.addColorStop(1, 'rgba(48,22,6,0)');
    c.fillStyle = grad; c.fillRect(0, 0, 128, 128);
  })
});
const shadePlane = new THREE.PlaneGeometry(3.6, 2.45);
function makeStation(line, k, slot=k) {
  const d = stationDef(line.i, k), x = STATION_X[k]; // Next 26: namn och steg efter linjens produkt
  const g = new THREE.Group(); g.position.x = x; line.g.add(g);
  const s = {
    d, k, slot, x, z: line.z, line, g,
    data: G.lines[line.i].st[slot], // sparad del (nivå, uppgradering)
    busy: null, t: 0, prog: 0, frying: false, repair: 0, done: 0, sp: [], mg: null,
    broken: !!G.lines[line.i].st[slot].broken, part: G.lines[line.i].st[slot].broken || null, open: false, // haveri sparas i data.broken
    sx: x, sz: line.z + 2.45, // platsen där spelaren står för att arbeta
    inQ: [], out: [], more: [], rdy: [], hung: [], insp: [], toss: [], back: [], pin: [], // hung = färdigt i fritösens lyfta korg, pin = IN-ytan vid handarbete (Otto) // more/rdy = fler varor på bänken med handverktyg (Next 21). varor som väntar på hyllan före och efter stationen
    inX: x - entryOffset(k), outX: x + entryOffset(k),
  };
  placeStation(s);
  if (k === 2) {
    // Tom reservbricka under OUT. Den lyfts till samma höjd som huvudbrickan under bytet.
    const tray = new THREE.Group();
    tray.position.set(s.outX, BELT_Y - .34, s.z - line.z);
    createSteelTray(tray, { x: 0, z: 0, w: SHELF_W - .07, d: .72, name: 'Slicer reserve', side: 'out' }, .025);
    tray.visible = false; line.g.add(tray); s.outSwapTray = tray;
  }
  if (PLACE.style === 'wood' && k < 6) {
    const shade = new THREE.Mesh(shadePlane, benchShade);
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = .008;
    shade.raycast = () => {};
    g.add(shade);
  }
  const compactSales = k === 6 && !!PLACE.shopDivider;
  s.sign = new THREE.Mesh(new THREE.PlaneGeometry(compactSales ? 1.16 : 2.8, compactSales ? 0.34 : 0.87), new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide }));
  // i det trånga skjulet sitter skylten på bakväggen så att den inte skymmer kameran
  if (PLACE.folded) s.sign.position.set(0, 2.62, 0.40);
  else if (PLACE.loadingBay) s.sign.position.set(0, 3.35, -1.38); else s.sign.position.set(0, 4.1, 1.75);
  if (k === 6 && PLACE.salesWall) {
    // Kassaskylten flyttar med disken utan att ändra linjens lastport eller bandkoordinater.
    const c = SHOP.counter;
    const [x, y, z] = compactSales ? shopPoint(line, c.dx, 0.62, c.dz + c.d / 2 + 0.008) : shopPoint(line, 0, 2.62, 0.55);
    s.sign.position.set(x - s.x, y, z - s.z); s.sign.rotation.y = shopYaw();
    // Från gården syns entréskylten, inte stationsskyltens spegelvända baksida.
    if (PLACE.shopDivider) s.sign.material.side = THREE.FrontSide;
  }
  g.add(s.sign);
  if (PLACE.opening && k === 2) {
    s.signRails = new THREE.Group(); g.add(s.signRails);
    for (const x of [-1.12, 1.12]) box(0.025, 2.9, 0.025, mat.dark, x, 5.5, 1.34, s.signRails);
    s.signRails.visible = !!s.data.tier;
  }
  if (!PLACE.rearBenchZ) for (const xx of [-1.1, 1.1]) {
    const rail=box(0.02, 1.4, 0.02, mat.dark, xx, 5.2, 1.75, g);
    (s.ceilingRails ||= []).push(rail);
  }
  s.lampMount = box(0.08, 2.4, 0.08, mat.dark, 1.4, 4.2, -1.25, g);
  s.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0x555555 }));
  s.lamp.position.set(1.4, 5.5, -1.25); g.add(s.lamp);
  if (k < 6) {
    s.layoutPosts = new THREE.Group(); g.add(s.layoutPosts);
    for (const x of [-.77,.77]) box(.055,1.11,.055,mat.wood,x,1.47,.62,s.layoutPosts);
  }
  alignStationMounts(s);
  g.add(k === 6 && PLACE.salesWall ? ring(s.sx - s.x, s.sz - s.z, 0.55) : ring(0, 2.45, 0.55));
  s.mp = new THREE.Group(); g.add(s.mp);
  buildBench(s);
  buildSurf(s);
  if (k === 3) buildOilDisplay(s); // Otto: oljans kvalitet i procent
  if (PLACE.folded && !s.data.tier) {
    // De dolda maskinskärmarna ska inte bygga osynliga hinder i den trängre gången.
    if (s.cutBoard) s.cutBoard.d.g.visible = false;
    if (s.fryBoard) s.fryBoard.d.g.visible = false;
  }
  setTier(s, s.data.tier);
  if(s.data.machineId){placeStation(s);fitStationCol(s);}
  return s;
}

// Handarbetsbänk som syns tills en maskin köps.
function buildBench(s) {
  const p = s.mp, id = s.d.id;
  // Otto: inga låtsaspotatisar på kontrollbordet, bara de riktiga syns
  buildTools(s, FLAVORS[lineRecipe(s.line.i).flavor].c); // skalare, kniv, fritös, kryddströare (benchfx.js)
  if (id === 'skiv') {
    buildCutBoard(s); // vit tavla vid handarbete, display när maskinen köpts
    // Stativet står framför maskinkroppen i utbyggnaden, inte i vägen för OUT-hyllan.
    if (PLACE.opening) s.cutBoard.d.g.position.set(0.52, 1.35, 1.18);
  }
  if (id === 'fry') buildFryBoard(s); // Otto 2026-12-16: regular / deep fried på whiteboard (display när maskinen köpts)
  if (id === 'krydd') buildSpiceDisplay(s); // Otto: skylt och behållare som visar vad som ligger i trumman
}

// En gemensam bänk som växer med brickorna. Ingen separat svävande tilläggsyta.
export function buildSurf(s) {
  if (s.surfG) s.mp.remove(s.surfG);
  s.surfG = new THREE.Group(); s.mp.add(s.surfG);
  if (s.k >= 6 || s.data.tier) return;
  workBench(s, s.surfG);
  fitStationCol(s);
}

// Paket som väntar vid kontoret ligger på skrivbordets vänstra del (högst 6 syns).
let parcelG = null, parcelSignature = '';
export function showParcels(orders) {
  // Äldre verkstäder utan utomhuspost lämnar leveransen till kontoret.
  const arrived=Array.isArray(orders)?orders:[];
  const signature=JSON.stringify(arrived.map(o=>[o.kind,o.machineId,o.tier,o.module,o.n||0]));
  if (!officeFurniture || signature===parcelSignature) return;
  parcelSignature=signature;
  if (!parcelG) {
    parcelG=new THREE.Group(); parcelG.name='Office parcels'; officeFurniture.group.add(parcelG);
  }
  while (parcelG.children.length){const p=parcelG.children[0];parcelG.remove(p);p.traverse(o=>o.geometry?.dispose());}
  const card = M(0xc49a63, { roughness: 0.95 }), tape = M(0xe8d9a8, { roughness: 0.9 });
  const crates=arrived.filter(largeMachineParcel).slice(0,2),small=arrived.filter(o=>!largeMachineParcel(o));
  for(let i=0;i<crates.length;i++){
    // Stora lådor får plats innanför bordets befintliga kollisionsyta, på golvet.
    const x=crates.length===1?0:(i-.5)*.81;
    const b=box(.76,.71,.65,card,x,.365,0,parcelG);b.castShadow=true;
    box(.08,.005,.65,tape,x,.723,0,parcelG);box(.76,.005,.08,tape,x,.725,0,parcelG);
    for(const dx of [-.25,.25])box(.12,.06,.65,mat.wood,x+dx,.035,0,parcelG);
  }
  for (let k = 0; k < Math.min(small.length, 6); k++) {
    const x = .62 - (k%2)*.3, y = .95 + Math.floor(k/2)*.17, z = .02;
    const b = box(0.27, 0.16, 0.22, card, x, y, z, parcelG); b.rotation.y = (k % 3) * 0.08;
    box(0.275, 0.005, 0.05, tape, x, y + 0.081, z, parcelG).rotation.y = b.rotation.y;
  }
}

// Staplade kartonger vid packbordet visar hur många som ligger i lagret (högst 16 syns).
export function showCartons(line, n) {
  const ids = [];
  if (n > 0) for (const [rid, c] of Object.entries(G.cartons)) {
    for(let i=0;i<c.n && ids.length<16 && ids.length<n;i++) ids.push(rid);
    if(ids.length>=16 || ids.length>=n) break;
  }
  const key=ids.join('|');
  if (line.cartonN === key) return;
  line.cartonN = key;
  const g = line.cartonG;
  for (const b of [...g.children]) {
    g.remove(b);
    b.traverse(m=>m.geometry?.dispose());
  }
  for (const [k,rid] of ids.entries()) {
    const b=box(.55,.35,.4,line.cartonMat,(k%2)*.6,.18+Math.floor(k/4)*.36,(Math.floor(k/2)%2)*.45,g);
    attachCartonLabel(b,0,.032,.205).material=cartonLabelMat(rid);
    attachCartonLabel(b,.08,.18,.108,true).material=cartonLabelMat(rid);
  }
}

// Next 9: kontorsuppgraderingar syns i världen. Nivå 1 = en andra skärm, nivå 2 = en anställd inköpare vid ett eget bord.
let officeG = null;
export function buildOfficeExtras() {
  const f=officeFurniture;if(!f)return;
  officeG?.parent?.remove(officeG);
  officeG=new THREE.Group();officeG.name='Office upgrades';officeG.rotation.y=Math.PI;f.group.add(officeG);
  const add = (m) => { officeG.add(m); return m; };
  if (G.office >= 1) {
    const s2 = add(box(0.55, 0.38, 0.05, M(0x111111, { emissive: 0xf6c418, emissiveIntensity: 0.6 }), 0.62, 1.16, 0.1));
    s2.rotation.set(-0.1, -0.45, 0);
    add(box(0.06, 0.25, 0.06, mat.dark, 0.62, 0.98, 0.15));
  }
  if (G.office >= 2) {
    const cx=PLACE.rearBenchZ?-1.6:1.6, cz=0;
    add(box(0.9, 0.06, 0.6, mat.wood, cx, 0.75, cz));
    for (const a of [-0.38, 0.38]) for (const b of [-0.24, 0.24]) add(box(0.05, 0.72, 0.05, mat.wood, cx + a, 0.37, cz + b));
    add(box(0.45, 0.3, 0.04, M(0x111111, { emissive: 0x29c4b0, emissiveIntensity: 0.7 }), cx, 1.0, cz + 0.2));
    // inköparen: en enkel figur som sitter vid bordet
    const shirt = M(0x3d6fb6), skin = M(0xe8b48c);
    const seat = cz - (PLACE.shopDivider ? 0.56 : 0.45);
    add(cyl(0.2, 0.22, 0.6, shirt, cx, 0.95, seat));
    add(mesh(new THREE.SphereGeometry(0.14, 16, 12), skin, cx, 1.42, seat));
    if (PLACE.shopDivider) {
      // Sittande inköpare med stöd för stol och skärm.
      add(cyl(0.07, 0.07, 0.13, skin, cx, 1.265, seat));
      add(mesh(new THREE.SphereGeometry(0.148, 14, 8, 0, Math.PI * 2, 0, 1.47), M(0x493122), cx, 1.425, seat));
      add(box(0.44, 0.08, 0.42, mat.dark, cx, 0.55, seat));
      add(box(0.42, 0.48, 0.06, mat.dark, cx, 0.79, seat - 0.2));
      add(cyl(0.06, 0.06, 0.50, mat.steel, cx, 0.28, seat));
      add(cyl(0.23, 0.23, 0.05, mat.dark, cx, 0.025, seat));
      add(box(0.06, 0.1, 0.06, mat.dark, cx, 0.82, cz + 0.2));
      for (const side of [-1, 1]) {
        const x = cx + side * 0.105;
        add(box(0.17, 0.11, 0.38, mat.dark, x, 0.635, seat + 0.12));
        add(box(0.14, 0.55, 0.14, mat.dark, x, 0.33, seat + 0.27));
        add(box(0.15, 0.12, 0.22, mat.dark, x, 0.06, seat + 0.32));
        add(box(0.11, 0.32, 0.12, shirt, cx + side * 0.225, 1.02, seat + 0.06)).rotation.x = -0.4;
        add(box(0.10, 0.10, 0.29, shirt, cx + side * 0.225, 0.87, seat + 0.27));
        add(mesh(new THREE.SphereGeometry(0.055, 8, 6), skin, cx + side * 0.225, 0.87, seat + 0.45));
      }
    } else add(box(0.42, 0.45, 0.4, mat.dark, cx, 0.45, cz - 0.5));
  }
  setFurnitureAttachment(f,'clerk',G.office>=2);
}

// Skrivbordet som Blender-modell (Ottos önskemål 2026-12-14): träskrivbord med lådor, beige CRT-dator
// med grön Potatozon-skärm, lampa, mugg och papper. Stolen ställs åt sidan så att spelaren kan stå vid bordet.
function useDeskModel(f,fallback) {
  loadModel('desk').then((g) => {
    const root = prepare(g.scene);
    root.name = 'Office computer';
    const chair = root.getObjectByName('Chair');
    if (chair) {
      chair.position.set(PLACE.rearBenchZ ? -1.23 : 1.25, 0, 0.55); chair.rotation.y = PLACE.rearBenchZ ? 0.9 : -0.9; // till höger om bordet, bort från inköparens bord (kontorsnivå 2)
      setFurnitureAttachment(f,'chair');
    }
    const scr = root.getObjectByName('Screen');
    if (scr) {
      const t = ctex(320, 240, (c, w, h) => {
        c.fillStyle = '#04140a'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#5dff9a'; c.font = `700 38px ${FONT}`; c.fillText('POTATOZON.COM', 18, 46);
        c.fillRect(18, 56, w - 36, 3);
        c.font = '700 22px monospace';
        ['> ORDERING', '> INVENTORY', '> FACTORY', '> SALES', '> FINANCES'].forEach((l, i) => c.fillText(l, 22, 96 + i * 27));
        c.fillRect(22, 96 + 5 * 27 - 16, 13, 20); // markör
        c.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 2); // scanlines
      });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.23), new THREE.MeshBasicMaterial({ map: t }));
      pl.position.z = 0.0045; scr.add(pl);
    }
    f.group.add(root);fallback.visible=false;
  }).catch((e) => console.warn('desk.glb kunde inte laddas, behåller det enkla skrivbordet', e));
}

// Next 7f: byt skjulets procedurella skal och rekvisita mot Blender-modellerna (shed.glb, shed_props.glb).
// Krockrutorna ligger kvar, bara utseendet byts. Om en fil inte laddar syns de procedurella delarna som förut.
function useShedModels(shell, props, hw, hd, folded, left = -hw, sideTable) {
  if (!folded) loadModel('shed').then((g) => {
    const root = prepare(g.scene);
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.name === 'WindowGlass') o.castShadow = false; // dagsljus genom glaset
      if (/^(Shed_)?Floor[0-9]+$/i.test(o.material.name) || /^Shed_Floor[0-9]+$/i.test(o.name)) legacyFloorMeshes.push(o);
    });
    scene.add(root); shellObjs.push(root); applyClip([root]);
    for (const o of shell) o.visible = false;
    loadedShedShell = true; updateMainFloor();
    const door = root.getObjectByName('Door');
    if (door) { door.rotation.y = DOOR.mesh ? DOOR.mesh.rotation.y : 0; DOOR.mesh = door; }
    // flytta det blå fönsterljuset till modellens fönster
    const wins = [0, 1, 2].map((i) => root.getObjectByName('Window' + i)).filter(Boolean);
    const wl = scene.children.filter((o) => o.isLight && o.userData.window);
    wl.forEach((l, i) => {
      const w = wins[i]; if (!w) { l.visible = false; return; }
      const p = new THREE.Vector3(); w.getWorldPosition(p);
      l.position.set(p.x - 2, 7.5, -hd - 7); l.target.position.set(p.x + 0.5, 0, 0.6);
    });
  }).catch((e) => console.warn('shed.glb kunde inte laddas, behåller det procedurella skjulet', e));
  loadModel('shed_props').then((g) => {
    const root = g.scene;
    const place = {
      Bucket: [hw - 0.7, hd - 0.7, 0], Broom: [hw - 1.45, hd - 0.2, Math.PI],
      JacketHook: [left + 4.6, hd, Math.PI], ShelfCans: [hw, 3.2, -Math.PI / 2], Poster: [hw, 1.6, -Math.PI / 2],
      CrateStack: [hw - 0.6, -hd + 0.5, 0],
    };
    for (const [name, [x, z, ry]] of Object.entries(place)) {
      const o = root.getObjectByName(name); if (!o) continue;
      if (PLACE.shopDivider && ['Bucket', 'Broom', 'CrateStack'].includes(name)) { o.visible = false; continue; }
      o.position.set(x,0,z); o.rotation.set(0, ry, 0);
    }
    const stool=root.getObjectByName('Stool');
    if(stool){stool.position.set(0,0,0);sideTable.swapModel(prepare(stool));}
    scene.add(prepare(root));
    for (const o of props) o.visible = false;
  }).catch((e) => console.warn('shed_props.glb kunde inte laddas, behåller den procedurella rekvisitan', e));
}

// Rekvisita som gör skjulet levande (Ottos önskemål): skurhink och mopp, kvast, pall, jacka på krok,
// en affisch och en hylla med burkar. Bara utseende, men hinken och pallen går inte att gå igenom.
function buildShedProps(hw, hd, left = -hw) {
  if (!PLACE.shopDivider) {
    const cx = hw - 0.7, cz = hd - 0.7; // främre högra hörnet
    const bucketM = M(0x3d7fc0, { roughness: 0.5 }), steel = M(0x9aa0a6, { metalness: 0.6, roughness: 0.4 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.32, 16, 1, true), M(0x3d7fc0, { roughness: 0.5, side: THREE.DoubleSide }));
    b.position.set(cx, 0.16, cz); b.castShadow = true; scene.add(b);
    cyl(0.16, 0.16, 0.02, bucketM, cx, 0.01, cz);
    cyl(0.18, 0.18, 0.02, M(0x6c8fa8, { roughness: 0.1, metalness: 0.2 }), cx, 0.24, cz); // vatten
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.01, 6, 16, Math.PI), steel); handle.position.set(cx, 0.32, cz); scene.add(handle);
    // moppen står i hinken och lutar mot väggen
    const mop = new THREE.Group(); mop.position.set(cx + 0.05, 0.05, cz + 0.05); mop.rotation.set(0.25, 0, -0.25); scene.add(mop);
    cyl(0.02, 0.02, 1.5, mat.wood, 0, 0.75, 0, mop);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; cyl(0.015, 0.02, 0.28, M(0xe8e2cc, { roughness: 1 }), Math.cos(a) * 0.06, 0.1, Math.sin(a) * 0.06, mop); }
    // kvast mot väggen
    const broom = new THREE.Group(); broom.position.set(cx - 0.75, 0, hd - 0.15); broom.rotation.x = 0.18; scene.add(broom);
    cyl(0.018, 0.018, 1.4, mat.wood, 0, 0.85, 0, broom);
    box(0.3, 0.16, 0.07, M(0xc9a24a, { roughness: 1 }), 0, 0.1, 0, broom);
    addCollider(cx - 0.3, cx + 0.3, cz - 0.3, cz + 0.3);
  }
  // The actual stool asset (thermos and mug included) swaps into the same movable anchor.
  const table=new THREE.Group(), simple=new THREE.Group();
  table.add(simple);
  const sx=PLACE.sideTable?.x ?? hw-.7, sz=PLACE.sideTable?.z ?? (PLACE.folded?-1.25:-.2);
  cyl(.228,.228,.045,mat.wood,0,.50,0,simple);
  for(const a of [-.135,.135])for(const c of [-.135,.135])box(.04,.5,.04,mat.wood,a,.25,c,simple);
  cyl(.05,.05,.24,M(0xb03a2e,{roughness:.4}),0,.64,0,simple);
  cyl(.035,.035,.075,M(0xf4eee4,{roughness:.65}),.10,.56,.05,simple);
  const sideTable=mountFurniture({z:0,g:scene},{fixtureId:'tea-side-table',name:'Side table',group:table,
    home:{x:sx,z:sz,facing:PLACE.sideTable?.facing ?? 0},reach:.49,width:.52,depth:.52,height:.82});
  table.userData.fixture=true;
  sideTable.swapModel=o=>{simple.visible=false;table.add(o);};
  // jacka på en krok vid dörren
  const jx = left + 4.6, jz = hd - 0.08;
  box(0.06, 0.06, 0.12, mat.dark, jx, 2.0, jz - 0.04);
  const jacket = box(0.5, 0.7, 0.12, M(0x5c6b3a, { roughness: 1 }), jx, 1.6, jz - 0.1); jacket.rotation.z = 0.05;
  box(0.14, 0.45, 0.1, M(0x5c6b3a, { roughness: 1 }), jx - 0.3, 1.55, jz - 0.1); box(0.14, 0.45, 0.1, M(0x5c6b3a, { roughness: 1 }), jx + 0.3, 1.55, jz - 0.1);
  // affisch på högra väggen
  const pt = ctex(256, 340, (g, w, h) => {
    g.fillStyle = '#efe3c4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a4a22'; g.font = `700 34px ${FONT}`; g.textAlign = 'center'; g.fillText('KNOW YOUR', w / 2, 50); g.fillText('POTATOES', w / 2, 88);
    [['#b98a52', 'Russet'], ['#d9b55a', 'Yukon Gold'], ['#c8673a', 'Sweet']].forEach(([c, n], i) => {
      g.fillStyle = c; g.beginPath(); g.ellipse(70, 140 + i * 70, 34, 24, 0.3, 0, 6.3); g.fill();
      g.fillStyle = '#3a2616'; g.font = `600 26px ${FONT}`; g.textAlign = 'left'; g.fillText(n, 118, 148 + i * 70);
    });
  });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1), new THREE.MeshBasicMaterial({ map: pt }));
  poster.position.set(hw - 0.04, 2.2, 1.6); poster.rotation.y = -Math.PI / 2; scene.add(poster);
  // vägghylla med burkar ovanför hinken
  box(1.2, 0.04, 0.3, mat.wood, hw - 0.17, 1.7, 3.2).rotation.y = Math.PI / 2;
  [0xc0392b, 0x2f5f9e, 0xd9b55a, 0x3f8a3a].forEach((c, i) => cyl(0.07, 0.07, 0.16 + (i % 2) * 0.06, M(c, { roughness: 0.6 }), hw - 0.18, 1.8 + (i % 2) * 0.03, 2.75 + i * 0.3));
  if (PLACE.shopDivider) return sideTable; // kartongpallen använder det här hörnet
  // tomma lådor staplade bredvid försäljningen
  const crateM = M(0xa8814f, { roughness: 1 });
  for (let i = 0; i < 3; i++) box(0.6, 0.4, 0.45, crateM, hw - 0.6, 0.2 + i * 0.41, -hd + 0.5).rotation.y = i * 0.15;
  addCollider(hw - 0.95, hw, -hd, -hd + 0.85);
  return sideTable;
}
