import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {createHome,HOME_SPECS} from '../src/neighborhood-homes-detail.js';

test('Home 3: visuell förfining bevarar planlösning, dörrleder och kollisioner från #190',()=>{
 const house=createHome(new THREE.Group(),HOME_SPECS.find(s=>s.id===3),{site:true});
 const geometryIndependent={colliders:house.colliders,doors:house.doors.map(({pivot,panel,...d})=>d),regions:house.regions,rooms:house.rooms,stair:house.stair,ground:house.ground,bounds:house.bounds};
 // Hash från main b7707c9, före modelländringen.
 assert.equal(createHash('sha256').update(JSON.stringify(geometryIndependent)).digest('hex'),'092f3a75d41f635f9096fdc72e330f963ab3a75a1986e7fed78da1b31217003c');
 let triangleCount=0,glass=0,lights=0;
 house.root.traverse(m=>{if(m.isMesh){triangleCount+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;if(m.material.transparent)glass++;}if(m.isPointLight)lights++;});
 assert.ok(triangleCount<50000,'modellens triangelbudget: '+triangleCount);
 assert.ok(glass>0,'fönstren ska ha genomsiktligt glas');assert.equal(lights,2);
 for(const d of house.doors){house.toggleDoor(d,true);assert.ok(d.open);house.toggleDoor(d,false);assert.ok(!d.open);}
});
