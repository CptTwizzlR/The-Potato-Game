import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RUMOUR,BUNKER,bunkerBuilt,bunkerContains,bunkerBuildDue,chipBagsSold,rumourEligible,rumourCandidate,beginRumour,normalizeRumour,noteDue,surveyVisible,dialogueAvailable,oldVodkaBusiness,strangerWait} from '../src/rumour-rules.js';

const factory=()=>({sold:500,soldR:{},field:{land:true,shelter:true},time:200,rumour:null});
test('En enda procent, först med fältskjulet och 500 sålda chipspåsar',()=>{
  const g=factory();
  assert.ok(rumourEligible(g));
  assert.ok(rumourCandidate(g,0)&&rumourCandidate(g,.009999));
  assert.equal(rumourCandidate(g,.01),false);
  assert.equal(Array.from({length:10000},(_,i)=>i/10000).filter(n=>rumourCandidate(g,n)).length,100);
  g.soldR.fries=1;assert.equal(chipBagsSold(g),499);assert.equal(rumourCandidate(g,0),false);
  g.sold=501;g.field.shelter=false;assert.equal(rumourCandidate(g,0),false);
  g.field.shelter=true;g.field.land=false;assert.equal(rumourCandidate(g,0),false);
});
test('Betalande mystisk kund skapar ett enda delat uppdrag med sparad tid och spelare',()=>{
  const g=factory();
  assert.equal(beginRumour(g,{mystery:false},'p1'),null);
  const met=beginRumour(g,{mystery:true},'p2');
  g.rumour=met;
  assert.equal(beginRumour(g,{mystery:true},'p1'),null);assert.equal(rumourCandidate(g,0),false);
  assert.deepEqual(normalizeRumour(JSON.parse(JSON.stringify(met))),met);
  assert.equal(dialogueAvailable(g,'p1'),false);assert.equal(dialogueAvailable(g,'p2'),true);
  assert.equal(surveyVisible(g),false);assert.equal(noteDue(g),false);
  assert.equal(strangerWait(g,{rumourEncounter:true}),true);
  g.time+=RUMOUR.waitAtRegister;assert.equal(strangerWait(g,{rumourEncounter:true}),false);
  g.time=met.noteAt;assert.ok(noteDue(g));
  g.rumour.stage='note';assert.ok(surveyVisible(g));assert.equal(noteDue(g),false);
  g.rumour.dialogueRead=true;assert.equal(dialogueAvailable(g,'p2'),false);
  assert.equal(normalizeRumour({stage:'note',by:'p2',metAt:0,noteAt:-1}),null);
});
test('Legacy vodka bevaras men avslöjas aldrig för nya sparningar',()=>{
  const g=factory();
  assert.equal(!!oldVodkaBusiness(g),false);g.research={done:['vodka']};assert.ok(oldVodkaBusiness(g));
  g.research={done:[],active:{id:'vodka'}};assert.ok(oldVodkaBusiness(g));
  g.research={done:[]};g.lines=[{product:'vodka'}];assert.ok(oldVodkaBusiness(g));
});

test('Bunkerns avskilda rum öppnas först efter sparad utgrävning',()=>{
  const g=factory();g.rumour={...beginRumour(g,{mystery:true},'p1'),stage:'surveyed',excavateAt:230};
  assert.equal(bunkerContains(g,BUNKER.x0+1,0),false);
  assert.equal(bunkerBuildDue(g),false);g.time=230;assert.ok(bunkerBuildDue(g));
  g.rumour.bunkerLevel=1;delete g.rumour.excavateAt;g.rumour.revealed=true;
  assert.ok(bunkerBuilt(g)&&bunkerContains(g,BUNKER.x0+1,0));
  assert.equal(bunkerContains(g,0,0),false);
  assert.deepEqual(normalizeRumour(g.rumour),g.rumour);
});
