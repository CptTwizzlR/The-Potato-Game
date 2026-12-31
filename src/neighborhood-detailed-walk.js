import {createNavigation,EYE} from './neighborhood-homes-navigation.js';
import {createOfficeNavigation} from './neighborhood-office-walk.js';
import {createHotelNavigation} from './neighborhood-hotel-walk.js';
import {footprint,DETAILED_BUILDINGS} from './neighborhood-layout.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const hit=(boxes,x,z,r=.20)=>boxes.some(b=>Math.hypot(x-clamp(x,b.x0,b.x1),z-clamp(z,b.z0,b.z1))<r-1e-6);
const inRect=(r,x,z,m=0)=>x>r.x0-m&&x<r.x1+m&&z>r.z0-m&&z<r.z1+m;
export function addDetailedWalk(base,life,terrain,entries){
 const list=entries.map(e=>{let shape=DETAILED_BUILDINGS[e.b.id];let n=e.hotel?createHotelNavigation(e.model):e.office?createOfficeNavigation(e.model):createNavigation(e.model);return {...e,shape,n,box:footprint(e.b)};});
 const blockers=[...life.boundaries.map(footprint),...life.objects.filter(o=>['tree','car','crate','bench','hedge'].includes(o.type)).map(o=>footprint(o.type==='tree'?{...o,w:.28,d:.28}:o))];
 let active=null,target=null;
 const near=(p,m=.65)=>{if(active?.b.id==='robotics-lab'&&(active.n.floor<0||active.n.flight!==null)&&inRect({x0:active.origin.x,x1:active.origin.x+22,z0:active.origin.z,z1:active.origin.z+19},p.x,p.z,m))return active;return list.find(e=>inRect(e.box,p.x,p.z,m));};
 const local=(e,p)=>({x:p.x-e.origin.x,z:p.z-e.origin.z});
 const indoors=(e,p)=>{let a=local(e,p);if(e.hotel||e.office)return e.n.insideAt(a.x,a.z);return e.model.regions.some(r=>inRect(r,a.x,a.z));};
 function sync(e,p){let a=local(e,p);if(active!==e||Math.hypot(e.n.x-a.x,e.n.z-a.z)>.10){e.n.at(a.x,a.z,0);p.homeFloor=0;}active=e;}
 function move(p,dx,dz){let steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));for(let i=0;i<steps;i++){
   let u=dx/steps,v=dz/steps,e=near(p)||near({x:p.x+u,z:p.z+v});
   if(!e){active=null;base.move(p,u,v);continue;}
   sync(e,p);
   // Utanför husen gäller fortfarande staket och parkerade volymer.
   for(let axis of ['x','z']){let X=p.x+(axis==='x'?u:0),Z=p.z+(axis==='z'?v:0),nx=X-e.origin.x,nz=Z-e.origin.z;if(e.n.floor===0&&!indoors(e,p)&&hit(blockers,X,Z,.22))continue;
    if(base.within(X,Z)&&e.n.tryMove(nx,nz)){p.x=e.origin.x+e.n.x;p.z=e.origin.z+e.n.z;}}
   p.homeFloor=e.n.floor;
  }}
 function height(p){let e=near(p);if(!e)return base.height(p);sync(e,p);if(indoors(e,p)||e.n.floor>0||((e.hotel||e.office)?e.n.flight!==null:e.n.flight))return e.origin.y+e.n.y-EYE;
  if(e.n.y>EYE+.001)return e.origin.y+e.n.y-EYE;return terrain.sample(p.x,p.z);}
 function describe(p){
  let e=near(p);if(!e)return null;sync(e,p);let a=e.n.action(p);
  if(!a)return null;
  if(a.d){let dx=e.origin.x+a.d.x-p.x,dz=e.origin.z+a.d.z-p.z,dist=Math.hypot(dx,dz);if(dist>.5&&(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)<dist*.22)return null;}
  return a;
 }
 return {...base,details:list,near:p=>!!near(p)||base.near(p),inside:p=>{let e=near(p);return e?indoors(e,p):base.inside(p);},move,height,
  ovenTarget:p=>near(p)?false:base.ovenTarget(p),
  doorTarget(p){let e=near(p);if(!e){target=null;for(const h of list){if(h.hotel)h.model.setDrawerFocus(null);else h.model.furniture?.focus(null);}return base.doorTarget(p);}target=describe(p);base.model.furniture?.focus(null);for(const h of list){if(h.hotel)h.model.setDrawerFocus(h===e&&(target?.drawer||target?.wardrobe)?target.d:null);else h.model.furniture?.focus(h===e&&target?.furniture?target.d:null);}return !!target;},
  describe(p){let a=describe(p);return a?{name:a.label,prompt:a.prompt}:base.describe?.(p)||{};},
  toggle(p){let e=near(p);if(!e)return base.toggle(p);sync(e,p);const a=describe(p);if(!a)return false;return !!e.n.interact(p);},
  cycleLift(p){let e=near(p);if(!e?.hotel&&!e?.office)return false;sync(e,p);return e.n.cycleLift();},
  cameraFraction(p,dx,dz,eye,dy){let e=near(p);if(!e)return base.cameraFraction(p,dx,dz,eye,dy);let a=local(e,p),inside=indoors(e,p);
   for(let t=.035;t<=1;t+=.035){let X=p.x+dx*t,Z=p.z+dz*t,Y=eye+dy*t,x=X-e.origin.x,z=Z-e.origin.z;const entering=indoors(e,{x:X,z:Z});
    if(inside&&(!entering||e.n.occupied(e.n.floor,x,z)||Y>e.origin.y+(e.hotel?2.66+e.n.floor*2.86:e.model.ground+(e.n.floor+1)*e.model.s.story)))return Math.max(0,t-.035);
    if(!inside&&(entering||hit(blockers,X,Z,.15)||Y<terrain.sample(X,Z)+.2))return Math.max(0,t-.035);}
   return 1;},
  model:{...base.model,get doorOpen(){return target?!!target.open:base.model.doorOpen;},updateDoor(dt){base.model.updateDoor(dt);for(let e of list)if(e.hotel){e.n.update(dt);e.model.setInteriorLighting?.(active===e?e.n.floor:-1,e.n.x,e.n.z);}else if(e.office){e.n.update(dt);e.model.setInteriorLighting?.(active===e?e.n.floor:e.model.minFloor===-1?null:-1,e.n.x,e.n.z);}else e.model.furniture?.update(dt);
    // Vindsplanet behöver hela väggar invändigt. Taket återställs utomhus.
    for(let e of list)if(e.hotel){let attic=active===e&&e.n.floor===2;if(e.attic!==attic){e.attic=attic;e.model.setView(attic?'walk':'world',2);e.model.grounds.visible=true;}}}}
 };
}
