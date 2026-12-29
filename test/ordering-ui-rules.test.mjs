import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stationUpgradeOffer,handToolOffer,showsEquipmentImage} from '../src/ordering-ui-rules.js';
test('stationsuppgraderingar visas endast som nivå två; äldre handverktyg kräver inte omköp',()=>{
  assert.equal(stationUpgradeOffer({level:1}),'available');
  assert.equal(stationUpgradeOffer({level:1,pending:true}),'pending');
  for(const level of [2,3,4])assert.equal(stationUpgradeOffer({level}),'owned');
});
test('handverktyg är dolda bakom neutral symbol före nivå två eller research',()=>{
  assert.equal(handToolOffer({level:1,next:true}),'upgrade-required');
  assert.equal(handToolOffer({level:1,starterPending:true,next:true}),'waiting-upgrade');
  assert.equal(handToolOffer({level:2,next:true,researchBlocked:true}),'research-required');
  assert.equal(handToolOffer({level:3,next:true,researchBlocked:true}),'research-required');
  for(const state of ['upgrade-required','waiting-upgrade','research-required'])assert.equal(showsEquipmentImage(state),false);
});
test('upplåst, beställt och ägt verktyg visar faktisk modell',()=>{
  assert.equal(handToolOffer({level:2,next:true}),'available');
  assert.equal(handToolOffer({level:3,toolPending:true,next:true}),'pending');
  assert.equal(handToolOffer({level:4,next:false}),'owned');
  for(const state of ['available','pending','owned'])assert.equal(showsEquipmentImage(state),true);
});
import {equipmentCatalogueTabs,machineCatalogueCounts,equipmentStationTabs,bulkModuleForStation} from '../src/ordering-ui-rules.js';
test('bulkmaskiner har egen katalogflik efter upptäckt; handverktyg och automation är separata',()=>{
  const keys=visible=>equipmentCatalogueTabs(visible).map(([id])=>id);
  assert.deepEqual(keys(false),['upgrades','handtools','machines','automation','gear','site']);
  assert.deepEqual(keys(true),['upgrades','handtools','machines','bulkMachines','automation','gear','site']);
});
test('gamla stationen, flera placerade exemplar, uppackat lager och order räknas separat',()=>{
  const st=Array.from({length:7},()=>({tier:0}));
  st[1]={tier:1};
  st.push({kind:1,tier:2,machineId:'m1'},{kind:1,tier:1,machineId:'m2'});
  const g={lines:[{st},{st:[{tier:1}]}],machineStock:[{machineId:'m3',line:0,k:1,tier:1},{machineId:'m4',line:1,k:1,tier:1}],
    orders:[{kind:'machine',line:0,k:1,tier:1,machineId:'m5'},{kind:'machine',line:0,k:1,tier:1,machineId:'m6',arrived:true}]};
  assert.deepEqual(machineCatalogueCounts(g,0,1,1),{installed:2,unpacked:1,pending:2});
  assert.deepEqual(machineCatalogueCounts(g,0,1,2),{installed:1,unpacked:0,pending:0});
  assert.deepEqual(machineCatalogueCounts(g,0,2,1),{installed:0,unpacked:0,pending:0});
  assert.deepEqual(machineCatalogueCounts(g,1,1,1),{installed:0,unpacked:1,pending:0});
});

test('enhetliga engelska maskinflikar och arbetskategorier utan felsorterade tillbehör',()=>{
  assert.deepEqual(equipmentCatalogueTabs(true).slice(1,4).map(t=>t[1]),['Hand Tools','Machines','Machines Tier 2']);
  const expected=['Inspection','Peeling','Slicing','Frying','Seasoning','Bagging'];
  for(const key of ['handtools','machines','bulkMachines'])assert.deepEqual(equipmentStationTabs(key).filter(t=>expected.includes(t[1])).map(t=>t[1]),expected);
  assert.deepEqual(equipmentStationTabs('machines',{opening:true}),[['skiv','Slicing']]);
  assert.deepEqual(equipmentStationTabs('bulkMachines').map(t=>bulkModuleForStation(t[0])),['intake','wash','peel','slice','fry','season','pack','carton','dispatch']);
  assert.equal(bulkModuleForStation('supplies'),null);
  assert.equal(bulkModuleForStation('conveyors'),null);
});
