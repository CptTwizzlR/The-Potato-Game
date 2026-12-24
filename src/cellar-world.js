// Fem enkla, handbyggda arbetsplatser för Level 1. Modellerna använder
// samma gula markörer som resten av spelet och visar faktiskt sparade varor.
import * as THREE from 'three';
import { box,cyl,M,ctex } from './engine.js';
import { G } from './state.js';
import { addCollider } from './collision.js';
import { setStage } from './items.js';
import { PRODUCT_RECIPES } from './products.js';
import { CELLAR_STATIONS,cellarRec,cellarPoint,cellarActive } from './cellar-rules.js';
import { makeAimPulse,animateAimPulse } from './aim-pulse.js';
const views=[];
const metal=M(0x68777a,{roughness:.65,metalness:.45});
const brass=M(0x987044,{roughness:.55,metalness:.4});
const timber=M(0x735033,{roughness:.9});
const dark=M(0x342c28,{roughness:.9});
const amber=M(0xcc9538,{roughness:.65,metalness:.18});
const indicator=M(0xe4b745,{roughness:.6});
function sign(g,text,x,y,z,w=1.6){
  const t=ctex(512,128,(c,W,H)=>{c.fillStyle='#4b3427';c.fillRect(0,0,W,H);c.strokeStyle='#c19a60';c.lineWidth=7;c.strokeRect(7,7,W-14,H-14);c.fillStyle='#f7dfb0';c.font='700 54px "Barlow Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H/2,W-34);});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w/4),new THREE.MeshBasicMaterial({map:t}));m.position.set(x,y,z);g.add(m);
}
function surface(g,x){
  box(.52,.04,.47,metal,x,.99,.38,g);
  for(const s of [-1,1]){box(.52,.055,.025,brass,x,1.015,.38+s*.23,g);box(.025,.055,.47,brass,x+s*.25,1.015,.38,g);}
  const r=new THREE.Mesh(new THREE.RingGeometry(.105,.12,32),new THREE.MeshBasicMaterial({color:0xe8c359,transparent:true,opacity:.8,side:THREE.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.set(x,1.035,.39);g.add(r);
}
export function mountCellarStations(parent,ox,oz){
  for(let i=0;i<CELLAR_STATIONS.length;i++){
    const s=CELLAR_STATIONS[i],g=new THREE.Group();g.name=s.name;g.position.set(s.x-ox,0,s.z-oz);parent.add(g);
    box(1.94,.09,1.16,timber,0,.91,0,g);
    for(const x of [-.84,.84])for(const z of [-.45,.45])box(.13,.9,.13,timber,x,.45,z,g);
    box(1.73,.12,.12,dark,0,.35,-.42,g);
    surface(g,-.65);surface(g,.65);
    sign(g,'IN',-.65,1.12,-.06,.43);sign(g,'OUT',.65,1.12,-.06,.43);
    sign(g,s.name,0,2.18,-.42,1.86);
    // De fem siluetterna skiljer sig tydligt utan verkliga maskinmått eller inställningar.
    if(i===0){
      cyl(.32,.23,.43,dark,0,1.15,-.20,g,16);
      cyl(.30,.30,.055,metal,0,1.40,-.20,g,16);
      cyl(.34,.34,.055,brass,0,1.43,-.20,g,16);
      box(.12,.22,.11,metal,-.37,1.23,-.20,g);box(.12,.22,.11,metal,.37,1.23,-.20,g);
      const handle=box(.055,.54,.055,timber,.09,1.66,-.20,g);handle.rotation.z=-.42;
    }else if(i===1){
      cyl(.29,.30,.82,metal,0,1.37,-.20,g,20);
      for(const y of [1.01,1.72])cyl(.32,.32,.055,brass,0,y,-.20,g,20);
      box(.23,.18,.08,dark,0,1.48,.08,g);box(.16,.10,.018,indicator,0,1.48,.128,g);
    }else if(i===2){
      cyl(.34,.30,.85,timber,0,1.38,-.20,g,20);
      for(const y of [1.04,1.35,1.77])cyl(.352,.352,.055,metal,0,y,-.20,g,20);
      cyl(.35,.35,.08,dark,0,1.83,-.20,g,20);box(.21,.055,.08,brass,0,1.90,-.20,g);
    }else if(i===3){
      cyl(.30,.33,.62,brass,-.12,1.31,-.23,g,20);
      cyl(.18,.28,.22,brass,-.12,1.72,-.23,g,20);
      // Stiliserad apparat med panel och separat, sluten behållare.
      cyl(.17,.17,.63,metal,.29,1.27,-.23,g,16);
      box(.22,.25,.07,dark,-.12,1.32,.08,g);box(.14,.08,.018,indicator,-.12,1.36,.121,g);
    }else{
      box(.5,.12,.44,metal,0,1.04,-.20,g);box(.11,.83,.11,dark,-.20,1.43,-.31,g);
      box(.44,.12,.12,metal,0,1.84,-.31,g);box(.09,.30,.09,brass,.16,1.64,-.31,g);
      for(const x of [-.2,.06,.32])cyl(.045,.055,.24,amber,x,1.12,-.46,g,10);
    }
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(.041,10,7),new THREE.MeshBasicMaterial({color:0x756b50}));lamp.position.set(.89,1.25,.25);g.add(lamp);
    const pulse=makeAimPulse(7,true);pulse.group.visible=false;g.add(pulse.group);
    const xyz=cellarPoint(i,'work');pulse.group.position.set(xyz[0]-s.x,xyz[1]+.014,xyz[2]-s.z);
    const cargo=new THREE.Group();g.add(cargo);
    views[i]={g,cargo,pulse,lamp,sig:''};
    addCollider(s.x-.97,s.x+.97,s.z-.58,s.z+.58,.99);
  }
  updateCellarStations(null);
}
export function updateCellarStations(target){
  if(!views.length)return;
  for(let i=0;i<views.length;i++){
    const v=views[i],o=cellarRec(G,i),sig=JSON.stringify(o);
    v.g.visible=cellarActive(G);
    if(sig!==v.sig){
      v.sig=sig;v.cargo.clear();
      if(o){
        const rec=o.item,it={g:new THREE.Group(),shape:rec.sh||0,q:rec.q,r:rec.cellarStep?PRODUCT_RECIPES.vodka:undefined,cellarStep:rec.cellarStep};
        setStage(it,rec.st);it.g.scale.setScalar(rec.st<2?1.5:1.55);
        const part=o.phase==='out'?'out':o.phase==='in'?'in':'work';
        it.g.position.set(part==='in'?-.65:part==='out'?.65:0,1.05,.39);v.cargo.add(it.g);
      }
    }
    v.lamp.material.color.setHex(o?.phase==='work'?0xf0af32:o?.phase==='out'?0x71d68c:0x756b50);
    v.pulse.group.visible=!!(target?.cellar&&target.i===i);
    if(v.pulse.group.visible){
      const [x,y,z]=cellarPoint(i,target.part),s=CELLAR_STATIONS[i];
      v.pulse.group.position.set(x-s.x,y+.018,z-s.z);animateAimPulse(v.pulse,performance.now()/1000);
    }
    if(o?.phase==='work'&&v.cargo.children[0])v.cargo.children[0].rotation.y=Math.sin(G.time*3)*.10;
  }
}
