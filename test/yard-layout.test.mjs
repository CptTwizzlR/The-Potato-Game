import test from 'node:test';
import assert from 'node:assert/strict';
import { yardLayout, outdoorsAt, yardContains, nearestYardPoint, yardBoundary } from '../src/yard-layout.js';
const starter={shopDivider:{},x0:-9.5,w:18,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}};
test('liten starttomt och riktig markutbyggnad utan att kundgången flyttas',()=>{
  for(const w of [18,26]){
    const p={...starter,w}, a=yardLayout(p), b=yardLayout(p,{field:true}), c=yardLayout(p,{field:true,land:true}), d=yardLayout(p,{annex:true});
    assert.ok(a.x1-a.x0<=w+7 && a.z1-a.z0<25);
    for(const [x,z] of [[a.left-1,0],[a.right+1,0],[0,a.hd+1],[0,-a.hd-1]])assert.ok(outdoorsAt(a,x,z)&&yardContains(a,x,z));
    const f=b.field,x=f.x0+3,z=f.z1-1;
    assert.equal(yardContains(a,x,z),false);assert.equal(yardContains(b,x,z),true);
    assert.equal(yardContains(b,f.x0-5,z),false);assert.equal(yardContains(c,f.x0-5,z),true);
    assert.equal(yardContains(d,a.left-10,z),false);assert.equal(yardContains(d,a.left-10,0),true);
    assert.equal(b.field.x1-b.field.x0,16);assert.ok(Math.abs(b.field.z1-b.field.z0-15)<1e-8);
    assert.ok(b.field.x1+.8<b.pathX-b.pathWidth/2);
    assert.equal(a.customerZ,b.customerZ);assert.equal(b.customerZ,c.customerZ);
    assert.ok(yardBoundary(a).length===4&&yardBoundary(b).length>4&&yardBoundary(c).length>=yardBoundary(b).length);
    assert.ok(yardBoundary(b).some(([x,z,X,Z])=>z===Z&&Math.abs(z-b.base.z1)<1e-8&&x<b.pathX&&X>b.pathX));
    const q=nearestYardPoint(a,-23,27,.5);assert.ok(yardContains(a,q.x,q.z,-.5));
  }
  assert.equal(yardLayout({}),null);
});
