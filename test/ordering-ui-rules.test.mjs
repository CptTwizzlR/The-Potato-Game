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
