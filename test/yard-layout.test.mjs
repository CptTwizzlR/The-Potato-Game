import test from 'node:test';
import assert from 'node:assert/strict';
import { yardLayout, outdoorsAt, yardContains } from '../src/yard-layout.js';
const starter={shopDivider:{},x0:-9.5,w:18,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}};
test('tomten rymmer fria sidor, odlingsfält med expansion samt skild kundgång',()=>{
  for(const w of [18,26]){
    const y=yardLayout({...starter,w});
    assert.ok(y.x0<y.left-10 && y.x1>y.right && y.z0<-y.hd && y.z1>y.hd);
    assert.ok(y.field.x0-8>y.x0 && y.field.x1<y.pathX-y.pathWidth/2 && y.field.z1<y.z1);
    assert.ok(y.work.x-y.work.w/2>y.right);
    for(const p of [[y.left-1,0],[y.right+1,0],[0,y.hd+1],[0,-y.hd-1]])assert.ok(outdoorsAt(y,...p)&&yardContains(y,...p));
    assert.equal(outdoorsAt(y,0,0),false);
    assert.equal(yardContains(y,y.x1+1,0),false);
  }
  assert.equal(yardLayout({}),null);
});
