import test from 'node:test';
import assert from 'node:assert/strict';
import { yardLayout } from '../src/yard-layout.js';
import { vegetationPlan, yardSurfaces } from '../src/yard-vegetation-layout.js';
const place={shopDivider:{},x0:-9.5,w:18,d:13.6,salesWall:{doorX:3.24,laneX:3.6,exitX:4.96}};
const inRect=(p,r)=>p.x>=r.x0&&p.x<=r.x1&&p.z>=r.z0&&p.z<=r.z1;
test('gräs, klöver och blommor placeras deterministiskt utanför gångar och byggnader',()=>{
  const y=yardLayout(place),a=vegetationPlan(y),b=vegetationPlan(y);
  assert.deepEqual(a,b);assert.ok(a.grass.length>500&&a.grass.length<10000);assert.ok(a.clover.length>0&&a.flowers.length>0);
  const hard=[...yardSurfaces(y),{x0:y.left,x1:y.right,z0:-y.hd,z1:y.hd}];
  for(const p of [...a.grass,...a.clover,...a.flowers])assert.ok(!hard.some(r=>inRect(p,r)));
  assert.ok(Math.max(...a.grass.map(p=>p.height))>2*Math.min(...a.grass.map(p=>p.height)));
});
test('utbyggnad lämnar nya odlingsrutor, maskiner och skjul fria från gräs',()=>{
  const y=yardLayout(place,{field:true,land:true,annex:true}),f=y.field,annex={x0:y.left-10.3,x1:y.left-.3,z0:-4,z1:4};
  const field={land:true,shelter:true,planter:true,harvester:true,plots:Array.from({length:12},()=>({}))};
  const p=vegetationPlan(y,{field,annex});
  const excluded=[annex,{x0:f.x0-8+.85,x1:f.x0-8+4.85,z0:f.z0+.8,z1:f.z0+3.8},{x0:f.x0+.72,x1:f.x0+2.08,z0:f.z0+3.2,z1:f.z0+4.8}];
  for(let i=0;i<12;i++){const x=f.x0+6.5+i%3*2.7,z=f.z0+2.5+Math.floor(i/3)*2.7;excluded.push({x0:x-1,x1:x+1,z0:z-1,z1:z+1});}
  for(const v of [...p.grass,...p.clover,...p.flowers])assert.ok(!excluded.some(r=>inRect(v,r)));
  assert.ok(p.grass.length<13000);
});
