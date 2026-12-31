import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MILLHAVEN,createMillhaven} from '../src/neighborhood-millhaven.js';
import {createNavigation} from '../src/neighborhood-homes-navigation.js';
import {yardLayout} from '../src/yard-layout.js';
import {neighborhoodLayout,footprint} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
import {batchDetailedGeometry} from '../src/neighborhood-detailed-world.js';
const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan);
const make=()=>createMillhaven(new THREE.Scene());
const overlap=(a,b)=>a.x0<b.x1-1e-6&&a.x1>b.x0+1e-6&&a.z0<b.z1-1e-6&&a.z1>b.z0+1e-6;
test('Millhaven har tre individuella produktionslinjer och tre separata personalrum inom utökad tomt',()=>{
 const m=make(),b=plan.buildings.find(b=>b.id==='factory'),lot=footprint(plan.lots.find(l=>l.id===b.lot)),bounds=new THREE.Box3().setFromObject(m.root);
 assert.equal(MILLHAVEN.w,21);assert.equal(b.w,21);assert.equal(m.lines.length,3);assert.equal(new Set(m.lines.map(l=>l.title)).size,3);
 assert.deepEqual(m.rooms.map(r=>r.name),['Manager office','Break room','Locker room']);
 assert.equal(m.doors.length,5);assert.ok(bounds.max.y<=MILLHAVEN.h+.05);
 assert.ok(b.x-b.w/2+bounds.min.x>lot.x0&&b.x-b.w/2+bounds.max.x<lot.x1&&b.z-b.d/2+bounds.min.z>lot.z0&&b.z-b.d/2+bounds.max.z<lot.z1);
 assert.ok(life.surfaces.some(s=>s.buildingId===b.id&&s.type==='driveway'&&s.sign===-1&&Math.abs(s.x-(b.x-b.w/2+MILLHAVEN.doorX))<1e-6));
});
test('samtliga fem stolar har minst 65 cm utdragsyta, är rättvända och lämnar fria gångar',()=>{
 const m=make();assert.equal(m.chairClearance.length,5);
 for(const s of m.chairClearance){
  assert.ok(s.pull>=.65);assert.ok((Math.sin(s.turn)*(s.target.x-s.x)+Math.cos(s.turn)*(s.target.z-s.z))/Math.hypot(s.target.x-s.x,s.target.z-s.z)>.95);
  assert.ok(!m.colliders[0].some(r=>r!==s.body&&overlap(r,s.sweep)),s.room+' clearance blocked');
  assert.ok(!m.chairClearance.some(t=>t!==s&&overlap(t.sweep,s.sweep)),s.room+' chairs collide');
 }
 for(const r of m.walkClearance){assert.ok(Math.min(r.x1-r.x0,r.z1-r.z0)>=.8);assert.ok(!m.colliders[0].some(c=>overlap(c,r)),JSON.stringify(r)+' blocked');}
});
test('hallens två mellanliggande gångar är minst 2,25 m breda, utan skalning av maskiner',()=>{
 const m=make();
 for(let i=1;i<m.lines.length;i++)assert.ok(m.lines[i].extent.x0-m.lines[i-1].extent.x1>=2.4);
 const lanes=m.walkClearance.filter(r=>r.z1-r.z0>10&&r.x1-r.x0>=2.25);
 assert.equal(lanes.length,2);
 const n=createNavigation(m);for(const lane of lanes){const x=(lane.x0+lane.x1)/2;n.at(x,1.5);n.move(0,10.2);assert.ok(Math.abs(n.z-11.7)<.1);}
});
test('entré, lastport och personalrum öppnas med riktiga dörrar och har fri väg',()=>{
 const m=make(),n=createNavigation(m);
 function go(x,z){n.move(x-n.x,z-n.z);assert.ok(Math.hypot(x-n.x,z-n.z)<.10,JSON.stringify({want:[x,z],actual:[n.x,n.z]}));}
 n.at(MILLHAVEN.doorX,-.55);n.move(0,.95);assert.ok(n.z<.16);assert.equal(n.action({yaw:Math.PI})?.label,'Entrance');assert.ok(n.interact({yaw:Math.PI}));go(MILLHAVEN.doorX,1.10);
 for(const d of m.doors.filter(d=>d.axis==='z')){go(14.45,d.z);assert.equal(n.action({yaw:-Math.PI/2})?.label,d.label);assert.ok(n.interact({yaw:-Math.PI/2}));go(16.13,d.z);go(14.45,d.z);}
 go(14.45,1.07);go(2.6,1.07);assert.equal(n.action({yaw:0})?.label,'Loading bay');assert.ok(n.interact({yaw:0}));go(2.6,-.65);
});
test('sex separata plåtskåp öppnas och stängs genom riktiga handtag och har fri ståplats',()=>{
 const m=make(),n=createNavigation(m);assert.equal(m.furniture.targets.length,6);
 for(const t of m.furniture.targets){
  n.at(t.x,11.50);let aim=()=>({yaw:Math.atan2(-(t.x-n.x),-(t.z-n.z)),pitch:Math.atan2(t.y-1.64,Math.hypot(t.x-n.x,t.z-n.z))});
  assert.ok(!n.occupied(0,n.x,n.z));assert.equal(n.action(aim())?.d,t,t.label+' selection');assert.equal(n.interact(aim()),t);m.furniture.update(1);assert.equal(t.amount,1);
  assert.ok(!n.occupied(0,n.x,n.z));assert.equal(n.action(aim())?.d,t,t.label+' open selection');assert.equal(n.interact(aim()),t);m.furniture.update(1);assert.equal(t.amount,0);
 }
});
test('tillverkningshallens maskiner, fasad och tak batchas, men rörliga dörrar och skåp behålls',()=>{
 const m=make();m.batchStatics();batchDetailedGeometry(m.root);let count=0;m.root.traverse(o=>{if(o.isMesh)count++;});
 assert.ok(count<230,'mesh count '+count);assert.ok(m.doors.every(d=>d.pivot.parent&&d.pivot.children.length));assert.ok(m.furniture.targets.every(t=>t.ring.parent&&t.hinges[0].pivot.parent));
});
test('ordinarie kvarter registrerar fabriken som besöksbar och känner igen entrén',()=>{
 const world=buildNeighborhoodBlockout(new THREE.Scene(),max,terrain),nav=world.userData.navigation,e=nav.details.find(e=>e.b.id==='factory');assert.ok(e);
 const p={x:e.origin.x+MILLHAVEN.doorX,z:e.origin.z-.55,yaw:Math.PI,pitch:0,homeFloor:0};assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));nav.move(p,0,1.35);assert.ok(nav.inside(p));assert.ok(nav.height(p)>e.origin.y+.04);
});
