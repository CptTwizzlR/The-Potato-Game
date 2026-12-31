import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {yardLayout} from '../src/yard-layout.js';
import {neighborhoodLayout,footprint,DETAILED_BUILDINGS} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan),world=new THREE.Scene();
const group=buildNeighborhoodBlockout(world,max,terrain),nav=group.userData.navigation,entries=nav.details;
test('fyra detaljerade byggnader i egna tomter, med rätt husgrund och infart',()=>{
 assert.equal(entries.filter(e=>['cottage-3','cottage-4','cottage-5','hotel'].includes(e.b.id)).length,4);
 for(const e of entries.filter(e=>['cottage-3','cottage-4','cottage-5','hotel'].includes(e.b.id))){const bounds=new THREE.Box3().setFromObject(e.model.root),lot=footprint(plan.lots.find(l=>l.id===e.b.lot)),surface=life.surfaces.find(s=>s.buildingId===e.b.id&&s.type==='driveway');
  assert.ok(bounds.min.x>=lot.x0&&bounds.max.x<=lot.x1,e.b.id+' x');assert.ok(bounds.min.z>=lot.z0&&bounds.max.z<=lot.z1,e.b.id+' z');assert.equal(e.origin.y,terrain.padLevel[e.b.id]);assert.ok(surface,e.b.id+' driveway');assert.equal(surface.axis,'z');assert.equal(surface.sign,1);assert.ok(Math.abs(surface.x-(e.origin.x+DETAILED_BUILDINGS[e.b.id].doorX))<1e-8);
  assert.ok(Math.abs(terrain.sample(e.b.x,e.b.z)-e.origin.y)<1e-7);
 }
 assert.equal(entries.find(e=>e.hotel).model.levels.flatMap(l=>l.rooms).length,10);
});
const pos=(e,x,z,yaw=0)=>({x:e.origin.x+x,z:e.origin.z+z,yaw,homeFloor:0});
function walk(e,p,x,z,tol=.08){nav.move(p,e.origin.x+x-p.x,e.origin.z+z-p.z);assert.ok(Math.hypot(p.x-e.origin.x-x,p.z-e.origin.z-z)<tol,JSON.stringify({house:e.b.id,target:[x,z],actual:[p.x-e.origin.x,p.z-e.origin.z]}));}
test('tre hus nås från riktiga infarter, frontdörrar och trappor är fysiska',()=>{
 for(const e of entries.filter(e=>!e.hotel&&['cottage-3','cottage-4','cottage-5','hotel'].includes(e.b.id))){
  let s=e.model.s,p=pos(e,s.doorX,e.shape.z1+1.1);nav.move(p,0,-1.8);
  assert.ok(!nav.inside(p),e.b.id+' stängd');
  assert.ok(nav.doorTarget(p),e.b.id);assert.ok(nav.toggle(p));nav.move(p,0,-1.15);assert.ok(nav.inside(p),e.b.id+' öppen');assert.ok(Math.abs(nav.height(p)-e.origin.y-.24)<.02);
  // porten i garaget och verkstadsdörren skalas inte bort i batchningen.
  for(const d of e.model.doors)assert.ok(d.pivot.parent,d.label);
  if(e.model.stair){let S=e.model.stair,cx=(S.x0+S.x1)/2;
    // Flytta längs fria entréhallen till nedre landningen, därefter riktiga trappsteg.
    walk(e,p,s.doorX,s.d-.55);walk(e,p,cx,s.d-.55);walk(e,p,cx,S.z1+.12);walk(e,p,cx,S.z0-.18);
    assert.equal(p.homeFloor,1);assert.ok(nav.height(p)>e.origin.y+e.model.s.story);
    walk(e,p,cx,S.z1+.12);assert.equal(p.homeFloor,0);
    walk(e,p,cx,s.d-.55);walk(e,p,s.doorX,s.d-.55);
  }
  nav.move(p,0,2.1);assert.ok(!nav.inside(p),e.b.id+' tillbaka');
 }
});
test('hotellets världstrappa och hiss fungerar och alla rumsdörrar har kvar sina leder',()=>{
 const e=entries.find(e=>e.hotel),p=pos(e,7.5,13.3);
 walk(e,p,7.5,9.3);assert.ok(nav.inside(p));walk(e,p,7.5,5.1);walk(e,p,13.08,5.1);walk(e,p,13.08,9.25);walk(e,p,14.28,9.25);walk(e,p,14.28,5.5);assert.equal(p.homeFloor,1);
 walk(e,p,13.08,5.4);walk(e,p,13.08,9.25);walk(e,p,14.28,9.25);walk(e,p,14.28,5.5);assert.equal(p.homeFloor,2);
 walk(e,p,13.66,5.1);walk(e,p,13.66,2.85);assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));for(let i=0;i<180;i++)nav.model.updateDoor(.05);
 walk(e,p,13.66,1.15);assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));for(let i=0;i<180;i++)nav.model.updateDoor(.05);assert.equal(e.n.floor,1);assert.equal(e.n.lift.phase,'open');
 walk(e,p,13.66,2.85);assert.equal(p.homeFloor,1);
 assert.ok(e.model.liftDoors.every(v=>v.a.parent&&v.q.parent));
 for(const l of e.model.levels)for(const d of l.doors)assert.ok(d.pivot.parent);
});
