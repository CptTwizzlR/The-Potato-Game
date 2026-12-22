// Visar bandets faktiska bredd och portar i både byggförhandsvisningen och spelet.
import * as THREE from 'three';
import { ctex } from './engine.js';
import { FACTORY_GRID as C } from './config.js';

const gold=new THREE.MeshBasicMaterial({color:0xffd64b,side:THREE.DoubleSide,transparent:true,opacity:.96,depthWrite:false,toneMapped:false});
export const BELT_PORT_Y=.027, BELT_PORT_RADIUS=C.beltWidth*.76;
const ring=new THREE.RingGeometry(C.beltWidth*.61,BELT_PORT_RADIUS,40).rotateX(-Math.PI/2);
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
      ctx.fillStyle='#322714';ctx.fillRect(6,7,w-12,h-14);
      ctx.strokeStyle='#ffdb63';ctx.lineWidth=4;ctx.strokeRect(8,9,w-16,h-18);
      ctx.fillStyle='#ffdd75';ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(tag,w/2,h/2+1);
    });
    labels.set(tag,new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));
  }
  return labels.get(tag);
}
export function beltPortMark(parent,tag,[x,z],away=[0,0],y=BELT_PORT_Y){
  const g=new THREE.Group();g.name='Conveyor '+tag;g.position.set(x,y,z);
  const edge=new THREE.Mesh(ring,gold);edge.renderOrder=5;g.add(edge);
  const tagSprite=new THREE.Sprite(labelMaterial(tag));
  tagSprite.scale.set(.55,.275,1);tagSprite.position.set(away[0]*.37,.22,away[1]*.37);
  tagSprite.renderOrder=6;g.add(tagSprite);parent.add(g);
  return g;
}
export function markBeltEnds(parent,path,y){
  if(!path.length)return;
  const first=path[0].map(v=>v*C.cell),last=path.at(-1).map(v=>v*C.cell);
  const next=path[Math.min(1,path.length-1)].map(v=>v*C.cell),prior=path[Math.max(0,path.length-2)].map(v=>v*C.cell);
  const dir=(p,q)=>p.map((v,i)=>Math.sign(v-q[i]));
  beltPortMark(parent,'IN',first,dir(first,next),y);
  if(path.length>1)beltPortMark(parent,'OUT',last,dir(last,prior),y);
}
export function drawBeltFootprint(parent,path,runs,invalid){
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
  markBeltEnds(parent,path,y+.038);
}
