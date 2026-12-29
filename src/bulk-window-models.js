import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Produktionsfönster: verklig öppning, glas, bakomliggande arbetsutrymme.
// Gemensam geometri och material delas mellan värld och katalogbilder.
const mat=(color,roughness=.55,metalness=.2,more={})=>{
  const m=new T.MeshStandardMaterial({color,roughness,metalness,...more});m.color.convertSRGBToLinear();if(m.emissive)m.emissive.convertSRGBToLinear();return m;
};
const steel=mat(0xa6afaa,.4,.48),innerSteel=mat(0x7d8b86,.39,.48,{side:T.DoubleSide}),darkSteel=mat(0x46534d,.65,.38),rim=mat(0x252e2e,.56,.27),
  bolt=mat(0xb7bbb4,.38,.55),usedSteel=mat(0x8e9185,.78,.4),usedPaint=mat(0x777e47,.78,.19),
  olive=mat(0x687541,.5,.28),heavy=mat(0x465b42,.58,.35),teal=mat(0x24434a,.42,.4),
  bone=mat(0xd8dcd3,.43,.32),yellow=mat(0xeebc3b,.5,.25),rust=mat(0xa47c45,.83,.10),
  amber=mat(0xffcb70,.35,.08,{emissive:0xffae44,emissiveIntensity:.72}),
  cyan=mat(0x67d9e7,.35,.07,{emissive:0x39cfe4,emissiveIntensity:.65}),
  raw=mat(0xb18348,.74,.02),peeled=mat(0xe8c98c,.55,.01),
  pit=mat(0x343b37,.85,.08),gaugeFace=mat(0xdedbc8,.77,.03),
  red=mat(0xca5638,.55,.03),green=mat(0x86bb58,.52,.06);
const glass=new T.MeshPhysicalMaterial({color:0xc9d9d7,roughness:.13,metalness:0,clearcoat:.75,transparent:true,opacity:.11,depthWrite:false,side:T.DoubleSide});
glass.color.convertSRGBToLinear();
const glare=new T.MeshBasicMaterial({color:0xe6f5f4,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide});
const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,20),potatoGeo=new T.SphereGeometry(1,12,8),cache=new Map();
function geom(k,make){if(!cache.has(k))cache.set(k,make());return cache.get(k);}
function mesh(g,geometry,material,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;}
const box=(g,m,x,y,z,w,h,d)=>mesh(g,cube,m,x,y,z,w,h,d);
const cyl=(g,m,x,y,z,r,h)=>mesh(g,cylinder,m,x,y,z,r,h,r);
const sphere=(g,m,x,y,z,sx,sy,sz)=>mesh(g,potatoGeo,m,x,y,z,sx,sy,sz);
function round(g,m,x,y,z,w,h,d,r=.05){return mesh(g,geom(['round',w,h,d,r].join('/'),()=>new RoundedBoxGeometry(w,h,d,2,r)),m,x,y,z);}
function roundedPath(path,w,h,r){
  const x=-w/2,y=-h/2;
  path.moveTo(x+r,y);path.lineTo(x+w-r,y);path.quadraticCurveTo(x+w,y,x+w,y+r);
  path.lineTo(x+w,y+h-r);path.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  path.lineTo(x+r,y+h);path.quadraticCurveTo(x,y+h,x,y+h-r);path.lineTo(x,y+r);path.quadraticCurveTo(x,y,x+r,y);
  return path;
}
function apertureFrame(g,material,w,h,r,thick,z,margin){
  const key=['frame',w,h,r,thick,margin].join('/');
  const geo=geom(key,()=>{
    const shape=roundedPath(new T.Shape(),w+2*margin,h+2*margin,r+margin);
    shape.holes.push(roundedPath(new T.Path(),w,h,r));
    return new T.ExtrudeGeometry(shape,{depth:thick,curveSegments:5,bevelEnabled:true,bevelThickness:.018,bevelSize:.018,bevelSegments:1,steps:1});
  });
  return mesh(g,geo,material,0,0,z);
}
const specs={1:{width:1.04,height:.91,depth:1.42,outer:1.64},2:{width:1.63,height:1.25,depth:1.42,outer:2.08},3:{width:1.90,height:1.40,depth:1.42,outer:2.35},4:{width:2.13,height:1.40,depth:1.42,outer:2.57}};
export function buildBulkChamber(g,tier,opts={}){
  const spec=specs[tier]||specs[2],width=opts.windowWidth||spec.width,height=opts.windowHeight||spec.height,depth=spec.depth;
  const chamber=new T.Group();chamber.name='bulkInspectionChamber';chamber.position.set(0,2.06,.08);g.add(chamber);
  const y=height/2,outer=spec.outer,wall=tier===1?usedSteel:tier===4?teal:steel;
  // Frontens metallring har ett verkligt hål. Sidor och rygg ligger bakom detta,
  // aldrig en blå eller ogenomskinlig hel panel över maskinens arbetsmaterial.
  round(chamber,darkSteel,0,0,-.79,outer-.16,height+.28,.15,.06);
  round(chamber,wall,0,-y-.14,0,outer,height*.15,.1+.95,.05);
  for(const s of [-1,1]){
    const sideX=s*(width/2+.16);
    round(chamber,wall,sideX,0,-.07,.27,height+.25,1.50,.07);
  }
  round(chamber,wall,0,y+.14,-.07,outer,.25,1.50,.07);
  if(tier===1||tier===3){
    // Rundad yttre trumma, avslutad bakom öppningens front.
    const r=tier===1?.79:1.04;
    const arc=geom('shell:'+tier,()=>new T.CylinderGeometry(r,r,height+.22,32,1,true,Math.PI*.40,Math.PI*1.20));
    mesh(chamber,arc,wall,0,0,-.09);
    cyl(chamber,tier===1?usedPaint:olive,0,y+.28,-.05,r+.02,.21);
    for(const q of [-1,0,1]){
      const ring=geom('band:'+tier,()=>new T.CylinderGeometry(r+.015,r+.015,.052,32,1,true,Math.PI*.40,Math.PI*1.20));
      mesh(chamber,ring,rim,0,q*(height+.15)*.37,-.09);
    }
    cyl(chamber,steel,0,y+.48,-.19,.18,.30);
    cyl(chamber,bolt,0,y+.65,-.19,.22,.055);
  }else{
    round(chamber,tier===4?bone:olive,0,y+.29,-.04,outer,.25,1.40,.09);
    if(tier===2){cyl(chamber,steel,0,y+.54,-.22,.19,.27);box(chamber,olive,0,y+.39,-.10,.64,.19,.90);}
    else{
      round(chamber,teal,0,y+.45,.08,outer*.84,.23,1.11,.08);
      box(chamber,cyan,0,y+.44,.64,outer*.53,.055,.025);
    }
  }
  const frontR=Math.min(height*.21,.19),margin=tier===1?.13:.16;
  apertureFrame(chamber,tier===4?bone:wall,width+.19,height+.17,frontR+.02,.095,.59,margin);
  apertureFrame(chamber,rim,width,height,frontR,.087,.74,.105);
  // Små skruvar runt fönstret bevarar den industriella infästningen.
  for(const x of [-width*.39,0,width*.39])for(const s of [-1,1])cyl(chamber,bolt,x,s*(y+.047),.855,.032,.025).rotation.x=Math.PI/2;
  for(const s of [-1,1])cyl(chamber,bolt,s*(width/2+.052),0,.855,.032,.025).rotation.x=Math.PI/2;
  const pane=mesh(chamber,geom(['pane',width,height,frontR].join('/'),()=>new T.ShapeGeometry(roundedPath(new T.Shape(),width,height,frontR),6)),glass,0,0,.79);
  pane.name='bulkInspectionGlass';pane.renderOrder=2;
  for(const s of [-1,1]){
    const glint=box(chamber,glare,s*width*.29,height*.27,.800,width*.18,.023,.009);glint.rotation.z=.33;glint.renderOrder=3;
    round(chamber,amber,s*width*.24,y-.065,.57,width*.24,.047,.09,.014);
  }
  if(tier===3){
    for(const s of [-1,1]){
      box(chamber,heavy,s*(width/2+.25),-.035,-.08,.22,height+.5,1.45);
      box(chamber,yellow,s*(width/2+.25),-y-.075,.66,.23,.27,.12);
      const brace=box(chamber,heavy,s*(width/2+.18),y+.21,-.03,.22,.36,1.45);brace.rotation.z=s*.42;
    }
  }else if(tier===4){
    for(const s of [-1,1])round(chamber,bone,s*(width/2+.23),-.16,-.02,.22,height+.36,1.47,.07);
  }
  // Ett eget utrymme för rörliga processdelar, samma koordinater i varje fabrik.
  const interior=new T.Group();interior.name='bulkWindowInterior';chamber.add(interior);
  return {interior,width,height,depth,windowW:width,windowH:height,pane};
}
function analogPanel(g,dynamic){
  round(g,usedPaint,.50,.75,1.08,.85,.42,.15,.035);
  cyl(g,rim,.30,.76,1.18,.142,.054).rotation.x=Math.PI/2;
  cyl(g,gaugeFace,.30,.76,1.211,.117,.025).rotation.x=Math.PI/2;
  const needle=box(dynamic,red,.30,.79,1.228,.018,.155,.012);needle.rotation.z=-.42;
  for(let i=0;i<5;i++){const a=(i-2)*.55;box(g,rim,.30+Math.sin(a)*.09,.76+Math.cos(a)*.09,1.23,.017,.024,.009).rotation.z=-a;}
  cyl(g,rim,.72,.75,1.19,.102,.10).rotation.x=Math.PI/2;return needle;
}
const controlProgress=n=>n.id==='preview'?.55:n.job?Math.max(0,Math.min(1,1-n.job.remaining/Math.max(.001,n.job.total))):n.output>0?1:0;
export function buildBulkWindowControls(g,tier){
  const dynamic=new T.Group();dynamic.name='inspectionControlProgress';g.add(dynamic);
  if(tier===1){const needle=analogPanel(g,dynamic);return {moving:[[dynamic,'x',0]],update:n=>{needle.rotation.z=1.05-controlProgress(n)*2.1;}};}
  const x=tier===4?0:.78,z=tier===3?1.31:1.16;
  round(g,tier===4?teal:steel,x,.75,z,.69,.49,.11,.08);
  round(g,rim,x,.75,z+.07,.60,.39,.07,.045);
  const lights=Array.from({length:5},(_,i)=>box(dynamic,darkSteel,x+(i-2)*.091,.848,z+.115,.075,.069,.023));
  for(const [i,m] of [green,steel,red].entries())cyl(g,m,x+(i-1)*.16,.674,z+.12,.057,.037).rotation.x=Math.PI/2;
  box(g,yellow,0,1.31,1.03,.50,.067,.11);
  return {moving:[[dynamic,'x',0]],update:n=>{const p=controlProgress(n);lights.forEach((v,i)=>v.material=p>=(i+1)/lights.length?green:darkSteel);}};
}
function robotArm(interior,s,width,height){
  const base=new T.Group();base.name='inspectionRobotArm';base.position.set(s*width*.39,-height*.34,.40);interior.add(base);
  round(base,teal,0,-.02,0,.26,.23,.29,.035);
  const shoulder=new T.Group();shoulder.position.y=.12;base.add(shoulder);
  cyl(shoulder,teal,0,0,0,.13,.17).rotation.x=Math.PI/2;
  cyl(shoulder,yellow,0,0,.095,.081,.035).rotation.x=Math.PI/2;
  const upper=height*.36,lower=height*.27;
  round(shoulder,bone,0,upper*.50,0,.137,upper,.14,.045);
  const elbow=new T.Group();elbow.position.y=upper;shoulder.add(elbow);
  cyl(elbow,teal,0,0,0,.104,.15).rotation.x=Math.PI/2;
  cyl(elbow,yellow,0,0,.085,.064,.03).rotation.x=Math.PI/2;
  round(elbow,bone,0,lower*.5,0,.12,lower,.12,.038);
  const claw=new T.Group();claw.position.y=lower;elbow.add(claw);
  box(claw,teal,0,.015,0,.18,.105,.15);
  const jaws=[-1,1].map(q=>box(claw,steel,q*.07,.10,0,.045,.15,.07));
  const pose=(t)=>{shoulder.rotation.z=s*(.43+.17*Math.sin(t));elbow.rotation.z=s*(1.16+.38*Math.cos(t));claw.rotation.z=s*.62;for(let i=0;i<2;i++)jaws[i].position.x=(i?1:-1)*(.055+.025*(.5+.5*Math.sin(t)));};
  pose(s);return {base,pose};
}
export function buildBulkPeeler(g,tier,n){
  const chamber=buildBulkChamber(g,tier,{kind:'peel'}),{interior,width,height}=chamber;
  const controls=buildBulkWindowControls(g,tier);
  const radius=height*.43,drumLength=width*.95;
  // Öppen bakre halva av den perforerade arbetsvalsen; skenor roterar
  // framför den synliga bakre ytan och bakom det klara inspektionsglaset.
  const arc=geom(['innerDrum',width,height].join('/'),()=>new T.CylinderGeometry(radius,radius,drumLength,24,1,true,Math.PI*.47,Math.PI*1.06));
  const lining=mesh(interior,arc,innerSteel,0,-.015,-.10);lining.rotation.z=Math.PI/2;
  const axis=new T.Group();axis.name='peelingDrum';axis.position.set(0,-.015,-.10);interior.add(axis);
  for(let i=0;i<5;i++){
    const a=2*Math.PI*i/5;
    const rib=box(axis,steel,0,Math.sin(a)*radius*.92,Math.cos(a)*radius*.92,drumLength*.89,.026,.043);rib.rotation.x=-a;
  }
  // Perforeringarna ligger PÅ trummans konkava yta, inte på en flat
  // bakpanel. Mörka runda försänkningar följer krökningen i tydliga rader.
  for(let i=0;i<8;i++)for(let j=0;j<7;j++){
    const a=(j-3)*.33;
    const hole=cyl(interior,pit,(i-3.5)*drumLength*.105,Math.sin(a)*radius*.945,-.10-Math.cos(a)*radius*.945,.027,.014);
    hole.rotation.x=Math.PI/2+a;
  }
  for(const s of [-1,1]){
    const side=geom(['rimDrum',width,height].join('/'),()=>new T.CylinderGeometry(radius*.98,radius*.98,.045,24,1,true,Math.PI*.47,Math.PI*1.06));
    const ring=mesh(interior,side,darkSteel,s*drumLength*.43,-.015,-.10);ring.rotation.z=Math.PI/2;
  }
  const crop=new T.Group();crop.name='peelingPotatoes';interior.add(crop);
  const count=[0,5,7,9,10][tier],sizes=Array.from({length:count},(_,i)=>.112+(i%3)*.009);
  const potatoes=sizes.map((r,i)=>{
    const p=sphere(crop,i%3===0?peeled:raw,0,0,0,r*1.1,r*.86,r*.92);p.name='inspectionPotato';return p;
  });
  const arms=tier===4?[-1,1].map(s=>robotArm(interior,s,width,height)):[];
  let phase=0;
  const update=(state,active,dt)=>{
    controls.update(state);
    if(active)phase+=Math.min(.10,Math.max(0,dt||0))*2.4;
    const preview=state.id==='preview',job=state.job,loaded=preview||!!job||state.input>0||state.output>0;
    const progress=preview ? .48 : job?1-job.remaining/Math.max(.001,job.total):state.input>0?0:1;
    crop.visible=loaded;
    const fraction=preview||job?1:Math.min(1,Math.max(state.input||0,state.output||0)/Math.max(1,[0,12,24,48,96][tier]));
    for(let i=0;i<potatoes.length;i++){
      const p=potatoes[i],a=i*2.399963;
      p.visible=i<Math.max(1,Math.ceil(fraction*count));
      p.material=progress>(i+.5)/count?peeled:raw;
      const t=phase+a,cols=Math.ceil(count/2),row=Math.floor(i/cols);
      const x=((i%cols)/Math.max(1,cols-1)-.5)*width*.65+(row ? .035 : -.035);
      const z=(row?-.04:.18)+.05*Math.cos(t);
      const bottom=-.015-Math.sqrt(Math.max(0,radius*radius-(z+.10)**2));
      // De flesta potatisarna vilar mot trummans botten. Enstaka potatisar
      // lyfts kort av valsens kam och faller sedan tillbaka ned i batchen.
      const lift=job||preview?Math.max(0,(Math.sin(t)-.74)/.26)*height*.34:0;
      p.position.set(x+.021*Math.sin(t),bottom+sizes[i]*.84+lift,z);
      p.rotation.set(t*.72,a,t*.4);
    }
    if(active)axis.rotation.x=phase*.62;
    if(active)for(let i=0;i<arms.length;i++)arms[i].pose(phase*1.12+i*2.1);
  };
  update(n,false,0);
  return {update,moving:[[axis,'x',0],[crop,'x',0],...arms.map(a=>[a.base,'x',0]),...controls.moving]};
}
