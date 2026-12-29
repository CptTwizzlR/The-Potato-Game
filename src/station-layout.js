// Planritning för handstationer. Ankaret i sparfilen är bänkens mitt på golvet.
import { PLACE, ROOM_LEFT, ROOM_RIGHT, SHED_EXPANSION, STATION_X } from './config.js';
import { G } from './state.js';
import { COL } from './collision.js';
import { benchLayout, stationBounds } from './station-space.js';

export const roomBounds = [ROOM_LEFT, ROOM_RIGHT, -PLACE.d/2, PLACE.d/2];
const roomId = () => G.premises === SHED_EXPANSION.to ? SHED_EXPANSION.from : G.premises;
export const customPosition = s => {
  const p = s.data.position;
  return !s.data.tier && !G.lines[s.line.i].belt && p?.room === roomId()
    && Number.isFinite(p.x) && Number.isFinite(p.z) && [0,1,2,3].includes(p.facing) ? p : null;
};
export function anchoredPosition(s, p) {
  const {x,z,facing} = p;
  return {x:x-[0,1.09,0,-1.09][facing], z:z-[1.09,0,-1.09,0][facing], facing, turn:!!(facing%2)};
}
export const savePosition = ({x,z,facing}) => ({ x, z, facing, room:roomId() });
export const currentPosition = s => ({ x:s.x+[0,1.09,0,-1.09][s.facing], z:s.z+[1.09,0,-1.09,0][s.facing], facing:s.facing });
export const layoutOrderBlock = () => 'Return the moved stations to their original spots first.';
export function stationMoveBlock(s) {
  if (!s || s.k < 0 || s.k >= 6) return 'This fixture has a fixed position.';
  if (s.data.tier) return 'Only hand stations can be moved.';
  if (G.gridArms?.some(a=>[a.source,a.drop?.kind==='station'&&a.drop].some(p=>p&&!p.machineId&&p.line===s.line.i&&p.k===s.k))) return 'Disconnect the robot arm before moving this station.';
  if (G.lines[s.line.i].belt || G.orders.some(o=>o.line===s.line.i && o.kind==='belt')) return 'This line uses a fixed conveyor.';
  if (G.orders.some(o=>o.kind==='machine' && !o.machineId && o.line===s.line.i)) return 'A machine is on its way.';
  if (s.frying || s.held || s.svc > 0) return 'Finish the current operation before moving this station.';
  return '';
}
const overlap = (a,b,gap=0) => a[0]<b[1]+gap && a[1]>b[0]-gap && a[2]<b[3]+gap && a[3]>b[2]-gap;
const inside = (a,b,gap=0) => a[0]>=b[0]+gap && a[1]<=b[1]-gap && a[2]>=b[2]+gap && a[3]<=b[3]-gap;
function benchRects(s, p, large=false) {
  const rig = {...s,...anchoredPosition(s,p),data:large ? {...s.data,sin:3,sout:3} : s.data};
  const b = benchLayout(rig);
  const a = [stationBounds(rig,b.x,b.z,b.w,b.d)];
  if (!s.k) a.push(stationBounds(rig,-1.34,1.21,.4,.4));
  return a;
}
const access = (s,p) => stationBounds({...s,...anchoredPosition(s,p)},0,2.13,1.06,1.16);
export const layoutFootprints = (s,p) => benchRects(s,p);
export function defaultStationPosition(s) {
  const k = s.k, facing = PLACE.stationTurn?.[k] ? 1 : 0;
  const z = (k>=3 && k<=5 ? PLACE.rearBenchZ : null) ?? PLACE.stationZ?.[k] ?? s.line.z;
  return currentPosition({x:STATION_X[k],z,facing});
}
export function keepClear() {
  const [left,right,z0,z1]=roomBounds, f=left+7;
  const rects = [[f-1.02,f+1.02,z1-1.32,z1]];
  if (PLACE.shopDivider) {
    const d=PLACE.shopDivider;
    rects.push([d.left,d.right,d.z,z1],[d.staffFrom,d.staffTo,d.z-0.95,d.z+0.12]);
  }
  if (PLACE.annexDoor != null) {
    const edge=PLACE.annexWall==='west'?left:right, w=(PLACE.annexDoorW||2.45)/2;
    rects.push([Math.max(left,edge-1.0),Math.min(right,edge+1.0),PLACE.annexDoor-w,PLACE.annexDoor+w]);
  }
  if (PLACE.opening) rects.push([PLACE.opening.x-.65,PLACE.opening.x+.65,-1.05,1.05]);
  if (PLACE.prototypeBenchPos) {
    const [x,z]=PLACE.prototypeBenchPos;
    rects.push([x-1.06,x+1.06,z-.69,z+1.08]);
  }
  return rects;
}
export function layoutObstacles(s) {
  return COL.filter(b=>b!==s.col && b!==s.binCol && overlap(b,roomBounds)).concat(keepClear());
}
export function validateStationMove(s,p,all,player,floor,reset=false,others=[]) {
  const blocked=stationMoveBlock(s);
  if (blocked) return blocked;
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z) || ![0,1,2,3].includes(p.facing)) return 'Choose a spot on the floor plan.';
  const physical=benchRects(s,p), reserve=reset?physical:benchRects(s,p,true), approach=access(s,p);
  if (![...reserve,approach].every(r=>inside(r,roomBounds,0.045))) return 'Keep the bench and working space inside the room.';
  if (layoutObstacles(s).some(b=>[...reserve,approach].some(r=>overlap(r,b,.075)))) return 'Leave space around walls, doors and other fixtures.';
  if (all.some(o=>o!==s && o.k<6 && !o.data.tier
    && reserve.some(r=>overlap(r,access(o,currentPosition(o)),.07)
      || (!reset && benchRects(o,defaultStationPosition(o),true).some(b=>overlap(r,b,.08))))))
    return 'Keep other stations accessible and leave room for their original spots.';
  for (const [x,z,r] of [[player.x,player.z,.46],...others.map(p=>[p.x,p.z,.46]),...floor.map(it=>[it.g.position.x,it.g.position.z,.16])]) {
    if (physical.some(b=>overlap(b,[x-r,x+r,z-r,z+r]))) return 'Clear the player and loose items from that spot first.';
  }
  return '';
}
