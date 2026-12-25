import test from 'node:test';
import assert from 'node:assert/strict';
import {cellarAdminTarget,cellarAdminVisible,CELLAR_ADMIN_STATIONS,adminTabs,adminGroups} from '../src/cellar-admin.js';
import {cellarTarget} from '../src/cellar-rules.js';
const g={rumour:{revealed:true,bunkerLevel:1}};
for(const s of CELLAR_ADMIN_STATIONS)test(s.name+' has a separate reachable admin target',()=>{
  const p={x:s.x,z:s.z-1.6,yaw:Math.PI};
  assert.equal(cellarAdminTarget(g,p)?.backroom,s.id);
  assert.equal(cellarTarget(g,p),null);
  assert.equal(cellarAdminTarget(g,{...p,yaw:0}),null);
  assert.equal(cellarAdminTarget({rumour:{bunkerLevel:1}},p),null);
  assert.equal(cellarAdminTarget(g,{x:0,z:0,yaw:Math.PI}),null);
  assert.equal(cellarAdminVisible(g,{x:0,z:0}),false);
});
test('separate admin navigation for the five work stations',()=>{
  assert.equal(adminGroups().length,5);
  assert.deepEqual(adminTabs('bench').map(x=>x[0]),['skills','research']);
  assert.deepEqual(adminTabs('computer').map(x=>x[0]),['market','orders']);
  assert.deepEqual(adminTabs('office'),[]);
});
