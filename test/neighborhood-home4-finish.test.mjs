import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHome,HOME_SPECS} from '../src/neighborhood-homes-detail.js';
import {createNavigation,EYE} from '../src/neighborhood-homes-navigation.js';

const spec=HOME_SPECS.find(s=>s.id===4);
test('villa behåller rum, entrédörrar, trappöppning och besöksbara extensioner; glaset är verkligt transparent',()=>{
 const scene=new THREE.Scene(),m=createHome(scene,spec),old=createHome(scene,spec,{finish:false});
 assert.deepEqual(m.regions,old.regions);assert.deepEqual(m.stair,old.stair);assert.deepEqual(m.rooms,old.rooms);
 const key=d=>[d.floor,d.axis,d.fixed,d.a,d.q,d.label];assert.deepEqual(m.doors.map(key),old.doors.map(key));
 let glass=0;m.root.traverse(o=>{if(o.isMesh&&o.material.transparent&&o.material.opacity===.22)glass++;});
 assert.ok(glass>=20);assert.ok(m.extensions[0].inside);
 const n=createNavigation(m);n.at(spec.doorX,spec.d+.5);assert.ok(n.interact({yaw:0,pitch:0}));n.move(0,-1.2);assert.ok(n.z<spec.d);
});
test('villans öppningsbara förvaringar kan nås på rätt våning och animeras var för sig',()=>{
 const m=createHome(new THREE.Scene(),spec),n=createNavigation(m),ts=m.furniture.targets;
 assert.equal(ts.filter(t=>t.kind==='wardrobe').length,2);
 assert.equal(ts.filter(t=>t.kind==='drawer').length,12);
 assert.equal(ts.filter(t=>t.kind==='cupboard').length,2);
 for(const t of ts){
  let good=false;const dirX=t.dirX||0,dirZ=t.dir;
  for(let dist=.40;dist<=1.2&&!good;dist+=.08)for(let k=-.65;k<=.65;k+=.10){
   const x=t.x+dirX*dist+dirZ*k,z=t.z+dirZ*dist-dirX*k;
   if(!n.within(x,z,t.floor)||n.occupied(t.floor,x,z))continue;
   n.at(x,z,t.floor);let p={yaw:Math.atan2(-(t.x-x),-(t.z-z)),pitch:Math.atan2(t.y-EYE,Math.hypot(t.x-x,t.z-z))};
   if(n.action(p)?.d!==t)continue;
   assert.equal(n.interact(p),t);m.furniture.update(1);assert.equal(t.amount,1);
   t.open=false;m.furniture.update(1);assert.equal(t.amount,0);good=true;break;
  }
  assert.ok(good,t.label+' '+t.x.toFixed(2)+' '+t.z.toFixed(2));
 }
});
test('villans lika nära dörrar på båda sidor om övre hallen väljs av siktet',()=>{
 const m=createHome(new THREE.Scene(),spec),n=createNavigation(m),x=(m.stair.x0+m.stair.x1)/2;
 n.at(x+.00001,.72,1);
 const left=n.action({yaw:Math.PI/2,pitch:0})?.d,right=n.action({yaw:-Math.PI/2,pitch:0})?.d;
 assert.ok(left&&right);assert.ok(left.x<x&&right.x>x);assert.notEqual(left,right);
});
