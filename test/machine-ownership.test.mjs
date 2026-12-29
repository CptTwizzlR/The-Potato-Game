import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeMachineOwnership,allocateMachineOrder,receiveMachineOrder,placeOwnedMachine,releaseOwnedMachine,findOwnedMachine,ownsMachineTier} from '../src/machine-ownership.js';
const world=()=>({lines:[{st:Array.from({length:7},(_,k)=>k===1?{tier:0,lvl:0,tool:{level:2,hand:true}}:{tier:0,lvl:0})}],orders:[]});
const point=(x=1)=>({x,z:4,facing:0,room:'hall'});
const order=(g,tier=1,k=1)=>allocateMachineOrder(g,{line:0,k,tier,eta:300});
const install=(g,tier=1,k=1,x=2)=>{const o=order(g,tier,k);assert.ok(receiveMachineOrder(g,o));return placeOwnedMachine(g,o.machineId,point(x));};

test('gamla handverktyg, maskiner och order bevaras; väntande maskiner får separata ID:n',()=>{
  const g=world();g.lines[0].st[2]={tier:1,lvl:1,wear:{blade:.4}};
  g.orders=[{kind:'machine',line:0,k:1,tier:1,eta:500,arrived:true,legacy:'old'},
    {kind:'machine',line:0,k:1,tier:1,eta:700}, {kind:'machine',line:0,k:6,tier:2,eta:800},
    {kind:'potato',n:10,eta:100}];
  const before=structuredClone(g.lines[0].st);
  normalizeMachineOwnership(g);
  assert.deepEqual(g.lines[0].st,before);
  assert.notEqual(g.orders[0].machineId,g.orders[1].machineId);
  assert.equal(g.orders[0].legacy,'old');assert.equal(g.orders[0].arrived,true);
  assert.equal(g.orders[2].machineId,undefined);assert.equal(g.orders[3].kind,'potato');
  const normalized=structuredClone(g);normalizeMachineOwnership(g);assert.deepEqual(g,normalized);
});
test('Used, New och en extra Used kan ägas, placeras och arbeta med individuella data',()=>{
  const g=world();normalizeMachineOwnership(g);const original=structuredClone(g.lines[0].st[1]);
  const first=install(g,1,1,2),second=install(g,2,1,6),third=install(g,1,1,10);
  assert.equal(g.lines[0].st.length,10);assert.deepEqual(g.lines[0].st[1],original);
  assert.equal(new Set([first.data.machineId,second.data.machineId,third.data.machineId]).size,3);
  assert.equal(first.data.kind,1);assert.equal(second.data.tier,2);assert.equal(third.data.tier,1);
  first.data.wear={roller:.7};first.data.lvl=3;second.data.wear={roller:.1};
  assert.notDeepEqual(first.data.wear,second.data.wear);assert.equal(second.data.lvl,0);
  assert.equal(ownsMachineTier(g,0,1,1),true);assert.equal(ownsMachineTier(g,0,1,2),true);assert.equal(ownsMachineTier(g,0,1,3),false);
});
test('leverans och placering går inte att upprepa för samma fysiska ID',()=>{
  const g=world(),o=order(g);assert.ok(receiveMachineOrder(g,o));assert.equal(receiveMachineOrder(g,o),null);
  assert.equal(g.machineStock.length,1);assert.equal(placeOwnedMachine(g,o.machineId,{x:NaN,z:0,facing:0}),null);
  assert.ok(placeOwnedMachine(g,o.machineId,point()));assert.equal(placeOwnedMachine(g,o.machineId,point()),null);
  assert.equal(receiveMachineOrder(g,o),null);assert.equal(g.machineStock.length,0);assert.equal(g.lines[0].st.length,8);
});
test('stuvning, försäljning och spar/laddning bevarar maskinens ID och individuella skick',()=>{
  const g=normalizeMachineOwnership(world()),a=install(g,3,3,1),b=install(g,4,4,5);
  const aID=a.data.machineId,bID=b.data.machineId;a.data.oil=.64;a.data.wear={pump:.28};
  b.data.tubs[1]={f:2,n:14};assert.equal(a.data.filters,0);
  assert.ok(releaseOwnedMachine(g,aID,{keep:true}));assert.equal(g.lines[0].st.length,8);
  assert.equal(findOwnedMachine(g,bID).slot,7);assert.equal(findOwnedMachine(g,aID),null);
  const loaded=JSON.parse(JSON.stringify(g));normalizeMachineOwnership(loaded);
  assert.deepEqual(loaded,g);const restored=placeOwnedMachine(loaded,aID,point(11));
  assert.equal(restored.data.oil,.64);assert.deepEqual(restored.data.wear,{pump:.28});assert.equal(restored.data.position.x,11);
  assert.deepEqual(findOwnedMachine(loaded,bID).data.tubs[1],{f:2,n:14});
  assert.ok(releaseOwnedMachine(loaded,bID));assert.equal(findOwnedMachine(loaded,bID),null);
  assert.equal(loaded.machineStock.length,0);assert.equal(loaded.lines[0].st.length,8);
  assert.notEqual(order(loaded).machineId,bID);assert.notEqual(order(loaded).machineId,aID);
  const oldDelivery={kind:'machine',line:0,k:4,tier:4,machineId:bID,arrived:true};
  assert.equal(receiveMachineOrder(loaded,oldDelivery),null);
  loaded.orders.push(oldDelivery);normalizeMachineOwnership(loaded);assert.equal(loaded.orders.length,0);
  assert.ok(loaded.retiredMachineIds.includes(bID));
});
test('dubbel-ID i sparning duplicerar inte leveranser; redan placerade slotar bevaras',()=>{
  const g=world();const a=install(g),id=a.data.machineId;
  g.machineStock.push({machineId:id,line:0,k:1,tier:1});
  g.orders.push({kind:'machine',machineId:id,line:0,k:1,tier:1});
  g.lines[0].st.push({...a.data,position:point(10)});
  normalizeMachineOwnership(g);
  assert.equal(g.lines[0].st.length,9);assert.equal(g.machineStock.length,0);assert.equal(g.orders.length,0);
  assert.notEqual(g.lines[0].st[7].machineId,g.lines[0].st[8].machineId);
  assert.deepEqual(g.lines[0].st[8].position,point(10));
});
