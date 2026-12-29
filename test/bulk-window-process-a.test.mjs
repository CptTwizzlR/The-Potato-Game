import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bulkSpec} from '../src/bulk-production.js';
import {buildBulkProcessA} from '../src/bulk-window-process-a.js';
const kinds=['wash','slice','fry','season'],dims=[[1.10,1.00],[1.65,1.25],[1.90,1.40],[2.13,1.40]];
function transforms(p){
  const out=[];p.root.traverse(o=>out.push([o.visible,o.position.toArray(),o.rotation.toArray(),o.scale.toArray(),o.material?.uuid]));return out;
}
function geometryBounds(root){
  root.updateMatrixWorld(true);const box=new T.Box3(),m=new T.Matrix4(),v=new T.Matrix4(),p=new T.Vector3();
  root.traverse(o=>{
    if(!o.isMesh)return;
    const pos=o.geometry.attributes.position;
    for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
      if(o.isInstancedMesh){o.getMatrixAt(i,m);v.multiplyMatrices(o.matrixWorld,m);}else v.copy(o.matrixWorld);
      for(let j=0;j<pos.count;j++)box.expandByPoint(p.fromBufferAttribute(pos,j).applyMatrix4(v));
    }
  });return box;
}
test('Fyra arbetsprocesser ryms i alla fyra kammarmått och muterar inte noden',()=>{
  for(const kind of kinds)for(const [i,[width,height]] of dims.entries()){
    const tier=i+1,d=bulkSpec(kind,tier),parent=new T.Group(),p=buildBulkProcessA(parent,kind,tier,{width,height,depth:1.32});
    const n={kind,tier,job:{qty:d.batch,remaining:d.seconds,total:d.seconds}};
    for(const phase of [.05,.4,.6,.95,1]){
      n.job.remaining=d.seconds*(1-phase);const before=structuredClone(n);
      p.update(n,true,.1);assert.deepEqual(n,before);
      const b=geometryBounds(parent);
      assert.ok(b.min.x>=-width/2-.01&&b.max.x<=width/2+.01,kind+' width');
      assert.ok(b.min.y>=-height/2-.01&&b.max.y<=height/2+.01,kind+' height');
      assert.ok(b.min.z>=-.66-.01&&b.max.z<=.72+.01,kind+' depth');
    }
    assert.ok(p.moving.length>=2);
  }
});
test('Stilla tomt arbetsutrymme, verklig jobbrörelse och identisk pausbild',()=>{
  for(const kind of kinds){
    const g=new T.Group(),p=buildBulkProcessA(g,kind,3),d=bulkSpec(kind,3);
    const n={kind,tier:3,job:null};p.update(n,false,0);const idle=transforms(p);
    p.update(n,false,10);assert.deepEqual(transforms(p),idle);
    n.job={qty:d.batch,remaining:d.seconds*.8,total:d.seconds};p.update(n,true,.1);const started=transforms(p);
    assert.notDeepEqual(started,idle);
    n.job.remaining=d.seconds*.25;p.update(n,true,.1);const work=transforms(p);
    assert.notDeepEqual(work,started);
    p.update(n,false,10);assert.deepEqual(transforms(p),work);
    n.job=null;p.update(n,false,0);
    // Antalet synliga materialgrupper är identiskt före och efter jobbet.
    assert.deepEqual(transforms(p).map(v=>v[0]),idle.map(v=>v[0]));
  }
});
