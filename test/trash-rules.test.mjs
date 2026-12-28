import test from 'node:test';
import assert from 'node:assert/strict';
import { trashLayout, trashReach, trashable, worstTrash, TRASH_SIZE } from '../src/trash-rules.js';
import { yardLayout, yardContains, outdoorsAt } from '../src/yard-layout.js';
const place = { w: 18, d: 13.6, x0: -9.5, shopDivider: {}, salesWall: { laneX: 3.60, exitX: 4.96 } };
test('Soptunnan står ute på tomten, utanför kundernas gång', () => {
  const y = yardLayout(place), m = trashLayout(place);
  assert.ok(outdoorsAt(y, m.x, m.z - TRASH_SIZE.d / 2));
  assert.ok(yardContains(y, m.x + TRASH_SIZE.w / 2, m.sz));
  assert.ok(m.x - TRASH_SIZE.w / 2 > y.pathX + y.pathWidth / 2 + 0.4);
  assert.equal(trashLayout({ ...place, shopDivider: null }), null);
  assert.ok(trashLayout({ ...place, shopDivider: null }, { x: 0, z: 4.5 }).z > 4.5);
});
test('Man måste stå framför tunnan och titta mot den', () => {
  const m = trashLayout(place);
  assert.ok(trashReach(m, { x: m.sx, z: m.sz, yaw: 0 }));
  assert.ok(!trashReach(m, { x: m.sx, z: m.sz, yaw: Math.PI }));
  assert.ok(!trashReach(m, { x: m.sx, z: m.z - 1.5, yaw: Math.PI })); // inne i huset
  assert.ok(!trashReach(m, { x: m.sx, z: m.sz + 3, yaw: 0 }));
  assert.ok(!trashReach(m, { x: NaN, z: m.sz, yaw: 0 }));
});
test('Sämst slängs först, hela potatisar och källarens varor aldrig', () => {
  assert.equal(worstTrash([{ stage: 0, q: 0.1 }, { stage: 3, q: 0.8 }, { stage: 5, q: 0.4 }, { stage: 5, q: 0.2, cellarStep: 5 }]), 2);
  assert.equal(worstTrash([{ stage: 0, q: 0.1 }]), -1);
  assert.ok(trashable({ stage: 1 }));
});
