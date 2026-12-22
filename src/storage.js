// Fysiskt lager: varje behållare har eget innehåll och ett flyttbart läge.
// Lagerplatsernas stabila index, inte positionen, länkar till G.potatoBins.
import * as THREE from 'three';
import { scene, M, mat, box } from './engine.js';
import { COL } from './collision.js';
import { G, session } from './state.js';
import { STORAGE_UNITS, ROOM_LEFT, PLACE, SHED_EXPANSION, FACTORY_GRID, VARIETIES } from './config.js';
import { binItems } from './potatobins.js';
import { POTATO, potato, skinFor, stockShape } from './potato.js';
import { annexBox, annexUnitSpot } from './storeroom.js';
import { potatoSack } from './inventoryfx.js';
import { roomBounds, keepClear, savePosition } from './station-layout.js';
import { stationPoint, stationBounds } from './station-space.js';

let group = null, insts = {}, spots = [], cols = [], sig = '', carriedIndex = null;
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

const defaultFacing = p => p.front ? 2 : 0;
const roomId = () => G.premises === SHED_EXPANSION.to ? SHED_EXPANSION.from : G.premises;
export const storageCustomPosition = k => {
  const p = G.storagePositions?.[k];
  return p?.room === roomId() && Number.isFinite(p.x) && Number.isFinite(p.z) && [0,1,2,3].includes(p.facing) ? p : null;
};
export function defaultStoragePosition(k) {
  const p = unitPositions()[k];
  return p && {x:p.x,z:p.z,facing:defaultFacing(p)};
}
export const serialiseStoragePosition = savePosition;
export const storageYaw = (u,p) => (p.facing-u.artFacing)*Math.PI/2;
export const storageName = u => u.id === 'sack' ? 'Potato sack' : u.id === 'pallet' ? 'Potato pallet' : 'Potato shelf rack';
export const storageMoveBlock = u => u?.store && G.storage[u.k] === u.id ? '' : 'This container has changed. Pick it up again.';
const dims = (id, w) => PLACE.shopDivider
  ? { sack:[.44,.39], pallet:[.66,.525], shelf:[1.08,.33] }[id] : [w/2,.45];
const rect = (u,p) => stationBounds(p,0,0,u.rx*2,u.rz*2);
const close = (a,b,gap=0) => a[0]<b[1]+gap && a[1]>b[0]-gap && a[2]<b[3]+gap && a[3]>b[2]-gap;
const inside = (a,b) => a[0]>=b[0]+.04 && a[1]<=b[1]-.04 && a[2]>=b[2]+.04 && a[3]<=b[3]-.04;
const snapped = x => Math.abs(x/FACTORY_GRID.cell - Math.round(x/FACTORY_GRID.cell)) < 1e-5;
export function storageMoveCheck(u,p,player,floor,reset=false) {
  const block = storageMoveBlock(u);
  if(block)return block;
  if(!p||![p.x,p.z].every(Number.isFinite)||![0,1,2,3].includes(p.facing)||(!reset&&![p.x,p.z].every(snapped)))
    return 'Choose a spot on the floor grid.';
  const physical = rect(u,p), access = stationBounds(p,0,u.rz+.44,.78,.72);
  const a = G.annex && annexBox(), annex = a && [a.x0,a.x1,a.z0,a.z1];
  if(![roomBounds,annex].some(b=>b&&inside(physical,b)&&inside(access,b)))
    return 'Keep the container and its access space inside.';
  const current = targets[u.k];
  const dock = annex && [a.side>0?a.x0:a.x1-1.10,a.side>0?a.x0+1.10:a.x1,a.door-.76,a.door+.76];
  if(COL.some(b=>b!==current?.col&&(close(physical,b,.045)||close(access,b,.04)))
      || [...keepClear(),...(dock?[dock]:[])].some(b=>close(physical,b,.06)||close(access,b,.04)))
    return 'Leave space around walls, doors and other fixtures.';
  // En flyttad säck får inte blockera åtkomsten till nästa säck eller hylla.
  if(targets.some(t=>t.k!==u.k&&close(physical,stationBounds(t,0,t.rz+.44,.66,.68),.02)))
    return 'Leave space to use nearby storage.';
  const others=session.coopPlacementPlayers?.() || [];
  const around = [[player.x,player.z,.42],...others.map(v=>[v.x,v.z,.42]),
    ...floor.map(it=>[it.g.position.x,it.g.position.z,.15])];
  if(around.some(([x,z,r])=>close(physical,[x-r,x+r,z-r,z+r])))return 'Clear players and loose items from that spot first.';
  return '';
}
// Den vanliga Q-träffen följer behållarens framsida, även efter kvartsvarv.
export function storageAimScore(u,p,fx,fz) {
  if(u.k===carriedIndex)return null;
  const cx=u.x-p.x, cz=u.z-p.z, ahead=fx*cx+fz*cz;
  const nx=(u.sx-u.x)/1.15,nz=(u.sz-u.z)/1.15;
  const cross=Math.abs(cx*nz-cz*nx), depth=(p.x-u.sx)*nx+(p.z-u.sz)*nz;
  const d=Math.hypot(Math.max(0,cross-u.w/2),depth);
  const directional=PLACE.shopDivider||!!storageCustomPosition(u.k);
  const lateral=Math.abs(fx*cz-fz*cx);
  if(d>=1.2||directional&&(ahead<=0||cx*nx+cz*nz>=0||lateral>u.w/2+.14))return null;
  return {d,fit:directional?lateral/Math.max(.35,ahead):d};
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

function storeCollider(u, active) {
  const i=COL.indexOf(u.col);
  if(active&&i<0)COL.push(u.col);
  else if(!active&&i>=0)COL.splice(i,1);
}
function placeUnit(u,p) {
  const [sx,,sz]=stationPoint(p,0,0,1.15);
  Object.assign(u,{x:p.x,z:p.z,facing:p.facing,sx,sz});
  u.g.position.set(p.x,0,p.z);u.g.rotation.y=storageYaw(u,p);
  Object.assign(u.col,rect(u,p));
  u.g.visible=u.k!==carriedIndex;
  storeCollider(u,u.g.visible);
  const facing=(p.facing-u.artFacing+4)%4;
  spots[u.k]=u.localSpots.map(sp=>stationPoint({...p,facing},...sp));
}
export function setStorageCarried(index,active) {
  carriedIndex=active ? index : null;
  for(const u of targets){u.g.visible=u.k!==carriedIndex;storeCollider(u,u.g.visible);}
  updateStorage();
}
// Samma modeller och kolliderare används vid flytt, även hos co-op-gäster.
export function applyStoragePositions() {
  if(!group||G.storage.length!==targets.length||targets.some(u=>u.id!==G.storage[u.k]))return buildStorage();
  const defaults=unitPositions();
  targets.forEach((u,k)=>{
    const p=defaults[k];
    placeUnit(u,storageCustomPosition(k)||{x:p.x,z:p.z,facing:defaultFacing(p)});
  });
  sig='';updateStorage();
}
export function buildStorage() {
  if (group) scene.remove(group);
  for (const c of cols) { const i = COL.indexOf(c); if (i >= 0) COL.splice(i, 1); }
  cols = []; spots = []; sig = '';
  group = new THREE.Group(); scene.add(group);
  const pos = unitPositions();
  targets.length = 0;
  G.storage.forEach((id, k) => {
    const p = pos[k], w = PLACE.shopDivider ? physicalWidth(id) : STORAGE_UNITS[id].w;
    const g=buildUnit(id,p);
    g.name=`Potato storage ${k + 1}`;
    const [rx,rz]=dims(id,w), col=[0,0,0,0];
    col.height=id==='shelf'?2.1:.8;
    const u={store:true,k,id,w,rx,rz,col,g,artFacing:defaultFacing(p),localSpots:unitSpots(id)};
    targets.push(u);cols.push(col);
    placeUnit(u,storageCustomPosition(k)||{x:p.x,z:p.z,facing:u.artFacing});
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
  const bins = G.storage.map((_, k) => k===carriedIndex?[]:binItems(G, k).slice(0, spots[k].length).map((it) => it.v));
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
