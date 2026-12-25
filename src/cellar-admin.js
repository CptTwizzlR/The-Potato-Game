// The basement administrative area is separate from product processing.
// All data is fictional game UI; no surface computer or research state is reused.
import { cellarActive, CELLAR_STATIONS } from './cellar-rules.js';
import { bunkerContains } from './rumour-rules.js';

export const CELLAR_ADMIN_STATIONS = Object.freeze([
  Object.freeze({id:'bench',name:'Backroom Bench',x:77.55,z:2.99,yaw:Math.PI}),
  Object.freeze({id:'computer',name:'Backroom Computer',x:80.15,z:2.99,yaw:Math.PI}),
]);
export const adminTabs = id => id==='bench'
  ? [['skills','Skills'],['research','Research']]
  : id==='computer' ? [['market','Black Market'],['orders','Orders']] : [];
export const adminGroups = () => CELLAR_STATIONS.map(s=>s.name);

export function cellarAdminTarget(g,p) {
  if(!cellarActive(g)||!p||!bunkerContains(g,p.x,p.z,.01)) return null;
  let best=null,rank=Infinity;
  for(const s of CELLAR_ADMIN_STATIONS){
    const x=s.x+Math.sin(s.yaw)*.50,z=s.z+Math.cos(s.yaw)*.50;
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    if(d>2.2||d<.1||Math.sin(s.yaw)*dx+Math.cos(s.yaw)*dz>=0)continue;
    const ahead=-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz;
    const miss=Math.abs(Math.cos(p.yaw)*dx-Math.sin(p.yaw)*dz);
    if(ahead<.12||miss>Math.min(.62,ahead*.48))continue;
    const score=miss+d*.045;
    if(score<rank){rank=score;best={backroom:s.id,name:s.name,x,y:1.04,z,sx:x,sz:z};}
  }
  return best;
}
export function cellarAdminVisible(g,p) {
  return cellarActive(g)&&!!p&&bunkerContains(g,p.x,p.z,.01);
}
