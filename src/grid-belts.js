// Fria band är helt separata från de äldre linjebanden. En sparad väg är en
// lista med heltalsrutor; varan ägs av bandets kö tills den hämtas.
import * as THREE from 'three';
import { scene, M, mat, box, ctex } from './engine.js';
import { FACTORY_GRID as C, BELT_Y } from './config.js';
import { COL } from './collision.js';
import { markBeltEnds } from './belt-markers.js';
import { roomBounds, keepClear } from './station-layout.js';
export const meter = n=>n*C.cell;
export const tile = n=>Math.round(n/C.cell);
export const tileKey = p=>p.join(',');
export const validTile = p=>Array.isArray(p)&&p.length===2&&p.every(Number.isSafeInteger);
export const Y=BELT_Y+.115;
export const byBelt = new Map(), beltCells = new Map();
const thickness=C.beltWidth/2, inRoom=([x,z],margin)=>x>roomBounds[0]+margin&&x<roomBounds[1]-margin&&z>roomBounds[2]+margin&&z<roomBounds[3]-margin;
const overlaps=([x,z],h,b)=>x-h<b[1]&&x+h>b[0]&&z-h<b[3]&&z+h>b[2];
const point=p=>p.map(meter);
export function nearestBeltTile([x,z]){
  const tx=tile(x),tz=tile(z);let found=null,best=.29;
  for(let i=tx-1;i<=tx+1;i++)for(let j=tz-1;j<=tz+1;j++){
    const p=[i,j],b=beltCells.get(tileKey(p)),d=Math.hypot(meter(i)-x,meter(j)-z);
    if(b&&d<best){best=d;found={...b,tile:p};}
  }
  return found;
}
export const cellBlocked=(p,r=.10,except=[])=>!inRoom(point(p),r)||COL.some(b=>!except.includes(b)&&overlaps(point(p),r,b))||keepClear().some(b=>overlaps(point(p),r,b));
export function extendRoute(points, dst) {
  if (!validTile(dst)) return points;
  if (!points.length) return [dst];
  const a=points.at(-1), dx=dst[0]-a[0], dz=dst[1]-a[1], ix=Math.abs(dx)>=Math.abs(dz);
  const n=Math.min(Math.abs(ix?dx:dz),C.maxCells+1-points.length);
  const sign=Math.sign(ix?dx:dz);
  return points.concat(Array.from({length:Math.max(0,n)},(_,i)=>[a[0]+(ix?(i+1)*sign:0),a[1]+(!ix?(i+1)*sign:0)]));
}
export function routeProblem(path, ignoreColliders=[]) {
  if(!Array.isArray(path)||!path.length||path.some(p=>!validTile(p)))return 'Aim at a free floor tile.';
  if(path.length>C.maxCells)return 'This belt is too long. Finish it or undo a segment.';
  const all=new Set();
  for(let i=0;i<path.length;i++){
    const p=path[i];
    if(all.has(tileKey(p))||i&&Math.abs(p[0]-path[i-1][0])+Math.abs(p[1]-path[i-1][1])!==1)return 'The route must be connected and cannot cross itself.';
    if(cellBlocked(p,thickness+.035,ignoreColliders))return 'Keep the belt clear of walls, fixtures and other belts.';
    if(path.slice(0,Math.max(0,i-3)).some(a=>Math.hypot(a[0]-p[0],a[1]-p[1])<2.25))return 'Leave more space between parallel stretches.';
    all.add(tileKey(p));
  }
  return '';
}
// En avgift per upptagen ruta; den första rutan och varje sväng ingår.
export const beltCostBase=path=>path.length*C.beltCellPrice;
export const length=b=>meter(b.rec.path.length-1);
export function runs(path) {
  const seg=[];
  for(let i=1,a=0;i<path.length;i++){
    const p=path[i-1],q=path[i],r=path[i+1];
    if(!r||r[0]-q[0]!==q[0]-p[0]||r[1]-q[1]!==q[1]-p[1]){
      seg.push([point(path[a]),point(q)]);a=i;
    }
  }
  return seg;
}
let beltMat,arrowMat;
function materials(){
  arrowMat ||= new THREE.MeshBasicMaterial({color:0xf3cb61,side:THREE.DoubleSide});
  if(!beltMat){
    const t=ctex(128,64,(ctx,w,h)=>{
      ctx.fillStyle='#414c47';ctx.fillRect(0,0,w,h);
      for(let x=0;x<w;x+=16){ctx.fillStyle='#2c3531';ctx.fillRect(x,0,3,h);ctx.fillStyle='#53625a';ctx.fillRect(x+6,0,1,h);}
    });
    t.wrapS=THREE.RepeatWrapping;
    beltMat=M(0xffffff,{map:t,roughness:.93});
  }
}
const arrowGeo=()=>{
  const shape=new THREE.Shape();
  shape.moveTo(-.12,-.06);shape.lineTo(.11,-.06);shape.lineTo(.11,-.13);shape.lineTo(.25,0);
  shape.lineTo(.11,.13);shape.lineTo(.11,.06);shape.lineTo(-.12,.06);shape.closePath();
  const g=new THREE.ShapeGeometry(shape);g.rotateX(-Math.PI/2);return g;
};
export function mountGridBelt(rec,preview=false){
  materials();
  const root=new THREE.Group(), cols=[];
  root.name=`Grid Conveyor ${rec.id}`; if(!preview)scene.add(root);
  for(const [[a,c],[b,d]] of runs(rec.path)){
    const horizontal=a!==b, span=Math.hypot(b-a,d-c), x=(a+b)/2,z=(c+d)/2;
    const w=horizontal?span+C.beltWidth:C.beltWidth, dep=horizontal?C.beltWidth:span+C.beltWidth;
    box(w,.14,dep,mat.dark,x,Y-.12,z,root);
    box(w-.018,.035,dep-.018,beltMat,x,Y-.025,z,root);
    // Låga sidolister och ben. Pilen visar i vilken riktning varorna går.
    for(const side of [-1,1]){
      const cross=side*thickness;
      box(horizontal?span+.05:.036,.055,horizontal?.036:span+.05,mat.steel,x+(horizontal?0:cross),Y,z+(horizontal?cross:0),root);
    }
    const nx=Math.sign(b-a),nz=Math.sign(d-c);
    for(let i=.42;i<span-.08;i+=.92){
      const o=new THREE.Mesh(arrowGeo(),arrowMat);
      o.position.set(a+nx*i,Y+.002,c+nz*i);o.rotation.y=-Math.atan2(nz,nx);root.add(o);
      if(Math.round(i*10)%2===0)box(.17,Y-.17,.17,mat.dark,a+nx*i,(Y-.17)/2,c+nz*i,root);
    }
    const col=[x-w/2,x+w/2,z-dep/2,z+dep/2];col.height=Y+.04;cols.push(col);if(!preview)COL.push(col);
  }
  const [sx,sz]=point(rec.path[0]),[ex,ez]=point(rec.path.at(-1));
  markBeltEnds(root,rec.path,undefined,preview);
  if(preview)return root;
  // Readiness still drives gameplay, but doesn't paint a second ring on the floor.
  const end={visible:false};
  const b={rec,root,cols,end,queue:[],ports:[
    { id:rec.id, side:'in', x:sx,z:sz },{ id:rec.id,side:'out',x:ex,z:ez },
  ]};
  byBelt.set(rec.id,b);
  rec.path.forEach((p,i)=>beltCells.set(tileKey(p),{belt:b,d:meter(i)}));
  return b;
}
// Samma moduler och portar som de färdiga rutnätsbanden, aldrig ett byggt band i G.
export function gridBeltPreview(){
  return mountGridBelt({id:'catalogue',path:Array.from({length:7},(_,i)=>[i-3,0])},true);
}
export function unmountGridBelt(b){
  scene.remove(b.root);
  b.root.traverse(o=>{
    if(o.name==='Port ring'||o.name==='Port label')o.material.dispose();
    else o.geometry?.dispose();
  });
  for(const col of b.cols){const i=COL.indexOf(col);if(i>=0)COL.splice(i,1);}
  for(const p of b.rec.path)beltCells.delete(tileKey(p));
  byBelt.delete(b.rec.id);
}
export const endItem=b=>b&&b.queue[0]?.d>=length(b)-.007&&!b.queue[0].item.armFlight?b.queue[0]:null;
export const beltRoom=(b,d)=>b.queue.every(o=>Math.abs(o.d-d)>=C.beltGap-.002);
export function poseBeltItem(b,o){
  const a=o.d/C.cell, p=b.rec.path[Math.min(b.rec.path.length-1,Math.floor(a))], q=b.rec.path[Math.min(b.rec.path.length-1,Math.floor(a)+1)], t=a%1;
  o.item.g.position.set(meter(p[0]+t*(q[0]-p[0])),Y+.018,meter(p[1]+t*(q[1]-p[1])));
  o.item.g.visible=true;o.item.g.rotation.set(0,0,0);
}
export function addGridItem(b,d,item){
  const o={d,item};
  b.queue.push(o);b.queue.sort((a,c)=>c.d-a.d);
  poseBeltItem(b,o);
}
export function advanceGridBelts(dt, intercept){
  for(const b of byBelt.values()){
    const max=length(b);let ahead=max+C.beltGap;
    for(let i=0;i<b.queue.length;){
      const o=b.queue[i],next=Math.max(o.d,Math.min(max,ahead-C.beltGap,o.d+C.beltSpeed*dt));
      const at=intercept(b,o,next);
      if(at===true){b.queue.splice(i,1);continue;}
      o.d=typeof at==='number'?at:next;
      if(!o.item.armFlight)poseBeltItem(b,o);ahead=o.d;i++;
    }
    b.end.visible=!!endItem(b);
  }
  animateBeltSurface(dt);
}
export function animateBeltSurface(dt){
  if(beltMat)beltMat.map.offset.x=(beltMat.map.offset.x+dt*.56)%1;
}
