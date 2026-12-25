import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { makeStateAssembler, stateWire } from '../src/coop-state-wire.js';

test('starter frames retain the ordinary state format', async () => {
  const frame={ n:1,snapshot:{premises:'starter',additionalLines:[]} };
  assert.deepEqual(await stateWire(frame),[{kind:'state',body:frame}]);
});

test('three-line factory frames reassemble after reordered and duplicate delivery', async () => {
  const frame={n:17,snapshot:{premises:'hall',cargo:randomBytes(62000).toString('hex')}};
  const parts=await stateWire(frame), receive=makeStateAssembler();
  assert.ok(parts.length>1);
  assert.ok(parts.every(p=>p.kind==='statePart'&&JSON.stringify(p.body).length<44000));
  const accept=p=>receive({...p.body,from:'host',e:0});
  assert.equal(await accept(parts.at(-1)),null);
  assert.equal(await accept(parts.at(-1)),null);
  let result;
  for(const p of parts.slice(0,-1).reverse())result=await accept(p);
  assert.deepEqual(result,frame);
});

test('incomplete frames from different host revisions do not mix',async()=>{
  const send=async (n)=>stateWire({n,snapshot:{cargo:randomBytes(42000).toString('hex')}});
  const a=await send(3),b=await send(4), receive=makeStateAssembler();
  assert.equal(await receive({...a[0].body,from:'host',e:0}),null);
  assert.equal(await receive({...b.at(-1).body,from:'host',e:0}),null);
  assert.equal(await receive({...a[0].body,total:99,from:'host',e:0}),null);
});
