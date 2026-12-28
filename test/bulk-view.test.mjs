import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MACHINES,GRID} from '../src/bulk-production.js';
import {buildNode,beltPoint,makeBelt} from '../src/bulk-production-view.js';
// Three.js skapar CanvasTexture för skyltar och kontaktskuggan; endast canvas
// behöver en enkel stub i Node. Geometri, positioner och matriser är riktiga.
const ctx={fillStyle:'',strokeStyle:'',lineWidth:1,font:'',textAlign:'',textBaseline:'',beginPath(){},roundRect(){},fill(){},stroke(){},fillText(){},fillRect(){},createRadialGradient(){return {addColorStop(){}}}};
globalThis.document={createElement:()=>({width:64,height:64,getContext:()=>ctx})};
test('alla nio bulkmodeller har samma fysiska dockhöjd och håller sig inom den reserverade maskinrutan',()=>{
 for(const kind of Object.keys(MACHINES)){
   const m=buildNode({id:'M1',kind,x:6,z:2,facing:0});
   m.g.updateMatrixWorld(true);
   const b=new T.Box3();
   m.g.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});
   assert.ok(b.min.x>=-1.51&&b.max.x<=1.51&&b.min.z>=-1.51&&b.max.z<=1.51,kind+JSON.stringify(b));
   assert.ok(b.max.y<=3.7,kind);
 }
});
test('bandets synliga gods börjar och slutar vid dockorna och går runt en faktisk 90-gradersknäck',()=>{
 const path=[[6,2],[7,2],[7,3]];
 const a=beltPoint(path,0),b=beltPoint(path,.5),c=beltPoint(path,1);
 assert.ok(Math.abs(a.x-1.44)<1e-8);assert.ok(Math.abs(a.z)<1e-8);
 assert.ok(Math.abs(b.x-GRID.cell)<1e-8);assert.ok(Math.abs(b.z)<1e-8);
 assert.ok(Math.abs(c.x-GRID.cell)<1e-8);assert.ok(Math.abs(c.z-(GRID.cell-1.44))<1e-8);
 assert.equal(makeBelt({path}).group.children.filter(c=>c.isMesh).length>=4,true);
 assert.equal(a.y,1.25);
});
