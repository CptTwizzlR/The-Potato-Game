import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bulkTierRequirement,bulkTierResearchReady,INDUSTRIAL_BULK_RESEARCH,ROBOTIC_BULK_RESEARCH} from '../src/bulk-tier-research.js';
const base=()=>({premises:'hall',research:{done:['industrial_line_design','bulk_production']}});
test('Bulk tier gates preserve baseline Used and New, discover Industrial then Robotics in order',()=>{
 const g=base();assert.equal(bulkTierRequirement(g,1),null);assert.equal(bulkTierRequirement(g,2),null);
 assert.equal(bulkTierResearchReady(g,3),true);assert.ok(bulkTierRequirement(g,3));assert.equal(bulkTierResearchReady(g,4),false);
 assert.ok(bulkTierRequirement(g,99));g.research.done.push(INDUSTRIAL_BULK_RESEARCH);assert.equal(bulkTierRequirement(g,3),null);
 g.research.done.push('robotic_handling','prototype_bench');assert.equal(bulkTierResearchReady(g,4),true);assert.ok(bulkTierRequirement(g,4));
 g.research.done.push(ROBOTIC_BULK_RESEARCH);assert.equal(bulkTierRequirement(g,4),null);
 g.premises='workshop';assert.ok(bulkTierRequirement(g,2));assert.equal(bulkTierResearchReady(g,3),false);
});
