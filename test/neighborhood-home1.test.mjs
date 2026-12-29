import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HOME1,HOME1_OPENINGS,buildHome1} from '../src/neighborhood-home1.js';
import {walkHome1,home1Height,home1Boxes} from '../src/neighborhood-home1-walk.js';
import {neighborhoodLayout} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
import {yardLayout} from '../src/yard-layout.js';
const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),b=plan.buildings.find(o=>o.id==='cottage-1');
const world=new THREE.Scene(),terrain=createNeighborhoodTerrain(max,plan);
const nav=buildNeighborhoodBlockout(world,max,terrain).userData.navigation;

test('Home 1 följer tomtplanens mått och dörren ligger mitt för uppfarten',()=>{
  assert.deepEqual([b.w,b.d,b.h],[HOME1.w,HOME1.d,HOME1.h]);
  const a=life.surfaces.find(s=>s.type==='driveway'&&s.buildingId===b.id);
  assert.equal(a.axis,'z');assert.equal(a.sign,1);
  assert.ok(Math.abs(a.x-(b.x-b.w/2+HOME1.doorX))<1e-8);
  assert.equal(HOME1_OPENINGS.filter(o=>o.kind==='door').length,1);
});
test('modellen har giltiga delar och motorsågen är en egen grupp',()=>{
  const h=buildHome1(new THREE.Scene());
  for(const k of ['roof','porch','shed','chainsaw','chimney','interior','furniture','loft','door'])assert.ok(h.groups[k].children.length,k);
  h.root.traverse(m=>{if(m.isInstancedMesh)for(const n of m.instanceMatrix.array)assert.ok(Number.isFinite(n));});
});
test('dörren stoppar spelaren när den är stängd och går att passera öppen',()=>{
  const p={x:3.25,z:7.2};walkHome1(p,0,-2,false);assert.ok(p.z>6.2);
  walkHome1(p,0,-2,true);assert.ok(p.z<5.6);assert.equal(home1Height(p.x,p.z),HOME1.ground);
});
test('alla rum nås till fots från entrén',()=>{
  const boxes=home1Boxes(true),free=(x,z)=>!boxes.some(r=>Math.hypot(x-Math.max(r.x0,Math.min(x,r.x1)),z-Math.max(r.z0,Math.min(z,r.z1)))<.225);
  const s=.05,key=(i,j)=>i+','+j,seen=new Set([key(65,134)]),q=[[65,134]];assert.ok(free(3.25,6.7));
  while(q.length){const [i,j]=q.pop();for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+c,k=key(I,J);if(seen.has(k)||I*s<0||I*s>6.5||J*s<0||J*s>7.4||!free(I*s,J*s))continue;seen.add(k);q.push([I,J]);}}
  const reach=(x,z)=>seen.has(key(Math.round(x/s),Math.round(z/s)));
  for(const [n,x,z] of [['kök',1.15,3.4],['vardagsrum',4.8,4.4],['sovrum',2.6,1.8],['badrum',4.6,1.7]])assert.ok(reach(x,z),n);
});
test('i kvarteret: gå från uppfarten in i Home 1, medan Home 2 fungerar som förut',()=>{
  const c=nav.center1,p={x:c.x,z:c.z+3.0,yaw:0,homeFloor:0};
  nav.move(p,0,-2);assert.ok(Math.abs(p.z-(c.z+1))<.01,'verandan nås');
  assert.ok(nav.doorTarget(p));assert.equal(nav.model.doorOpen,false);
  nav.move(p,0,-1.5);assert.ok(!nav.inside(p));
  p.z=c.z+1;assert.ok(nav.toggle(p));assert.equal(nav.model.doorOpen,true);
  nav.move(p,0,-2);assert.ok(nav.inside(p));assert.ok(Math.abs(nav.height(p)-terrain.padLevel[b.id]-HOME1.ground)<1e-9);
  const f=nav.cameraFraction(p,0,3,nav.height(p)+1.65,.5);assert.ok(f>0&&f<=1);
  const h=nav.center(),q={x:h.x,z:h.z-1,yaw:Math.PI,homeFloor:0};
  assert.ok(nav.doorTarget(q));assert.equal(nav.model.doorOpen,false);
  assert.ok(nav.toggle(q));nav.move(q,0,1.8);assert.ok(nav.inside(q));
});
