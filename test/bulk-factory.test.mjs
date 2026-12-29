import test from 'node:test';
import assert from 'node:assert/strict';
import {MACHINES,act,tick,audit,CASE} from '../src/bulk-production.js';
import {newFactoryBulk,bulkInventoryCount,bulkBuild,bulkBuildProblem,bulkRoutePreview,normalizeFactoryBulk,worldBulkCell,bulkCellAt,bulkUnlocked,bulkKnown,BULK_RESEARCH} from '../src/bulk-factory-rules.js';
const stageOrder=Object.keys(MACHINES);
const seed=()=>{const s=newFactoryBulk();for(const k of stageOrder)s.inventory[k]=1;s.beltStock=40;s.stock={potatoes:0,water:240,oil:120,spice:480,bags:480,cardboard:48,power:240,parts:6};return s;};
test('Fabrikens stora maskiner snäpper till ordinarie kvartsmetersrutnät och kräver mottaget lager',()=>{
 const s=seed();assert.deepEqual(bulkCellAt(...worldBulkCell([7,3])),[7,3]);assert.ok(worldBulkCell([7,3]).every(v=>v*4===Math.round(v*4)));
 assert.ok(bulkBuildProblem(s,'intake',[0,0],['0,0']));
 assert.equal(bulkBuild(s,'place',{kind:'intake',cell:[0,0]},[]).ok,true);
 assert.equal(bulkInventoryCount(s,"intake"),0);assert.equal(s.cash,0);
 assert.equal(bulkBuild(s,'place',{kind:'intake',cell:[1,0]},[]).ok,false);
 assert.equal(bulkBuild(s,'move',{id:'M1',cell:[1,0]},['1,0']).ok,false);
 assert.equal(bulkBuild(s,'move',{id:'M1',cell:[1,0]},[]).ok,true);
 assert.equal(bulkBuild(s,'stow',{id:'M1'},[]).ok,true);assert.equal(bulkInventoryCount(s,"intake"),1);
});
test('En bred transportbana reserverar segment, kringgår hinder och kan återtas utan dubbletter',()=>{
 const s=seed();bulkBuild(s,'place',{kind:'intake',cell:[0,0]});bulkBuild(s,'place',{kind:'wash',cell:[2,0]});
 const blocked=['1,0'],r=bulkRoutePreview(s,'M1','M2',blocked);assert.equal(r.problem,'');assert.equal(r.path.length,5);
 const before=s.beltStock;assert.ok(bulkBuild(s,'connect',{from:'M1',to:'M2'},blocked).ok);assert.equal(s.beltStock,before-4);
 assert.equal(bulkBuild(s,'move',{id:'M1',cell:[0,2]},[]).ok,false);
 assert.equal(bulkBuild(s,'disconnect',{id:'B1'},[]).ok,true);assert.equal(s.beltStock,before);
 assert.equal(bulkBuild(s,'disconnect',{id:'B1'},[]).ok,false);assert.equal(s.beltStock,before);
});
test('Nio beställda moduler, inte en färdig testlinje, producerar 8 riktiga kartonger av 96 portioner',()=>{
 const s=seed();
 for(const [i,kind] of stageOrder.entries())assert.ok(bulkBuild(s,'place',{kind,cell:[i,2]},[]).ok);
 for(let i=1;i<stageOrder.length;i++)assert.ok(bulkBuild(s,'connect',{from:'M'+i,to:'M'+(i+1)},[]).ok);
 assert.equal(s.beltStock,32);
 for(let i=0;i<2;i++){s.stock.potatoes=48;assert.ok(act(s,'load',{id:'M1',qty:48}).ok);}
 assert.equal(s.stock.potatoes,0);act(s,'run',{value:true});
 for(let i=0;i<2400;i++)tick(s,.25);
 assert.equal(s.dispatched,8);assert.ok(audit(s).balanced);
 assert.equal(act(s,'collect',{id:'M9'}).ok,true);assert.equal(s.cartons,8);assert.equal(s.collected,8);
 assert.equal(act(s,'collect',{id:'M9'}).ok,false);s.cartons=0;
 const loaded=normalizeFactoryBulk(JSON.parse(JSON.stringify(s)));
 assert.equal(loaded.nodes.length,9);assert.equal(loaded.collected,8);assert.ok(audit(loaded).balanced);
});
test('Bulk kräver Factory Hall och Industrial Line Design tills framtida Inventor-uppdrag är byggt',()=>{
 const g={premises:'hall',research:{done:[]},bulk:newFactoryBulk()};
 assert.equal(bulkKnown(g),false);assert.equal(bulkUnlocked(g),false);
 g.research.done.push('industrial_line_design');assert.ok(bulkKnown(g));assert.equal(bulkUnlocked(g),false);
 g.research.done.push(BULK_RESEARCH);assert.ok(bulkUnlocked(g));
 g.premises='workshop';assert.equal(bulkUnlocked(g),false);
 // Behåll en redan sparad blueprint från äldre testfabriker.
 g.premises='hall';g.research.done=[BULK_RESEARCH];g.inventor={bulkBlueprint:true};assert.ok(bulkUnlocked(g));
});
test('En extra roterad fritös byggs som verklig parallellgren utan att korsande band överlappar',()=>{
 const s=seed();s.inventory.fry=2;
 for(const [i,kind] of stageOrder.entries())assert.ok(bulkBuild(s,'place',{kind,cell:[i,2]},[]).ok);
 assert.ok(bulkBuild(s,'place',{kind:'fry',cell:[4,0],facing:1},[]).ok);
 for(let i=1;i<stageOrder.length;i++)assert.ok(bulkBuild(s,'connect',{from:'M'+i,to:'M'+(i+1)},[]).ok);
 assert.ok(bulkBuild(s,'connect',{from:'M4',to:'M10'},[]).ok);
 assert.ok(bulkBuild(s,'connect',{from:'M10',to:'M6'},[]).ok);
 assert.equal(s.nodes.at(-1).facing,1);
 for(let i=0;i<2;i++){s.stock.potatoes=48;assert.ok(act(s,'load',{id:'M1',qty:48}).ok);}
 act(s,'run',{value:true});
 for(let i=0;i<2400;i++)tick(s,.25);
 assert.equal(s.dispatched,8);assert.ok(s.nodes.find(n=>n.id==='M5').processed>0);assert.ok(s.nodes.find(n=>n.id==='M10').processed>0);assert.ok(audit(s).balanced);
 assert.equal(normalizeFactoryBulk(JSON.parse(JSON.stringify(s))).nodes.at(-1).facing,1);
});
