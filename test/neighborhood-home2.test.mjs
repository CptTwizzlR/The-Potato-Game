import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HOME2,HOME2_OPENINGS,buildHome2} from '../src/neighborhood-home2.js';
import {neighborhoodLayout} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {yardLayout} from '../src/yard-layout.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
test('referenshusets yttermått är 7,5 × 6,2 m och planritningens entré ligger vid uppfarten',()=>{
  const plan=neighborhoodLayout(max),b=plan.buildings.find(b=>b.id==='cottage-2');
  assert.deepEqual([b.w,b.d,b.h],[HOME2.w,HOME2.d,HOME2.h]);
  assert.equal(2*b.w*b.d,93);
  const a=neighborhoodLifeLayout(max,plan).surfaces.find(s=>s.type==='driveway'&&s.buildingId===b.id);
  assert.equal(a.axis,'z');assert.equal(a.sign,-1);
  assert.ok(Math.abs(a.x-(b.x+b.w/2-HOME2.doorX))<1e-8);
  assert.equal(HOME2_OPENINGS.filter(x=>x.kind==='door').length,1);
  for(const o of HOME2_OPENINGS){
    assert.ok(o.start>0&&o.end<=(['front','back'].includes(o.side)?b.w:b.d));
    assert.ok(o.bottom>=(o.floor?HOME2.upper:HOME2.ground)&&o.top<(o.floor?HOME2.eaves:HOME2.upper));
  }
});
test('referenshuset har individuella våningar, tak, trappa och möbler med separata skärningsvyer',()=>{
  const scene=new THREE.Scene(),h=buildHome2(scene);
  for(const k of ['roof','level0','level1','stairs','interior0','interior1','furniture0','furniture1'])
    assert.ok(h.groups[k].children.length>0,k);
  for(const g of Object.values(h.groups))g.traverse(m=>{if(m.isInstancedMesh){assert.ok(m.count>0);for(const n of m.instanceMatrix.array)assert.ok(Number.isFinite(n))}});
  h.setView('ground');assert.equal(h.groups.roof.visible,false);assert.equal(h.groups.level1.visible,false);assert.equal(h.groups.furniture0.visible,true);
  h.setView('upper');assert.equal(h.groups.level1.visible,true);assert.equal(h.groups.furniture1.visible,true);assert.equal(h.groups.furniture0.visible,false);
  h.setView('exterior');for(const g of Object.values(h.groups))assert.ok(g.visible);
});
test('Home 2 bevaras i kvarteret och modellen står på rätt husgrund',()=>{
  const world=new THREE.Scene(),p=neighborhoodLayout(max),t=createNeighborhoodTerrain(max,p),b=p.buildings.find(o=>o.id==='cottage-2');
  buildNeighborhoodBlockout(world,max,t);
  let count=0;world.traverse(o=>{if(o.name==='Home 2 · reference house'){
    count++;assert.equal(o.position.x,b.x+b.w/2);assert.equal(o.position.y,t.padLevel[b.id]);assert.equal(o.position.z,b.z+b.d/2);assert.equal(o.rotation.y,Math.PI);
  }});
  assert.equal(count,1);
});

test('Home 2 har två garderober, fyra lådor och två köksskåp med åtkomliga handtag och samma ugnsmodell',async()=>{
 const {home2FurnitureTarget}=await import('../src/neighborhood-home2-finish.js');
 const {houseSpace}=await import('../src/neighborhood-walk.js');
 const scene=new THREE.Scene(),h=buildHome2(scene),ts=h.furniture.targets;
 assert.equal(ts.filter(t=>t.kind==='wardrobe').length,2);assert.equal(ts.filter(t=>t.kind==='drawer').length,4);assert.equal(ts.filter(t=>t.kind==='cupboard').length,2);
 for(const t of ts){
  let found=false;
  for(let dist=.42;dist<1.10&&!found;dist+=.08)for(let dx=-.4;dx<=.4;dx+=.1){
   const x=t.x+dx,z=t.z+t.dir*dist;
   if(houseSpace(x,z,t.floor,true).some(b=>x>b.x0-.225&&x<b.x1+.225&&z>b.z0-.225&&z<b.z1+.225))continue;
   const p={homeFloor:t.floor,yaw:Math.atan2(t.x-x,t.z-z),pitch:Math.atan2(t.y-(t.floor?4.2:1.81),Math.hypot(t.x-x,t.z-z))};
   if(home2FurnitureTarget(ts,{x,z},p)!==t)continue;
   assert.notEqual(home2FurnitureTarget(ts,{x,z},{...p,homeFloor:1-t.floor}),t);found=true;break;
  }
  assert.ok(found,t.label+' '+t.x);
  t.open=true;h.updateDoor(1);assert.equal(t.amount,1);
  if(t.hinges)assert.ok(t.hinges.every(v=>Math.abs(v.pivot.rotation.y)>1.7));else assert.ok(Math.abs(t.slide.position.z-.244)<1e-8);
  t.open=false;h.updateDoor(1);assert.equal(t.amount,0);
 }
 assert.equal(h.doorOpen,false);assert.equal(typeof h.updateOven,'function');
});

test('badrummets porslin har verkliga fördjupningar och duschen behåller fysisk yta', async()=>{
 const {buildHome2Bathroom}=await import('../src/neighborhood-home2-bathroom.js');
 const scene=new THREE.Scene(),room=buildHome2Bathroom(scene,HOME2.ground);scene.updateMatrixWorld(true);
 for(const name of ['Hollow ceramic wash basin','Hollow toilet bowl']){
  const bowl=room.getObjectByName(name);assert.ok(bowl);
  const bounds=new THREE.Box3().setFromObject(bowl),c=bounds.getCenter(new THREE.Vector3());
  const ray=new THREE.Raycaster(new THREE.Vector3(c.x+.004,bounds.max.y+.2,c.z+.004),new THREE.Vector3(0,-1,0));
  const hits=ray.intersectObject(bowl);assert.ok(hits.length>0,name);
  assert.ok(hits[0].point.y<bounds.max.y-.07,name+' har en faktisk hålighet');
 }
 for(const name of ['Rounded vanity carcass','Rounded shower tray','Hollow toilet bowl']){
  const bb=new THREE.Box3().setFromObject(room.getObjectByName(name));
  assert.ok(bb.min.x>=4.56&&bb.max.x<=7.30&&bb.min.z>=.20&&bb.max.z<=1.85,name);
 }
 const screen=room.getObjectByName('Clear shower door');assert.ok(screen.material.transparent);assert.equal(screen.material.depthWrite,false);
 assert.ok(room.children.some(m=>m.name==='Batched bathroom tiles'));
});
