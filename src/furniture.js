// Flyttbara möbler har stabila ID:n. Varor och animationer behåller samma objekt vid en flytt.
import { COL } from './collision.js';
import { G, session } from './state.js';
import { FACTORY_GRID } from './config.js';
import { keepClear, roomBounds, savePosition, currentPosition, layoutFootprints } from './station-layout.js';
import { stationBounds, stationPoint } from './station-space.js';
import { annexBox } from './storeroom.js';

export const furnitureTargets = [];
export const furnitureYaw = (_f,p) => p.facing * Math.PI / 2;
export const serialiseFurniturePosition = savePosition;
const valid = p => !!p && [p.x,p.z].every(Number.isFinite) && [0,1,2,3].includes(p.facing);
export function furnitureCustomPosition(f) {
  const p = G.furniturePositions?.[f.fixtureId];
  return valid(p) && p.room === savePosition(p).room ? p : null;
}
export const defaultFurniturePosition = f => ({...f.home});
export const furnitureMoveBlock = f => f?.fixtureId && furnitureTargets.includes(f) ? '' : 'This fixture has a fixed position.';
export const furnitureBounds = (f,p=f) => stationBounds(p,0,0,f.width,f.depth);
const access = (f,p=f) => stationBounds(p,0,f.reach,.80,.72);
const overlap = (a,b,gap=0) => a[0]<b[1]+gap && a[1]>b[0]-gap && a[2]<b[3]+gap && a[3]>b[2]-gap;
const inside = (a,b,g=.04) => a[0]>=b[0]+g && a[1]<=b[1]-g && a[2]>=b[2]+g && a[3]<=b[3]-g;
const snapped = x => Math.abs(x/FACTORY_GRID.cell - Math.round(x/FACTORY_GRID.cell)) < 1e-5;

export function validateFurnitureMove(f,p,player,floor,stations,stores,reset=false,movePlayers=[]) {
  const blocked=furnitureMoveBlock(f);
  if(blocked)return blocked;
  if(!valid(p)||(!reset&&![p.x,p.z].every(snapped)))return 'Choose a spot on the floor grid.';
  const physical=furnitureBounds(f,p), approach=access(f,p);
  const a=G.annex && annexBox();
  const annex=a && [a.x0,a.x1,a.z0,a.z1];
  if(![roomBounds,annex].some(b=>b&&inside(physical,b)&&inside(approach,b)))
    return 'Keep the furniture and its working space inside.';
  const annexDoor=annex && [a.side>0?a.x0:a.x1-1.10,a.side>0?a.x0+1.10:a.x1,a.door-.76,a.door+.76];
  const reserved=[...keepClear(),...(annexDoor?[annexDoor]:[])];
  // Påfyllningsbordets gamla plats är intill den fasta butiken. Ge bara normala nya placeringar
  // tillgång till arbetsgången; en återställning får använda det redan reserverade originalet.
  const legacyStockHome=reset && f.stockTable;
  if (COL.some(b=>b!==f.col && !(legacyStockHome && b===f.line.shopDisplayCol)
      && (overlap(physical,b,reset?0:.045)||overlap(approach,b,reset?0:.04)))
      || (!legacyStockHome && reserved.some(b=>overlap(physical,b,.05)||overlap(approach,b,.04))))
    return 'Leave space around walls, doors and other fixtures.';
  if(furnitureTargets.some(o=>o!==f&&(!o.carried||o!==session.heldStation)
      && (overlap(physical,access(o),.03)||(!reset&&overlap(physical,furnitureBounds(o,o.home),.05))))
    ||stores.some(s=>overlap(physical,stationBounds(s,0,s.rz+.44,.66,.68),.02))
    ||stations.some(s=>s.k<6&&!s.data.tier&&(
      overlap(physical,stationBounds(s,0,2.13,1.06,1.16),.05)
      || (!reset && layoutFootprints(s,currentPosition(s)).some(b=>overlap(approach,b,.05))))))
    return 'Leave space to use nearby stations and storage.';
  const around=[[player.x,player.z,.42],...movePlayers.map(p=>[p.x,p.z,.42]),
    ...floor.map(it=>[it.g.position.x,it.g.position.z,.15])];
  if(around.some(([x,z,r])=>overlap(physical,[x-r,x+r,z-r,z+r])))return 'Clear players and loose items from that spot first.';
  return '';
}

function syncCarried(f) {
  f.group.visible=!f.carried;
  const i=COL.indexOf(f.col);
  if(f.carried&&i>=0)COL.splice(i,1);
  if(!f.carried&&i<0)COL.push(f.col);
  if(f.bagShelf)for(const it of f.line.shelfItems||[])it.g.visible=!f.carried;
}
export function setFurnitureCarried(f,active) {
  if(furnitureMoveBlock(f))return;
  f.carried=!!active;
  syncCarried(f);
}
export function placeFurniture(f,p=furnitureCustomPosition(f)||f.home) {
  if(f.x===p.x && f.z===p.z && f.facing===p.facing)return false;
  const [sx,,sz]=stationPoint(p,0,0,f.reach), yaw=furnitureYaw(f,p);
  Object.assign(f,{x:p.x,z:p.z,facing:p.facing,yaw,sx,sz});
  f.group.position.set(p.x,0,p.z-f.line.z); f.group.rotation.y=yaw;
  f.col.splice(0,4,...furnitureBounds(f));
  syncCarried(f);
  return true;
}
export function mountFurniture(line,f) {
  const col=[0,0,0,0]; col.height=f.height;
  Object.assign(f,{line,g:f.group,col,collider:col,carried:false});
  f.group.name=f.name; line.g.add(f.group);
  furnitureTargets.push(f);
  placeFurniture(f);
  return f;
}
export function applyFurniturePositions() {
  return furnitureTargets.filter(f=>placeFurniture(f));
}
