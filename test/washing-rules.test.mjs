import test from 'node:test';
import assert from 'node:assert/strict';
import { brush, pctColor, readWash, rinse, startWash, washQuality, washRecord } from '../src/washing-rules.js';

test('Kvalitetsskalan går från rött till grönt med en egen färg per procent', () => {
  assert.equal(pctColor(0), 'hsl(0.0, 85%, 52%)');
  assert.equal(pctColor(100), 'hsl(120.0, 85%, 52%)');
  assert.equal(new Set(Array.from({ length: 101 }, (_, i) => pctColor(i))).size, 101);
  assert.equal(pctColor(-5), pctColor(0));
  assert.equal(pctColor(140), pctColor(100));
});

const wash = (turn, angle) => {
  const w = startWash();
  brush(w, .1); if (turn) w.side = 1;
  while (w.clumps > 0) brush(w, .1);
  if (angle) w.angle = true;
  while (!w.checked) rinse(w, .1, angle);
  return w;
};
test('Brush Turn och Rinse Angle läggs ihop på samma potatis', () => {
  const gain = (turn, angle) => washQuality(wash(turn, angle)) - washQuality(wash(false, false));
  assert.ok(Math.abs(gain(true, false) - .22*.20*.18) < 1e-9);
  assert.ok(Math.abs(gain(false, true) - .22*.20*.32) < 1e-9);
  assert.ok(Math.abs(gain(true, true) - gain(true, false) - gain(false, true)) < 1e-9);
});
test('Den ihoplagda bonusen överlever sparning, och gamla sparningar fungerar', () => {
  const w = wash(true, true);
  assert.ok(Math.abs(washQuality(readWash(washRecord(w))) - washQuality(w)) < 1e-3);
  assert.equal(readWash({ clumps: 0, loose: 0, underside: .1 }).turned, 0);
});
