import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {yardLayout} from '../src/yard-layout.js';
import {neighborhoodLayout,footprint} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
import {createFarmsteadBuilding} from '../src/neighborhood-farmstead.js';
const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan);
const world=buildNeighborhoodBlockout(new THREE.Scene(),max,terrain),nav=world.userData.navigation;
const entry=id=>nav.details.find(e=>e.b.id===id);
const pos=(e,x,z,yaw=0)=>({x:e.origin.x+x,z:e.origin.z+z,yaw,pitch:0,homeFloor:0});
function walk(e,p,x,z,tol=.08){nav.move(p,e.origin.x+x-p.x,e.origin.z+z-p.z);assert.ok(Math.hypot(p.x-e.origin.x-x,p.z-e.origin.z-z)<tol,JSON.stringify({id:e.b.id,target:[x,z],actual:[p.x-e.origin.x,p.z-e.origin.z]}));}
test('gård och lada behåller sina tomter, mått och separata infarter',()=>{
 for(const [id,w,d] of [['farmhouse',7,6],['barn',10,9]]){
  const e=entry(id),b=e.b,lot=footprint(plan.lots.find(l=>l.id==='farm')),bounds=new THREE.Box3().setFromObject(e.model.root);
  assert.equal(b.w,w);assert.equal(b.d,d);assert.equal(b.lot,'farm');assert.equal(e.origin.y,terrain.padLevel[id]);
  assert.ok(bounds.min.x>=lot.x0&&bounds.max.x<=lot.x1);assert.ok(bounds.min.z>=lot.z0&&bounds.max.z<=lot.z1);
  const a=life.surfaces.find(s=>s.type==='driveway'&&s.buildingId===id);assert.ok(a);assert.equal(a.sign,-1);assert.equal(a.x,e.origin.x+e.model.s.doorX);
 }
});
test('båda entréer är fysiska, fönster kan inte passeras, ladan rymmer två öppningsbara dörrblad',()=>{
 for(const id of ['farmhouse','barn']){
  const e=entry(id),s=e.model.s,p=pos(e,s.doorX,-.45,Math.PI);
  nav.move(p,0,s.front+.65);
  assert.ok(!nav.inside(p));assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));walk(e,p,s.doorX,s.front+.65);assert.ok(nav.inside(p));assert.ok(Math.abs(nav.height(p)-e.origin.y-s.ground)<.02);
  const window=pos(e,id==='barn'?1.54:1.50,-.45,Math.PI);nav.move(window,0,s.front+.65);assert.ok(!nav.inside(window));
  const d=e.model.doors[0];assert.ok(d.pivot.parent);if(id==='barn'){assert.ok(d.other.parent);assert.ok(d.other.rotation.y*d.pivot.rotation.y<0);walk(e,p,5,7.57);}
  else{walk(e,p,3.50,2.95);walk(e,p,3.50,1.42);}
  walk(e,p,s.doorX,-.45);assert.ok(!nav.inside(p));p.yaw=Math.PI;assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));assert.equal(d.open,false);
 }
});
test('gårdens sovrum och badrum har giltiga gångytor, egna dörrleder samt öppningsbar byrå',()=>{
 const e=entry('farmhouse'),p=pos(e,3.50,-.45,Math.PI);
 assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));walk(e,p,3.50,2.95);
 const d=e.model.doors.find(d=>d.label==='Bedroom');
 walk(e,p,3.28,3.15);assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));assert.equal(d.open,true);
 walk(e,p,3.28,4.32);walk(e,p,2.70,4.32);walk(e,p,2.70,5.08);assert.ok(nav.inside(p));
 const t=e.model.furniture.targets[2];assert.ok(t.ring.parent);assert.equal(t.floor,0);p.yaw=-Math.PI/2;p.pitch=Math.atan2(t.y-1.64,t.x-(p.x-e.origin.x));assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));assert.equal(t.open,true);e.model.furniture.update(1);assert.ok(t.amount>.99);
 walk(e,p,2.70,4.32);walk(e,p,3.28,4.32);walk(e,p,3.28,3.12);walk(e,p,4.42,3.12);p.yaw=Math.PI;p.pitch=0;
 const bath=e.model.doors.find(d=>d.label==='Bathroom');assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));assert.equal(bath.open,true);walk(e,p,4.50,4.32);walk(e,p,5.37,4.32);walk(e,p,5.37,5.12);assert.ok(nav.inside(p));
});

test('boningshusets möbler lämnar fysisk utdragsyta, gångstråk och arbetsyta',()=>{
 const scene=new THREE.Scene(),m=createFarmsteadBuilding(scene,'farmhouse'),root=m.root;
 const bbox=o=>{root.updateMatrixWorld(true);return new THREE.Box3().setFromObject(o)},find=n=>root.getObjectByName(n);
 const solids=o=>{const b=new THREE.Box3();o.traverse(v=>{if(v.isMesh&&!v.material.transparent)b.union(bbox(v));});return b;};
 const chairs=[];root.traverse(o=>{if(o.name==='Dining chair')chairs.push(o)});
 assert.equal(chairs.length,2);
 const table=bbox(find('Dining tabletop')),counter=[];
 root.traverse(o=>{if(o.name==='Butcher block counter')counter.push(bbox(o))});
 assert.ok(Math.min(...counter.map(o=>o.min.z))-table.max.z>=.80,'Arbetsyta framför köksbänk');
 const [left,right]=chairs.sort((a,b)=>a.position.x-b.position.x);
 assert.ok(bbox(left).min.x-.26>=.60,'Vänster stol kan dras ut minst 60 cm');
 assert.ok(Math.sin(left.rotation.y)>.99&&Math.sin(right.rotation.y)<-.99,'Sittplatserna är riktade mot bordet');
 const coffee=bbox(find('Coffee table')),sofa=bbox(find('Sofa frame'));
 assert.ok(sofa.min.x-coffee.max.x>=.80,'Fri yta mellan soffa och bord');
 assert.ok(coffee.min.x-bbox(right).max.x-.65>=.80,'Minst 80 cm fri passage även med högra stolen utdragen');
 const door=m.doors.find(d=>d.label==='Farmhouse entrance');m.toggleDoor(door);
 const leaf=bbox(door.pivot);
 assert.ok(leaf.min.x-bbox(right).max.x-.60>=.70,'Entrédörren sveper inte genom utdragen stol');
 const bed=bbox(find('Bed')),dresser=solids(find('Dresser furniture'));
 assert.ok(bed.min.z-3.72>=.85,'Tillgång till hela sängens långsida');
 assert.ok(dresser.min.x-bed.max.x>=.90,'Byråns främre arbetsyta');
 for(const t of m.furniture.targets)t.open=true;
 m.furniture.update(1);
 assert.ok(solids(find('Dresser furniture')).min.x-bed.max.x>=.70,'Fri yta även med öppna lådor');
 const bath=bbox(find('Shower base')),wc=bbox(find('Toilet')),vanity=bbox(find('Vanity countertop'));
 assert.ok(bath.min.x-vanity.max.x>=.80,'Fri mittgång till dusch och WC');
 assert.ok(wc.min.x-vanity.max.x>=.80,'Toaletten kan nås från framsidan');
 assert.ok(wc.max.z<bath.min.z,'Toalett och dusch står separat utan intrång');
});
test('ladans pall- och arbetszon har bred fri mittgång och plats mellan hyllorna',()=>{
 const m=createFarmsteadBuilding(new THREE.Scene(),'barn'),root=m.root,bbox=o=>new THREE.Box3().setFromObject(o);
 const hay=bbox(root.getObjectByName('Stacked bound hay bales')),bench=bbox(root.getObjectByName('Farm workshop bench'));
 assert.ok(bench.min.x-hay.max.x>=4.5,'Central ladgång lämnar över 4,5 m mellan balar och arbetsbänk');
 const racks=[];root.traverse(o=>{if(o.name==='Timber storage rack')racks.push(bbox(o))});racks.sort((a,b)=>a.min.z-b.min.z);
 assert.equal(racks.length,2);assert.ok(racks[1].min.z-racks[0].max.z>=.80,'Minst 80 cm mellan förvaringssektionerna');
});
