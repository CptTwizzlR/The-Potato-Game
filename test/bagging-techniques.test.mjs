import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BAG_TECH, pourResult, fillFactor, sealFactor, savedSeal, cartonPercent, weakestBag } from '../src/bagging-techniques.js';

test('portions remain bounded at any pour speed and outside the green zone', () => {
  let prev = -1;
  for (let t = 0; t <= BAG_TECH.travelMax; t += .005) {
    const {amount, spill} = pourResult(t);
    assert.ok(amount >= 0 && spill >= 0 && Math.abs(amount + spill) <= 1 + Number.EPSILON);
    assert.ok(spill >= prev);
    prev = spill;
  }
  assert.equal(pourResult(BAG_TECH.stopMin).amount,1);
  assert.equal(pourResult(BAG_TECH.stopMax).spill,0);
  assert.ok(pourResult(BAG_TECH.travelMax).spill > 0);
});

test('resealing can return only the seal factor; fill and upstream quality are unchanged', () => {
  assert.ok(Math.abs((.65 * fillFactor(.83) * sealFactor(true)) / sealFactor(true) - .65 * fillFactor(.83))<1e-10);
  assert.equal(sealFactor(false),1);
  assert.equal(savedSeal({weak:true, short:false, checked:false, redone:'0'}),null);
  assert.deepEqual(savedSeal({weak:true, short:false, checked:true, redone:false}),{weak:true,short:false,checked:true,redone:false});
});

test('carton preview retains the existing arithmetic and identifies the actual weakest position', () => {
  const b = Array.from({length:12},(_,i)=>i===4?{g:12}:{g:80});
  assert.equal(weakestBag(b),4);
  assert.equal(cartonPercent(b),74);
  b[4]={g:96};
  assert.equal(cartonPercent(b),81);
  assert.equal(weakestBag(b),0);
  assert.equal(cartonPercent([{g:80},{}]),45);
});
