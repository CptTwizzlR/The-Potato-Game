import test from 'node:test';
import assert from 'node:assert/strict';
import {REPAIR_SKILLS,REPAIR_RESEARCH,wearCycle,setWear,wearLevel,newRepairJob,repairTap,moveDial,repairTolerance,serviceRestore} from '../src/repair-rules.js';
test('repair progression is 3 four-node chains, research parents exist',()=>{
 assert.equal(REPAIR_SKILLS.length,12);
 for(const n of REPAIR_SKILLS)if(n.par)assert.equal(REPAIR_SKILLS.find(x=>x.id===n.par).br,n.br);
 for(const r of REPAIR_RESEARCH)if(r.parent)assert.ok(REPAIR_RESEARCH.some(x=>x.id===r.parent));
});
test('wear accumulates deterministically, warns before failing and broken legacy saves map to 100% wear',()=>{
 const d={}, ids=['gear','belt'];
 let warning=false, failed=false;
 for(let i=0;i<40;i++){const r=wearCycle(d,ids,1/30);warning||=r.warning;if(r.failed){failed=true;break;}}
 assert.ok(warning&&failed);assert.equal(wearLevel(d,'gear'),1);
 assert.equal(wearLevel({broken:'belt'},'belt'),1);
});
test('fine tuning slows only the serviced part, and tool condition is stored on the tool',()=>{
 const d={repairTuned:{gear:true},tool:{w:.5}};
 wearCycle(d,['gear','belt'],.1);
 assert.ok(wearLevel(d,'gear')<.1);
 setWear(d,'tool',.2);assert.equal(d.tool.w,.2);
});
test('fitting skills reduce steps and widen alignment without granting automatic progress',()=>{
 const j=newRepairJob('gear','replace','p1',{fast:true});assert.equal(j.stages.length,1);
 const has=id=>id==='repair_steady_wrench';assert.equal(repairTolerance(j,has,()=>false),1);
 j.dial=0;assert.equal(repairTap(j,0,false),'miss');assert.equal(j.step,0);
 while(j.dial<j.targets[j.step])moveDial(j,1);
 assert.equal(repairTap(j,0,false),'done');assert.equal(j.perfect,false);
});
test('service skills and equipment change real service rounds and restore amounts',()=>{
 assert.equal(newRepairJob('gear','service','p1').stages.length,3);
 assert.equal(newRepairJob('gear','service','p1',{clean:true}).stages.length,2);
 assert.equal(newRepairJob('gear','service','p1',{rhythm:true}).stages.length,1);
 assert.ok(serviceRestore(()=>true)>serviceRestore(()=>false));
});
