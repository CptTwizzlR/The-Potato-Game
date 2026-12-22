// Visar bandets faktiska bredd och portar i både byggförhandsvisningen och spelet.
import * as THREE from 'three';
import { ctex } from './engine.js';
import { P } from './player.js';
import { session } from './state.js';
import { FACTORY_GRID as C, BELT_Y } from './config.js';

const gold=new THREE.MeshBasicMaterial({color:0xffd64b,side:THREE.DoubleSide,transparent:true,opacity:.96,depthWrite:false,toneMapped:false});
export const BELT_PORT_Y=BELT_Y+.115, BELT_PORT_RADIUS=C.beltWidth*.39;
const ring=new THREE.RingGeometry(BELT_PORT_RADIUS*.85,BELT_PORT_RADIUS,40).rotateX(-Math.PI/2);
const plateGeo=new THREE.PlaneGeometry(.225,.11).rotateX(-Math.PI/2);
const aimRay=new THREE.Vector3();
export function beltPortVisibility(camera, p, mode, x, y, z) {
  const d=Math.hypot(p.x-x,p.z-z), near=1-Math.min(1,Math.max(0,(d-1.25)/2.5));
  let ox=p.x,oy=1.68+(p.jy||0),oz=p.z;
  if(mode==='fp'){
    camera.getWorldDirection(aimRay);({x:ox,y:oy,z:oz}=camera.position);
  }else if(mode==='tp'){
    const c=Math.cos(p.pitch);
    aimRay.set(-Math.sin(p.yaw)*c,Math.sin(p.pitch),-Math.cos(p.yaw)*c);
  }else return {ring:.12,label:.52};
  const t=(y-oy)/aimRay.y;
  const aimed=d<6&&aimRay.y<-.025&&t>0&&Math.hypot(x-ox-aimRay.x*t,z-oz-aimRay.z*t)<.31;
  return {ring:aimed?.94:.14+near*.34,label:aimed?1:.58+near*.32};
}
const tileGeom=new THREE.BoxGeometry(1,.025,1);
const ghost=new THREE.MeshBasicMaterial({color:0x78d5a5,transparent:true,opacity:.44,depthWrite:false,toneMapped:false});
const blocked=new THREE.MeshBasicMaterial({color:0xff7965,transparent:true,opacity:.56,depthWrite:false,toneMapped:false});
const tickMat=new THREE.MeshBasicMaterial({color:0xd9fff0,transparent:true,opacity:.53,depthWrite:false,toneMapped:false});
const tickGeo=new THREE.BoxGeometry(.012,.008,C.beltWidth);
const arrowGeo=new THREE.ShapeGeometry(new THREE.Shape([
  new THREE.Vector2(-.105,-.068),new THREE.Vector2(.116,0),new THREE.Vector2(-.105,.068),new THREE.Vector2(-.061,0)
])).rotateX(-Math.PI/2);
const labels=new Map();
function labelMaterial(tag){
  if(!labels.has(tag)){
    const tex=ctex(128,64,(ctx,w,h)=>{
      ctx.fillStyle='#182a30';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#728888';ctx.lineWidth=4;ctx.strokeRect(3,3,w-6,h-6);
      ctx.fillStyle='#fff0c1';ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(tag,w/2,h/2+1);
    });
    labels.set(tag,new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));
  }
  return labels.get(tag);
}
export function beltPortMark(parent,tag,[x,z],away=[0,0],y=BELT_PORT_Y,preview=false){
  const g=new THREE.Group();g.name='Conveyor '+tag;g.position.set(x,y,z);
  const edge=new THREE.Mesh(ring,gold.clone());edge.name='Port ring';edge.renderOrder=5;g.add(edge);
  const plate=new THREE.Mesh(plateGeo,labelMaterial(tag).clone());
  plate.name='Port label';plate.renderOrder=6;
  // Platt bricka på själva bandet. Offset ligger inom dess ändstycke.
  plate.position.set(away[0]*.194,.003,away[1]*.194);
  plate.rotation.y=away[0]!==0?Math.PI/2:0;
  g.add(plate);parent.add(g);
  if(!preview){
    edge.material.opacity=.14;plate.material.opacity=.58;
    edge.onBeforeRender=(_renderer,_scene,camera)=>{
      const a=beltPortVisibility(camera,P,session.mode,x,y,z);
      edge.material.opacity=a.ring;plate.material.opacity=a.label;
    };
  }
  return g;
}
export function markBeltEnds(parent,path,y=BELT_PORT_Y,preview=false){
  if(!path.length)return;
  const first=path[0].map(v=>v*C.cell),last=path.at(-1).map(v=>v*C.cell);
  const next=path[Math.min(1,path.length-1)].map(v=>v*C.cell),prior=path[Math.max(0,path.length-2)].map(v=>v*C.cell);
  const dir=(p,q)=>p.map((v,i)=>Math.sign(v-q[i]));
  beltPortMark(parent,'IN',first,dir(first,next),y,preview);
  if(path.length>1)beltPortMark(parent,'OUT',last,dir(last,prior),y,preview);
}
export function drawBeltFootprint(parent,path,runs,invalid){
  // Förhandsvisningen byggs om när rutten ändras; frigör de individuella portmaterialen.
  for(const g of parent.children) if(g.name==='Conveyor IN'||g.name==='Conveyor OUT') g.traverse(o=>o.material?.dispose());
  parent.clear();
  if(!path.length)return;
  const w=C.beltWidth, y=.052;
  const segments=path.length===1?[[path[0].map(i=>i*C.cell),path[0].map(i=>i*C.cell)]]:runs(path);
  const footprint=new THREE.Group();footprint.name='Conveyor footprint';parent.add(footprint);
  for(const [[a,c],[b,d]] of segments){
    const deck=new THREE.Mesh(tileGeom,invalid?blocked:ghost);
    deck.scale.set(Math.abs(b-a)+w,1,Math.abs(d-c)+w);
    deck.position.set((a+b)/2,y,(c+d)/2);footprint.add(deck);
  }
  // Ett ljust tvärstreck per debiterad rutlängd, och pilar längs riktningen.
  for(let i=1;i<path.length;i++){
    const [a,c]=path[i-1],[b,d]=path[i],x=(a+b)*C.cell*.5,z=(c+d)*C.cell*.5;
    const turn=Math.atan2(c-d,b-a);
    const tick=new THREE.Mesh(tickGeo,tickMat);tick.rotation.y=turn;tick.position.set(x,y+.017,z);footprint.add(tick);
    if(i===1||i%4===0){
      const arrow=new THREE.Mesh(arrowGeo,gold);arrow.rotation.y=turn;
      arrow.position.set(b*C.cell,y+.027,d*C.cell);arrow.renderOrder=3;footprint.add(arrow);
    }
  }
  markBeltEnds(parent,path,y+.038,true);
}
