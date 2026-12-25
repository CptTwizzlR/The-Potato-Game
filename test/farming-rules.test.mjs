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
