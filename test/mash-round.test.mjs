import test from 'node:test';
import assert from 'node:assert/strict';
import {MASH_NODES,MASH_TIERS,newMashRound,normalizeMashRound,mashStroke,mashComplete,mashSelect,mashCorrect,mashPenalty} from '../src/mash-round.js';
import {normalizeCellar,cellarDue} from '../src/cellar-rules.js';
const player=(...mashNodes)=>({mashNodes});
test('four independent work areas need actual player actions',()=>{
  const r=newMashRound(1);
  for(let i=0;i<4;i++){for(let j=0;j<4;j++)mashStroke(r,player());if(i<3)assert.equal(mashComplete(r),false);mashSelect(r,1);}
  assert.equal(mashComplete(r),true);assert.equal(mashPenalty(r),0);
  assert.equal(mashStroke(r,player()),false);
});
test('overworking costs quality; correction is personal and limited',()=>{
  const r=newMashRound(1);for(let i=0;i<6;i++)mashStroke(r,player());
  assert.equal(r.excess[0],2);assert.equal(mashPenalty(r),.05);
  assert.equal(mashCorrect(r,player()),false);assert.equal(mashCorrect(r,player('mash_fold')),true);
  assert.equal(mashPenalty(r),0);mashStroke(r,player());assert.equal(mashCorrect(r,player('mash_fold')),false);
  assert.equal(mashCorrect(r,player('mash_fold','mash_second')),true);
});
test('techniques and equipment change the actual press result',()=>{
  const r=newMashRound(1);mashStroke(r,player('mash_steady','mash_cross'));assert.deepEqual(r.fill,[2,1,0,0]);
  const m=newMashRound(4);mashStroke(m,player('mash_sweep'));assert.deepEqual(m.fill,[3,1,0,0]);
  mashStroke(m,player('mash_lever','mash_flow'));assert.equal(m.fill[0],4);assert.equal(m.excess[0],0);assert.equal(m.zone,1);
  assert.equal(MASH_NODES.length,9);assert.equal(MASH_TIERS.length,5);
});
test('partially completed batch survives save; old timed work still loads',()=>{
  const r=newMashRound(2);mashStroke(r,player());mashSelect(r,1);
  const g={rumour:{revealed:true,bunkerLevel:1},time:100,cellar:[{phase:'work',item:{st:0,q:.9},mash:r}]};
  const saved=normalizeCellar(g);assert.deepEqual(saved[0].mash,normalizeMashRound(r));assert.equal(cellarDue({...g,cellar:saved},0),false);
  const old={...g,cellar:[{phase:'work',item:{st:0,q:.9},until:90}]};assert.equal(cellarDue({...old,cellar:normalizeCellar(old)},0),true);
});
