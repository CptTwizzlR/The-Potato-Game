import test from 'node:test';
import assert from 'node:assert/strict';
import { controllerFamily, controllerLabel, controllerGlyph, standardButton } from '../src/controller-labels.js';

test('Xbox wireless, XInput and Microsoft vendor identifiers use Xbox labels', () => {
  for(const id of ['Xbox Wireless Controller','Xbox 360 Controller','XInput Controller','STANDARD GAMEPAD Vendor: 045e Product: 0b13','Microsoft X-Box One pad'])
    assert.equal(controllerFamily(id),'xbox',id);
  for(const id of ['DualSense Wireless Controller (Vendor: 054c Product: 0ce6)','Wireless Controller',''])
    assert.equal(controllerFamily(id),'dualsense',id);
});
test('both controllers use the same positions and distinct labels', () => {
  const keys=['cross','circle','square','triangle','l1','r1','l2','r2','create','options','l3','r3'];
  assert.deepEqual(keys.map(k=>controllerLabel('xbox',k)),['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS']);
  assert.deepEqual(keys.map(k=>controllerLabel('dualsense',k)),['✕','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3']);
  assert.match(controllerGlyph('xbox','cross'),/data-pad-button="cross">A<\/i>/);
});
test('standard trigger accepts analog pressure and releases, ordinary buttons require pressed', () => {
  const gp={buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  gp.buttons[6].value=.65; gp.buttons[7].value=.9; gp.buttons[2].value=.8;
  assert.equal(standardButton(gp,6),true);assert.equal(standardButton(gp,7),true);
  assert.equal(standardButton(gp,2),false);assert.equal(standardButton(gp,17),false);
  gp.buttons[6].value=.1;gp.buttons[7].value=0;
  assert.equal(standardButton(gp,6),false);assert.equal(standardButton(gp,7),false);
});
