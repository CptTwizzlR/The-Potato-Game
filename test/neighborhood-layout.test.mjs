import test from 'node:test';
import assert from 'node:assert/strict';
import {yardLayout} from '../src/yard-layout.js';
import {neighborhoodLayout,footprint,overlaps} from '../src/neighborhood-layout.js';
const starter={shopDivider:{},x0:-9.5,w:18,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}};
const max=yardLayout({...starter,w:26},{field:true,land:true,annex:true});
test('samtliga kvartersvolymer ligger utanför nuvarande och framtida spelarmark',()=>{
 const plan=neighborhoodLayout(max);
 assert.equal(plan.buildings.length,16);
 assert.equal(plan.buildings.filter(b=>b.type==='home').length,5);
 assert.equal(plan.buildings.filter(b=>b.type==='warehouse').length,2);
 assert.ok(plan.buildings.find(b=>b.id==='tall-office').h>plan.buildings.find(b=>b.id==='hotel').h);
 for(const [i,b] of plan.buildings.entries()){
   const f=footprint(b);
   for(const r of max.rects) assert.ok(!overlaps(f,r,1),b.id+' yard');
   for(const r of plan.roads) assert.ok(!overlaps(f,r,.25),b.id+' road');
   for(const c of plan.buildings.slice(i+1)) assert.ok(!overlaps(f,footprint(c),.5),b.id+' '+c.id);
 }
 for(const r of plan.roads)for(const plot of max.rects)assert.ok(!overlaps(r,plot), 'road crosses reserved yard');
});
test('bostäder och verksamheter är blandade, inte zonindelade i raka rader',()=>{
 const p=neighborhoodLayout(max), homes=p.buildings.filter(b=>b.type==='home');
 assert.ok(homes.some(b=>b.x>max.x1&&b.z<p.cross));
 assert.ok(homes.some(b=>b.x<max.x1&&b.z>p.cross));
 assert.ok(p.buildings.some(b=>b.type==='warehouse'&&b.x<p.junction&&b.z>p.rear));
 assert.ok(p.buildings.some(b=>b.type==='office'&&b.x<max.x1&&b.z>p.cross));
 assert.ok(new Set(homes.map(b=>b.z)).size===5);
});
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
test('grönska och gatuliv finns utan intrång i reserverad spelarmark',()=>{
 const layout=neighborhoodLayout(max), life=neighborhoodLifeLayout(max,layout);
 assert.deepEqual(life,neighborhoodLifeLayout(max,layout));
 assert.ok(life.surfaces.filter(s=>s.type==='garden').length>=3);
 assert.ok(life.objects.filter(o=>o.type==='tree').length>=12);
 assert.ok(life.surfaces.some(s=>s.type==='parking'));
 assert.ok(life.objects.some(o=>o.type==='person'));
 for(const item of [...life.objects,...life.surfaces])for(const r of max.rects)assert.ok(!overlaps(footprint(item),r),'Intrång: '+item.type);
 for(const item of life.objects)for(const r of [...layout.roads,...layout.buildings.map(footprint)])assert.ok(!overlaps(footprint(item),r),'Objekt krockar: '+item.type);
});
test('glesare kvarter behåller minst tre meters friyta mellan husvolymer',()=>{
 const p=neighborhoodLayout(max);
 for (const [i,b] of p.buildings.entries())for(const c of p.buildings.slice(i+1))
   assert.ok(!overlaps(footprint(b),footprint(c),3),b.id+' '+c.id+' behöver mer luft');
 assert.ok(p.cross-max.z1>=10-.0001);
});
test('alla grannhus har verklig tomtyta med fri mark; potatisfarmen förblir störst',()=>{
 const p=neighborhoodLayout(max),startingYard=yardLayout(starter),startingArea=(startingYard.base.x1-startingYard.base.x0)*(startingYard.base.z1-startingYard.base.z0);
 assert.equal(p.lots.length,15);
 for(const [i,l] of p.lots.entries()){
   assert.ok(l.w*l.d>=224&&l.w*l.d<startingArea,l.id+' area');
   const f=footprint(l);
   for(const r of [...max.rects,...p.roads])assert.ok(!overlaps(f,r,.01),l.id+' road or owned land');
   for(const c of p.lots.slice(i+1))assert.ok(!overlaps(f,footprint(c),.5),l.id+' '+c.id+' lot contact');
   for(const b of p.buildings.filter(b=>b.lot===l.id)){const r=footprint(b);assert.ok(r.x0>f.x0&&r.x1<f.x1&&r.z0>f.z0&&r.z1<f.z1,b.id+' outside lot');}
 }
});
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
test('kvarteret ligger på olika höjder med plana husgrunder och bevarad spelarmark',()=>{
 const plan=neighborhoodLayout(max),terrain=createNeighborhoodTerrain(max,plan);
 for(const r of terrain.protectedRects){
   for(let x=r.x0-.45;x<=r.x1+.45;x+=.5)for(let z=r.z0-.45;z<=r.z1+.45;z+=.5)
     assert.equal(terrain.sample(x,z),0,'mark under spelbar yta');
 }
 const levels=Object.values(terrain.padLevel);
 assert.ok(Math.max(...levels)>3.5&&Math.min(...levels)<-1.5&&Math.max(...levels)-Math.min(...levels)>5,'höjder '+levels.join(', '));
 for(const b of plan.buildings){
   const f=footprint(b),y=terrain.padLevel[b.id];
   for(let x=f.x0;x<=f.x1;x+=.5)for(let z=f.z0;z<=f.z1;z+=.5)assert.ok(Math.abs(terrain.sample(x,z)-y)<1e-7,b.id+' plan grund');
 }
 // Varje gata följer samma kontinuerliga mark, även där de möts.
 let min=0,maxY=0,slope=0;
 for(const r of plan.roads)for(let x=r.x0;x<r.x1;x+=.5)for(let z=r.z0;z<r.z1;z+=.5){
   const h=terrain.sample(x,z);min=Math.min(min,h);maxY=Math.max(maxY,h);
   slope=Math.max(slope,Math.abs(terrain.sample(x+.25,z)-h)/.25,Math.abs(terrain.sample(x,z+.25)-h)/.25);
 }
 assert.ok(min<-1.5&&maxY>3.5,'gatorna ska också ha höjdskillnader');
 assert.ok(slope<.15,'gatulutning '+slope);
});
import {appendTerrainRect} from '../src/neighborhood-terrain-mesh.js';
import {TERRAIN_BASE} from '../src/neighborhood-terrain.js';
test('gator, tomter och infarter följer terrängens faktiska trianglar utan glapp',()=>{
 const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan);
 for(const rect of [...plan.roads,...plan.lots.map(footprint),...life.surfaces.map(footprint)]){
   const positions=[];appendTerrainRect(positions,terrain,rect,.026);
   assert.ok(positions.length>0&&positions.length%9===0);
   for(let i=0;i<positions.length;i+=3){
     const [x,y,z]=positions.slice(i,i+3);
     assert.ok(Math.abs(y-(terrain.sample(x,z)+TERRAIN_BASE+.026))<1e-7,'höjdskillnad i vägytan');
   }
 }
});
test('vägbanorna har jämn tvärprofil och plana gemensamma korsningar',()=>{
 const plan=neighborhoodLayout(max),terrain=createNeighborhoodTerrain(max,plan);
 for(const road of plan.roads){
   const horizontal=road.x1-road.x0>road.z1-road.z0;
   const start=horizontal?road.x0:road.z0,end=horizontal?road.x1:road.z1;
   for(let p=start+.25;p<end-.25;p+=.5){
     const a=horizontal?terrain.sample(p,road.z0+.25):terrain.sample(road.x0+.25,p);
     const b=horizontal?terrain.sample(p,road.z1-.25):terrain.sample(road.x1-.25,p);
     assert.ok(Math.abs(a-b)<.025,'vägen får inte luta i sidled');
   }
 }
 for(const [x,z] of [[plan.junction,plan.gateRoad],[plan.junction,plan.cross],[plan.west,plan.cross],[plan.west,plan.rear]]){
   const level=terrain.sample(x,z);
   for(let dx=-2;dx<=2;dx+=.5)for(let dz=-2;dz<=2;dz+=.5)assert.ok(Math.abs(terrain.sample(x+dx,z+dz)-level)<.025,'korsningen ska vara jämn');
 }
});
test('tomtgränser i form av häckar och staket lämnar fria uppfarter',()=>{
 const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan);
 assert.ok(life.boundaries.filter(b=>b.type==='plot-hedge').length>=10);
 assert.ok(life.boundaries.filter(b=>b.type==='plot-fence').length>=10);
 assert.equal(new Set(life.boundaries.map(b=>b.lotId)).size,10);
 for(const b of life.boundaries){
   const f=footprint(b),lot=footprint(plan.lots.find(l=>l.id===b.lotId));
   assert.ok(f.x0>=lot.x0-1e-7&&f.x1<=lot.x1+1e-7&&f.z0>=lot.z0-1e-7&&f.z1<=lot.z1+1e-7);
   for(const r of [...max.rects,...plan.roads,...plan.buildings.map(footprint)])assert.ok(!overlaps(f,r),b.lotId);
   for(const s of life.surfaces.filter(s=>s.type==='driveway'||s.type==='parking'))assert.ok(!overlaps(f,footprint(s),.49),b.lotId+' access blocked');
 }
});
import {appendTerrainBlock} from '../src/neighborhood-terrain-mesh.js';
test('tomtgränser följer markhöjden med lodräta sidor',()=>{
 const p=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,p),t=createNeighborhoodTerrain(max,p);
 for(const b of life.boundaries){
   const r=footprint(b),pts=[];appendTerrainBlock(pts,t,r,b.h);
   assert.ok(pts.length>0&&pts.length%9===0);
   for(let i=0;i<pts.length;i+=3){
     const [x,y,z]=pts.slice(i,i+3),h=t.sample(x,z)+TERRAIN_BASE;
     assert.ok(Math.abs(y-h-b.h-.055)<1e-7||Math.abs(y-h+.035)<1e-7);
   }
 }
});

test('ny fabrik, robotiklabb och grönsaksgård är självständiga tomter med infarter och två odlingsfält',()=>{
 const p=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,p);
 for(const id of ['factory','robotics-lab','vegetable-greenhouse','country-pub'])assert.ok(life.surfaces.some(s=>s.buildingId===id&&s.type==='driveway'),id+' infart');
 const v=p.lots.find(l=>l.id==='vegetable-farm');
 const beds=life.surfaces.filter(s=>s.type==='vegetable-field');
 assert.equal(beds.length,2);
 for(const bed of beds){assert.ok(life.objects.filter(o=>o.type==='crop'&&overlaps(footprint(o),footprint(bed))).length>=5);}
});
