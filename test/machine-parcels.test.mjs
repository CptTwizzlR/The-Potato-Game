import {test} from 'node:test';
import assert from 'node:assert/strict';
import {largeMachineParcel,mailboxParcelLayout} from '../src/machine-parcels.js';
test('maskinleveranser är betydligt större än vanliga kollin, med plats för både maskin och paket',()=>{
  const orders=[{kind:'machine',machineId:'m1',arrived:true},{kind:'supply',arrived:true},{kind:'part',arrived:true},{kind:'bulkModule',arrived:false}];
  const plan=mailboxParcelLayout(orders);
  assert.equal(plan.length,3);
  assert.equal(plan.filter(p=>largeMachineParcel(p.order)).length,1);
  assert.ok(plan[0].w>plan[1].w&&plan[0].h>plan[1].h&&plan[0].d>plan[1].d);
  for(const p of plan)assert.ok(Math.abs(p.x)+p.w/2<.81&&Math.abs(p.z)+p.d/2<.55);
  assert.ok(plan[0].x+plan[0].w/2<plan[1].x-plan[1].w/2);
});
test('två stora lådor ryms på pallen och små kollin får visas på deras ovansida',()=>{
  const plan=mailboxParcelLayout([{kind:'machine',arrived:true},{kind:'bulkModule',arrived:true},{kind:'part',arrived:true}]);
  assert.equal(plan.length,3);
  assert.ok(plan[0].x+plan[0].w/2<plan[1].x-plan[1].w/2);
  assert.ok(plan[2].y>=plan[0].y+plan[0].h);
});
