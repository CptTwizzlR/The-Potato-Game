import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {createHome,HOME_SPECS} from '../src/neighborhood-homes-detail.js';

test('Home 3: visuell förfining bevarar planlösning, dörrleder och kollisioner från #190',()=>{
 const house=createHome(new THREE.Group(),HOME_SPECS.find(s=>s.id===3),{site:true,clearance:false});
 const geometryIndependent={colliders:house.colliders,doors:house.doors.map(({pivot,panel,...d})=>d),regions:house.regions,rooms:house.rooms,stair:house.stair,ground:house.ground,bounds:house.bounds};
 // Hash från main b7707c9, före modelländringen.
 assert.equal(createHash('sha256').update(JSON.stringify(geometryIndependent)).digest('hex'),'092f3a75d41f635f9096fdc72e330f963ab3a75a1986e7fed78da1b31217003c');
 let triangleCount=0,glass=0,lights=0;
 house.root.traverse(m=>{if(m.isMesh){triangleCount+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;if(m.material.transparent)glass++;}if(m.isPointLight)lights++;});
 assert.ok(triangleCount<50000,'modellens triangelbudget: '+triangleCount);
 assert.ok(glass>0,'fönstren ska ha genomsiktligt glas');assert.equal(lights,2);
 for(const d of house.doors){house.toggleDoor(d,true);assert.ok(d.open);house.toggleDoor(d,false);assert.ok(!d.open);}
});

import {readFileSync} from 'node:fs';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {installHome3Visual} from '../src/neighborhood-home3-asset.js';
test('Home 3: optimerad GLB innehåller dörrarnas aktuella leder och kan avkodas med spelets Three.js',async()=>{
 const b=readFileSync(new URL('../public/models/home3.glb',import.meta.url));
 assert.ok(b.length<3000000,'GLB budget');
 const length=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+length)),raw=b.subarray(20+length+8);
 const house=createHome(new THREE.Group(),HOME_SPECS.find(s=>s.id===3),{site:true});
 for(const [i,d] of house.doors.entries()){
  const n=j.nodes.find(n=>n.name==='Door_'+i);
  assert.ok(n);assert.ok(Math.abs(n.translation[0]-d.a)<.001);assert.ok(Math.abs(n.translation[1]-house.ground)<.001);assert.ok(Math.abs(n.translation[2]-d.fixed)<.001);
 }
 assert.ok(j.meshes.flatMap(m=>m.primitives).some(p=>p.attributes.COLOR_0!==undefined));
 await MeshoptDecoder.ready;let count=0;
 for(const v of j.bufferViews){const e=v.extensions?.EXT_meshopt_compression;if(!e)continue;
  const decoded=new Uint8Array(e.count*e.byteStride),encoded=raw.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength);
  MeshoptDecoder.decodeGltfBuffer(decoded,e.count,e.byteStride,encoded,e.mode,e.filter);count++;
 }
 assert.ok(count>0);
});
test('Home 3: byt endast visuella grupper, synkronisera redan öppnade dörrar och behåll fallback',()=>{
 const house=createHome(new THREE.Group(),HOME_SPECS.find(s=>s.id===3),{site:true});house.setView('walk');
 const fallback=[...house.root.children],lights=[];house.root.traverse(m=>{if(m.isPointLight)lights.push(m);});
 const asset=new THREE.Group();
 for(const [i,d] of house.doors.entries()){const n=new THREE.Group();n.name='Door_'+i;n.position.set(d.a,house.ground,d.fixed);asset.add(n);}
 house.toggleDoor(house.doors[0],true);installHome3Visual(house,asset);
 assert.ok(house.root.userData.home3BlenderReady);assert.ok(fallback.every(c=>!c.visible));
 assert.ok(lights.every(l=>l.parent===house.root&&l.visible));
 assert.ok(Math.abs(asset.getObjectByName('Door_0').rotation.y-Math.PI/2)<.001);
 house.toggleDoor(house.doors[1],true);assert.equal(asset.getObjectByName('Door_1').scale.y,.045);
 house.toggleDoor(house.doors[1],false);assert.equal(asset.getObjectByName('Door_1').scale.y,1);
 for(let i=2;i<4;i++){house.toggleDoor(house.doors[i],true);assert.ok(Math.abs(asset.getObjectByName('Door_'+i).rotation.y-house.doors[i].turn*(house.doors[i].openAngle||Math.PI/2))<.001);}
 house.setView('cutaway',0);assert.equal(asset.visible,false);assert.ok(fallback.some(c=>c.visible));
 house.setView('walk');assert.equal(asset.visible,true);assert.ok(fallback.every(c=>!c.visible));
 const bad=createHome(new THREE.Group(),HOME_SPECS.find(s=>s.id===3),{site:true});assert.throws(()=>installHome3Visual(bad,new THREE.Group()));
 assert.ok(!bad.blenderRoot&&bad.root.children.some(c=>c.visible));
});
test('r128 CPU-positioner för normaliserad GLB är samma som GPU:ns värden',async()=>{
 const {normalizeQuantizedPosition}=await import('../src/neighborhood-home3-asset.js');
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Int16Array([-32768,0,32767,16384,-16384,0,0,32767,-32768]),3,true));
 assert.ok(normalizeQuantizedPosition(g));assert.ok(g.getAttribute('position').array instanceof Float32Array);
 assert.equal(g.getAttribute('position').getX(0),-1);assert.equal(g.getAttribute('position').getZ(0),1);
 assert.ok(Math.abs(g.getAttribute('position').getX(1)-.5)<.001);assert.ok(g.boundingBox.min.x>=-1&&g.boundingBox.max.y<=1);
 assert.equal(normalizeQuantizedPosition(g),false);
});
