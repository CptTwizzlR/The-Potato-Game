import {villaFurnitureTarget} from './neighborhood-home4-finish.js';
// Local-world navigation in meters. Two floors are genuinely connected.
export const EYE=1.64,RADIUS=.16;
export function createNavigation(model){
 let floor=0,flight=false,x=model.s.doorX,z=model.s.d+1.35,y=EYE;
 const S=model.stair,ground=model.ground;
 function inRect(x,z,r,margin=0){return x>r.x0-margin&&x<r.x1+margin&&z>r.z0-margin&&z<r.z1+margin;}
 function occupied(f,x,z){return model.colliders[f].some(r=>inRect(x,z,r,RADIUS))||model.doors.some(v=>!v.open&&v.floor===f&&(v.axis==='x'?x>v.a-RADIUS&&x<v.q+RADIUS&&Math.abs(z-v.fixed)<RADIUS+.065:z>v.a-RADIUS&&z<v.q+RADIUS&&Math.abs(x-v.fixed)<RADIUS+.065));}
 function within(x,z,f){if(f===1)return x>RADIUS&&x<model.s.w-RADIUS&&z>RADIUS&&z<model.s.d-RADIUS;const b=model.bounds;return x>b.minX+.10&&x<b.maxX-.10&&z>b.minZ&&z<b.maxZ;}
 function floorHeight(x,z,f){if(f===1)return ground+model.s.story;let inside=model.regions.some(r=>inRect(x,z,r,.03));if(inside)return ground;
   if(Math.abs(x-model.s.doorX)<.53&&z>=model.s.d&&z<=model.s.d+1.30)return ground*Math.max(0,1-(z-model.s.d)/1.30);
   return 0;
 }
 function tryMove(nx,nz){
  if(!within(nx,nz,floor))return false;
  if(S){
    const on=nz>S.z0&&nz<S.z1&&nx>S.x0-RADIUS&&nx<S.x1+RADIUS;
    if(flight){
      if(nx<S.x0+RADIUS||nx>S.x1-RADIUS)return false;
      if(nz<=S.z0){if(occupied(1,nx,nz))return false;floor=1;flight=false;}
      else if(nz>=S.z1){if(occupied(0,nx,nz))return false;floor=0;flight=false;}
    }else if(on){
      // Enter at the actual low/high landing; never climb from the side.
      if(nx<S.x0+RADIUS||nx>S.x1-RADIUS)return false;
      if(floor===0&&z>=S.z1&&nz<S.z1||floor===1&&z<=S.z0&&nz>S.z0){flight=true;}
      else return false;
    }
  }
  if(!flight&&occupied(floor,nx,nz))return false;
  x=nx;z=nz;
  if(flight){const t=Math.max(0,Math.min(1,(S.z1-z)/(S.z1-S.z0)));y=ground+model.s.story*t+EYE;}
  else y=floorHeight(x,z,floor)+EYE;
  return true;
 }
 function move(dx,dz){let n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));for(let j=0;j<n;j++){tryMove(x+dx/n,z);tryMove(x,z+dz/n);}}
 function nearest(aim){if(flight)return null;return model.doors.filter(d=>d.floor===floor).map(d=>({d,dist:Math.hypot(d.x-x,d.z-z)})).filter(e=>e.dist<1.35&&(!model.furniture||!aim||e.dist<.5||-Math.sin(aim.yaw)*(e.d.x-x)-Math.cos(aim.yaw)*(e.d.z-z)>e.dist*.22)).sort((a,b)=>a.dist-b.dist)[0]?.d||null;}
 function action(aim){if(model.furniture&&!flight){const t=villaFurnitureTarget(model.furniture.targets,floor,x,z,aim);if(t)return {label:t.label,open:t.open,prompt:'E '+(t.open?'close ':'open ')+t.label.toLowerCase(),furniture:true,d:t};}const d=nearest(aim);return d?{label:d.label==='Interior'?'Interior door':d.label,open:d.open,d}:null;}
 function interact(aim){const a=action(aim);if(a?.furniture){a.d.open=!a.d.open;return a.d;}let d=a?.d;if(!d)return null;if(d.open&&Math.hypot(d.x-x,d.z-z)<.30)return null;model.toggleDoor(d);return d;}
 function at(nx,nz,f=0){x=nx;z=nz;floor=f;flight=false;y=floorHeight(x,z,f)+EYE;}
 return {model,tryMove,move,nearest,action,interact,at,occupied,within,get x(){return x},get z(){return z},get y(){return y},get floor(){return floor},get flight(){return flight},get position(){return [x,y,z]}};
}
