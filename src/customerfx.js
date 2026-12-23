// Butikens kundfigurer. Samma leder för gång, plockning och betalning på alla modeller.
import * as THREE from 'three';
import { M } from './engine.js';

const LOOKS = [
  { id: 'raincoat', top: 0xc89446, trim: 0x91602f, pants: 0x3b514e, hair: 'beanie', hat: 0x58683f, detail: 'duffle', boots: 0x51392b, h: 1.01, w: 1.02 },
  { id: 'denim', top: 0x527a90, trim: 0x335365, pants: 0x634a41, hair: 'short', detail: 'jacket', h: 1.05, w: .95 },
  { id: 'knitwear', top: 0xa9604a, trim: 0x733e34, pants: 0x4c5c58, hair: 'curly', detail: 'scarf', boots: 0x4f3932, h: .95, w: 1.04 },
  { id: 'windbreaker', top: 0x718758, trim: 0x4d603e, pants: 0x313e52, hair: 'cap', hat: 0xba6c46, detail: 'zip', h: .98, w: 1.08 },
  { id: 'overshirt', top: 0x985e56, trim: 0x6a4440, pants: 0x484755, hair: 'bun', detail: 'jacket', h: 1.03, w: .96 },
  { id: 'sweater', top: 0x557c74, trim: 0x355d56, pants: 0x555043, hair: 'swept', detail: 'knit', h: .93, w: 1.03 },
];
LOOKS.push({id:'stranger',top:0x343338,trim:0x211e22,pants:0x38373b,hair:'cap',hat:0x302a2b,detail:'scarf',boots:0x292624,h:1.04,w:1.00});
export const STRANGER_APPEARANCE=Object.freeze([LOOKS.length-1,2,0,1.04]);
const SKIN=[0xe9b58e,0xd19a73,0xbd845d,0x966142,0x754b36];
const HAIR=[0x302319,0x50372b,0x8f5636,0xc3a26c,0x827a6d,0x241e1b];
const randomIndex=a=>Math.floor(Math.random()*a.length);
let next=Math.floor(Math.random()*(LOOKS.length-1));
const mats=new Map(), forms=new Map();

function material(color) {
  if(!mats.has(color))mats.set(color,M(color,{roughness:.89,metalness:0}));
  return mats.get(color);
}
function mesh(g, geo, color, x,y,z, shadow=false) {
  const part=new THREE.Mesh(geo,material(color));
  part.position.set(x,y,z);part.castShadow=shadow;part.receiveShadow=true;g.add(part);return part;
}
function softBox(g,w,h,d,r,color,x,y,z,shadow=false) {
  const key=[w,h,d,r].join();
  if(!forms.has(key)){
    const a=w/2-r,b=h/2-r;
    const shape=new THREE.Shape();
    shape.moveTo(-a,-b);shape.lineTo(a,-b);shape.lineTo(a,b);shape.lineTo(-a,b);shape.closePath();
    const m=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.001,d-2*r),bevelEnabled:true,
      bevelSize:r,bevelThickness:r,bevelSegments:2,steps:1,curveSegments:2});
    m.translate(0,0,r-d/2);forms.set(key,m);
  }
  return mesh(g,forms.get(key),color,x,y,z,shadow);
}
const ball=new THREE.SphereGeometry(1,14,10);
const crown=new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI*.53);
function shape(g,geo,color,x,y,z,sx,sy,sz,shadow=false) {
  const o=mesh(g,geo,color,x,y,z,shadow);o.scale.set(sx,sy,sz);return o;
}
const shoe=0x332b28,sole=0x777065,ink=0x2d2726;

function makeHead(g,look,skin,hair) {
  const head=new THREE.Group();head.position.y=1.675;g.add(head);
  shape(head,ball,skin,0,-.013,0,.169,.193,.149,true);
  for(const x of [-.16,.16])shape(head,ball,skin,x,-.016,.005,.028,.046,.023);
  shape(head,ball,skin,0,-.022,-.145,.037,.036,.031);
  for(const side of [-1,1]){
    const x=side*.059;
    shape(head,ball,ink,x,.024,-.139,.016,.018,.009);
    softBox(head,.041,.009,.009,.002,hair,x,.055,-.136).rotation.z=side*.18;
  }
  softBox(head,.047,.009,.006,.002,0x80483e,0,-.081,-.137).rotation.z=.085;
  shape(head,crown,hair,0,.007,.012,.174,.196,.155);
  if(look.hair==='curly'){
    for(const [x,y,z] of [[-.105,.117,-.061],[-.046,.164,-.055],[.037,.169,-.051],[.105,.12,-.047],[0,.16,.08]])shape(head,ball,hair,x,y,z,.081,.073,.079);
  }
  if(look.hair==='short'||look.hair==='swept'){
    const fringe=shape(head,ball,hair,look.hair==='swept' ? -.041 : 0,.118,-.098,.124,.049,.069);
    fringe.rotation.z=look.hair==='swept' ? -.42 : .12;
  }
  if(look.hair==='bun')shape(head,ball,hair,0,.095,.15,.077,.081,.075);
  if(look.hair==='beanie'){
    shape(head,crown,look.hat,0,.05,.01,.181,.177,.167);
    shape(head,ball,look.trim,0,.229,.012,.046,.038,.045);
  }
  if(look.hair==='cap'){
    shape(head,crown,look.hat,0,.055,.009,.182,.145,.164);
    shape(head,ball,look.hat,0,.072,-.146,.137,.018,.107);
  }
  return head;
}

// Breda färgfält och få delar gör kläderna läsbara på håll.
function duffle(g, l) {
  softBox(g,.437,.149,.29,.037,l.top,0,.892,0,true);
  shape(g,ball,l.trim,0,1.372,.144,.158,.121,.078);
  shape(g,ball,l.top,0,1.382,.162,.146,.1,.076);
  softBox(g,.041,.403,.016,.006,l.trim,0,1.11,-.144);
  for (const y of [1.32,1.216,1.112]) {
    softBox(g,.11,.015,.014,.004,0x684933,0,y,-.149);
    softBox(g,.041,.024,.024,.008,0xe6c184,.022,y,-.158).rotation.z = .14;
  }
  for(const x of [-.124,.124]) {
    softBox(g,.105,.094,.018,.006,l.trim,x,1.005,-.149);
    softBox(g,.113,.023,.022,.005,l.top,x,1.047,-.154);
  }
}

function scarf(g, l) {
  const wool=l.id==='stranger'?0x584c41:0xe6c894, muted=l.id==='stranger'?0x423930:0xb08e58;
  shape(g,ball,muted,0,1.457,-.005,.147,.062,.141);
  shape(g,ball,wool,0,1.473,-.01,.142,.046,.138);
  const tail=new THREE.Group();tail.position.set(-.089,1.36,-.148);tail.rotation.z=-.13;g.add(tail);
  softBox(tail,.082,.241,.024,.01,wool,0,-.014,0);
  for(const y of [-.036,-.104])softBox(tail,.082,.018,.005,.002,muted,0,y,-.012);
  for(const y of [1.079,1.033]){
    softBox(g,.384,.016,.012,.003,0xdfa98b,0,y,-.14);
    softBox(g,.384,.016,.012,.003,0xdfa98b,0,y,.14);
  }
  softBox(g,.406,.042,.28,.011,l.trim,0,.898,0);
}

export function validCustomerAppearance(a) {
  return Array.isArray(a) && a.length===4
    && Number.isInteger(a[0]) && a[0]>=0 && a[0]<LOOKS.length
    && Number.isInteger(a[1]) && a[1]>=0 && a[1]<SKIN.length
    && Number.isInteger(a[2]) && a[2]>=0 && a[2]<HAIR.length
    && Number.isFinite(a[3]) && a[3]>.85 && a[3]<1.17;
}
export function buildCustomer(appearance) {
  if(!validCustomerAppearance(appearance)){
    const index=next++%(LOOKS.length-1);
    appearance=[index,randomIndex(SKIN),randomIndex(HAIR),LOOKS[index].h*(.981+Math.random()*.038)];
  }
  const [dress, skinIndex, hairIndex, size]=appearance;
  const look=LOOKS[dress],skin=SKIN[skinIndex],hair=HAIR[hairIndex];
  const g=new THREE.Group(), rig=new THREE.Group();g.add(rig);
  g.name='Shop customer: '+look.id;rig.scale.x=look.w;
  softBox(rig,.43,.58,.278,.047,look.top,0,1.14,0,true);
  softBox(rig,.406,.095,.252,.024,look.trim,0,.886,0);
  shape(rig,ball,skin,0,1.459,0,.067,.108,.068);
  if(look.detail==='duffle')duffle(rig,look);
  else if(look.detail==='scarf')scarf(rig,look);
  else if(look.detail==='knit'){
    for(const y of [1.046,1.085])softBox(rig,.358,.019,.012,.004,look.trim,0,y,-.141);
    softBox(rig,.17,.028,.027,.009,look.trim,0,1.428,-.119);
  } else {
    const zip=look.detail==='zip' ? 0xdfbb84 : 0xd7b58b;
    softBox(rig,.016,.449,.018,.004,zip,0,1.098,-.144);
    for(const side of [-1,1]){
      const lapel=softBox(rig,.088,.12,.021,.009,look.trim,side*.075,1.362,-.141);
      lapel.rotation.z=side*-.38;
      softBox(rig,.094,.063,.022,.008,look.trim,side*.129,look.detail==='jacket' ? 1.196 : 1.025,-.145);
    }
  }

  const legs=[-1,1].map(side=>{
    const g=new THREE.Group();g.position.set(side*.117,.83,0);rig.add(g);
    softBox(g,.174,.653,.181,.035,look.pants,0,-.337,.01,true);
    softBox(g,.181,.12,.263,.029,look.boots || shoe,0,-.725,-.046);
    softBox(g,.187,.034,.269,.012,sole,0,-.803,-.047);
    return g;
  });
  const arms=[-1,1].map(side=>{
    const g=new THREE.Group();g.position.set(side*.262,1.401,0);rig.add(g);
    softBox(g,.15,.397,.166,.035,look.top,side*.046,-.158,.006,true).rotation.z=side*.06;
    softBox(g,.128,.26,.139,.028,look.top,side*.067,-.443,.003);
    softBox(g,.135,.052,.145,.018,look.trim,side*.067,-.564,.002);
    if(look.detail==='duffle')softBox(g,.137,.019,.147,.006,0xd7b276,side*.067,-.552,.003);
    const hand=new THREE.Group();hand.position.set(side*.067,-.61,-.006);g.add(hand);
    shape(hand,ball,skin,0,-.011,0,.052,.061,.041);
    g.hand=hand;
    return g;
  });
  const head=makeHead(rig,look,skin,hair);
  g.scale.setScalar(size);
  return {g,legs,arms,head,s:size,appearance};
}
