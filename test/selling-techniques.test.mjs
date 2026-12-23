import test from 'node:test';
import assert from 'node:assert/strict';
import { counterTerms, wholesaleStock } from '../src/selling-techniques.js';
const order=(id,rid,minG,n,due=4)=>({id,rid,minG,n,due,ppc:45});
test('stock check accounts for existing orders of the same recipe without changing stock',()=>{
  const stock={n:5,gs:{1:2,3:1,6:2}}, incoming=order(4,'classic',6,2);
  assert.deepEqual(wholesaleStock(stock,incoming,[order(1,'classic',3,2),order(2,'bbq',1,99)]),{ready:1,missing:1});
  assert.deepEqual(stock.gs,{1:2,3:1,6:2});
});
test('stock check uses lowest qualifying grades first and reports exact shortfall',()=>{
  const stock={gs:{2:2,5:1}};
  assert.deepEqual(wholesaleStock(stock,order(4,'classic',5,1),[order(2,'classic',2,2)]),{ready:1,missing:0});
  assert.deepEqual(wholesaleStock(null,order(4,'classic',5,3),[]),{ready:0,missing:3});
});
test('counteroffer changes only terms and is available once',()=>{
  const original=order(1,'classic',2,3);
  assert.deepEqual(counterTerms(original),{due:5,ppc:40,countered:true});
  assert.equal(original.ppc,45);
  assert.equal(counterTerms({...original,...counterTerms(original)}),null);
});
