import { COL } from './collision.js';
import { PLACE, ROOM_LEFT, ROOM_RIGHT, SHOP } from './config.js';
import { stationPoint } from './station-space.js';
import { shopPoint } from './shop-space.js';

const radius=.22;
export function shopThreshold(){
  const {doorX,doorHalf}=PLACE.salesWall;
  return {x:doorX-doorHalf+.64,z:PLACE.d/2-.46};
}
export function displayCustomerPoint(position){
  const [x,,z]=stationPoint(position,0,0,-(SHOP.shelf.d/2+.63));
  return {x,z};
}
const blocked=(x,z,b)=>x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3];
function hits(a,b,r){
  let lo=0, hi=1;
  for(const [p,q,k] of [[a.x,b.x,0],[a.z,b.z,2]]){
    const d=q-p;
    if(!d){if(p<r[k]||p>r[k+1])return false;continue;}
    const v=(r[k]-p)/d,w=(r[k+1]-p)/d;
    lo=Math.max(lo,Math.min(v,w));hi=Math.min(hi,Math.max(v,w));
    if(lo>hi)return false;
  }
  return true;
}
const obstacles=(excluded, extra)=>COL.filter(b=>b!==excluded).concat(extra?[extra]:[])
  .map(([l,r,t,b])=>[l-radius,r+radius,t-radius,b+radius]);
const inShed=({x,z})=>x>ROOM_LEFT+radius&&x<ROOM_RIGHT-radius&&Math.abs(z)<PLACE.d/2-radius;
export const customerSegmentClear=(a,b)=>!obstacles().some(r=>hits(a,b,r));
// Shortest clear walk via corners of the actual furniture collisions; calculated only when a route changes.
export function customerPath(from,to,excluded,extra){
  const obs=obstacles(excluded,extra);
  if(obs.some(b=>blocked(to.x,to.z,b)))return null;
  const clear=(a,b)=>!obs.some(r=>hits(a,b,r));
  if(clear(from,to))return [[to.x,to.z]];
  const nodes=[from,to];
  for(const [l,r,t,b] of obs)for(const x of [l-.045,r+.045])for(const z of [t-.045,b+.045]){
    const p={x,z};
    if(inShed(p)&&!obs.some(o=>blocked(x,z,o)))nodes.push(p);
  }
  const dist=nodes.map(()=>Infinity), prev=[], visited=new Set();
  dist[0]=0;
  while(visited.size<nodes.length){
    let u=-1,best=Infinity;
    for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&dist[i]<best){u=i;best=dist[i];}
    if(u<0)return null;
    if(u===1){const out=[];for(let i=1;i;i=prev[i])out.unshift([nodes[i].x,nodes[i].z]);return out;}
    visited.add(u);
    for(let i=1;i<nodes.length;i++)if(!visited.has(i)){
      const a=nodes[u],b=nodes[i], d=best+Math.hypot(a.x-b.x,a.z-b.z);
      if(d<dist[i]&&clear(a,b)){dist[i]=d;prev[i]=u;}
    }
  }
  return null;
}
export function displayPlacementProblem(f,p,physical,reset){
  if(reset||!PLACE.salesWall)return '';
  const pick=displayCustomerPoint(p), gate=shopThreshold();
  const [x,,z]=shopPoint(f.line,SHOP.counter.dx+.15,0,SHOP.counter.dz-SHOP.counter.d/2-.6);
  if(!customerPath(gate,pick,f.col,physical)||!customerPath(pick,{x:x+.24,z},f.col,physical))
    return 'Leave a clear route between the entrance, Chip Shelf and register.';
  return '';
}
