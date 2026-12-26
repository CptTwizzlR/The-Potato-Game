// Personlig ljudmix med Web Audio. Startas först av ett användargodkänt klick eller tangenttryck.
import { SOUND_RATE,renderEffect,spatialSound,stepSurface } from './sound-effects.js';
const PREF='potato-audio-effects-v1';
let volume=75;try { const stored=localStorage.getItem(PREF);if(stored!==null&&[0,25,50,75,100].includes(+stored))volume=+stored; }catch{}
export const effectsVolume=()=>volume;
export const audioMenuHTML=()=>`<h3>Sound effects</h3><div class="seg" aria-label="Sound effects volume"><button data-a="effectsVolume" data-v="-25" aria-label="Lower sound effects" ${volume===0?'disabled':''}>−</button><button data-a="effectsMute" aria-label="Toggle sound effects">${volume===0?'Off':volume+'%'}</button><button data-a="effectsVolume" data-v="25" aria-label="Raise sound effects" ${volume===100?'disabled':''}>+</button></div>`;
let ctx,master,limiter,lastNonzero=volume||75,serial=0;
const buffers=new Map(),loops=new Map(),oneShots=new Set(),cadence=new Map();
const active=()=>ctx?.state==='running'&&volume>0&&!document.hidden;
const change=(param,v,t=.045)=>param.setTargetAtTime(v,ctx.currentTime,t);
function buffer(name,variant=0){
  const id=name+':'+variant;if(buffers.has(id))return buffers.get(id);
  const samples=renderEffect(name,2027+name.length*517+variant*991),b=ctx.createBuffer(1,samples.length,SOUND_RATE);
  b.copyToChannel(samples,0);buffers.set(id,b);return b;
}
function unlock(){
  try{
    if(!ctx){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      ctx=new Audio();master=ctx.createGain();limiter=ctx.createDynamicsCompressor();
      master.gain.value=document.hidden?0:volume/100*.65;
      limiter.threshold.value=-16;limiter.knee.value=16;limiter.ratio.value=5;limiter.attack.value=.008;limiter.release.value=.16;
      master.connect(limiter);limiter.connect(ctx.destination);
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch{ /* spelet ska fungera även utan ljudstöd */ }
}
function channel(name,loop,vol,pan=0){
  const src=ctx.createBufferSource(), gain=ctx.createGain();src.buffer=buffer(name,loop?0:(serial++%5));src.loop=loop;
  gain.gain.value=0;src.connect(gain);let panner;
  if(ctx.createStereoPanner){panner=ctx.createStereoPanner();panner.pan.value=pan;gain.connect(panner);panner.connect(master);}else gain.connect(master);
  const c={src,gain,panner};src.onended=()=>{src.disconnect();gain.disconnect();panner?.disconnect();oneShots.delete(c);};
  src.start(0,loop?((serial++*1.713)%src.buffer.duration):0);change(gain.gain,vol,loop ? .065 : .006);
  return c;
}
function stop(c){if(!c)return;change(c.gain.gain,0,.03);try{c.src.stop(ctx.currentTime+.17);}catch{}}
function shot(name,vol,pan=0){
  if(!active()||vol<.008||oneShots.size>=12)return;
  try{const c=channel(name,false,vol,pan);oneShots.add(c);}catch{}
}
function loopFrame(wanted){
  if(!ctx)return;
  const top=new Map(wanted.filter(x=>x.volume>.008).sort((a,b)=>b.volume-a.volume).slice(0,9).map(x=>[x.id,x]));
  for(const [id,c] of loops)if(!top.has(id)){stop(c);loops.delete(id);}
  for(const [id,w] of top){let c=loops.get(id);
    if(!c){try{c=channel(w.name,true,w.volume,w.pan);loops.set(id,c);}catch{}continue;}
    change(c.gain.gain,w.volume,.1);if(c.panner)change(c.panner.pan,w.pan,.08);
  }
}
export function setEffectsVolume(v){volume=Math.max(0,Math.min(100,Math.round(v/25)*25));if(volume)lastNonzero=volume;
  try{localStorage.setItem(PREF,String(volume));}catch{}
  if(ctx){change(master.gain,volume/100*.65,.05);if(!volume)loopFrame([]);}
  if(volume){unlock();shot('click',.3);}return volume;
}
export const toggleEffects=()=>setEffectsVolume(volume?0:lastNonzero);
export function initGameAudio(){
  for(const e of ['pointerdown','keydown','touchend'])document.addEventListener(e,unlock,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden){loopFrame([]);change(master.gain,0,.03);}else{change(master.gain,volume/100*.65,.06);}});
  window.addEventListener('pagehide',()=>{if(ctx){loopFrame([]);ctx.suspend().catch(()=>{});}});
}
let lastPos=null,distance=0,clock=0,priorSold=null,priorParcels=null,scan=0;
const manualSounds=['wash','peel','cut',null,'season','bag',null];
const manualRates=[0,.43,.28,0,.50,.49,0];
function pulse(id,effect,vol,pan,period){if(!cadence.has(id)||clock-cadence.get(id)>=period){cadence.set(id,clock);shot(effect,vol,pan);}}
// Läser endast spelets redan uppdaterade tillstånd, även replikerade gäststationer.
export function updateGameAudio(dt,{player,started,panel,mode,inside,below,yard,floor,weather,lines,belts,beltCell,sold,parcels,heldStation,working,paused=false}){
  const previous=lastPos;lastPos={x:player.x,z:player.z,jy:player.jy};clock+=Math.min(.1,Math.max(0,dt));
  const soldBefore=priorSold,parcelBefore=priorParcels;priorSold=sold;priorParcels=parcels;
  if(!started||!active()||paused||panel==='menu'){
    if(loops.size)loopFrame([]);distance=0;cadence.clear();return;
  }
  if(previous&&!panel&&mode!=='tour'){
    const moved=Math.hypot(player.x-previous.x,player.z-previous.z);
    if(player.jy<.025&&previous.jy>.11)shot('land',.48);
    if(moved>0.005&&moved<1.2&&player.jy<.03){distance+=moved;const stride=moved/Math.max(.001,dt)>5.5?1.06:.84;
      if(distance>=stride){distance%=stride;shot(stepSurface(yard,player,inside,floor),inside ? .58 : .62);}}
    else if(moved>=1.2)distance=0;
  }else distance=0;
  const scale=below ? .11 : inside ? 1 : .30, panelScale=panel ? .55 : 1;
  const place=(x,z,r,vol)=>{const a=spatialSound(player,x,z,r);return {volume:a.volume*vol*scale*panelScale,pan:a.pan};};
  if(soldBefore!==null&&sold>soldBefore){
    let best={volume:0,pan:0};for(const l of lines){const s=l?.st?.[6];if(s){const a=place(s.x,s.z,9,.95);if(a.volume>best.volume)best=a;}}shot('register',best.volume,best.pan);
  }
  if(parcelBefore!==null&&parcels<parcelBefore&&started&&!below&&yard){const a=spatialSound(player,yard.pathX+yard.pathWidth/2+2,yard.base.z1-1.6,4);shot('parcel',a.volume*.65,a.pan);}
  scan+=dt;if(scan<.085)return;scan=0;
  const wanted=[];
  const want=(id,name,a)=>wanted.push({id,name,...a});
  if(!below){want('wind','wind',{volume:inside ? .055 : .24,pan:0});if(weather==='rain')want('rain','rain',{volume:inside ? .14 : .54,pan:0});}
  for(const l of lines){if(!l)continue;
    for(const s of l.st){if(!s||s===heldStation||s.broken||s.data?.repairJob)continue;
      const id=`${l.i}:${s.k}`,auto=working(s),busy=!!s.busy||!!s.frying;
      if(s.k===3&&(s.frying||auto&&busy))want(id+'fry','fryer',place(s.x,s.z,10,.88));
      if(auto)want(id+'motor','motor',place(s.x,s.z,9,busy ? .68 : .16));
      const e=manualSounds[s.k], manual=!auto&&s.wt>0;
      if(!manual||!e)continue;
      const a=place(s.x,s.z,6,s.k===2 ? .94 : .75);
      if(e==='wash')want(id+'wash',e,a);else pulse(id,e,a.volume,a.pan,manualRates[s.k]);
    }
  }
  for(const b of belts){if(!b.rec?.path?.length)continue;let near=null,best=Infinity;
    for(const p of b.rec.path){const x=p[0]*beltCell,z=p[1]*beltCell,d=Math.hypot(player.x-x,player.z-z);if(d<best){best=d;near=[x,z];}}
    if(near)want('belt:'+b.rec.id,'belt',place(...near,7,b.queue?.length ? .55 : .29));
  }
  loopFrame(wanted);
  for(const [id,t] of cadence)if(clock-t>3)cadence.delete(id);
}
