import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {M,mat,box,cyl,mesh} from './engine.js';
import {setStage} from './items.js';
import {trayLayout,trayCell} from './station-space.js';
import {fryBasketSpot,FRY_WELL} from './fryerfx.js';

const old=M(0x697446,{roughness:.72,metalness:.28}),olive=M(0x597044,{roughness:.44,metalness:.25}),
  steel=M(0xa6b4b8,{roughness:.43,metalness:.65}),dark=M(0x29302e,{roughness:.61}),
  yellow=M(0xe4b436,{roughness:.5}),bright=M(0xc9d2d3,{metalness:.61,roughness:.39}),
  dialFace=M(0xe1dfcc,{metalness:0,roughness:.65}),rubber=M(0x3e4e37,{roughness:.76});
const geo=new Map(),wornOil=new T.Color(0x775024);
function round(p,m,w,h,d,x,y,z,r=.008){
  const key=[w,h,d,r].join('/');
  if(!geo.has(key))geo.set(key,new RoundedBoxGeometry(w,h,d,2,r));
  return mesh(geo.get(key),m,x,y,z,p);
}
function oilGauge(p,x,z){
  const y=1.12;
  round(p,dark,.048,.095,.023,x,y,z,.009);
  round(p,bright,.036,.082,.016,x,y,z+.014,.008);
  const liquid=round(p,M(0xe4a632,{roughness:.28,metalness:.1,emissive:0x632d00,emissiveIntensity:.3}),.024,.062,.010,x,y,z+.022,.005);
  return liquid;
}
function dial(p,x,z){
  const y=1.12;
  cyl(.032,.032,.018,bright,x,y,z,p,20).rotation.x=Math.PI/2;
  cyl(.027,.027,.02,dark,x,y,z+.014,p,20).rotation.x=Math.PI/2;
  for(let i=0;i<5;i++){
    const a=-1.42+i*.71;
    box(.003,.007,.004,dialFace,x+Math.sin(a)*.036,y+Math.cos(a)*.036,z+.009,p).rotation.z=-a;
  }
  const pointer=new T.Group();pointer.position.set(x,y,z+.026);p.add(pointer);
  round(pointer,yellow,.004,.020,.004,0,.009,0,.001);
  return pointer;
}
// Modellerna använder de befintliga korgarnas arbetsbanor och samma höljesmått.
// Inga extra oljebad eller individuella temperaturregler i spelstatus.
export function buildFryerProgression(body,hull,originalControls){
  const z=FRY_WELL.z,groups=[];
  for(let level=1;level<=4;level++){
    const g=new T.Group();body.add(g);g.name='Fryer equipment level '+level;
    const gauges=[],needles=[];
    if(level<3){
      gauges.push(oilGauge(g,.263,z+.263));
      if(level===2){
        round(g,bright,.65,.025,.048,0,.968,z+.235,.007);
        for(const x of [-.305,.305])round(g,olive,.034,.17,.43,x,1.04,z,.008);
      }
    }else{
      const n=level===3?2:3;
      round(g,steel,.651,.175,.038,0,1.112,z+.242,.011);
      for(let i=0;i<n;i++){
        const cx=(i-(n-1)/2)*(.61/n);
        needles.push(dial(g,cx-.041,z+.267));
        gauges.push(oilGauge(g,cx+.046,z+.264));
        if(i<n-1){
          // Tydliga kantavdelare över oljebadets enhetliga faktiska yta.
          const div=(i-(n-2)/2)*(.158/(level===3?.89:1));
          round(g,bright,.013,.028,.375,div,FRY_WELL.oil+.006,z,.004);
        }
      }
      round(g,bright,.659,.037,.04,0,1.26,z+.218,.007);
      for(const x of [-.325,.325]) round(g,level===3?steel:bright,.026,.29,.45,x,1.12,z,.007);
      if(level===4){
        for(const x of [-.299,.299])round(g,dark,.055,.05,.077,x,.939,z+.16,.007);
        round(g,olive,.60,.024,.024,0,1.525,z-.204,.005);
      }
    }
    groups.push({g,gauges,needles});
  }
  return {groups,level:0,update(level,wear=0,temp=0){
    if(this.level!==level){
      this.level=level;groups.forEach((v,i)=>v.g.visible=i===level-1);
      hull.material=[old,olive,steel,bright][level-1];
      originalControls.visible=level<3;
    }
    const group=groups[level-1];if(!group)return;
    if(this.wear!==wear||this.gauges!==group){this.wear=wear;this.gauges=group;for(const g of group.gauges)g.material.color.setHex(0xe4a632).lerp(wornOil,Math.max(0,Math.min(1,wear)));}
    for(const n of group.needles)n.rotation.z=.9-temp*1.8;
  }};
}
export function dressFryerGrip(g,small=false){
  const z=small?.367:.389,y=small?.219:.241;
  const h=round(g,rubber,small?.037:.059,small?.038:.054,small?.098:.13,0,y,z,small?.012:.017);h.rotation.x=-.35;
  const cap=round(g,yellow,small?.037:.059,small?.038:.054,.009,0,y+.016,z+(small?.048:.065),.004);cap.rotation.x=-.35;
  return {h,cap};
}
// Bara produktbilder: samma riktiga skivor/chips som i spelet. Ingen
// exempelvara placeras i världen eller sparas.
export function populateFryingPreview(s,p,level){
  const item=(i,pos,stage)=>{const it={g:new T.Group(),shape:i,q:1};setStage(it,stage);it.g.position.set(...pos);p.add(it.g);};
  for(const side of ['in','out']){
    const t=trayLayout(s,side);
    for(let i=0;i<Math.min(t.cap,3);i++)item(i,trayCell(t,i),side==='in'?2:3);
  }
  const local={...s,x:0,z:0,facing:0};
  const n=level===4?3:level===3?2:1;
  for(let i=0;i<n;i++)item(i+3,fryBasketSpot(local,i),3);
}
