import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MACHINES,GRID} from '../src/bulk-production.js';
import {buildNode,beltPoint,makeBelt,animateBulkBelt} from '../src/bulk-production-view.js';
// Three.js skapar CanvasTexture för skyltar och kontaktskuggan; endast canvas
// behöver en enkel stub i Node. Geometri, positioner och matriser är riktiga.
const ctx={fillStyle:'',strokeStyle:'',lineWidth:1,font:'',textAlign:'',textBaseline:'',beginPath(){},roundRect(){},fill(){},stroke(){},fillText(){},fillRect(){},createRadialGradient(){return {addColorStop(){}}}};
globalThis.document={createElement:()=>({width:64,height:64,getContext:()=>ctx})};
test('alla nio bulkmodeller har samma fysiska dockhöjd och håller sig inom den reserverade maskinrutan',()=>{
 for(const kind of Object.keys(MACHINES))for(const tier of [1,2,3,4]){
   const m=buildNode({id:'M1',kind,tier,x:6,z:2,facing:0});
   m.g.updateMatrixWorld(true);
   const b=new T.Box3();
   m.g.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});
   assert.ok(b.min.x>=-1.51&&b.max.x<=1.51&&b.min.z>=-1.51&&b.max.z<=1.51,kind+':'+tier+JSON.stringify(b));
   assert.ok(b.max.y<=3.7,kind+':'+tier);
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

test('alla fyra generationer har egna fysiska modeller medan New motsvarar äldre sparningar',()=>{
 for(const kind of Object.keys(MACHINES)){
   const signature=tier=>{
     const m=buildNode({id:'M1',kind,tier,x:6,z:2,facing:0});
     m.g.updateMatrixWorld(true);const parts=[];
     m.g.traverse(o=>{if(o.isMesh)parts.push(o.matrixWorld.elements.map(v=>+v.toFixed(3)).join(','));});
     return JSON.stringify(parts);
   };
   assert.equal(signature(undefined),signature(2),kind);
   assert.equal(new Set([1,2,3,4].map(signature)).size,4,kind);
 }
});

test('12 portioner transporteras i en fysisk korg fram till kartongpackningen',()=>{
 const path=[[6,2],[7,2],[7,3]];
 const belt=makeBelt({path});
 const e={path,cargo:12,travel:1,remaining:.5};
 for(let stage=0;stage<=8;stage++){
   animateBulkBelt(belt,e,stage);
   const carrier=belt.cargo.children[0];
   assert.equal(belt.cargo.children.length,1);
   assert.equal(carrier.name,stage>=7?'bulkCarton':'bulkFoodCrate');
   assert.equal(carrier.userData.portions,12);
   assert.equal(belt.cargo.position.y,1.25);
   const old=carrier;
   animateBulkBelt(belt,{...e,remaining:.2},stage);
   assert.equal(belt.cargo.children[0],old,'återanvänd samma geometri under transport');
   if(stage<7)assert.equal(carrier.getObjectByName('bulkFill').userData.fillFraction,1);
 }
 animateBulkBelt(belt,{...e,cargo:0},0);assert.equal(belt.cargo.visible,false);
});
test('partial och äldre dubbla laster visas utan att mutera eller duplicera gods',()=>{
 const path=[[6,2],[7,2]];
 const belt=makeBelt({path});
 const e={path,cargo:5,travel:1,remaining:.5};
 animateBulkBelt(belt,e,4);
 assert.equal(belt.cargo.children.length,1);
 assert.equal(belt.cargo.children[0].getObjectByName('bulkFill').userData.fillFraction,5/12);
 assert.ok(belt.cargo.children[0].getObjectByName('bulkFill').children.length<9);
 for(const stage of [0,6,7,8]){
   const legacy={...e,cargo:24};
   animateBulkBelt(belt,legacy,stage);
   assert.equal(belt.cargo.children.length,2);
   assert.deepEqual(belt.cargo.children.map(c=>c.userData.portions),[12,12]);
   assert.equal(legacy.cargo,24);
   const bounds=new T.Box3().setFromObject(belt.cargo);
   assert.ok(bounds.max.z-bounds.min.z<=.73);
   assert.ok(bounds.max.x-bounds.min.x<=.88);
 }
});
