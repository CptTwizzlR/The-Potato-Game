import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {yardLayout} from '../src/yard-layout.js';
import {neighborhoodLayout,footprint} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
import {createWarehouse,WAREHOUSES} from '../src/neighborhood-warehouses.js';
import {createNavigation} from '../src/neighborhood-homes-navigation.js';

const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan);
test('båda lagren behåller tomt och tidigare fotavtryck, med öppningsbara portar och riktiga infarter',()=>{
 const scene=new THREE.Scene(),group=buildNeighborhoodBlockout(scene,max,terrain),nav=group.userData.navigation;
 for(const [id,s] of Object.entries(WAREHOUSES)){
  const e=nav.details.find(e=>e.b.id===id);assert.ok(e,id);
  const lot=footprint(plan.lots.find(l=>l.id===e.b.lot)),bounds=new THREE.Box3().setFromObject(e.model.root);
  assert.ok(bounds.min.x>=lot.x0&&bounds.max.x<=lot.x1,id+' x');assert.ok(bounds.min.z>=lot.z0&&bounds.max.z<=lot.z1,id+' z');
  assert.equal(e.origin.y,terrain.padLevel[id]);assert.equal(e.b.w,s.west?s.d:s.w);assert.equal(e.b.d,s.west?s.w:s.d);
  const driveway=life.surfaces.find(a=>a.buildingId===id&&a.type==='driveway');assert.ok(driveway,id);assert.equal(driveway.sign,s.sign);assert.equal(driveway.axis,s.west?'x':'z');assert.equal(s.west?driveway.z:driveway.x,s.west?e.origin.z+s.w-s.doorX:e.origin.x+s.doorX);
  const F=s.sign<0?.16:s.d-.16,inner=z=>s.sign<0?z:s.d-z;
  const at=(x,z)=>s.west?{x:e.origin.x+z,z:e.origin.z+s.w-x}:{x:e.origin.x+x,z:e.origin.z+z};
  const face=s.west?-Math.PI/2:(s.sign<0?Math.PI:0);
  const p={...at(s.doorX,F+s.sign*.90),yaw:face,homeFloor:0};
  const enter=d=>nav.move(p,s.west?-s.sign*d:0,s.west?0:-s.sign*d);
  enter(2.5);assert.equal(nav.inside(p),false,id+' closed');
  assert.ok(nav.doorTarget(p),id);assert.equal(nav.describe(p).name,'Entrance');assert.ok(nav.toggle(p));enter(1.05);assert.ok(nav.inside(p),id+' open');
  assert.ok(Math.abs(nav.height(p)-e.origin.y-s.ground)<.001);
  const walk=(x,z)=>{const a=at(x,z);nav.move(p,a.x-p.x,a.z-p.z);assert.ok(Math.hypot(p.x-a.x,p.z-a.z)<.09,JSON.stringify({id,want:[x,z],now:s.west?[s.w-(p.z-e.origin.z),p.x-e.origin.x]:[p.x-e.origin.x,p.z-e.origin.z]}));};
  walk(s.w/2,inner(s.d-2.16));
  walk(s.w/2,inner(s.d-3.63));walk(s.w-1.17,inner(s.d-3.63));p.yaw=face;
  assert.ok(nav.doorTarget(p),id+' office');assert.equal(nav.describe(p).name,'Dispatch office');assert.ok(nav.toggle(p));walk(s.w-1.17,inner(s.d-2.10));assert.ok(nav.inside(p));
  walk(s.w-1.17,inner(s.d-3.63));walk(s.w/2,inner(s.d-3.63));walk(s.w/2,inner(.73));
  walk(s.w/2,F+s.sign*.40);assert.ok(!nav.inside(p));
  // Lastporten kan nås från fasaden och är en egen separat öppning.
  walk(s.w/2,F+s.sign*.85);walk(2.76,F+s.sign*.85);walk(2.76,F+s.sign*.40);p.yaw=face;
  assert.ok(nav.doorTarget(p));assert.equal(nav.describe(p).name,'Loading bay 1');assert.ok(nav.toggle(p));
  walk(2.76,inner(1.0));assert.ok(nav.inside(p));
 }
});
test('lagrens glas, fyra oberoende dörrar och fällbara rullportar håller sig under valvet',()=>{
 for(const id of Object.keys(WAREHOUSES)){
  const model=createWarehouse(new THREE.Scene(),id),s=model.s;
  assert.equal(model.doors.length,4);let panes=0,racks=0;model.root.traverse(m=>{if(m.name==='Real glass pane'&&m.material.transparent)panes++;if(m.name==='Heavy-duty pallet rack')racks++;});assert.ok(panes>=8);assert.equal(racks,4);
  for(const d of model.doors){assert.ok(d.pivot.parent);model.toggleDoor(d);assert.ok(d.open);if(d.slide){assert.ok(d.pivot.scale.y<.10);const q=new THREE.Box3().setFromObject(d.pivot);assert.ok(q.max.y<s.h);}else assert.ok(Math.abs(d.pivot.rotation.y)>1);model.toggleDoor(d);assert.equal(d.pivot.position.y,0);assert.equal(d.pivot.scale.y,1);assert.equal(d.pivot.rotation.y,0);}
 }
});

test('pallställ, kontorsstol och arkiv har fysisk användningsyta i båda lagren',()=>{
 for(const [id,s] of Object.entries(WAREHOUSES)){
  const model=createWarehouse(new THREE.Scene(),id);model.root.updateMatrixWorld(true);
  // Mät verkliga visualiseringar i den lokala planlösningen, även det vridna lagret.
  const rectOf=m=>{const b=new THREE.Box3().setFromObject(m);return s.west?{x0:s.w-b.max.z,x1:s.w-b.min.z,z0:b.min.x,z1:b.max.x}:{x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z};};
  const racks=[];model.root.traverse(m=>{if(m.name==='Heavy-duty pallet rack')racks.push(rectOf(m));});racks.sort((a,b)=>a.x0-b.x0);
  assert.equal(racks.length,4);
  for(let i=1;i<racks.length;i++)assert.ok(racks[i].x0-racks[i-1].x1>=.80,id+' fri pallställsgång '+i);
  const chair=rectOf(model.root.getObjectByName('Desk chair')),desk=rectOf(model.root.getObjectByName('Desk top')),file=rectOf(model.root.getObjectByName('Filing cabinet'));
  assert.ok(chair.z0-(s.d-2.93+.12)>=.75,id+' utdragsyta bakom stolen'); // innerkant av expeditionsväggen
  assert.ok(chair.x0-file.x1>=.85,id+' fri yta framför arkivskåpet även med utdragen stol');
  assert.ok(s.w-.28-desk.x1>=.80,id+' passage på höger sida om skrivbordet');
  assert.ok(desk.z0-chair.z1>=.20,id+' knäutrymme vid skrivbordet');
  // Verifiera sidogångarna i faktisk spelarkollision, inte bara på en bild.
  for(const d of model.doors)if(!d.open)model.toggleDoor(d);
  const n=createNavigation(model),point=(x,z)=>s.west?{x:z,z:s.w-x}:{x,z};
  const follow=(path)=>{const a=point(...path[0]);n.at(a.x,a.z);assert.ok(!n.occupied(0,n.x,n.z));for(const p of path.slice(1)){const b=point(...p);n.move(b.x-n.x,b.z-n.z);assert.ok(Math.hypot(n.x-b.x,n.z-b.z)<.06,id+' fri gång '+p);}};
  const z0=racks[0].z0-.30,z1=racks[0].z1+.30,left=(racks[0].x1+racks[1].x0)/2,right=(racks[2].x1+racks[3].x0)/2;
  for(const x of [left,right])follow([[s.w/2,z0],[x,z0],[x,z1],[s.w/2,z1]]);
  follow([[s.w-1.17,s.d-3.63],[s.w-1.17,s.d-1.45],[s.w-1.17,s.d-.70]]);
 }
});
