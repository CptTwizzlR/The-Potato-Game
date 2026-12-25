// Fictional collection scene. Visuals are derived from the shared game clock;
// nothing in this renderer changes inventory, order state or the factory account.
import * as THREE from 'three';
import {scene,box,cyl,M,ctex} from './engine.js';
import {G} from './state.js';
import {YARD} from './yard.js';
import {cellarActive} from './cellar-rules.js';
import {pickupPhase} from './cellar-sales.js';
import {buildCustomer} from './customerfx.js';
import {attachCartonLabel} from './benchfx.js';
let world=null;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const cardboard=M(0xae8b5d,{roughness:.93});
const vanPaint=M(0x515e53,{roughness:.58,metalness:.25});
const glass=M(0x233d47,{roughness:.37,metalness:.18});
const tire=M(0x292a27,{roughness:.95,metalness:0});
const trim=M(0x9b9b8a,{roughness:.65,metalness:.15});
const light=new THREE.MeshBasicMaterial({color:0xffe8ba});
const tail=new THREE.MeshBasicMaterial({color:0xbd4831});
let stampMat;
function makeCarton(parent){
 const c=new THREE.Group();parent.add(c);box(.49,.29,.37,cardboard,0,0,0,c);
 attachCartonLabel(c,0,.015,.193);attachCartonLabel(c,.045,.153,.045,true);
 if(!stampMat){const t=ctex(256,72,(g,w,h)=>{g.fillStyle='#ffefc3';g.fillRect(0,0,w,h);g.strokeStyle='#a03829';g.lineWidth=7;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#a03829';g.font='bold 30px "Barlow Condensed",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('SPECIAL FLAVOR',w/2,h/2,w-18);});stampMat=new THREE.MeshBasicMaterial({map:t});}
 const stamp=new THREE.Mesh(new THREE.PlaneGeometry(.255,.075),stampMat);stamp.position.set(.03,-.103,.195);stamp.rotation.z=-.12;c.add(stamp);return c;
}
function makeVan(root){
 const g=new THREE.Group();g.name='Backroom delivery van';root.add(g);g.rotation.y=Math.PI/2;
 box(1.55,.47,3.0,vanPaint,0,.54,0,g);
 box(1.49,.95,1.66,vanPaint,0,1.18,.58,g);
 box(1.48,.78,1.02,vanPaint,0,1.07,-.77,g);
 box(1.25,.39,.035,glass,0,1.19,-1.30,g);
 for(const side of [-1,1]){
  box(.035,.39,.63,glass,side*.754,1.19,-.80,g);
  box(.07,.12,.15,trim,side*.84,1.01,-1.05,g);
  box(.055,.06,.22,trim,side*.79,.85,-.37,g);
  box(.022,.74,.025,trim,side*.758,1.13,-.39,g);box(.022,.05,1.24,trim,side*.758,.79,.51,g);
  for(const z of [-1.0,1.0]){const wheel=cyl(.30,.30,.18,tire,side*.81,.32,z,g,18);wheel.rotation.z=Math.PI/2;const hub=cyl(.145,.145,.025,trim,side*.91,.32,z,g,14);hub.rotation.z=Math.PI/2;}
  box(.28,.16,.035,light,side*.49,.62,-1.53,g);
  box(.23,.18,.035,tail,side*.53,.63,1.53,g);
 }
 box(.62,.17,.04,tire,0,.61,-1.535,g);
 box(1.6,.12,.12,trim,0,.39,-1.53,g);box(1.6,.12,.12,trim,0,.39,1.53,g);
 box(.035,.80,.028,trim,0,1.20,1.425,g);
 box(.12,.06,.028,trim,.17,1.02,1.444,g);
 return g;
}
function makeWorld(){
 const root=new THREE.Group();root.name='Cellar order collection';scene.add(root);
 const zone=new THREE.Group();zone.name='Pickup area';root.add(zone);
 const floor=M(0x7d745f,{roughness:1});box(1.65,.051,1.05,floor,0,.032,0,zone);
 const plaque=ctex(512,128,(c,w,h)=>{c.fillStyle='#eadfc7';c.fillRect(0,0,w,h);c.strokeStyle='#536047';c.lineWidth=6;c.strokeRect(6,6,w-12,h-12);c.fillStyle='#46533b';c.font='bold 50px "Barlow Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('ORDER PICKUP',w/2,h/2);});
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.22,.31),new THREE.MeshBasicMaterial({map:plaque,side:THREE.DoubleSide}));sign.position.set(0,.91,-.40);zone.add(sign);
 for(const x of [-.50,.50])box(.055,.77,.055,trim,x,.48,-.4,zone);
 const cartons=[];
 for(let i=0;i<3;i++){const c=makeCarton(zone);c.position.set((i-1)*.52,.21,.08);c.visible=false;cartons.push(c);}
 const van=makeVan(root);
 const people=[[1,1,2,1.03],[3,3,1,.98]].map((a,i)=>{
   const person=buildCustomer(a);person.g.name='Collection visitor '+(i+1);root.add(person.g);
   const cargo=makeCarton(person.g);cargo.position.set(0,1.0,-.37);cargo.scale.setScalar(.85);cargo.visible=false;
   return {...person,cargo};
 });
 root.visible=false;return {root,zone,cartons,van,people};
}
function walkPoint(t,parkX,roadZ,gateX,gateZ,stageX,stageZ,offset){
 const points=[[parkX+offset,roadZ-.75],[gateX+offset*.70,gateZ+.40],[gateX+offset*.70,gateZ-.47],[stageX+offset*.75,stageZ+.33]];
 const progress=clamp(t)*3,k=Math.min(2,Math.floor(progress)),f=progress-k,a=points[k],b=points[k+1];
 return {x:lerp(a[0],b[0],f),z:lerp(a[1],b[1],f),yaw:Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))};
}
export function updateCellarPickupWorld(){
 if(!cellarActive(G)||!YARD){if(world)world.root.visible=false;return;}
 if(!world)world=makeWorld();world.root.visible=true;
 const y=YARD,gateX=y.pathX,gateZ=y.base.z1,roadZ=gateZ+2.6;
 const stageX=Math.min(y.base.x1-.9,gateX+y.pathWidth/2+1.25),stageZ=gateZ-.85;
 world.zone.position.set(stageX,0,stageZ);
 const s=G.cellarSales,v=s?.visit,count=s?.active?.phase==='staged'?s.active.staged.length:0;
 world.cartons.forEach((c,i)=>c.visible=i<count);
 const t=G.time,phase=pickupPhase(v,t),active=phase!=='away';
 world.van.visible=active;
 if(!active){world.people.forEach(p=>{p.g.visible=false;p.cargo.visible=false;});return;}
 const parkX=gateX+3.1,farX=y.base.x1+12;
 const driveEnd=v.arrive-5,walkBackEnd=v.arrive+5;
 const x=t<driveEnd?lerp(farX,parkX,ease((t-v.start)/(driveEnd-v.start))):t>walkBackEnd?lerp(parkX,farX,ease((t-walkBackEnd)/(v.end-walkBackEnd))):parkX;
 world.van.position.set(x,0,roadZ);
 // Visitors are visual game characters, not the authority for collection.
 const walkIn=t>=driveEnd&&t<v.arrive,walkOut=t>=v.arrive&&t<walkBackEnd;
 world.people.forEach((p,i)=>{
  p.g.visible=walkIn||walkOut;
  if(!p.g.visible){p.cargo.visible=false;return;}
  const f=walkIn?(t-driveEnd)/(v.arrive-driveEnd):1-(t-v.arrive)/(walkBackEnd-v.arrive);
  const a=walkPoint(f,parkX,roadZ,gateX,gateZ,stageX,stageZ,i===0?-.64:.64);
  p.g.position.set(a.x,0,a.z);p.g.rotation.y=a.yaw+(walkOut?Math.PI:0);
  const stride=Math.sin(t*7.5+i*1.7)*.40;p.legs[0].rotation.x=stride;p.legs[1].rotation.x=-stride;
  p.cargo.visible=walkOut&&!!v.collected;
  p.arms[0].rotation.x=p.cargo.visible?-0.77:-stride*.7;p.arms[1].rotation.x=p.cargo.visible?-0.77:stride*.7;
 });
}
