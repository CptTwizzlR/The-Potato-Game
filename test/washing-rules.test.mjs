import test from 'node:test';
import assert from 'node:assert/strict';
import { pctColor } from '../src/washing-rules.js';

test('Kvalitetsskalan går från rött till grönt med en egen färg per procent', () => {
  assert.equal(pctColor(0), 'hsl(0.0, 85%, 52%)');
  assert.equal(pctColor(100), 'hsl(120.0, 85%, 52%)');
  assert.equal(new Set(Array.from({ length: 101 }, (_, i) => pctColor(i))).size, 101);
  assert.equal(pctColor(-5), pctColor(0));
  assert.equal(pctColor(140), pctColor(100));
});
