import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyCellarSales,makeCellarOrder,cellarSalesDue,tickCellarSales,acceptCellarOrder,stageCellarOrder,normalizeCellarSales,pickupPhase,cellarCartonQuality} from '../src/cellar-sales.js';
const carton=(serial,q=.88)=>({serial,n:4,q});
const offer=(time=160)=>{const s=emptyCellarSales();assert.equal(tickCellarSales(s,time).changed,true);assert.equal(cellarSalesDue(s,time),false);tickCellarSales(s,s.nextAt);return s;};
test('order from the fictional client accepts only the current ID',()=>{
 const s=offer();assert.equal(s.active.phase,'offered');assert.equal(s.active.n,1);
 assert.equal(acceptCellarOrder(s,999,180),false);assert.equal(acceptCellarOrder(s,s.active.id,180),true);
 assert.equal(acceptCellarOrder(s,s.active.id,180),false);assert.equal(s.active.phase,'accepted');
});
test('stage reserves only qualifying cellar cartons; duplicate staging cannot consume again',()=>{
 const s=offer(),id=s.active.id;acceptCellarOrder(s,id,180);
 const pack={cartons:[carton(1,.75),carton(2,.92),carton(3,.88)],serial:3,partial:[]};
 assert.equal(cellarCartonQuality(pack.cartons[0]),1);
 assert.equal(stageCellarOrder(s,pack,id),true);assert.deepEqual(s.active.staged,[carton(3,.88)]);
 assert.deepEqual(pack.cartons,[carton(1,.75),carton(2,.92)]);assert.equal(stageCellarOrder(s,pack,id),false);
});
test('empty pickup pays nothing, leaves accepted order and schedules a later visit',()=>{
 const s=offer(),id=s.active.id;acceptCellarOrder(s,id,180);
 const pack={cartons:[carton(1,.75)]};
 assert.equal(stageCellarOrder(s,pack,id),false);
 assert.equal(tickCellarSales(s,s.visit.arrive).payout,0);assert.equal(s.active.id,id);assert.equal(s.visit.handled,true);
 const end=s.visit.end;tickCellarSales(s,end);assert.ok(s.visit.start>end);assert.equal(s.totalCash,0);assert.equal(pack.cartons.length,1);
});
test('one payout after collection, no duplicate after repeated tick or reload',()=>{
 const s=offer(),o=s.active;acceptCellarOrder(s,o.id,180);
 const p={cartons:[carton(1)],partial:[],serial:1};stageCellarOrder(s,p,o.id);const at=s.visit.arrive;
 assert.equal(tickCellarSales(s,at-1).payout,0);
 const restored=normalizeCellarSales(JSON.parse(JSON.stringify(s)),p);
 assert.equal(restored.active.phase,'staged');assert.equal(restored.active.staged.length,1);
 assert.equal(tickCellarSales(restored,at).payout,o.pay);
 assert.equal(restored.active,null);assert.equal(restored.totalCartons,1);assert.equal(restored.totalCash,o.pay);
 assert.equal(tickCellarSales(restored,at).payout,0);
 const after=normalizeCellarSales(JSON.parse(JSON.stringify(restored)),p);
 assert.equal(tickCellarSales(after,at).payout,0);assert.equal(after.history.length,1);
 tickCellarSales(after,after.visit.end);tickCellarSales(after,after.nextAt);
 assert.equal(after.active.id,o.id+1);assert.equal(p.cartons.length,0);
});
test('collection animation windows allow both daylight and nighttime gameplay',()=>{
 for(const t of [120,400]){
  const s=offer(t);acceptCellarOrder(s,s.active.id,t+17);const v=s.visit;
  assert.equal(pickupPhase(v,v.start-1),'away');assert.equal(pickupPhase(v,v.start+1),'arriving');
  assert.equal(pickupPhase(v,v.arrive+1),'leaving');assert.equal(pickupPhase(v,v.end),'away');
 }
});
