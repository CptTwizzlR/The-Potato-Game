import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHotel,HOTEL} from '../src/neighborhood-hotel.js';
import {DETAILED_BUILDINGS} from '../src/neighborhood-layout.js';
import {hotelTexture,hotelBox} from '../src/neighborhood-hotel-finish.js';

const h=createHotel(new THREE.Group(),{site:true});
h.setView('world');
h.root.updateMatrixWorld(true);
test('hotellets tre riktiga plan, tio gästrum och ursprungliga kollisionsvolymer bevaras',()=>{
 assert.deepEqual(HOTEL.levels,[.18,3.04,5.90]);
 assert.deepEqual(h.levels.map(l=>l.rooms.map(r=>r.id)),[[],[201,202,203,204,205,206],[301,302,303,304]]);
 assert.deepEqual(h.levels.map(l=>l.colliders.length),[49,64,52]);
 assert.deepEqual(h.levels.map(l=>l.doors.length),[5,13,9]);
 assert.ok(h.levels[2].cut.visible,'översta våningens fasad får inte döljas');
 const box=new THREE.Box3().setFromObject(h.root),s=DETAILED_BUILDINGS.hotel;
 assert.ok(box.min.x>=s.x0&&box.max.x<=s.x1&&box.min.z>=s.z0&&box.max.z<=s.z1);
 assert.ok(box.max.y<=s.h+.001);
});
test('taket möter fasaden och ligger ovanför rummen i tredje våningen',()=>{
 const ray=new THREE.Raycaster();
 for(const x of [1.5,4.2,10.5,13]){
  for(const z of [1,3,7,9]){
   ray.set(new THREE.Vector3(x,8.48,z),new THREE.Vector3(0,1,0));
   assert.ok(ray.intersectObject(h.roof,true).some(hit=>hit.point.y>=8.56),'tak ovanför rum');
  }
  for(const side of [-1,1]){
   ray.set(new THREE.Vector3(x,8.60,side===-1?-.7:10.7),new THREE.Vector3(0,0,-side));
   assert.ok(ray.intersectObject(h.roof,true).some(hit=>Math.abs(hit.point.z-(side===-1?0:10))<.6),'takfot tät');
  }
 }
 for(const x of [-.70,15.70])for(const z of [1,5,9]){
  ray.set(new THREE.Vector3(x,8.65,z),new THREE.Vector3(x<0?1:-1,0,0));
  assert.ok(ray.intersectObject(h.roof,true).some(hit=>Math.abs(hit.point.x-(x<0?0:15))<.6),'gavel tät');
 }
});
test('interiörljus är lokalt och avstängt när spelaren är utanför hotellet',()=>{
 const l=h.root.getObjectByName('Hotel room warm light');
 h.setInteriorLighting(1,2.1,2.1);assert.equal(l.visible,true);assert.equal(l.position.y,HOTEL.levels[1]+2.18);
 h.setInteriorLighting(1,2.1,12);assert.equal(l.visible,false);
 h.setInteriorLighting(-1);assert.equal(l.visible,false);
});
test('materialkartor och fasade geometrier återanvänds',()=>{
 assert.equal(hotelTexture('wood'),hotelTexture('wood'));
 assert.notEqual(hotelTexture('wood'),hotelTexture('fabric'));
 assert.equal(hotelBox(.3,.4,.5),hotelBox(.3,.4,.5));
});
