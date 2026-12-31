import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createLampBudget, LAMPS } from '../src/lamp-budget.js';

function world(n = 12) {
  const scene = new THREE.Scene(), lamps = [];
  for (let i = 0; i < n; i++) { const l = new THREE.PointLight(0xffffff, 1, 6); l.position.set(i * 4, 2, 0); scene.add(l); lamps.push(l); }
  scene.updateMatrixWorld(true);
  const drawn = () => { const o = []; scene.traverse((l) => { if (l.isLight && l.visible && l.layers.mask === 1) o.push(l); }); return o; };
  return { scene, lamps, drawn };
}
const walk = (b, x, s = 2) => { for (let t = 0; t < s; t += 0.05) b.update(0.05, x, 1.6, 0); };
const same = (b, list) => assert.deepEqual(new Set(b.active), new Set(list));

test('lika många ritade lampor av samma sort under hela promenaden, och de närmaste väljs', () => {
  const w = world(), b = createLampBudget(w.scene);
  for (let x = 0; x < 44; x += 0.2) {
    b.update(0.05, x, 1.6, 0);
    assert.equal(w.drawn().length, LAMPS); assert.ok(w.drawn().every((l) => l.isSpotLight));
  }
  walk(b, 0); same(b, w.lamps.slice(0, LAMPS));
});
test('släckta lampor väljs inte och originalen rörs inte', () => {
  const w = world(), b = createLampBudget(w.scene);
  w.lamps[0].visible = false; w.lamps[1].intensity = 0; walk(b, 0);
  same(b, w.lamps.slice(2, 2 + LAMPS));
  assert.equal(w.lamps[0].visible, false); assert.equal(w.lamps[2].intensity, 1);
});
test('lampbyten tonas', () => {
  const w = world(), b = createLampBudget(w.scene);
  walk(b, 0); b.update(0.05, 40, 1.6, 0);
  assert.ok(w.drawn().every((l) => l.intensity > 0.5 && l.intensity < 1));
  walk(b, 40); same(b, w.lamps.slice(-LAMPS));
});
test('fönstrets dagsljus lämnas ifred', () => {
  const w = world(); w.lamps[11].userData.window = true;
  const b = createLampBudget(w.scene); walk(b, 44);
  assert.equal(w.lamps[11].layers.mask, 1); assert.ok(!b.active.includes(w.lamps[11]));
});
