import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bulkSpec} from '../src/bulk-production.js';
import {buildBulkProcessB} from '../src/bulk-window-process-b.js';
const states=(p)=>{const a=[];p.root.traverse(o=>a.push([o.visible,o.position.toArray(),o.rotation.toArray(),o.scale.toArray()]));return a;};
for(const kind of ['pack','carton'])test(`${kind}: riktiga arbetsdelar för fyra tiers, tid från jobbet och ingen ändring av state`,()=>{
 for(const [tier,dimensions] of [[1,[1.04,.91]],[2,[1.63,1.25]],[3,[1.90,1.40]],[4,[2.13,1.40]]]){
  const base=new T.Group(),[width,height]=dimensions,p=buildBulkProcessB(base,kind,tier,{width,height,depth:1.42});
  assert.ok(p&&p.moving.length>=4);const spec=bulkSpec(kind,tier),n={kind,tier,job:{qty:spec.batch,total:spec.seconds,remaining:spec.seconds*.45}};
  const before=JSON.stringify(n),idle=states(p);p.update(n,true,.1);const working=states(p);assert.notDeepEqual(working,idle);assert.equal(JSON.stringify(n),before);
  p.update(n,false,10);assert.deepEqual(states(p),working);
  for(const phase of [.05,.4,.7,.95]){
    n.job.remaining=n.job.total*(1-phase);p.update(n,true,.1);base.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(base);assert.ok(bounds.min.x>=-width*.53&&bounds.max.x<=width*.53,`${kind} ${tier} x bounds`);assert.ok(bounds.min.y>=-height*.53&&bounds.max.y<=height*.64,`${kind} ${tier} y bounds`);assert.ok(bounds.min.z>=-.70&&bounds.max.z<=.73,`${kind} ${tier} z bounds`);
  }
  p.update({kind,tier,job:null});assert.deepEqual(states(p),idle);
 }
});
