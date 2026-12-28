import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {FARM_SKILLS} from '../src/farming-rules.js';
import {REPAIR_SKILLS} from '../src/repair-rules.js';
// Läs den rena datatabellen utan att starta spelets browser-only konfigurationsmodul.
const source=readFileSync(new URL('../src/config.js',import.meta.url),'utf8');
const SKILL_NODES=runInNewContext(source.split('export const SKILL_NODES = ')[1].split('\n];')[0]+'\n]',{FARM_SKILLS,REPAIR_SKILLS});
import {GRAPH,BRANCHES,constellationLayout,constellationIcon} from '../src/skill-constellation.js';
test('alla nio färdigheter har stabila positioner och giltiga länkar utan gamla noder',()=>{
  for(const s of Object.keys(BRANCHES)){
    const nodes=SKILL_NODES.filter(n=>n.skill===s&&!n.legacy);
    const map=constellationLayout(SKILL_NODES,s);
    assert.equal(map.size,nodes.length);
    assert.ok(BRANCHES[s].length>=2);
    for(const n of nodes){
      const p=map.get(n.id);assert.ok(p.x>22&&p.x<GRAPH.w-22&&p.y>30&&p.y<GRAPH.h-22,n.id);
      if(n.par)assert.ok(map.has(n.par),n.id);
      if(n.extraNode)assert.ok(map.has(n.extraNode),n.id);
      for(const other of nodes.filter(v=>v.id!==n.id)){
        const q=map.get(other.id); assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>45,n.id+' / '+other.id);
      }
    }
  }
});
test('okända noder använder bara neutral symbol',()=>{
  const n=SKILL_NODES.find(n=>n.id==='quickknife');
  assert.equal(constellationIcon('slice',n,false),constellationIcon('farm',null,false));
  assert.notEqual(constellationIcon('slice',n,true),constellationIcon('slice',n,false));
});

test('research uses a neutral icon before projects are known and distinguishes factory technology',async()=>{
  const {researchConstellationIcon}=await import('../src/skill-constellation.js');
  const projects=[{id:'fries',skill:'slice'},{id:'robotic_handling',skill:'experimental'},{id:'conveyor_belts',skill:'premises'}];
  const unknown=researchConstellationIcon('slice',projects[0],false);
  for(const p of projects)assert.equal(researchConstellationIcon(p.skill,p,false),unknown);
  assert.notEqual(researchConstellationIcon('slice',projects[0],true),unknown);
  assert.notEqual(researchConstellationIcon('premises',projects[2],true),researchConstellationIcon('experimental',projects[1],true));
});
