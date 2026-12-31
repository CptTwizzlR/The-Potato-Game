import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {yardLayout} from '../src/yard-layout.js';
import {neighborhoodLayout,footprint} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
import {createOffice,OFFICE_SPECS} from '../src/neighborhood-offices.js';
import {batchDetailedGeometry} from '../src/neighborhood-detailed-world.js';
import {createOfficeNavigation} from '../src/neighborhood-office-walk.js';
const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan);
const models=Object.keys(OFFICE_SPECS).map(id=>({id,model:createOffice(new THREE.Scene(),id)}));
function go(nav,x,z){nav.move(x-nav.x,z-nav.z);assert.ok(Math.hypot(x-nav.x,z-nav.z)<.10,JSON.stringify({want:[x,z],actual:[nav.x,nav.z],floor:nav.floor,flight:nav.flight}));}
test('kontorsbyggnaderna har ursprungliga tomter, glas, riktiga våningar, rum och höjd',()=>{
 for(const {id,model} of models){const b=plan.buildings.find(b=>b.id===id),s=model.s,lot=footprint(plan.lots.find(l=>l.id===b.lot)),bounds=new THREE.Box3().setFromObject(model.root),origin={x:b.x-b.w/2,z:b.z-b.d/2};
 assert.ok(bounds.min.x+origin.x>lot.x0&&bounds.max.x+origin.x<lot.x1);assert.ok(bounds.min.z+origin.z>lot.z0&&bounds.max.z+origin.z<lot.z1);
 assert.ok(bounds.max.y<=s.h+.04);assert.equal(model.levels.length,id==='small-office'?2:5);
 assert.equal(model.levels.flatMap(l=>l.rooms).length,2*s.count+(id==='small-office'?1:2));let transparent=0;model.root.traverse(m=>{if(m.isMesh&&m.material.transparent&&m.name==='Transparent glazing')transparent+=m.geometry.attributes.position.count/36;});assert.ok(transparent>=10*s.count);
 const p=life.surfaces.find(a=>a.buildingId===id&&a.type==='driveway');assert.ok(p,id+' driveway');assert.equal(p.sign,s.sign);assert.equal(p.axis,'z');assert.ok(Math.abs(p.x-(origin.x+s.doorX))<1e-8);
 }
});
test('båda realistiska entréerna blockerar stängd dörr, öppnas med E och har gångbar korridor',()=>{
 for(const {model} of models){const s=model.s,n=createOfficeNavigation(model),front=s.sign>0?s.d-.16:.16,aim={yaw:s.sign>0?0:Math.PI};
 n.at(s.doorX,front+s.sign*.75);n.move(0,-s.sign*.98);assert.ok(!n.insideAt(n.x,n.z));assert.equal(n.action(aim)?.label,'Entrance');assert.ok(n.interact(aim));go(n,s.doorX,front-s.sign*.75);assert.ok(n.insideAt(n.x,n.z));go(n,5.75,3.98);
 const d=model.levels[0].doors.find(d=>d.label==='Consultation');
 go(n,5.55,d.z);go(n,4.90,d.z);assert.equal(n.action({yaw:Math.PI/2})?.label,'Consultation');assert.ok(n.interact({yaw:Math.PI/2}));go(n,3.65,d.z);
 go(n,4.90,d.z);go(n,5.55,d.z);go(n,5.75,3.98);go(n,s.doorX,front-s.sign*.75);go(n,s.doorX,front+s.sign*.75);
 }
});
test('trappor når alla kontorsplan och förhindrar att kliva ned genom hålen från sidan',()=>{
 for(const {model} of models){const n=createOfficeNavigation(model),{S,s}=model,a=(S.x0+S.split)/2,b=(S.x1+S.split)/2,landing=(S.z0+S.z1)/2;
 n.at(6.6,4.15);
 for(let f=0;f<s.count-1;f++){go(n,a,4.15);go(n,a,landing);assert.equal(n.flight,f);go(n,b,landing);go(n,b,4.15);assert.equal(n.floor,f+1);assert.ok(Math.abs(n.y-(model.ground+(f+1)*s.story+1.64))<.001);go(n,6.6,4.15);}
 for(let f=s.count-1;f>0;f--){go(n,b,4.15);go(n,b,landing);assert.equal(n.flight,f-1);go(n,a,landing);go(n,a,4.15);assert.equal(n.floor,f-1);go(n,6.6,4.15);}
 }
});
test('statiska kontorsmöbler och fönster batchas per våning, rörliga dörrar och lådor behåller leder',()=>{
 for(const {model} of models){
  batchDetailedGeometry(model.root);let count=0;model.root.traverse(m=>{if(m.isMesh)count++;});
  assert.ok(count<model.s.count*100,JSON.stringify({name:model.s.name,count}));
  assert.ok(model.levels.every(l=>l.doors.every(d=>d.pivot.parent&&d.pivot.children.length)));
  assert.ok(model.furniture.targets.every(t=>t.slide.parent&&t.ring.parent===t.slide));
  assert.ok(model.levels.filter(l=>l.liftDoors).every(l=>l.liftDoors.p1.parent&&l.liftDoors.p2.parent));
 }
});
test('femvåningskontorets hiss kan kallas, väljas, köras och lämnas utan fall eller dubblett',()=>{
 const model=models[1].model,n=createOfficeNavigation(model),{L}=model,x=(L.doorA+L.doorB)/2;n.at(x,L.z0-.55);
 assert.ok(n.action()?.lift);assert.ok(n.interact());for(let i=0;i<80;i++)n.update(.05);assert.equal(n.lift.phase,'open');go(n,x,L.z0+.70);
 assert.ok(n.cycleLift());assert.ok(n.cycleLift());assert.ok(n.cycleLift());
 assert.match(n.action().prompt,/floor 5/);assert.ok(n.interact());assert.equal(n.tryMove(x,L.z0-.3),false);for(let i=0;i<400;i++)n.update(.05);assert.equal(n.floor,4);assert.equal(n.lift.phase,'open');go(n,x,L.z0-.55);assert.ok(n.insideAt(n.x,n.z));assert.equal(n.floor,4);
});
test('tomma arkivlådor kan öppnas och stängas från korrekt våning och handtag',()=>{
 for(const {model} of models){const n=createOfficeNavigation(model),target=model.furniture.targets.find(v=>v.floor===1&&v.label==='Top dresser drawer');assert.ok(target);n.at(target.x,target.z-.58,1);const aim=()=>({yaw:Math.PI,pitch:Math.atan2(target.y-1.64,target.z-n.z)});
 assert.equal(n.action(aim())?.d,target);assert.equal(n.interact(aim()),target);n.update(1);assert.equal(target.amount,1);assert.equal(n.interact(aim()),target);n.update(1);assert.equal(target.amount,0);n.at(target.x,target.z-.58,0);assert.notEqual(n.action(aim())?.d,target);
 }
});
test('ordinarie kvarter registrerar båda kontoren som besöksbara byggnader',()=>{
 const world=buildNeighborhoodBlockout(new THREE.Scene(),max,terrain),nav=world.userData.navigation;
 for(const id of Object.keys(OFFICE_SPECS)){const e=nav.details.find(e=>e.b.id===id);assert.ok(e?.office);const sign=e.model.s.sign,z=sign===1?e.shape.z1+.5:e.shape.z0-.5,p={x:e.origin.x+e.model.s.doorX,z:e.origin.z+z,yaw:sign===1?0:Math.PI,homeFloor:0};
 assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));nav.move(p,0,-sign*1.35);assert.ok(nav.inside(p));assert.ok(nav.height(p)>e.origin.y+.1);}
});
test('kvarterets ordinarie promenadkontroll kopplar E och Q till tornets hiss på rätt våning',()=>{
 const world=buildNeighborhoodBlockout(new THREE.Scene(),max,terrain),nav=world.userData.navigation,e=nav.details.find(e=>e.b.id==='tall-office'),L=e.model.L,x=(L.doorA+L.doorB)/2;
 const p={x:e.origin.x+6.6,z:e.origin.z+4.40,yaw:Math.PI,homeFloor:0};
 const walk=(x,z)=>{nav.move(p,e.origin.x+x-p.x,e.origin.z+z-p.z);assert.ok(Math.hypot(p.x-e.origin.x-x,p.z-e.origin.z-z)<.1);};
 walk(x,L.z0-.55);assert.ok(nav.doorTarget(p));assert.equal(nav.describe(p).name,'Elevator');assert.match(nav.describe(p).prompt,/call/);assert.ok(nav.toggle(p));for(let i=0;i<80;i++)nav.model.updateDoor(.05);
 walk(x,L.z0+.70);assert.ok(nav.cycleLift(p));assert.ok(nav.cycleLift(p));assert.ok(nav.cycleLift(p));assert.match(nav.describe(p).prompt,/floor 5/);assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));for(let i=0;i<400;i++)nav.model.updateDoor(.05);
 assert.equal(e.n.floor,4);assert.ok(nav.height(p)>e.origin.y+4*e.model.s.story-.1);walk(x,L.z0-.55);assert.equal(p.homeFloor,4);assert.equal(e.n.lift.phase,'open');
});
const overlapsInterior=(a,b)=>a.x0<b.x1-1e-6&&a.x1>b.x0+1e-6&&a.z0<b.z1-1e-6&&a.z1>b.z0+1e-6;
test('alla 26 kontorsstolar har verklig plats för minst 65 cm utdrag och fria gångstråk',()=>{
 let chairs=0,paths=0;
 for(const {id,model} of models)for(const [f,l] of model.levels.entries()){
  for(const s of l.chairClearance){
   chairs++;
   const label=id+' floor '+(f+1)+' '+s.room;
   assert.ok(s.pull>=.65,label+' pullback');
   // Konservativ fysisk kolliderare omsluter verklig roterad hjulbas.
   for(const [a,b] of [['x0','x1'],['z0','z1']])assert.ok(s.visual[a]>=s.body[a]-1e-6&&s.visual[b]<=s.body[b]+1e-6,label+' wheelbase');
   assert.ok(!l.colliders.some(r=>r!==s.body&&overlapsInterior(s.sweep,r)),label+' swept footprint intersects furniture/wall');
   assert.ok(!l.chairClearance.some(t=>t!==s&&overlapsInterior(s.sweep,t.sweep)),label+' collides with another pulled chair');
  }
  for(const a of l.walkClearance){
   paths++;assert.ok(Math.min(a.x1-a.x0,a.z1-a.z0)>=.8-1e-6,id+' '+a.room+' path width');
   assert.ok(!l.colliders.some(r=>overlapsInterior(a,r)),id+' '+a.room+' blocked path');
  }
 }
 assert.equal(chairs,26);assert.equal(paths,22);
});
test('konferens- och styrelserummen med fyra stolar har fria ändar samt bred dörrnära gång',()=>{
 let tested=0;
 for(const {model} of models)for(const l of model.levels){
  const seats=l.chairClearance.filter(s=>['Conference','Boardroom'].includes(s.room));
  if(!seats.length)continue;
  tested++;assert.equal(seats.length,4);
  // Ändgångarna är fria från bord, stolar och vägg, även om samtliga stolar dragits ut.
  for(const r of [{x0:.30,x1:4.20,z0:.26,z1:1.06},{x0:.30,x1:4.20,z0:2.40,z1:3.20}]){
   assert.ok(!l.colliders.some(b=>!seats.some(s=>s.body===b)&&overlapsInterior(r,b)));
   // Stolarna får inte stänga en bredd på 0,8 m för ändpassagen.
   const minZ=Math.min(...seats.map(s=>s.sweep.z0)),maxZ=Math.max(...seats.map(s=>s.sweep.z1));
   assert.ok(minZ-.25>=.74 && 3.26-maxZ>=.74); // kvarvarande passager efter hjulbas
  }
  assert.ok(l.walkClearance.some(r=>r.room===seats[0].room&&r.x1-r.x0>=.99));
 }
 assert.equal(tested,2);
});
test('samtliga 15 arkivlådor har fri ståplats för att öppnas och stängas från sin rätta våning',()=>{
 let tested=0;
 for(const {model} of models){const n=createOfficeNavigation(model);
  for(const t of model.furniture.targets){
   tested++;n.at(t.x,t.z-.70,t.floor);const aim=()=>({yaw:Math.PI,pitch:Math.atan2(t.y-1.64,t.z-n.z)});
   assert.ok(!n.occupied(t.floor,n.x,n.z));assert.equal(n.action(aim())?.d,t);assert.equal(n.interact(aim()),t);n.update(1);assert.equal(t.amount,1);
   // Spelaren står kvar när lådan når sitt utsträckta läge.
   assert.ok(!n.occupied(t.floor,n.x,n.z));assert.equal(n.action(aim())?.d,t);assert.equal(n.interact(aim()),t);n.update(1);assert.equal(t.amount,0);
  }
 }
 assert.equal(tested,15);
});
test('båda entréerna öppnar direkt mot synlig reception, med personalvänd skärm och väntbänk mot rummet',()=>{
 for(const {model} of models){const {s}=model,l=model.levels[0],r=l.reception,n=createOfficeNavigation(model),front=s.sign>0?s.d-.16:.16,dir=-s.sign;
  for(const d of l.doors)if(d.open)model.toggleDoor(d);
  assert.ok(r.direct);assert.equal(r.publicDir,s.sign);
  assert.equal(l.doors.some(d=>d.label==='Reception'),false,'receptionen får inte ligga bakom en extra innerdörr');
  assert.equal(Math.round(Math.cos(r.chair.turn)),s.sign,'receptionistens stol måste vara vänd mot anländande besökare');
  assert.equal(r.bench.frontX,1,'väntbänken ska vara vänd in i rummet');
  n.at(s.doorX,front+s.sign*.65);assert.ok(n.interact({yaw:s.sign>0?0:Math.PI}));
  const door=l.doors.find(d=>d.label==='Entrance'),bounds=new THREE.Box3().setFromObject(door.pivot);
  // Öppna bladet ligger ute, inte ovanpå receptionsdisken eller i ögonhöjd på besökaren.
  if(s.sign>0)assert.ok(bounds.min.z>front-.15);else assert.ok(bounds.max.z<front+.15);
  go(n,s.doorX,front+dir*.65);
  // Siktlinje till diskens besökarsida, ingen vägg, stängd dörr eller möbel mellan entré och disk.
  const approach={x:r.x+.41,z:r.z+s.sign*.42};
  const start={x:n.x,z:n.z};for(let k=1;k<=10;k++){const a=k/10,x=start.x+(approach.x-start.x)*a,z=start.z+(approach.z-start.z)*a;
   assert.ok(!l.walls.some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1),'fri siktlinje');
  }
  go(n,s.doorX,front+dir*.65);go(n,5.68,front+dir*.65);go(n,5.68,4.16);assert.ok(n.insideAt(n.x,n.z),'fri passage till trappan');
  assert.ok(l.walkClearance.some(a=>a.room==='Reception'&&a.x1-a.x0>=1.15));
 }
});
test('samtliga riktiga kontors- och WC-dörrar nås från respektive vånings korridor',()=>{
 let count=0,wcs=0;
 for(const {model} of models){
  const n=createOfficeNavigation(model);
  for(const [f,l] of model.levels.entries())for(const d of l.doors){
   if(d.open)model.toggleDoor(d);if(d.label==='Entrance')continue;count++;
   if(d.label.toLowerCase().includes('restroom')){
    wcs++;const west=d.axis==='z',px=west?d.x-.60:d.x,pz=west?d.z:d.z+.60;n.at(px,pz,f);const aim={yaw:west?-Math.PI/2:0};
    assert.equal(n.action(aim)?.label,d.label);assert.ok(n.interact(aim));go(n,west?d.x+.65:d.x,west?d.z:d.z-.45);
    for(const target of l.wcClearance){assert.equal(target.name,d.label);assert.ok(!n.occupied(f,target.x,target.z),'fri ståplats vid '+target.fixture);go(n,target.x,target.z);}
    // Dörrens visade öppna blad får inte hamna över handfatets eller toalettens ståyta.
    const bounds=new THREE.Box3().setFromObject(d.pivot);for(const target of l.wcClearance)assert.ok(target.x<bounds.min.x-.16||target.x>bounds.max.x+.16||target.z<bounds.min.z-.16||target.z>bounds.max.z+.16);
   }else{
    n.at(d.x+.55,d.z,f);assert.equal(n.action({yaw:Math.PI/2})?.label,d.label);assert.ok(n.interact({yaw:Math.PI/2}));go(n,d.x-.72,d.z);
   }
  }
 }
 assert.equal(wcs,3);assert.equal(count,15);
});

test('alla stolar, fasta bänkar och skärmar är vända mot rätt funktion',()=>{
 let chairs=0,benches=0,monitors=0;
 const toward=(x,z,a,b,dx,dz)=>(dx*(a-x)+dz*(b-z))/Math.hypot(a-x,b-z);
 for(const {model} of models)for(const l of model.levels){
  for(const s of l.chairClearance){chairs++;assert.ok(s.target);assert.ok(toward(s.x,s.z,s.target.x,s.target.z,Math.sin(s.turn),Math.cos(s.turn))>.84,s.room);}
  for(const b of l.benches){benches++;assert.ok(toward(b.x,b.z,b.target.x,b.target.z,Math.sin(b.turn),Math.cos(b.turn))>.84);}
  for(const c of l.computers){monitors++;assert.ok(toward(c.x,c.z,c.worker.x,c.worker.z,c.dx,c.dz)>.78,c.worker.room+' monitor faces worker');}
 }
 assert.equal(chairs,26);assert.equal(benches,3);assert.ok(monitors>=10);
});

test('varje faktiskt skrivbord, mötesbord och receptionsdisk har en rättvänd stol med utdragsyta',()=>{
 let tables=0;
 for(const id of Object.keys(OFFICE_SPECS)){
  const model=createOffice(new THREE.Scene(),id);
  for(const l of model.levels){
   l.inside.traverse(o=>{
    if(!['Oak work surface','Reception counter'].includes(o.name))return;
    tables++;
    const {x,z}=o.position;
    assert.ok(l.chairClearance.some(s=>s.target&&Math.hypot(s.target.x-x,s.target.z-z)<.001&&s.pull>=.65),id+' '+o.name+' '+x+','+z+' lacks chair');
   });
  }
 }
 assert.equal(tables,16);
});
