import test from 'node:test';
import assert from 'node:assert/strict';
import {CONVERT_NODES,CONVERT_TIERS,newConvertRound,normalizeConvertRound,convertTap,convertComplete,convertSelect,convertCorrect,convertPenalty} from '../src/convert-round.js';
import {normalizeCellar,cellarDue} from '../src/cellar-rules.js';
const p=(...convertNodes)=>({convertNodes});
test('match three separate invented dials without faults',()=>{
 for(let variant=0;variant<7;variant++){
  const r=newConvertRound(1,variant);
  for(let i=0;i<3;i++){for(let j=0;j<7&&r.dials[i]!==r.targets[i];j++)convertTap(r,p());if(i<2)convertSelect(r,1);}
  assert.equal(convertComplete(r),true);assert.equal(convertPenalty(r),0);
 }
});
test('overshoot penalizes matching and a purchased technique can recover',()=>{
 const r=newConvertRound(1,0);convertTap(r,p());convertTap(r,p());convertTap(r,p());assert.equal(r.faults[0],1);
 assert.equal(convertCorrect(r,p()),false);assert.equal(convertCorrect(r,p('convert_back','convert_clear')),true);
 assert.equal(r.dials[0],r.targets[0]);assert.equal(convertPenalty(r),0);assert.equal(convertCorrect(r,p('convert_back')),false);
});
test('equipment and machine mastery affect the actual dial',()=>{
 const r=newConvertRound(2,0);convertTap(r,p());assert.equal(r.dials[0],2);
 const m=newConvertRound(4,0);convertTap(m,p('convert_gear','convert_next','convert_twin'));assert.equal(m.dials[0],2);assert.equal(m.zone,1);assert.equal(m.dials[1],2);
 assert.equal(CONVERT_NODES.length,9);assert.equal(CONVERT_TIERS.length,5);
});
test('partial matching round persists on index 1 without becoming a timed batch',()=>{
 const r=newConvertRound(2,0);convertTap(r,p());convertSelect(r,1);
 const g={rumour:{revealed:true,bunkerLevel:1},time:100,cellar:[null,{phase:'work',item:{st:2,q:.9,rid:'vodka',cellarStep:1},convert:r}]};
 const saved=normalizeCellar(g);assert.deepEqual(saved[1].convert,normalizeConvertRound(r));assert.equal(cellarDue({...g,cellar:saved},1),false);
});
