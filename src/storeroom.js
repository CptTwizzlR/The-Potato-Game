// Next 24: kryddlager och förrådsrum (Otto 2026-12-14).
// Kryddan står som burkar i smakens färg på kryddhyllor, och ett förrådsrum bakom en dörr i högra gaveln
// ger plats för mer potatisförvaring och fler kryddhyllor. Bara utseende och mål för spelaren.
// Vad man äger (G.spiceRacks, G.annex) och hur mycket krydda man har (G.stock.spice) ändras i logic.js.
import * as THREE from 'three';
import { scene, renderer, M, mat, box, cyl, ctex } from './engine.js';
import { COL } from './collision.js';
import { mountFurniture, placeFurniture, unmountFurniture } from './furniture.js';
import { stationPoint } from './station-space.js';
import { mountFixturePlaque } from './station-sign.js';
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
// Hyllans öppna framsida är lokal -z; sikt och räckvidd följer alla fyra vridningar.
const front = -.16;
function rackAxes(r,x,z) {
  switch(r.facing) {
    case 1:return [-z,x];
    case 2:return [-x,-z];
    case 3:return [z,-x];
    default:return [x,z];
  }
}
export function spiceRackReach(r,p) {
  if(!r?.spiceRack || r.carried)return false;
  const [x,z]=rackAxes(r,p.x-r.x,p.z-r.z);
  return z<=.04 && Math.hypot(Math.max(0,Math.abs(x)-r.w/2),z-front)<=2.45;
}
// Hela öppningen går att sikta på, inte bara den lilla burken.
export function spiceRackAim(r,p,fx,fz,eye=null,fy=0) {
  if(!spiceRackReach(r,p))return null;
  const [dx,dz]=rackAxes(r,fx,fz);
  if(dz<.12)return null;
  const [ox,oz]=rackAxes(r,(eye?.x ?? p.x)-r.x,(eye?.z ?? p.z)-r.z);
  const along=(front-oz)/dz;
  if(along<=0)return null;
  const off=Math.abs(ox+dx*along), y=eye && eye.y+fy*along;
  return off<=r.w/2+.24 && (!eye || (y>=.18 && y<=2.16)) ? {along,off} : null;
}
let spots = [], sig = '', rebuildPending = false;
// Värden synkar smaken per plats. Flytt ändrar inte burkens platsnummer eller lagersaldot.
let slotF = [], takeHint = -1;
const shown = [];
export const jarSpots = () => shown;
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
function updateJarTargets(r) {
  for(const j of r.shown || [])j.g.position.set(...stationPoint(r,...spots[j.i].local));
}

function buildRack(id, home, k) {
  const r = SPICE_RACKS[id], w = r.w, ys = SHELF_Y[id] || SHELF_Y.rack, top = ys.at(-1) + .35;
  const g = new THREE.Group(), mats=[];
  const own = (color,p) => {const m=M(color,p);mats.push(m);return m;};
  const frame = id === 'small' ? mat.wood : own(0x8a3a2a,{roughness:.7,metalness:.2});
  for (const x of [-w / 2 + .03, w / 2 - .03]) box(.05,top,.3,frame,x,top/2,0,g);
  box(w,top,.02,own(0x6b4a2a,{roughness:1}),0,top/2,.14,g);
  for (const y of ys) box(w,.03,.3,mat.wood,0,y-.015,0,g);
  mountFixturePlaque(g,'Spices',{y:top+.14,z:-.165,yaw:Math.PI,width:Math.min(w,.90)});
  const per=Math.ceil(r.jars/ys.length), step=(w-.14)/per;
  const local=Array.from({length:r.jars},(_,i)=>[-w/2+.07+step*(i%per+.5),ys[Math.floor(i/per)],-.02]);

  const jars = new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.055,.15,12),own(0xffffff,{roughness:.35,metalness:.05}),r.jars);
  const lids = new THREE.InstancedMesh(new THREE.CylinderGeometry(.058,.058,.035,12),own(0x2a2a2a,{roughness:.6,metalness:.4}),r.jars);
  jars.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(r.jars*3),3);
  jars.castShadow = true; jars.count = lids.count = 0;
  // Burkar och lock har sin plats i den flyttade möbeln, precis som skylt och hyllplan.
  // Three r128 beräknar inte boxen över alla instanser; gruppen är liten och ritas alltid.
  jars.frustumCulled=lids.frustumCulled=false;
  g.add(jars,lids);
  return mountFurniture(null,{fixtureId:`spice-rack-${k}`,name:`${r.n} ${k+1}`,parent:scene,spiceRack:true,k,id,
    group:g,home,reach:-1,w,width:w,depth:.40,height:top+.27,local,jars,lids,mats,shown:[],
    onTransform:updateJarTargets});
}

function removeRack(r) {
  if(!unmountFurniture(r))return;
  r.group.traverse(o=>o.geometry?.dispose());
  for(const m of r.mats)m.dispose();
}

// Köp och leveranser behåller ID:n och burkplatser för hyllor som redan står där.
export function buildSpiceRacks() {
  if(targets.some(r=>r.carried)){rebuildPending=true;return;}
  rebuildPending=false;
  const oldSlots=new Map(spots.map((s,i)=>[`${s.rack.k}:${s.index}`,slotF[i]]));
  const pos=rackPositions(), old=targets.splice(0);
  G.spiceRacks.forEach((id,k)=>{
    const home={...pos[k],facing:0}, r=old[k];
    if(r?.id===id){
      r.home=home;placeFurniture(r);targets.push(r);
    }else{
      if(r)removeRack(r);
      targets.push(buildRack(id,home,k));
    }
  });
  for (const r of old.slice(targets.length))removeRack(r);
  spots=targets.flatMap(rack=>rack.local.map((local,index)=>({rack,local,index})));
  slotF=spots.map(s=>oldSlots.get(`${s.rack.k}:${s.index}`) ?? -1);
  takeHint=-1; sig='';
  updateSpiceRacks();
}

// En burk per påbörjad SPICE_JAR portioner. Burkar som redan står kvar flyttas inte: en tagen burk lämnar en lucka,
// och nya burkar ställs på första lediga plats.
const m4 = new THREE.Matrix4(), col = new THREE.Color();
export function updateSpiceRacks() {
  if(rebuildPending && !targets.some(r=>r.carried)){buildSpiceRacks();return;}
  if(!targets.length)return;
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
  shown.length=0;
  for(const r of targets){r.shown.length=0;r.jars.count=r.lids.count=0;}
  slotF.forEach((f,i)=>{
    if(f<0)return;
    const {rack:r,local:[x,y,z]}=spots[i], n=r.jars.count++;
    r.lids.count++;
    col.set(FLAVORS[f].c);
    m4.makeTranslation(x,y+.075,z);r.jars.setMatrixAt(n,m4);r.jars.setColorAt(n,col);
    m4.makeTranslation(x,y+.165,z);r.lids.setMatrixAt(n,m4);
    const j={jar:true,i,f,rack:r.k,g:{position:new THREE.Vector3()}};
    shown.push(j);r.shown.push(j);
  });
  for(const r of targets){
    updateJarTargets(r);
    r.jars.instanceMatrix.needsUpdate=r.lids.instanceMatrix.needsUpdate=true;
    if(r.jars.instanceColor)r.jars.instanceColor.needsUpdate=true;
  }
}

// Aggregate stock is authoritative for servings; the host also chooses the actual visible jar slots.
export function spiceRackLayout() {
  updateSpiceRacks();
  return [...slotF];
}
export function applySpiceRackLayout(layout) {
  if (!targets.length || !Array.isArray(layout) || layout.length !== slotF.length ||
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
