import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createObsidian,OBSIDIAN} from '../src/neighborhood-obsidian.js';
import {createOfficeNavigation} from '../src/neighborhood-office-walk.js';
import {yardLayout} from '../src/yard-layout.js';
import {neighborhoodLayout,footprint,containsRect,overlaps,detailedOrigin,OBSIDIAN_STAIR as S,OBSIDIAN_LIFT as L} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {makeTerrainMesh} from '../src/neighborhood-terrain-mesh.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
import {batchDetailedGeometry} from '../src/neighborhood-detailed-world.js';
const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan);
const make=()=>createObsidian(new THREE.Scene());
const go=(n,x,z)=>{n.move(x-n.x,z-n.z);assert.ok(Math.hypot(n.x-x,n.z-z)<.11,JSON.stringify({want:[x,z],got:[n.x,n.z],floor:n.floor,flight:n.flight}));};
const E=(n,name,yaw)=>{assert.equal(n.action({yaw})?.label,name);assert.ok(n.interact({yaw}),name);};
const tick=n=>{for(let i=0;i<100;i++)n.update(.1);};
const entry=(n)=>{n.at(8.15,2.0);E(n,'Entrance',Math.PI);go(n,8.15,3.8);};
const checkin=n=>{go(n,9.79,3.65);E(n,'Guard reception',-Math.PI/2);go(n,9.79,5.53);E(n,'Security checkpoint',-Math.PI/2);go(n,12.9,5.53);E(n,'Research access',Math.PI);go(n,12.9,7.5);};
const core=n=>{go(n,18.15,8.35);E(n,'Staff lobby',Math.PI);go(n,18.15,9.8);E(n,'Vertical core',Math.PI);go(n,18.15,11.75);};
function climb(n,up){const left=(S.x0+S.split)/2,right=(S.split+S.x1)/2,expected=n.floor+(up?1:-1);go(n,up?left:right,11.78);go(n,up?left:right,15.95);assert.notEqual(n.flight,null);go(n,up?right:left,15.95);go(n,up?right:left,11.78);assert.equal(n.floor,expected);assert.equal(n.flight,null);}
test('Obsidian: 19 rum på tre plan, källare större än markplanet och glasad balkong',()=>{
 const m=make(),b=plan.buildings.find(b=>b.id==='robotics-lab'),lot=plan.lots.find(x=>x.id===b.lot),o=detailedOrigin(b);
 assert.equal(b.w*b.d,266);assert.equal(OBSIDIAN.w*OBSIDIAN.d,418);assert.equal(m.rooms.length,19);
 assert.ok(m.insideAt(.5,.5,-1)&&!m.insideAt(.5,.5,0));assert.ok(!m.insideAt(8,13,1)&&m.insideAt(8,13,0));assert.ok(m.insideAt(8,7.6,1));
 const q=footprint(lot);assert.ok(o.x>q.x0&&o.x+22<q.x1&&o.z>q.z0&&o.z+19<q.z1);
 assert.ok(life.boundaries.filter(x=>x.lotId===b.lot).length>=4);assert.ok(life.surfaces.some(s=>s.buildingId===b.id&&s.type==='driveway'&&s.sign===-1&&Math.abs(s.x-o.x-8.15)<1e-6));
});
test('Receptionen är öppen men forskningsslussen kräver incheckning; dörrarna slussar i turordning',()=>{
 const m=make(),n=createOfficeNavigation(m);entry(n);go(n,9.79,5.53);
 assert.equal(n.action({yaw:-Math.PI/2}).prompt,'Access restricted · check in at reception');assert.equal(n.interact({yaw:-Math.PI/2}),null);
 n.move(2,0);assert.ok(n.x<10.5);go(n,9.79,5.53);checkin(n);
 assert.equal(m.tour,true);assert.equal(m.doors.find(d=>d.label==='Security checkpoint').open,false);assert.equal(m.doors.find(d=>d.label==='Research access').open,true);
});
test('Fysiska U-trappor går från G till 01 och ned till B1 utan att gå ut i hallens öppning',()=>{
 const m=make(),n=createOfficeNavigation(m);entry(n);checkin(n);core(n);climb(n,true);go(n,18.15,11.78);climb(n,false);climb(n,false);assert.ok(n.y<0);climb(n,true);assert.equal(n.floor,0);
});
test('Hissens golvval cyklar även B1, och kabinen går till alla tre våningarna',()=>{
 const m=make(),n=createOfficeNavigation(m);entry(n);checkin(n);core(n);
 go(n,19.44,11.78);E(n,'Elevator',Math.PI);tick(n);go(n,19.44,13.3);
 assert.equal(n.action().prompt,'Q select floor · E ride to floor 2');assert.ok(n.cycleLift());assert.equal(n.action().prompt,'Q select floor · E ride to B1');
 E(n,'Elevator',Math.PI);tick(n);assert.equal(n.floor,-1);go(n,19.44,11.78);
 go(n,19.44,13.3);assert.equal(n.action().prompt,'Q select floor · E ride to floor 1');n.cycleLift();assert.equal(n.action().prompt,'Q select floor · E ride to floor 2');E(n,'Elevator',Math.PI);tick(n);assert.equal(n.floor,1);go(n,19.44,11.78);
});
test('Alla rum har kollisionssäker gångväg från rätt vånings korridor',()=>{
 const m=make(),n=createOfficeNavigation(m);m.grantAccess();for(const d of m.doors){d.open=true;} // Endast geometrisk test: samtliga dörröppningar passeras i BFS.
 const step=.15,key=(i,j)=>i+','+j;
 for(const f of [-1,0,1]){const start=f<0?[17.3,9.3]:f===0?[12.9,7.5]:[12.9,7.5],i0=Math.round(start[0]/step),j0=Math.round(start[1]/step),queue=[[i0,j0]],seen=new Set([key(i0,j0)]);
 for(let k=0;k<queue.length;k++){const [i,j]=queue[k];for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const I=i+di,J=j+dj,x=I*step,z=J*step,K=key(I,J);if(seen.has(K)||!m.insideAt(x,z,f)||n.occupied(f,x,z))continue;seen.add(K);queue.push([I,J]);}}
 for(const r of m.levels[f].rooms){assert.ok(queue.some(([i,j])=>i*step>r.x0+.25&&i*step<r.x1-.25&&j*step>r.z0+.25&&j*step<r.z1-.25),r.name+' saknar gångväg');}
 }
});
test('Både hiss- och trappschakt har faktiska marköppningar och statisk batchning bevarar rörliga dörrar',()=>{
 const land=makeTerrainMesh(terrain,new THREE.MeshStandardMaterial());land.updateMatrixWorld();for(const r of terrain.excavations.slice(-2)){const ray=new THREE.Raycaster(new THREE.Vector3((r.x0+r.x1)/2,40,(r.z0+r.z1)/2),new THREE.Vector3(0,-1,0));assert.equal(ray.intersectObject(land).length,0);}
 const m=make();m.batchStatics();batchDetailedGeometry(m.root);assert.ok(m.doors.every(d=>d.pivot.parent&&d.pivot.children.length));assert.ok(m.levels[-1].liftDoors.p1.parent);
});
test('Ordinarie kvarter registrerar Obsidian, verklig entré och källarens yta utanför husets fotavtryck',()=>{
 const world=buildNeighborhoodBlockout(new THREE.Scene(),max,terrain),nav=world.userData.navigation,e=nav.details.find(e=>e.b.id==='robotics-lab');assert.ok(e);
 const p={x:e.origin.x+8.15,z:e.origin.z+2.05,yaw:Math.PI,pitch:0,homeFloor:0};
 assert.ok(nav.toggle(p));nav.move(p,0,1.8);assert.ok(nav.inside(p));
 // Samma faktiska navigation används när spelaren tagit sig ned i källaren.
 e.n.at(18.15,11.78,-1);p.x=e.origin.x+18.15;p.z=e.origin.z+11.78;p.homeFloor=-1;
 e.model.grantAccess();for(const d of e.model.levels[-1].doors)d.open=true;
 nav.move(p,0,-2.48);assert.equal(p.homeFloor,-1);nav.move(p,-14.5,0);nav.move(p,0,2.0);nav.move(p,0,5.2);
 assert.equal(p.homeFloor,-1);assert.ok(nav.height(p)<e.origin.y-3.1);
});
test('Stålfasaden saknar transparenta ytterfönster, men forskningshall och vaktbås behåller invändig glasning',()=>{
 const m=make(),g=m.root.getObjectByName('Exterior steel armor-like cladding');assert.ok(g);
 let transparent=0,panels=0;g.traverse(o=>{if(o.isMesh){if(o.material.transparent)transparent++;if(o.name==='Pressed steel facade panel')panels++;}});
 assert.equal(transparent,0);assert.ok(panels>50);
 let glazing=0;m.levels[0].g.traverse(o=>{if(o.isMesh&&o.name==='Real glazing'&&o.material.transparent)glazing++;});assert.ok(glazing>=3);
 const door=m.levels[0].doors.find(d=>d.label==='Entrance');assert.ok(Math.abs(door.x-8.15)<1e-6&&door.fixed===2.6);
});

test('Obsidian har fyra bilplatser innanför ett högre galler och fri gång från gatan',()=>{
 const b=plan.buildings.find(b=>b.id==='robotics-lab'),lot=plan.lots.find(x=>x.id===b.lot),f=footprint(lot);
 const parking=life.surfaces.find(s=>s.buildingId===b.id&&s.type==='parking'),drive=life.surfaces.find(s=>s.buildingId===b.id&&s.type==='driveway');
 const cars=life.objects.filter(o=>o.lotId===b.id&&o.type==='car'),fence=life.boundaries.filter(o=>o.lotId===b.id);
 assert.ok(lot.w*lot.d>23*20);assert.equal(cars.length,4);assert.ok(fence.every(o=>o.h===2.85));
 assert.ok(life.boundaries.filter(o=>o.lotId==='factory').every(o=>o.h===1.85));
 for(const c of cars){assert.ok(containsRect(f,footprint(c),.5));assert.ok(containsRect(footprint(parking),footprint(c),.15));assert.ok(!overlaps(footprint(c),footprint(drive),.3));assert.ok(fence.every(o=>!overlaps(footprint(o),footprint(c),.3)));}
 assert.equal(life.surfaces.filter(o=>o.type==='parking-mark').length,5);
 const world=buildNeighborhoodBlockout(new THREE.Scene(),max,terrain),nav=world.userData.navigation,o=detailedOrigin(b);
 const p={x:drive.x,z:plan.roads[drive.roadIndex].z1-.25,yaw:Math.PI,pitch:0,homeFloor:0};
 nav.move(p,0,o.z+2.05-p.z);assert.ok(Math.abs(p.z-(o.z+2.05))<.11,'fri väg från gatan');
 assert.ok(nav.toggle(p));nav.move(p,0,1.8);assert.ok(nav.inside(p));
});
