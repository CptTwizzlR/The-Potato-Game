import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MILLHAVEN,createMillhaven} from '../src/neighborhood-millhaven.js';
import {createOfficeNavigation} from '../src/neighborhood-office-walk.js';
import {yardLayout} from '../src/yard-layout.js';
import {neighborhoodLayout,footprint,MILLHAVEN_STAIR} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {makeTerrainMesh,appendTerrainRect} from '../src/neighborhood-terrain-mesh.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
import {batchDetailedGeometry} from '../src/neighborhood-detailed-world.js';
const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan);
const make=()=>createMillhaven(new THREE.Scene());
const overlap=(a,b)=>a.x0<b.x1-1e-6&&a.x1>b.x0+1e-6&&a.z0<b.z1-1e-6&&a.z1>b.z0+1e-6;
function go(n,x,z){n.move(x-n.x,z-n.z);assert.ok(Math.hypot(x-n.x,z-n.z)<.10,JSON.stringify({want:[x,z],actual:[n.x,n.z],floor:n.floor,flight:n.flight}));}
function climb(n,up){const S=MILLHAVEN_STAIR,left=(S.x0+S.split)/2,right=(S.split+S.x1)/2,expected=n.floor+(up?1:-1);go(n,up?left:right,5.69);go(n,up?left:right,1.96);assert.notEqual(n.flight,null);go(n,up?right:left,1.96);go(n,up?right:left,5.69);assert.equal(n.floor,expected);assert.equal(n.flight,null);}
test('Millhaven har tre individuella produktionslinjer och tio riktiga rum på tre separata våningsplan',()=>{
 const m=make(),b=plan.buildings.find(b=>b.id==='factory'),lot=footprint(plan.lots.find(l=>l.id===b.lot)),bounds=new THREE.Box3().setFromObject(m.root);
 assert.equal(MILLHAVEN.w,23);assert.equal(b.w,23);assert.equal(m.lines.length,3);assert.equal(new Set(m.lines.map(l=>l.title)).size,3);
 assert.deepEqual(m.levels[1].rooms.map(r=>r.name),['Planning office','Manager office']);
 assert.deepEqual(m.levels[-1].rooms.map(r=>r.name),['Break room','Locker room','Parts storage','Maintenance workshop','Electrical room','Materials archive']);
 assert.equal(m.levels[0].doors.filter(d=>d.axis==='x').length,3);assert.deepEqual(m.levels[0].rooms.map(r=>r.name),['Tool crib','Dispatch office']);assert.ok(bounds.max.y<=MILLHAVEN.h+.05);assert.ok(bounds.min.y< -3);
 assert.ok(b.x-b.w/2+bounds.min.x>lot.x0&&b.x-b.w/2+bounds.max.x<lot.x1&&b.z-b.d/2+bounds.min.z>lot.z0&&b.z-b.d/2+bounds.max.z<lot.z1);
 assert.ok(life.surfaces.some(s=>s.buildingId===b.id&&s.type==='driveway'&&s.sign===-1&&Math.abs(s.x-(b.x-b.w/2+MILLHAVEN.doorX))<1e-6));
});
test('samtliga sju stolar har minst 65 cm utdragsyta, är rättvända och lämnar fria gångar',()=>{
 const m=make();assert.equal(m.chairClearance.length,7);
 for(const s of m.chairClearance){
  assert.ok(s.pull>=.65);assert.ok((Math.sin(s.turn)*(s.target.x-s.x)+Math.cos(s.turn)*(s.target.z-s.z))/Math.hypot(s.target.x-s.x,s.target.z-s.z)>.95);
  assert.ok(!m.colliders[s.floor].some(r=>r!==s.body&&overlap(r,s.sweep)),s.room+' clearance blocked');
  assert.ok(!m.chairClearance.some(t=>t!==s&&t.floor===s.floor&&overlap(t.sweep,s.sweep)),s.room+' chairs collide');
 }
 for(const r of m.walkClearance){assert.ok(Math.min(r.x1-r.x0,r.z1-r.z0)>=.8);assert.ok(!m.colliders[r.floor??0].some(c=>overlap(c,r)),JSON.stringify(r)+' blocked');}
});
test('hallens två breda huvudgångar har minst 3,40 m fri passage längs hela linjen',()=>{
 const m=make();
 for(let i=1;i<m.lines.length;i++)assert.ok(m.lines[i].extent.x0-m.lines[i-1].extent.x1>=3.59);
 const lanes=m.walkClearance.filter(r=>(r.floor??0)===0&&r.z1-r.z0>10&&r.x1-r.x0>=3.39);assert.equal(lanes.length,2);
 const n=createOfficeNavigation(m);for(const lane of lanes){const x=(lane.x0+lane.x1)/2;n.at(x,1.5);go(n,x,11.7);}
});
test('personalingång, lastport och bakdörr öppnas och går att passera från gården',()=>{
 const m=make(),n=createOfficeNavigation(m);
 for(const d of m.levels[0].doors.filter(d=>d.axis==='x')){const north=d.fixed<1,z=north?-.55:MILLHAVEN.d+.55;n.at(d.x,z);n.move(0,north?.95:-.95);assert.ok(north?n.z<.16:n.z>MILLHAVEN.d-.16);assert.equal(n.action({yaw:north?Math.PI:0})?.label,d.label);assert.ok(n.interact({yaw:north?Math.PI:0}));go(n,d.x,north?1.09:MILLHAVEN.d-1.09);go(n,d.x,z);}
});
test('fysisk U-trappa från markplanet till kontor och källare; alla tio rum kan nås',()=>{
 const m=make(),n=createOfficeNavigation(m);n.at(18.05,5.69);for(const d of m.levels[0].doors.filter(d=>d.axis==='z')){go(n,18.05,d.z);assert.equal(n.action({yaw:-Math.PI/2})?.label,d.label);assert.ok(n.interact({yaw:-Math.PI/2}));go(n,19.65,d.z);go(n,18.05,d.z);}go(n,18.05,5.69);climb(n,true);
 assert.ok(n.y>4.7);go(n,18.05,5.69);
 for(const d of m.levels[1].doors){go(n,18.05,d.z);assert.equal(n.action({yaw:-Math.PI/2})?.label,d.label);assert.ok(n.interact({yaw:-Math.PI/2}));go(n,19.65,d.z);go(n,18.05,d.z);}
 go(n,18.05,5.69);climb(n,false);assert.equal(n.floor,0);climb(n,false);assert.ok(n.y<0);go(n,21.46,6.65);
 for(const d of m.levels[-1].doors){go(n,d.x,6.65);const front=d.fixed<6;assert.equal(n.action({yaw:front?0:Math.PI})?.label,d.label);assert.ok(n.interact({yaw:front?0:Math.PI}));go(n,d.x,front?4.92:8.33);go(n,d.x,6.65);}
 go(n,21.46,6.65);go(n,21.46,5.69);climb(n,true);assert.equal(n.floor,0);
});
test('sex separata plåtskåp öppnas och stängs genom riktiga handtag på rätt våning',()=>{
 const m=make(),n=createOfficeNavigation(m);assert.equal(m.furniture.targets.length,6);
 for(const t of m.furniture.targets){
  n.at(t.x,1.85,-1);let aim=()=>({yaw:Math.atan2(-(t.x-n.x),-(t.z-n.z)),pitch:Math.atan2(t.y-1.64,Math.hypot(t.x-n.x,t.z-n.z))});
  assert.ok(!n.occupied(-1,n.x,n.z));assert.equal(n.action(aim())?.d,t,t.label+' selection');assert.equal(n.interact(aim()),t);m.furniture.update(1);assert.equal(t.amount,1);
  assert.equal(n.action(aim())?.d,t,t.label+' open selection');assert.equal(n.interact(aim()),t);m.furniture.update(1);assert.equal(t.amount,0);
  n.at(t.x,1.85,0);assert.notEqual(n.action(aim())?.d,t);
 }
});
test('tomtstaket har separata öppningar för personal och last, och källartrappans markhål är verkligt',()=>{
 const b=plan.buildings.find(b=>b.id==='factory'),lot=plan.lots.find(l=>l.id===b.lot),f=life.boundaries.filter(r=>r.lotId==='factory'),drives=life.surfaces.filter(s=>s.type==='driveway'&&s.buildingId==='factory');
 assert.equal(drives.length,2);assert.ok(f.length>=5);assert.ok(f.every(r=>drives.every(d=>!overlap(footprint(r),footprint(d)))));assert.ok(f.some(r=>r.z>lot.z)&&f.some(r=>r.z<lot.z)&&f.some(r=>r.x<lot.x)&&f.some(r=>r.x>lot.x));
 const e=terrain.excavations[0],mesh=makeTerrainMesh(terrain,new THREE.MeshStandardMaterial()),arr=mesh.geometry.index.array,pos=mesh.geometry.attributes.position;
 const x=(e.x0+e.x1)/2,z=(e.z0+e.z1)/2;mesh.updateMatrixWorld();const ray=new THREE.Raycaster(new THREE.Vector3(x,40,z),new THREE.Vector3(0,-1,0));assert.equal(ray.intersectObject(mesh).length,0);
 const paved=[];appendTerrainRect(paved,terrain,footprint(b),.055);assert.ok(paved.length>0);for(let i=0;i<paved.length;i+=9){const cx=(paved[i]+paved[i+3]+paved[i+6])/3,cz=(paved[i+2]+paved[i+5]+paved[i+8])/3;assert.ok(!(cx>e.x0&&cx<e.x1&&cz>e.z0&&cz<e.z1));}
});
test('fabrikens tre våningar batchas men rörliga dörrar och skåp behålls',()=>{
 const m=make();m.batchStatics();batchDetailedGeometry(m.root);let count=0;m.root.traverse(o=>{if(o.isMesh)count++;});
 assert.ok(count<430,'mesh count '+count);assert.ok(m.doors.every(d=>d.pivot.parent&&d.pivot.children.length));assert.ok(m.furniture.targets.every(t=>t.ring.parent&&t.hinges[0].pivot.parent));
});
test('ordinarie kvarter registrerar fabriken, dörr och fysisk trappa ner och upp',()=>{
 const world=buildNeighborhoodBlockout(new THREE.Scene(),max,terrain),nav=world.userData.navigation,e=nav.details.find(e=>e.b.id==='factory');assert.ok(e);
 const p={x:e.origin.x+MILLHAVEN.doorX,z:e.origin.z-.55,yaw:Math.PI,pitch:0,homeFloor:0};assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));nav.move(p,0,1.35);assert.ok(nav.inside(p));assert.ok(nav.height(p)>e.origin.y+.04);
 function g(x,z){nav.move(p,e.origin.x+x-p.x,e.origin.z+z-p.z);assert.ok(Math.hypot(p.x-e.origin.x-x,p.z-e.origin.z-z)<.1);}
 g(18.05,5.69);g(21.46,5.69);g(21.46,1.96);g(19.85,1.96);g(19.85,5.69);assert.equal(p.homeFloor,-1);assert.ok(nav.height(p)<e.origin.y-2.9);assert.ok(nav.inside(p));g(19.85,1.96);g(21.46,1.96);g(21.46,5.69);assert.equal(p.homeFloor,0);
});
