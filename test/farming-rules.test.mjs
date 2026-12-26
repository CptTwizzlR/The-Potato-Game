import test from 'node:test';
import assert from 'node:assert/strict';
import {FARM_SKILLS,FARM_RESEARCH,FARM_GEAR,farmTiming,farmAccuracy,cropTick,harvestResult,moisture,stress,farmKind} from '../src/farming-rules.js';
test('all farming skill rows and equipment research have valid parents',()=>{
 assert.equal(FARM_SKILLS.length,12);
 for(const n of FARM_SKILLS)if(n.par)assert.equal(FARM_SKILLS.find(x=>x.id===n.par).br,n.br);
 for(const g of Object.values(FARM_GEAR))assert.ok(FARM_RESEARCH.some(r=>r.id===g.research));
});
test('manual setting and lifting require time and accuracy; tools and skills widen targets',()=>{
 const t=farmTiming('harvest',{},()=>false);assert.ok(t.duration>=6);
 assert.equal(farmAccuracy(.2,t.target,t.width),null);assert.equal(farmAccuracy(t.target,t.target,t.width),1);
 assert.ok(farmAccuracy(1.35,t.target,t.width)<.5);
 assert.ok(farmTiming('harvest',{harvestTool:true},id=>id==='farm_gentle_lift').width>t.width);
 assert.ok(farmTiming('plant',{},()=>false,true).duration<farmTiming('plant',{},()=>false,false).duration);
});
test('dry soil slows growth and stresses crop; irrigation prevents drought',()=>{
 const a={g:0,moisture:.15},b={g:0,moisture:.15};
 cropTick(a,10,'heat',.005,false);cropTick(b,10,'heat',.005,true);
 assert.ok(stress(a)>stress(b)&&a.g<b.g&&moisture(b)>.48);
});
test('missed potatoes and reserved seeds are never double counted; clean harvest trades count for quality',()=>{
 const d={plantQuality:.8,stress:.8};
 const a=harvestResult(12,d,.6,false,true),b=harvestResult(12,d,.6,true,true);
 assert.equal(a.kept+a.missed+a.seed,12);
 assert.equal(b.kept+b.missed+b.damage+b.seed,12);assert.ok(b.q>=a.q);
 assert.equal(farmKind({v:null,leftovers:{n:2}},0,id=>id==='farm_second_pass'),'recover');
});

test('Harvest Drone uses a shared timed round trip and carries cargo only after pickup',async()=>{
 const {droneFlight,dronePlotBusy,droneJobValid}=await import('../src/farming-rules.js');
 const home={x:2,z:5},plot={x:8,z:9},job={plot:0,start:10,end:17},f={harvester:true,droneJob:job,plots:[{v:'russet'}]};
 assert.ok(droneJobValid(f,job)&&dronePlotBusy(f,0));assert.equal(dronePlotBusy(f,1),false);
 assert.equal(droneFlight(job,home,plot,10).x,home.x);assert.equal(droneFlight(job,home,plot,12.9).x,plot.x);
 assert.equal(droneFlight(job,home,plot,12.9).carry,false);assert.equal(droneFlight(job,home,plot,14.2).carry,true);
 const returned=droneFlight(job,home,plot,17);assert.equal(returned.x,home.x);assert.equal(returned.z,home.z);assert.equal(returned.carry,false);assert.ok(Math.abs(returned.yaw)<1e-8);
 f.plots[0].v=null;assert.equal(droneJobValid(f,job),false);
});

test('automatic refill signals a short synchronized visual without changing water amounts',async()=>{
 const {irrigationAge,IRRIGATION_VISUAL_SECONDS}=await import('../src/farming-rules.js');
 const d={v:'russet',g:.2,moisture:.479},wet={v:'russet',g:.2,moisture:.8};
 assert.equal(cropTick(d,.05,'heat',.005,true),true);assert.equal(d.moisture,.72);
 assert.equal(cropTick(d,.05,'heat',.005,true),false);
 assert.equal(cropTick(wet,.05,'heat',.005,true),false);
 assert.equal(irrigationAge(d,10),null);
 d.irrigatedAt=10;assert.equal(irrigationAge(d,10.5),.5);
 assert.equal(irrigationAge(d,10+IRRIGATION_VISUAL_SECONDS),null);
 assert.equal(irrigationAge({...d,v:null},10.5),null);
 assert.equal(irrigationAge({...d,g:1},10.5),null);
 assert.equal(irrigationAge({...d,irrigatedAt:null},.5),null);
 assert.equal(irrigationAge({...d,irrigatedAt:11},10.5),null);
 assert.equal(irrigationAge(JSON.parse(JSON.stringify(d)),10.5),.5);
});
