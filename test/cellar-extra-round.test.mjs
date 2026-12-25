import test from 'node:test';
import assert from 'node:assert/strict';
import {EXTRA_CONFIG,newExtraRound,normalizeExtraRound,fermentationProgress,fermentationCheck,fermentationFinish,cueView,cueTap,nextCue,extraCorrect,extraPenalty,emptyCellarPacking,packCellarBottle,normalizeCellarPacking} from '../src/cellar-extra-round.js';
import {normalizeCellar,cellarDue} from '../src/cellar-rules.js';
const p=(d,...nodes)=>({[d.key+'Nodes']:nodes.map(n=>d.key+'_'+n)});
test('fermentation checks happen at fictional progress milestones; it runs while away',()=>{
 const d=EXTRA_CONFIG[2],r=newExtraRound(d,1,100);
 assert.equal(fermentationFinish(r,{},d,101),false);
 assert.equal(fermentationCheck(r,{},d,100),false);
 for(const x of [.25,.5,.75])assert.equal(fermentationCheck(r,{},d,100+r.duration*x),true);
 assert.equal(fermentationProgress(r,115),1);assert.equal(fermentationFinish(r,{},d,115),true);assert.equal(extraPenalty(d,r),0);
});
test('inspection skills widen windows and recover missed check, with limit',()=>{
 const d=EXTRA_CONFIG[2],r=newExtraRound(d,1,100);
 assert.equal(fermentationCheck(r,p(d,'early'),d,101.5),true);
 assert.equal(extraCorrect(d,r,p(d),110),false);
 assert.equal(extraCorrect(d,r,p(d,'revisit'),110),true);
 assert.equal(extraCorrect(d,r,p(d,'revisit'),115),false);
 assert.equal(fermentationFinish(r,p(d,'review'),d,115),true);assert.equal(extraPenalty(d,r),0);
});
for(const i of [3,4])test(EXTRA_CONFIG[i].name+' three timing cues and real retry',()=>{
 const d=EXTRA_CONFIG[i],r=newExtraRound(d,1,100);cueTap(d,r,{},100);assert.equal(r.entries[0],0);
 assert.equal(extraCorrect(d,r,p(d,'retry'),101),true);
 for(let k=0;k<3;k++){const v=cueView(d,r,{},r.start);cueTap(d,r,{},r.start+v.center*v.cycle);}
 assert.equal(nextCue(r),-1);assert.equal(extraPenalty(d,r),0);
 assert.equal(d.nodes.length,9);assert.equal(d.tiers.length,5);
});
test('multiple products survive work and output snapshot, partial rounds cannot auto-finish',()=>{
 const d=EXTRA_CONFIG[2],r=newExtraRound(d,3,100),a={st:2,q:.8,rid:'vodka',cellarStep:2,id:1},b={...a,id:2};
 const g={rumour:{revealed:true,bunkerLevel:1},time:200,cellar:[null,null,{phase:'work',item:a,extra:[b],extraRound:r}]};
 const result=normalizeCellar(g);assert.deepEqual(result[2].extra,[b]);assert.deepEqual(result[2].extraRound,normalizeExtraRound(d,r));assert.equal(cellarDue({...g,cellar:result},2),false);
});
test('fictional cellar carton consumes only finished special bottles and conserves count',()=>{
 const p=emptyCellarPacking(),base={st:5,q:.8,rid:'vodka',cellarStep:5};
 assert.equal(packCellarBottle(p,{...base,cellarStep:undefined}),false);
 for(let i=0;i<4;i++)assert.equal(packCellarBottle(p,{...base,id:i}),true);
 assert.equal(p.partial.length,0);assert.deepEqual(p.cartons,[{serial:1,n:4,q:.8}]);
 assert.deepEqual(normalizeCellarPacking(p),p);
 assert.equal(packCellarBottle(p,{...base,id:4}),true);
 assert.equal(normalizeCellarPacking(p).partial.length,1);
});
