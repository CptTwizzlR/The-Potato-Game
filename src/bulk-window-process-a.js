// Arbetsdelar bakom inspektionsglaset. Alla föremål är enbart visuell representation
// av nodens auktoritativa jobb. Samma kammare och dockor används av alla fyra nivåer.
import * as T from 'three';
import {bulkNodeSpec,bulkTier} from './bulk-production.js';

const mat=(c,rough=.52,metal=.12)=>{
  const m=new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal*.65});
  m.color.convertSRGBToLinear();return m;
};
const steel=mat(0xb6c4c0,.33,.62), dark=mat(0x46534c,.63,.36),
  brush=mat(0x577c79,.82,.05), brass=mat(0xcfaa63,.52,.33),
  raw=mat(0xad7945,.72), washed=mat(0xc39559,.39), peeled=mat(0xe4c993,.65),
  slice=mat(0xf4deae,.74), fried=mat(0xe3aa38,.58), seasoned=mat(0xcd802a,.74),
  spice=mat(0xa56527,.85), oil=mat(0xa47428,.22,.12), pool=mat(0x4ea2a4,.29,.12),
  bubble=mat(0xf7dc91,.24,.05), spray=mat(0x8ddde8,.24,.1);
const geom={
  box:new T.BoxGeometry(1,1,1),
  cyl:new T.CylinderGeometry(1,1,1,16),
  ball:new T.SphereGeometry(1,12,8),
  ring:new T.TorusGeometry(1,.11,8,24),
  shell:new T.CylinderGeometry(1,1,1,24,1,true,Math.PI/2,Math.PI)
};
const cutShell=mat(0x74827c,.43,.50);
cutShell.side=T.DoubleSide;
function mesh(g,geometry,material,x,y,z,sx=1,sy=1,sz=1){
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;
}
const box=(g,m,x,y,z,w,h,d)=>mesh(g,geom.box,m,x,y,z,w,h,d);
const cyl=(g,m,x,y,z,r,h)=>mesh(g,geom.cyl,m,x,y,z,r,h,r);
const sphere=(g,m,x,y,z,w,h,d)=>mesh(g,geom.ball,m,x,y,z,w,h,d);
function groupAt(g,x=0,y=0,z=0){const p=new T.Group();p.position.set(x,y,z);g.add(p);return p;}
function railTray(g,x,y,z,w,d){
  box(g,steel,x,y,z,w,.06,d);
  for(const s of [-1,1]){
    box(g,dark,x+s*w/2,y+.065,z,.046,.16,d);
    box(g,dark,x,y+.065,z+s*d/2,w,.16,.046);
  }
}
function rotorBars(g,m,n,r,width){
  // En enda instansritning för borstar/tänder kring varje roterande axel.
  const a=new T.InstancedMesh(geom.box,m,n);const d=new T.Object3D();
  for(let i=0;i<n;i++){
    const q=i*Math.PI*2/n;d.position.set(0,r*Math.cos(q),r*Math.sin(q));d.rotation.set(q,0,0);d.scale.set(width,.065,.043);d.updateMatrix();a.setMatrixAt(i,d.matrix);
  }
  a.instanceMatrix.needsUpdate=true;a.frustumCulled=false;g.add(a);
}
const clamp=v=>T.MathUtils.clamp(v,0,1);
function jobClock(n){
  const job=n?.job;
  if(!job||!(job.qty>0))return {work:false,phase:0,elapsed:0,qty:0};
  const elapsed=Math.max(0,job.total-job.remaining),phase=clamp(elapsed/Math.max(.001,job.total));
  return {work:true,phase,elapsed,qty:job.qty};
}
function countFor(n,max,tier){
  const qty=n?.job?.qty||0,capacity=bulkNodeSpec(n)?.batch||12;
  return Math.min(max,Math.max(1,Math.ceil(qty/capacity*max)));
}
function washView(g,tier){
  railTray(g,0,-.55,0,1.76,1.12);
  box(g,pool,0,-.465,0,1.66,.08,.98);
  // Två borstvalsar på kullager, skyddsplåt och sprutramp.
  const rollers=[];
  for(const z of [-.40,.30]){
    const a=groupAt(g,0,-.12,z);
    cyl(a,brush,0,0,0,.17,1.56).rotation.z=Math.PI/2;
    rotorBars(a,brass,12,.17,1.54);
    for(const x of [-.82,.82])cyl(g,steel,x,-.12,z,.215,.11).rotation.z=Math.PI/2;
    rollers.push(a);
  }
  box(g,steel,0,.43,-.11,1.61,.10,.10);
  for(const x of [-.73,.73])box(g,steel,x,.07,-.12,.08,.79,.08);
  const deposits=groupAt(g),jets=groupAt(g);
  const potatoes=[],drops=[];
  const max=4+tier;
  for(let i=0;i<max;i++){
    const a=sphere(deposits,raw,0,0,0,.135,.105,.115);potatoes.push(a);
  }
  for(let i=0;i<7;i++){
    const x=-.68+i*.22;cyl(g,steel,x,.355,-.10,.036,.095);
    drops.push(sphere(jets,spray,x,0,-.04,.023,.082,.023));
  }
  const moving=[...rollers,deposits,jets].map(o=>[o,'x',0]);
  return {moving,update(n){
    const c=jobClock(n);deposits.visible=c.work;jets.visible=c.work;
    rollers.forEach((v,i)=>v.rotation.x=c.work?c.elapsed*(i?-.95:1.05):0);
    const count=countFor(n,max,tier);
    potatoes.forEach((p,i)=>{
      p.visible=c.work&&i<count;p.material=c.phase>.55?washed:raw;
      p.position.set(-.65+(i%4)*.43+.06*Math.sin(c.elapsed*2+i),-.34+.035*Math.sin(c.elapsed*3+i),.04+(i>3?.16:0));
      p.rotation.set(0,c.elapsed*1.1+i,c.elapsed*1.6+i*.4);
    });
    drops.forEach((d,i)=>{d.position.y=.30-((c.elapsed*2.7+i*.17)%1)*.64;});
  }};
}
function sliceView(g,tier){
  // Matningsbana till en roterande kapskiva och ett underliggande uppsamlingskar.
  railTray(g,0,-.55,0,1.79,1.04);
  const feed=box(g,dark,-.50,-.20,-.08,.72,.09,.69);feed.rotation.z=-.12;
  box(g,steel,-.50,-.12,-.42,.74,.12,.07);
  box(g,steel,-.50,-.12,.26,.74,.12,.07);
  box(g,dark,.24,.34,-.16,.52,.29,.58);
  cyl(g,steel,.24,.16,-.16,.16,.35).rotation.x=Math.PI/2;
  const blade=groupAt(g,.24,.02,.08);
  cyl(blade,steel,0,0,0,.39,.055).rotation.x=Math.PI/2;
  cyl(blade,dark,0,0,.041,.09,.04).rotation.x=Math.PI/2;
  // Tänderna markerar att det faktiskt är en skärande skiva.
  const teeth=new T.InstancedMesh(geom.box,brass,14),dummy=new T.Object3D();
  for(let i=0;i<14;i++){
    const p=i*Math.PI*2/14;dummy.position.set(.387*Math.cos(p),.387*Math.sin(p),0);
    dummy.rotation.z=p;dummy.scale.set(.075,.045,.045);dummy.updateMatrix();teeth.setMatrixAt(i,dummy.matrix);
  }
  teeth.instanceMatrix.needsUpdate=true;teeth.frustumCulled=false;blade.add(teeth);
  const pieces=groupAt(g),cut=groupAt(g);
  const source=[],output=[],max=tier+4;
  for(let i=0;i<4;i++)source.push(sphere(pieces,peeled,0,0,0,.145,.12,.12));
  for(let i=0;i<max;i++)output.push(cyl(cut,slice,0,0,0,.124,.037));
  return {moving:[blade,pieces,cut].map(o=>[o,'x',0]),update(n){
    const c=jobClock(n);pieces.visible=cut.visible=c.work;blade.rotation.z=c.work?-c.elapsed*3.1:0;
    const pass=(c.elapsed*.46)%1;
    source.forEach((p,i)=>{
      p.visible=c.work&&i<Math.min(4,Math.max(1,countFor(n,max,tier)-Math.floor(c.phase*3)));
      p.position.set(-.75+((pass+i*.27)%1)*.74,-.08+.02*Math.sin(i+c.elapsed),-.11+(i%2)*.12);
      p.rotation.z=c.elapsed*.6+i*.2;
    });
    output.forEach((p,i)=>{
      p.visible=c.work&&i<Math.min(max,Math.ceil(c.phase*countFor(n,max,tier)));
      p.position.set(.31+(i%3)*.18,-.46+(Math.floor(i/3))*.04,.12+((i%2)-.5)*.24);
      p.rotation.set(.13*Math.sin(i),i*1.4,.15*Math.cos(i));
    });
  }};
}
function fryView(g,tier){
  // Varm olja i ett invändigt rostfritt kar med nedsänkt, perforerad korg.
  railTray(g,0,-.56,0,1.82,1.14);
  box(g,oil,0,-.45,0,1.69,.13,1.00);
  box(g,dark,0,-.23,-.52,1.73,.13,.095);
  for(const x of [-.83,.83])box(g,steel,x,-.25,0,.07,.45,1.08);
  const basket=groupAt(g,0,-.35,0);
  for(let i=0;i<8;i++)box(basket,steel,-.68+i*.19,-.13,0,.023,.043,.86);
  for(const z of [-.43,.43])box(basket,steel,0,-.025,z,1.56,.19,.04);
  for(const x of [-.77,.77])box(basket,steel,x,-.025,0,.04,.19,.86);
  for(const x of [-.65,.65])box(basket,steel,x,.24,-.39,.075,.45,.075);
  box(g,dark,0,.49,-.40,1.66,.14,.23);
  const chips=groupAt(basket),bubbles=groupAt(g),max=5+tier;
  const food=[],foam=[];
  for(let i=0;i<max;i++)food.push(cyl(chips,slice,0,0,0,.13,.039));
  for(let i=0;i<7;i++)foam.push(sphere(bubbles,bubble,0,0,0,.04,.035,.04));
  return {moving:[basket,bubbles].map(o=>[o,'x',0]),update(n){
    const c=jobClock(n);chips.visible=bubbles.visible=c.work;
    // Korgen lyfts strax före slutet, men står kvar i styrningarna.
    basket.position.y=-.35+(c.work?Math.max(0,(c.phase-.80)/.20)*.50:0);
    const count=countFor(n,max,tier);
    food.forEach((p,i)=>{
      p.visible=c.work&&i<count;p.material=c.phase>.52?fried:slice;
      p.position.set(-.61+(i%4)*.39,.015+.033*Math.sin(c.elapsed*3+i),-.23+Math.floor(i/4)*.30);
      p.rotation.set(.18*Math.sin(c.elapsed+i),i*.8,.14*Math.cos(i+c.elapsed*.8));
    });
    foam.forEach((p,i)=>{
      p.visible=c.work&&c.phase<.84;
      const t=(c.elapsed*1.7+i*.19)%1;
      p.position.set(-.68+(i%4)*.43,-.36+t*.23,-.20+Math.floor(i/4)*.34);
      p.scale.setScalar(.024+t*.021);
    });
  }};
}
function seasonView(g,tier){
  // Genomskuren trumma med roterande fram- och bakringar, synlig bottenbädd
  // och medbringare. Ingen hel cylinder som skulle dölja chipsen bakom glaset.
  const cradle=groupAt(g,0,-.04,-.04);cradle.rotation.z=-.06;
  const back=mesh(cradle,geom.shell,cutShell,0,0,0,.51,1.68,.51);back.rotation.z=Math.PI/2;
  // Cylinderhalvan ligger bakom siktlinjen, inte framför innehållet.
  const drum=groupAt(cradle);
  for(const x of [-.78,.78]){
    mesh(drum,geom.ring,steel,x,0,0,.48,.48,.48).rotation.y=Math.PI/2;
    cyl(drum,dark,x,0,-.34,.12,.12).rotation.z=Math.PI/2;
  }
  // Två tydliga medbringare lyfter bädden och släpper åter till botten.
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    const fin=box(drum,steel,0,Math.sin(a)*.41,Math.cos(a)*.41,1.46,.065,.064);fin.rotation.x=-a;
  }
  box(g,steel,0,.48,-.10,.44,.20,.45);
  cyl(g,brass,0,.32,.01,.095,.15);
  railTray(g,0,-.58,0,1.73,.98);
  const food=groupAt(cradle),dust=groupAt(cradle),pieces=[],particles=[],max=5+tier;
  for(let i=0;i<max;i++)pieces.push(cyl(food,fried,0,0,0,.13,.036));
  for(let i=0;i<7;i++)particles.push(sphere(dust,spice,0,0,0,.023,.023,.023));
  return {moving:[drum,food,dust].map(o=>[o,'x',0]),update(n){
    const c=jobClock(n);food.visible=dust.visible=c.work;
    drum.rotation.x=c.work?c.elapsed*1.25:0;
    const count=countFor(n,max,tier);
    pieces.forEach((p,i)=>{
      const t=(c.elapsed*.55+i*.19)%1;
      p.visible=c.work&&i<count;p.material=c.phase>.45?seasoned:fried;
      p.position.set(-.63+(i%4)*.40,-.36+Math.sin(t*Math.PI)*.17,.08+Math.sin(t*Math.PI*2)*.14+(i>3?.10:0));
      p.rotation.set(t*1.7,i*.8,t*2);
    });
    particles.forEach((p,i)=>{
      const t=(c.elapsed*2.4+i*.17)%1;
      p.visible=c.work&&c.phase<.82;p.position.set(-.12+i*.04,.26-t*.56,.07+Math.sin(i)*.08);
    });
  }};
}

const builders={wash:washView,slice:sliceView,fry:fryView,season:seasonView};
// Lokala kammarens mått hämtas från det gemensamma chassit. Procedurdelarna är
// normaliserade till 2.0 × 1.4 × 1.32 och ligger innanför den främre rutan.
export function buildBulkProcessA(interior,kind,tier=2,{width=2,height=1.4,depth=1.32}={}){
  if(!Object.hasOwn(builders,kind))return null;
  const root=groupAt(interior);root.name='bulkProcess:'+kind;
  root.scale.set(width/2,height/1.4,depth/1.32);
  const result=builders[kind](root,bulkTier(tier));
  // Även nybyggda tomma maskiner har ett helt tomt, stillastående arbetsutrymme.
  result.update({kind,tier,job:null},false,0);
  return {...result,root};
}
