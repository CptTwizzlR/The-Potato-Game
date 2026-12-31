import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {yardLayout} from '../src/yard-layout.js';
import {neighborhoodLayout,footprint} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {buildNeighborhoodBlockout} from '../src/neighborhood-world.js';
import {createNavigation,EYE} from '../src/neighborhood-homes-navigation.js';
import {createCountryPub,PUB} from '../src/neighborhood-pub.js';

test('puben behåller tomt och tidigare 7,4 × 6,1 m fotavtryck med verklig infart',()=>{
 const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
 const plan=neighborhoodLayout(max),life=neighborhoodLifeLayout(max,plan),terrain=createNeighborhoodTerrain(max,plan),world=new THREE.Scene();
 const b=plan.buildings.find(o=>o.id==='country-pub'),lot=footprint(plan.lots.find(l=>l.id===b.lot));
 assert.equal(b.w,7.4);assert.equal(b.d,6.1);
 const group=buildNeighborhoodBlockout(world,max,terrain),nav=group.userData.navigation,e=nav.details.find(e=>e.b.id===b.id);
 assert.ok(e);assert.equal(e.origin.y,terrain.padLevel[b.id]);
 const bounds=new THREE.Box3().setFromObject(e.model.root);assert.ok(bounds.min.x>=lot.x0&&bounds.max.x<=lot.x1);assert.ok(bounds.min.z>=lot.z0&&bounds.max.z<=lot.z1);
 const driveway=life.surfaces.find(s=>s.type==='driveway'&&s.buildingId===b.id);
 assert.ok(driveway);assert.equal(driveway.sign,-1);assert.equal(driveway.x,e.origin.x+PUB.doorX);
 const p={x:e.origin.x+PUB.doorX,z:e.origin.z-.85,yaw:Math.PI,pitch:0,homeFloor:0};
 nav.move(p,0,2.50);assert.equal(nav.inside(p),false);
 assert.ok(nav.doorTarget(p));assert.ok(nav.toggle(p));nav.move(p,0,1.10);assert.ok(nav.inside(p));assert.equal(p.homeFloor,0);
 assert.ok(Math.abs(nav.height(p)-e.origin.y-PUB.ground)<.001);
 const goto=(x,z)=>{nav.move(p,e.origin.x+x-p.x,e.origin.z+z-p.z);assert.ok(Math.hypot(p.x-e.origin.x-x,p.z-e.origin.z-z)<.08,JSON.stringify({want:[x,z],now:[p.x-e.origin.x,p.z-e.origin.z]}));};
 goto(3.70,4.90);goto(4.78,5.17);p.yaw=-Math.PI/2;assert.ok(nav.doorTarget(p));assert.equal(nav.describe(p).name,'Restroom');assert.ok(nav.toggle(p));
 goto(5.47,5.17);assert.ok(nav.inside(p));goto(4.68,5.17);goto(4.68,4.90);goto(3.70,4.90);goto(3.70,1.55);goto(3.70,.30);assert.ok(!nav.inside(p));
});
test('puben har öppningsbara lådor, verkligt glas och separata dörrleder',()=>{
 const model=createCountryPub(new THREE.Scene()),n=createNavigation(model);assert.equal(model.doors.length,2);
 for(const d of model.doors){assert.ok(d.pivot.parent);model.toggleDoor(d);assert.ok(d.open);assert.ok(Math.abs(d.pivot.rotation.y)>1);model.toggleDoor(d);assert.equal(d.pivot.rotation.y,0);}
 let panes=0;model.root.traverse(m=>{if(m.isMesh&&m.material.transparent&&m.name==='Real glass pane')panes++});assert.equal(panes,5);
 assert.equal(model.furniture.targets.length,3);
 for(const t of model.furniture.targets){n.at(t.x,t.z-.70,0);assert.ok(!n.occupied(0,n.x,n.z));const aim={yaw:Math.PI,pitch:Math.atan2(t.y-EYE,.70)};assert.equal(n.action(aim)?.d,t);assert.equal(n.interact(aim),t);model.furniture.update(1);assert.equal(t.amount,1);t.open=false;model.furniture.update(1);assert.equal(t.amount,0);}
});
