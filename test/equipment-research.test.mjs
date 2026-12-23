import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const config=readFileSync(new URL('../src/config.js',import.meta.url),'utf8');
import { equipmentToolProject, equipmentToolStation, equipmentMachineProject } from '../src/equipment-research.js';
test('every specialized hand tool has a real research project and work category',()=>{
  for (const [k,station] of ['in','skal','skiv','fry','krydd','pase'].entries()) {
    assert.equal(equipmentToolStation(station),k);
    for(let i=0;i<2;i++) {
      const id=equipmentToolProject(station,i);
      assert.match(config,new RegExp(String.raw`id:\s*['"]${id}['"][^\n]+equipment:true`));
    }
    assert.equal(equipmentToolProject(station,2),null);
  }
  assert.equal(equipmentToolProject('salj',0),null);
});
test('used machines require only space and all higher tiers resolve to existing research',()=>{
  for(let k=0;k<7;k++) {
    assert.equal(equipmentMachineProject(k,1),null);
    for(let tier=2;tier<5;tier++)assert.ok(config.includes(`'${equipmentMachineProject(k,tier)}'`));
  }
  assert.equal(equipmentMachineProject(2,2),'batch_hopper');
  assert.equal(equipmentMachineProject(2,3),'twin_cutters');
  assert.equal(equipmentMachineProject(4,4),'robotic_handling');
  assert.match(config,/id:'industrial_line_design'.*parent:'modern_machine_tools'/);
});
