import test from 'node:test';
import assert from 'node:assert/strict';
import {home1Space as a,home2Space as b,centeredBox,diningBoxes,turnedBox} from '../src/neighborhood-home12-space.js';
import {home1Boxes} from '../src/neighborhood-home1-walk.js';
import {houseSpace} from '../src/neighborhood-walk.js';
const eps=1e-6;
const overlap=(r,s)=>r.x0<s.x1-eps&&r.x1>s.x0+eps&&r.z0<s.z1-eps&&r.z1>s.z0+eps;
const same=(r,s)=>['x0','x1','z0','z1'].every(k=>Math.abs(r[k]-s[k])<eps);
const hit=(boxes,x,z,r)=>boxes.some(q=>Math.hypot(x-Math.max(q.x0,Math.min(x,q.x1)),z-Math.max(q.z0,Math.min(z,q.z1)))<r-eps);
function testPullback(space,boxes,dir,depth=.65){
 const chairs=diningBoxes(space).slice(1);
 for(let i=0;i<chairs.length;i++){
   const c=space.chairs[i],own=chairs[i];assert.ok(boxes.some(r=>same(r,own)),'Möbeln har exakt kollisionsvolym');
   const [dx,dz]=dir(c.turn),r={x0:Math.min(own.x0,own.x0+dx*depth),x1:Math.max(own.x1,own.x1+dx*depth),z0:Math.min(own.z0,own.z0+dz*depth),z1:Math.max(own.z1,own.z1+dz*depth)};
   assert.ok(!boxes.some(q=>!same(q,own)&&overlap(r,q)),'Stolen ska kunna dras ut '+depth+' m: '+i);
 }
}
function flood(boxes,start,goals,bounds,rad=.4){
 const s=.025,key=(i,j)=>i+','+j,seen=new Set(),todo=[start.map(x=>Math.round(x/s))];
 while(todo.length){const [i,j]=todo.pop(),k=key(i,j),x=i*s,z=j*s;if(seen.has(k)||x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3]||hit(boxes,x,z,rad))continue;seen.add(k);for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])todo.push([i+u,j+v]);}
 for(const [x,z,n] of goals)assert.ok(seen.has(key(Math.round(x/s),Math.round(z/s))),n+' ska nås med '+rad*2+' m bredd');
}
test('Home 1: båda matstolar har 65 cm utdragsyta, gångstråken har minst 80 cm',()=>{
 const boxes=home1Boxes(true);
 testPullback(a.dining,boxes,t=>[-Math.sin(t),-Math.cos(t)]);
 assert.ok(a.dining.x-a.dining.w/2-.86>=.8);
 assert.ok(a.bed.z-a.bed.w/2-.22>=.8); // ena långsida
 assert.ok(3.84-(a.bed.x+a.bed.d/2)>=.8); // fotänden
 assert.ok(a.doors.bed[1]-a.doors.bed[0]-.07>=.8&&a.doors.bath[1]-a.doors.bath[0]-.07>=.8);
 flood(boxes,[3.25,5.6],[[1.36,3.35,'Spis'],[3.0,1.60,'Sovrum'],[1.50,.65,'Sängsida'],[4.65,1.70,'Badrum'],[4.5,4.4,'Vardagsrum']],[.22,6.28,.22,6.0]);
 const innerPost=a.shed.x0+.08+.055;assert.ok(-.78-innerPost>=.8,'Verkstadsbänkens fria ståyta');
 assert.ok(!hit(boxes,-1.30,1.10,.4),'Bänken nås under nya taket');
});
test('Home 2: fyra matstolar och skrivbordsstol har minst 65 cm utdrag, 80 cm passage vid soffbord',()=>{
 const g=houseSpace(4,4,0,true),u=houseSpace(5,2,1,true);
 testPullback(b.dining,g,t=>[Math.sin(t),Math.cos(t)]);
 const desk=centeredBox(b.desk.chairX,b.desk.chairZ,.48,.48),pulled={...desk,z1:desk.z1+.65};
 assert.ok(u.some(r=>same(r,desk)));assert.ok(!u.some(q=>!same(q,desk)&&overlap(pulled,q)));
 assert.ok(b.coffee.x-b.coffee.w/2-1.21>=.8);assert.ok(3.74-(b.coffee.x+b.coffee.w/2)>=.8);
 assert.ok(b.bathEnd-1.18>=.8);
 assert.ok(3.04-(b.beds[0].z+b.beds[0].d)>=.8);assert.ok(6-(b.beds[1].z+b.beds[1].d)>=.8);
 assert.ok(b.bathDoor[1]-b.bathDoor[0]-.055>=.8);for(const d of b.bedroomDoors)assert.ok(d[1]-d[0]-.055>=.8);
 flood(g,[5.4,5.65],[[4.0,2.65,'Matplats'],[3.1,1.65,'Provugn'],[1.65,4.67,'Soffa'],[5.5,1.62,'Badrum']],[.2,7.3,.2,6]);
 flood(u,[6.65,1.55],[[3.15,2.5,'Sovrum 1'],[3.13,4.1,'Sovrum 2']],[.2,7.3,.2,6]);
});
