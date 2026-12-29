import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GRID, MACHINES, CASE, BULK_TIERS, bulkTier } from './bulk-production.js';

// Gemensamma modeller för Factory Hall och bulklabbet.
const step=GRID.cell, X=x=>(x-(GRID.cols-1)/2)*step, Z=z=>(z-(GRID.rows-1)/2)*step;
const color=(c,rough=.52,metal=.12)=>{const m=new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal*.65});m.color.convertSRGBToLinear();return m;};
const paint=color(0x677645),dark=color(0x283733),steel=color(0xa6bab8,.42,.55),ivory=color(0xe4d7b4),rubber=color(0x202827,.87),
  yellow=color(0xf1bc47),rust=color(0xa86c37),pot=color(0xb78a52),peeled=color(0xe6ca8b),chip=color(0xf1b83e),bag=color(0xe6aa40),card=color(0xb58959),
  frame=color(0x43504a,.62,.35),trim=color(0x9ca26b),oil=color(0x996c24,.31,.25),clearBlue=color(0x6da9b9,.32,.28),
  floor=color(0x8c9185,.92),wall=color(0x485b50),glass=color(0x3f6977,.26,.23),water=color(0x77cde1,.3,.2);
const boxG=new T.BoxGeometry(1,1,1),cylG=new T.CylinderGeometry(1,1,1,24),ballG=new T.SphereGeometry(1,12,8),rounds=new Map();
const glowing=(c)=>{const m=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.25,roughness:.5});m.color.convertSRGBToLinear();m.emissive.convertSRGBToLinear();return m;};
function mesh(g,geo,mat,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;}
const box=(g,mat,x,y,z,w,h,d)=>mesh(g,boxG,mat,x,y,z,w,h,d);
const cyl=(g,mat,x,y,z,r,h)=>mesh(g,cylG,mat,x,y,z,r,h,r);
const sphere=(g,mat,x,y,z,w,h,d)=>mesh(g,ballG,mat,x,y,z,w,h,d);
function rounded(g,mat,x,y,z,w,h,d,r=.12){const k=[w,h,d,r].join('/');if(!rounds.has(k))rounds.set(k,new RoundedBoxGeometry(w,h,d,2,r));return mesh(g,rounds.get(k),mat,x,y,z);}
export function textSprite(text,opts={}){
  const c=document.createElement('canvas');c.width=512;c.height=144;const ctx=c.getContext('2d');
  ctx.fillStyle=opts.bg||'#e4d7b4';ctx.beginPath();ctx.roundRect(5,5,502,134,18);ctx.fill();
  ctx.strokeStyle=opts.line||'#4b543d';ctx.lineWidth=7;ctx.stroke();ctx.fillStyle=opts.fg||'#27332b';ctx.font='bold 54px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,73,468);
  const texture=new T.CanvasTexture(c);texture.encoding=T.sRGBEncoding;
  const mat=new T.SpriteMaterial({map:texture,depthTest:false,transparent:true});
  const sp=new T.Sprite(mat);sp.scale.set(opts.w||2.45,(opts.w||2.45)*144/512,1);sp.renderOrder=10;return sp;
}
export function crate(g,x,y,z,filled=true,scale=1){
  const a=new T.Group();a.position.set(x,y,z);a.scale.setScalar(scale);g.add(a);
  box(a,card,0,.1,0,1.22,.19,1);
  for(const s of [-1,1]){for(let i=0;i<3;i++){box(a,card,s*.59,.25+i*.18,0,.08,.14,1);box(a,card,0,.25+i*.18,s*.48,1.22,.14,.08);}for(const t of [-1,1])box(a,rust,s*.57,.39,t*.46,.10,.7,.10);}
  if(filled)for(let i=0;i<13;i++){const a0=i*2.399;const rad=.16+.055*(i%5);const h=.56+(i%3)*.10;sphere(a,pot,Math.sin(a0)*rad,h,Math.cos(a0)*rad,.18,.13,.14);}
  return a;
}
function casing(g,w=2.6,d=2.1,h=1.2){
  rounded(g,paint,0,h*.53,0,w,h*.90,d,.15);rounded(g,steel,0,h*.96,0,w+.08,.14,d+.08,.055);
  rounded(g,dark,0,.15,0,w*.85,.24,d*.85,.05);
  for(const s of [-1,1])for(const t of [-1,1])cyl(g,steel,s*(w/2-.16),.1,t*(d/2-.14),.12,.2);
  // Enhetligt chassi: servicepanel, fästen och gul säkerhetslist.
  box(g,frame,-.37,.67,d/2+.028,1.52,.62,.055);
  rounded(g,paint,-.37,.67,d/2+.056,1.41,.54,.035,.025);
  box(g,steel,-.78,.67,d/2+.092,.17,.045,.055);
  for(const s of [-1,1])for(const t of [-1,1])cyl(g,steel,-.37+s*.64,.67+t*.22,d/2+.069,.033,.025).rotation.x=Math.PI/2;
  for(let i=0;i<5;i++)box(g,dark,.78,.28+i*.08,d*.5+.03,.55,.03,.025);
  box(g,yellow,0,h*.88,d/2+.06,w*.92,.05,.05);
  for(const s of [-1,1]){box(g,frame,s*(w/2+.01),.68,0,.052,.90,d*.72);box(g,steel,s*(w/2+.04),.68,0,.03,.73,d*.60);}

}
function dial(g,x,y,z){rounded(g,dark,x,y,z,.48,.42,.10,.04);box(g,glowing(0x5baab0),x,y+.06,z+.06,.32,.13,.02);for(let i=0;i<3;i++)box(g,i===0?yellow:steel,x+(i-1)*.12,y-.09,z+.06,.07,.07,.02);}
function pipe(g,x,y,z,w,h){cyl(g,steel,x,y+h/2,z,w,h);cyl(g,steel,x,y+h,z,w*1.25,.12);}
function tray(g,x,y,z,w,d){
  box(g,steel,x,y,z,w,.06,d);
  for(const s of [-1,1]){box(g,steel,x+s*w/2,y+.06,z,.045,.15,d);box(g,steel,x,y+.06,z+s*d/2,w,.15,.045);}
}
function pieces(g,mat,x,y,z,kind,n=7){
  const objs=[];for(let i=0;i<n;i++){const px=x+(i%3-1)*.23,pz=z+(Math.floor(i/3)-1)*.22;
    const o=kind==='round'?cyl(g,mat,px,y,pz,.14,.045):kind==='bag'?rounded(g,mat,px,y,pz,.18,.30,.095,.03):sphere(g,mat,px,y+(i%2)*.08,pz,.15,.12,.12);objs.push(o);}
  return objs;
}
// Gemensamt gränssnitt, men olika chassi och maskinprofil per generation.
const oldPaint=color(0x95886c,.85,.25), oldMetal=color(0x777e76,.77,.45),
  heavyPaint=color(0x354f48,.58,.4), robotWhite=color(0xcfdad6,.38,.48),
  robotBlack=color(0x243b43,.4,.45), robotBlue=glowing(0x36b9de);
function tierCasing(g,tier){
  if(tier===2){casing(g);return;}
  if(tier===1){
    rounded(g,oldMetal,0,1.10,0,2.52,.19,2.04,.045);
    for(const x of [-1.03,1.03])for(const z of [-.79,.79]){
      box(g,oldPaint,x,.59,z,.19,1.05,.19);
      box(g,frame,x,.10,z,.32,.13,.32);
    }
    for(const z of [-.79,.79])box(g,oldMetal,0,.39,z,2.14,.12,.15);
    box(g,oldPaint,-.62,.75,0,.81,.56,1.39);
    cyl(g,oldMetal,.79,.64,0,.29,.88).rotation.x=Math.PI/2;
    for(let i=0;i<4;i++)cyl(g,frame,.79,.64,-.31+i*.20,.305,.052).rotation.x=Math.PI/2;
    box(g,oldPaint,-.65,.72,.72,.7,.39,.08);
    for(let i=0;i<2;i++)cyl(g,rust,-.79+i*.25,.74,.78,.062,.032).rotation.x=Math.PI/2;
  }else if(tier===3){
    rounded(g,heavyPaint,0,.62,0,2.68,1.12,2.48,.085);
    box(g,steel,0,1.20,0,2.76,.12,2.51);
    for(const x of [-1.08,1.08]){
      box(g,frame,x,.66,1.249,.29,1.0,.085);
      box(g,steel,x,.29,1.28,.30,.15,.085);
    }
    for(let i=0;i<7;i++)box(g,frame,-.58,.29+i*.095,1.254,.55,.045,.045);
    box(g,dark,.45,.67,1.256,.72,.71,.06);
    for(const z of [-1.16,1.16])box(g,yellow,0,1.05,z,2.52,.09,.07);
  }else{
    rounded(g,robotBlack,0,.25,0,2.48,.42,2.16,.11);
    rounded(g,robotWhite,0,.76,0,2.44,.88,2.12,.18);
    rounded(g,robotBlack,0,1.16,0,2.57,.14,2.23,.06);
    rounded(g,robotBlack,0,.69,1.08,1.67,.66,.08,.08);
    for(const x of [-.73,.73])box(g,robotBlue,x,.69,1.13,.055,.48,.028);
    box(g,robotBlue,0,.93,1.13,.93,.055,.028);
    for(const x of [-1.12,1.12])box(g,robotBlack,x,.76,.98,.12,.76,.16);
  }
}
// Mekanisk profil som följer modulens verkliga arbetsdelar. Armarna
// sitter inne i maskinens ram; dockor och portarnas höjd flyttas aldrig.
function tierDetails(g,tier,kind){
  if(tier===1){
    const y=kind==='dispatch'?.5:1.55;
    cyl(g,rust,-1.12,y,-.55,.26,.20).rotation.z=Math.PI/2;
    cyl(g,oldMetal,-1.23,y,-.55,.16,.12).rotation.z=Math.PI/2;
    box(g,oldPaint,-1.15,y-.32,-.55,.18,.54,.38);
  }else if(tier===3){
    const h=kind==='dispatch'?1.72:2.96;
    for(const x of [-1.29,1.29]){
      box(g,heavyPaint,x,h/2,-1.02,.16,h,.16);
      box(g,heavyPaint,x,h/2,1.02,.16,h,.16);
      box(g,steel,x,h,0,.18,.17,2.19);
      box(g,yellow,x,1.5,1.02,.18,.24,.18);
      box(g,frame,x,1.08,0,.17,.13,2.05);
    }
    box(g,heavyPaint,0,h,-1.02,2.72,.17,.17);
  }else if(tier===4){
    const h=kind==='dispatch'?2.15:3.05;
    for(const x of [-1.16,1.16]){
      box(g,robotWhite,x,h/2,-1.08,.22,h,.22);
      box(g,robotBlack,x,h,-.33,.27,.25,1.7);
      box(g,robotBlue,x,h-.14,.42,.13,.07,.19);
      cyl(g,robotBlack,x,h-.32,-.15,.18,.44);
      const hand=new T.Group();hand.position.set(x,h-.41,-.15);g.add(hand);
      const u=Math.sign(x);
      const link=box(hand,robotWhite,-u*.19,-.25,0,.17,.66,.19);link.rotation.z=-u*.6;
      cyl(hand,robotBlack,-u*.37,-.50,0,.135,.21).rotation.x=Math.PI/2;
      box(hand,robotWhite,-u*.48,-.64,0,.15,.34,.15).rotation.z=-u*.5;
      for(const z of [-.105,.105])box(hand,robotBlack,-u*.56,-.84,z,.09,.25,.07);
    }
    box(g,robotWhite,0,h,-1.08,2.55,.24,.24);
  }
}
const names={intake:'INTAKE',wash:'WASH',peel:'PEEL',slice:'SLICE',fry:'FRY',season:'SEASON',pack:'PACK',carton:'CASE',dispatch:'DISPATCH'};
let contactMat;
function contactShadow(g,w=2.95,d=2.45){
  if(!contactMat){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');const grad=ctx.createRadialGradient(32,32,12,32,32,31);grad.addColorStop(0,'rgba(9,17,12,.48)');grad.addColorStop(.7,'rgba(9,17,12,.19)');grad.addColorStop(1,'rgba(9,17,12,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);contactMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});}
  const a=new T.Mesh(new T.PlaneGeometry(w,d),contactMat);a.rotation.x=-Math.PI/2;a.position.y=.025;g.add(a);
}
export function buildNode(n){
  const g=new T.Group();g.userData.nodeId=n.id;g.position.set(X(n.x),0,Z(n.z));g.scale.setScalar(1);const moving=[];contactShadow(g);
  const tier=bulkTier(n.tier);
  let first=g.children.length;
  const base=()=>{tierCasing(g,tier);first=g.children.length;};
  if(n.kind==='intake'){
    base();crate(g,-.65,1.2,-.25,true,.88);const hopper=new T.Group();hopper.position.set(.56,1.48,-.10);hopper.rotation.z=-.4;g.add(hopper);
    box(hopper,steel,0,0,0,1.10,.10,1.36);box(hopper,steel,-.5,.34,0,.10,.7,1.36);for(const q of [-1,1])box(hopper,steel,0,.34,q*.67,1.11,.7,.10);pieces(hopper,pot,0,.22,0,'whole',9);
  } else if(n.kind==='wash'){
    base();
    // Öppet sköljkar, borstvalsar och synligt överliggande vattenrör.
    rounded(g,steel,0,1.43,0,2.38,.50,1.94,.075);box(g,clearBlue,0,1.70,0,2.10,.055,1.67);
    for(const z of [-.50,.50]){
      const axle=new T.Group();axle.position.set(0,1.86,z);g.add(axle);
      cyl(axle,frame,0,0,0,.21,1.95).rotation.z=Math.PI/2;
      for(let j=0;j<8;j++){const a=j*Math.PI/4;box(axle,steel,0,.205*Math.cos(a),.205*Math.sin(a),1.90,.035,.05).rotation.x=a;}
      moving.push([axle,'x',.85]);
    }
    for(const x of [-.92,.92])pipe(g,x,1.6,-.68,.09,1.28);
    box(g,steel,0,2.85,-.68,1.9,.12,.12);
    for(let i=0;i<6;i++)cyl(g,clearBlue,-.77+i*.31,2.76,-.68,.038,.15);
    pieces(g,pot,0,1.81,0,'whole',6);box(g,steel,.86,1.97,.91,.12,.48,.12);dial(g,.86,2.15,1.03);
  } else if(n.kind==='season'){
    base();
    // Lutande roterande kryddtrumma med två doseringsbehållare.
    const cradle=new T.Group();cradle.position.set(0,1.93,-.03);cradle.rotation.z=-.13;g.add(cradle);
    const drum=new T.Group();cradle.add(drum);
    cyl(drum,steel,0,0,0,.80,2.12).rotation.z=Math.PI/2;
    for(const x of [-1.03,1.03])cyl(drum,dark,x,0,0,.85,.14).rotation.z=Math.PI/2;
    for(let j=0;j<8;j++){const a=j*Math.PI/4;box(drum,trim,0,.802*Math.cos(a),.802*Math.sin(a),1.75,.038,.09).rotation.x=a;}
    moving.push([drum,'x',.65]);rounded(g,glass,0,1.90,.80,1.28,.54,.07,.045);
    cyl(g,steel,-.52,2.95,-.14,.42,.55);cyl(g,ivory,-.52,3.27,-.14,.46,.12);
    cyl(g,steel,.48,2.96,-.14,.30,.49);cyl(g,yellow,.48,3.23,-.14,.34,.12);
    tray(g,0,1.2,.92,1.7,.58);pieces(g,chip,0,1.30,1.0,'round',6);
  } else if(n.kind==='peel'){
    base();
    // Lodrät skaltrumma, servicepanel och avfallsrör.
    cyl(g,steel,0,2.02,-.08,.96,1.65);cyl(g,paint,0,2.88,-.08,1.01,.24);
    for(let j=0;j<4;j++)cyl(g,frame,0,1.41+j*.40,-.08,.986,.042);
    box(g,frame,0,2.06,0,1.6,1.17,1.9);rounded(g,dark,0,1.97,1.01,1.59,1.08,.12,.07);rounded(g,glass,0,1.97,1.09,1.45,.94,.06,.04);pieces(g,peeled,0,1.63,1.16,'whole');pipe(g,0,3.0,-.25,.19,.34);box(g,rust,.57,1.25,1.10,.47,.21,.46);
  } else if(n.kind==='slice'){
    base();rounded(g,steel,0,2.04,0,2.12,1.53,1.9,.13);rounded(g,dark,0,1.93,.98,1.56,1.14,.11,.08);
    for(let i=0;i<7;i++){const d=cyl(g,steel,-.61+i*.205,1.98,1.02,.47,.045);d.rotation.z=Math.PI/2;moving.push([d,'x',2]);}
    tray(g,0,1.20,1.04,1.68,.62);pieces(g,peeled,0,1.29,1.04,'round');
    box(g,frame,0,2.88,0,1.75,.25,1.76);box(g,yellow,0,2.80,.96,1.78,.08,.05);
    for(const x of [-.77,.77])box(g,steel,x,1.94,1.1,.10,1.12,.1);
  } else if(n.kind==='fry'){
    base();rounded(g,steel,0,1.4,0,2.4,.36,1.92,.08);box(g,oil,0,1.63,0,2.05,.10,1.62);pieces(g,chip,0,1.77,0,'round',9);
    for(const s of [-1,1])for(const t of [-1,1])box(g,steel,s*1.05,2.07,t*.82,.10,1.02,.10);
    rounded(g,steel,0,2.68,0,2.5,.46,2.0,.13);pipe(g,0,2.9,-.35,.24,.63);box(g,glowing(0xe89c38),0,2.42,.58,1.96,.07,.12);
    for(let x=-.76;x<=.77;x+=.19)box(g,steel,x,1.8,0,.027,.12,1.6);
    for(const z of [-.60,0,.60])box(g,steel,0,1.8,z,1.9,.12,.027);
    for(const x of [-.80,.80]){pipe(g,x,2.88,-.53,.1,.38);box(g,yellow,x,1.91,.92,.19,.09,.04);}
  } else if(n.kind==='pack'){
    base();for(const s of [-1,1])for(const t of [-1,1])box(g,steel,s*.99,1.98,t*.79,.12,1.5,.12);
    rounded(g,steel,0,2.8,0,2.3,.40,1.90,.12);
    cyl(g,steel,0,3.16,0,.42,.56);
    cyl(g,dark,0,2.34,0,.24,.67);
    // Filmrulle, formningsrör och svetsbackar.
    const reel=new T.Group();reel.position.set(.66,2.18,-.56);g.add(reel);cyl(reel,bag,0,0,0,.36,.78).rotation.z=Math.PI/2;
    for(const x of [-.39,.39])cyl(reel,steel,x,0,0,.38,.07).rotation.z=Math.PI/2;
    moving.push([reel,'x',.45]);box(g,steel,0,1.87,.05,.74,.15,.25);box(g,yellow,0,1.78,.22,.71,.075,.05);
    tray(g,0,1.22,.55,2.1,1.18);pieces(g,bag,0,1.45,.70,'bag',7);
  } else if(n.kind==='carton'){
    base();for(const s of [-1,1])for(const t of [-1,1])box(g,steel,s*1.0,1.96,t*.78,.10,1.6,.10);
    box(g,steel,0,2.79,0,2.15,.18,1.85);
    for(const x of [-.9,.9]){box(g,glass,x,2.09,0,.08,1.23,1.77);box(g,yellow,x,1.61,.91,.11,.08,.1);}
    const tape=new T.Group();tape.position.set(0,2.52,.20);g.add(tape);cyl(tape,rust,0,0,0,.22,.14).rotation.z=Math.PI/2;moving.push([tape,'x',.8]);
    for(const s of [-1,1])box(g,steel,s*.72,2.38,0,.17,.62,.17);
    rounded(g,card,0,1.55,0,.91,.68,.77,.035);box(g,rust,0,1.90,0,.10,.04,.77);
    tray(g,0,1.22,1.14,1.6,.65);rounded(g,card,0,1.53,1.15,.70,.57,.53,.03);
  } else{
    for(let i=0;i<4;i++){box(g,card,0,.13,-.70+i*.46,2.5,.12,.27);box(g,rust,-.92+i*.61,.27,0,.28,.18,1.95);}
    for(let i=0;i<8;i++){
      const load=new T.Group();load.name='bulkCase';load.userData.caseIndex=i;g.add(load);
      const x=i%2?.54:-.54,z=i%4<2?-.49:.49,y=i<4?.66:1.36;
      rounded(load,card,x,y,z,.95,.66,.85,.03);box(load,rust,x,y+.35,z,.12,.045,.85);
      load.visible=!n.facing&&i<4;
    }
  }
  if(n.kind!=='dispatch'&&tier!==2){
    const profile=new T.Group();
    for(const part of g.children.slice(first))profile.add(part);
    const scale=tier===1?[.86,.8,.86]:tier===3?[1,1.02,1]:[.86,.78,.86];
    profile.scale.set(...scale);profile.position.y=1.2*(1-scale[1]);g.add(profile);
  }
  tierDetails(g,tier,n.kind);
  if(n.kind!=='dispatch')dial(g,.86,.92,1.1);
  // Standardiserade dockplattor i transportbandets höjd. Valfri sida
  // kan anslutas, så rotation låser inte fabrikens vägval.
  for(let side=0;side<4;side++){
    const dock=new T.Group();dock.rotation.y=side*Math.PI/2;g.add(dock);
    box(dock,steel,0,1.075,1.33,.89,.16,.34);
    box(dock,rubber,0,1.18,1.34,.73,.05,.30);
    if(n.kind==='dispatch'){
      // Lastning på pallens rullbana; inga svävande dockor. Två ben
      // utanför kartongernas lagringsyta.
      for(const x of [-.35,.35])box(dock,frame,x,.53,1.31,.10,1.02,.12);
    }else{
      box(dock,frame,0,.98,1.10,.58,.13,.32);
    }
    for(const x of [-.42,.42])box(dock,yellow,x,1.22,1.33,.06,.10,.34);
  }

  const light=glowing(0x529484);const lamp=cyl(g,light,.98,n.kind==='dispatch'?1.1:1.26,-.77,.12,.19);
  const label=textSprite(BULK_TIERS[tier].label.toUpperCase()+' '+names[n.kind],{w:2.55});label.position.set(0,n.kind==='dispatch'?(tier===4?2.45:2.05):3.56,0);g.add(label);

  const highlight=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(3.35,.045,3.35)),new T.LineBasicMaterial({color:0xffde6b}));highlight.position.y=.045;g.add(highlight);
  return {g,moving,lamp,highlight,light,n};
}
export function beltPoint(path,progress){
  // Godset börjar och slutar vid de fysiska dockorna, inte inne i maskinerna.
  const len=step*(path.length-1),distance=1.44+Math.max(0,Math.min(1,progress))*(len-2*1.44);
  const f=distance/step,i=Math.min(Math.floor(f),path.length-2),p=path[i],q=path[i+1];
  return new T.Vector3(T.MathUtils.lerp(X(p[0]),X(q[0]),f-i),1.25,T.MathUtils.lerp(Z(p[1]),Z(q[1]),f-i));
}
export function makeBelt(e){
  const group=new T.Group();let last=null;const start=e.path[0],end=e.path.at(-1);
  for(let i=0;i<e.path.length-1;i++){
    const a=e.path[i],b=e.path[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=step;
    const offsetStart=i===0?1.40:0,offsetEnd=i===e.path.length-2?1.40:0;
    const len=l-offsetStart-offsetEnd;if(len<=0)continue;
    const x=(X(a[0])+X(b[0]))/2+dx*(offsetStart-offsetEnd)/2,z=(Z(a[1])+Z(b[1]))/2+dz*(offsetStart-offsetEnd)/2;
    const seg=new T.Group();seg.position.set(x,0,z);seg.rotation.y=Math.atan2(-dz,dx);group.add(seg);
    box(seg,steel,0,1.03,0,len,.20,.89);box(seg,rubber,0,1.16,0,len,.07,.73);
    for(const t of [-1,1])box(seg,steel,0,1.23,t*.44,len,.11,.065);
    for(let j=.11;j<len-.040;j+=.29)box(seg,steel,-len/2+j,1.208,0,.07,.027,.69);
    for(const t of [-1,1])box(seg,dark,t*len*.29,.49,0,.10,.94,.66);
    // Gul riktningspil.
    box(seg,yellow,0,1.247,0,.43,.018,.065);
    for(const sign of [-1,1]){const a=box(seg,yellow,.13,1.247,sign*.08,.23,.018,.062);a.rotation.y=sign*.65;}
  }
  // Kontinuerlig kurvplatta vid 90°-skarven.
  for(let i=1;i<e.path.length-1;i++){
    const a=e.path[i-1],p=e.path[i],b=e.path[i+1];
    if(a[0]===b[0]||a[1]===b[1])continue;
    const x=X(p[0]),z=Z(p[1]);box(group,steel,x,1.03,z,.89,.20,.89);
    box(group,rubber,x,1.16,z,.76,.07,.76);
    const dx=b[0]-p[0],dz=b[1]-p[1];const arrow=new T.Group();arrow.position.set(x,0,z);arrow.rotation.y=Math.atan2(-dz,dx);group.add(arrow);
    box(arrow,yellow,0,1.24,0,.35,.024,.07);
    for(const s of [-1,1])box(arrow,yellow,.12,1.24,s*.08,.20,.023,.06).rotation.y=s*.65;
  }
  const ringGeo=new T.RingGeometry(.22,.32,24),ringMat=new T.MeshBasicMaterial({color:0xffd64b,side:T.DoubleSide,transparent:true,opacity:.35});
  for(const [a,b] of [[e.path[0],e.path[1]],[e.path.at(-1),e.path.at(-2)]]){const r=new T.Mesh(ringGeo,ringMat);r.rotation.x=-Math.PI/2;r.position.set(X(a[0])+(b[0]-a[0])*1.44,1.275,Z(a[1])+(b[1]-a[1])*1.44);group.add(r);}
  const cargo=new T.Group();group.add(cargo);
  return {group,cargo,lastCargoKey:null,e};
}
export function disposeGroup(g){g.traverse(o=>{if(o.isSprite){o.material.map?.dispose();o.material.dispose();}else if(o.isLineSegments){o.geometry.dispose();o.material.dispose();}});}
export function animateBulkModel(m,n,s,dt){
  const active=n.job&&n.enabled&&s.running;const c=n.wear>=100?0xf24b3f:active?0x54d490:n.input||n.output?0xeebc4b:0x709a9c;
  m.light.color.setHex(c);m.light.emissive.setHex(c);m.light.emissiveIntensity=active?.65:.12;
  if(active)for(const [o,ax,spd] of m.moving)o.rotation[ax]+=spd*dt;
  if(n.kind==='dispatch')m.g.children.filter(o=>o.name==='bulkCase').forEach(o=>o.visible=n.output/CASE>o.userData.caseIndex);
}
// En standardiserad livsmedelskorg per tolv portioner. Fyllningen
// visar material och relativ lastnivå; varje synlig del är dekor, inte ett spelobjekt.
const crateRim=color(0x447775,.7,.15),crateSlat=color(0x69948a,.72,.10),
  crateFloor=color(0x335850,.82,.10),washedPot=color(0xa9824f,.42,.12),
  rawSlice=color(0xf3dec0,.8,.04),seasonChip=color(0xd99338,.75,.03),
  spiceDust=color(0x9e5429,.78,.02);
function bulkCargoUnit(stage,qty){
  const g=new T.Group();g.userData.portions=qty;g.userData.stage=stage;
  if(stage>=7){
    g.name='bulkCarton';
    rounded(g,card,0,.225,0,.62,.45,.56,.035);
    box(g,rust,0,.456,0,.10,.018,.56);
    box(g,rust,0,.358,.286,.10,.191,.012);
    box(g,ivory,-.15,.22,.286,.16,.12,.012);
    for(let i=0;i<3;i++)box(g,dark,-.15,.19+i*.03,.294,.10,.012,.008);
    return g;
  }
  g.name='bulkFoodCrate';
  // Lådan är strax under bandets 0,73 m breda lastyta, och har en flat botten.
  box(g,crateFloor,0,.034,0,.64,.068,.62);
  for(const x of [-.30,.30])for(const z of [-.29,.29])box(g,crateRim,x,.174,z,.054,.28,.054);
  for(const y of [.10,.19,.28])for(const v of [-1,1]){
    box(g,crateSlat,v*.304,y,0,.035,.057,.59);
    box(g,crateSlat,0,y,v*.295,.61,.057,.035);
  }
  for(const v of [-1,1]){
    box(g,crateRim,v*.303,.323,0,.065,.044,.64);
    box(g,crateRim,0,.323,v*.295,.64,.044,.063);
  }
  const fill=new T.Group();fill.name='bulkFill';g.add(fill);
  const fraction=Math.min(1,Math.max(0,qty/CASE));
  const n=Math.max(1,Math.ceil(fraction*(stage===6?8:9)));
  for(let i=0;i<n;i++){
    const angle=i*2.399963,rad=.195*Math.sqrt((i+.5)/(stage===6?8:9)),x=Math.sin(angle)*rad,z=Math.cos(angle)*rad;
    const top=.085+fraction*.12+(i%3)*.035;
    if(stage===6){
      const o=rounded(fill,bag,x,top+.085,z,.12,.21,.062,.025);o.rotation.set(-.35-(i%3)*.1,angle,.12*Math.sin(angle));
      const mark=box(fill,ivory,x,top+.10,z+.035,.07,.07,.009);mark.rotation.y=angle;
    }else if(stage>=3){
      const mat=stage===3?rawSlice:stage===5?seasonChip:chip;
      const o=cyl(fill,mat,x,top,z,.118,.023);o.scale.x=.12+((i%3)-1)*.012;
      o.rotation.set(.24*Math.sin(angle),angle,.25*Math.cos(angle));
      if(stage===5&&i%2===0)box(fill,spiceDust,x+.02,top+.018,z,.023,.009,.017);
    }else{
      const mat=stage===0?pot:stage===1?washedPot:peeled;
      const o=sphere(fill,mat,x,top,z,.112,.079,.095);o.rotation.y=angle;
    }
  }
  fill.userData.fillFraction=fraction;return g;
}
export function animateBulkBelt(b,e,stage){
  const qty=Number.isFinite(e.cargo)?Math.max(0,e.cargo):0;
  b.cargo.visible=qty>0;
  if(!qty)return;
  // Normalt en enda 12-låda. Äldre sparningar kan redan ha 24 portioner
  // på bandet; representera två separata bärare utan att ändra sparade mängder.
  const key=stage+':'+qty;
  if(b.lastCargoKey!==key){
    b.cargo.clear();
    const count=Math.max(1,Math.min(2,Math.ceil(qty/CASE)));
    for(let i=0;i<count;i++){
      const carrier=bulkCargoUnit(stage,Math.min(CASE,qty-i*CASE));
      if(count>1){carrier.scale.x=.65;carrier.position.x=(i-.5)*.44;}
      b.cargo.add(carrier);
    }
    b.lastCargoKey=key;
  }
  const progress=e.travel>0?Math.max(0,Math.min(1,1-e.remaining/e.travel)):0;
  const p=beltPoint(e.path,progress),a=beltPoint(e.path,Math.max(0,progress-.005)),z=beltPoint(e.path,Math.min(1,progress+.005));
  b.cargo.position.copy(p);
  b.cargo.rotation.y=Math.atan2(a.z-z.z,z.x-a.x);
}
export function createView(canvas,onCell){
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});}
  catch(e){return null;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.4));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.78;
  const scene=new T.Scene();scene.background=new T.Color(0x66796d);
  const camera=new T.OrthographicCamera(-28,28,15,-15,.1,200);
  let angle=.13,zoom=1;
  scene.add(new T.HemisphereLight(0xfff0cc,0x748783,.78));
  const sun=new T.DirectionalLight(0xffecd4,1.20);sun.position.set(-12,33,20);scene.add(sun);
  const fill=new T.DirectionalLight(0xcfe8ff,.35);fill.position.set(18,9,-14);scene.add(fill);
  const hall=new T.Group();scene.add(hall);
  box(hall,floor,0,-.15,0,GRID.cols*step+3,.3,GRID.rows*step+3);
  const wallZ=-GRID.rows*step/2-1.1;box(hall,wall,0,2.05,wallZ,GRID.cols*step+2,4.1,.20);
  for(let x=-24;x<=24;x+=6){box(hall,dark,x,2.1,wallZ+.22,.22,4.2,.26);box(hall,glass,x+2.6,2.76,wallZ+.15,4.8,1.85,.12);for(let j=0;j<3;j++)box(hall,steel,x+1.4+j*1.2,2.76,wallZ+.24,.055,1.85,.07);}
  box(hall,dark,0,4.2,wallZ,GRID.cols*step+2,.28,.27);
  const gridMat=new T.LineBasicMaterial({color:0x758578,transparent:true,opacity:.43});
  const vertices=[];for(let i=0;i<=GRID.cols;i++)vertices.push(X(i)-step/2,.014,Z(0)-step/2,X(i)-step/2,.014,Z(GRID.rows-1)+step/2);
  for(let i=0;i<=GRID.rows;i++)vertices.push(X(0)-step/2,.014,Z(i)-step/2,X(GRID.cols-1)+step/2,.014,Z(i)-step/2);
  const gridG=new T.BufferGeometry();gridG.setAttribute('position',new T.Float32BufferAttribute(vertices,3));hall.add(new T.LineSegments(gridG,gridMat));
  // Golvets säkerhetslinjer och skala.
  for(const s of [-1,1])box(hall,yellow,0,.018,s*(GRID.rows*step/2+.35),GRID.cols*step,.018,.12);
  const worker=new T.Group();worker.position.set(X(0)+1.2,0,Z(3)+.3);scene.add(worker);
  for(const s of [-1,1]){box(worker,dark,s*.12,.34,0,.18,.68,.20);box(worker,rubber,s*.12,.07,.05,.20,.12,.34);}
  rounded(worker,paint,0,.92,0,.49,.61,.29,.07);sphere(worker,card,0,1.36,0,.17,.20,.16);sphere(worker,yellow,0,1.51,0,.205,.12,.20);box(worker,yellow,0,1.44,.05,.42,.045,.47);
  for(const s of [-1,1]){const arm=box(worker,card,s*.31,.91,0,.13,.48,.15);arm.rotation.z=s*.16;}
  const models=new Map(),belts=new Map(),root=new T.Group();scene.add(root);
  let version=-1, state=null, selected=null, alive=true, rw=0,rh=0;
  function fit(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return false;
    if(w!==rw||h!==rh){rw=w;rh=h;renderer.setSize(w,h,false);}
    const aspect=w/h,half=Math.max(13,28.5/aspect)/zoom;
    camera.top=half;camera.bottom=-half;camera.left=-half*aspect;camera.right=half*aspect;camera.updateProjectionMatrix();return true;
  }
  function position(){camera.position.set(Math.sin(angle)*46,43,Math.cos(angle)*46);camera.lookAt(0,1.0,0);}
  position();
  function rebuild(s){
    for(const m of models.values()){root.remove(m.g);disposeGroup(m.g);}models.clear();for(const b of belts.values())root.remove(b.group);belts.clear();
    for(const n of s.nodes){const m=buildNode(n);m.g.rotation.y=(n.facing||0)*Math.PI/2;models.set(n.id,m);root.add(m.g);}
    for(const e of s.edges){const b=makeBelt(e);belts.set(e.id,b);root.add(b.group);}version=s.version;
  }
  const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3();
  const click=(ev)=>{
    if(!state)return;
    const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((ev.clientX-r.left)/r.width*2-1,-((ev.clientY-r.top)/r.height)*2+1),camera);
    const hits=ray.intersectObjects([...models.values()].map(m=>m.g),true);
    if(hits.length){for(let o=hits[0].object;o;o=o.parent){if(o.userData.nodeId){const n=state.nodes.find(n=>n.id===o.userData.nodeId);if(n){onCell(n.x,n.z);return;}}}}
    if(ray.ray.intersectPlane(plane,point)){const x=Math.round(point.x/step+(GRID.cols-1)/2),z=Math.round(point.z/step+(GRID.rows-1)/2);if(x>=0&&x<GRID.cols&&z>=0&&z<GRID.rows)onCell(x,z);}
  };
  canvas.addEventListener('click',click);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();alive=false;canvas.dispatchEvent(new CustomEvent('bulk-lost'));});
  return {rotate(d){angle+=d*.24;position();},zoom(d){zoom=Math.max(.65,Math.min(1.7,zoom*d));},reset(){angle=.13;zoom=1;position();},
    render(s,selection,dt){if(!alive)return;state=s;selected=selection;if(version!==s.version)rebuild(s);if(!fit())return;
      for(const n of s.nodes){const m=models.get(n.id);m.highlight.visible=n.id===selected;
        const active=n.job&&n.enabled&&s.running;const c=n.wear>=100?0xf24b3f:active?0x54d490:n.input||n.output?0xeebc4b:0x709a9c;
        m.light.color.setHex(c);m.light.emissive.setHex(c);m.light.emissiveIntensity=active?.65:.12;
        if(active)for(const [o,ax,spd] of m.moving)o.rotation[ax]+=spd*dt*s.speed;
        if(n.kind==='dispatch')m.g.children.filter(o=>o.name==='bulkCase').forEach(o=>o.visible=n.output/CASE>o.userData.caseIndex);
      }
      for(const e of s.edges){const b=belts.get(e.id),stage=MACHINES[s.nodes.find(n=>n.id===e.from).kind].stage;
        animateBulkBelt(b,e,stage);
      }
      renderer.render(scene,camera);
    }};
}
