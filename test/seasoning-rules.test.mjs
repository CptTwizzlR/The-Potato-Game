import test from 'node:test';
import assert from 'node:assert/strict';
import { SEASONING, SEASONING_BLEND, seasoningAmount, seasoningCoverage, seasoningHit, blendFeedback, savedSeasoningBlend, stashSeasoning, scoopSeasoning, canStartSeasoningDose, releaseSeasoningDose } from '../src/seasoning-rules.js';
test('the dose is separate from the timing taps and judges release independently',()=>{
  assert.equal(seasoningAmount(.60).score,100);
  assert.equal(seasoningAmount(.30).label,'low');
  assert.equal(seasoningAmount(.95).label,'high');
  assert.equal(seasoningCoverage([0,2],3),67);
  assert.equal(seasoningCoverage([0,0,500],3),33);
  assert.equal(seasoningCoverage([0,1],2),100);
  assert.deepEqual(seasoningHit(.31,SEASONING.zones,SEASONING.window,[]),[]);
  assert.deepEqual(seasoningHit(.31,SEASONING.zones,SEASONING.evenWindow,[]),[0]);
  assert.deepEqual(seasoningHit(.5,SEASONING.zones,SEASONING.evenWindow,[1]),[1]);
});
test('a better palate changes the hint but not the inherent taste score',()=>{
  assert.deepEqual(blendFeedback(65),{a:65,b:35,score:100,hint:'The flavours are balanced.'});
  const plain=blendFeedback(61), basic=blendFeedback(61,1), precise=blendFeedback(61,2);
  assert.equal(plain.score,92);
  assert.equal(basic.score,plain.score);
  assert.match(basic.hint,/too much onion/i);
  assert.match(precise.hint,/onion by a few percentage points/i);
  assert.notEqual(plain.hint,basic.hint);
  assert.equal(blendFeedback(100),null);
  assert.equal(blendFeedback(NaN),null);
});
test('a saved recipe always has a trusted percentage and recomputed score',()=>{
  assert.deepEqual(savedSeasoningBlend({seasoningBlueprints:{[SEASONING_BLEND.id]:{ratio:61,score:100}}}),{ratio:61,score:92});
  assert.equal(savedSeasoningBlend({seasoningBlueprints:{[SEASONING_BLEND.id]:{ratio:'<img>'}}}),null);
});

test('recipe orders keep their exact ratio through separate jars',()=>{
  const stock={spice:{1:3}};
  stashSeasoning(stock,1,7,61);
  stashSeasoning(stock,1,20,65);
  assert.deepEqual(scoopSeasoning(stock,1,10),{f:1,n:3});
  const older=scoopSeasoning(stock,1,10);
  assert.deepEqual(older,{f:1,n:7,ratio:61});
  stashSeasoning(stock,1,older.n,older.ratio);
  assert.deepEqual(scoopSeasoning(stock,1,10),{f:1,n:10,ratio:65});
  assert.deepEqual(scoopSeasoning(stock,1,10),{f:1,n:10,ratio:65});
  assert.deepEqual(scoopSeasoning(stock,1,10),{f:1,n:7,ratio:61});
  assert.equal(stock.spice[1],0);
});

test('a fresh dose starts only when ready or on the same actor’s second dose',()=>{
  assert.equal(canStartSeasoningDose(null,'p1'),true);
  assert.equal(canStartSeasoningDose({pid:'p1',phase:'dose'},'p1'),false);
  assert.equal(canStartSeasoningDose({pid:'p1',phase:'sweep'},'p1'),false);
  assert.equal(canStartSeasoningDose({pid:'p2',phase:'dose2'},'p1'),false);
  assert.equal(canStartSeasoningDose({pid:'p2',phase:'dose2'},'p2'),true);
});
test('a release records the dose exactly once and arms the sweeps',()=>{
  const r={pid:'p1',phase:'dose',edgeHeld:true,doses:[],elapsed:.4};
  assert.equal(releaseSeasoningDose(r,'p1',.62),'sweep');
  assert.equal(r.edgeHeld,false);
  assert.equal(r.elapsed,0);
  assert.deepEqual(r.doses,[.62]);
  assert.equal(releaseSeasoningDose(r,'p1',.82),null);
  assert.deepEqual(r.doses,[.62]);
});
test('an unrelated release cannot mutate idle seasoning or a different actor’s dose',()=>{
  assert.equal(releaseSeasoningDose(null,'p2',.7),null);
  const r={pid:'p1',phase:'dose',edgeHeld:true,doses:[]};
  const before=structuredClone(r);
  assert.equal(releaseSeasoningDose(r,'p2',.7),null);
  assert.deepEqual(r,before);
  r.edgeHeld=false;
  assert.equal(releaseSeasoningDose(r,'p1',.7),null);
  assert.deepEqual(r.doses,[]);
});
test('separate blends wait for a fresh second press without changing either dose',()=>{
  const r={pid:'p2',phase:'dose',edgeHeld:true,blend:{other:1},separate:true,doses:[],idle:7};
  assert.equal(releaseSeasoningDose(r,'p2',.61),'dose2');
  assert.equal(r.idle,0);
  assert.equal(r.edgeHeld,false);
  assert.equal(releaseSeasoningDose(r,'p2',.6),null);
  assert.equal(canStartSeasoningDose(r,'p2'),true);
  r.phase='dose';r.edgeHeld=true;
  assert.equal(releaseSeasoningDose(r,'p2',.64),'sweep');
  assert.deepEqual(r.doses,[.61,.64]);
});
