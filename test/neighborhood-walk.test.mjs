import test from 'node:test';
import assert from 'node:assert/strict';
import {walkHome,localHeight,createNeighborhoodWalk} from '../src/neighborhood-walk.js';
import {HOME2} from '../src/neighborhood-home2.js';
import {neighborhoodLayout} from '../src/neighborhood-layout.js';
import {neighborhoodLifeLayout} from '../src/neighborhood-life-layout.js';
import {createNeighborhoodTerrain} from '../src/neighborhood-terrain.js';
import {yardLayout} from '../src/yard-layout.js';
test('entrén är fysisk, går att öppna och passera åt båda håll',()=>{
 const p={x:5.4,z:7,floor:0};
 walkHome(p,0,-1.7,false);assert.ok(p.z>=6.20,p.z);
 walkHome(p,0,-1.7,true);assert.ok(p.z<6,p.z);
 assert.equal(localHeight(p.x,p.z,p.floor),HOME2.ground);
 walkHome(p,0,2,true);assert.ok(p.z>6.2);
});
test('trappan leder till övervåningen och tillbaka, med kontinuerlig höjd',()=>{
 const p={x:6.63,z:5.8,floor:0};
 walkHome(p,0,-1.8,true);
 assert.ok(localHeight(p.x,p.z,p.floor)>HOME2.ground+.5);
 walkHome(p,0,-2.5,true);assert.equal(p.floor,1);assert.equal(localHeight(p.x,p.z,p.floor),HOME2.upper);
 walkHome(p,0,4.35,true);assert.equal(p.floor,0);assert.equal(localHeight(p.x,p.z,p.floor),HOME2.ground);
});
test('möbler och ytterväggar stoppar spelaren',()=>{
 const p={x:2,z:5.2,floor:0};walkHome(p,-2,0,true);assert.ok(p.x>1.21);
 const q={x:3,z:6.8,floor:0};walkHome(q,0,-3,true);assert.ok(q.z>6.2);
});
test('världens husgrund och dörr ligger i samma koordinater som modellen',()=>{
 const max=yardLayout({shopDivider:{},x0:-9.5,w:26,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}},{field:true,land:true,annex:true});
 const plan=neighborhoodLayout(max),terrain=createNeighborhoodTerrain(max,plan),model={doorOpen:false};
 const n=createNeighborhoodWalk(plan,neighborhoodLifeLayout(max,plan),terrain,model),c=n.center();
 const p={x:c.x,z:c.z-1,yaw:Math.PI};
 assert.ok(n.doorTarget(p));assert.ok(n.toggle(p));n.move(p,0,1.8);
 assert.ok(n.inside(p));assert.equal(n.height(p),n.origin.y+HOME2.ground);
});
test('entréhallen ansluter trappan utan att gå genom vägg eller räcke',()=>{
 const p={x:5.4,z:7,floor:0};
 walkHome(p,0,-1.30,true);assert.ok(Math.abs(p.z-5.7)<.001);
 walkHome(p,1.23,0,true);assert.ok(p.x>6.45);
 walkHome(p,0,-4,true);assert.equal(p.floor,1);assert.ok(p.z<2);
});
