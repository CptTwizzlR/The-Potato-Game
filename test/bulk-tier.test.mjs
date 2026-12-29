import test from 'node:test';
import assert from 'node:assert/strict';
import {MACHINES,CASE,BULK_TIERS,BULK_TIMINGS,bulkSpec,bulkNodeSpec,bulkMaterialQty,bulkCrateHint,act,tick,audit,createProduction} from '../src/bulk-production.js';
import {newFactoryBulk,bulkReceive,bulkInventoryCount,bulkInventoryKey,bulkBuild,normalizeFactoryBulk} from '../src/bulk-factory-rules.js';
const kinds=Object.keys(MACHINES);
const run=(s,t)=>{for(let i=0;i<t*4;i++)tick(s,.25);};
const pipeline=tiers=>{
  const s=newFactoryBulk();
  for(const [i,kind] of kinds.entries()){
    const tier=tiers[i];assert.ok(bulkReceive(s,kind,tier));
    assert.ok(bulkBuild(s,'place',{kind,tier,cell:[i,2]}).ok);
  }
  s.beltStock=40;s.stock={potatoes:0,water:240,oil:120,spice:480,bags:480,cardboard:48,power:240,parts:6};
  for(let i=1;i<kinds.length;i++)assert.ok(bulkBuild(s,'connect',{from:'M'+i,to:'M'+(i+1)}).ok);
  return s;
};
test('Fyra bulkvarianter bevarar New och skalar batch, lager, tid, slitage och pris',()=>{
  assert.equal(Object.keys(BULK_TIERS).length,4);
  for(const kind of kinds){
    const legacy=MACHINES[kind];assert.strictEqual(bulkSpec(kind),legacy);
    for(const tier of [1,2,3,4]){
      const d=bulkSpec(kind,tier);
      assert.equal(d.batch,(kind==='fry'?6:12)*2**(tier-1));
      assert.equal(d.buffer,d.batch*4);
      assert.equal(d.price,Math.round(legacy.price*[.5,1,2.4,5][tier-1]));
      assert.equal(d.seconds,BULK_TIMINGS[kind][tier-1]);
      assert.equal(d.wear,legacy.wear*[1.65,1,.65,.45][tier-1]);
      assert.equal(d.power,legacy.power);assert.deepEqual(d.requirements,legacy.requirements);
      assert.equal(bulkNodeSpec({kind,tier}),d);
    }
  }
});
test('En fristående variant beställs, placeras, roteras/flyttas och förvaras som rätt tier',()=>{
  const s=newFactoryBulk();s.inventory.fry=2;
  for(const tier of [1,3,4])assert.ok(bulkReceive(s,'fry',tier));
  assert.equal(bulkInventoryCount(s,'fry'),2);
  assert.equal(bulkBuild(s,'place',{kind:'fry',tier:99,cell:[1,1]}).ok,false);
  for(const tier of [1,2,3,4])assert.ok(bulkBuild(s,'place',{kind:'fry',tier,cell:[tier,1],facing:1}).ok);
  assert.deepEqual(s.nodes.map(n=>n.tier),[1,2,3,4]);
  assert.ok(bulkBuild(s,'move',{id:'M4',cell:[6,1],facing:2}).ok);
  assert.equal(s.nodes.at(-1).id,'M4');assert.equal(s.nodes.at(-1).tier,4);assert.equal(s.nodes.at(-1).facing,2);
  s.nodes.at(-1).wear=38;s.nodes.at(-1).processed=192;s.nodes.at(-1).serviceCount=2;
  assert.ok(bulkBuild(s,'stow',{id:'M4'}).ok);
  assert.equal(bulkInventoryCount(s,'fry',4),1);assert.equal(bulkInventoryCount(s,'fry',3),0);
  assert.equal(bulkInventoryCount(s,'fry',2),1);
  assert.ok(bulkBuild(s,'place',{kind:'fry',tier:4,cell:[6,1]}).ok);
  assert.equal(s.nodes.at(-1).id,'M4');assert.equal(s.nodes.at(-1).tier,4);
  assert.equal(s.nodes.at(-1).wear,38);assert.equal(s.nodes.at(-1).processed,192);assert.equal(s.nodes.at(-1).serviceCount,2);
  assert.equal(bulkInventoryCount(s,'fry',4),0);
});
test('Äldre sparning får New utan att ändra ID, lager, jobb, slitage, band eller last',()=>{
  const s=pipeline(kinds.map(()=>2));
  s.inventory={wash:3,'wash:1':1,'fry:2':2};
  for(const n of s.nodes)delete n.tier;
  s.stock.potatoes=48;assert.ok(act(s,'load',{id:'M1',qty:48}).ok);
  act(s,'run',{value:true});run(s,2.25);s.nodes[0].wear=27;
  const before=structuredClone(s),after=normalizeFactoryBulk(s);
  for(const [i,n] of after.nodes.entries())assert.deepEqual(n,{...before.nodes[i],tier:2});
  assert.deepEqual(after.edges,before.edges);assert.equal(after.loaded,before.loaded);
  assert.equal(after.inventory[bulkInventoryKey('wash',2)],3);
  assert.equal(after.inventory[bulkInventoryKey('wash',1)],1);assert.equal(after.inventory[bulkInventoryKey('fry',2)],2);
  assert.equal(after.inventory.wash,undefined);assert.deepEqual(normalizeFactoryBulk(after),after);
  assert.ok(audit(after).balanced);
});
test('Blandad linje över fyra tiers bevarar 96 portioner, 8 kartonger och förbrukning vid sparning',()=>{
  let s=pipeline([4,3,2,1,4,3,2,1,4]);
  const start={...s.stock};
  for(let i=0;i<2;i++){s.stock.potatoes=48;assert.ok(act(s,'load',{id:'M1',qty:48}).ok);}
  act(s,'run',{value:true});run(s,6);
  s=normalizeFactoryBulk(JSON.parse(JSON.stringify(s)));
  for(let i=0;i<2400;i++){tick(s,.25);assert.ok(audit(s).balanced);}
  assert.deepEqual(s.nodes.map(n=>n.processed),kinds.map(()=>96));assert.equal(s.dispatched,8);
  assert.equal(s.stock.water,start.water-48);assert.equal(s.stock.oil,start.oil-24);
  assert.equal(s.stock.spice,start.spice-96);assert.equal(s.stock.bags,start.bags-96);
  assert.equal(s.stock.cardboard,start.cardboard-8);
  assert.ok(act(s,'collect',{id:'M9'}).ok);assert.equal(s.cartons,8);
  assert.equal(act(s,'collect',{id:'M9'}).ok,false);
});
test('En liten fritös är en verklig flaskhals jämfört med en Robotics-fritös',()=>{
  const simulate=tier=>{
    const s=createProduction();s.nodes.find(n=>n.kind==='fry').tier=tier;
    for(const k of Object.keys(s.stock))s.stock[k]=10000;
    act(s,'run',{value:true});
    for(let i=0;i<600*4;i++){if(i%8===0)act(s,'load',{id:'M1'});tick(s,.25);if(i%4===0)act(s,'collect',{id:'M9'});}
    assert.ok(audit(s).balanced);return s.dispatched;
  };
  assert.ok(simulate(4)>simulate(1));
});

test('Förvarad modul överlever sparning och återplacering utan gratis service eller nytt ID',()=>{
  let s=newFactoryBulk();bulkReceive(s,'peel',3);
  assert.ok(bulkBuild(s,'place',{kind:'peel',tier:3,cell:[2,2]}).ok);
  s.nodes[0].wear=87;s.nodes[0].processed=48;s.nodes[0].serviceCount=1;
  assert.ok(bulkBuild(s,'stow',{id:'M1'}).ok);
  s=normalizeFactoryBulk(JSON.parse(JSON.stringify(s)));
  assert.equal(s.storedModules.length,1);assert.equal(s.storedModules[0].wear,87);
  assert.ok(bulkBuild(s,'place',{kind:'peel',tier:3,cell:[3,2],facing:2}).ok);
  assert.equal(s.nodes[0].id,'M1');assert.equal(s.nodes[0].tier,3);
  assert.equal(s.nodes[0].wear,87);assert.equal(s.nodes[0].processed,48);
  assert.equal(s.nodes[0].serviceCount,1);assert.equal(s.nodes[0].facing,2);
  assert.equal(s.storedModules.length,0);assert.equal(bulkInventoryCount(s,'peel',3),0);
});

test('Full äldre New-peeler med 70 i IN och ett 24-jobb bevaras och slutför exakt ett batch efter load',()=>{
  const s=pipeline(kinds.map(()=>2)),p=s.nodes.find(n=>n.kind==='peel');
  // En verklig gammal sparbild efter att ett jobb har startat; input 70 + job 24 är giltigt för New.
  for(const n of s.nodes)delete n.tier;
  p.input=70;p.job={qty:24,remaining:.25,total:3.1};p.wear=18;p.processed=24;
  s.loaded=94;s.running=true;s.inventory={peel:2};
  const before=structuredClone(s),restored=normalizeFactoryBulk(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.nodes.length,before.nodes.length);
  assert.deepEqual(restored.edges,before.edges);
  const n=restored.nodes.find(n=>n.id===p.id);
  assert.equal(n.tier,2);assert.equal(n.input,70);assert.deepEqual(n.job,before.nodes[2].job);
  assert.equal(n.wear,18);assert.equal(bulkInventoryCount(restored,'peel',2),2);
  assert.ok(audit(restored).balanced);tick(restored,.25);
  assert.equal(n.processed,48);assert.equal(n.output,24);assert.equal(n.input,70);assert.equal(n.job,null);
  assert.ok(audit(restored).balanced);
});


test('Kartong- och dispatchportar använder kartonger, inte potatisportioner i UI',()=>{
 assert.equal(bulkMaterialQty(24,7),'2 cartons');assert.equal(bulkMaterialQty(96,8),'8 cartons');
 assert.equal(bulkMaterialQty(48,6),'48 bags');assert.equal(bulkMaterialQty(12,4),'12 portions');
 assert.equal(bulkMaterialQty(12,2),'12 potatoes');
});


test('Intake accepterar exakt upp till två satser i alla fyra tiers utan materialförlust',()=>{
 for(const tier of [1,2,3,4]){
  const s=newFactoryBulk();bulkReceive(s,'intake',tier);assert.ok(bulkBuild(s,'place',{kind:'intake',tier,cell:[1,1]}).ok);
  const n=s.nodes[0],cap=bulkNodeSpec(n).batch*2;
  s.stock.potatoes=cap*2+9;
  assert.ok(act(s,'load',{id:n.id,qty:cap+100}).ok);assert.equal(n.input,cap);assert.equal(s.loaded,cap);assert.equal(s.stock.potatoes,cap+9);
  assert.ok(act(s,'load',{id:n.id,qty:cap-1}).ok);assert.equal(n.input,cap*2-1);assert.equal(s.stock.potatoes,10);
  assert.ok(act(s,'load',{id:n.id,qty:10}).ok);assert.equal(n.input,cap*2);assert.equal(s.loaded,cap*2);assert.equal(s.stock.potatoes,9);
  assert.equal(act(s,'load',{id:n.id}).ok,false);assert.equal(s.stock.potatoes,9);assert.ok(audit(s).balanced);
  n.input-=7;s.loaded-=7;s.stock.potatoes=3;assert.ok(act(s,'load',{id:n.id}).ok);assert.equal(n.input,cap*2-4);assert.equal(s.stock.potatoes,0);assert.ok(audit(s).balanced);
 }
});

test('Used-fritösens halva sats väntar på full tolvportionsback och får tydlig status',()=>{
 const s=newFactoryBulk();bulkReceive(s,'fry',1);bulkReceive(s,'season',1);bulkBuild(s,'place',{kind:'fry',tier:1,cell:[1,1]});bulkBuild(s,'place',{kind:'season',tier:1,cell:[2,1]});s.beltStock=1;bulkBuild(s,'connect',{from:'M1',to:'M2'});
 const n=s.nodes[0],e=s.edges[0];s.stock.oil=20;s.stock.power=20;n.input=12;s.loaded=12;s.running=true;
 run(s,14.25);assert.equal(n.output,6);assert.equal(e.cargo,0);assert.match(bulkCrateHint(s,n),/6\/12 portions/);
 run(s,14.25);assert.equal(n.output,12);assert.equal(bulkCrateHint(s,n),'');
 run(s,.25);assert.equal(n.output,0);assert.equal(e.cargo,12);assert.ok(audit(s).balanced);
});
