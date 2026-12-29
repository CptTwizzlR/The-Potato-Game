import {aimedBulk} from './bulk-factory-world.js';
let activeFarmPress=null, farmPressSerial=Date.now();
import {cellarAdminTarget} from './cellar-admin.js';
import {updateCellarAdmin} from './cellar-admin-world.js';
import {cellarTarget} from './cellar-rules.js';
import {updateCellarStations} from './cellar-world.js';
import { BUNKER, bunkerContains } from './rumour-rules.js';
import { aimedBunker } from './bunker-world.js';
import { labTarget } from './seasoning-lab.js';
import { officeDistance } from './office-space.js';
import { FLOORING, floorLevel } from './config.js';
import { makeAimPulse, animateAimPulse } from './aim-pulse.js';
import { prototypeTarget } from './prototype-bench.js';
import { stationPoint } from './station-space.js';
// Spelarfiguren, rörelse och kameralägen (förstaperson, tredjeperson, dokumentär).
import * as THREE from 'three';
import { scene, cam, M, mat, mesh, box, cyl, clamp } from './engine.js';
import { collide, moveWithLoad, clearFraction } from './collision.js';
import { shopPoint } from './shop-space.js';
import { session, G } from './state.js';
import { ROOM_LEFT, ROOM_RIGHT, PLACE, JUMP, LOOK_AT, ITEM_TRANSFER } from './config.js';
import { lines } from './world.js';
import { syncSeasoningHold, keys, axis } from './input.js';
import { isAuto, act, myClass, handCap, canWork, crankTool, loose, jarOf, putSpot, aimedBench, aimedWork, benchAimAreas, benchAimMarker, inventoryTransferAt, carried, timedSeasoning } from './logic.js';
import { isSeasonRefill } from './seasonfx.js';
import { wovenBasket } from './inventoryfx.js';
import { rackTargets, jarMesh, inAnnex, annexBox, jarSpots, spiceRackAim, spiceRackReach } from './storeroom.js';
import { loadModel, prepare } from './models.js';
import { plots, outdoorBounds } from './farm.js';
import { YARD, NEIGHBORHOOD } from './yard.js';
import { mailboxAim } from './mailbox-world.js';
import { trashAim } from './trash-world.js';
import { outdoorsAt, yardContains, nearestYardPoint } from './yard-layout.js';
import { storeTargets, storageAimScore } from './storage.js';
import { closePanel } from './ui.js';
import { pad } from './gamepad.js';

export const P = { x: PLACE.start.x, z: PLACE.start.z, yaw: PLACE.start.yaw, pitch: -0.15, walk: 0, stamp: 0, jy: 0, vy: 0 };
// Hoppa: bara den lokala spelarens rörelse, inte spelstatus.
export function jump() { if (P.jy === 0 && session.started) P.vy = JUMP.v; }

const body = new THREE.Group();
scene.add(body);
const suit = M(0x2f5f9e), skin = M(0xe2b48c), pants = M(0x24324a);
let legL = box(0.22, 0.8, 0.24, pants, -0.13, 0.8, 0, body), legR = box(0.22, 0.8, 0.24, pants, 0.13, 0.8, 0, body);
legL.geometry.translate(0, -0.4, 0); legR.geometry.translate(0, -0.4, 0);
box(0.56, 0.7, 0.32, suit, 0, 1.15, 0, body);
box(0.58, 0.12, 0.34, M(0xf6c418, { emissive: 0x6a5000 }), 0, 1.25, 0, body);
let armL = box(0.16, 0.7, 0.18, suit, -0.37, 1.47, 0, body), armR = box(0.16, 0.7, 0.18, suit, 0.37, 1.47, 0, body);
armL.geometry.translate(0, -0.33, 0); armR.geometry.translate(0, -0.33, 0);
mesh(new THREE.SphereGeometry(0.2, 14, 10), skin, 0, 1.72, 0, body);
mesh(new THREE.SphereGeometry(0.23, 14, 8, 0, 6.283, 0, 1.57), mat.yel, 0, 1.8, 0, body);
cyl(0.3, 0.3, 0.03, mat.yel, 0, 1.8, -0.03, body);

// Bärredskap i händerna (korg, trälåda) och ryggsäckar på ryggen. Kroppens framsida är -z.
// HOLD: var varorna ligger: f = avstånd framåt, y = höjd, cols × rows per lager.
const HOLD = [
  { f: 0.5, y: 1.0, cols: 1, rows: 1, dx: 0, dz: 0 },
  { f:.5, y:.842, cols:2, rows:2, dx:.18, dz:.146 },
  { f:.56, y:.8, cols:3, rows:4, dx:.18, dz:.145 },
];
const plank = M(0xa87b4a, { roughness: 0.9 }), canvas = [M(0x4f6b3a, { roughness: 0.9 }), M(0x7a3b2a, { roughness: 0.9 }), M(0x3b4f6b, { roughness: 0.9 })];
const holders = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
{ // korg: rund flätad korg med handtag
  holders[1].add(wovenBasket());
  // trälåda: fyra sidor och botten
  const c = holders[2], W = .58, D = .61, Hh = .24, y = .90, z = -.56;
  box(W, 0.02, D, plank, 0, y - Hh / 2 + 0.01, z, c);
  box(W, Hh, 0.02, plank, 0, y, z - D / 2, c); box(W, Hh, 0.02, plank, 0, y, z + D / 2, c);
  box(0.02, Hh, D, plank, -W / 2, y, z, c); box(0.02, Hh, D, plank, W / 2, y, z, c);
}
holders.forEach((h) => { h.visible = false; body.add(h); });
// ryggsäckar: större för varje nivå
const packs = [null, [0.34, 0.4, 0.16], [0.4, 0.52, 0.2], [0.46, 0.7, 0.26]].map((d, i) => {
  const g = new THREE.Group();
  if (d) {
    box(d[0], d[1], d[2], canvas[i - 1], 0, 1.2, 0.16 + d[2] / 2, g);
    box(d[0] * 0.8, d[1] * 0.3, 0.06, canvas[i - 1], 0, 1.2 - d[1] * 0.2, 0.19 + d[2], g); // ficka
    box(0.05, 0.5, 0.03, mat.dark, -0.17, 1.25, -0.17, g); box(0.05, 0.5, 0.03, mat.dark, 0.17, 1.25, -0.17, g); // remmar
  }
  g.visible = false; body.add(g); return g;
});

// Next 7f: klassfigurerna från Blender (players.glb: Worker, Manager, Farmer med LegL/R, ArmL/R, Head).
// Den procedurella gubben syns tills modellen har laddats och klassen är vald.
const procParts = body.children.slice();
let playersGltf = null, skinCls = null, skin3d = null;
const classModels = new Map(), requestedModels = new Set();
loadModel('players').then((g) => { playersGltf = g; }).catch((e) => console.warn('players.glb kunde inte laddas, behåller den enkla gubben', e));
// Ladda bara den valda klassens detaljmodell. Den tidigare figuren finns kvar som reserv.
async function requestSkin(cls) {
  requestedModels.add(cls);
  try {
    const g = await loadModel(cls);
    const model = g.scene.getObjectByName(cls.charAt(0).toUpperCase() + cls.slice(1));
    if (!model || !['LegL','LegR','ArmL','ArmR'].every(id => model.children.some(c => c.userData.joint === id))) return;
    // Låt en del av den bakade färgen synas även i skuggan under fabrikstaket.
    g.scene.traverse((part) => {
      if (!part.isMesh) return;
      part.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.32;');
      };
    });
    classModels.set(cls, model);
    if (skinCls === cls) skinCls = null;
  } catch (e) {
    console.warn('Använder reservmodellen för ' + cls, e);
  }
}
function applySkin(cls) {
  const name = cls.charAt(0).toUpperCase() + cls.slice(1);
  const src = classModels.get(cls) || playersGltf?.scene.getObjectByName(name);
  skinCls = cls;
  if (!src) return;
  const fig = prepare(src.clone(true)); fig.position.set(0, 0, 0); fig.rotation.set(0, 0, 0);
  // Blender lägger till .001, .002 på dubblettnamn (ArmL001 osv.), så leden letas upp bland figurens egna barn
  // lederna har userData.joint (LegL, ArmR …); namnen har suffix (ArmL001) eftersom Blender kräver unika namn
  const n = (k) => fig.children.find((c) => c.userData.joint === k) || fig.children.find((c) => new RegExp(`^${k}(\\d{3})?$`).test(c.name));
  if (!n('LegL') || !n('LegR') || !n('ArmL') || !n('ArmR')) return;
  if (skin3d) body.remove(skin3d);
  for (const c of procParts) c.visible = false;
  body.add(fig); skin3d = fig;
  legL = n('LegL'); legR = n('LegR'); armL = n('ArmL'); armR = n('ArmR');
  setFirstPersonClothes(classModels.has(cls) ? cls : null);
}

// ---------- förstaperson: händer och korg/låda syns nedtill i bild (Otto) ----------
// Gruppen följer kameran. Varorna läggs i korgen/lådan i kamerans koordinater.
const fpG = new THREE.Group(); scene.add(fpG);
const fpArms = new THREE.Group(); fpG.add(fpArms);
const defaultTrim = M(0xf6c418, { emissive: 0x6a5000 });
const workerClothes = [M(0xefb579, { roughness: .91 }), M(0x693015, { roughness: .91 }), M(0x85451f, { roughness: .93 })];
const firstPersonClothes = {
  worker: workerClothes,
  manager: [0xe3eaec, 0x492327, 0xcd7950].map(c => M(c, { roughness: .91 })),
  farmer: [0xb54624, 0x87431b, 0xb26a2a].map(c => M(c, { roughness: .91 })),
};
const setFirstPersonClothes = (cls) => {
  const clothes = firstPersonClothes[cls] || [suit, defaultTrim, skin];
  for (const arm of fpArms.children) arm.children.forEach((piece, i) => { piece.material = clothes[i]; });
};
const FP_HOLD = { x: 0.3, y: -0.3, z: -0.85 }; // korgens mitt framför kameran, nere till höger så att prompten inte skymmer
// två armar från bildens underkant till korgens sidor
for (const [from, to] of [[[-0.05, -0.5, -0.3], [FP_HOLD.x - 0.2, FP_HOLD.y - 0.05, FP_HOLD.z]], [[0.65, -0.5, -0.3], [FP_HOLD.x + 0.2, FP_HOLD.y - 0.05, FP_HOLD.z]]]) {
  const arm = new THREE.Group(); arm.position.set(...from); fpArms.add(arm);
  arm.lookAt(new THREE.Vector3(...to));
  const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  box(0.1, 0.1, len - 0.06, suit, 0, 0, (len - 0.06) / 2, arm); // ärmen
  box(0.11, 0.11, 0.04, defaultTrim, 0, 0, len - 0.1, arm); // reflexband
  box(0.07, 0.1, 0.1, skin, 0, 0.01, len, arm); // handen
}
const fpHolders = [null, holders[1].clone(true), holders[2].clone(true)];
fpHolders.forEach((h, i) => { if (!h) return; h.visible = false; h.position.set(FP_HOLD.x, FP_HOLD.y - (i === 1 ? 0.92 : 0.9) + 0.02, FP_HOLD.z + (i === 1 ? 0.5 : 0.56)); fpG.add(h); });
fpG.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 2; } });
// Rita förgrundens föremål med samma fysiska mått och kameravinkel.
// Ett eget djupfält hindrar väggar från att skära genom händer och låda.
const hands = new THREE.Scene();
hands.environment = scene.environment;
hands.add(new THREE.HemisphereLight(0xfffaf0,0x765034,1.3));
export function renderView(renderer) {
  if (!fpG.visible) { renderer.render(scene,cam); return; }
  const front = [fpG,...session.carry.filter(it=>it.g.visible).map(it=>it.g)];
  hands.add(...front);
  renderer.render(scene,cam);
  renderer.autoClear=false;
  renderer.clearDepth();
  renderer.render(hands,cam);
  renderer.autoClear=true;
  scene.add(...front);
}

function loadSlot(c,lv,i) {
  const H=HOLD[lv];
  if (!lv) return [0,H.y,H.f];
  c=c.slice(0,handCap());
  // Reservera egna rader för stående påsar. Med elva påsar ryms den
  // sista potatisen bredvid den udda påsen längst bak i lådan.
  const bags=c.filter(it=>it.stage===5), food=c.filter(it=>it.stage!==5);
  const bagRows=Math.ceil(bags.length/2), pitch=.088;
  const edge=lv===1 ? .166 : .292;
  if (c[i].stage===5) {
    const j=bags.indexOf(c[i]);
    const front=food.length ? edge : bagRows*pitch/2;
    return [(j%2-.5)*.244, H.y, H.f+front-(Math.floor(j/2)+.5)*pitch];
  }
  if (bags.length===11) return [.122,H.y,H.f-.218];
  const rows=Math.max(1,Math.min(H.rows,Math.floor((2*edge-bagRows*pitch)/H.dz)));
  const j=food.indexOf(c[i]), per=rows*H.cols;
  const x=(j%H.cols-(H.cols-1)/2)*H.dx;
  let y=H.y;
  for(let n=j-per;n>=0;n-=per)
    y += food[n].stage<2 ? .12 : food[n].stage===2 ? .17 : .0935;
  const f=H.f-bagRows*pitch/2+(Math.floor(j/H.cols)%rows-(rows-1)/2)*H.dz;
  return [x,y,f];
}
const tv = new THREE.Vector3();
function layoutFp() {
  const c = session.carry, lv = G.equip.carry;
  fpG.visible = session.mode === 'fp' && c.length > 0 && session.started && !session.panel;
  fpHolders.forEach((h, i) => { if (h) h.visible = i === lv; });
  if (!fpG.visible) return;
  const grip=lv===0 ? (c[0].stage===5?.14:.109) : lv===1?.342:.335;
  fpArms.children.forEach((arm,j)=>{
    arm.position.x=(j ? .65 : -.05)+(j ? 1 : -1)*(grip-.2);
    arm.position.y=lv ? -.47 : -.412;
  });
  fpG.position.copy(cam.position); fpG.quaternion.copy(cam.quaternion); fpG.updateMatrixWorld(true);
  c.forEach((it, i) => {
    if (i >= handCap()) return;
    const [x,y,f]=loadSlot(c,lv,i);
    const base=lv ? y-(lv===1?.92:.9)+.02 : .02;
    tv.set(FP_HOLD.x+x, FP_HOLD.y+base, FP_HOLD.z+HOLD[lv].f-f).applyMatrix4(fpG.matrixWorld);
    it.g.visible = true; it.g.position.copy(tv); it.g.quaternion.copy(cam.quaternion);
  });
}

// Next 24: kryddburken man bär. I tredjeperson i högra handen, i förstaperson nere till vänster i bild.
const tpJar = new THREE.Group(), fpJar = new THREE.Group();
tpJar.position.set(0.37, 0.95, -0.3); body.add(tpJar); scene.add(fpJar);
let jarF = -1;
function layoutJar() {
  const j = jarOf(), f = j ? j.f : -1;
  if (f !== jarF) {
    jarF = f;
    for (const g of [tpJar, fpJar]) { while (g.children.length) g.remove(g.children[0]); if (j) g.add(jarMesh(f)); }
    fpJar.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 2; } });
  }
  const fp = session.mode === 'fp';
  tpJar.visible = !!j && !fp;
  fpJar.visible = !!j && fp && session.started && !session.panel;
  if (fpJar.visible) { fpJar.position.set(-0.32, -0.32, -0.7).applyMatrix4(cam.matrixWorld); fpJar.quaternion.copy(cam.quaternion); }
}

// ---------- titta på det du vill ta (Otto: plocka upp exakt det man tittar på) ----------
const lookRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffd23a, depthTest: false, transparent: true, opacity: 0.9 }));
lookRing.rotation.x = -Math.PI / 2; lookRing.renderOrder = 5; lookRing.visible = false; scene.add(lookRing);
// Otto 2026-12-16: gul cirkel där Q lägger det man bär (stationens bänk eller avlastningsbordet).
// På arbetsytorna visas bara konturen och modellerna framför den skymmer ringen.
const stationPulse = makeAimPulse(), { group: putRing, prCore, prFill, prWave } = stationPulse;
const sliceOutline = new THREE.Mesh(new THREE.RingGeometry(0.129, 0.145, 36), new THREE.MeshBasicMaterial({ color: 0xb9470b, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
sliceOutline.rotation.x = -Math.PI / 2; sliceOutline.renderOrder = 4;
putRing.add(sliceOutline);
putRing.name = "Interaction aim ring"; putRing.visible = false; scene.add(putRing);
// punkten man ska titta på för att använda en station: bordet, packbordet eller lasthyllan
function workPoint(s) {
  if (s.bagShelf || s.pack) return [s.x, s.z];
  const [x, , z] = stationPoint(s, 0, 0, 1.05);
  return [x, z];
}
// tittar spelaren mot bordet? Förstaperson: kamerans riktning, tredjeperson: hållet figuren är vänd åt
function facing(s) {
  const [wx, wz] = workPoint(s);
  let fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  if (session.mode === 'fp') { cam.getWorldDirection(cdir); if (cdir.y > -LOOK_AT.down) return false; fx = cdir.x; fz = cdir.z; }
  const tx = wx - P.x, tz = wz - P.z, n = Math.hypot(fx, fz) * Math.hypot(tx, tz);
  return n > 0 && (fx * tx + fz * tz) / n > Math.cos(LOOK_AT.angle * Math.PI / 180);
}
const cdir = new THREE.Vector3(), tdir = new THREE.Vector3();
function findLook(shelf) {
  let best = null, bs = Infinity;
  if (session.mode === 'fp') { // siktet: minsta vinkeln från kamerans riktning
    cam.getWorldDirection(cdir);
    for (const it of loose) {
      if(it.armFlight)continue;
      const p = it.g.position, d = Math.hypot(p.x - P.x, p.z - P.z);
      if (d > 2.4) continue;
      tdir.set(p.x - cam.position.x, p.y + 0.08 - cam.position.y, p.z - cam.position.z).normalize();
      const a = Math.acos(clamp(cdir.dot(tdir), -1, 1));
      if (a < 0.2 + 0.08 / Math.max(0.5, d) && a < bs) { bs = a; best = it; }
    }
  } else { // tredjeperson: det figuren är vänd mot, nära först
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    for (const it of loose) {
      if(it.armFlight)continue;
      const p = it.g.position, dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
      if (d > 1.8 || d < 0.01) continue;
      const a = Math.acos(clamp((dx * fx + dz * fz) / d, -1, 1));
      if (a > 0.55) continue;
      const sc = a + d * 0.35;
      if (sc < bs) { bs = sc; best = it; }
    }
  }
  const jar = findJar();
  return shelf ? (jar?.rack===shelf.k ? jar : null) : best || jar;
}
// Otto 2026-12-15: kryddburkarna på hyllan väljs som potatisarna. Kamerans siktlinje, närmast linjen vinner (i båda kameralägena).
const jv = new THREE.Vector3();
function findJar() {
  let best = null, bs = 0.19;
  cam.getWorldDirection(cdir);
  for (const sp of jarSpots()) {
    const p = sp.g.position;
    if (!spiceRackReach(rackTargets()[sp.rack],P) || Math.hypot(p.x-P.x,p.z-P.z)>2.5) continue;
    jv.set(p.x - cam.position.x, p.y + 0.08 - cam.position.y, p.z - cam.position.z);
    const along = jv.dot(cdir);
    if (along <= 0) continue;
    const off = Math.sqrt(Math.max(0, jv.lengthSq() - along * along)); // avstånd från siktlinjen i meter
    if (off < bs) { bs = off; best = sp; }
  }
  return best;
}

// Var på golvet man tittar (förstaperson), annars en bit framför figuren. Används när L1 lägger ned.
function aimPoint() {
  const ahead = { x: P.x - Math.sin(P.yaw) * 0.9, z: P.z - Math.cos(P.yaw) * 0.9 };
  if (session.mode !== 'fp') return ahead;
  cam.getWorldDirection(cdir);
  if (cdir.y > -0.05) return ahead;
  const t = (cam.position.y - 0.12) / -cdir.y, x = cam.position.x + cdir.x * t, z = cam.position.z + cdir.z * t;
  const d = Math.hypot(x - P.x, z - P.z);
  return d < 0.45 || d > 2.2 ? ahead : { x, z };
}

// Sikta på en yta i stället för att välja stationens Q baserat på vad som råkar ligga där.
function aimBench(s) {
  const fp = session.mode === 'fp';
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  if (fp) cam.getWorldDirection(cdir);
  let best = null, score = Infinity;
  for (const a of benchAimAreas(s)) {
    const [x, y, z] = a.xyz, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz);
    if (d > 1.95 || d < 0.1) continue;
    if (PLACE.shopDivider && s.k === 6 && (P.z < PLACE.shopDivider.z || P.x < PLACE.shopDivider.left)
      && !(a.part==='in' && G.furniturePositions?.[s.line.stockTable.fixtureId])) continue;
    let off;
    if (fp) {
      if (cdir.y >= -0.07) continue;
      const t = (y - cam.position.y) / cdir.y;
      if (t <= 0) continue;
      const ex = cam.position.x + t * cdir.x - x, ez = cam.position.z + t * cdir.z - z;
      if (Math.abs(ex) > a.w / 2 + 0.12 || Math.abs(ez) > a.d / 2 + 0.11) continue;
      off = Math.hypot(ex, ez);
    } else {
      const along = dx * fx + dz * fz;
      if (along <= 0) continue;
      off = Math.abs(dx * fz - dz * fx);
      const width = s.turn ? Math.abs(fz) * a.w + Math.abs(fx) * a.d : a.w;
      if (off > Math.min(0.4, width / 2 + 0.11)) continue;
      // Brickan under pressen ligger nästan på samma siktlinje i tredjeperson.
      // Luta blicken ned för brickan; annars väljs pressen.
      if (a.part === 'out' && (s.turn ? Math.abs(z - s.z) : Math.abs(x - s.x)) < (s.k === 1 && !s.data.sout ? 0.22 : 0.1)) off += P.pitch < -0.50 ? -0.04 : 0.17;
    }
    const value = off + d * 0.035;
    if (value < score) { score = value; best = { part: a.part, d }; }
  }
  return best;
}

const officeDist = () => officeDistance(P);

let shakerRefillTarget = null;

function updateInventoryTransfer(dt, target, look, can) {
  const p = session.inventoryTransfer;
  if (!p) return;
  const same = p.s === target && (p.part === 'storeReturn' || p.part === session.sliceAim);
  const now = same && inventoryTransferAt(target, p.part);
  if (!can || !keys[p.code] || !now?.count || now.taking !== p.taking || look) {
    session.inventoryTransfer = null; return;
  }
  p.elapsed += dt;
  const step = p.n === 1 ? ITEM_TRANSFER.first : ITEM_TRANSFER.next;
  p.progress = (p.n + Math.min(1, p.elapsed / step)) / p.total;
  if (p.elapsed < step) return;
  p.elapsed -= step;
  const before = carried();
  act('q', { s: target, slicePart: p.part, quiet: true });
  const next = inventoryTransferAt(target, p.part);
  if ((carried() - before) * (p.taking ? 1 : -1) !== 1 || ++p.n >= p.total || !next?.count || next.taking !== p.taking) session.inventoryTransfer = null;
}

function storageInView(s) {
  if (!s?.store) return false;
  if (session.mode === 'fp') {
    cam.getWorldDirection(cdir);
    tdir.set(s.x - cam.position.x, storageHighlightY(s) - cam.position.y, s.z - cam.position.z).normalize();
    return cdir.dot(tdir) > 0.83;
  }
  const dx = s.x - P.x, dz = s.z - P.z;
  return -Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz > Math.hypot(dx, dz) * 0.6;
}
const storageHighlightY = (s) => s.id === 'shelf' ? 0.95 : s.id === 'pallet' ? 0.55 : 0.52;
export function updatePlayer(dt) {
  let mx = 0, mz = 0;
  const can = !session.panel && session.mode !== 'tour';
  if (can) {
    mz = axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']);
    mx = axis(['KeyA'], ['KeyD']);
    if (keys.ArrowLeft) P.yaw += 1.8 * dt;
    if (keys.ArrowRight) P.yaw -= 1.8 * dt;
  }
  let analog = false;
  if (can && !mx && !mz && (pad.mx || pad.mz)) { mx = pad.mx; mz = pad.mz; analog = true; } // vänster spak
  const indoors = P.x >= ROOM_LEFT && P.x <= ROOM_RIGHT && Math.abs(P.z) <= PLACE.d / 2;
  const surface = indoors ? FLOORING[floorLevel(G.flooring)].speed : 1;
  const sp = (keys.ShiftLeft || keys.ShiftRight || pad.run ? 7 : 4.2) * surface;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  const l = analog ? Math.max(1, Math.hypot(mx, mz)) : Math.hypot(mx, mz) || 1, moving = mx || mz; // spaken ger mjuk fart
  const dx = (fx * mz + rx * mx) * sp * dt / l, dz = (fz * mz + rz * mx) * sp * dt / l;
  const old={x:P.x,z:P.z};
  const exploring=NEIGHBORHOOD&&!yardContains(YARD,P.x,P.z)&&!bunkerContains(G,P.x,P.z)&&!inAnnex(P.x,P.z);
  if(exploring){
    NEIGHBORHOOD.move(P,dx,dz);
    // Staket och fabrikens befintliga hinder gäller även från utsidan.
    if(yardContains(YARD,P.x,P.z,1))collide(P,.4);
  } else if (PLACE.shopDivider) {
    moveWithLoad(P, dx, dz, session.carry.length ? G.equip.carry : -1, G.equip.pack, jarOf());
  } else {
    P.x += dx; P.z += dz;
    collide(P, 0.4);
  }

  const outside=NEIGHBORHOOD&&!yardContains(YARD,P.x,P.z)&&!bunkerContains(G,P.x,P.z)&&!inAnnex(P.x,P.z);
  if(outside&&(session.factoryEdit||session.heldStation)){P.x=old.x;P.z=old.z;}
  P.exploring=!!(NEIGHBORHOOD&&!yardContains(YARD,P.x,P.z)&&!bunkerContains(G,P.x,P.z)&&!inAnnex(P.x,P.z));
  const base=P.exploring?NEIGHBORHOOD.height(P):0;
  P.groundY=base;
  if(!P.exploring)P.homeFloor=0;
  NEIGHBORHOOD?.model.updateDoor(dt);
  NEIGHBORHOOD?.model.updateOven(G.homeOven,dt,G.time);
  const cls = myClass();
  if (cls && !requestedModels.has(cls)) requestSkin(cls);
  if (cls && cls !== skinCls && (playersGltf || classModels.has(cls))) applySkin(cls);

  // animation: gång och "stamp" när man arbetar
  P.walk += moving ? dt * sp * 2.2 : 0;
  // Kortare steg och armsving intill fasta föremål.
  const space = PLACE.shopDivider ? clearFraction(P.x, P.z, fx, fz, 0.14) : 1;
  const behind = PLACE.shopDivider && moving ? clearFraction(P.x, P.z, -fx, -fz, 0.14) : 1;
  const sw = moving ? Math.sin(P.walk) * Math.min(0.6, space, behind) : 0;
  P.stamp = Math.max(0, P.stamp - dt);
  const st = P.stamp > 0 ? 1.4 * Math.sin((P.stamp / 0.25) * Math.PI) : 0;
  legL.rotation.x = sw; legR.rotation.x = -sw; armL.rotation.x = Math.min(-sw + st, space * 1.6); armR.rotation.x = Math.min(sw + st, space * 1.6);
  if(P.exploring&&NEIGHBORHOOD.inside(P)){P.jy=0;P.vy=0;}
  P.vy -= JUMP.g * dt; P.jy = Math.max(0, P.jy + P.vy * dt); if (P.jy === 0) P.vy = Math.max(0, P.vy);
  body.position.set(P.x, base+P.jy, P.z); body.rotation.y = P.yaw;
  // det man bär hålls framför spelaren, staplat
  // Otto: korgen eller lådan hålls i händerna med varorna i. Det som inte får plats där ligger i ryggsäcken (syns inte).
  const c = session.carry, lv = G.equip.carry;
  if (PLACE.shopDivider) {
    // De breda arbetshandskarna ska vila på utsidan av korgen och lådan.
    const detailed = classModels.has(skinCls);
    const grip = !c.length ? 0 : detailed
      ? [c[0].stage === 5 ? 0.29 : 0.38, -0.085, -0.041][lv]
      : [0.42, 0.16, 0.055][lv];
    armL.rotation.z = grip; armR.rotation.z = -grip;
    if (c.length) armL.rotation.x = armR.rotation.x = [0.98, 0.90, 0.87][lv];
  } else if (c.length || session.heldStation) { armL.rotation.x = armR.rotation.x = 1.1; } // armarna framåt (kroppens framsida är -z)
  holders.forEach((h, i) => { h.visible = i === lv && c.length > 0; });
  packs.forEach((m, i) => { m.visible = i === (G.equip.pack || 0); });
  const fx2 = -Math.sin(P.yaw), fz2 = -Math.cos(P.yaw), rx2 = Math.cos(P.yaw), rz2 = -Math.sin(P.yaw);
  const fp = session.mode === 'fp';
  c.forEach((it, i) => {
    if (i >= handCap()) { it.g.visible = false; return; } // i ryggsäcken
    if (fp) return; // förstaperson: läggs i korgen i bild efter kameran (layoutFp)
    const [r,y,f]=loadSlot(c,lv,i);
    it.g.visible=true; it.g.rotation.set(0,P.yaw,0);
    it.g.position.set(P.x+fx2*f+rx2*r,y+base+P.jy,P.z+fz2*f+rz2*r);
  });

  if (session.heldStation || (session.factoryEdit && session.factoryEdit!=='furniture')) {
    syncSeasoningHold(null);
    if(shakerRefillTarget){act('stopShakerRefill',{s:shakerRefillTarget});shakerRefillTarget=null;}
    Object.assign(session,{target:null,place:null,look:null,lookAway:null,sliceAim:null,put:null,inventoryTransfer:null});
    lookRing.visible=putRing.visible=sliceOutline.visible=false;
    return;
  }
  if(!session.factoryEdit&&aimedBulk(false)?.node){
    if(shakerRefillTarget){act('stopShakerRefill',{s:shakerRefillTarget});shakerRefillTarget=null;}
    Object.assign(session,{target:null,place:null,look:null,lookAway:null,sliceAim:null,put:null,inventoryTransfer:null});
    lookRing.visible=putRing.visible=sliceOutline.visible=false;return;
  }
  if(P.exploring){
    if(shakerRefillTarget){act('stopShakerRefill',{s:shakerRefillTarget});shakerRefillTarget=null;}
    Object.assign(session,{target:NEIGHBORHOOD.ovenTarget(P)?{homeOven:true}:NEIGHBORHOOD.doorTarget(P)?{homeDoor:true,open:NEIGHBORHOOD.model.doorOpen,...NEIGHBORHOOD.describe?.(P)}:null,place:null,look:null,lookAway:null,sliceAim:null,put:null,inventoryTransfer:null});
    lookRing.visible=putRing.visible=sliceOutline.visible=false;
    return;
  }
  // närmaste station eller kontoret
  let target = null, bd = 2, near = null, nd = 2, slicePick = null;
  if (officeDist() < bd) { bd = officeDist(); target = 'office'; }
  for(const workbench of [prototypeTarget,labTarget].filter(Boolean)){
    const d=Math.hypot(P.x-workbench.sx,P.z-workbench.sz);
    if(d<1.65 && d<bd){
      const vx=workbench.x-P.x,vz=workbench.z-P.z;
      if(fx*vx+fz*vz>Math.hypot(vx,vz)*.50){bd=d;target=workbench;}
      if(d<nd){nd=d;near=workbench;}
    }
  }
  for (const ln of lines) if (ln) for (const s of ln.st.concat([ln.pack, ln.bagShelf]).filter(Boolean)) {
    const d = Math.hypot(P.x - s.sx, P.z - s.sz);
    if (d < nd) { nd = d; near = s; }
    if (aimedBench(s)) {
      const hit = aimBench(s);
      // En träff på själva ytan går före det breda stationssiktet när två bord står nära varandra.
      if (hit && (!slicePick || hit.d < slicePick.d)) slicePick = { s, ...hit };
    } else if (d < bd && facing(s)) { bd = d; target = s; } // Otto: man måste titta mot bordet, inte bara stå i ringen
  }
  let spiceAim = null;
  if(fp)cam.getWorldDirection(cdir);
  for (const u of rackTargets()) {
    const hit=spiceRackAim(u,P,fp?cdir.x:fx,fp?cdir.z:fz,fp?cam.position:null,cdir.y);
    if(hit&&(!spiceAim||hit.along<spiceAim.along))spiceAim={...hit,target:u};
  }
  let storageAim = null;
  for (const u of storeTargets()) {
    const score=storageAimScore(u,P,fx,fz);
    if(score&&(!storageAim||score.fit<storageAim.fit))storageAim={...score,target:u};
  }
  if (storageAim && storageAim.d < bd) { bd = storageAim.d; target = storageAim.target; }
  for (const p of plots) { const d = Math.hypot(P.x - p.sx, P.z - p.sz); if (d < Math.min(bd, 1.6)) { bd = d; target = p; } } // rutor på fältet
  if (slicePick) target = slicePick.s;
  if (spiceAim && (!slicePick || spiceAim.along<=slicePick.d+.15)) target = spiceAim.target;
  const cellar=cellarTarget(G,P);
  if(cellar)target=cellar;
  const admin=cellarAdminTarget(G,P);if(admin&&!cellar)target=admin;
  if(aimedBunker(P))target=aimedBunker(P);
  const post=mailboxAim(P);if(post&&!cellar&&!admin)target=post;
  const trash=trashAim(P);if(trash&&!cellar&&!admin&&!post)target=trash;
  session.sliceAim = target && target === slicePick?.s ? slicePick.part : null;
  updateCellarStations(can&&!session.panel?target:null);
  updateCellarAdmin(can&&!session.panel?target:null);
  const place = target || near; // var man står (tittar man bort räknas det inte som att gå därifrån)
  if (place !== session.place) for (const it of session.carry) it.fresh = false; // går man därifrån kan okontrollerade läggas tillbaka
  session.place = place; session.target = target;
  session.lookAway = !target && near ? near : null; // står vid en station men tittar bort
  if(session.factoryEdit==='furniture'){
    syncSeasoningHold(null);
    if(shakerRefillTarget){act('stopShakerRefill',{s:shakerRefillTarget});shakerRefillTarget=null;}
    Object.assign(session,{target:null,look:null,lookAway:null,sliceAim:null,put:null,inventoryTransfer:null});
    lookRing.visible=putRing.visible=sliceOutline.visible=false;
    return;
  }
  const lk = can && session.started ? findLook(target?.spiceRack?target:null) : null;
  session.look = lk;
  session.aim = aimPoint();
  lookRing.visible = !!lk;
  if (lk && lk.jar) { lookRing.position.set(lk.g.position.x, lk.g.position.y + 0.09, lk.g.position.z); lookRing.lookAt(cam.position); lookRing.scale.setScalar(0.75); } // ring runt burken, vänd mot kameran
  else if (lk) { lookRing.rotation.set(-Math.PI / 2, 0, 0); lookRing.position.set(lk.g.position.x, lk.g.position.y + 0.02, lk.g.position.z); lookRing.scale.setScalar(lk.stage === 5 ? 1.5 : 1); }
  updateInventoryTransfer(dt, target, lk, can && session.started);
  const sliceFocus = !!(session.sliceAim && !lk), sackFocus = !lk && storageInView(target);
  const ps = can && session.started && (target?.mailbox || target?.trash) && !lk ? [target.sx, .018, target.sz] : can && session.started && target && target !== 'office' && !target.mailbox && !target.prototypeBench && !target.seasoningLab && !target.bunker && !target.cellar && !target.backroom
    ? (sliceFocus ? benchAimMarker(target, session.sliceAim) : sackFocus ? [target.x, storageHighlightY(target), target.z] : putSpot(target, lk)) : null;
  sliceOutline.visible = sliceFocus || sackFocus;
  const area = sliceFocus && benchAimAreas(target).find(a=>a.part===session.sliceAim);
  const size = area && ps ? Math.max(.07,Math.min(
    area.w-2*Math.abs(ps[0]-area.xyz[0]),area.d-2*Math.abs(ps[2]-area.xyz[2]))) : .42;
  putRing.scale.setScalar(Math.min(1.3,size*2.7));
  prFill.visible=prWave.visible=!area;
  prCore.material.depthTest=!!area;
  sliceOutline.material.depthTest=!!area;
  for (const m of [prCore, prFill, prWave]) m.material.color.setHex(sliceFocus ? 0xff8a30 : 0xffd23a);
  session.put = ps; putRing.visible = !!ps;
  if (ps) {
    putRing.position.set(ps[0], ps[1] + 0.012, ps[2]);
    animateAimPulse(stationPulse, performance.now() / 1000, !!area);
  }

  syncSeasoningHold(can && aimedWork(session.sliceAim) ? target : null);
  const refilling = keys.KeyE && can && target && isSeasonRefill(session.sliceAim) ? target : null;
  if (shakerRefillTarget && shakerRefillTarget !== refilling) act('stopShakerRefill', { s: shakerRefillTarget });
  shakerRefillTarget = refilling;

  // A farming round is tied to one physical press and plot; release commits it.
  const farming=target?.plot&&keys.KeyE&&can;
  if(activeFarmPress&&(!farming||activeFarmPress.i!==target.i)){
    act('farmFinish',{...activeFarmPress,cancel:!can||!target?.plot||target.i!==activeFarmPress.i});
    activeFarmPress=null;
  }
  if(farming){
    if(!activeFarmPress)activeFarmPress={i:target.i,token:++farmPressSerial};
    act('farm',{...activeFarmPress,dt});
  }
  else if (target && (target.store || target.spiceRack || target.bagShelf || target.mailbox || target.trash || target.prototypeBench || target.seasoningLab || target.bunker || target.cellar || target.backroom)) { /* lagret och lasthyllan: bara Q */ }
  else if (target && target.pack && keys.KeyE && can) { if (!P.stamp) P.stamp = 0.25; act('pack', { line: target.line, dt }); }
  else if (refilling) act('service', { s: refilling, dt, refillTub: refilling.data.sel });
  else if (target && target !== 'office' && keys.KeyE && can && (!aimedBench(target) || aimedWork(session.sliceAim))) {
    if (target.k === 6 && canWork(target)) act('work', { s: target, dt }); // kassaapparaten (Otto 2026-12-16)
    else if (isAuto(target)) { if (!target.broken && !target.data.repairJob) act('service', { s: target, dt }); }
    else if (!timedSeasoning(target) && !(crankTool(target) && canWork(target) && !target.bagRound)) act('work', { s: target, dt }); // handverktyg vevas med E i takt (input.js)
  }
  const pnl = session.panel;
  if (pnl && pnl !== 'office' && Math.hypot(P.x - pnl.sx, P.z - pnl.sz) > 4) closePanel();
  if (pnl === 'office' && officeDist() > 4) closePanel();
}

const tmp = new THREE.Vector3();
// Kamerasväng i tredjeperson (R1 + höger spak, eller C + mus). Läggs ovanpå figurens riktning.
export const orbit = { yaw: 0, pitch: 0, pad: false }; // pad = R1 hålls in
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const shots = [[-3, 2.2, 4, 2.5, 1.8, 5.2], [3, 4, 4.5, -2, 3, 5.4], [-3.5, 1.4, 3.2, 3.5, 1.6, 3.6]];

export function updateCamera(dt) {
  const mode = session.mode;
  if (mode !== 'fp') { fpG.visible = false; layoutJar(); }
  body.visible = mode !== 'fp';
  document.getElementById('cross').style.display = mode === 'fp' && session.started && !session.panel ? 'block' : 'none';
  if (mode === 'fp') {
    // ingen skakning när man arbetar, bara lite gungning när man går (Otto: kameran skakade)
    cam.position.set(P.x, 1.68 + (P.groundY||0)+P.jy + Math.abs(Math.sin(P.walk)) * 0.04, P.z);
    cam.rotation.set(P.pitch, P.yaw, 0);
    cam.updateMatrixWorld(true);
    layoutFp(); layoutJar();
  } else if (mode === 'tp') {
    // släpper man R1 (eller C) glider kameran tillbaka bakom figuren
    if (!(orbit.pad || keys.KeyC)) { const k = 1 - Math.pow(0.02, dt); orbit.yaw += (wrap(orbit.yaw) - orbit.yaw); orbit.yaw -= orbit.yaw * k; orbit.pitch -= orbit.pitch * k; }
    const yaw = P.yaw + orbit.yaw, p = clamp(P.pitch + orbit.pitch, -1.1, 0.5), d = 5.5;
    const dx = -Math.sin(yaw) * Math.cos(p), dy = Math.sin(p), dz = -Math.cos(yaw) * Math.cos(p);
    if(P.exploring&&NEIGHBORHOOD){
      const y=(P.groundY||0)+P.jy,inside=NEIGHBORHOOD.inside(P),dist=inside?2.45:d;
      const vx=-dx*dist,vz=-dz*dist,vy=inside?Math.min(.24,-dy*dist):.8-dy*dist;
      const eye=y+1.65,f=NEIGHBORHOOD.cameraFraction(P,vx,vz,eye,vy);
      cam.position.set(P.x+vx*f,eye+vy*f,P.z+vz*f);
      if(f<.25){body.visible=false;cam.rotation.set(P.pitch,P.yaw,0);}
      else{body.visible=true;cam.lookAt(P.x+dx*.75,y+1.45+dy*.75,P.z+dz*.75);}
      return;
    }
    if(bunkerContains(G,P.x,P.z,.1)){
      tmp.set(clamp(P.x-dx*d,BUNKER.x0+.45,BUNKER.x1-.45),
        clamp(2.4-dy*d,.7,3.04),clamp(P.z-dz*d,BUNKER.z0+.45,BUNKER.z1-.45));
      if(!bunkerContains(G,cam.position.x,cam.position.z,.2))cam.position.copy(tmp);
      else cam.position.lerp(tmp,1-Math.pow(.0005,dt));
      const vx=cam.position.x-P.x,vz=cam.position.z-P.z,vy=cam.position.y-1.67-P.jy;
      const f=clearFraction(P.x,P.z,vx,vz,.15,1.67+P.jy,vy);
      if(f<1)cam.position.set(P.x+vx*f,1.67+P.jy+vy*f,P.z+vz*f);
      body.visible=Math.hypot(vx,vz)*f>.64;
      cam.lookAt(P.x,1.40+P.jy,P.z);
      return;
    }
    const ob=YARD||outdoorBounds(), out=YARD ? outdoorsAt(YARD,P.x,P.z)&&!inAnnex(P.x,P.z) : ob&&P.z>PLACE.d/2; // ute på fältet gäller fältets gränser och ingen takhöjd
    // när kameran svängs mot en vägg kortas avståndet i stället för att kameran trycks in i väggen
    const ab = inAnnex(P.x, P.z) ? annexBox() : null; // Next 24: i förrådsrummet gäller rummets väggar
    const inside = (x, z) => (out ? x > ob.x0 + 0.4 && x < ob.x1 - 0.4 && z > (YARD ? ob.z0+.4 : PLACE.d/2+.5) && z < ob.z1 - 0.4 && (!YARD || (outdoorsAt(YARD,x,z)&&yardContains(YARD,x,z,-.4)))
      : ab ? x > ab.x0 + 0.4 && x < ab.x1 - 0.4 && z > ab.z0 + 0.4 && z < ab.z1 - 0.4
      : x > ROOM_LEFT + 0.4 && x < ROOM_RIGHT - 0.4 && z > -PLACE.d / 2 + 0.4 && z < PLACE.d / 2 - 0.4);
    let dd = d;
    if (Math.abs(orbit.yaw) > 0.05) while (dd > 1.6 && !inside(P.x - dx * dd, P.z - dz * dd)) dd -= 0.2;
    tmp.set(P.x - dx * dd, 2.4 - dy * dd, P.z - dz * dd);
    if (out) { tmp.x = clamp(tmp.x, ob.x0 + 0.4, ob.x1 - 0.4); tmp.z = clamp(tmp.z, YARD ? ob.z0+.4 : PLACE.d/2+.5, ob.z1 - 0.4); tmp.y = clamp(tmp.y, 0.4, 6); }
    else if (ab) { tmp.x = clamp(tmp.x, ab.x0 + 0.4, ab.x1 - 0.4); tmp.z = clamp(tmp.z, ab.z0 + 0.4, ab.z1 - 0.4); tmp.y = clamp(tmp.y, 0.4, 3.8); }
    else { tmp.x = clamp(tmp.x, ROOM_LEFT + 0.4, ROOM_RIGHT - 0.4); tmp.z = clamp(tmp.z, -PLACE.d / 2 + 0.4, PLACE.d / 2 - 0.4); tmp.y = clamp(tmp.y, 0.4, PLACE.wallH - 0.2); }
    if(out&&YARD&&!yardContains(YARD,tmp.x,tmp.z,-.4)){const p=nearestYardPoint(YARD,tmp.x,tmp.z,.4);tmp.x=p.x;tmp.z=p.z;}
    // Lämna plats för lampskärmar och takbjälkar.
    if (PLACE.shopDivider && !out) tmp.y = Math.min(tmp.y, 3.70);
    cam.position.lerp(tmp, 1 - Math.pow(0.0005, dt));
    if (PLACE.shopDivider||G.bulk?.nodes.length) {
      // Kontrollera också den interpolerade vägen när vi byter rum eller svänger snabbt.
      const eye = 1.78 + P.jy, vx = cam.position.x - P.x, vz = cam.position.z - P.z;
      const vy = cam.position.y - eye;
      const f = clearFraction(P.x, P.z, vx, vz, 0.15, eye, vy);
      if (f < 1) cam.position.set(P.x + vx * f, eye + vy * f, P.z + vz * f);
      body.visible = Math.hypot(vx, vz) * f > 0.64;
      // I trånga gångar döljs även det som annars skulle sväva framför en dold figur.
      if (!body.visible) for (const it of session.carry) it.g.visible = false;
    }
    const w = Math.max(0, 1 - Math.abs(orbit.yaw) * 1.5) * 2; // svänger man kameran tittar den på figuren
    cam.lookAt(P.x + dx * w, 1.6 + dy * w, P.z + dz * w);
  } else {
    const tour = session.tour;
    tour.t += dt;
    if (tour.t > 8) { tour.t = 0; tour.i = (tour.i + 1) % 7; }
    const s = lines[0].st[tour.i], k = tour.t / 8, c = shots[tour.i % 3];
    const shot = [c[0] + (c[3] - c[0]) * k, c[1] + (c[4] - c[1]) * k, c[2] + (c[5] - c[2]) * k];
    if (s.k === 6 && PLACE.salesWall) {
      cam.position.set(...shopPoint(s.line, ...shot));
      cam.lookAt(...shopPoint(s.line, 0, 1.35, 0.95));
    } else {
      cam.position.set(...stationPoint(s, ...shot));
      cam.lookAt(...stationPoint(s, 0, 1.8, s.turn ? 1.05 : 0));
    }
    if (PLACE.shopDivider) {
      cam.position.y = Math.min(cam.position.y, 3.70);
      const anchor = s.k === 6 ? shopPoint(s.line, 0, 1.55, 1.46) : stationPoint(s, 0, 1.7, 1.55);
      const vx = cam.position.x - anchor[0], vz = cam.position.z - anchor[2], vy = cam.position.y - anchor[1];
      const f = clearFraction(anchor[0], anchor[2], vx, vz, 0.14, anchor[1], vy);
      if (f < 1) cam.position.set(anchor[0] + vx * f, anchor[1] + vy * f, anchor[2] + vz * f);
      cam.lookAt(...(s.k === 6 ? shopPoint(s.line, 0, 1.25, 1) : stationPoint(s, 0, 1.38, 1.05)));
    }
    document.getElementById('capH').textContent = `${tour.i + 1}. ${s.d.name}`;
    document.getElementById('capP').textContent = s.d.info;
  }
}
