import { PLACE, ROOM_LEFT, ROOM_RIGHT } from './config.js';
export const roomBounds=[ROOM_LEFT,ROOM_RIGHT,-PLACE.d/2,PLACE.d/2];
export function keepClear(){
  const [left,right,,front]=roomBounds, door=left+7;
  const clear=[[door-1.05,door+1.05,front-1.35,front]];
  if(PLACE.shopDivider){
    const d=PLACE.shopDivider;
    clear.push([d.left,d.right,d.z,front],[d.staffFrom,d.staffTo,d.z-.95,d.z+.12]);
  }
  if(PLACE.annexDoor!=null){
    const edge=PLACE.annexWall==='west'?left:right, w=(PLACE.annexDoorW||2.45)/2;
    clear.push([Math.max(left,edge-1),Math.min(right,edge+1),PLACE.annexDoor-w,PLACE.annexDoor+w]);
  }
  if(PLACE.opening)clear.push([PLACE.opening.x-.65,PLACE.opening.x+.65,-1.05,1.05]);
  return clear;
}
