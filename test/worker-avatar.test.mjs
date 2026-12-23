import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeWorkerAvatar, destroyWorkerAvatar } from '../src/worker-avatar.js';
test('Worker är kompatibel med befintliga lednamn, gång och kroppsmått',()=>{
  const model=makeWorkerAvatar();
  for(const name of ['ArmL','ArmR','LegL','LegR','Head']){
    const joint=model.getObjectByName(name);
    assert.ok(joint&&joint.parent===model&&joint.userData.joint===name);
  }
  const b=new THREE.Box3().setFromObject(model);
  assert.ok(b.min.y>=-.025&&b.min.y<.03);
  assert.ok(b.max.y>1.8&&b.max.y<2.1);
  assert.ok(b.max.x-b.min.x<.88);
  const a=model.getObjectByName('ArmL'),leg=model.getObjectByName('LegL');
  a.rotation.x=.98;leg.rotation.x=.58;model.updateMatrixWorld(true);
  assert.equal(a.rotation.x,.98);assert.equal(leg.rotation.x,.58);
  destroyWorkerAvatar(model);
});
test('Två Worker-instanser kan avlägsnas oberoende utan att förstöra den andras material eller geometri',()=>{
  const a=makeWorkerAvatar(),b=makeWorkerAvatar({denim:0x405e6e});
  const meshes=g=>{const out=[];g.traverse(o=>{if(o.isMesh)out.push(o);});return out;};
  const aa=meshes(a),bb=meshes(b),bg=new Set(bb.map(o=>o.geometry)),bm=new Set(bb.map(o=>o.material));
  assert.ok(aa.length>30&&aa.length===bb.length);
  assert.ok(aa.every(o=>!bg.has(o.geometry)&&!bm.has(o.material)));
  let disposed=0;bb.forEach(o=>o.geometry.addEventListener('dispose',()=>disposed++));
  destroyWorkerAvatar(a);assert.equal(disposed,0);destroyWorkerAvatar(b);assert.ok(disposed>0);
});
