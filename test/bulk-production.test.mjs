import test from 'node:test';
import assert from 'node:assert/strict';
import { createProduction,act,tick,audit,MACHINES,CASE,connectionProblem } from '../src/bulk-production.js';
const run=(s,t)=>{for(let i=0;i<t*4;i++)tick(s,.25);};
const m=(s,kind)=>s.nodes.find(n=>n.kind===kind);
test('Bulkprototyp: hela kedjan omvandlar 96 portioner till exakt åtta kartonger',()=>{
  const s=createProduction();const before={...s.stock};
  assert.ok(act(s,'load',{id:'M1'}).ok);assert.ok(act(s,'load',{id:'M1'}).ok);
  act(s,'run',{value:true});run(s,600);
  for(const n of s.nodes)assert.equal(n.processed,96,n.kind);
  assert.equal(s.stock.potatoes,before.potatoes-96);
  assert.equal(s.stock.water,before.water-48);assert.equal(s.stock.oil,before.oil-24);
  assert.equal(s.stock.spice,before.spice-96);assert.equal(s.stock.bags,before.bags-96);
  assert.equal(s.stock.cardboard,before.cardboard-8);
  assert.equal(s.dispatched,8);assert.ok(audit(s).balanced);
  assert.ok(act(s,'collect',{id:'M9'}).ok);assert.equal(s.cartons,8);
  assert.ok(!act(s,'collect',{id:'M9'}).ok);
  let cash=s.cash;assert.ok(act(s,'sell').ok);assert.equal(s.cash,cash+8*72);
  assert.ok(!act(s,'sell').ok);assert.ok(audit(s).balanced);
});
test('Stopp, oljebrist och fullt utflöde bevarar material utan dubbletter',()=>{
  const s=createProduction();s.stock.oil=0;act(s,'load',{id:'M1'});act(s,'run',{value:true});run(s,180);
  assert.equal(m(s,'fry').processed,0);assert.ok(m(s,'fry').input>0);assert.ok(audit(s).balanced);
  act(s,'buy',{key:'oil'});run(s,240);assert.equal(s.dispatched,4);
  act(s,'run',{value:false});const saved=structuredClone(s);run(s,10);assert.deepEqual(s,saved);
  act(s,'run',{value:true});for(let i=0;i<5;i++){act(s,'load',{id:'M1'});run(s,150);}
  assert.equal(s.nodes.at(-1).output,96);assert.ok(audit(s).balanced);
  assert.ok(s.nodes.every(n=>n.input<=MACHINES[n.kind].buffer&&n.output<=MACHINES[n.kind].buffer));
});
test('Parallell fritös får last på båda grenarna och höjer faktiskt kapaciteten',()=>{
  function simulate(parallel){
    const s=createProduction();if(parallel)assert.ok(act(s,'doubleFryer').ok);
    // Överskottslager för isolerad jämförelse av kapacitet.
    for(const k of Object.keys(s.stock))s.stock[k]=10000;
    act(s,'run',{value:true});
    for(let i=0;i<600*4;i++){if(i%8===0)act(s,'load',{id:'M1'});tick(s,.25);if(i%4===0)act(s,'collect',{id:'M9'});}
    assert.ok(audit(s).balanced);
    return s;
  }
  const single=simulate(false),double=simulate(true);
  assert.equal(double.nodes.filter(n=>n.kind==='fry').length,2);
  assert.ok(double.nodes.filter(n=>n.kind==='fry').every(n=>n.processed>0));
  assert.ok(double.dispatched>single.dispatched,JSON.stringify({single:single.dispatched,double:double.dispatched}));
});
test('Placering, flytt, validering av kedjan, bortkoppling och service',()=>{
  const s=createProduction(), cash=s.cash;
  assert.ok(!act(s,'add',{kind:'fry',x:8,z:2}).ok);assert.equal(s.cash,cash);
  assert.ok(connectionProblem(s,'M1','M5'));
  const a=act(s,'add',{kind:'fry',x:8,z:0});assert.ok(a.ok);
  assert.ok(act(s,'connect',{from:'M4',to:a.id}).ok);
  assert.ok(act(s,'connect',{from:a.id,to:'M6'}).ok);
  assert.ok(act(s,'move',{id:a.id,x:8,z:1}).ok);assert.equal(s.nodes.at(-1).z,1);
  assert.ok(!act(s,'move',{id:a.id,x:8,z:2}).ok);
  const x=s.nodes.at(-1);x.wear=100;let old=s.stock.parts;assert.ok(act(s,'service',{id:x.id}).ok);assert.equal(x.wear,0);assert.equal(s.stock.parts,old-1);
  assert.ok(act(s,'remove',{id:x.id}).ok);assert.ok(!s.edges.some(e=>e.from===x.id||e.to===x.id));
  act(s,'run',{value:true});assert.ok(!act(s,'add',{kind:'wash',x:0,z:0}).ok);
});
test('Otillräcklig budget lämnar den parallella linjen helt orörd',()=>{
  const s=createProduction();s.cash=MACHINES.fry.price;const before=structuredClone(s);
  assert.ok(!act(s,'doubleFryer').ok);assert.deepEqual(s,before);
});
