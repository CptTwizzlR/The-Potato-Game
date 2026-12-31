import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {yardLayout} from '../src/yard-layout.js';
import {neighborhoodLayout,footprint,overlaps,containsRect} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {buildVegetableFarm,vegetableCropRows,GREENHOUSE_WORK_LAYOUT} from '../src/neighborhood-vegetable-farm.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
const starter={shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},max=yardLayout(starter,{field:true,land:true,annex:true});
const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan);
const b=plan.buildings.find(o=>o.id==='vegetable-greenhouse'),lot=plan.lots.find(o=>o.id==='vegetable-farm');
test('grönsaksgården behåller 27×20m tomt, 7×13m växthus och två fält, inga intrång',()=>{
 assert.equal(lot.w*lot.d,540);assert.equal(b.w*b.d,91);
 const fields=life.surfaces.filter(s=>s.type==='vegetable-field');assert.equal(fields.length,2);
 const rows=vegetableCropRows(life);assert.equal(rows.length,12);
 for(const row of rows){assert.ok(fields.some(f=>containsRect(footprint(f),footprint(row))));assert.ok(!overlaps(footprint(b),footprint(row)));}
 const root=buildVegetableFarm(new THREE.Scene(),plan,life,terrain);
 assert.equal(root.userData.rows,rows.length);
 const shell=root.getObjectByName('Glazed working greenhouse');
 assert.equal(shell.position.y,terrain.padLevel[b.id]);
 const glass=shell.children.filter(o=>o.material?.transparent);
 assert.equal(glass.length,2);
 assert.ok(glass.every(o=>o.material.opacity<.3&&!o.material.depthWrite&&!o.castShadow));
 // Planteringsbänkar och växter är faktiska modeller under taket; inga blockerande tillägg utanför växthuset.
 assert.ok(shell.children.some(o=>o.isInstancedMesh&&o.name.includes('leaf')&&o.count>200));
 const ridge=root.children.filter(o=>o.name==='Terrain-following vegetable row');assert.equal(ridge.length,12);
 for(const mesh of ridge){
  const pos=mesh.geometry.attributes.position;
  for(let i=0;i<pos.count;i++) {
   const x=pos.getX(i),z=pos.getZ(i),h=pos.getY(i)-terrain.sample(x,z);
   assert.ok(h>=.06&&h<=.19,'Jorden ska följa terrängen');
   const rect={x0:x,x1:x,z0:z,z1:z};assert.ok(containsRect(footprint(lot),rect));
  }
 }
 assert.equal(root.userData.fenceSections,life.boundaries.filter(o=>o.lotId===lot.id).length);
});
test('visuellt växthus ersätter blockout i värld och befintlig uppfart/kollision är densamma',()=>{
 const scene=new THREE.Scene(),group=buildNeighborhoodBlockout(scene,max,terrain);
 const nav=group.userData.navigation,drive=life.surfaces.find(s=>s.type==='driveway'&&s.buildingId===b.id);
 assert.ok(group.getObjectByName('Vegetable farm detailed environment'));assert.ok(drive.axis==='x');
 const p={x:b.x+b.w/2+.6,z:b.z,yaw:Math.PI/2};
 nav.move(p,-1,0);assert.ok(p.x>=b.x+b.w/2+.28&&p.x<b.x+b.w/2+.6,'befintlig byggnadskollision');
 const q={x:drive.x+drive.w/2+.17,z:drive.z,yaw:Math.PI/2};
 nav.move(q,-1,0);assert.ok(q.x<drive.x+drive.w/2-.65,'befintlig infart är fri');
});
test('växthusets arbetsbänkar lämnar tvärgång vid sidoentré samt gång runt varje bänkrad',()=>{
 const w=GREENHOUSE_WORK_LAYOUT,half=b.w/2-.10,d=b.d/2-.08;
 assert.ok(half-w.benchX-w.benchWidth/2-.065>=.80,'Gång längs glasvägg');
 assert.ok(2*w.benchX-w.benchWidth>=2.4,'Bred mittgång');
 assert.ok(w.benchZ[1]-w.benchZ[0]-w.benchDepth>=.80,'Minst 80 cm mellan bänkar');
 assert.ok(w.benchZ[2]-w.benchZ[1]-w.benchDepth>=2.0,'Tvärgång över två meter');
 const before=w.benchZ[1]+w.benchDepth/2,after=w.benchZ[2]-w.benchDepth/2;
 assert.ok(before<0&&after>1.3,'Sidoentrén möter öppen tvärgång i stället för en bänk');
 assert.ok(d-w.pottingEndOffset-w.pottingDepth/2-(w.benchZ[2]+w.benchDepth/2)>=.9,'Arbetsyta framför planteringsbord');
 assert.ok(w.cratesX[1]-w.cratesX[0]-w.crateWidth>2.5,'Korgarna står ur mittgången');
});
