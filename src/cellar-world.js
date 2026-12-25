import {CONVERT_TIERS,convertFactory} from './convert-rules.js';
import {MASH_TIERS,MASH_TARGET,mashFactory} from './mash-rules.js';
// Fem enkla, handbyggda arbetsplatser för Level 1. Modellerna använder
// samma gula markörer som resten av spelet och visar faktiskt sparade varor.
import * as THREE from 'three';
import { box,cyl,M,ctex } from './engine.js';
import { G } from './state.js';
import { addCollider } from './collision.js';
import { setStage } from './items.js';
import { PRODUCT_RECIPES } from './products.js';
import { CELLAR_STATIONS,cellarRec,cellarActive } from './cellar-rules.js';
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
function buildMashModel(g,tier){
  g.traverse(o=>{if(o.isMesh){o.geometry?.dispose();}});g.clear();
  const head=MASH_TIERS[tier-1];
  if(tier===1||tier===2){
    cyl(.32,.23,.43,tier===2?metal:dark,0,1.15,-.20,g,16);
    cyl(.30,.30,.055,metal,0,1.40,-.20,g,16);
    cyl(.34,.34,.055,brass,0,1.43,-.20,g,16);
    const handle=box(tier===2?.085:.055,.54,tier===2?.085:.055,tier===2?metal:timber,.09,1.66,-.20,g);handle.rotation.z=-.42;handle.name='Mash actuator';handle.userData.restY=handle.position.y;
  }else if(tier===3){
    box(.65,.12,.55,metal,0,1.035,-.23,g);
    box(.09,.85,.10,dark,-.25,1.49,-.41,g);box(.09,.85,.10,dark,.25,1.49,-.41,g);
    box(.65,.09,.16,brass,0,1.93,-.40,g);
    const lever=box(.065,.60,.065,metal,.30,1.70,-.19,g);lever.rotation.x=-.8;lever.name='Mash actuator';lever.userData.restY=lever.position.y;
    box(.36,.16,.41,brass,0,1.33,-.23,g);
  }else if(tier===4){
    box(.78,.89,.56,metal,0,1.43,-.20,g);
    box(.65,.56,.035,dark,0,1.44,.102,g);
    box(.49,.12,.045,indicator,0,1.66,.135,g);
    const plate=box(.43,.11,.14,brass,0,1.12,.16,g);plate.name='Mash actuator';plate.userData.restY=plate.position.y;
    for(const x of [-.23,.23])box(.075,.07,.07,brass,x,1.25,.13,g);
  }else{
    box(.92,.9,.61,metal,0,1.43,-.20,g);
    box(.82,.77,.04,dark,0,1.43,.13,g);
    box(.56,.47,.03,M(0x407875,{emissive:0x133c38,roughness:.4}),0,1.5,.16,g);
    for(const x of [-.42,.42])box(.07,.82,.055,indicator,x,1.46,.16,g);
    box(.45,.12,.2,brass,0,1.06,.20,g);
    box(.45,.12,.18,metal,0,1.94,-.25,g);
  }
  sign(g,head.name,0,.81,.615,1.40);
}
function mashPads(g){
  const grp=new THREE.Group();g.add(grp);const pads=[];
  for(let i=0;i<4;i++){
    const x=(i%2===0?-.13:.13),z=(i<2?.27:.49);
    const m=new THREE.MeshBasicMaterial({color:0x916b3c});
    const p=box(.22,.035,.18,m,x,1.075,z,grp);
    const dot=box(.046,.018,.046,new THREE.MeshBasicMaterial({color:0xc2a66a}),x,1.102,z,grp);
    pads.push({p,dot});
  }
  grp.visible=false;return {grp,pads};
}
function buildConvertModel(g,tier){
  g.traverse(o=>{if(o.isMesh)o.geometry?.dispose();});g.clear();
  if(tier<=2){
    cyl(tier===1?.29:.35,tier===1?.30:.35,.82,metal,0,1.37,-.20,g,20);
    for(const y of [1.01,1.72])cyl(tier===1?.32:.38,tier===1?.32:.38,.055,brass,0,y,-.20,g,20);
    box(.32,.23,.09,dark,0,1.49,.16,g);
    box(.21,.11,.02,indicator,0,1.49,.22,g);
  }else if(tier===3){
    box(.70,.72,.53,metal,0,1.34,-.20,g);box(.57,.40,.04,dark,0,1.45,.085,g);
    for(const x of [-.18,0,.18])cyl(.062,.062,.06,brass,x,1.43,.14,g,10).rotation.x=Math.PI/2;
    box(.16,.33,.13,brass,.39,1.22,-.20,g);
  }else{
    box(tier===4?.87:1.04,.92,.58,metal,0,1.45,-.20,g);
    box(.68,.56,.05,dark,0,1.49,.12,g);
    box(.58,.34,.02,M(tier===4?0x9a7c43:0x427b79,{roughness:.5,emissive:tier===4?0x201407:0x143635}),0,1.56,.16,g);
    for(const x of [-.25,0,.25])box(.075,.07,.07,brass,x,1.28,.17,g);
    if(tier===5){for(const x of [-.46,.46])box(.07,.82,.055,indicator,x,1.46,.16,g);}
  }
  sign(g,CONVERT_TIERS[tier-1].name,0,.81,.615,1.45);
}
function convertDials(g){
 const grp=new THREE.Group();g.add(grp);const dials=[];
 for(let i=0;i<3;i++){
   const x=(i-1)*.19;
   box(.16,.03,.45,metal,x,1.055,.33,grp);
   const target=box(.137,.025,.048,new THREE.MeshBasicMaterial({color:0x6da052}),x,1.082,.33,grp);
   const marker=box(.127,.045,.032,new THREE.MeshBasicMaterial({color:0xffdc69}),x,1.11,.33,grp);
   const selected=box(.045,.018,.045,new THREE.MeshBasicMaterial({color:0x83745a}),x,1.09,.61,grp);
   dials.push({target,marker,selected});
 }
 grp.visible=false;return {grp,dials};
}
export function mountCellarStations(parent,ox,oz){
  for(let i=0;i<CELLAR_STATIONS.length;i++){
    const s=CELLAR_STATIONS[i],g=new THREE.Group();g.name=s.name;g.position.set(s.x-ox,0,s.z-oz);g.rotation.y=s.yaw;parent.add(g);
    box(1.94,.09,1.16,timber,0,.91,0,g);
    for(const x of [-.84,.84])for(const z of [-.45,.45])box(.13,.9,.13,timber,x,.45,z,g);
    box(1.73,.12,.12,dark,0,.35,-.42,g);
    surface(g,-.65);surface(g,.65);
    sign(g,'IN',-.65,1.12,-.06,.43);sign(g,'OUT',.65,1.12,-.06,.43);
    sign(g,s.name,0,2.18,-.42,1.86);
    // De fem siluetterna skiljer sig tydligt utan verkliga maskinmått eller inställningar.
    let mashModel=null,mashView=null,convertModel=null,convertView=null;
    if(i===0){
      mashModel=new THREE.Group();g.add(mashModel);buildMashModel(mashModel,mashFactory(G).tier);
      mashView=mashPads(g);
    }else if(i===1){
      convertModel=new THREE.Group();g.add(convertModel);buildConvertModel(convertModel,convertFactory(G).tier);
      convertView=convertDials(g);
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
    pulse.group.position.set(0,1.054,.39);
    const cargo=new THREE.Group();g.add(cargo);
    views[i]={g,cargo,pulse,lamp,sig:'',mashModel,mashView,convertModel,convertView,tier:i===0?mashFactory(G).tier:i===1?convertFactory(G).tier:null};
    const hx=s.yaw ? .58 : .97,hz=s.yaw ? .97 : .58;
    addCollider(s.x-hx,s.x+hx,s.z-hz,s.z+hz,.99);
  }
  updateCellarStations(null);
}
export function updateCellarStations(target){
  if(!views.length)return;
  for(let i=0;i<views.length;i++){
    const v=views[i],o=cellarRec(G,i),sig=JSON.stringify(o);
    v.g.visible=cellarActive(G);
    if(i===0&&v.mashModel){
      const tier=mashFactory(G).tier;if(v.tier!==tier){buildMashModel(v.mashModel,tier);v.tier=tier;}
      const r=o?.mash;v.mashView.grp.visible=!!r;
      const stroke=r?JSON.stringify([r.fill,r.excess]):'';
      if(v.stroke!==stroke){if(v.stroke&&stroke)v.pressAt=performance.now();v.stroke=stroke;}
      const actuator=v.mashModel.getObjectByName('Mash actuator');
      if(actuator){const t=Math.min(1,Math.max(0,(performance.now()-(v.pressAt||0))/230));actuator.position.y=actuator.userData.restY-.12*Math.sin(Math.PI*t);}
      if(r)for(let k=0;k<4;k++){
        const pad=v.mashView.pads[k],q=r.fill[k]/MASH_TARGET;
        pad.p.material.color.setHex(r.excess[k]?0xb35b32:q===1?0x72ad54:q>0?0xc6a552:0x8e6e44);
        pad.dot.material.color.setHex(k===r.zone?0xffe26b:0x54482f);
      }
    }
    if(i===1&&v.convertModel){
      const tier=convertFactory(G).tier;if(v.tier!==tier){buildConvertModel(v.convertModel,tier);v.tier=tier;}
      const r=o?.convert;v.convertView.grp.visible=!!r;
      if(r)for(let k=0;k<3;k++){
        const d=v.convertView.dials[k];d.target.position.z=.14+r.targets[k]*.063;
        d.marker.position.z=.14+r.dials[k]*.063;
        d.marker.material.color.setHex(r.dials[k]===r.targets[k]?0x91dc70:r.faults[k]?0xb96c47:0xffdc69);
        d.selected.material.color.setHex(r.zone===k?0xffdc69:0x645840);
      }
    }
    if(sig!==v.sig){
      v.sig=sig;v.cargo.clear();
      if(o){
        const rec=o.item,it={g:new THREE.Group(),shape:rec.sh||0,q:rec.q,r:rec.cellarStep?PRODUCT_RECIPES.vodka:undefined,cellarStep:rec.cellarStep};
        setStage(it,rec.st);it.g.scale.setScalar((i===0&&o.mash||i===1&&o.convert)?0.45:rec.st<2?1.5:1.55);
        const part=o.phase==='out'?'out':o.phase==='in'?'in':'work';
        it.g.position.set(part==='in'?-.65:part==='out'?.65:0,1.05,.39);v.cargo.add(it.g);
      }
    }
    v.lamp.material.color.setHex(o?.phase==='work'?0xf0af32:o?.phase==='out'?0x71d68c:0x756b50);
    v.pulse.group.visible=!!(target?.cellar&&target.i===i);
    if(v.pulse.group.visible){
      v.pulse.group.position.set(target.part==='in'?-.65:target.part==='out'?.65:0,1.058,.39);animateAimPulse(v.pulse,performance.now()/1000);
    }
    if(o?.phase==='work'&&v.cargo.children[0])v.cargo.children[0].rotation.y=Math.sin(G.time*3)*.10;
  }
}
