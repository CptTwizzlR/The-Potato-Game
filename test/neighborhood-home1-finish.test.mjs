import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HOME1,buildHome1} from '../src/neighborhood-home1.js';
import {home1Boxes,walkHome1} from '../src/neighborhood-home1-walk.js';
import {cottageTarget} from '../src/neighborhood-home1-finish.js';

test('snickarstugans geometri, föremål och entré bevaras, med nya material och urholkade badrumsdetaljer',()=>{
 const scene=new THREE.Scene(),m=buildHome1(scene),old=buildHome1(scene,undefined,0,{finish:false});
 assert.ok(old.groups.chainsaw&&m.groups.chainsaw&&m.groups.loft);
 assert.equal(m.doorOpen,old.doorOpen);
 let glass=0,tex=0,tub=false,wc=false,basin=false;
 m.root.traverse(o=>{if(o.isMesh){if(o.material.transparent&&o.material.opacity===.23)glass+=o.isInstancedMesh?o.count:1;if(o.material.map)tex++;}if(o.name==='Hollow wooden bath tub')tub=true;if(o.name==='Open WC bowl')wc=true;if(o.name==='Hollow wash basin')basin=true;});
 assert.ok(glass>=6&&tex>20&&tub&&wc&&basin);
 const p={x:HOME1.doorX,z:7.2};walkHome1(p,0,-2,false);assert.ok(p.z>HOME1.d);walkHome1(p,0,-2,true);assert.ok(p.z<5.6);
});
test('samtliga nio förvaringar kan nås från riktiga, fria ståplatser och öppnas och stängas individuellt',()=>{
 const m=buildHome1(new THREE.Scene()),f=m.furniture,ts=f.targets;
 assert.equal(ts.length,9);assert.equal(ts.filter(t=>t.kind==='drawer').length,4);assert.equal(ts.filter(t=>t.kind==='wardrobe').length,1);assert.equal(ts.filter(t=>t.kind==='cupboard').length,4);
 const boxes=home1Boxes(true);const free=(x,z)=>x>.22&&x<6.28&&z>.22&&z<5.98&&!boxes.some(r=>Math.hypot(x-Math.max(r.x0,Math.min(x,r.x1)),z-Math.max(r.z0,Math.min(z,r.z1)))<.225);
 const s=.05,seen=new Set(),key=(i,j)=>i+','+j,q=[[65,112]];
 while(q.length){const [i,j]=q.pop(),k=key(i,j);if(seen.has(k)||!free(i*s,j*s))continue;seen.add(k);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])q.push([i+a,j+b]);}
 for(const t of ts){
  let good=false;
  for(const k of seen){const [x,z]=k.split(',').map(a=>Number(a)*s),dx=t.x-x,dz=t.z-z;
   const p={yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(t.y-HOME1.ground-1.65,Math.hypot(dx,dz))};
   if(cottageTarget(ts,x,z,p)!==t)continue;
   f.focus(t);assert.equal(t.ring.visible,true);t.open=true;f.update(1);assert.equal(t.amount,1);
   const p2={yaw:Math.atan2(-(t.x-x),-(t.z-z)),pitch:Math.atan2(t.y-HOME1.ground-1.65,Math.hypot(t.x-x,t.z-z))};
   if(cottageTarget(ts,x,z,p2)!==t){t.open=false;f.update(1);continue;}
   t.open=false;f.update(1);assert.equal(t.amount,0);good=true;break;
  }
  assert.ok(good,t.label+' '+t.x+' '+t.z);
 }
});
test('stugans kommod kan inte väljas genom väggen från stora rummet',async()=>{
 const {neighborhoodLayout}=await import('../src/neighborhood-layout.js');
 const {neighborhoodLifeLayout}=await import('../src/neighborhood-life-layout.js');
 const {createNeighborhoodTerrain}=await import('../src/neighborhood-terrain.js');
 const {addHome1Walk}=await import('../src/neighborhood-home1-walk.js');
 const {yardLayout}=await import('../src/yard-layout.js');
 const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true}),plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan);
 const model=buildHome1(new THREE.Scene()),nav=addHome1Walk({model:{},near:()=>false,inside:()=>false,within:()=>true,describe:()=>({})},plan,life,terrain,model);
 const t=model.furniture.targets.find(t=>t.label==='Top vanity drawer');
 const aim=(x,z)=>{const dx=t.x-x,dz=t.z-z;return {x:x+nav.origin1.x,z:z+nav.origin1.z,yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(t.y-HOME1.ground-1.65,Math.hypot(dx,dz))};};
 assert.notEqual(nav.describe(aim(5.1,2.95)).name,t.label);
 const p=aim(5.1,2.15);
 assert.equal(nav.describe(p).name,t.label);assert.ok(nav.toggle(p));assert.equal(t.open,true);model.updateDoor(1);assert.equal(t.amount,1);
});
