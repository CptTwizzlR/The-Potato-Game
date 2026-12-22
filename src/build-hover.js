import * as THREE from 'three';
import { COL } from './collision.js';
import { furnitureColliders } from './furniture.js';

// Separat träffyta för byggläge. Produktionssiktet för IN, OUT och arbete ändras inte.
export const BUILD_REACH=2.65;
const hitRay=new THREE.Ray(), hitBox=new THREE.Box3(), hitPoint=new THREE.Vector3();
const collisionBoxes=s=>s?.fixtureId?furnitureColliders(s):[s?.col,s?.binCol];
function boundsFrom(c,depth=0,topMargin=0) {
  hitBox.min.set(c[0]-depth,.015,c[2]-depth);
  hitBox.max.set(c[1]+depth,(c.height??5)+topMargin,c[3]+depth);
  return hitBox;
}
export function buildCanReach(s,p) {
  return collisionBoxes(s).some(c=>c&&Math.hypot(
    Math.max(c[0]-p.x,0,p.x-c[1]),Math.max(c[2]-p.z,0,p.z-c[3]))<=BUILD_REACH);
}
export function aimBuildFurniture(player,candidates) {
  const pitch=player.pitch||0,yaw=player.yaw||0, cos=Math.cos(pitch);
  const x=player.x,z=player.z;
  hitRay.origin.set(x,1.68+(player.jy||0),z);
  hitRay.direction.set(-Math.sin(yaw)*cos,Math.sin(pitch),-Math.cos(yaw)*cos);
  // Använd höjden på de faktiska hindren: ett lågt bord skymmer inte en hög hylla bakom.
  let nearestObstacle=5;
  for(const c of COL){
    if(c[0]>x+5||c[1]<x-5||c[2]>z+5||c[3]<z-5)continue;
    if(hitRay.intersectBox(boundsFrom(c),hitPoint)){
      const d=hitPoint.distanceTo(hitRay.origin);
      if(d<nearestObstacle)nearestObstacle=d;
    }
  }
  let best=null, nearest=nearestObstacle+.02;
  for(const s of candidates){
    if(!buildCanReach(s,player))continue;
    for(const c of collisionBoxes(s)){
      if(!c||!hitRay.intersectBox(boundsFrom(c,.055,.065),hitPoint))continue;
      const d=hitPoint.distanceTo(hitRay.origin);
      if(d>.08&&d<nearest){
        // Hela möbeln markeras även om siktet först träffade t.ex. arbetsbänkens sidokorg.
        const dims=collisionBoxes(s).filter(Boolean);
        best={s,d,bounds:[
          Math.min(...dims.map(o=>o[0])),Math.max(...dims.map(o=>o[1])),
          Math.min(...dims.map(o=>o[2])),Math.max(...dims.map(o=>o[3])),
          Math.max(...dims.map(o=>o.height??1.3)),
        ]};
        nearest=d;
      }
    }
  }
  return best;
}
