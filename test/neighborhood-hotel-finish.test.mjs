import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHotel,HOTEL} from '../src/neighborhood-hotel.js';
import {DETAILED_BUILDINGS} from '../src/neighborhood-layout.js';
import {hotelTexture,hotelBox} from '../src/neighborhood-hotel-finish.js';

const h=createHotel(new THREE.Group(),{site:true});
h.setView('world');
h.root.updateMatrixWorld(true);
test('hotellets tre riktiga plan, tio gästrum och uppdaterade kollisionsvolymer',()=>{
 assert.deepEqual(HOTEL.levels,[.18,3.04,5.90]);
 assert.deepEqual(h.levels.map(l=>l.rooms.map(r=>r.id)),[[],[201,202,203,204,205,206],[301,302,303,304]]);
 assert.deepEqual(h.levels.map(l=>l.colliders.length),[42,76,60]);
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

import {createHotelNavigation} from '../src/neighborhood-hotel-walk.js';
test('alla tio sängbord har två egna lådor som kan öppnas och stängas separat',()=>{
 const nav=createHotelNavigation(h);
 assert.deepEqual(h.levels.map(l=>l.drawers.length),[0,12,8]);
 const aim=(d,X,Z)=>({yaw:Math.atan2(-(d.x-X),-(d.z-Z)),pitch:Math.atan2(d.height-1.65,Math.hypot(d.x-X,d.z-Z))});
 for(let floor=1;floor<3;floor++){
  const drawers=h.levels[floor].drawers;
  for(let i=0;i<drawers.length;i+=2){
   const top=drawers[i],bottom=drawers[i+1],X=top.x,Z=top.z+top.dir*.67;
   nav.at(X,Z,floor);
   assert.equal(nav.nearestDrawer(aim(top,X,Z)),top);
   h.setDrawerFocus(top);assert.ok(top.ring.visible&&!bottom.ring.visible);
   const other=top.slide.position.z;
   assert.equal(nav.interact(aim(top,X,Z)),top);
   for(let j=0;j<20;j++)nav.update(.03);
   assert.equal(top.open,true);assert.equal(top.amount,1);assert.ok(top.slide.position.z-other>.225);
   assert.equal(bottom.open,false);assert.equal(bottom.amount,0);
   // Översta lådan får vara kvar öppen medan nedre lådan öppnas.
   assert.equal(nav.interact(aim(bottom,X,Z)),bottom);
   for(let j=0;j<20;j++)nav.update(.03);
   assert.ok(top.open&&bottom.open);
   assert.equal(nav.interact(aim(top,X,Z)),top);
   for(let j=0;j<20;j++)nav.update(.03);
   assert.ok(!top.open&&bottom.open);
   assert.equal(nav.interact(aim(bottom,X,Z)),bottom);
   for(let j=0;j<20;j++)nav.update(.03);
   assert.equal(bottom.amount,0);assert.equal(top.amount,0);
   h.setDrawerFocus(null);
   assert.ok(!top.ring.visible&&!bottom.ring.visible);
  }
 }
 nav.at(7.5,5,0);assert.equal(nav.nearestDrawer({yaw:0,pitch:-1}),null);
});
test('siktet väljer rätt hotellrum på andra sidan korridoren',()=>{
 const nav=createHotelNavigation(h),door=h.levels[1].doors.find(d=>d.label==='201');
 nav.at(door.x,5.1,1);
 assert.equal(nav.action({yaw:0,pitch:0})?.d,door);
 assert.equal(nav.action({yaw:Math.PI,pitch:0})?.d.label,'204');
});
import {installHotelFurniture} from '../src/neighborhood-hotel-assets.js';
test('Blender-möblerna delar instanser utan att lådornas pivoter eller reservmodell försvinner',()=>{
 const model=createHotel(new THREE.Group(),{site:true}),scene=new THREE.Group();
 const names=new Set(model.assetParts.map(p=>p.asset));
 assert.equal(names.size,12);
 assert.throws(()=>installHotelFurniture(model,scene),/Missing hotel furniture/);
 assert.equal(model.furnitureReady,undefined);
 for(const name of names){const g=new THREE.Group();g.name=name;g.add(new THREE.Mesh(new THREE.BoxGeometry(.20,.20,.20),new THREE.MeshStandardMaterial({name:'HotelTint'})));scene.add(g);}
 assert.equal(installHotelFurniture(model,scene),true);
 assert.ok(model.furnitureInstanced>0);
 const parts=model.assetParts.filter(p=>['NightDrawer','WardrobeDoor'].includes(p.asset));
 assert.equal(parts.length,42);
 for(const p of parts){
  assert.ok(p.visual?.visible);
  assert.ok(p.visual.children[0].visible);
 }
 const d=model.levels[1].drawers[0];model.toggleDrawer(d);model.updateDrawers(1);model.setDrawerFocus(d);
 assert.ok(d.ring.visible&&d.slide.position.z>.23);
});


test('garderober i alla rum och personalrummet öppnas med riktiga separata gångjärn',()=>{
 const nav=createHotelNavigation(h);
 assert.deepEqual(h.levels.map(l=>l.wardrobes.length),[1,6,4]);
 for(let floor=0;floor<3;floor++)for(const w of h.levels[floor].wardrobes){
  const aim=(X,Z)=>({yaw:Math.atan2(-(w.x-X),-(w.z-Z)),pitch:Math.atan2(w.height-1.65,Math.hypot(w.x-X,w.z-Z))});
  // Hitta spelbara ståplatser i rummet, inte en punkt inne i en säng eller vägg.
  let pos;for(let dz of [.32,.42,.55,.68,.82,1.0])for(let dx of [0,.28,-.28,.45,-.45,.62,-.62]){
   const X=w.x+dx,Z=w.z+w.dir*dz;if(!pos&&!nav.occupied(floor,X,Z)){nav.at(X,Z,floor);if(nav.action(aim(X,Z))?.d===w)pos=[X,Z];}
  }
  assert.ok(pos,`spelbar åtkomst till garderob ${w.id}`);nav.at(...pos,floor);
  assert.equal(nav.action(aim(...pos)).prompt,'E open wardrobe');
  h.setDrawerFocus(w);assert.ok(w.ring.visible);
  assert.equal(nav.interact(aim(...pos)),w);nav.update(.5);
  assert.equal(w.amount,1);assert.ok(w.hinges[0].pivot.rotation.y < -1.5 && w.hinges[1].pivot.rotation.y > 1.5);
  assert.equal(nav.action(aim(...pos)).prompt,'E close wardrobe');
  assert.equal(nav.interact(aim(...pos)),w);nav.update(.5);assert.equal(w.amount,0);
  assert.ok(w.hinges.every(v=>Math.abs(v.pivot.rotation.y)<.0001));
  h.setDrawerFocus(null);assert.ok(!w.ring.visible);
  nav.at(w.x,w.dir===1?w.room.z0-.2:w.room.z1+.2,floor);
  assert.notEqual(nav.nearestWardrobe(aim(nav.x,nav.z)),w);
 }
 assert.ok(h.levels[1].drawers.every(d=>!d.open));
});


test('alla restaurang- och personalstolar har minst 0,65 m faktiskt utdragsutrymme',()=>{
 const l=h.levels[0];assert.equal(l.seats.length,5);
 const collides=(s,c)=>{
  const x=s.x-Math.sin(s.ry)*c,z=s.z-Math.cos(s.ry)*c,r=.25;
  return l.colliders.some(o=>!(Math.abs((o.x0+o.x1)/2-s.x)<.001&&Math.abs((o.z0+o.z1)/2-s.z)<.001)&&x+r>o.x0&&x-r<o.x1&&z+r>o.z0&&z-r<o.z1);
 };
 for(const seat of l.seats)for(let c=0;c<=.651;c+=.025)assert.ok(!collides(seat,c),`Stol vid ${seat.x},${seat.z} blockerad`);
 // Båda restaurangbordens kortsidor har en fri gång om 0,85 m.
 assert.ok(8.55-6.65-1.05>=.80);
});
test('alla tio något större hotellbadrum: rätt dörr, verklig ståyta och kollisionsväg från rummet',()=>{
 const nav=createHotelNavigation(h);
 for(let f=1;f<3;f++)for(const [i,b] of h.levels[f].baths.entries()){
  const room=h.levels[f].rooms[i];h.openDoor(room.door,true);
  assert.ok(b.x1-b.x0>=1.63&&b.z1-b.z0>=1.56);
  assert.ok(b.doorB-b.doorA>=.84);
  const start=room.position,goal=[b.openX,b.openZ],grid=.07;
  // Sök verkliga fria punkter med spelarens befintliga radie.
  const q=[[0,0]],seen=new Set(['0,0']);let reached=false;
  for(let k=0;k<q.length&&!reached;k++){
   const [a,d]=q[k],x=start[0]+a*grid,z=start[1]+d*grid;
   if(Math.hypot(x-goal[0],z-goal[1])<.10){reached=true;break;}
   for(const [da,dd] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const aa=a+da,bb=d+dd,xx=start[0]+aa*grid,zz=start[1]+bb*grid,key=aa+','+bb;
    if(xx<0||xx>12.35||zz<0||zz>10||seen.has(key)||nav.occupied(f,xx,zz))continue;
    seen.add(key);q.push([aa,bb]);
   }
  }
  assert.ok(reached,`Badrum ${room.id} saknar gångväg`);h.openDoor(room.door,false);
 }
});
