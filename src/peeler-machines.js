// Displaymodeller för automatisk skalning. Produktion och sparning tillhör fortfarande stationen.
import * as T from 'three';
import { M, box, cyl, mat, mesh } from './engine.js';
import { potato, skinFor } from './potato.js';

const v=(x,y,z)=>new T.Vector3(x,y,z), yAxis=v(0,1,0);
const p=(g,m,x,y,z,w,h,d)=>box(w,h,d,m,x,y,z,g);
const c=(g,m,x,y,z,r,h,n=24)=>cyl(r,r,h,m,x,y,z,g,n);
const smooth=(t)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const resin=M(0xebece3,{roughness:.36,metalness:.18});
const olive=M(0x586b4c,{roughness:.49,metalness:.28});
const graphite=M(0x293740,{roughness:.46,metalness:.34});
const satin=M(0xa6b6b7,{roughness:.42,metalness:.64});
const pumpkin=M(0xe4a846,{roughness:.39,metalness:.25});
const aqua=M(0x65efdb,{emissive:0x1ac7ad,emissiveIntensity:.75,roughness:.32});
const amber=M(0xffcb71,{emissive:0xe98e36,emissiveIntensity:.68});
const inside=M(0x1f2829,{roughness:.74});
const clear=M(0xb9d7dd,{transparent:true,opacity:.17,depthWrite:false,roughness:.16,metalness:.10,side:T.DoubleSide});
const warmSteel=M(0x9ba5a0,{roughness:.52,metalness:.65});
const teal=M(0x527e73,{roughness:.45,metalness:.30});
const abrasion=M(0x5d5c56,{roughness:.93,metalness:.18});
const drumWall=M(0x9ca8a7,{metalness:.6,roughness:.48,side:T.DoubleSide});
const peeled=M(0xe8c872,{roughness:.75});
const stat=M(0x354341,{roughness:.48,metalness:.24});

function pane(g,x,y,z,w,h){
  const window=p(g,clear,x,y,z,w,h,.014);window.castShadow=false;window.name='Transparent inspection window';
  for(const a of [-1,1]){
    p(g,satin,x+a*w/2,y,z+.004,.025,h+.025,.028);
    p(g,satin,x,y+a*h/2,z+.004,w+.025,.025,.028);
  }
  return window;
}
// Återanvänd originalets animerade Blender-modell och servicelucka.
// Ge den begagnade blå ramen tydligt sliten matt emalj; samma material i katalogen.
const usedCoat=new WeakMap();
export function styleUsedPeeler(root){
  root.traverse(o=>{
    if(!o.isMesh)return;
    const apply=m=>{
      if(!m||!['PeelerBlue','MotorBlue','SteelBrushed'].includes(m.name))return m;
      if(!usedCoat.has(m)){
        const worn=m.clone();worn.roughness=Math.max(m.roughness??0,.73);
        if(m.name!=='SteelBrushed')worn.color.lerp(new T.Color(0x798a87),.16);
        usedCoat.set(m,worn);
      }
      return usedCoat.get(m);
    };
    o.material=Array.isArray(o.material)?o.material.map(apply):apply(o.material);
  });
  return root;
}

function cupboard(g,body,w,d,h) {
  p(g,graphite,0,.12,0,w+.12,.20,d+.12);
  for(const x of [-w*.42,w*.42])for(const z of [-d*.37,d*.37])p(g,satin,x,.13,z,.16,.23,.17);
  p(g,body,0,h*.48,0,w,h*.88,d);
  p(g,graphite,0,h*.92,0,w+.10,.12,d+.11);
  for(const x of [-w*.31,w*.31])p(g,graphite,x,.45,d/2+.009,w*.51,.51,.025);
  for(const x of [-w*.31,w*.31])p(g,satin,x,.57,d/2+.044,.23,.033,.062);
}
function display(g,x,y,z,lamp){
  p(g,graphite,x,y,z,.42,.49,.092);
  p(g,inside,x,y+.095,z+.055,.32,.20,.02);
  p(g,lamp,x-.075,y+.123,z+.069,.12,.028,.012);
  p(g,lamp,x+.012,y+.068,z+.069,.23,.020,.012);
  for(const j of [-1,0,1]) c(g,j===1?amber:satin,x+j*.10,y-.132,z+.068,.027,.035,12).rotation.x=Math.PI/2;
}
function shell(g,x,y,z,w,h,d,accent) {
  p(g,inside,x,y,z-d/2,w,h,.11);
  p(g,accent,x,y+h/2,z,w+.095,.14,d+.04);
  p(g,accent,x,y-h/2,z,w+.10,.14,d+.04);
  for(const a of [-1,1]) {
    p(g,accent,x+a*w/2,y,z,.16,h,d+.04);
    p(g,satin,x+a*w*.485,y,z+d/2,.095,h,.095);
  }
  pane(g,x,y,z+d/2,w-.22,h-.13);
}
function rollers(g,y,z,n,w,r,s, color=satin) {
  for(let i=0;i<n;i++){
    const pivot=new T.Group(), a=new T.Group();
    pivot.position.set(0,y+(i%2)*.055,z+(i-(n-1)/2)*.15);
    pivot.rotation.z=Math.PI/2;g.add(pivot);pivot.add(a);
    c(a,color,0,0,0,r,w,16);
    for(let j=0;j<7;j++){
      const s0=new T.Mesh(new T.BoxGeometry(.024,w-.05,.027),graphite);
      s0.position.set(Math.sin(j*Math.PI/3.5)*r*.99,0,Math.cos(j*Math.PI/3.5)*r*.99);a.add(s0);s0.rotation.y=j*Math.PI/3.5;
    }
    s.sp.push([a,'y',i%2?7.2:-7.2]);
  }
}
function chute(g,side,x,y,z,w) {
  const bed=new T.Group();bed.position.set(x,y,z);bed.rotation.z=-side*.22;g.add(bed);
  p(bed,satin,0,0,0,w,.055,.56);
  for(const zz of [-.266,.266])p(bed,satin,0,.08,zz,w,.14,.032);
  p(bed,stat,0,-.071,0,w*.51,.13,.42);
}

function newPeeler(g,s) {
  cupboard(g,olive,2.38,1.92,1.52);
  // Rundad New-trumma med verklig öppning framför processens råvara, inte en ogenomskinlig cylinder bakom en glasattrapp.
  const cy=2.16,cz=-.17,r=.73,run=1.87,opening=.80;
  const chamber=mesh(new T.CylinderGeometry(r,r,run,36,1,true,opening,Math.PI*2-2*opening),drumWall,0,cy,cz,g);
  chamber.rotation.z=Math.PI/2;chamber.name='Open peeling chamber';
  p(g,inside,0,2.12,-.79,1.58,.81,.065);
  for(const x of [-.92,.93]){
    const cap=c(g,olive,x,cy,cz,.79,.15,36);cap.rotation.z=Math.PI/2;
    c(g,graphite,x*.91,cy,cz,.51,.035,28).rotation.z=Math.PI/2;
  }
  // Invändig ribbad sliptrumma/rullager under potatisens oförändrade bana.
  const grind=new T.Group();grind.position.set(0,1.61,cz);g.add(grind);
  c(grind,abrasion,0,0,0,.24,1.68,24).rotation.z=Math.PI/2;
  for(let i=0;i<10;i++){
    const angle=i*Math.PI/5;
    p(grind,warmSteel,0,.24*Math.cos(angle),.24*Math.sin(angle),1.63,.036,.027).rotation.x=angle;
  }
  s.sp.push([grind,'x',-4.1]);
  const aperture=1.55,glassZ=.58;
  for(const y of [1.73,2.60])p(g,olive,0,y,glassZ,aperture+.11,.12,.15);
  for(const x of [-.81,.81])p(g,olive,x,2.16,glassZ,.13,.86,.14);
  pane(g,0,2.16,glassZ+.025,aperture,.76);
  for(const x of [-.65,.65])c(g,pumpkin,x,2.58,glassZ+.091,.025,.024,12).rotation.x=Math.PI/2;
  display(g,.86,1.75,1.04,amber);
  cyl(.42,.23,.48,satin,-.72,3.04,-.23,g,20);
  p(g,inside,-.72,3.285,-.23,.52,.021,.49);
  chute(g,1,1.28,1.68,.22,.52);
  // Separat lågt spillfack; ingen ny inventory eller arbetsyta.
  p(g,graphite,-.33,1.18,.99,.43,.20,.035);
  p(g,satin,-.33,1.24,1.019,.19,.035,.025);
  const wheel=c(g,pumpkin,-.94,1.96,.79,.133,.071);wheel.rotation.x=Math.PI/2;
  s.sp.push([wheel,'y',3]);
}

function industrialPeeler(g,s) {
  cupboard(g,graphite,2.75,2.25,1.49);
  // Avlång linjemodul med synliga valsar och orange skyddsram.
  shell(g,0,2.20,-.06,2.69,1.12,1.85,graphite);
  rollers(g,1.82,-.04,7,2.29,.072,s);
  for(const x of [-1.04,1.04])for(const y of [1.73,2.67])p(g,pumpkin,x,y,.92,.44,.085,.075);
  // Förstärkt rostfri bärande ram, synliga skruvar och utsug bakom den verkliga rullbädden.
  for(const x of [-1.29,1.29]){
    p(g,warmSteel,x,2.2,.96,.095,1.17,.085);
    for(const y of [1.72,2.67])c(g,satin,x,y,1.017,.032,.018,12).rotation.x=Math.PI/2;
    p(g,graphite,x,1.39,1.034,.23,.17,.028);
  }
  for(let i=0;i<7;i++)p(g,graphite,-.60+i*.20,1.45,1.149,.13,.025,.025);
  p(g,satin,-.41,1.13,1.147,.41,.13,.030);
  p(g,graphite,-.41,1.17,1.170,.16,.03,.023);
  for(const x of [-.81,.81]) {
    p(g,graphite,x,2.94,-.35,.67,.29,.95);
    for(let i=0;i<7;i++)p(g,satin,x,3.101,-.707+i*.106,.54,.033,.025);
  }
  for(const x of [-1.14,1.14])p(g,amber,x,2.88,.75,.19,.055,.05);
  display(g,1.37,2.32,1.01,amber);
  chute(g,-1,-1.48,1.96,-.06,.56);chute(g,1,1.48,1.86,-.06,.56);
}

function link(g,material,r) {return c(g,material,0,0,0,r,1,16);}
function poseLink(o,a,b){
  const delta=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=delta.length();
  o.quaternion.setFromUnitVectors(yAxis,delta.normalize());
}
export function robot(g,side,{base=v(side*1.35,1.71,.12),housing=resin,arms=resin}={}) {
  const stand=c(g,housing,base.x,base.y-.18,base.z,.23,.24);
  c(g,graphite,base.x,base.y-.035,base.z,.173,.089);
  const upper=link(g,arms,.102), lower=link(g,arms,.078), cable=link(g,graphite,.034);
  const joints=[.142,.108,.068].map(r=>c(g,graphite,0,0,0,r,.12,18));
  for(const j of joints)j.rotation.x=Math.PI/2;
  const hand=new T.Group();g.add(hand);
  p(hand,graphite,0,.015,0,.24,.086,.14);
  const claws=[-1,1].map(n=>p(hand,satin,n*.12,-.067,0,.035,.16,.051));
  const idle=v(side*.88,2.23,.61);
  return {stand, hand, pose(point,closed=0,spread=1){
    const end=point.clone().add(v(0,.15,0)), dir=end.clone().sub(base), l=Math.max(.001,dir.length());
    const reach=Math.min(l,1.419), L=.76, R=.66;
    dir.divideScalar(l);
    const along=(L*L-R*R+reach*reach)/(2*reach);
    const up=v(-side*.14,1,-.28);up.addScaledVector(dir,-up.dot(dir)).normalize();
    const elbow=base.clone().addScaledVector(dir,along).addScaledVector(up,Math.sqrt(Math.max(0,L*L-along*along)));
    const real=base.clone().addScaledVector(dir,reach);
    poseLink(upper,base,elbow);poseLink(lower,elbow,real);
    const off=v(0,.035,-.086);
    poseLink(cable,elbow.clone().lerp(real,.15).add(off),elbow.clone().lerp(real,.88).add(off));
    [base,elbow,real].forEach((a,i)=>joints[i].position.copy(a));
    hand.position.copy(real);
    claws.forEach((f,i)=>f.position.x=(i===0?-1:1)*(.142-.061*closed)*spread);
    return real.clone().add(v(0,-.15,0));
  },idle};
}
const between=(a,b,t)=>a.clone().lerp(b,smooth(t));
const loadTray=(g,x)=>{
  p(g,satin,x,1.24,.60,.67,.074,.70);
  for(const sign of [-1,1])p(g,graphite,x+sign*.316,1.29,.60,.036,.087,.70);
  p(g,graphite,x,1.28,.925,.67,.078,.043);
};
function roboticsPeeler(g,s) {
  cupboard(g,resin,2.93,2.16,1.53);
  // Förseglad mittmodul, matningsbricka till vänster och lossning till höger.
  shell(g,0,2.21,-.51,1.59,1.18,1.02,resin);
  rollers(g,1.88,-.62,5,1.29,.064,s);
  p(g,aqua,0,2.76,.016,1.19,.043,.047);
  // Säkerställd fri överlämningszon för båda befintliga robotgriparna.
  // Visuella kontrastpaneler och arbetsbelysning, inga funktionella sensorer.
  for(const x of [-.69,.69]){
    p(g,teal,x,2.26,.018,.10,.95,.07);
    p(g,satin,x,2.64,.061,.16,.07,.07);
  }
  p(g,aqua,0,2.65,.036,1.13,.027,.028);
  p(g,graphite,0,2.96,-.52,1.13,.19,.66);
  for(const side of [-1,1]){
    p(g,aqua,side*.97,1.385,1.101,.62,.042,.032);
    p(g,graphite,side*.88,2.875,-.62,.59,.075,.38); // Fästbalk från höljet till sensor-/reservdelshuset.
    p(g,graphite,side*1.12,2.93,-.62,.31,.16,.51);
    p(g,aqua,side*1.12,3.027,-.50,.245,.031,.083);
  }
  display(g,0,1.37,1.106,aqua);
  loadTray(g,-1.56);loadTray(g,1.56);
  const a=robot(g,-1,{arms:teal}), b=robot(g,1,{arms:teal});
  const pick=v(-1.56,1.39,.62), gateIn=v(-.57,2.10,.19);
  const gateOut=v(.57,2.10,.19), drop=v(1.56,1.39,.62);
  const core=v(0,1.98,-.38);
  const goods=new T.Mesh(potato(0).whole,skinFor());goods.name='Potato handled by loader';
  const geom=goods.geometry;goods.castShadow=true;goods.visible=false;goods.scale.setScalar(1.13);g.add(goods);
  a.pose(a.idle);b.pose(b.idle);
  return (phase,item)=>{
    const t=Math.max(0,Math.min(1,phase));
    goods.visible=!!item;
    if(!item){a.pose(a.idle);b.pose(b.idle);return;}
    item.g.visible=false;
    const variant=item.shape || 0;
    goods.geometry=potato(variant).whole || geom;
    goods.material=t<.63?skinFor(item.r?.variety):peeled;
    let position;
    if(t<.12){a.pose(between(a.idle,pick,t/.12),smooth(t/.12));b.pose(b.idle);position=pick;}
    else if(t<.33){
      const f=(t-.12)/.21, via=v(-1.22,2.25,.64);
      const hand=f<.47?between(pick,via,f/.47):between(via,gateIn,(f-.47)/.53);
      position=a.pose(hand,1);b.pose(b.idle);
    }else if(t<.65){
      a.pose(between(gateIn,a.idle,(t-.33)/.19));b.pose(between(b.idle,gateOut,(t-.43)/.22),smooth((t-.55)/.10));
      position=t<.47?between(gateIn,core,(t-.33)/.14):between(core,gateOut,(t-.49)/.16);
    }else if(t<.9){
      a.pose(a.idle);
      const f=(t-.65)/.25, via=v(1.17,2.27,.64);
      const hand=f<.48?between(gateOut,via,f/.48):between(via,drop,(f-.48)/.52);
      position=b.pose(hand,1);
    }else{a.pose(a.idle);b.pose(between(drop,b.idle,(t-.9)/.1),1-smooth((t-.9)/.055));position=drop;}
    goods.position.copy(position);
    goods.rotation.set(t*.75,t*1.6,t*.24);
  };
}
export function buildPeelerMachine(g,s,tier) {
  if(tier===2){g.name='Enclosed drum';newPeeler(g,s);}
  else if(tier===3){g.name='Industrial roller cabinet';industrialPeeler(g,s);}
  else {g.name='Robotics peeling cell';s.robotPeeler=roboticsPeeler(g,s);}
}
