import * as THREE from 'three';
import {neighborhoodLayout,footprint} from './neighborhood-layout.js';
import {neighborhoodLifeLayout} from './neighborhood-life-layout.js';
import {createNeighborhoodWalk} from './neighborhood-walk.js';
import {buildHome2} from './neighborhood-home2.js';
import {buildHome1} from './neighborhood-home1.js';
import {addHome3Hedges} from './neighborhood-home3-finish.js';
import {buildDetailedBuilding} from './neighborhood-detailed-world.js';
import {addDetailedWalk} from './neighborhood-detailed-walk.js';
import {addHome1Walk} from './neighborhood-home1-walk.js';
import {createNeighborhoodTerrain} from './neighborhood-terrain.js';
import {appendTerrainRect,appendTerrainBlock} from './neighborhood-terrain-mesh.js';
import {buildFarmsteadGrounds,farmsteadCropRows} from './neighborhood-farmstead.js';
import {buildVegetableFarm,vegetableCropRows} from './neighborhood-vegetable-farm.js';
// Blockout: enkla rektanglar, även för träd, trädgårdar, bilar och personer.
export const BLOCK_COLORS={home:0xc2b295,hotel:0xaf8354,farm:0x92573e,warehouse:0x748782,office:0x688299,factory:0xa38369,lab:0x526d7c,greenhouse:0x9ab998,pub:0xb28b56};
export function buildNeighborhoodBlockout(parent,max,terrain=createNeighborhoodTerrain(max),{vegetableFarmDetail=true}={}) {
  const group=new THREE.Group();group.name='Neighborhood blockout';parent.add(group);
  const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan);
  const oldFarmRows=new Set(farmsteadCropRows(life));
  const farmRows=vegetableFarmDetail?new Set(vegetableCropRows(life)):new Set();
  const geo=new THREE.BoxGeometry(1,1,1),batches=new Map(),tmp=new THREE.Object3D();
  function box(color,x,y,z,w,h,d,shadow=true,rotation=null){
    const key=color+'|'+shadow;if(!batches.has(key))batches.set(key,{color,shadow,matrices:[]});
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);if(rotation)tmp.quaternion.copy(rotation);else tmp.rotation.set(0,0,0);tmp.updateMatrix();batches.get(key).matrices.push(tmp.matrix.clone());
  }
  const surfaces=new Map();
  const rect=(color,r,offset)=>{if(!surfaces.has(color))surfaces.set(color,[]);appendTerrainRect(surfaces.get(color),terrain,r,offset);};
  // Hela tomten syns i skissen. Tunna gröna kanter visar även de öppna tomterna.
  for(const l of plan.lots){
    const r=footprint(l);
    rect(0x687d4d,r,.028);
    const inner={x0:r.x0+.20,x1:r.x1-.20,z0:r.z0+.20,z1:r.z1-.20};
    rect(['warehouse','factory'].includes(l.type)?0x9b9d88:['office','hotel','lab'].includes(l.type)?0x90a574:0x83a15c,inner,.055);
  }
  for(const r of plan.roads){
    rect(0xb7b5a2,{x0:r.x0-.34,x1:r.x1+.34,z0:r.z0-.34,z1:r.z1+.34},.027);
    rect(0x646b65,r,.06);
    const horizontal=r.x1-r.x0>r.z1-r.z0, from=horizontal?r.x0:r.z0,to=horizontal?r.x1:r.z1;
    for(let n=from+3;n<to-2;n+=4.5)rect(0xd8c6a1,footprint({x:horizontal?n:(r.x0+r.x1)/2,z:horizontal?(r.z0+r.z1)/2:n,w:horizontal?1.6:.07,d:horizontal?.07:1.6}),.088);
  }
  for(const s of life.surfaces)rect(s.color,footprint(s),s.type==='parking-mark'?.097:.084);
  for(const [color,positions] of surfaces){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:1}));mesh.receiveShadow=true;mesh.name='Terrain-following streets and plots';group.add(mesh);
  }
  // Häckar och staket är fortfarande enbart massiva skissblock.
  const boundaryBatches=new Map();
  for(const b of life.boundaries){
    if(b.lotId==='farm'||b.lotId==='cottage-3'||(vegetableFarmDetail&&b.lotId==='vegetable-farm'))continue;
    if(b.lotId==='factory'||b.lotId==='robotics-lab'){
      // Öppet stålräcke, terrängföljande paneler med stolpar och vertikala spjälor.
      const along=b.w>b.d,L=along?b.w:b.d,n=Math.max(1,Math.ceil(L/.23)),step=L/n,H=b.h;
      for(let j=0;j<=n;j++){const off=-L/2+j*step,x=b.x+(along?off:0),z=b.z+(along?0:off),y=terrain.sample(x,z);box(0x59645f,x,y+H/2,z,.036,H-.06,.036);}
      const panels=Math.max(1,Math.ceil(L/2.0)),seg=L/panels;
      for(let j=0;j<panels;j++){const off=-L/2+(j+.5)*seg,x=b.x+(along?off:0),z=b.z+(along?0:off),y=terrain.sample(x,z),slope=(terrain.sample(x+(along?seg/2:0),z+(along?0:seg/2))-terrain.sample(x-(along?seg/2:0),z-(along?0:seg/2)))/seg,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(along?0:-Math.atan(slope),0,along?Math.atan(slope):0));for(const h of (b.lotId==='robotics-lab'?[.20,H/2,H-.14]:[.20,H-.14]))box(0x454e4b,x,y+h,z,along?seg:.065,.055,along?.065:seg,true,q);const px=x-(along?seg/2:0),pz=z-(along?0:seg/2);box(0x424c48,px,terrain.sample(px,pz)+H/2,pz,.085,H+.05,.085);}
      continue;
    }
    if(b.lotId==='cottage-2'&&b.type==='plot-fence'){
      const along=b.w>b.d,L=along?b.w:b.d;
      const n=Math.max(1,Math.ceil(L/.24)),step=L/n;
      for(let j=0;j<n;j++){
        const off=-L/2+(j+.5)*step,x=b.x+(along?off:0),z=b.z+(along?0:off),y=terrain.sample(x,z);
        box(0xd9ccb0,x,y+.42,z,along?.12:.08,.84,along?.08:.12);
        box(0xe6d9bb,x,y+.86,z,along?.10:.08,.055,along?.08:.10);
      }
      const panels=Math.max(1,Math.ceil(L/1.5)),segment=L/panels;
      for(let j=0;j<panels;j++){
        const off=-L/2+(j+.5)*segment,x=b.x+(along?off:0),z=b.z+(along?0:off),y=terrain.sample(x,z);
        const slope=(terrain.sample(x+(along?segment/2:0),z+(along?0:segment/2))-terrain.sample(x-(along?segment/2:0),z-(along?0:segment/2)))/segment;
        const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(along?0:-Math.atan(slope),0,along?Math.atan(slope):0));
        for(const h of [.23,.65])box(0xcbbd9e,x,y+h,z,along?segment:.16,.075,along?.16:segment,true,q);
      }
      continue;
    }
    if(!boundaryBatches.has(b.color))boundaryBatches.set(b.color,[]);
    appendTerrainBlock(boundaryBatches.get(b.color),terrain,footprint(b),b.h);
  }
  for(const [color,positions] of boundaryBatches){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:1}));
    mesh.name='Plot boundary blocks';mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
  addHome3Hedges(group,life.boundaries.filter(b=>b.lotId==='cottage-3'),terrain);
  let homeModel,home1Model;const detailed=[];
  const homes=[0xc3b598,0xa56c53,0x869b74,0xa8b5b4,0xc3a777];
  for(const p of plan.buildings){
    if(vegetableFarmDetail&&p.id==='vegetable-greenhouse')continue;
    if(p.id==='cottage-1'){home1Model=buildHome1(group,{x:p.x-p.w/2,y:terrain.padLevel[p.id],z:p.z-p.d/2});continue;}
    if(p.id==='cottage-2'){homeModel=buildHome2(group,{x:p.x+p.w/2,y:terrain.padLevel[p.id],z:p.z+p.d/2},Math.PI);continue;}
    const detail=buildDetailedBuilding(group,p,terrain);if(detail){detailed.push(detail);continue;}
    if(p.type==='factory'||p.type==='lab'||p.type==='greenhouse'||p.type==='pub'){
      const y=terrain.padLevel[p.id];
      box(BLOCK_COLORS[p.type],p.x,p.h/2+y,p.z,p.w,p.h,p.d);
      const detail=buildDetailedBuilding(group,p,terrain);if(detail){detailed.push(detail);continue;}
    if(p.type==='factory'){box(0x67736d,p.x,p.h+y+.2,p.z,p.w+.3,.4,p.d+.3);box(0x6f7773,p.x+p.w/2-2,y+p.h+2,p.z+2.7,1.4,4,1.4);}
      else if(p.type==='lab'){box(0xadc2c8,p.x,y+3.3,p.z-p.d/2-.05,p.w*.82,3.4,.15);box(0x40525c,p.x,y+p.h+.2,p.z,p.w+.3,.4,p.d+.3);}
      else if(p.type==='pub'){box(0x754f3c,p.x,y+p.h+.14,p.z,p.w+.35,.28,p.d+.4);box(0x4a6450,p.x,y+2,p.z-p.d/2-.08,3.1,.85,.18);box(0x93724f,p.x,y+.12,p.z-p.d/2-1.0,5.5,.24,1.9);}
      else {for(let dz=-p.d/2+.1;dz<p.d/2;dz+=2.6)box(0xd0d8c3,p.x,y+p.h/2,p.z+dz,p.w+.06,p.h+.1,.12);box(0xc0d4c2,p.x,y+p.h+.12,p.z,p.w+.2,.24,p.d+.2);}
      continue;
    }
    box(p.type==='home'?homes[Number(p.id.split('-')[1])-1]:BLOCK_COLORS[p.type],p.x,p.h/2+terrain.padLevel[p.id],p.z,p.w,p.h,p.d);}
  group.userData.farmsteadGrounds=buildFarmsteadGrounds(group,life,terrain);
  if(vegetableFarmDetail)group.userData.vegetableFarm=buildVegetableFarm(group,plan,life,terrain);
  for(const o of life.objects){
    if(farmRows.has(o)||oldFarmRows.has(o))continue;
    const {x,z,w,d,h,color,type}=o;
    const y=terrain.sample(x,z);
    const slopeAligned=['car','bench','crate','crop','hedge'].includes(type);
    const normal=new THREE.Vector3(terrain.sample(x-.4,z)-terrain.sample(x+.4,z),.8,terrain.sample(x,z-.4)-terrain.sample(x,z+.4)).normalize();
    const q=slopeAligned?new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),normal):null;
    const placed=(c,X,Y,Z,W,H,D)=>{const v=new THREE.Vector3(X-x,Y,Z-z);if(q)v.applyQuaternion(q);box(c,x+v.x,y+v.y,z+v.z,W,H,D,true,q);};
    if(type==='tree'){
      placed(0x77583d,x,h*.23,z,.23,h*.46,.23);
      placed(color,x,h*.70,z,w,h*.6,d);
      placed(color===0x41652d?0x5b7c3d:0x436d31,x+.18,h*.81,z-.12,w*.75,h*.38,d*.83);
    }else if(type==='car'){
      if(o.detail){
        placed(0x20262b,x,.30,z,w*.96,.24,d*.90);
        placed(color,x,.58,z,w,.51,d*.96);
        placed(color,x,1.14,z,w*.78,.21,d*.50);
        placed(0x30414d,x,.98,z,w*.76,.35,d*.54);
        placed(color,x,.83,z,w*.99,.11,d*.98);
        for(const dx of [-.72,.72])for(const dz of [-1.12,1.12])placed(0x202427,x+dx,.28,z+dz,.26,.54,.48);
        for(const dx of [-.53,.53]){placed(0xe4ddbb,x+dx,.63,z-d*.48,.30,.15,.06);placed(0x9b3632,x+dx,.63,z+d*.48,.28,.14,.06);}
        placed(0x9d9f9e,x,.37,z-d*.48,w*.91,.10,.08);
        placed(0x9d9f9e,x,.37,z+d*.48,w*.91,.10,.08);
      }else{placed(color,x,.37,z,w,.73,d);placed(0x718994,x,.86,z,w*.74,.47,d*.64);}
    }else if(type==='person'){
      placed(color,x,1.08,z,w,.66,d);placed(0xb58d6d,x,1.55,z,.24,.25,.24);
      placed(0x4c5352,x-.10,.37,z,.15,.74,.18);placed(0x4c5352,x+.10,.37,z,.15,.74,.18);
    }else if(type==='bench'){
      placed(color,x,.48,z,w,.14,d);placed(0x75614c,x,.23,z,w*.74,.46,d*.65);
    }else placed(color,x,h/2,z,w,h,d);
  }
  for(const {color,shadow,matrices} of batches.values()){
    const mesh=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color,roughness:1}),matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;
    mesh.name='Blockout volumes';mesh.castShadow=shadow;mesh.receiveShadow=true;group.add(mesh);
  }
  group.userData.navigation=addDetailedWalk(addHome1Walk(createNeighborhoodWalk(plan,life,terrain,homeModel),plan,life,terrain,home1Model),life,terrain,detailed);
  group.userData.detailed=detailed;return group;
}
