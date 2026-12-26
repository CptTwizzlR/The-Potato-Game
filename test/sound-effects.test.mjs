import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderEffect,SOUND_LENGTH,SOUND_RATE,SOUND_LOOPS,spatialSound,stepSurface} from '../src/sound-effects.js';
test('ljudeffekterna har deterministiska, användbara och begränsade signaler',()=>{
  for(const [name,d] of Object.entries(SOUND_LENGTH)){
    const a=renderEffect(name,123),b=renderEffect(name,123);
    assert.equal(a.length,Math.round(d*SOUND_RATE));assert.deepEqual(a,b);assert.equal(a[0],0);assert.equal(a.at(-1),0);
    let peak=0,energy=0;for(const x of a){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x;}
    assert.ok(peak>.025&&peak<=.800001,`${name} peak=${peak}`);assert.ok(Math.sqrt(energy/a.length)>.007,`${name} is too quiet`);
    assert.notDeepEqual(a,renderEffect(name,456));
  }
  assert.ok(SOUND_LOOPS.has('fryer')&&SOUND_LOOPS.has('belt')&&!SOUND_LOOPS.has('cut'));
});
test('avstånd, blick och underlag påverkar ljudet utan att påverka världen',()=>{
  const p={x:0,z:0,yaw:0};assert.deepEqual(spatialSound(p,0,0,6),{volume:1,pan:0});
  assert.equal(spatialSound(p,0,3,6).volume,.25);assert.equal(spatialSound(p,0,8,6).volume,0);
  assert.ok(spatialSound(p,3,0).pan>0);assert.ok(spatialSound({...p,yaw:Math.PI},3,0).pan<0);
  assert.equal(stepSurface({hd:7,pathX:3,pathWidth:2},{x:3,z:8},false),'gravel');
  assert.equal(stepSurface({hd:7,pathX:3,pathWidth:2},{x:0,z:8},false),'grass');assert.equal(stepSurface(null,p,true,0),'wood');assert.equal(stepSurface(null,p,true,2),'tile');
});
test('mixen spelar bara aktiva närliggande källor och stannar vid paus eller mute',async()=>{
  const handlers={},sources=[],store=new Map();const param=()=>({value:0,setTargetAtTime(v){this.value=v;}});
  const node=()=>({connect(){},disconnect(){}});
  class Audio {
    currentTime=0;state='running';destination=node();
    createGain(){return {...node(),gain:param()};}createStereoPanner(){return {...node(),pan:param()};}
    createDynamicsCompressor(){return {...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()};}
    createBuffer(_,n,r){return {duration:n/r,copyToChannel(){}};}
    createBufferSource(){const o={...node(),start(){sources.push(o);},stop(){o.stopped=true;o.onended?.();}};return o;}
    resume(){this.state='running';return Promise.resolve();}suspend(){this.state='suspended';return Promise.resolve();}
  }
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  globalThis.document={hidden:false,addEventListener:(e,f)=>handlers[e]=f};globalThis.window={AudioContext:Audio,addEventListener(){}};
  const {initGameAudio,updateGameAudio,effectsVolume,setEffectsVolume,toggleEffects}=await import('../src/game-audio.js');
  initGameAudio();handlers.pointerdown();assert.equal(effectsVolume(),75);
  const station={k:2,x:0,z:0,data:{tier:0},wt:.12},fryer={k:3,x:1,z:0,data:{tier:0},frying:true};
  const frame={player:{x:0,z:0,yaw:0,jy:0},started:true,panel:null,mode:'fp',inside:true,below:false,yard:null,floor:0,weather:'rain',lines:[{i:0,st:[null,null,station,fryer]}],belts:[],beltCell:.5,sold:0,parcels:0,heldStation:null,working:()=>false};
  for(let i=0;i<5;i++)updateGameAudio(.05,frame);
  assert.ok(sources.some(s=>s.loop&&Math.abs(s.buffer.duration-SOUND_LENGTH.fryer)<.001));
  assert.ok(sources.some(s=>!s.loop&&Math.abs(s.buffer.duration-SOUND_LENGTH.cut)<.001));
  assert.ok(sources.some(s=>s.loop&&Math.abs(s.buffer.duration-SOUND_LENGTH.rain)<.001));
  for(let i=0;i<3;i++)updateGameAudio(.05,{...frame,panel:'menu'});
  assert.ok(sources.filter(s=>s.loop).every(s=>s.stopped));
  const count=sources.length;setEffectsVolume(0);assert.equal(effectsVolume(),0);assert.equal(store.get('potato-audio-effects-v1'),'0');
  for(let i=0;i<5;i++)updateGameAudio(.05,frame);assert.equal(sources.length,count);
  toggleEffects();assert.equal(effectsVolume(),75);for(let i=0;i<5;i++)updateGameAudio(.05,frame);assert.ok(sources.length>count);
  document.hidden=true;handlers.visibilitychange();assert.ok(sources.filter(s=>s.loop).every(s=>s.stopped));
});
