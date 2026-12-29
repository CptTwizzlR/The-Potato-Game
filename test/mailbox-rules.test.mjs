import test from 'node:test';
import assert from 'node:assert/strict';
import {mailboxLayout,mailboxReach,parcelKind,dueDeliveries,MAILBOX_PARCELS} from '../src/mailbox-rules.js';
import {yardLayout,yardContains} from '../src/yard-layout.js';
const place={w:18,d:13.6,x0:-9.5,shopDivider:{},salesWall:{laneX:3.60,exitX:4.96}};
test('Brevlådan och pallen står innanför tomten utanför kundstråket',()=>{
 const y=yardLayout(place),m=mailboxLayout(place);
 assert.ok(m.x-.35>y.pathX+y.pathWidth/2);
 assert.ok(yardContains(y,m.parcelX+.84,m.parcelZ+.73));
 assert.ok(m.z>y.hd+2.5);
 assert.ok(mailboxReach(place,{x:m.sx,z:m.sz}));
 assert.ok(!mailboxReach(place,{x:6.8,z:.15}));
 assert.ok(!mailboxReach(place,{x:m.sx,z:m.sz-3.5}));
 assert.ok(!mailboxReach(place,{x:NaN,z:m.sz}));
 assert.equal(mailboxLayout({...place,shopDivider:null}),null);
});
test('Alla inköpta varor är paket, byggbeställningar är fortfarande byggarbeten',()=>{
 for(const kind of ['potatoes','machine','storage','srack','surf','farmGear','tool','starterTool','supply','part','seeds','carry','pack','gridArm','gridBeltPack'])
  assert.ok(parcelKind(kind,true),kind);
 assert.ok(!parcelKind('annex',true));
 assert.ok(!parcelKind('potatoes',false));
 assert.ok(parcelKind('carry',false));
});
test('Anlända paket förblir väntande efter omladdning och levereras inte dubbelt',()=>{
 const orders=MAILBOX_PARCELS.map(kind=>({kind,eta:4}));
 const annex={kind:'annex',eta:4},future={kind:'potatoes',eta:20};
 orders.push(annex,future);
 const {packages,building}=dueDeliveries(orders,4,true);
 assert.equal(packages.length,MAILBOX_PARCELS.length);assert.deepEqual(building,[annex]);
 packages.forEach(o=>o.arrived=true);
 const reloaded=JSON.parse(JSON.stringify(orders.filter(o=>!building.includes(o))));
 assert.equal(reloaded.filter(o=>o.arrived).length,MAILBOX_PARCELS.length);
 assert.deepEqual(dueDeliveries(reloaded,4,true),{packages:[],building:[]});
 assert.deepEqual(dueDeliveries(reloaded,21,true).packages,[future]);
});

test('Fristående maskiner väntar fysiskt vid både brevlåda och äldre kontor',()=>{
 const machine={kind:'machine',machineId:'machine-1',eta:4},oldDispatch={kind:'machine',k:6,eta:4};
 for(const hasMailbox of [true,false])assert.ok(dueDeliveries([machine],4,hasMailbox).packages.includes(machine));
 assert.deepEqual(dueDeliveries([machine,oldDispatch],4,false),{packages:[machine],building:[oldDispatch]});
 machine.arrived=true;assert.deepEqual(dueDeliveries([machine],5,false),{packages:[],building:[]});
});
