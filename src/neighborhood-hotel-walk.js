import {HOTEL} from './neighborhood-hotel.js';
const EYE=1.65,R=.19;
export function createHotelNavigation(hotel){
 const S=hotel.stair,L=hotel.shaft;
 let x=7.5,z=13.0,y=EYE,floor=0,flight=null,selected=1;
 const lift={floor:0,y:HOTEL.levels[0],target:0,phase:'closed',amount:0,passenger:false};
 const dockOpen=()=>lift.floor===floor&&lift.amount>.97&&lift.phase==='open';
 const insideLift=()=>x>L.x0+.18&&x<L.x1-.18&&z>L.z0+.18&&z<1.97;
 const nearLift=()=>x>12.5&&x<14.8&&z>=1.97&&z<3.65&&flight===null;
 function occupied(i,X,Z){
  const level=hotel.levels[i];
  if(i>0&&(X<.19||X>14.81||Z<.19||Z>9.81))return true;
  if(level.colliders.some(o=>X>o.x0-R&&X<o.x1+R&&Z>o.z0-R&&Z<o.z1+R))return true;
  if(X>12.4&&X<15&&Z>.12&&Z<2.31){if(Z<1.97&&!dockOpen())return true;if(Z<2.30&&(!dockOpen()||X<13.13||X>14.19))return true;}
  return level.doors.some(d=>!d.open&&(d.axis==='x'?X>d.a-R&&X<d.q+R&&Math.abs(Z-d.fixed)<.14+R:Z>d.a-R&&Z<d.q+R&&Math.abs(X-d.fixed)<.14+R));
 }
 const stairAllowed=(X,Z)=>X>S.x0+.19&&X<S.x1-.19&&Z<=S.z2-.19&&(Z>=S.z1+.18||X<S.split-.19||X>S.split+.19);
 function insideAt(X,Z){return X>0&&X<15&&Z>0&&Z<10;}
 function surface(X,Z){if(floor>0||insideAt(X,Z))return HOTEL.levels[floor];if(X>5.9&&X<9.1&&Z>=10&&Z<=12.58)return .14;return 0;}
 function tryMove(X,Z){
  if(lift.passenger&&lift.phase!=='open')return false;
  if(flight!==null){if(Z<S.z0){let dest=X<S.split?flight:flight+1;if(occupied(dest,X,Z))return false;floor=dest;flight=null;}else if(!stairAllowed(X,Z))return false;}
  else if(X>S.x0-.01&&X<15&&Z>=S.z0&&Z<10){if(!(z<S.z0&&stairAllowed(X,Z)&&(X<S.split?floor<2:floor>0)))return false;flight=X<S.split?floor:floor-1;}
  if(flight===null&&occupied(floor,X,Z))return false;
  x=X;z=Z;
  if(flight!==null){const t=Math.max(0,Math.min(1,(z-S.z0)/(S.z1-S.z0))),base=HOTEL.levels[flight],h=(HOTEL.levels[flight+1]-base)/2;y=base+EYE+h*(z>=S.z1?1:x<S.split?t:2-t);}
  else y=surface(x,z)+EYE;
  return true;
 }
 function move(dx,dz){let n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));for(let j=0;j<n;j++){tryMove(x+dx/n,z);tryMove(x,z+dz/n);}}
 function at(X,Z,i=0){x=X;z=Z;floor=i;flight=null;y=surface(x,z)+EYE;}
 function nearest(){if(flight!==null)return null;return hotel.levels[floor].doors.map(d=>({d,dist:Math.hypot(d.x-x,d.z-z)})).sort((a,b)=>a.dist-b.dist).find(e=>e.dist<1.35)?.d||null;}
 function requestLift(dest,passenger=false){if(!['closed','open'].includes(lift.phase))return false;lift.target=dest;lift.passenger=passenger;lift.phase=lift.amount>0?'closing':dest===lift.floor?'opening':'moving';return true;}
 function cycleLift(){if(!insideLift()||!dockOpen())return false;do{selected=(selected+1)%3;}while(selected===floor);return true;}
 function action(){
  if(insideLift()&&dockOpen()){if(selected===floor)selected=(floor+1)%3;return {label:'Elevator',prompt:'Q select floor · E ride to floor '+(selected+1),open:true,lift:true};}
  if(nearLift()&&!dockOpen()&&['closed','open'].includes(lift.phase))return {label:'Elevator',prompt:'E call elevator',open:false,lift:true};
  if(nearLift()||insideLift())return null;
  let d=nearest();return d?{label:d.label&&d.label!=='Door'?'Room '+d.label:'Door',open:d.open,d}:null;
 }
 function interact(){const a=action();if(!a)return null;if(a.lift){return requestLift(insideLift()?selected:floor,insideLift())?a:null;}let d=a.d;if(d.open&&Math.hypot(d.x-x,d.z-z)<.30)return null;hotel.openDoor(d);return d;}
 function update(dt){
  if(lift.phase==='closing'){lift.amount=Math.max(0,lift.amount-dt*1.65);if(lift.amount===0)lift.phase=lift.target===lift.floor?'opening':'moving';}
  else if(lift.phase==='moving'){let target=HOTEL.levels[lift.target],dy=target-lift.y;lift.y+=Math.sign(dy)*Math.min(Math.abs(dy),dt*1.2);if(Math.abs(lift.y-target)<.00001){lift.floor=lift.target;lift.y=target;lift.phase='opening';if(lift.passenger)floor=lift.floor;}}
  else if(lift.phase==='opening'){lift.amount=Math.min(1,lift.amount+dt*1.65);if(lift.amount===1){lift.phase='open';lift.passenger=false;}}
  if(lift.passenger)y=lift.y+EYE;
  hotel.setLift(lift.y,lift.phase==='moving'?-1:lift.floor,lift.amount);
 }
 return {tryMove,move,at,occupied,nearest,interact,action,cycleLift,update,insideAt,surface,lift,requestLift,get x(){return x},get z(){return z},get y(){return y},get floor(){return floor},get flight(){return flight},get position(){return [x,y,z]}};
}
