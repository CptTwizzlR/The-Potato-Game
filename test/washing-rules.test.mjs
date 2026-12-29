import test from 'node:test';
import assert from 'node:assert/strict';
import { brush, pctColor, readWash, rinse, startWash, washQuality, washRecord, washEquipment } from '../src/washing-rules.js';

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

// Provhastigheter får förändra tiden, aldrig hur mycket jord samma teknik tar bort.
test('Fyra handnivåer använder förbättrad tid och separat sköljhastighet', () => {
  const rates=[1,1,1.25,1.5];
  assert.deepEqual([1,2,3,4].map(level=>washEquipment(level,.8,rates)),[{time:1,rinse:1},{time:.8,rinse:1},{time:.8,rinse:1.25},{time:.8,rinse:1.5}]);
  const simulate=(level,turn,angle)=>{
    const e=washEquipment(level,.8,rates),w=startWash();
    brush(w,.1); if(turn) w.side=1;
    let brushing=0,rinsing=0;
    while(w.clumps>0){ brush(w,.01/e.time);brushing++; }
    if(angle)w.angle=true;
    while(!w.checked){rinse(w,.01/e.time*e.rinse,angle);rinsing++;}
    return {quality:washQuality(w),brushing,rinsing};
  };
  for(const level of [1,2,3,4]){
    const q=(turn,angle)=>simulate(level,turn,angle).quality;
    assert.ok(Math.abs((q(true,true)-q(false,false))-(q(true,false)-q(false,false))-(q(false,true)-q(false,false)))<1e-9);
    assert.ok(Math.abs(q(true,true)-simulate(1,true,true).quality)<1e-9);
  }
  const t=[1,2,3,4].map(level=>simulate(level,true,true));
  assert.ok(t[1].brushing<t[0].brushing&&t[2].brushing===t[1].brushing&&t[3].brushing===t[1].brushing);
  assert.ok(t[3].rinsing<t[2].rinsing&&t[2].rinsing<t[1].rinsing&&t[1].rinsing<t[0].rinsing);
});
