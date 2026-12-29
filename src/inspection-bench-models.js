import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {M,mat,box,cyl,mesh,ctex} from './engine.js';
import {CHECK_SCALE} from './handstations.js';
import {benchLayout,trayLayout,trayCell,TOP} from './station-space.js';
import {manualStationLevel} from './config.js';

// Riktiga arbetsytor, inte nya kolliderare. Vågens siktyta och diskens
// IN/OUT-brickor använder fortfarande gemensamma koordinater.
export const INSPECTION_RINSE={x:0,y:.995,z:.81};
export const INSPECTION_PAIR=Object.freeze([[-.105,.995,.81],[.105,.995,.81]]);
const olive=M(0x687746,{metalness:.26,roughness:.65}),old=M(0x7d7a50,{metalness:.22,roughness:.8}),
  dark=M(0x354037,{metalness:.22}),steel=M(0xb8c4c6,{metalness:.63,roughness:.38,side:T.DoubleSide}),
  wornSteel=M(0x8c9794,{metalness:.47,roughness:.72,side:T.DoubleSide}),
  yellow=M(0xe4b436,{roughness:.6}),cream=M(0xe7d9bb,{roughness:.9}),
  wood=M(0xb17a43,{roughness:.83,metalness:0}),rubber=M(0x343b33,{roughness:.85}),
  bristle=M(0xe6cc8b,{roughness:.94,metalness:0}),stiff=M(0xd0a75c,{roughness:.82,metalness:0}),
  water=M(0x6daece,{roughness:.15,metalness:.05,transparent:true,opacity:.66,depthWrite:false,side:T.DoubleSide}),
  waterline=M(0xc5e4e9,{roughness:.3,transparent:true,opacity:.52,depthWrite:false}),
  streamMat=M(0xa6e1ef,{transparent:true,opacity:.50,depthWrite:false,roughness:.25}),
  soil=M(0x9c6e3a,{roughness:.9}),clean=M(0xd8b57d,{roughness:.75}),red=M(0xb44630);
const cache=new Map();
const geo=(k,create)=>{if(!cache.has(k))cache.set(k,create());return cache.get(k);};
const round=(p,m,x,y,z,w,h,d,r=.012)=>mesh(geo([w,h,d,r].join('/'),()=>new RoundedBoxGeometry(w,h,d,2,r)),m,x,y,z,p);
const pipe=(p,pts,r=.017,m=steel)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),16,r,8,false),m,0,0,0,p);
const torus=(p,m,x,y,z,r,t)=>{const a=mesh(geo(['torus',r,t].join('/'),()=>new T.TorusGeometry(r,t,8,32)),m,x,y,z,p);a.rotation.x=-Math.PI/2;return a;};
function display(p,tex,x,y,z,w,h,angle=-.58){
  round(p,dark,x,y-.009,z-.013,w+.025,h+.018,.025,.007).rotation.x=angle;
  const screen=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  screen.position.set(x,y,z);screen.rotation.x=angle;screen.name='Inspection quality display';p.add(screen);
}
function dial(p,x,y,z){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.x=-.38;p.add(g);
  cyl(.062,.062,.025,rubber,0,0,0,g,24).rotation.x=Math.PI/2;
  cyl(.052,.052,.006,cream,0,0,.016,g,24).rotation.x=Math.PI/2;
  for(let i=0;i<9;i++){
    const a=-2.25+i*.56;
    box(.003,.009,.002,dark,Math.sin(a)*.042,Math.cos(a)*.042,.02,g).rotation.z=-a;
  }
  const needle=new T.Group();needle.position.set(0,0,.023);g.add(needle);box(.004,.045,.003,red,0,.019,0,needle);
  const pivot=cyl(.007,.007,.004,steel,0,0,.025,g,12);pivot.rotation.x=Math.PI/2;
  return {needle};
}
function scale(p,tex,level){
  const {x,y,z}=CHECK_SCALE,analog=level===1;
  const body=round(p,analog?old:dark,x,.947,z,.32,.052,.29,.012);body.name=analog?'Analog scale housing':'Digital scale housing';
  for(const s of [-1,1])for(const q of [-1,1])box(.04,.012,.04,rubber,s*.125,.928,z+q*.10,p);
  const platform=round(p,steel,x,y-.0075,z,analog?.27:.30,.015,analog?.218:.245,.006);platform.name='Inspection scale platform';
  if(analog){
    // Låg fysisk våg håller den handhållna potatisen på exakt samma höjd.
    // Den analoga visaren står på fronten; den lilla kvalitetsrutan försvinner aldrig.
    round(p,old,-.062,.992,1.303,.14,.12,.064,.012);
    const gauge=dial(p,-.062,1.006,1.344);
    display(p,tex,.096,.982,1.33,.142,.054,-.52);
    return {platform,needle:gauge.needle};
  }
  display(p,tex,-.026,.976,1.317,.198,.064);
  for(const [i,m] of [olive,yellow].entries())round(p,m,.105+i*.036,.973,1.311,.026,.018,.018,.004);
  return {platform,needle:null};
}
function basin(p,level){
  const r=level===1?.125:.139,h=level===1?.075:.088,z=INSPECTION_RINSE.z,bottom=.925;
  const shell=mesh(geo(['bowl',r,h].join('/'),()=>new T.CylinderGeometry(r,r*.78,h,32,1,true)),level===1?wornSteel:steel,0,bottom+h/2,z,p);
  mesh(geo(['bowl-bottom',r].join('/'),()=>new T.CircleGeometry(r*.78,32)),steel,0,bottom+.004,z,p).rotation.x=-Math.PI/2;
  torus(p,steel,0,bottom+h,z,r-.003,.006);
  mesh(geo(['bowl-water',r].join('/'),()=>new T.CircleGeometry(r*.9,32)),water,0,bottom+h-.013,z,p).rotation.x=-Math.PI/2;
  torus(p,waterline,0,bottom+h-.012,z,r*.48,.0017);
  torus(p,waterline,.019,bottom+h-.012,z-.008,r*.26,.0013);
  shell.name='Rinse basin';
}
function rectangularTub(p,level){
  const w=level===4?.475:.337,d=level===4?.264:.242,z=INSPECTION_RINSE.z,base=.923,rim=1.038,h=rim-base;
  round(p,steel,0,base+.008,z,w,.016,d,.011);
  for(const s of [-1,1]){
    round(p,steel,s*(w/2-.008),base+h/2,z,.017,h,d,.007);
    round(p,steel,0,base+h/2,z+s*(d/2-.008),w,h,.017,.007);
    round(p,steel,s*(w/2-.005),rim,z,.024,.016,d,.007);
    round(p,steel,0,rim,z+s*(d/2-.005),w,.016,.024,.007);
  }
  box(w-.036,.003,d-.036,water,0,1.007,z,p);
  for(const x of (level===4?[-.105,.105]:[0])){
    torus(p,waterline,x,1.009,z,.045,.0019);
    torus(p,waterline,x+.006,1.01,z-.007,.070,.0014);
  }
  const tapX=level===4?-.187:-.115;
  const maxY=level===4?1.267:1.205;
  cyl(.027,.027,.014,steel,tapX,rim+.006,z-.10,p,18);
  pipe(p,[[tapX,rim+.005,z-.10],[tapX,maxY-.042,z-.10],[tapX,maxY,z-.078],[level===4?0:-.01,maxY,z-.030],[level===4?0:-.01,maxY-.025,z]],level===4?.018:.013);
  const endY=maxY-.025;
  cyl(level===4?.043:.019,level===4?.033:.016,.026,steel,0,endY,z,p,20);
  if(level===4){cyl(.042,.042,.009,yellow,0,endY+.019,z,p,20);cyl(.027,.027,.012,yellow,tapX,1.15,z-.10,p,18);}
  else{cyl(.015,.015,.029,steel,tapX,maxY+.012,z-.08,p,16);round(p,yellow,tapX,maxY+.034,z-.08,.067,.013,.013,.006);}
  const stream=new T.Group();stream.name=level===4?'Trough shower':'Tub tap stream';stream.position.set(0,1.01,z);p.add(stream);
  if(level===4){
    for(let i=0;i<9;i++){
      const a=i*2.399963,dx=Math.sin(a)*.105,dz=Math.cos(a)*.048;
      const from=new T.Vector3(0,endY-1.023,0),to=new T.Vector3(dx,.005,dz);
      const h=from.distanceTo(to),mid=from.clone().lerp(to,.5);
      const drop=mesh(geo(['spray',h.toFixed(3)].join('/'),()=>new T.CylinderGeometry(.0025,.0017,h,6)),streamMat,mid.x,mid.y,mid.z,stream);
      drop.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),from.clone().sub(to).normalize());
    }
  }else{
    cyl(.005,.007,endY-1.012,streamMat,0,(endY-1.01)/2-.006,0,stream,8);
  }
  stream.visible=false;
  return stream;
}
function rinseSplash(p){
  const g=new T.Group();g.name='Basin rinse splash';g.position.set(0,1.01,INSPECTION_RINSE.z);p.add(g);
  for(let i=0;i<5;i++){const a=i*2.399;const d=mesh(geo('splash-drop',()=>new T.SphereGeometry(.008,8,5)),streamMat,Math.sin(a)*.051,.012+(i%3)*.008,Math.cos(a)*.051,g);d.scale.y=1.4;}
  g.visible=false;return g;
}
function brush(p,level){
  const g=new T.Group();g.name=level===1?'Wooden potato brush':'Ergonomic stiff potato brush';p.add(g);
  round(g,level===1?wood:olive,0,.024,0,.129,.026,.062,.009);
  if(level>1){
    const grip=pipe(g,[[-.045,.028,0],[-.038,.052,0],[.038,.052,0],[.045,.028,0]],.014,dark);
    round(g,cream,0,.054,0,.045,.012,.021,.005);
  }
  for(let i=0;i<7;i++)for(let j=0;j<3;j++)
    cyl(.0055,.0067,level===1?.019:.025,level===1?bristle:stiff,(i-3)*.016,level===1?.004:.001,(j-1)*.018,g,7);
  g.position.set(-.19,.998,1.015);return g;
}
export function buildInspectionModels(parent){
  const g=new T.Group();g.name='Manual inspection models';parent.add(g);
  const tex=ctex(256,96,c=>{c.fillStyle='#0d1a10';c.fillRect(0,0,256,96);});
  const variants=[];
  for(let level=1;level<=4;level++){
    const group=new T.Group();group.name='Inspection level '+level;g.add(group);
    const S=scale(group,tex,level);
    let stream;
    if(level<3){basin(group,level);stream=rinseSplash(group);}else stream=rectangularTub(group,level);
    variants.push({group,...S,brush:brush(group,level),stream});
  }
  const I={g,tex,w:-1,variants,level:0};
  I.update=level=>{
    level=Math.max(1,Math.min(4,level|0));if(I.level===level)return;
    for(let i=0;i<variants.length;i++)variants[i].group.visible=i===level-1;
    Object.assign(I,variants[level-1]);I.level=level;I.w=-1;
  };
  I.update(1);return I;
}
// En faktisk låg hylla, bänkskiva och skåpdetaljer. Bänkens originala
// IN/OUT och arbetsytor är identiska på alla fyra varianter.
export function addInspectionBenchDetails(s,p,{name="Inspection",store="insBenchDetails",peeling=false,steelAt3=false}={}){
  const q=benchLayout(s),{x,z,w,d,front}=q;
  const g=new T.Group();g.name=name+' furniture details';p.add(g);
  const groups=[];
  for(let level=1;level<=4;level++){
    const a=new T.Group();a.name=name+' furniture level '+level;g.add(a);groups.push(a);
    if(level===2||level===4||(steelAt3&&level===3))box(w-.008,.005,d-.008,steel,x,TOP+.002,z,a);
    box(w-.16,.055,d-.165,level===1||(level===3&&!steelAt3)?wood:steel,x,.272,z,a);
    for(const t of [-1,1]){
      box(.064,.093,.069,yellow,x+t*(w/2-.025),TOP-.039,front-.022,a);
      cyl(.014,.014,.016,steel,x+t*(w/2-.078),.78,front-.024,a,12).rotation.x=Math.PI/2;
    }
    if(level<=2){
      cyl(.095,.074,.15,level===1?wornSteel:steel,x-w*.25,.374,z+.02,a,20);
      torus(a,steel,x-w*.25,.449,z+.02,.093,.004);
      round(a,cream,x-w*.02,.323,z+.04,.16,.047,.14,.013);
      round(a,cream,x-w*.02,.365,z+.04,.16,.041,.14,.013);
      box(.025,.003,.138,olive,x-w*.02,.387,z+.04,a);
      // Tom reservlåda under bordet, inte ett ytterligare inventory.
      const bx=x+w*.25;
      box(.25,.023,.20,wood,bx,.31,z+.03,a);
      for(const v of [-1,1]){
        for(let i=0;i<2;i++){box(.25,.038,.014,wood,bx,.347+i*.05,z+.03+v*.094,a);box(.014,.038,.20,wood,bx+v*.119,.347+i*.05,z+.03,a);}
      }
    }else{
      const count=level===4?2:1;
      for(let i=0;i<count;i++){
        const xx=count===1?x-w*.25:x+(i-.5)*w*.48,ww=w*.34;
        round(a,dark,xx,.51,front-.082,ww+.034,.41,.075,.015);
        round(a,olive,xx,.51,front-.032,ww,.383,.052,.013);
        round(a,steel,xx,.62,front+.004,.145,.024,.024,.008);
        for(let j=0;j<3;j++)round(a,dark,xx,.405+j*.032,front+.001,ww*.59,.013,.010,.004);
      }
      round(a,cream,x-w*.40,.57,front-.015,.13,.255,.033,.014);
      box(.13,.027,.035,olive,x-w*.40,.48,front+.002,a);
    }
  }
  const D={g,groups,level:0,update(level){level=Math.max(1,Math.min(4,level|0));if(this.level===level)return;for(let i=0;i<groups.length;i++)groups[i].visible=i===level-1;this.level=level;}};
  if(peeling){
    const bin=new T.Group();bin.name=name==='Peeling'?'Peel scraps bin (decorative)':name==='Frying'?'Frying waste bin (decorative)':name==='Seasoning'?'Seasoning waste bin (decorative)':'Cutting scraps bin (decorative)';g.add(bin);
    round(bin,olive,x,.46,front-.16,.23,.31,.23,.018);
    round(bin,dark,x,.61,front-.16,.19,.018,.19,.009);
    for(const q of [-1,1]){round(bin,yellow,x+q*.111,.62,front-.16,.025,.023,.24,.006);round(bin,yellow,x,.62,front-.16+q*.112,.24,.023,.025,.006);}
    round(bin,cream,x,.49,front-.033,.095,.074,.012,.007);
    for(let i=0;i<4;i++)box(.008,.04,.008,dark,x+(i-1.5)*.016,.49,front-.025,bin);
  }
  D.update(manualStationLevel(s));s[store]=D;return D;
}
// Produktbildens exempelvaror är uteslutande lokala dekorationsmeshes.
// Den riktiga spelstationen använder bara sina faktiska potatisobjekt.
export function populateInspectionPreview(s,p,level){
  for(const side of ['in','out']){
    const t=trayLayout(s,side);
    for(let i=0;i<3;i++){const [x,y,z]=trayCell(t,i);mesh(geo('sample-potato',()=>new T.SphereGeometry(1,12,8)),side==='in'?soil:clean,x,y+.047,z,p).scale.set(.055,.041,.046);}
  }
  if(level>=3){
    const slots=level===4?INSPECTION_PAIR:[[0,.995,.81]];
    for(const [x,y,z] of slots)mesh(geo('sample-potato',()=>new T.SphereGeometry(1,12,8)),soil,x,y+.022,z,p).scale.set(.061,.048,.052);
    s.insG.stream.visible=level===4;
  }
}
