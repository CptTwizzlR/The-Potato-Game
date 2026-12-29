import test from 'node:test';
import assert from 'node:assert/strict';
import {MACHINES,BULK_TIMINGS,bulkSpec,createProduction,act,tick,audit,statusOf} from '../src/bulk-production.js';
import {newFactoryBulk,bulkReceive,bulkBuild,normalizeFactoryBulk} from '../src/bulk-factory-rules.js';
const run=(s,t)=>{for(let i=0;i<t*4;i++){tick(s,.25);assert.ok(audit(s).balanced);}};
const module=(kind,tier=2,input=0)=>{
  const s=newFactoryBulk();bulkReceive(s,kind,tier);assert.ok(bulkBuild(s,'place',{kind,tier,cell:[0,0]}).ok);
  for(const k of Object.keys(s.stock))s.stock[k]=1000;
  s.nodes[0].input=input;s.loaded=input;s.running=true;return s;
};
test('Exakta godkända cykeltider per nivå',()=>{
  const seconds={
    intake:[6,9,13,18],wash:[10,15,22,32],peel:[12,18,26,38],slice:[10,15,22,32],
    fry:[14,21,30,43],season:[8,12,18,26],pack:[10,15,22,32],carton:[8,12,18,26],dispatch:[4,6,9,13]
  };
  assert.deepEqual(BULK_TIMINGS,seconds);
  for(const [kind,times] of Object.entries(seconds))for(const [i,t] of times.entries())assert.equal(bulkSpec(kind,i+1).seconds,t);
});
test('Normal drift kräver hel batch, hela förbrukningen och plats för hela OUT',()=>{
  const s=module('wash',3,47),n=s.nodes[0];assert.equal(s.flush,false);
  run(s,2);assert.equal(n.job,null);assert.equal(statusOf(s,n),'Waiting for input');
  n.input++;s.loaded++;s.stock.water=23.5;
  run(s,2);assert.equal(n.job,null);assert.equal(n.input,48);assert.equal(statusOf(s,n),'Needs wash water');
  s.stock.water=24;s.stock.power=3.83;
  run(s,2);assert.equal(n.job,null);assert.equal(statusOf(s,n),'Needs power');
  s.stock.power=100;n.output=145;s.loaded+=145;
  run(s,2);assert.equal(n.job,null);assert.equal(statusOf(s,n),'Output full');
  n.output--;s.loaded--;run(s,.25);assert.deepEqual(n.job,{qty:48,remaining:22,total:22});
  assert.equal(n.input,0);assert.equal(s.stock.water,0);
  assert.ok(Math.abs(s.stock.power-96.16)<1e-8);
  run(s,21.75);assert.equal(n.output,144);run(s,.25);assert.equal(n.output,192);
});
test('Bandet avgår med exakt tolv, väntar på hel IN-plats och kör kvarvarande tolv nästa tur',()=>{
  const s=module('intake',2),a=s.nodes[0];s.running=false;
  bulkReceive(s,'wash');bulkBuild(s,'place',{kind:'wash',cell:[1,0]});s.beltStock=1;bulkBuild(s,'connect',{from:a.id,to:'M2'});
  const b=s.nodes[1],e=s.edges[0];b.enabled=false;
  a.output=11;s.loaded=11;s.running=true;run(s,2);assert.equal(e.cargo,0);
  a.output=24;s.loaded=24;run(s,.25);assert.equal(e.cargo,12);assert.equal(a.output,12);
  b.input=85;s.loaded+=85;run(s,2);assert.equal(e.cargo,12);assert.equal(b.input,85);
  b.input=84;s.loaded--;run(s,.25);assert.equal(e.cargo,0);assert.equal(b.input,96);assert.equal(a.output,12);
  b.input=84;s.loaded-=12;run(s,.25);assert.equal(e.cargo,12);assert.equal(a.output,0);
});
test('Flush bevarar 5 restportioner, fullfölj kartonger först efter påfyllning, inga dubbla leveranser',()=>{
  let s=createProduction();assert.ok(act(s,'load',{id:'M1',qty:17}).ok);
  act(s,'run',{value:true});run(s,180);assert.equal(s.nodes[0].input,17);
  act(s,'flush',{value:true});run(s,400);
  assert.equal(s.nodes.at(-2).input,5);assert.equal(s.dispatched,1);
  assert.ok(act(s,'collect',{id:'M9'}).ok);assert.equal(s.cartons,1);
  assert.equal(act(s,'collect',{id:'M9'}).ok,false);
  assert.equal(s.nodes.at(-2).job,null);
  assert.ok(act(s,'load',{id:'M1',qty:7}).ok);run(s,400);
  assert.equal(s.dispatched,2);assert.ok(act(s,'collect',{id:'M9'}).ok);assert.equal(s.cartons,2);
  assert.ok(audit(s).balanced);
  assert.ok(act(s,'flush',{value:false}).ok);assert.equal(s.flush,false);
  assert.equal(act(s,'flush',{value:'true'}).ok,false);
});
test('Äldre 24-last och deljobb behåller sin faktiska tid och mängd genom normalisering',()=>{
  let s=module('intake',2);s.running=false;
  bulkReceive(s,'wash');bulkBuild(s,'place',{kind:'wash',cell:[1,0]});s.beltStock=1;bulkBuild(s,'connect',{from:'M1',to:'M2'});
  const n=s.nodes[0],e=s.edges[0];
  e.cargo=24;e.remaining=.25;n.job={qty:9,remaining:.5,total:1.4};s.loaded=33;s.running=true;delete s.flush;delete n.tier;
  const before=structuredClone(s);s=normalizeFactoryBulk(JSON.parse(JSON.stringify(s)));
  assert.equal(s.flush,false);assert.deepEqual(s.edges,before.edges);assert.deepEqual(s.nodes[0].job,before.nodes[0].job);
  run(s,.25);assert.equal(s.edges[0].cargo,0);assert.equal(s.nodes[1].job.qty,24);assert.equal(s.nodes[1].job.total,15);
  run(s,.25);assert.equal(s.nodes[0].output,9);assert.equal(s.nodes[0].job,null);
  run(s,1);assert.equal(s.nodes[0].output,9);
  act(s,'flush',{value:true});run(s,1);assert.equal(s.nodes[0].output,0);assert.ok(s.edges[0].cargo===9||s.nodes[1].input===9);
  s=normalizeFactoryBulk(JSON.parse(JSON.stringify(s)));assert.equal(s.flush,true);assert.ok(audit(s).balanced);
});
