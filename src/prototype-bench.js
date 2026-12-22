// Prototypbänken är en fysisk plats, inte en separat forskningskö.
import * as THREE from 'three';
import { OFFICE, PLACE, ROOM_LEFT, ROOM_RIGHT, PROTOTYPE_BENCH, FACTORY_GRID } from './config.js';
import { G } from './state.js';
import { scene, M, mat, box, cyl, ctex } from './engine.js';
import { COL, addCollider } from './collision.js';
import { hasResearch } from './skills.js';

export let prototypeTarget = null;
const overlaps = (a,b) => a[0]<b[1] && a[1]>b[0] && a[2]<b[3] && a[3]>b[2];
function vacantBenchSpot() {
  const [dx,dz]=PLACE.prototypeBenchPos, halfBelt=FACTORY_GRID.beltWidth/2;
  // Older saves can have their own production lines next to the office.
  // Reserve the bench and standing space without moving or deleting existing equipment.
  const occupied=COL.slice();
  for(const rec of G.gridBelts||[])for(const [tx,tz] of rec.path||[]){
    const x=tx*FACTORY_GRID.cell,z=tz*FACTORY_GRID.cell;
    occupied.push([x-halfBelt,x+halfBelt,z-halfBelt,z+halfBelt]);
  }
  for(const a of G.gridArms||[])if(Array.isArray(a.base)){
    const [x,z]=a.base.map(n=>n*FACTORY_GRID.cell);
    occupied.push([x-.315,x+.315,z-.315,z+.315]);
  }
  for (const zOffset of [0,-2.5,-5,-7.5]) for (let xOffset=0;xOffset<=18;xOffset+=3) {
    const x=OFFICE.x+dx+xOffset,z=OFFICE.z+dz+zOffset;
    const footprint=[x-1.23,x+1.23,z-.47,z+1.54];
    if(footprint[0]<=ROOM_LEFT || footprint[1]>=ROOM_RIGHT || footprint[2]<=-PLACE.d/2 || footprint[3]>=PLACE.d/2)continue;
    if(!occupied.some(b=>overlaps(footprint,b)))return [x,z];
  }
  return null;
}
export function mountPrototypeBench() {
  if (prototypeTarget || !PLACE.prototypeBenchPos || !hasResearch(PROTOTYPE_BENCH.id)) return prototypeTarget;
  const spot=vacantBenchSpot();
  if(!spot)return null;
  const [x,z]=spot;
  const g=new THREE.Group();g.position.set(x,0,z);g.name='Prototype Bench';scene.add(g);
  const olive=M(0x53634a,{metalness:.28,roughness:.48}), enamel=M(0xece1c4,{roughness:.56});
  const blue=M(0x4ab4b6,{emissive:0x197e7e,emissiveIntensity:.8});
  box(2.40,.11,.88,mat.wood,0,.91,0,g);
  for(const a of [-1,1])for(const b of [-1,1])box(.095,.88,.095,olive,a*1.10,.44,b*.36,g);
  box(2.28,.075,.74,olive,0,.28,0,g);
  box(2.38,.66,.095,olive,0,1.26,-.40,g);
  for(let i=0;i<24;i++)box(.027,.027,.008,mat.dark,(i%8-3.5)*.24,1.05+Math.floor(i/8)*.16,-.350,g);
  box(.75,.35,.08,mat.dark,-.65,1.18,-.21,g).rotation.x=.20;
  box(.61,.24,.009,blue,-.65,1.19,-.165,g).rotation.x=.20;
  for(let i=0;i<3;i++)box(.37-i*.07,.011,.011,enamel,-.67,1.13+i*.058,-.154+i*.013,g);
  box(.43,.025,.32,mat.steel,.76,1.0,.10,g);
  for(let i=0;i<4;i++)cyl(.075,.075,.025,enamel,.60+i*.098,1.025,.11,g,14).rotation.x=i*.17;
  const clamp=box(.23,.14,.21,mat.steel,.17,1.03,.22,g);
  clamp.rotation.y=.27;
  cyl(.06,.06,.30,olive,.18,1.06,.20,g,16).rotation.z=Math.PI/2;
  for(const a of [-1,1])box(.035,.31,.035,mat.steel,a*1.02,1.75,-.35,g);
  const tex=ctex(512,112,(c,w,h)=>{
    c.fillStyle='#efe4c8';c.fillRect(0,0,w,h);
    c.strokeStyle='#4b654d';c.lineWidth=7;c.strokeRect(10,10,w-20,h-20);
    c.font='700 51px Barlow Condensed,sans-serif';c.fillStyle='#354833';c.textAlign='center';c.textBaseline='middle';
    c.fillText('PROTOTYPE BENCH',w/2,h/2+3,w-42);
  });
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.74,.38),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
  sign.position.set(0,1.80,-.31);g.add(sign);
  addCollider(x-1.20,x+1.20,z-.45,z+.45,1.60);
  prototypeTarget={prototypeBench:true,x,z,sx:x,sz:z+1.10,g};
  return prototypeTarget;
}
