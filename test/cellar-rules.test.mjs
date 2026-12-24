import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CELLAR_STATIONS,CELLAR_STAGES,cellarTarget,cellarPoint,cellarReach,cellarAccepts,cellarDue,emptyCellar,normalizeCellar} from '../src/cellar-rules.js';
const factory=()=>({rumour:{bunkerLevel:1,revealed:true},cellar:emptyCellar(),time:20});
const near=(i,part)=>{const [x,,z]=cellarPoint(i,part);const yaw=CELLAR_STATIONS[i].yaw;return {x:x+Math.sin(yaw)*1.15,z:z+Math.cos(yaw)*1.15,yaw};};
test('alla fem stationers tre ytor kräver rätt avstånd och sikt efter att källaren avslöjats',()=>{
 const g=factory();
 for(let i=0;i<5;i++)for(const p of ['in','work','out']){
   assert.equal(cellarTarget(g,near(i,p)).part,p);assert.ok(cellarReach(g,near(i,p),i,p));
   assert.ok(!cellarReach(g,{...near(i,p),yaw:near(i,p).yaw+Math.PI},i,p));assert.ok(!cellarReach(g,{x:0,z:0,yaw:0},i,p));
 }
 g.rumour.revealed=false;assert.equal(cellarTarget(g,near(0,'in')),null);
});
test('råvara kan inte hoppa över steg eller ersättas med gammalt vodkaföremål',()=>{
 assert.ok(cellarAccepts(0,{stage:0}));assert.ok(cellarAccepts(0,{stage:1}));
 for(let i=1;i<5;i++){
   assert.ok(cellarAccepts(i,{stage:CELLAR_STAGES[i],cellarStep:i}));
   assert.ok(!cellarAccepts(i,{stage:0}));
   assert.ok(!cellarAccepts(i,{stage:CELLAR_STAGES[i]}));
   assert.ok(!cellarAccepts(i,{stage:CELLAR_STAGES[i],cellarStep:i+1}));
 }
 assert.ok(!cellarAccepts(5,{stage:5,cellarStep:5}));
});
test('sparning bevarar in, work och out, och tid får inte slutföras i förväg',()=>{
 const g=factory(),item={st:2,q:.8,rid:'vodka',cellarStep:1};
 g.cellar[1]={phase:'work',item,until:20+CELLAR_STATIONS[1].seconds};
 g.cellar[0]={phase:'out',item};
 assert.deepEqual(normalizeCellar(g),g.cellar);assert.equal(cellarDue(g,1),false);
 g.time=g.cellar[1].until;assert.equal(cellarDue(g,1),true);
 g.cellar[1].item={st:3,q:.8,rid:'vodka',cellarStep:3};assert.equal(normalizeCellar(g)[1],null);
 assert.equal(normalizeCellar({})[0],null);
});

test('L-formen ger två längs vänsterväggen och tre längs bakväggen',()=>{
 assert.equal(CELLAR_STATIONS.filter(s=>s.yaw===Math.PI/2).length,2);
 assert.equal(CELLAR_STATIONS.filter(s=>s.yaw===0).length,3);
 assert.ok(CELLAR_STATIONS[0].z>CELLAR_STATIONS[1].z);
 for(const s of CELLAR_STATIONS)assert.ok(s.x>74&&s.x<86&&s.z>-4&&s.z<4);
});
