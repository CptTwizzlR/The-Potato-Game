// Maskinernas gemensamma formspråk. Smak, slitage och produktion ägs fortfarande av respektive station.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { M, mesh, cyl, mat } from './engine.js';
import { robot } from './peeler-machines.js';
import { potato, skinFor, flesh } from './potato.js';
import { bagMesh } from './bags.js';
import { productOf, PRODUCT_RECIPES } from './products.js';
import { productMesh } from './productfx.js';
import { FLAVORS, RECIPES, TIERS } from './config.js';
import { lineRecipe } from './recipes.js';

const paint=(color,options)=>{const a=M(color,options);a.color.convertSRGBToLinear();return a;};
const steel=paint(0xa6ada4,{metalness:.61,roughness:.43});
const dark=paint(0x364146,{metalness:.35,roughness:.6});
const blue=paint(0x3a6e89,{metalness:.31,roughness:.58});
const olive=paint(0x647344,{metalness:.30,roughness:.43});
const ivory=paint(0xe4ddc6,{metalness:.16,roughness:.37});
const rubber=paint(0x151f21,{roughness:.84});
const rust=paint(0x996c49,{metalness:.15,roughness:.85});
const amber=paint(0xeea532,{metalness:.22,roughness:.5});
const teal=paint(0x517f74,{metalness:.28,roughness:.43});
const mint=M(0x68d4bf,{emissive:0x208778,emissiveIntensity:.8});
const glass=M(0xa6cbd3,{opacity:.20,transparent:true,depthWrite:false,roughness:.16,metalness:.16});
const tomato=paint(0xa9513d,{roughness:.73});
const brine=paint(0x43888e,{metalness:.35,roughness:.27});
const enamel=[null,blue,olive,dark,ivory];
const cube=new T.BoxGeometry(1,1,1), disk=new T.CylinderGeometry(1,1,1,20);
const rounds=new Map(), caps=new Map();
const pt=(x,y,z)=>new T.Vector3(x,y,z);
const p=(g,m,x,y,z,w,h,d)=>{const a=mesh(cube,m,x,y,z,g);a.scale.set(w,h,d);return a;};
const c=(g,m,x,y,z,r,h)=>{const a=mesh(disk,m,x,y,z,g);a.scale.set(r,h,r);return a;};
const hopperGeometry=new T.CylinderGeometry(.61,.24,.53,4);
function rounded(g,m,x,y,z,w,h,d,r=.12){
  const key=[w,h,d,r].join('/');
  if(!rounds.has(key))rounds.set(key,new RoundedBoxGeometry(w,h,d,2,r));
  return mesh(rounds.get(key),m,x,y,z,g);
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const mix=(a,b,t)=>a.clone().lerp(b,smooth(t));
const group=(root,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);root.add(g);return g;};
function window(g,x,y,z,w,h){
  const a=p(g,glass,x,y,z,w,h,.018);a.castShadow=false;return a;
}
function toggle(g,x,y,z){
  p(g,dark,x,y,z,.22,.21,.045);
  p(g,tomato,x,y+.015,z+.059,.071,.139,.05).rotation.z=-.42;
  for(const s of [-1,1])p(g,steel,x+s*.084,y-.072,z+.027,.019,.02,.018);
}
function display(g,x,y,z,w=.44){
  rounded(g,ivory,x,y,z,w+.14,.26,.067,.028);
  rounded(g,rubber,x,y,z+.04,w,.14,.026,.015);
  p(g,mint,x-w*.27,y,z+.056,w*.29,.024,.009);
  for(const i of [1,2,3])p(g,steel,x+w*(.05+i*.10),y-.016,z+.056,.018,.055-.009*i,.009);
}
function stripe(g,w,y,z){
  p(g,rubber,0,y,z,w,.16,.03);
  for(let i=1;i<Math.floor(w/.108);i++){
    p(g,amber,-w/2+i*.108,y,z+.019,.047,.145,.02).rotation.z=-.35;
  }
}
function tray(g,m,x,y,z,w,d,rim=.08){
  const a=group(g,x,y,z);
  p(a,m,0,0,0,w,.059,d);
  for(const s of [-1,1]){
    p(a,m,s*(w/2-.022),rim*.45,0,.044,rim,d);
    p(a,m,0,rim*.45,s*(d/2-.020),w-.07,rim,.04);
  }
  return a;
}
function motor(g,s,x,y,z){
  const a=group(g,x,y,z);
  c(a,steel,0,0,0,.19,.32).rotation.x=Math.PI/2;
  for(let j=0;j<7;j++)p(a,dark,0,.14,-.111+j*.035,.28,.09,.014);
  const rotor=group(a,0,0,.17);
  c(rotor,rubber,0,0,0,.126,.055).rotation.x=Math.PI/2;
  p(rotor,amber,.047,0,.031,.087,.038,.034);
  s.sp.push([rotor,'z',6]);
}
function base(g,s,t,w,d,y){
  const body=enamel[t], z=-.12;
  if(t===1){
    for(const x of [-w*.43,w*.43])for(const q of [-d*.41,d*.41]){
      p(g,blue,x,y/2,q+z,.138,y,.138);
      p(g,steel,x,.056,q+z,.24,.105,.23);
      for(let k=0;k<4;k++){
        p(g,rust,x+.027+(k%2)*.012,.21+k*.17+Math.abs(q)*.16,q+z+.074,.046-k*.006,.022,.008);
      }
    }
    for(const q of [-d*.41,d*.41]){
      p(g,blue,0,y-.07,q+z,w,.134,.15);
      p(g,blue,0,.26,q+z,w,.105,.12);
      for(const x of [-w*.423,w*.423])p(g,steel,x,y-.07,q+z+.082,.068,.052,.018);
    }
    for(const x of [-w*.43,w*.43])p(g,blue,x,y-.07,z,.14,.13,d);
    motor(g,s,-w*.16,.41,z+d*.22);
    toggle(g,w*.38,y-.23,z+d*.39+.095);
  }else if(t===2){
    rounded(g,olive,0,y*.52,z,w,y*.91,d,.19);
    rounded(g,rubber,0,.12,z,w*.84,.20,d*.82,.073);
    display(g,-w*.22,y*.70,z+d/2+.011,.31);
    for(let i=0;i<5;i++)p(g,dark,w*.34-i*.060,y*.41,z+d/2+.006,.032,.17,.011);
  }else if(t===3){
    p(g,dark,0,y*.49,z,w,y*.91,d);
    p(g,steel,0,y-.10,z,w+.047,.14,d+.047);
    p(g,steel,0,.105,z,w+.047,.15,d+.047);
    for(const x of [-w*.465,w*.465])p(g,steel,x,y*.5,z+d*.505,.095,y*.85,.078);
    for(let i=0;i<5;i++)p(g,rubber,-w*.24,y*.39+i*.054,z+d*.505,w*.32,.025,.018);
    stripe(g,Math.min(.76,w*.39),y*.68,z+d*.51+.019);
  }else{
    rounded(g,dark,0,y*.52,z,w,y*.95,d,.105);
    rounded(g,ivory,0,y*.83,z,w+.03,.30,d+.03,.118);
    rounded(g,mint,0,y*.825,z+d*.506,.53,.051,.035,.02);
    for(const x of [-w*.40,w*.40])rounded(g,dark,x,y*.32,z+d*.504,.188,.181,.044,.036);
  }
  const front=z+d/2+.095;
  return [w*.23,Math.min(.58,y*.53),front,t===1?.60:.68,t===1?blue:t===2?olive:t===3?steel:ivory];
}
function header(g,t,w,h,y,z,d){
  if(t===1){
    p(g,blue,0,y,z,w,.13,d);
    for(const x of [-w*.43,w*.43])p(g,blue,x,y-h*.33,z,.14,h*.70,d*.76);
  }else if(t===2){
    rounded(g,olive,0,y,z-d*.11,w,h,d*.80,.16);
    rounded(g,ivory,0,y+.045,z+d*.29,w*.78,h*.72,.085,.029);
  }else if(t===3){
    p(g,steel,0,y+h*.39,z,w,h*.23,d);
    p(g,dark,0,y,z-d*.43,w,h,.095);
    for(const x of [-w*.47,w*.47])p(g,steel,x,y,z,.12,h,d);
    window(g,0,y,z+d*.484,w-.20,h*.86);
  }else{
    rounded(g,ivory,0,y+h*.33,z,w,h*.40,d,.105);
    for(const x of [-w*.43,w*.43])rounded(g,ivory,x,y,z,.18,h,d,.06);
    p(g,mint,0,y+h*.34,z+d*.507,w*.45,.036,.017);
  }
}
function funnel(g,m,x,y,z,scale=1){
  const f=mesh(hopperGeometry,m,x,y,z,g); f.scale.set(scale,scale,scale);f.rotation.y=Math.PI/4;
  const lip=tray(g,steel,x,y+.265*scale,z,.89*scale,.89*scale,.088);
  p(lip,rubber,0,.036,0,.69*scale,.013,.69*scale);
}
function rollBed(g,s,y,z,w,n,spacing=.17){
  for(let k=0;k<n;k++){
    const a=group(g,0,y,z+(k-(n-1)/2)*spacing);
    c(a,k%3===0?dark:steel,0,0,0,.049,w).rotation.z=Math.PI/2;
    p(a,rubber,0,.046,0,w*.93,.017,.024);
    s.sp.push([a,'x',k%2?7:-7]);
  }
}
function loadArea(g,x,y,z,w,d){return tray(g,steel,x,y,z,w,d,.065);}
function barrel(g,s,x,y,z,r,d,t){
  const b=group(g,x,y,z);
  b.rotation.x=-.26; // framkanten sänks mot utbrickan
  const dr=group(b);
  const key=[r,d].join('/');
  if(!caps.has(key))caps.set(key,new T.LatheGeometry([
    new T.Vector2(0,-d/2),new T.Vector2(r*.96,-d/2),new T.Vector2(r,-d*.36),
    new T.Vector2(r,d/2),new T.Vector2(r*.84,d/2),new T.Vector2(r*.84,-d*.37),
    new T.Vector2(0,-d*.37)
  ],32));
  const shell=mesh(caps.get(key),steel,0,0,0,dr);shell.rotation.x=Math.PI/2;
  for(let i=0;i<7;i++){
    const theta=i*Math.PI*2/7;
    p(dr,i%2?enamel[t]:steel,Math.cos(theta)*r*.82,Math.sin(theta)*r*.82,0,.085,.066,d*.8).rotation.z=theta;
  }
  s.sp.push([dr,'z',-2.7]);return b;
}
const chipGeom=new T.CylinderGeometry(.11,.132,.022,10);
const rawChip=M(0xefdb9f,{roughness:.69}), golden=M(0xd89a38,{roughness:.58});
function chips(g,m){
  for(let k=0;k<8;k++){
    const o=mesh(chipGeom,m,((k*7)%9-4)*.042,.030+(k%4)*.022,((k*11)%8-4)*.039,g);
    o.rotation.set(.16*(k%5),.39*k,(k%3-1)*.18);
  }
}
function stageProp(g,s,stage,fallback){
  const result=group(g);
  const r=PRODUCT_RECIPES[productOf(s.line.i)];
  if(r)productMesh({g:result,r},stage);else fallback(result);
  return result;
}
function potatoProp(g,peeled){return mesh(potato(0).whole,peeled?flesh:skinFor(),0,0,0,g);}
function potatoPass(goods,item,peeled){
  goods.geometry=potato(item?.shape||0).whole;
  goods.material=peeled?flesh:skinFor(item?.r?.variety);
}
function cart(g){
  rounded(g,mat.wood,0,.04,0,.52,.33,.41,.035);
  p(g,ivory,0,.044,.213,.23,.102,.016);
  p(g,steel,0,.209,0,.098,.013,.403);
}
function basket(g){
  const b=group(g);
  tray(b,steel,0,-.045,0,.91,.65,.08);
  for(const f of [-1,1]){
    for(let k=0;k<11;k++)p(b,steel,(k-5)*.084,.11,f*.31,.018,.29,.020);
    for(let k=0;k<7;k++)p(b,steel,f*.44,.11,(k-3)*.10,.020,.29,.018);
    p(b,steel,0,.252,f*.31,.91,.038,.035);
    p(b,steel,f*.44,.252,0,.035,.038,.62);
    p(b,steel,f*.54,.299,0,.20,.034,.054);
    rounded(b,rubber,f*.61,.32,0,.135,.064,.136,.021);
  }
  return b;
}
function twin(g,m,w,y,z){
  return [-1,1].map(side=>robot(g,side,{base:pt(side*w,y,z),housing:ivory,arms:m}));
}
// En vara rör sig från input till arbetsdel och vidare till output. Visningen kopierar aldrig lagersaldot.
function transfer(g,arms,a,b,inGate,outGate,input,out,{inputPose=null,outputPose=null,spread=1,through=false}={}){
  const [lhs,rhs]=arms || [];
  const restA=a.clone().lerp(inGate,.55).add(pt(0,.35,.17));
  const restB=b.clone().lerp(outGate,.55).add(pt(0,.35,.17));
  const raise=pt(0,.49,.21);
  const route=(start,end,t)=>t<.5?mix(start,start.clone().lerp(end,.5).add(raise),t*2):mix(start.clone().lerp(end,.5).add(raise),end,2*t-1);
  lhs?.pose(restA);rhs?.pose(restB);input.visible=false;out.visible=false;
  let last=-1, prev;
  return (t,item,force=false)=>{
    if(!force&&last===t&&prev===item)return;
    const drop=b;last=t;prev=item;
    input.visible=!!item&&t<(through?.66:.44);out.visible=!!item&&t>=.66;
    if(!item){lhs?.pose(restA);rhs?.pose(restB);return;}
    inputPose?.(input,item);outputPose?.(out,item);
    if(t<.12){input.position.copy(a);lhs?.pose(mix(restA,a,t/.12),smooth(t/.12),spread);}
    else if(t<.39){
      const point=route(a,inGate,(t-.12)/.27);
      input.position.copy(lhs?lhs.pose(point,1,spread):mix(a,inGate,(t-.12)/.27));
    }else{
      input.position.copy(through?mix(inGate,outGate,(t-.39)/.27):inGate);lhs?.pose(mix(inGate,restA,(t-.39)/.21));
    }
    if(t<.51)rhs?.pose(restB);
    else if(t<.66)rhs?.pose(mix(restB,outGate,(t-.51)/.15),smooth((t-.55)/.11),spread);
    else if(t<.94){
      const point=route(outGate,drop,(t-.66)/.28);
      out.position.copy(rhs?rhs.pose(point,1,spread):mix(outGate,drop,(t-.66)/.28));
    }else{out.position.copy(drop);rhs?.pose(mix(drop,restB,(t-.94)/.06),1-smooth((t-.94)/.035),spread);}
  };
}

// Fyra generationer av den ordinarie automatiska tvättmaskinen.
// Flumens överlämningspunkter och robotarnas verkliga banor är desamma.
const washWater=paint(0x64a8b7,{metalness:.10,roughness:.22,transparent:true,opacity:.68,depthWrite:false});
const washJets=paint(0xa6d7dc,{metalness:.04,roughness:.25,transparent:true,opacity:.50,depthWrite:false});
const washBristle=paint(0xc3ac78,{metalness:.05,roughness:.84});
const washSight=M(0xc7dbe0,{opacity:.13,transparent:true,depthWrite:false,roughness:.12,metalness:.06,side:T.DoubleSide});
const sensorLens=M(0x73d9e3,{opacity:.5,transparent:true,depthWrite:false,emissive:0x237a82,emissiveIntensity:.35});
function inspectionRollers(g,s,t,y,w){
  // Synliga borstvalsar. Återanvänd samma rotationsobjekt som tidigare;
  // rotorn bär borstprofilen så den faktiskt följer arbetsanimationen.
  for(let k=0;k<5;k++){
    const a=group(g,0,y+.15,-.28+(k-2)*.17);
    c(a,k%3===0?dark:steel,0,0,0,.048,w*.78).rotation.z=Math.PI/2;
    const brush=k===1||k===3;
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3;
      const rib=p(a,brush?washBristle:rubber,0,.049*Math.cos(angle),.049*Math.sin(angle),w*.75,brush?.024:.013,brush?.019:.015);
      rib.rotation.x=angle;
    }
    s.sp.push([a,'x',k%2?7:-7]);
  }
}
function inspectionCanopy(g,t,w,y){
  // Väderskydd sitter över och bakom flödet. Framsidan hålls öppen
  // under skyddsglaset för samma material-/robotbana på alla nivåer.
  const z=-.30;
  if(t===1){
    // Gammal öppen blå ram med framdragna ledningar och synliga drivdelar.
    for(const x of [-w*.42,w*.42]){
      p(g,blue,x,y+.34,z-.29,.095,.64,.105);
      p(g,rust,x,y+.12,z+.09,.07,.07,.035);
      c(g,steel,x,y+.15,z+.33,.07,.058).rotation.z=Math.PI/2;
    }
    p(g,blue,0,y+.69,z-.29,w*.89,.11,.14);
    p(g,steel,-w*.31,y+.31,z-.32,.17,.09,.13);
    for(const x of [-w*.42,w*.42])p(g,rubber,x,y+.04,z+.05,.035,.15,.65);
  }else if(t===2){
    // Låg ren kåpa, öppet under den för synliga borstar och råvarans väg.
    rounded(g,olive,0,y+.68,z-.13,w*.96,.235,.71,.095);
    for(const x of [-w*.43,w*.43]){
      rounded(g,olive,x,y+.42,z-.12,.17,.49,.73,.055);
      p(g,ivory,x,y+.63,z+.21,.13,.14,.025);
    }
    rounded(g,ivory,0,y+.64,z+.24,w*.77,.11,.075,.025);
    const pane=p(g,washSight,0,y+.46,z+.21,w*.69,.21,.018);pane.castShadow=false;
    for(const x of [-w*.39,w*.39])p(g,dark,x,y+.46,z+.221,.045,.24,.055);
  }else if(t===3){
    // Rostfritt förstärkt stål med genomsiktlig inspektionsfront och fri
    // underkant, över in- och utmatningen. Inga nya kollisioner eller portar.
    p(g,dark,0,y+.39,z-.43,w*.91,.65,.105);
    rounded(g,steel,0,y+.74,z-.035,w*.97,.18,.91,.055);
    for(const x of [-w*.445,w*.445]){
      p(g,steel,x,y+.33,z-.03,.15,.66,.91);
      rounded(g,dark,x,y+.32,z+.445,.21,.70,.09,.037);
      p(g,amber,x,y+.18,z+.499,.18,.14,.026);
      p(g,steel,x,y+.70,z+.49,.18,.11,.055);
    }
    p(g,dark,0,y+.61,z+.465,w*.84,.073,.06);
    p(g,dark,0,y+.28,z+.465,w*.84,.065,.06);
    const pane=p(g,washSight,0,y+.445,z+.455,w*.81,.27,.019);pane.castShadow=false;
    for(const x of [-w*.38,w*.38])for(const yy of [y+.28,y+.61])
      c(g,steel,x,yy,z+.506,.019,.016).rotation.x=Math.PI/2;
    for(const x of [-w*.25,w*.25])p(g,ivory,x,y+.67,z+.32,w*.23,.025,.04);
  }else{
    // Fristående ivory/teal-ram så båda befintliga robotgriparna kan nå
    // flumen. Sensorlinserna är endast dekor, aldrig en sorteringsregel.
    rounded(g,ivory,0,y+.71,z-.12,w*.98,.22,.68,.09);
    rounded(g,teal,0,y+.69,z+.18,w*.84,.105,.17,.04);
    p(g,mint,0,y+.70,z+.275,w*.47,.035,.016);
    for(const x of [-w*.43,w*.43]){
      rounded(g,ivory,x,y+.36,z-.19,.20,.63,.36,.065);
      p(g,teal,x,y+.39,z+.015,.13,.38,.07);
      const pod=rounded(g,dark,x*.68,y+.60,z+.06,.22,.15,.25,.04);
      const cover=p(g,sensorLens,x*.68,y+.58,z+.201,.13,.075,.022);cover.castShadow=false;
      const view=p(g,washSight,x*.96,y+.37,z+.018,.10,.34,.43);view.castShadow=false;
    }
  }
}
function inspection(g,s,t){
  const w=t===3?2.98:t===1?2.39:2.62, h=.92, d=1.49;
  const hatch=base(g,s,t,w,d,h), y=1.28;
  tray(g,t===1?brine:steel,0,y,-.29,w*.87,.87,.19);
  const surface=p(g,washWater,0,y+.051,-.29,w*.82,.006,.79);surface.castShadow=false;
  for(const x of [-w*.34,w*.34]){
    p(g,enamel[t],x,(h+y)/2,-.37,.19,y-h+.045,.43);
    p(g,steel,x,y-.12,-.29,.34,.075,.69);
  }
  inspectionRollers(g,s,t,y,w);
  inspectionCanopy(g,t,w,y);
  for(const x of [-w*.36,w*.36]) c(g,steel,x,y+.52,-.47,.045,.58);
  const tube=c(g,steel,0,y+.77,-.44,.061,w*.73);tube.rotation.z=Math.PI/2;
  const jets=[];
  for(let k=-2;k<=2;k++){
    c(g,brine,k*.30,y+.69,-.44,.038,.115);
    // Tunna vattenlinjer, bakom den öppna transportbanan.
    const jet=c(g,washJets,k*.30,y+.41,-.44,.009,.40);jet.castShadow=false;jet.visible=!!s.preview;jets.push(jet);
  }
  tray(g,olive,.99,.89,.54,.63,.52,.16);
  p(g,ivory,.99,.97,.81,.19,.03,.021);
  loadArea(g,-1.23,.91,.55,.49,.56);
  const raw=potatoProp(g,false), good=potatoProp(g,false);
  const arms=t===4?twin(g,teal,1.12,1.37,.35):null;
  const move=transfer(g,arms,pt(-1.23,1.03,.56),pt(-.63,1.52,-.12),pt(.48,1.49,.03),pt(.99,1.02,.52),raw,good,{
    inputPose: (o,i)=>potatoPass(o,i,false),outputPose:(o,i)=>potatoPass(o,i,false),through:true
  });
  s.familyAct=(progress,item,force)=>{for(const jet of jets)jet.visible=!!item||!!s.preview;move(progress,item,force);};
  return hatch;
}
// Fyra generationer av ordinarie skivverk. Samma skärrotor,
// matning, utkast och robotbanor som stationens befintliga funktion.
const bladeFace=paint(0xc8d1d2,{metalness:.85,roughness:.26});
const bladeHub=paint(0x536163,{metalness:.76,roughness:.36});
function sliceFrame(g,t,w){
  if(t===1){
    // Gammalt öppet stativ, drivremskydd och synlig rund skärkammare.
    for(const x of [-w*.40,w*.40]){
      p(g,blue,x,1.52,-.47,.16,.91,.35);
      p(g,rust,x,1.44,-.275,.09,.075,.016);
      p(g,steel,x,1.17,-.28,.27,.12,.19);
    }
    p(g,blue,0,2.28,-.48,w*.91,.15,.28);
    p(g,blue,-w*.31,1.72,-.29,.21,.76,.17);
    for(let i=0;i<5;i++)p(g,steel,-w*.31,1.47+i*.09,-.196,.13,.024,.016);
  }else if(t===2){
    // Rundad helkåpa med kontrasterande front och enkel manöverpanel.
    rounded(g,olive,0,1.83,-.35,w*.94,1.05,.88,.15);
    rounded(g,ivory,0,1.86,.125,w*.80,.91,.12,.10);
    display(g,w*.31,2.29,.235,.25);
    for(const x of [-w*.39,w*.39])p(g,dark,x,1.37,.185,.092,.17,.034);
  }else if(t===3){
    // Dubbla skärkanaler innanför en förstärkt inspektionsfront.
    p(g,dark,0,1.76,-.38,w*.91,1.04,.80);
    for(const x of [-w*.45,w*.45]){
      p(g,steel,x,1.80,-.13,.14,1.11,1.01);
      p(g,amber,x,1.51,.396,.13,.16,.038);
      for(const y of [1.32,2.24])p(g,bladeFace,x,y,.412,.10,.045,.02);
    }
    p(g,steel,0,2.29,-.12,w*.96,.17,1.02);
    p(g,steel,0,1.31,-.12,w*.96,.14,1.02);
    p(g,steel,0,1.80,.420,.12,.89,.075);
    display(g,w*.27,2.29,.425,.30);
  }else{
    // Fristående futuristisk dubbel skärmodul, fritt utrymme för armarna.
    rounded(g,ivory,0,2.28,-.28,w*.95,.25,.77,.10);
    rounded(g,teal,0,2.26,.125,w*.82,.13,.12,.055);
    p(g,mint,0,2.263,.198,w*.57,.035,.014);
    for(const x of [-w*.42,w*.42]){
      rounded(g,ivory,x,1.80,-.36,.21,.94,.52,.065);
      p(g,teal,x,1.76,-.076,.12,.70,.074);
      rounded(g,dark,x*.61,2.25,.25,.22,.14,.24,.035);
      const lens=p(g,sensorLens,x*.61,2.25,.374,.12,.07,.018);lens.castShadow=false;
    }
  }
}
function sliceChannel(g,s,t,x,two){
  const outer=two?.445:.57, radius=two?.357:.468;
  const shroud=c(g,t===1?blue:t===2?olive:t===3?steel:ivory,x,1.85,.13,outer,.44);
  shroud.rotation.x=Math.PI/2;
  const liner=c(g,rubber,x,1.85,.355,outer*.91,.10);liner.rotation.x=Math.PI/2;
  const rotor=group(g,x,1.85,.395);
  c(rotor,steel,0,0,0,radius,.069).rotation.x=Math.PI/2;
  c(rotor,bladeHub,0,0,.026,radius*.92,.012).rotation.x=Math.PI/2;
  // Ett verkligt synligt knivhjul, med skäreggar och radiella öppningar
  // i stället för en platt bild. Hjulet följer exakt den äldre rotorn.
  for(let k=0;k<4;k++){
    const theta=k*Math.PI/2+.24;
    const blade=group(rotor,0,0,.045);blade.rotation.z=theta;
    p(blade,rubber,0,radius*.47,0,radius*.25,radius*.76,.012);
    p(blade,bladeFace,-radius*.10,radius*.49,.017,radius*.12,radius*.80,.028);
    p(blade,steel,-radius*.17,radius*.49,.028,.022,radius*.78,.018);
  }
  c(rotor,steel,0,0,.064,radius*.22,.08).rotation.x=Math.PI/2;
  for(let i=0;i<4;i++){
    const th=i*Math.PI/2;
    c(g,bladeFace,x+Math.cos(th)*outer*.88,1.85+Math.sin(th)*outer*.88,.472,.027,.023).rotation.x=Math.PI/2;
  }
  s.sp.push([rotor,'z',x<0?-9:9]);
  const sight=p(g,washSight,x,1.85,.498,two?.73:.86,two?.66:.78,.013);sight.castShadow=false;
  // Synlig råvara i skärfickan under den befintliga dolda arbetsfasen.
  // Endast renderobjekt, aldrig nya spelvaror eller lagerposter.
  const cut=stageProp(g,s,2,o=>chips(o,rawChip));
  cut.position.set(x,1.85-radius*.73,.481);
  cut.userData.restY=cut.position.y;cut.scale.setScalar(two?.60:.76);cut.visible=false;
  return cut;
}
function slicer(g,s,t){
  const w=t===1?1.69:t===3?2.48:2.08,d=t===1?1.39:1.55;
  const hatch=base(g,s,t,w,d,1.09);
  const body=enamel[t], two=t>=3;
  sliceFrame(g,t,w);
  const cuts=two?[sliceChannel(g,s,t,-.45,two),sliceChannel(g,s,t,.45,two)]:[sliceChannel(g,s,t,0,two)];
  funnel(g,t===1?blue:t===2?steel:body,-.43,2.61,-.35,t===1?.83:t===3?1.20:1);
  p(g,t===1?blue:steel,-.43,2.38,-.35,.31,.26,.30);
  // Samma in-/utmatningspunkter och utkastbricka; förstärk synligt
  // materialflöde med en kort ränna under varje skärhuvud.
  for(const x of two?[-.45,.45]:[0]){
    const slide=p(g,steel,x,1.45,.36,two?.48:.64,.046,.33);slide.rotation.x=.24;
    for(const side of [-1,1])p(g,steel,x+side*(two?.23:.31),1.49,.36,.038,.090,.33).rotation.x=.24;
  }
  loadArea(g,-1.16,.90,.48,.54,.59);
  loadArea(g,.89,.93,.58,.67,.67);
  const exit=loadArea(g,.36,1.34,.40,.55,.58);exit.rotation.x=-.25;
  const raw=potatoProp(g,true), out=stageProp(g,s,2,o=>chips(o,rawChip));
  const arms=t===4?twin(g,teal,1.08,1.46,.36):null;
  const sides={inputPose:(o,i)=>potatoPass(o,i,true)};
  const work=transfer(g,arms,pt(-1.16,1.04,.49),pt(-.48,2.36,.06),pt(.44,1.54,.48),pt(.91,1.02,.60),raw,out,sides);
  const second=two?transfer(g,null,pt(-1.18,1.04,.20),pt(.47,2.20,-.22),pt(.55,1.54,.34),pt(1.07,1.02,.38),potatoProp(g,true),stageProp(g,s,2,o=>chips(o,rawChip)),sides):null;
  let wasSwapping=false;
  s.familyAct=(phase,it)=>{
    const swapping=!!(arms&&s.cutSwapClock>0&&s.outSwapTray);
    work(phase,it,wasSwapping&&!swapping);
    wasSwapping=swapping;
    const items=[it,s.more?.[0]];
    second?.(phase,items[1]);
    for(let i=0;i<cuts.length;i++){
      cuts[i].visible=!!items[i]&&phase>=.44&&phase<.66;
      cuts[i].position.y=cuts[i].userData.restY+(1.51-cuts[i].userData.restY)*smooth((phase-.49)/.17);
      cuts[i].position.z=.481+.035*smooth((phase-.49)/.17);
    }
    if(swapping){
      // Utarmens grepp följer den fulla brickan in i reservfacket.
      arms[1].pose(pt(s.outX-s.x,s.outSwapTray.position.y+.10,.12),1,.8);
    }
  };
  return hatch;
}
// Fyra generationer av ordinarie fritöser. Kåpor, reglage och
// skydd sitter bakom den befintliga korgens rörelse och oljegräns.
function fryFrame(g,t,w,y){
  const z=-.77;
  if(t===1){
    // Gammalt öppet stativ, enkel analog kontroll och synligt värmerör.
    p(g,blue,0,1.90,z,w,.82,.12);
    p(g,steel,0,2.306,z,w+.05,.05,.17);
    for(const x of [-w*.42,w*.42]){
      p(g,blue,x,1.77,z+.055,.125,.51,.13);
      p(g,rust,x,1.55,z+.125,.075,.05,.016);
    }
    const pipe=c(g,steel,0,1.66,z+.10,.045,w*.62);pipe.rotation.z=Math.PI/2;
    toggle(g,-w*.31,2.02,z+.092);
    const gauge=c(g,ivory,w*.30,2.04,z+.098,.115,.045);gauge.rotation.x=Math.PI/2;
    p(g,rubber,w*.30,2.063,z+.125,.021,.12,.021).rotation.z=-.52;
    c(g,amber,w*.16,2.04,z+.12,.034,.023).rotation.x=Math.PI/2;
  }else if(t===2){
    // Grön rundad kåpa, ljus manöverfront och tydlig temperaturdisplay.
    rounded(g,olive,0,1.90,z,w,.78,.23,.10);
    rounded(g,ivory,0,2.09,z+.135,w*.80,.30,.095,.045);
    display(g,-w*.21,2.085,z+.185,.41);
    for(const x of [w*.19,w*.30]){
      c(g,dark,x,2.08,z+.202,.075,.065).rotation.x=Math.PI/2;
      p(g,ivory,x,2.12,z+.241,.018,.055,.013);
    }
    p(g,steel,0,1.71,z+.15,w*.87,.052,.095);
  }else if(t===3){
    // Brett industriellt kar, kraftig rostfri bakre skyddskåpa.
    p(g,dark,0,1.90,z,w,.82,.15);
    p(g,steel,0,2.306,z,w+.05,.105,.23);
    p(g,steel,0,1.52,z,w+.05,.105,.21);
    for(const x of [-w*.455,w*.455]){
      p(g,steel,x,1.92,z+.08,.14,.77,.15);
      p(g,amber,x,1.66,z+.166,.11,.14,.02);
    }
    for(let i=0;i<5;i++)p(g,steel,-w*.25,1.76+i*.091,z+.09,w*.40,.038,.045);
    for(let i=0;i<3;i++)c(g,amber,w*.04+i*.12,2.13,z+.12,.035,.025).rotation.x=Math.PI/2;
    display(g,w*.27,2.08,z+.12,.46);
  }else{
    // Båda befintliga robotgriparna behöver fri bana ovanför oljekaret.
    rounded(g,ivory,0,1.91,z,w,.78,.22,.11);
    rounded(g,teal,0,2.22,z+.13,w*.87,.14,.11,.055);
    p(g,mint,0,2.225,z+.195,w*.49,.035,.014);
    rounded(g,dark,0,1.94,z+.14,w*.59,.29,.095,.035);
    display(g,0,1.94,z+.197,.45);
    for(const x of [-w*.39,w*.39]){
      rounded(g,dark,x,2.09,z+.12,.24,.14,.13,.035);
      const lens=p(g,sensorLens,x,2.09,z+.194,.13,.065,.016);lens.castShadow=false;
    }
  }
}
function fryer(g,s,t){
  const w=t===3?3.96:t===1?2.61:3.21,d=t===3?1.78:1.66;
  const hatch=base(g,s,t,w,d,1.05);
  const isVat=productOf(s.line.i)==='vodka';
  const tankW=w*.83,y=1.29,z=-.14,body=enamel[t];
  tray(g,steel,0,y,z,tankW,1.22,.28);
  if(t===1){for(const x of [-tankW*.36,tankW*.36])p(g,blue,x,1.145,-.31,.15,.37,.48);}
  else rounded(g,enamel[t],0,1.132,-.13,tankW-.12,.31,1.12,.07);
  if(isVat){
    p(g,body,0,1.89,-.77,tankW,.82,.12);
    p(g,steel,0,2.306,-.77,tankW+.05,.05,.17);
  }else fryFrame(g,t,tankW,y);
  if(isVat){
    c(g,steel,0,1.66,-.20,.69,.66);
    c(g,body,0,2.00,-.20,.73,.12);
    const v=c(g,steel,.49,2.20,-.41,.054,.4);
    s.sp.push([v,'y',1.8]);
    display(g,-.73,1.79,-.67,.31);
    if(t===4){
      const arms=twin(g,teal,1.12,1.47,.19), carafe=group(g);
      c(carafe,steel,0,0,0,.12,.28);
      const filled=carafe.clone();g.add(filled);
      s.familyAct=transfer(g,arms,pt(-1.14,1.23,.58),pt(-.34,2.03,-.05),pt(.37,2.03,-.05),pt(1.14,1.23,.56),carafe,filled);
    }
    return hatch;
  }
  s.oil=p(g,paint(0xad631a,{emissive:0x532500,emissiveIntensity:.42,roughness:.24,metalness:.14}),0,y+.139,z,tankW-.15,.016,1.099);
  s.oil.castShadow=false;
  if(t===3){for(const x of [-1.12,1.12])p(g,steel,x,1.65,-.71,.09,.68,.09);}
  const b=basket(g), items=group(b,0,.045,0);
  if(productOf(s.line.i)==='fries'){
    for(let i=0;i<9;i++)p(items,golden,(i%3-1)*.07,.04+(i%3)*.008,(Math.floor(i/3)-1)*.07,.024,.024,.17).rotation.y=i*.6;
  }else chips(items,golden);
  b.position.set(0,1.57,.013);items.visible=false;
  const arms=t===4?twin(g,teal,1.19,1.38,.22):null;
  const grip=(a,i)=>a.pose(pt(b.position.x+(i?1:-1)*.61,b.position.y+.32,b.position.z),1,.86);
  arms?.forEach(grip);
  s.familyAct=(t,item)=>{
    items.visible=!!item;
    const raw=!!item&&t<.65;
    for(const chip of items.children)chip.material=raw?rawChip:golden;
    b.position.set(0,!item?1.65:1.36+(t<.23?.52*(1-smooth(t/.23)):t>.69?.63*smooth((t-.69)/.27):0),t>.69?.39*smooth((t-.69)/.27):.043);
    arms?.forEach(grip);
  };
  return hatch;
}
// Ordinarie kryddtrummans fyra generationer. Trummans rotorer,
// spice-band och materialbanor behåller sina tidigare positioner.
function seasonFrame(g,t,w){
  if(t===1){
    // Öppen äldre blå ram, åtkomlig mekanik och enkla reglage.
    for(const x of [-w*.40,w*.40]){
      p(g,blue,x,1.81,-.44,.14,1.16,.33);
      p(g,steel,x,1.36,-.245,.19,.09,.16);
      p(g,rust,x,1.56,-.25,.095,.075,.016);
    }
    p(g,blue,0,2.29,-.45,w*.88,.14,.38);
    p(g,steel,0,2.23,-.27,w*.78,.045,.36);
    toggle(g,-w*.34,1.92,-.235);
  }else if(t===2){
    // Rundad olivgrön kåpa med fri lucka för insyn i trumman.
    rounded(g,olive,0,2.26,-.38,w*.92,.28,.66,.095);
    for(const x of [-w*.40,w*.40]){
      rounded(g,olive,x,1.83,-.35,.27,.87,.61,.087);
      p(g,ivory,x,1.90,-.027,.14,.60,.028);
    }
    rounded(g,ivory,0,2.26,-.018,w*.76,.14,.085,.025);
    display(g,w*.27,2.27,.046,.26);
  }else if(t===3){
    // Kraftiga rostfria trumfästen, skyddsfönster utanför inmatningen.
    p(g,dark,0,1.85,-.63,w*.95,.94,.13);
    p(g,steel,0,2.32,-.33,w*.96,.17,.80);
    for(const x of [-w*.44,w*.44]){
      p(g,steel,x,1.82,-.26,.15,1.02,.92);
      p(g,amber,x,1.51,.21,.17,.17,.021);
      p(g,steel,x,2.19,.21,.18,.11,.056);
      const side=p(g,washSight,x*.96,1.83,.18,.20,.53,.019);side.castShadow=false;
    }
    p(g,steel,0,1.28,-.35,w*.96,.12,.68);
    display(g,w*.28,2.31,.10,.34);
    stripe(g,.60,2.31,.088);
  }else{
    // Fristående ivory/teal-ram så griparna når samma portar.
    rounded(g,ivory,0,2.29,-.39,w*.92,.23,.55,.09);
    rounded(g,teal,0,2.24,-.085,w*.78,.14,.16,.04);
    p(g,mint,0,2.253,.011,w*.45,.034,.014);
    for(const x of [-w*.40,w*.40]){
      rounded(g,ivory,x,1.81,-.40,.23,.92,.35,.075);
      p(g,teal,x,1.81,-.201,.13,.69,.07);
      rounded(g,dark,x*.68,2.26,.039,.22,.115,.16,.035);
      const lens=p(g,sensorLens,x*.68,2.26,.127,.13,.06,.02);lens.castShadow=false;
    }
  }
}
function season(g,s,t){
  const w=t===3?2.89:t===1?2.22:2.52,d=1.72;
  const hatch=base(g,s,t,w,d,1.04);
  seasonFrame(g,t,w);
  const drum=barrel(g,s,0,1.78,-.01,t===3?.67:.57,.88,t);
  for(const x of [-.54,.54]){
    rounded(g,enamel[t],x,1.30,-.20,.271,.58,.61,.063);
    p(g,steel,x,1.14,.075,.27,.11,.11);
  }
  const marks=[0xede0aa,0xc57836,0x75814e];
  for(let i=0;i<3;i++){
    const x=(i-1)*.45;
    c(g,M(marks[i],{roughness:.52}),x,2.57,-.39,.153,.28);
    c(g,steel,x,2.74,-.39,.17,.067);
    c(g,steel,x,2.374,-.39,.077,.14);
  }
  s.band=p(g,M(FLAVORS[(s.preview?RECIPES[0]:lineRecipe(s.line.i)).flavor].c),0,2.84,-.25,.25,.07,.07);
  loadArea(g,-1.13,.91,.55,.60,.59);
  loadArea(g,1.11,.91,.58,.69,.63);
  const raw=stageProp(g,s,3,o=>chips(o,golden)), out=stageProp(g,s,4,o=>chips(o,golden));
  const arms=t===4?twin(g,teal,1.10,1.42,.33):null;
  const transferSeason=transfer(g,arms,pt(-1.13,1.03,.56),pt(-.38,1.81,.44),pt(.45,1.57,.57),pt(1.11,1.03,.58),raw,out);
  const tumbling=stageProp(drum,s,3,o=>chips(o,golden));
  tumbling.position.set(0,-(t===3?.67:.57)*.56,.30);
  tumbling.scale.setScalar(.81);tumbling.visible=false;
  s.familyAct=(phase,it,force)=>{
    transferSeason(phase,it,force);
    tumbling.visible=!!it&&phase>=.44&&phase<.66;
    if(tumbling.visible){
      tumbling.position.x=.07*Math.sin(phase*30);
      tumbling.rotation.z=.20*Math.sin(phase*38);
    }
  };
  return hatch;
}
// Ordinarie påsmaskiners fyra generationer. Kåpor och filmrulle
// lämnar matningsvägen, tätningsbacken och utmatningen fria.
const filmCoat=paint(0xc9bd91,{metalness:.22,roughness:.48});
const filmWindow=M(0xcddcda,{opacity:.16,transparent:true,depthWrite:false,roughness:.15,metalness:.08});
function baggingFrame(g,t,w){
  if(t===1){
    // Gammal synlig blå stålram med enkel mekanisk av/på-kontroll.
    for(const x of [-w*.42,w*.42]){
      p(g,blue,x,1.77,-.49,.15,1.21,.32);
      p(g,rust,x,1.43,-.315,.09,.07,.017);
      p(g,steel,x,1.19,-.30,.22,.07,.17);
    }
    p(g,blue,0,2.38,-.46,w*.93,.15,.44);
    p(g,blue,0,1.29,-.46,w*.92,.12,.19);
    toggle(g,-w*.35,1.98,-.297);
  }else if(t===2){
    // Ren rundad kåpa, ljus manöverfront och synlig tätningszon.
    rounded(g,olive,0,2.38,-.40,w*.96,.34,.80,.10);
    for(const x of [-w*.40,w*.40]){
      rounded(g,olive,x,1.82,-.37,.26,1.05,.72,.07);
      p(g,ivory,x,1.91,.006,.14,.53,.04);
    }
    rounded(g,ivory,0,2.39,.039,w*.82,.17,.10,.045);
    display(g,w*.27,2.39,.105,.28);
  }else if(t===3){
    // Rostfritt förstärkt stål, sidoskydd med insyn och frontindikering.
    p(g,dark,0,1.86,-.72,w*.94,1.22,.13);
    p(g,steel,0,2.40,-.31,w*.98,.20,.89);
    for(const x of [-w*.44,w*.44]){
      p(g,steel,x,1.83,-.23,.16,1.12,.91);
      p(g,amber,x,1.42,.24,.14,.16,.026);
      const side=p(g,filmWindow,x*.94,1.85,.22,.22,.67,.019);side.castShadow=false;
    }
    p(g,steel,0,1.30,-.31,w*.96,.13,.69);
    display(g,w*.28,2.40,.17,.37);
    stripe(g,.60,2.40,.17);
  }else{
    // Fristående ivory/teal-ram för båda befintliga robotarmarna.
    rounded(g,ivory,0,2.38,-.40,w*.95,.28,.66,.09);
    rounded(g,teal,0,2.33,-.055,w*.81,.13,.16,.048);
    p(g,mint,0,2.336,.04,w*.44,.032,.016);
    for(const x of [-w*.40,w*.40]){
      rounded(g,ivory,x,1.83,-.42,.22,1.05,.36,.065);
      p(g,teal,x,1.84,-.215,.13,.66,.065);
      rounded(g,dark,x*.68,2.35,.055,.22,.13,.17,.035);
      const lens=p(g,sensorLens,x*.68,2.35,.145,.12,.066,.016);lens.castShadow=false;
    }
  }
}
function baggingFilm(g,s,t,w){
  // En verklig rulle och filmspår bakom formningskammaren. Inga
  // extra lagerposter eller förbrukningsvaror införs.
  const roll=group(g,w*.27,2.03,-.39);
  c(roll,filmCoat,0,0,0,.24,.37).rotation.z=Math.PI/2;
  for(const x of [-.20,.20]){
    c(roll,steel,x,0,0,.252,.038).rotation.z=Math.PI/2;
    c(roll,rubber,x*1.14,0,0,.071,.04).rotation.z=Math.PI/2;
  }
  p(roll,ivory,0,.231,0,.34,.017,.024);
  s.sp.push([roll,'x',2.4]);
  p(g,filmCoat,w*.27,1.88,-.198,.33,.28,.015).rotation.x=.20;
  // Filmämnet syns där den ursprungliga påsen formas under backen.
  const forming=group(g,0,1.54,.34);
  rounded(forming,filmCoat,0,0,0,.23,.23,.07,.028);
  p(forming,ivory,0,.101,.038,.224,.036,.012);
  forming.visible=false;
  return forming;
}
function bagging(g,s,t){
  const w=t===3?2.69:t===1?1.95:2.33;
  const hatch=base(g,s,t,w,1.62,1.09);
  baggingFrame(g,t,w);
  const forming=productOf(s.line.i)==='vodka'?null:baggingFilm(g,s,t,w);
  funnel(g,steel,0,2.765,-.36,t===3?1.19:1.03);
  c(g,steel,0,2.337,-.36,.137,.52);
  rounded(g,enamel[t],0,2.379,-.34,.50,.23,.47,.057);
  for(const f of [-1,1])p(g,steel,f*.22,2.47,-.37,.09,.13,.32);
  const seal=group(g,0,1.73,.26);
  for(const x of [-1,1])p(seal,steel,x*.44,0,0,.233,.15,.271);
  p(seal,amber,0,.045,0,.63,.069,.18);
  const jaw=group(seal,0,-.08,.12);p(jaw,dark,0,0,0,.62,.086,.16);
  for(let k=-3;k<=3;k++)p(jaw,steel,0,.036,k*.020,.57,.015,.011);
  tray(g,steel,0,1.17,.40,.83,.50,.078);
  loadArea(g,-1.15,.88,.48,.55,.58);loadArea(g,1.13,.88,.52,.58,.69);
  const raw=stageProp(g,s,4,o=>chips(o,golden)), out=group(g);
  const arms=t===4?twin(g,teal,1.07,1.42,.35):null;
  let key='';
  const pose=transfer(g,arms,pt(-1.15,1.01,.50),pt(-.39,2.30,.16),pt(.39,1.22,.54),pt(1.13,1.01,.53),raw,out,{outputPose(o,it){
    const r=it.r || RECIPES[0], k=(r.id||r.n)+':'+it.fl;
    if(k===key)return;key=k;o.clear();
    if(r.product)productMesh({g:o,r},5);
    else {const a=bagMesh({...r,flavor:it.fl??r.flavor});a.position.y=.12;o.add(a);}
  }});
  s.familyAct=(phase,item)=>{
    pose(phase,item);jaw.position.y=!item?-.08:-.08+Math.sin(phase*Math.PI)*.088;
    if(forming){
      forming.visible=!!item&&phase>=.44&&phase<.66;
      forming.position.y=1.54-.105*smooth((phase-.44)/.22);
    }
  };
  return hatch;
}
function sales(g,s,t){
  const w=t===3?3.28:t===1?2.16:2.80;
  const hatch=base(g,s,t,w,1.48,.78);
  rollBed(g,s,.91,-.07,w*.93,5);
  for(const f of [-1,1])p(g,t===3?steel:enamel[t],0,.91,f*.46-.095,w,.11,.08);
  if(t===1)for(const x of [-.86,.86])for(const z of [-.71,.46])c(g,rubber,x,.11,z,.13,.085).rotation.z=Math.PI/2;
  if(t>=2){
    header(g,t,w*.86,.59,1.38,-.54,.61);
    for(const x of [-w*.38,w*.38])rounded(g,enamel[t],x,1.062,-.49,.128,.42,.18,.04);
  }
  if(t>=3){
    for(const z of [.26,.72])p(g,mat.wood,1.00,.046,z,.72,.091,.092);
    for(let k=-2;k<=2;k++)p(g,mat.wood,1.00,.114,.48+k*.115,.72,.052,.086);
  }
  const raw=group(g),out=group(g);cart(raw);cart(out);
  const arms=t===4?twin(g,teal,1.05,1.15,.26):null;
  s.familyAct=transfer(g,arms,pt(-1.04,1.045,.14),pt(-.29,1.10,.07),pt(.31,1.10,.07),pt(1.03,t>=3?.265:1.045,.55),raw,out,{spread:2.9,through:true});
  return hatch;
}

const BUILD={in:inspection,skiv:slicer,fry:fryer,krydd:season,pase:bagging,salj:sales};
export function buildMachineFamily(g,s,t){
  g.name=TIERS[t].n+' · '+s.d.name;
  return BUILD[s.d.id](g,s,t);
}
