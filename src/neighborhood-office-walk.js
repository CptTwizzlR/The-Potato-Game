import {villaFurnitureTarget} from './neighborhood-home4-finish.js';

const EYE=1.64,R=.16;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const inside=(r,x,z,m=0)=>x>r.x0-m&&x<r.x1+m&&z>r.z0-m&&z<r.z1+m;
// Lokala, fysiska trappor med två lopp och en mellanlandning; hissens
// dörrar och kabin delar samma tillstånd som kollisionen.
export function createOfficeNavigation(model){
 const {s,S,L,levels}=model,top=levels.length-1,bottom=model.minFloor??0,ground=model.ground;
 let x=s.doorX,z=s.sign===1?s.d+.65:-.65,y=EYE,floor=0,flight=null,selected=1;
 const lift=L?{floor:0,target:0,phase:'closed',amount:0,y:ground,passenger:false}:null;
 const dockOpen=()=>lift&&lift.floor===floor&&lift.phase==='open'&&lift.amount>.97;
 const insideAt=(X,Z,f=floor)=>model.insideAt?model.insideAt(X,Z,f):X>s.wall&&X<s.w-s.wall&&Z>s.wall&&Z<s.d-s.wall;
 const insideLift=(X=x,Z=z)=>L&&X>L.x0+.18&&X<L.x1-.18&&Z>L.z0+.12&&Z<L.z1-.18;
 const atLift=()=>L&&x>L.x0+.05&&x<L.x1-.05&&z>L.z0-1.10&&z<L.z0+.14&&flight===null;
 function occupied(f,X,Z){
  if(!levels[f])return true;
  if(f!==0&&!insideAt(X,Z,f))return true;
  if(X<-.95||X>s.w+.95||Z<-1.15||Z>s.d+1.15)return true;
  if(levels[f].colliders.some(r=>inside(r,X,Z,R)))return true;
  if(L&&inside(L,X,Z,R)){
    if(!dockOpen()||f!==lift.floor)return true;
    if(Z<L.z0+.12&&(X<L.doorA+.15||X>L.doorB-.15))return true;
    if(X<L.x0+.15||X>L.x1-.15||Z>L.z1-.14)return true;
  }
  return levels[f].doors.some(d=>!d.open&&(d.axis==='x'?X>d.a-R&&X<d.q+R&&Math.abs(Z-d.fixed)<.065+R:Z>d.a-R&&Z<d.q+R&&Math.abs(X-d.fixed)<.065+R));
 }
 const stairZ=Z=>S.mirrorZ?S.z0+S.z2-Z:Z;
 const onStair=(X,Z)=>X>S.x0-R&&X<S.x1+R&&stairZ(Z)>S.z0-R&&stairZ(Z)<S.z2;
 const allowed=(X,Z)=>X>S.x0+R&&X<S.x1-R&&stairZ(Z)>S.z0+R&&(stairZ(Z)<=S.z1-R||X<S.split-R||X>S.split+R);
 function surface(X,Z){return floor!==0||insideAt(X,Z)?ground+floor*s.story:0;}
 function tryMove(X,Z){
  if(lift?.passenger&&lift.phase!=='open')return false;
  if(flight!==null){
   if(stairZ(Z)>=S.z2){const dest=X<S.split?flight:flight+1;if(occupied(dest,X,Z))return false;floor=dest;flight=null;}
   else if(!allowed(X,Z))return false;
  }else if(onStair(X,Z)){
   if(!(stairZ(z)>=S.z2&&allowed(X,Z)&&(X<S.split?floor<top:floor>bottom)))return false;
   flight=X<S.split?floor:floor-1;
  }
  if(flight===null&&occupied(floor,X,Z))return false;
  x=X;z=Z;
  if(flight!==null){const t=clamp((S.z2-stairZ(z))/(S.z2-S.z1),0,1);y=ground+(flight+(stairZ(z)<=S.z1?.5:x<S.split?t/2:1-t/2))*s.story+EYE;}
  else y=surface(x,z)+EYE;
  return true;
 }
 function move(dx,dz){const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));for(let i=0;i<n;i++){tryMove(x+dx/n,z);tryMove(x,z+dz/n);}}
 function at(X,Z,f=0){x=X;z=Z;floor=f;flight=null;y=surface(x,z)+EYE;}
 function nearest(aim){return flight!==null?null:levels[floor].doors.map(d=>({d,dist:Math.hypot(d.x-x,d.z-z)})).filter(a=>a.dist<1.38&&(!aim||!Number.isFinite(aim.yaw)||a.dist<.48||-Math.sin(aim.yaw)*(a.d.x-x)-Math.cos(aim.yaw)*(a.d.z-z)>a.dist*.22)).sort((a,b)=>a.dist-b.dist)[0]?.d||null;}
 const nextFloor=f=>f>=top?bottom:f+1;
 function cycleLift(){if(!insideLift()||!dockOpen())return false;do{selected=nextFloor(selected);}while(selected===floor);return true;}
 function action(aim){
  if(flight!==null)return null;
  if(insideLift()&&dockOpen()){if(selected===floor)selected=nextFloor(floor);return {label:'Elevator',open:true,lift:true,prompt:'Q select floor · E ride to '+(selected<0?'B1':'floor '+(selected+1))};}
  if(atLift()){
   if(!dockOpen()&&['closed','open'].includes(lift.phase))return {label:'Elevator',lift:true,open:false,prompt:'E call elevator'};
   return null;
  }
  if(model.furniture){
   const t=villaFurnitureTarget(model.furniture.targets,floor,x,z,aim);
   if(t&& !obscured(t))return {label:t.label,open:t.open,furniture:true,d:t,prompt:'E '+(t.open?'close ':'open ')+t.label.toLowerCase()};
  }
  const access=model.accessAction?.(floor,x,z,aim);if(access)return access;
  const d=nearest(aim);return d?{label:d.label,open:d.open,d,...(!d.open&&model.canOpen&&!model.canOpen(d)?{prompt:'Access restricted · check in at reception'}:{})}:null;
 }
 function obscured(t){
  // Förvaring kan inte nås genom vägg, stängd dörr eller från annat rum.
  for(let i=1;i<=9;i++){let p=i/11,X=x+(t.x-x)*p,Z=z+(t.z-z)*p;if(levels[floor].walls.some(r=>inside(r,X,Z))||levels[floor].doors.some(d=>!d.open&&(d.axis==='x'?X>d.a&&X<d.q&&Math.abs(Z-d.fixed)<.09:Z>d.a&&Z<d.q&&Math.abs(X-d.fixed)<.09)))return true;}
  return false;
 }
 function requestLift(dest,passenger){if(!lift||!['closed','open'].includes(lift.phase))return false;lift.target=dest;lift.passenger=passenger;lift.phase=lift.amount>0?'closing':dest===lift.floor?'opening':'moving';return true;}
 function interact(aim){const a=action(aim);if(!a)return null;if(a.access){model.grantAccess();return a;}if(a.lift)return requestLift(insideLift()?selected:floor,insideLift())?a:null;if(a.furniture){a.d.open=!a.d.open;return a.d;}const d=a.d;if(!d.open&&model.canOpen&&!model.canOpen(d))return null;if(d.open&&Math.hypot(d.x-x,d.z-z)<.30)return null;model.toggleDoor(d);return d;}
 function update(dt){
  if(lift){
   if(lift.phase==='closing'){lift.amount=Math.max(0,lift.amount-dt*1.65);if(lift.amount===0)lift.phase=lift.target===lift.floor?'opening':'moving';}
   else if(lift.phase==='moving'){const target=ground+lift.target*s.story,dy=target-lift.y;lift.y+=Math.sign(dy)*Math.min(Math.abs(dy),dt*2);if(Math.abs(lift.y-target)<1e-5){lift.y=target;lift.floor=lift.target;if(lift.passenger)floor=lift.floor;lift.phase='opening';}}
   else if(lift.phase==='opening'){lift.amount=Math.min(1,lift.amount+dt*1.65);if(lift.amount===1){lift.phase='open';lift.passenger=false;}}
   if(lift.passenger)y=lift.y+EYE;
   model.setLift(lift.y,lift.phase==='moving'?null:lift.floor,lift.amount);
  }
  model.furniture?.update(dt);
 }
 return {tryMove,move,at,occupied,nearest,interact,action,cycleLift,update,insideAt,surface,lift,requestLift,get x(){return x},get z(){return z},get y(){return y},get floor(){return floor},get flight(){return flight},get position(){return [x,y,z]}};
}
