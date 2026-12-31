import * as THREE from 'three';
import {home3Material,finishedBoxGeometry} from './neighborhood-home3-finish.js';
import {createHome2Furniture} from './neighborhood-home2-finish.js';
import {villaMaterial,villaGlass,villaShadow,villaDresser,buildVillaBathroom} from './neighborhood-home4-finish.js';
import {craftMaterial,craftWorkshop,craftExterior} from './neighborhood-home5-finish.js';
const palette={trim:0xeee0bf,stone:0x8e8576,mortar:0x5c5b53,wood:0xb88650,woodDark:0x845d39,glass:0x9cafad,glassDark:0x638088,green:0x496b4f,soil:0x82734b,lawn:0x9ab060,leaf:0x698b47,purple:0xb9a2c4,white:0xefe9d7,plaster:0xe9d9b8,metal:0x4f5654};
const boxGeo=new THREE.BoxGeometry(1,1,1),cylGeo=new THREE.CylinderGeometry(1,1,1,12),sphereGeo=new THREE.SphereGeometry(1,10,7),petalGeo=new THREE.SphereGeometry(1,6,4);
export const HOME_SPECS=[
 {id:2,name:'Red family house',w:7.5,d:6.2,floors:2,story:2.38,roofRise:1.75,roofAxis:'z',wall:0xa64c34,roof:0x464d51,siding:'vertical',door:0x3e6154,doorX:3.1},
 {id:3,name:'Blue cottage + garage',w:6.8,d:5.2,floors:1,story:2.55,roofRise:1.80,roofAxis:'x',wall:0x778d9b,roof:0x515e65,siding:'horizontal',door:0x416456,doorX:3.75},
 {id:4,name:'Cream country villa',w:9.1,d:7.2,floors:2,story:2.48,roofRise:1.95,roofAxis:'x',wall:0xe0c69e,roof:0xaa6745,siding:'plaster',door:0x4d704e,doorX:4.55},
 {id:5,name:'Yellow craftsman house',w:6.0,d:6.9,floors:2,story:2.28,roofRise:1.75,roofAxis:'z',wall:0xd9a43c,roof:0x3d5a50,siding:'vertical',door:0x566648,doorX:4.6}
];
export function createHome(parent,s,{site=false,finish=true,clearance=true}={}){
 const villa=s.id===4&&finish,craft=s.id===5&&finish,furnished=villa||craft,polished=s.id===3||furnished;
 const space=clearance&&[3,4,5].includes(s.id);
 const {w,d,story,floors,wall:wallC,roof:roofC,roofRise,roofAxis,id}=s;const ground=.24,eave=ground+story*floors;const root=new THREE.Group();root.name='Home '+id+' · '+s.name;parent.add(root);
 const model={root},vf=furnished?createHome2Furniture(model):null;
 const grounds=new THREE.Group(),roof=new THREE.Group(),details=new THREE.Group(),annex=new THREE.Group();root.add(grounds,roof,details,annex);grounds.name='Lot and garden';roof.name='Roof system';details.name='Exterior details';annex.name='Extensions';
 const lv=Array.from({length:floors},(_,i)=>{let g=new THREE.Group(),walls=new THREE.Group(),furn=new THREE.Group(),high=new THREE.Group();g.name='Level '+(i+1);g.position.y=ground+i*story;g.add(walls,high,furn);root.add(g);return {g,walls,high,furn};});
 const matCache=new Map(),colliders=[[],[]],doors=[],regions=[{x0:0,x1:w,z0:0,z1:d,name:'Main house'}],rooms=[];
 const S=floors>1?{x0:w*.56-.56,x1:w*.56+.56,z0:d*.22,z1:d*.79}:null;
 lv.forEach((l,i)=>Object.assign(l,{floor:i,ox:0,oz:0}));
 function rect(f,x,z,W,D,tag='furniture'){if(W>0&&D>0)colliders[f].push({x0:x-W/2,x1:x+W/2,z0:z-D/2,z1:z+D/2,tag});}
 function edge(l,axis,fixed,a,q,tag='wall'){if(q-a<.001)return;let ox=l.ox||0,oz=l.oz||0,f=l.floor||0;if(axis==='x')rect(f,ox+(a+q)/2,oz+fixed,q-a,.13,tag);else rect(f,ox+fixed,oz+(a+q)/2,.13,q-a,tag);}
 function room(f,name,x,z){rooms.push({floor:f,name,x,z});}
 
 function material(c){if(!matCache.has(c))matCache.set(c,craft?craftMaterial(c):villa?villaMaterial(c):polished?home3Material(c):new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:.83}));return matCache.get(c);}
 function mesh(g,geo,c,x,y,z,W,H,D,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,material(c));m.position.set(x,y,z);m.scale.set(W,H,D);m.rotation.set(rx,ry,rz);g.add(m);return m;}
 const b=(g,c,x,y,z,W,H,D,rx=0,ry=0,rz=0)=>mesh(g,boxGeo,c,x,y,z,W,H,D,rx,ry,rz);
 const bevel=(g,c,x,y,z,W,H,D,r=.025,rx=0,ry=0,rz=0)=>polished?mesh(g,finishedBoxGeometry(W,H,D,r),c,x,y,z,1,1,1,rx,ry,rz):b(g,c,x,y,z,W,H,D,rx,ry,rz);
 const ball=(g,c,x,y,z,r,h=r)=>mesh(g,sphereGeo,c,x,y,z,r,h,r);
 const cyl=(g,c,x,y,z,r,h,rx=0,ry=0,rz=0)=>mesh(g,cylGeo,c,x,y,z,r,h,r,rx,ry,rz);
 // Varje befintlig möbel får en lokal visuell reservgrupp och samma Blender-del
 // som hotellet. Positioner och kollisioner förblir skapade av husets grundplan.
 function assetGroup(parent,name,asset,x,z,scale=[1,1,1],turn=0,tint=null,y=0){
  if(!furnished)return parent;
  const g=new THREE.Group();g.name='Residential '+name;parent.add(g);
  vf.staticPart(g,asset,x,y,z,scale,turn,tint);return g;
 }
 const tint=(c,a)=>new THREE.Color(c).multiplyScalar(a).getHex();
 function face(g,c,axis,fixed,u,y,W,H,T,offset=0){return axis==='x'?b(g,c,u,y,fixed+offset,W,H,T):b(g,c,fixed+offset,y,u,T,H,W);}
 function spans(a,q,holes){let edges=[a,q,...holes.flatMap(o=>[Math.max(a,o.a),Math.min(q,o.b)]).filter(x=>x>a&&x<q)].sort((a,b)=>a-b);return edges.slice(0,-1).map((a,i)=>[a,edges[i+1]]).filter(([a,q])=>q-a>.001&&!holes.some(o=>(a+q)/2>o.a&&(a+q)/2<o.b));}
 function window(g,axis,fixed,a,q,lo,hi,sign,shutters=false){const u=(a+q)/2,W=q-a,H=hi-lo,off=sign*.12;
  if(furnished){
   const pane=face(g,palette.glass,axis,fixed,u,(lo+hi)/2,W-.025,H-.025,.025,0);pane.material=villaGlass;
  }else{
   face(g,palette.glassDark,axis,fixed,u,(lo+hi)/2,W,H,.06,sign*.02);
   for(let i=0;i<2;i++)face(g,i?palette.glass:0x829b9e,axis,fixed,a+W*(i+.5)/2,(lo+hi)/2,W/2-.06,H-.07,.035,sign*.06);
  }
  for(const x of [a-.045,q+.045,u])face(g,palette.trim,axis,fixed,x,(lo+hi)/2,.095,H+.18,.105,off);
  for(const y of [lo-.045,hi+.045,(lo+hi)/2])face(g,palette.trim,axis,fixed,u,y,W+.18,.09,.11,off);
  face(g,palette.trim,axis,fixed,u,lo-.11,W+.30,.09,.27,off);
  // Interior-facing sash and sill, so windows read as real frames from both sides.
  for(const x of [a-.035,q+.035,u])face(g,palette.trim,axis,fixed,x,(lo+hi)/2,.072,H+.12,.075,-sign*.135);
  for(const yy of [lo-.035,hi+.035,(lo+hi)/2])face(g,palette.trim,axis,fixed,u,yy,W+.13,.072,.077,-sign*.135);
  face(g,palette.trim,axis,fixed,u,lo-.08,W+.22,.075,.22,-sign*.14);

  if(polished){
   for(const direction of [-1,1]){
    const f=sign*direction*.175;
    for(const xx of [a+.028,q-.028])face(g,0xcabc9e,axis,fixed,xx,(lo+hi)/2,.043,H-.03,.042,f);
    for(const yy of [lo+.024,hi-.024])face(g,0xcabc9e,axis,fixed,u,yy,W-.04,.042,.044,f);
   }
   face(g,0xdac6a0,axis,fixed,u,lo-.135,W+.32,.048,.29,off);
   if(furnished){
    face(g,0xf2e5cb,axis,fixed,u,hi+.125,W+.31,.085,.16,sign*.12);
    face(g,0xbca78c,axis,fixed,u,lo-.166,W+.28,.030,.12,sign*.13);
    for(const v of [a-.084,q+.084])face(g,0xd4c0a0,axis,fixed,v,(lo+hi)/2,.035,H+.13,.045,sign*.171);
   }
   if(shutters)for(const xx of [a-.25,q+.25]){
    for(const yy of [lo+.10,hi-.1])face(g,0x53756b,axis,fixed,xx,yy,.29,.066,.04,sign*.18);
   }
  }
  if(shutters)for(const x of [a-.25,q+.25]){face(g,s.door,axis,fixed,x,(lo+hi)/2,.32,H+.12,.075,off);for(let y=lo+.08;y<hi;y+=.16)face(g,tint(s.door,.77),axis,fixed,x,y,.27,.014,.025,sign*.167);}
 }
 function door(g,axis,fixed,a,q,h,sign,color=s.door,garage=false,level=null,label='Door'){
  let W=q-a,u=(a+q)/2;
  for(let x of [a-.055,q+.055])face(g,palette.trim,axis,fixed,x,h/2,.12,h+.12,.16,sign*.10);
  face(g,palette.trim,axis,fixed,u,h+.045,W+.22,.14,.16,sign*.10);
  const pivot=new THREE.Group(),panel=new THREE.Group();pivot.position.set(axis==='x'?a:fixed,0,axis==='x'?fixed:a);const rot=axis==='x'?0:-Math.PI/2;pivot.rotation.y=rot;g.add(pivot);pivot.add(panel);
  const off=axis==='x'?sign:-sign, leafSign=off;
  b(panel,color,W/2,h/2,0,W-.035,h,.10);
  if(garage){for(let j=0;j<7;j++)b(panel,palette.woodDark,(j+.5)*W/7,h/2,leafSign*.061,.025,h-.12,.025);for(let j=0;j<4;j++){b(panel,polished?0x9caead:palette.glass,W*(j+.5)/4,h-.36,leafSign*.065,W/4-.095,.32,.025);if(polished){b(panel,0xd4b989,W*(j+.5)/4,h-.36,leafSign*.094,.049,.35,.035);b(panel,0xd4b989,W*(j+.5)/4,h-.53,leafSign*.093,W/4-.04,.048,.035);}}}
  else{for(let side of [-1,1]){b(panel,tint(color,.73),W/2,.55,side*.056,W-.25,.65,.025);b(panel,color,W/2,.55,side*.073,W-.35,.55,.03);if(label!=='Interior'){if(!polished){b(panel,palette.trim,W/2,h-.50,side*.056,.36,.38,.03);b(panel,palette.glass,W/2,h-.50,side*.075,.27,.29,.03);}
    else{bevel(panel,0xdac6a0,W/2,h-.50,side*.065,.29,.29,.04,.012,0,0,Math.PI/4);bevel(panel,0x93aeb3,W/2,h-.50,side*.090,.22,.22,.025,.009,0,0,Math.PI/4);}}else b(panel,tint(color,.83),W/2,1.56,side*.058,W-.25,.57,.022);ball(panel,0xc3a068,W-.14,1.0,side*.095,.043);}}
  if(polished){
   if(garage){for(const side of [-1,1]){for(const px of [W*.16,W*.84])for(const yy of [.28,h-.68])bevel(panel,0x48504f,px,yy,side*.074,.22,.055,.04,.012);for(const px of [W*.46,W*.54])bevel(panel,0x48504f,px,1.02,side*.075,.048,.24,.065,.018);}}
   else if(label!=='Interior'){for(const side of [-1,1]){bevel(panel,0xbcae90,W-.15,1.02,side*.067,.085,.20,.045,.009);bevel(panel,0xd2ac62,W-.14,1.02,side*.10,.11,.036,.055,.012);}}
  }
  const ox=level?.ox||0,oz=level?.oz||0;
  let v={floor:level?.floor||0,axis,fixed:fixed+(axis==='x'?oz:ox),a:a+(axis==='x'?ox:oz),q:q+(axis==='x'?ox:oz),x:(axis==='x'?u:fixed)+ox,z:(axis==='x'?fixed:u)+oz,pivot,panel,rot,turn:off,h,garage,open:false,label};
  doors.push(v);return v;
 }
 function toggleDoor(v,open=!v.open){v.open=open;if(v.garage){v.panel.scale.y=open?.045:1;v.panel.position.y=open?v.h*.955:0;}else v.pivot.rotation.y=v.rot+(open?v.turn*(v.openAngle||Math.PI/2):0);}
 const opening=(u,ww,lo=.85,hi=2.03,kind='window')=>({a:u-ww/2,b:u+ww/2,lo,hi,kind});
 function facade(level,axis,fixed,a,q,H,holes,sign,color=wallC,siding=s.siding,shutters=id===4||id===3||craft){
  let g=level.walls,hiG=level.high;for(let [lo,hi] of spans(a,q,holes.filter(o=>o.kind==='door'||o.kind==='passage'||o.kind==='garage')))edge(level,axis,fixed,lo,hi);let ys=[0,H,...holes.flatMap(o=>[o.lo,o.hi])].filter(y=>y<=H).sort((a,b)=>a-b);
  for(let j=0;j<ys.length-1;j++){let lo=ys[j],hi=ys[j+1];if(hi-lo<.001)continue;for(let [x,z] of spans(a,q,holes.filter(o=>(lo+hi)/2>o.lo&&(lo+hi)/2<o.hi))){
    // Split at waist height so cutaways reveal a real floor plan.
    for(let [yl,yh] of lo<1.02&&hi>1.02?[[lo,1.02],[1.02,hi]]:[[lo,hi]]){let gr=yl>=1.02?hiG:g;face(gr,palette.plaster,axis,fixed,(x+z)/2,(yl+yh)/2,z-x,yh-yl,.145,-sign*.055);face(gr,color,axis,fixed,(x+z)/2,(yl+yh)/2,z-x,yh-yl,.035,sign*.028);}
  }}
  // Subtle shadow lines, actual plank sections interrupted at window/door openings.
  if(craft&&siding==='vertical'){
   // Locklistbrädor med egna skarvar och kapningar runt öppningar.
   for(let p=a,j=0;p<q-.02;p+=.22,j++){const end=Math.min(q,p+.22),u=(p+end)/2;
    for(const [lo,hi] of spans(0,H,holes.filter(o=>u>o.a-.105&&u<o.b+.105).map(o=>({a:o.lo,b:o.hi}))))for(const [yl,yh] of lo<1.02&&hi>1.02?[[lo,1.02],[1.02,hi]]:[[lo,hi]]){
     const gr=yl>=1.02?hiG:g;face(gr,tint(color,[1.06,1.00,1.10,1.035,1.075][j%5]),axis,fixed,u,(yl+yh)/2,end-p-.008,yh-yl,.025,sign*.066);
     face(gr,tint(color,.89),axis,fixed,p+.019,(yl+yh)/2,.035,yh-yl,.039,sign*.083);
    }
   }
   for(const [lo,hi] of spans(a,q,holes.filter(o=>o.lo===0))){face(g,0xd6c6a9,axis,fixed,(lo+hi)/2,.115,hi-lo,.17,.048,-sign*.135);face(g,0xb6a06b,axis,fixed,(lo+hi)/2,.61,hi-lo,.035,.021,-sign*.138);}
  }else if(siding==='vertical')for(let u=a+.22;u<q-.08;u+=.22){for(let [lo,hi] of spans(0,H,holes.filter(o=>u>o.a&&u<o.b).map(o=>({a:o.lo,b:o.hi})))){for(let [yl,yh] of lo<1.02&&hi>1.02?[[lo,1.02],[1.02,hi]]:[[lo,hi]])face(yl>=1.02?hiG:g,tint(color,.72),axis,fixed,u,(yl+yh)/2,.019,yh-yl,.013,sign*.050);}}
  if(siding==='horizontal'&&!polished)for(let y=.20;y<H;y+=.205)for(let [lo,hi] of spans(a,q,holes.filter(o=>y>o.lo&&y<o.hi)))face(y>=1.02?hiG:g,tint(color,.68),axis,fixed,(lo+hi)/2,y,hi-lo,.018,.018,sign*.05);
  if(siding==='horizontal'&&polished){
   // Brädorna har ett eget djup, förskjutna skarvar och kapningar runt öppningar.
   for(let j=0;j<Math.ceil(H/.205);j++){
    const lo=j*.205,hi=Math.min(H,lo+.205),ys=[lo,hi,1.02,...holes.flatMap(o=>[o.lo,o.hi])].filter(y=>y>=lo&&y<=hi).sort((a,b)=>a-b);
    for(let k=0;k<ys.length-1;k++){
     const y0=ys[k],y1=ys[k+1],y=(y0+y1)/2;if(y1-y0<.005)continue;
     for(const [x0,x1] of spans(a,q,holes.filter(o=>y>o.lo&&y<o.hi))){
      const gr=y>=1.02?hiG:g,col=tint(color,[1.11,1.045,1.08,1.0,1.14][j%5]);
      face(gr,col,axis,fixed,(x0+x1)/2,y,x1-x0-.002,y1-y0-.004,.038,sign*.057);
      if(Math.abs(y0-lo)<.001)face(gr,tint(color,.78),axis,fixed,(x0+x1)/2,y0+.012,x1-x0,.021,.018,sign*.079);
     }
    }
   }
   for(const [x0,x1] of spans(a,q,holes.filter(o=>o.lo===0)))face(g,0xd2bd98,axis,fixed,(x0+x1)/2,.115,x1-x0,.17,.065,-sign*.135);
  }
  if(villa){
   // Kalkputsens gesimser, hörnstenar och invändiga bröstpaneler. Öppningarna
   // kapas, inklusive passagen till uterummet och dörren till verandan.
   const main=level.ox===0&&level.oz===0;
   if(main){
    for(const y of [.13,H-.09])for(const [lo,hi] of spans(a,q,holes.filter(o=>y>o.lo&&y<o.hi)))face(y>1.02?hiG:g,0xf2e5cb,axis,fixed,(lo+hi)/2,y,hi-lo,.10,.08,sign*.055);
    for(const p of [a+.11,q-.11])for(let n=0,y=.18;y<H-.10;y+=.31,n++)face(y>1.02?hiG:g,n%2?0xeedbc0:0xe6cfad,axis,fixed,p,y,n%2?.28:.36,.275,.08,sign*.059);
   }
   for(const [lo,hi] of spans(a,q,holes.filter(o=>o.lo===0))){
    face(g,0xd0b899,axis,fixed,(lo+hi)/2,.33,hi-lo,.54,.017,-sign*.135);
    face(g,0x9b7856,axis,fixed,(lo+hi)/2,.63,hi-lo,.055,.046,-sign*.151);
    for(let p=lo+.20;p<hi-.05;p+=.44)face(g,0xba9e7d,axis,fixed,p,.34,.031,.51,.025,-sign*.149);
   }
  }
  if(!polished)for(let p of [a+.055,q-.055])face(hiG,palette.trim,axis,fixed,p,H/2,.125,H,.12,sign*.065);
  else if(axis==='x')for(const p of [a,q])bevel(hiG,palette.trim,p,H/2,fixed,.16,H,.19,.012);
  for(let [lo,hi] of spans(a,q,holes.filter(o=>o.lo===0)))face(g,palette.trim,axis,fixed,(lo+hi)/2,.06,hi-lo,.12,.08,sign*.06);
  for(let o of holes){if(o.kind==='window')window(hiG,axis,fixed,o.a,o.b,o.lo,o.hi,sign,shutters);else if(o.kind==='passage'){for(let t of [o.a-.045,o.b+.045])face(hiG,palette.trim,axis,fixed,t,o.hi/2,.095,o.hi,.12,sign*.08);face(hiG,palette.trim,axis,fixed,(o.a+o.b)/2,o.hi+.04,o.b-o.a+.18,.08,.12,sign*.08);}else door(hiG,axis,fixed,o.a,o.b,o.hi,sign,o.color,o.kind==='garage',level,o.kind==='garage'?'Garage door':level.ox===0&&level.oz===0&&axis==='x'&&fixed===d?'Front door':level.kind==='shed'?'Shed door':level.kind==='workshop'?'Workshop door':'Door');}
 }
 function gable(g,x0,z0,W,D,y,rise,axis,c){
   const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(axis==='z'?W:D,0);sh.lineTo((axis==='z'?W:D)/2,rise);sh.closePath();const geom=new THREE.ExtrudeGeometry(sh,{depth:.14,bevelEnabled:false});
   for(let j=0;j<2;j++){let m=new THREE.Mesh(geom,material(c));if(axis==='z')m.position.set(x0,y,z0+(j?D-.07:-.07));else{m.rotation.y=-Math.PI/2;m.position.set(x0+(j?W+.07:.07),y,z0);}g.add(m);}
   if(polished&&!furnished&&c!==palette.trim)for(let j=0;j<2;j++)for(let h=0;h<rise;h+=.205){
    const high=Math.min(h+.19,rise),wide=(axis==='z'?W:D)*(1-high/rise);
    if(wide<.02)continue;
    const sg=j?1:-1,center=axis==='z'?x0+W/2:z0+D/2,fix=axis==='z'?z0+(j?D:0):x0+(j?W:0);
    face(g,tint(c,[1.02,1.09,1.045][Math.round(h/.205)%3]),axis==='z'?'x':'z',fix,center,y+(h+high)/2,wide,high-h,.035,sg*.117);
   }
 }
 function pitched(g,x0,z0,W,D,y,rise,axis,c,withTiles=true,wallColor=wallC){
  gable(g,x0,z0,W,D,y,rise,axis,wallColor);
  const half=(axis==='z'?W:D)/2,run=half+.30,angle=Math.atan2(rise,half),L=Math.hypot(run,Math.tan(angle)*run),cross=(axis==='z'?D:W)+.55,cy=y+rise-Math.tan(angle)*run/2;
  for(let sign of [-1,1]){
    let cx=x0+W/2+(axis==='z'?sign*run/2:0),cz=z0+D/2+(axis==='x'?sign*run/2:0);
    let rx=axis==='x'?sign*angle:0,rz=axis==='z'?-sign*angle:0;
    b(g,c,cx,cy,cz,axis==='z'?L:cross,.14,axis==='z'?cross:L,rx,0,rz);
    // Standing seams for green roof, staggered slate/terracotta strips for others.
    if(!polished)for(let p=-cross/2+.24;p<cross/2;p+=id===5?.49:.64){b(g,tint(c,.73),cx+(axis==='x'?p:0),cy+.081,cz+(axis==='z'?p:0),axis==='z'?L:.028,.025,axis==='z'?.028:L,rx,0,rz);}
    if(withTiles&&id!==5&&!polished)for(let t=.39;t<L-.2;t+=.42){let dist=t*Math.cos(angle),yy=y+rise-t*Math.sin(angle)+.086;
       b(g,tint(c,.78),x0+W/2+(axis==='z'?sign*dist:0),yy,z0+D/2+(axis==='x'?sign*dist:0),axis==='z'?.021:cross,.017,axis==='z'?cross:.021,rx,0,rz);}
    if(craft){
     // Falsad grön plåt med svagt olika panelnyanser och verkligt utskjutande fogar.
     let n=0;for(let p=-cross/2;p<cross/2-.02;p+=.43,n++){const q=Math.min(cross/2,p+.43),u=(p+q)/2;
      b(g,[0x3d5a50,0x536d60,0x536d60,0x687a6b][n%4],cx+(axis==='x'?u:0),cy+.092,cz+(axis==='z'?u:0),axis==='z'?L:q-p-.015,.035,axis==='z'?q-p-.015:L,rx,0,rz);
      b(g,0x48504f,cx+(axis==='x'?p+.012:0),cy+.121,cz+(axis==='z'?p+.012:0),axis==='z'?L:.027,.045,axis==='z'?.027:L,rx,0,rz);
     }
    }else if(polished){
     // Överlappande skifferpannor med förskjuten fog; tre närliggande nyanser.
     const rows=Math.ceil(L/.43),pitch=L/rows;
     for(let row=0;row<rows;row++){
      const along=(row+.5)*pitch,dist=along*Math.cos(angle),yy=y+rise-along*Math.sin(angle)+.119;
      for(let n=-1;n<Math.ceil(cross/.54)+1;n++){
       const low=Math.max(-cross/2,-cross/2+n*.54+(row%2)*.27),high=Math.min(cross/2,-cross/2+(n+1)*.54+(row%2)*.27);
       if(high-low<.025)continue;const p=(low+high)/2,cc=tint(c,[1.05,1.10,1.08,1.13,1.02][(row*13+(n+5)*3)%5]);
       b(g,cc,x0+W/2+(axis==='z'?sign*dist:p),yy,z0+D/2+(axis==='x'?sign*dist:p),axis==='z'?pitch-.016:high-low-.012,.04,axis==='z'?high-low-.012:pitch-.016,rx,0,rz);
      }
     }
    }
    // Cream fascia boards follow the slope at both gable ends.
    for(let q of [-1,1])b(g,palette.trim,cx+(axis==='x'?q*cross/2:0),cy-.025,cz+(axis==='z'?q*cross/2:0),axis==='z'?L:.12,.19,axis==='z'?.12:L,rx,0,rz);
    let gutterY=y-.13,gutterX=x0+W/2+(axis==='z'?sign*run:0),gutterZ=z0+D/2+(axis==='x'?sign*run:0);if(polished)cyl(g,0x48504f,gutterX,gutterY,gutterZ,.060,cross,axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0);else b(g,palette.metal,gutterX,gutterY,gutterZ,axis==='z'?.10:cross,.12,axis==='z'?cross:.10);
  }
  b(g,c,x0+W/2,y+rise+.04,z0+D/2,axis==='z'?.17:cross,.15,axis==='z'?cross:.17);
 }
 function lean(g,x0,z0,W,D,y,drop,axis,c){let run=axis==='x'?W:D,ang=Math.atan2(drop,run),L=Math.hypot(run+.35,drop+.08);
  b(g,c,x0+W/2,y-drop/2,z0+D/2,axis==='x'?L:W+.35,.14,axis==='x'?D+.35:L,axis==='z'?ang:0,0,axis==='x'?-ang:0);for(let i=.2;i<(axis==='x'?D:W);i+=.47)b(g,tint(c,.72),x0+(axis==='x'?W/2:i),y-drop/2+.09,z0+(axis==='z'?D/2:i),axis==='x'?L:.025,.022,axis==='x'?.025:L,axis==='z'?ang:0,0,axis==='x'?-ang:0);
  b(g,palette.trim,x0+W/2,y-drop-.06,z0+D+.11,W+.36,.18,.12);
 }
 function foundation(g,x0,z0,W,D){b(g,palette.stone,x0+W/2,ground/2,z0+D/2,W+.14,ground,D+.14);
  if(polished){for(let j=0;j<Math.ceil(W/.48);j++){let lo=j*.48,hi=Math.min(W,lo+.48);for(const z of [z0-.078,z0+D+.078])b(g,[0x948a79,0xa39784,0x998e7c][j%3],x0+(lo+hi)/2,ground/2,z,hi-lo-.012,ground-.025,.042);}
   for(let j=0;j<Math.ceil(D/.48);j++){let lo=j*.48,hi=Math.min(D,lo+.48);for(const x of [x0-.078,x0+W+.078])b(g,[0x948a79,0xa39784,0x998e7c][j%3],x,ground/2,z0+(lo+hi)/2,.042,ground-.025,hi-lo-.012);}return;}
 for(let x=x0+.34;x<x0+W;x+=.57)for(let z of [z0-.078,z0+D+.078])b(g,palette.mortar,x,ground/2,z,.015,ground,.013);for(let z=z0+.30;z<z0+D;z+=.55)for(let x of [x0-.078,x0+W+.078])b(g,palette.mortar,x,ground/2,z,.013,ground,.015);}
 function chimney(x,z){b(roof,furnished?0xa65d3b:palette.stone,x,eave+roofRise*.68,z,.62,1.48,.65);
 if(furnished){const y0=eave+roofRise*.68-.73;for(let j=0;j<9;j++){const y=y0+.085+j*.16;for(const dx of [-.32,.32])b(roof,0xd6c6a9,x+dx,y-.078,z,.015,.013,.66);for(const dz of [-.332,.332]){b(roof,0xd6c6a9,x,y-.078,z+dz,.63,.013,.014);for(let n=0;n<3;n++)b(roof,0xc0ad8e,x-.23+n*.23+(j%2)*.07,y,z+dz,.009,.14,.012);}}}b(roof,palette.trim,x,eave+roofRise*.68+.77,z,.80,.16,.82);for(let dx of [-.16,.16])cyl(roof,0xa65d3b,x+dx,eave+roofRise*.68+.95,z,.12,.27);}
 function bush(g,x,z,r=.32,y=0){for(let i=0;i<5;i++)ball(g,i%2?palette.leaf:0x7d994d,x+(i-2)*r*.43,y+r*.48+Math.sin(i)*r*.12,z+Math.cos(i*2)*r*.35,r*.70,r*.68);}
 function flowers(g,x,z,y=0,W=.84){
  if(polished){bevel(g,0x926e48,x,y+.10,z,W,.20,.30,.015);bevel(g,0xa77b4f,x,y+.20,z,W+.035,.05,.33,.018);
   for(let j=0;j<5;j++){const xx=x+(j-2)*W*.18,cy=y+.345+Math.sin(j*3.2)*.037;
    for(let k=0;k<4;k++){const a=k*Math.PI/2+j*.6;mesh(g,petalGeo,[0x728b4e,0x7e9859,0x58794d][(j+k)%3],xx+Math.cos(a)*.075,y+.26+Math.sin(k*2)*.038,z+Math.sin(a)*.07,.108,.065,.060,0,a,.36);}
    for(let k=0;k<5;k++){const a=k*2*Math.PI/5;mesh(g,petalGeo,j%2?0xb7a3c5:0xceafc1,xx+Math.cos(a)*.057,cy+Math.sin(a)*.057,z+.035,.059,.044,.036,0,0,a);}
    ball(g,0xe3cc92,xx,cy,z+.072,.033,.032);
   }return;
  }
  b(g,palette.woodDark,x,y+.10,z,W,.20,.27);for(let i=0;i<5;i++){let xx=x+(i-2)*W*.18;ball(g,palette.leaf,xx,y+.28,z,.15,.17);ball(g,i%2?palette.purple:0xd7b5ca,xx,y+.40,z+.02,.105);}}

 function pot(g,x,z,y=0){mesh(g,new THREE.CylinderGeometry(.19,.13,.34,10),0xb66b42,x,y+.17,z,1,1,1);bush(g,x,z,.23,y+.31);ball(g,palette.purple,x,y+.68,z,.12);}
 function bench(g,x,z,y=0){for(let dx of [-.43,.43])b(g,palette.woodDark,x+dx,y+.20,z,.11,.4,.40);b(g,palette.wood,x,y+.43,z,1.18,.10,.39);for(let j=0;j<2;j++)b(g,palette.wood,x,y+.65+j*.14,z-.17,1.18,.11,.05);for(let dx of [-.45,.45])b(g,palette.woodDark,x+dx,y+.59,z-.17,.07,.45,.07);}
 function lightFixture(g,x,y,z){
  if(polished){
   bevel(g,0x48504f,x,y,z,.16,.29,.08,.018);
   bevel(g,0xffe6a1,x,y,z+.13,.16,.24,.13,.025);
   for(const dx of [-.09,.09])for(const dz of [.055,.205])bevel(g,0x48504f,x+dx,y,z+dz,.028,.29,.028,.008);
   mesh(g,new THREE.CylinderGeometry(.025,.16,.10,4,1),0x48504f,x,y+.194,z+.13,1,1,1,0,Math.PI/4);
   bevel(g,0x48504f,x,y-.16,z+.13,.22,.06,.20,.012);return;
  }b(g,palette.metal,x,y,z,.22,.33,.15);b(g,0xffe6a1,x,y,z+.09,.15,.23,.09);b(g,palette.metal,x,y+.18,z,.29,.07,.23);b(g,palette.metal,x,y-.18,z,.25,.05,.22);}
 function logs(g,x,z,rows=3){for(let row=0;row<rows;row++)for(let j=0;j<4-row;j++){let xx=x+(j-(3-row)/2)*.24,yy=.14+row*.21;cyl(g,0x966542,xx,yy,z,.115,.45,Math.PI/2);cyl(g,0xd4a365,xx,yy,z+.23,.095,.025,Math.PI/2);}}
 function porch(x,z,wide=1.84,depth=1.06){const g=details;
   b(g,palette.wood,x,ground-.04,z+depth/2,wide,.19,depth);for(let j=0;j<2;j++)b(g,palette.wood,x,.06+j*.075,z+depth+.27-j*.20,wide-.13,.12,.37);
   for(let dx of [-wide/2+.11,wide/2-.11]){
    bevel(g,palette.trim,x+dx,ground+1.12,z+depth-.10,.14,2.24,.14,.012);
    if(!polished)b(g,palette.wood,x+dx,ground+1.96,z+depth-.10,.09,.55,.09,0,0,dx<0?-.63:.63);
    else bevel(g,palette.trim,x+dx-Math.sign(dx)*.12,ground+1.98,z+depth-.10,.09,.36,.10,.009,0,0,Math.sign(dx)*.73);
   }
   if(polished)bevel(g,palette.trim,x,ground+2.18,z+depth-.10,wide,.17,.17,.012);
   pitched(g,x-wide/2,z-.07,wide,depth+.12,ground+2.20,.47,'z',roofC,false,palette.trim);
   for(let dx of [-wide/2-.25,wide/2+.25])pot(g,x+dx,z+.68,0);
   lightFixture(g,x+.78,ground+1.56,z+.15);
 }
 foundation(grounds,0,0,w,d);
 // Ground footprint and individually sliced facade levels.
 const frontWindows=id===2?[1.0,5.25,6.65]:id===3?[1.30,5.64]:id===4?[1.40,2.85,6.55,7.90]:[1.36,3.0];
 for(let i=0;i<floors;i++){
  const l=lv[i],H=story,front=i===0?[...frontWindows.map(x=>opening(x,id===4?.96:1.05)),opening(s.doorX,.93,0,2.09,'door')]:Array.from({length:id===4?4:id===5?2:3},(_,k)=>opening(w*(k+1)/(id===4?5:id===5?3:4),.97,.78,1.94));
  facade(l,'x',d,0,w,H,front,1);
  facade(l,'x',0,0,w,H,[opening(w*.25,1.18,.82,1.98),opening(w*.72,1.25,.84,2.01)],-1);
  const leftPass=id===2?4.30:id===4?4.40:null,rightPass=id===2?3.65:id===3?3.35:id===4?4.92:id===5?4.65:null;
  let left=[opening(d*.28,.98),opening(d*.75,.98)],right=[opening(d*.29,1.02),opening(d*.73,1.02)];
  if(i===0&&leftPass!==null){left=left.filter(o=>o.b<leftPass-.55||o.a>leftPass+.55);left.push(opening(leftPass,.94,0,2.1,'passage'));}
  if(i===0&&rightPass!==null){right=right.filter(o=>o.b<rightPass-.55||o.a>rightPass+.55);right.push(opening(rightPass,.94,0,2.1,id===4?'door':'passage'));}
  facade(l,'z',0,0,d,H,left,-1);facade(l,'z',w,0,d,H,right,1);
  const sections=i&&S?[[0,0,S.x0,d],[S.x1,0,w-S.x1,d],[S.x0,0,S.x1-S.x0,S.z0],[S.x0,S.z1,S.x1-S.x0,d-S.z1]]:[[0,0,w,d]];
  for(let [x,z,W,D] of sections){b(l.g,palette.wood,x+W/2,-.07,z+D/2,W,.14,D);if(!polished)for(let p=x+.24;p<x+W;p+=.26)b(l.g,0x987245,p,.008,z+D/2,.009,.006,D);
   else for(let j=0;j<Math.ceil(W/.25);j++){let xa=x+j*.25,xb=Math.min(x+W,xa+.25);for(let k=-1;k<Math.ceil(D/1.28)+1;k++){const za=Math.max(z,z+k*1.28+(j%3)*.41),zb=Math.min(z+D,z+(k+1)*1.28+(j%3)*.41);if(zb-za<.018)continue;b(l.g,[0xbe905c,0xb98955,0xc19665,0xaf8050,0xba8d56][(j*7+(k+3)*3)%5],(xa+xb)/2,.006,(za+zb)/2,xb-xa-.007,.012,zb-za-.008);}}
  }
 }
 pitched(roof,0,0,w,d,eave,roofRise,roofAxis,roofC,true);chimney(w*.70,d*.43);
 for(let x of [0,w]){
 if(!polished)b(details,palette.metal,x,eave/2,d+.14,.085,eave,.085);
 else{cyl(details,0x48504f,x+.09,eave/2,d+.145,.046,eave-.27);cyl(details,0x48504f,x+.09,eave-.13,d+.22,.046,.30,Math.PI/3);cyl(details,0x48504f,x+.09,.15,d+.26,.046,.31,Math.PI/3);for(let y=.42;y<eave-.2;y+=.8)cyl(details,0x7b7f75,x+.09,y,d+.145,.055,.037);}
 }
 for(let x of frontWindows)if(Math.abs(x-s.doorX)>.74)flowers(details,x,d+.18,ground+.59,.92);
 // Extensions intentionally unique, built with real walls/windows. Interiors are first-pass.
 function extension(x,z,W,D,H,c,kind,roofKind='lean'){
   const g=new THREE.Group(),high=new THREE.Group(),inside=new THREE.Group();g.position.set(x,ground,z);annex.add(g);g.add(high,inside);let ext={walls:g,high,ox:x,oz:z,floor:0,kind};regions.push({x0:x,x1:x+W,z0:z,z1:z+D,name:kind});
   foundation(grounds,x,z,W,D);b(g,palette.wood,W/2,-.07,D/2,W,.14,D);
   const glazing=kind==='sunroom';
   const front=kind==='shed'?[opening(W/2,.75,0,1.78,'door')]:kind==='garage'?[opening(W/2,W-.59,0,2.07,'garage')]:kind==='workshop'?[opening(W*.30,.82,.8,1.94),opening(W*.77,.82,0,2.08,'door')]:[opening(W/2,W-.48,.55,2.0)];
   if(kind==='garage')front[0].color=palette.wood;
   facade(ext,'x',D,0,W,H,front,1,c,glazing?'plaster':s.siding,false);
   facade(ext,'x',0,0,W,H,[opening(W*.5,villa&&glazing?W-.48:Math.min(W-.5,1.0),villa&&glazing?.55:.75,Math.min(2.03,H-.20))],-1,c,s.siding,false);
   for(let [xx,sg] of [[0,-1],[W,1]]){
     let pass=kind==='shed'?null:x<0&&sg===1?(id===2?4.30:4.40)-z:x===w&&sg===-1?(id===2?3.65:id===3?3.35:4.65)-z:null;
     facade(ext,'z',xx,0,D,H,pass!==null?[opening(pass,.94,0,2.1,'passage')]:[opening(D*.5,glazing?D-.48:.80,.62,Math.min(1.95,H-.12))],sg,c,s.siding,false);
   }
   // Close the wedge between the straight wall and sloping annex roof.
   b(high,c,W/2,H+.19,0,W,.38,.14);
   const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(0,.39);sh.lineTo(D,0);sh.closePath();let wedge=new THREE.ExtrudeGeometry(sh,{depth:.13,bevelEnabled:false});
   for(let xx of [0,W]){const m=new THREE.Mesh(wedge,material(c));m.rotation.y=-Math.PI/2;m.position.set(xx+.065,H,0);high.add(m);}

   if(roofKind==='glass'){
     if(villa){
      const angle=Math.atan2(.46,D),L=Math.hypot(D+.30,.46+.038),y=ground+H+.17;
      for(let j=0;j<5;j++){
       const panel=b(roof,palette.glass,x+(j+.5)*W/5,y+.028,z+D/2,W/5-.037,.026,L,angle);panel.material=villaGlass;
      }
      for(let j=0;j<=5;j++)bevel(roof,0x845d39,x+j*W/5,y,z+D/2,.072,.10,L,.012,angle);
      for(const zz of [0,D*.34,D*.67,D]){
       const yy=ground+H+.40-.46*zz/D;
       bevel(roof,0xb88650,x+W/2,yy,z+zz,W+.15,.085,.095,.012,angle);
      }
      b(roof,0x4f5654,x+W/2,ground+H-.135,z+D+.10,W+.25,.085,.105);
     }else{
      lean(roof,x,z,W,D,H+ground+.40,.46,'z',0x819b9e);
      for(let i=.16;i<W;i+=.51)b(roof,palette.wood,x+i,ground+H+.23,z+D/2,.065,.09,Math.hypot(D,.46),Math.atan2(.46,D));
     }
   }else lean(roof,x,z,W,D,ground+H+.42,.44,'z',roofC);
   const exSolid=(xx,zz,ww,dd)=>rect(0,x+xx,z+zz,ww,dd,kind);
   if(kind==='sunroom'){
    // Keep an axial path from the interior doorway to the sunny window.
    const sg=x<0?-1:1,tx=space&&id===4?.76:.63,tz=space&&id===4?D*.50:D*.68;
    if(villa){
     // Naturstensgolv under ett soligt, verkligt inglasat uterum.
     b(inside,0xb6b8ad,W/2,.006,D/2,W-.12,.015,D-.12);
     for(let i=0,xx=.08;xx<W-.08;xx+=.32,i++)for(let j=0,zz=.08;zz<D-.08;zz+=.32,j++){
      let wx=Math.min(W-.08,xx+.313)-xx,dz=Math.min(D-.08,zz+.313)-zz;if(wx>0&&dz>0)b(inside,[0xbdb9a3,0xc7c0ad,0xb2b5a0][(i+j*2)%3],xx+wx/2,.02,zz+dz/2,wx,.015,dz);
     }
     const t=assetGroup(inside,'conservatory table','Table',tx,tz,[.64/1.30,.95,.55/.72]);bevel(t,palette.wood,tx,.70,tz,.64,.10,.55,.022);exSolid(tx,tz,.64,.55);
     for(let i=0;i<2;i++){let zz=tz+(i?-.64:.64);const a=assetGroup(inside,'conservatory chair '+i,'Chair',tx,zz,[.88,.94,.88],i?0:Math.PI,0x7d9273);bevel(a,0xb7a276,tx,.40,zz,.42,.13,.43,.042);bevel(a,palette.woodDark,tx,.24,zz,.38,.40,.37,.025);exSolid(tx,zz,.42,.43);}
     for(const [xx,zz] of (space?[[1.80,.37],[1.84,D-.30]]:[[.35,.37],[.38,D-.30]])){const a=assetGroup(inside,'terracotta plants '+zz,'Plant',xx,zz,[.91,1.19,.91]);pot(a,xx,zz,0);exSolid(xx,zz,.37,.37);}
     // Bok, kopp, liten kruka på bordet. Lövverk i fönsterbrädan, inte passagen.
     bevel(inside,0x9c714a,tx-.10,.78,tz,.24,.035,.17,.009,0,.12);
     b(inside,0xe9dfbd,tx-.10,.806,tz,.23,.015,.16,0,.12);
     cyl(inside,0xefe9d7,tx+.12,.81,tz+.08,.052,.10);
     bevel(inside,0xb88650,.18,.655,1.50,.34,.05,1.76,.013);
     for(let j=0;j<3;j++){const a=assetGroup(inside,'window plant '+j,'Plant',.18,.97+j*.53,[.44,.55,.44],0,null,.68);pot(a,.18,.97+j*.53,.68);}
     cyl(inside,0x845d39,W*.55,H-.10,D*.48,.017,.24);mesh(inside,new THREE.CylinderGeometry(.13,.25,.23,24,1,true),0xe0d4b8,W*.55,H-.28,D*.48,1,1,1);ball(inside,0xffe6a1,W*.55,H-.34,D*.48,.08,.08);
     const lamp=new THREE.PointLight(0xffe6c6,.35,3.8,1.45);lamp.position.set(W*.55,H-.21,D*.48);inside.add(lamp);
    }else{
    b(inside,palette.wood,tx,.70,tz,.64,.10,.55);exSolid(tx,tz,.64,.55);
    for(let i=0;i<2;i++){let zz=tz+(i?-.64:.64);b(inside,0xb7a276,tx,.40,zz,.42,.13,.43);b(inside,palette.woodDark,tx,.24,zz,.38,.40,.37);exSolid(tx,zz,.42,.43);}
    pot(inside,.35,.37,0);pot(inside,.38,D-.30,0);exSolid(.38,D-.30,.37,.37);exSolid(.35,.37,.37,.37);
    for(let i=0;i<3;i++){b(inside,0x96673b,.40+i*.15,.74,tz,.11,.08,.23);b(inside,0xe5dfbc,.40+i*.15,.80,tz,.10,.025,.21);}
    }
   }
   if(kind==='kitchen'){for(let j=0;j<3;j++){b(inside,palette.wood,.42+j*.65,.46,.36,.62,.92,.60);b(inside,palette.stone,.42+j*.65,.94,.36,.64,.08,.64);}exSolid(W/2,.36,W-.13,.65);b(inside,palette.metal,W-.35,.65,D-.35,.55,1.30,.6);exSolid(W-.35,D-.35,.55,.60);for(let j=0;j<4;j++)cyl(inside,0xae7045,.35+j*.17,1.0,.38,.064,.13);}
   if(kind==='garage'||kind==='workshop'||kind==='shed'){
    b(inside,palette.wood,W*.50,.88,.40,W*.75,.16,.58);for(let xx of [W*.20,W*.80])b(inside,palette.woodDark,xx,.40,.40,.12,.80,.52);exSolid(W*.50,.40,W*.75,.58);
    // Workbench tools, paint cans and folded timber.
    if(!craft)for(let j=0;j<4;j++){b(inside,0x5e6664,W*.22+j*.13,.99,.38,.085,.07,.29);b(inside,0x9a6a3d,W*.22+j*.13,1.02,.52,.085,.075,.12);}
    if(!craft)for(let j=0;j<3;j++){b(inside,palette.woodDark,W-.29,.46+j*.54,D*.47,.42,.10,D*.65);for(let k=0;k<3;k++)b(inside,[0x9c6d45,0x758870,0xaea17f][k],W-.29,.63+j*.54,D*.22+k*.40,.32,.27,.34);}
    exSolid(W-.29,D*.47,.42,D*.65);
    if(craft)craftWorkshop(inside,W,D,H,kind);
    if(kind==='garage')for(let j=0;j<3;j++)cyl(inside,0x484c4b,W-.35,.22+j*.19,D-.48,.26,.18);
   }
   return {g,high,inside};
 }
 const extensions=[];
 if(id===2){extensions.push(extension(-2.10,2.9,2.1,3.12,2.32,wallC,'sunroom'));extensions.push(extension(w,1.95,2.1,3.35,2.35,wallC,'kitchen'));porch(s.doorX,d,1.78,1.12);bench(details,5.72,d+.63);logs(details,w+.65,5.55);}
 if(id===3){extensions.push(extension(w,1.28,3.25,3.90,2.40,0x7d8b91,'garage'));porch(s.doorX,d,1.75,1.03);flowers(details,1.45,d+.52,0,1.98);logs(details,w+.45,d+.20);
  // Dekorationen ligger intill fasaden, inte i infarten eller gånglinjen.
  bevel(details,0x926e48,2.78,.09,d+.72,.44,.17,.61,.03);for(let j=0;j<3;j++){const r=.10+j*.013;ball(details,0x6d874f,2.78+(j-1)*.105,.28+j*.03,d+.72,r,.16);}
  for(let i=0;i<5;i++)bevel(details,0xb99c74,.65+i*.37,.12,d+.71,.355,.23,.09,.015);
  // Skylt och dörrmatta; båda är helt visuella och ändrar inte dörrinteraktionen.
  bevel(details,0x615447,s.doorX-.54,ground+1.52,d+.102,.18,.16,.035,.012);
  bevel(details,0x867355,s.doorX,.238,d+.67,.60,.025,.35,.01);
 }
 if(id===4){regions.push({x0:w,x1:w+2.66,z0:3.24,z1:6.68,name:'Terrace'});rect(0,w+1.33+(space?.15:0),4.92,1.18,.68,'terrace table');extensions.push(extension(-2.56,2.55,2.56,3.67,2.34,0xb99c74,'sunroom','glass'));porch(s.doorX,d,1.50,.65);const x=w+1.33,z=4.96; b(details,palette.wood,x,ground-.03,z,2.66,.19,3.45);
   for(let xx of [w+.12,w+2.54])for(let zz of [3.36,6.60]){
    const top=villa?ground+2.70-.47*(zz-3.16)/3.61-.065:ground+2.30,bottom=ground+.06;
    if(villa){bevel(details,0xb88650,xx,(top+bottom)/2,zz,.17,top-bottom,.17,.018);}
    else b(details,palette.wood,xx,ground+1.15,zz,.17,2.30,.17);
    b(details,palette.wood,xx,ground+.60,zz,.13,1.10,.13);
   }
   for(let xx=w+.18;xx<w+2.52;xx+=.36)b(details,palette.wood,xx,ground+.58,6.61,.08,.91,.08);b(details,palette.wood,x,ground+1.02,6.61,2.50,.10,.11);
   lean(roof,w,3.16,2.75,3.61,ground+2.70,.47,'z',roofC);
   if(villa){
    for(let i=0,xx=w+.03;xx<w+2.65;xx+=.19,i++)b(details,[0xbe905c,0xaf8050,0xc19665][i%3],xx+.09,ground+.075,z,Math.min(.183,w+2.66-xx),.024,3.40);
    for(const xx of [w+.12,w+2.54]){
     bevel(details,0xeee0bf,xx,ground+2.70-.235-.13,4.965,.16,.18,Math.hypot(3.35,.435),.014,Math.atan2(.47,3.61));
     for(const zz of [3.36,6.60]){bevel(details,0xeee0bf,xx,ground+.13,zz,.21,.23,.21,.018);bevel(details,0xb88650,xx,ground+2.70-.47*(zz-3.16)/3.61-.28,zz-.13,.12,.45,.12,.01,.58);}
    }
    const tx=x+(space?.15:0),t=assetGroup(details,'terrace table','Table',tx,4.92,[1.18/1.30,1,.68/.72],0,null,ground);b(t,palette.wood,tx,.98,4.92,1.18,.09,.68);
    for(let zz of [4.25,5.57]){
     if(space)rect(0,tx,zz,.45,.43,'terrace chair');
     const a=assetGroup(details,'terrace chair '+zz,'Chair',tx,zz,[.96,1,.96],zz<4.92?0:Math.PI,0xb7a276,ground);b(a,palette.woodDark,tx,.57,zz,.45,.54,.42);
    }
    bevel(details,0xe0d4b8,tx,.997,4.92,.41,.018,.22,.006);cyl(details,0x7d9273,tx,1.08,4.92,.09,.17);
    if(space)rect(0,w+2.28,6.18,.37,.37,'terrace planter');
    const plant=assetGroup(details,'terrace planter','Plant',w+2.28,6.18,[.83,1.10,.83],0,null,ground);pot(plant,w+2.28,6.18,ground);
   }else{const tx=x+(space?.15:0);b(details,palette.wood,tx,.98,4.92,1.18,.09,.68);for(let zz of [4.25,5.57]){b(details,palette.woodDark,tx,.57,zz,.45,.54,.42);if(space)rect(0,tx,zz,.45,.43,'terrace chair');}}
   logs(details,-.85,d+.43);}
 if(id===5){extensions.push(extension(w,2.35,2.72,4.55,2.26,0x9a8d45,'workshop'));extensions.push(extension(w+3.45,3.82,1.55,2.04,1.90,0xa59c59,'shed'));porch(s.doorX,d,.98,.46);
   // Three-sided projecting bay window, projecting roof and garden bench.
   const x=1.62,z=d+.47;foundation(grounds,x-.95,d,1.90,.75);b(details,wallC,x,ground+.36,z,1.94,.72,.69);const frontPane=b(details,palette.glassDark,x,ground+1.31,z+.36,1.86,1.18,.027);if(craft)frontPane.material=villaGlass;
   for(let dx of [-.93,-.33,.33,.93])b(details,palette.trim,x+dx,ground+1.31,z+.44,.095,1.28,.13);for(let yy of [.71,1.3,1.91])b(details,palette.trim,x,ground+yy,z+.44,1.98,.09,.12);
   for(let dx of [-.97,.97]){const pane=b(details,palette.glass,x+dx,ground+1.31,z,.027,1.18,.65);if(craft)pane.material=villaGlass;b(details,palette.trim,x+dx,ground+.71,z,.14,.09,.74);b(details,palette.trim,x+dx,ground+1.89,z,.14,.09,.74);}
   pitched(details,x-.99,d-.04,2.00,.92,ground+1.99,.40,'z',roofC,false,wallC);bench(details,1.62,d+1.21);logs(details,w+1.0,d+.31);pot(details,w+4.85,d+.21);if(craft)craftExterior(details,w,d,ground);
 }
 // Attic/dormer silhouette on larger villa and narrow yellow house.
 if(id===4){let x=w*.46,z=d-.80,y=eave+.30;b(roof,wallC,x,y+.55,z,1.30,1.10,.68);window(roof,'x',z+.35,x-.41,x+.41,y+.17,y+.97,1,false);pitched(roof,x-.76,z-.48,1.52,1.05,y+1.10,.47,'z',roofC,false,wallC);}
 if(id===5){let x=w*.82,z=d*.46,y=eave+.49;b(roof,wallC,x,y+.48,z,1.05,.96,1.32);window(roof,'z',x+.54,z-.42,z+.42,y+.11,y+.82,1,false);pitched(roof,x-.72,z-.76,1.45,1.52,y+.96,.34,'x',roofC,false,wallC);}
 // Distinct lived-in interiors. Colliders describe solid room boundaries and furniture
 // independently of the visible meshes, so rugs, decor and tabletop objects remain passable.
 const skin={2:{sofa:0x688266,bed:0x9d5a48,kitchen:0xb98451,rug:0xb69b77},3:{sofa:0x68879c,bed:0x607d8e,kitchen:0xd9d3bb,rug:0x87a9ad},4:{sofa:0xb39a76,bed:0x827394,kitchen:0xe9dbc0,rug:0xb39591},5:{sofa:0x8c704e,bed:0x728065,kitchen:0x96976a,rug:0xb79c69}}[id];
 function partition(l,axis,fixed,a,q,op=null,doorTurn=1){const holes=op?[{a:op-.43,b:op+.43}]:[];for(let [x,z] of spans(a,q,holes)){face(l.furn,palette.plaster,axis,fixed,(x+z)/2,.50,z-x,1.0,.13);face(l.high,palette.plaster,axis,fixed,(x+z)/2,(story+1)/2,z-x,story-1,.13);edge(l,axis,fixed,x,z);if(polished)for(const sg of [-1,1])face(l.furn,0xd6c6a9,axis,fixed,(x+z)/2,.06,z-x,.12,.038,sg*.08);}if(op!==null){face(l.high,palette.plaster,axis,fixed,op,(2.06+story)/2,.86,story-2.06,.13);return door(l.high,axis,fixed,op-.43,op+.43,2.03,doorTurn,0x9c714a,false,l,'Interior');}}
 function solid(l,c,x,y,z,W,H,D){b(l.furn,c,x,y,z,W,H,D);rect(l.floor,x,z,W,D);}
 function rug(l,x,z,W,D,c=skin.rug){b(l.furn,c,x,.026,z,W,.032,D);b(l.furn,0xd7c8a9,x,.045,z,W-.11,.010,D-.11);b(l.furn,c,x,.054,z,W-.20,.008,D-.20);}
 function table(l,x,z,W,D,y=.71){const g=assetGroup(l.furn,'table '+x+'-'+z,'Table',x,z,[W/1.30,y/.74,D/.72]);if(furnished)villaShadow(l.furn,x,z,W+.36,D+.37);bevel(g,palette.wood,x,y,z,W,.10,D,.025);for(let dx of [-1,1])for(let dz of [-1,1])b(g,palette.woodDark,x+dx*(W/2-.08),y/2,z+dz*(D/2-.08),.09,y,.09);rect(l.floor,x,z,W,D);}
 function seat(l,x,z,c=skin.sofa){const g=assetGroup(l.furn,'chair '+x+'-'+z,'Chair',x,z,[.9,.94,.9],0,c);if(furnished)villaShadow(l.furn,x,z,.64,.64);b(g,palette.woodDark,x,.21,z,.38,.42,.39);b(g,c,x,.45,z,.43,.13,.43);b(g,c,x,.71,z-.18,.43,.43,.09);rect(l.floor,x,z,.43,.43);}
 function sofa(l,x,z,W=1.9,c=skin.sofa,turn=0){const g=assetGroup(l.furn,'sofa '+x+'-'+z,'Sofa',x,z,[W/1.7,1,.78/.72],turn,c),sgn=turn? -1:1;if(furnished)villaShadow(l.furn,x,z,W+.35,1.03);
  if(polished){bevel(g,0x926e48,x,.18,z,W-.08,.13,.69,.035);for(const dx of [-1,1])for(const dz of [-1,1])bevel(g,palette.woodDark,x+dx*(W/2-.14),.09,z+dz*.27,.10,.18,.10,.018);bevel(g,c,x,.34,z,W,.33,.76,.07);bevel(g,c,x,.66,z-.31*sgn,W-.06,.58,.21,.08);for(const sg of [-1,1]){bevel(g,c,x+sg*(W/2-.115),.54,z,.23,.37,.76,.065);bevel(g,tint(c,1.15),x+sg*(W-.51)/4,.53,z+.04*sgn,(W-.49)/2,.18,.52,.06);bevel(g,0xc0ad8e,x+sg*.41,.70,z-.18*sgn,.36,.34,.14,.075,-.12,0,sg*.14);}bevel(g,0x9ca8a3,x+W*.28,.69,z+.19*sgn,.30,.055,.43,.015,0,.13);rect(l.floor,x,z,W,.78);return;}
  b(g,c,x,.37,z,W,.33,.76);b(g,c,x,.69,z-.33*sgn,W,.64,.18);for(let dx of [-W/2+.10,W/2-.10])b(g,c,x+dx,.57,z,.22,.39,.78);for(let dx of [-W/4,W/4])b(g,tint(c,1.25),x+dx,.58,z-.17*sgn,.48,.32,.18);rect(l.floor,x,z,W,.78);}
 function bed(l,x,z,W=1.43,c=skin.bed,turn=0){
  const base=assetGroup(l.furn,'bed '+x+'-'+z,W>1.2?'BedDouble':'BedSingle',x,z,[W/(W>1.2?1.50:.78),.94,1],turn,c);
  let g=base;if(turn){g=new THREE.Group();g.rotation.y=turn;g.position.set(x-(Math.cos(turn)*x+Math.sin(turn)*z),0,z-(-Math.sin(turn)*x+Math.cos(turn)*z));base.add(g);}
  if(furnished)villaShadow(l.furn,x,z,turn?2.38:W+.35,turn?W+.35:2.38);
  if(polished){bevel(g,palette.woodDark,x,.23,z,W,.32,1.95,.035);bevel(g,palette.white,x,.47,z,W,.21,1.93,.055);bevel(g,c,x,.595,z+.35,W-.015,.17,1.15,.065);bevel(g,0xdad1ba,x,.68,z+.77,W-.06,.045,.31,.015);bevel(g,palette.white,x,.645,z-.66,W*.60,.16,.42,.065);bevel(g,palette.wood,x,.62,z-.99,W+.12,.97,.12,.035);rect(l.floor,x,z,turn?2.05:W+.10,turn?W+.10:2.05);return;}
  b(g,palette.woodDark,x,.23,z,W,.32,1.95);b(g,palette.white,x,.47,z,W,.21,1.93);b(g,c,x,.58,z+.35,W,.12,1.15);for(let j=0;j<(W>1.3?2:1);j++)b(g,palette.white,x+(j-(W>1.3?.5:0))*.58,.64,z-.66,W>1.3?.53:.67,.14,.42);b(g,palette.wood,x,.62,z-.99,W+.12,.97,.12);rect(l.floor,x,z,turn?2.05:W+.10,turn?W+.10:2.05);}
 function dresser(l,x,z,W=.85,D=.43){const g=l.furn;if(furnished){const turn=l.floor?(craft&&x>w/2?-Math.PI/2:Math.PI/2):0;villaDresser(g,vf,x,z,W,D,l.floor,turn);rect(l.floor,x,z,l.floor?D:W,l.floor?W:D);return;}solid(l,palette.wood,x,.48,z,W,.96,D);for(let j=0;j<3;j++){b(g,palette.woodDark,x,.23+j*.27,z+D/2+.01,W-.06,.24,.026);b(g,0xd4b574,x,.23+j*.27,z+D/2+.035,.14,.05,.04);}}
 function bookshelf(l,x,z,W=.82,D=.31){const g=l.furn;solid(l,palette.woodDark,x,.87,z,W,1.74,D);for(let j=0;j<4;j++){b(g,palette.wood,x,.26+j*.39,z+D/2+.02,W,.05,.09);for(let k=0;k<5;k++)b(g,[0xaf7660,0x697f82,0xd3c099,0x839065,0x9a7865][(j+k)%5],x+(k-2)*W*.16,.41+j*.39,z+D/2+.044,W*.135,.27,.08);}}
 function lamp(l,x,z,y=.65){const g=assetGroup(l.furn,'lamp '+x+'-'+z,'Lamp',x,z,[.8,.85,.8],0,null,y);cyl(g,0xb38a51,x,y+.04,z,.10,.06);cyl(g,palette.woodDark,x,y+.17,z,.024,.24);mesh(g,new THREE.CylinderGeometry(.13,.21,.23,10),0xffe6ac,x,y+.37,z,1,1,1);}
 function painting(l,x,z,axis='x',y=1.47){const g=l.high;
 if(polished&&axis==='x'){
  bevel(g,0x926e48,x,y,z,.60,.43,.045,.015);
  b(g,0xdacbb0,x,y,z+.028,.53,.36,.016);
  b(g,0xaab7b1,x,y,z+.039,.46,.29,.009);
  for(let n=0;n<3;n++){const m=new THREE.Mesh(new THREE.ConeGeometry(.15,.16,3),material([0x718c89,0x8c9c8b,0x667e73][n]));m.scale.z=.06;m.rotation.y=Math.PI/2;m.position.set(x-.14+n*.14,y-.035+n*.015,z+.047);g.add(m);}
  b(g,0x799261,x,y-.105,z+.059,.46,.083,.012);
  ball(g,0xe5cc9d,x+.13,y+.075,z+.047,.028,.028);return;
 }if(axis==='x'){b(g,palette.woodDark,x,y,z,.58,.41,.035);b(g,0xc6c5a5,x,y,z+.024,.50,.33,.014);b(g,0x819773,x,y-.07,z+.036,.49,.11,.012);}else{b(g,palette.woodDark,x,y,z,.035,.41,.58);b(g,0xc6c5a5,x+.024,y,z,.014,.33,.50);b(g,0x819773,x+.036,y-.07,z,.012,.11,.49);}}
 function kitchen(l,x,z,len){const g=l.furn;for(let p=x;p<x+len;p+=.65){b(g,skin.kitchen,p,.46,z,.64,.92,.6);b(g,palette.stone,p,.93,z,.66,.095,.66);if(!polished)b(g,palette.woodDark,p,.48,z+.32,.42,.025,.035);}rect(l.floor,x+(Math.ceil(len/.65)-1)*.325,z,Math.ceil(len/.65)*.65,.66);
   b(g,palette.metal,x+.65,.52,z,.60,.81,.62);b(g,0x3e4444,x+.65,.54,z+.33,.46,.39,.025);b(g,palette.metal,x+.65,.96,z,.6,.07,.62);for(let dx of [-.14,.14])for(let dz of [-.15,.15])cyl(g,palette.mortar,x+.65+dx,1.02,z+dz,.10,.025);
   if(!polished){b(g,0x78969b,x,.98,z,.42,.07,.36);b(g,palette.metal,x,1.12,z-.16,.06,.22,.06);}
   else{bevel(g,0xaeb5b0,x,.986,z,.46,.035,.40,.015);bevel(g,0x64716f,x,1.005,z,.34,.016,.27,.030);bevel(g,0x313c3b,x,1.018,z,.28,.009,.21,.014);cyl(g,0xaeb5b0,x,1.11,z-.15,.025,.23);
    const faucet=new THREE.Mesh(new THREE.TorusGeometry(.09,.022,6,12,Math.PI),material(0xaeb5b0));faucet.rotation.y=Math.PI/2;faucet.position.set(x,1.22,z-.07);g.add(faucet);
   }
   if(villa){
    for(let j=0;j<Math.ceil(len/.65);j++){
     const px=x+j*.65;if(j!==1){
      bevel(g,0xf1e3cc,px,.46,z+.317,.58,.77,.038,.015);
      bevel(g,0xd1bb93,px,.46,z+.343,.47,.61,.025,.012);
      bevel(g,0xf1e3cc,px,.46,z+.363,.39,.53,.025,.012);
      bevel(g,0xc3a068,px+.12,.67,z+.389,.17,.03,.044,.012);
     }
     for(let zz=1.08;zz<1.46;zz+=.18)for(let k=0;k<3;k++){
      const tx=px-.21+k*.21;if(tx<2.86&&zz>.82)continue;bevel(l.high,(j+k)%2?0xd4d8c6:0xece3d3,tx,zz,.15,.20,.17,.023,.005);
     }
    }
    bevel(g,0xaeb5b0,x+.65,.83,z+.354,.57,.13,.038,.01);
    for(let n=0;n<4;n++)cyl(g,0x48504f,x+.65+(n-1.5)*.11,.83,z+.383,.032,.039,Math.PI/2);
    bevel(g,0xaeb5b0,x+.65,.705,z+.385,.44,.038,.055,.011);
    for(let px of [x+1.30,x+1.95])vf.cupboard(l.high,px,1.93,.36);
    // Copp, skärbräda och örter på arbetsytan.
    bevel(g,0xb88650,x+1.50,1.001,z,.28,.028,.23,.012,0,.13);cyl(g,0xefe9d7,x+1.5,1.07,z,.054,.105);
   }if(craft){
    for(let j=0;j<Math.ceil(len/.65);j++){
     const px=x+j*.65;if(j!==1){bevel(g,0xa3b29c,px,.46,z+.317,.58,.77,.038,.015);bevel(g,0x788866,px,.46,z+.345,.46,.61,.025,.012);bevel(g,0xa3b29c,px,.46,z+.365,.38,.53,.025,.012);bevel(g,0xc3a068,px+.12,.67,z+.389,.17,.03,.044,.012);}
     for(let zz=1.08;zz<1.46;zz+=.18)for(let k=0;k<3;k++){const tx=px-.21+k*.21;b(l.high,(j+k)%2?0xcbd6ca:0xeee7d2,tx,zz,.165,.20,.17,.020);}
    }
    bevel(g,0xaeb5b0,x+.65,.83,z+.354,.57,.13,.038,.01);
    for(let n=0;n<4;n++)cyl(g,0x48504f,x+.65+(n-1.5)*.11,.83,z+.383,.032,.039,Math.PI/2);
    bevel(g,0xaeb5b0,x+.65,.705,z+.385,.44,.038,.055,.011);
    vf.cupboard(l.high,x+1.30,1.93,.36);
    bevel(g,0xb88650,x+1.30,1.001,z,.27,.028,.22,.012,0,.13);cyl(g,0xefe9d7,x+1.38,1.07,z,.054,.105);
   }for(let k=0;k<3;k++)cyl(g,[0xd6c29d,0xaf8056,0x80916a][k],x+1.33+k*.12,1.04,z,.055,.16);
 }
 function bathroom(l,x0,z0,W,D,doorX){
   const g=l.furn;partition(l,'z',x0+W,z0,z0+D);const entry=partition(l,'x',z0+D,x0,x0+W,doorX,space?-1:1);
   // I det lilla blå huset öppnar dörren utåt 60 grader och når inte bokhyllan.
   if(space&&id===3)entry.openAngle=Math.PI/3;
   if(furnished){
    buildVillaBathroom(g,x0,z0,W,D,vf);
    rect(l.floor,x0+.37,z0+.41,.39,.52);
    rect(l.floor,x0+W-.34,z0+.47,.50,.40);
    rect(l.floor,x0+.42,z0+D-.44,.60,.64);
    room(l.floor,'Bathroom',doorX,z0+D-.30);return;
   }
   b(g,0xc5c2ac,x0+W/2,.018,z0+D/2,W-.10,.026,D-.10);for(let x=x0+.20;x<x0+W;x+=.31)b(g,0xa7a69a,x,.035,z0+D/2,.012,.008,D-.13);
   solid(l,palette.white,x0+.37,.37,z0+.41,.39,.43,.52);ball(g,palette.white,x0+.37,.53,z0+.53,.24,.10);solid(l,palette.white,x0+W-.34,.68,z0+.47,.50,.25,.40);b(g,palette.metal,x0+W-.34,.9,z0+.36,.055,.18,.065);b(l.high,0x8ca4a7,x0+W-.34,1.43,z0+.13,.45,.57,.045);
   solid(l,0xaabdc1,x0+.42,.12,z0+D-.44,.60,.13,.64);b(l.high,0x8eb0b6,x0+.77,1.13,z0+D-.44,.035,1.72,.60);b(l.high,palette.metal,x0+.16,1.64,z0+D-.49,.11,.10,.15);
   room(l.floor,'Bathroom',doorX,z0+D-.30);
 }
 function ceiling(l){const g=new THREE.Group();g.name='Interior ceiling';l.g.add(g);l.ceiling=g;b(g,palette.plaster,w/2,story-.055,d/2,w,.10,d);for(let [x,z] of [[w*.24,d*.36],[w*.73,d*.40],[w*.35,d*.76]]){b(g,palette.woodDark,x,story-.16,z,.055,.22,.055);b(g,0xf5dfab,x,story-.29,z,.34,.12,.34);}}
 // Main floor: open circulation around a central staircase, distinct living/dining zones.
 const l=lv[0];
 if(id===3){
   // Garage cottage: living/front, galley kitchen, enclosed bedroom and bathroom.
   bathroom(l,0,0,space?1.80:1.65,space?1.98:1.79,.93);
   partition(l,'x',2.22,3.88,w,5.62);partition(l,'z',3.88,0,2.22);
   rug(l,5.08,space?1.22:1.36,2.12,space?1.64:1.78,0x819ca4);bed(l,space?4.98:4.78,space?.71:1.13,space?1.05:1.25,skin.bed,space?Math.PI/2:0);dresser(l,w-.44,.46,space?.65:.78,.42);
   kitchen(l,space?2.25:2.15,.38,1.45);rug(l,1.53,space?4.02:3.87,2.25,space?1.74:1.5);sofa(l,1.45,space?3.22:3.14,1.80);table(l,1.45,space?4.25:3.95,.83,.50,.43);
   table(l,space?5.38:5.55,4.42,1.05,.68);seat(l,space?5.38:5.55,3.64);bookshelf(l,.32,space?2.41:2.34,.40,.30);painting(l,1.95,2.23);
   room(0,'Living room',2.48,4.53);room(0,'Bedroom',5.62,1.88);room(0,'Kitchen',2.70,1.17);room(0,'Garage',w+1.20,3.35);
 }else{
   // Rear service room and a broad open living area; passage lanes kept clear on both sides.
   bathroom(l,0,0,space?2.10:1.65,space?2.10:1.79,.93);
   let kx=(id===5?1.99:2.08)+(space?.48:0),klen=id===4?2.45:id===2?1.75:1.35;
   kitchen(l,kx,.39,klen);room(0,'Kitchen',kx+.30,1.04);
   const cx=id===5?1.48:w*.23,cz=d*.50+(id===2?.55:0);
   rug(l,cx,cz+(space?(id===5?.31:.25):0),Math.min(2.3,w*.36),space?2.15:1.75);sofa(l,cx,cz-.47+(space?(id===5?.38:.32):0),Math.min(1.82,w*.30));table(l,cx,cz+.38+(space?(id===5?.58:.52):0),.84,.48,.42);
   // Home 2 family items, villa sideboard, and a craftsman's books & small desk.
   if(id===2){dresser(l,.39,d-1.03,.54,.42);b(l.furn,0xc5b6a2,.39,1.03,d-1.03,.20,.16,.16);room(0,'Sunroom',-1.32,4.30);room(0,'Pantry',w+.65,3.65);
   rug(l,6.12,1.77,1.65,2.02,0xc3ac85);table(l,6.12,1.77,.91,.74);seat(l,6.12,1.06,0x936a50);seat(l,6.12,2.47,0x936a50);
   b(l.furn,0xe9dfbd,6.12,.78,1.77,.30,.03,.24);cyl(l.furn,0x7d9966,6.12,.85,1.77,.075,.14);bookshelf(l,w-.43,d-.29,.68,.34);
   painting(l,w-.58,d-.16,'x',1.48);}
   if(id===4){bookshelf(l,.44,d-1.02,.66,.32);table(l,w-1.00,2.39,1.06,.69);seat(l,w-1.00,1.65);b(l.furn,0x96a584,w-1.00,.82,2.39,.18,.10,.18);room(0,'Conservatory',-1.37,4.40);room(0,'Terrace',w+1.92,5.55);
   rug(l,w-1.16,d-1.02,1.75,1.50,0xbcaa93);sofa(l,w-1.14,d-.66,1.52,0xa48b73,space?Math.PI:0);table(l,w-1.14,d-(space?1.70:1.50),.70,.40,.42);
   b(l.furn,0xe0d4b8,w-1.14,.48,d-(space?1.70:1.50),.26,.04,.16);painting(l,w-.35,d-.17,'z',1.54);}
   if(id===5){dresser(l,.39,d-1.11,.60,.42);b(l.furn,0x525b50,.39,1.04,d-1.11,.28,.16,.25);room(0,'Workshop',w+.65,4.65);room(0,'Garden shed',w+3.45+.70,3.82+1.55);
   table(l,w-.52,2.20,.72,.49,.79);b(l.furn,0x746d59,w-.52,.85,2.20,.38,.04,.23);b(l.furn,0xa49b7b,w-.59,.90,2.19,.13,.06,.10);lamp(l,w-.28,2.10,.85);
   bookshelf(l,w-.38,d-.26,.60,.32);painting(l,w-.18,2.10,'z',1.52);}
   // Keep the route from entrance and right-side extension clear.
   dresser(l,w-.40,.66,.62,.44);painting(l,w-.60,.155);room(0,'Living room',cx+.98,cz+.50);
   const g=l.furn;const n=14,run=S.z1-S.z0;
   for(let j=0;j<n;j++){let y=story*(j+1)/n,z=S.z1-(j+.5)*run/n;b(g,palette.wood,(S.x0+S.x1)/2,y-.07,z,S.x1-S.x0-.04,.14,run/n+.012);}
   // Handrails on both sides of the actual flight.
   for(let side of [S.x0,S.x1]){for(let j=0;j<=7;j++){let y=story*j/7,z=S.z1-run*j/7;b(g,palette.woodDark,side,y+.43,z,.056,.86,.056);}b(g,palette.wood,side,story*.5+.89,(S.z0+S.z1)/2,.075,.075,Math.hypot(run,story),Math.atan2(story,run));}
   // Upper landing / front guard at the stairwell edge.
   const u=lv[1],ug=u.furn;
   for(let side of [S.x0,S.x1]){b(ug,palette.woodDark,side,.52,(S.z0+S.z1)/2,.07,1.04,run);b(ug,palette.wood,side,1.06,(S.z0+S.z1)/2,.12,.09,run);}
   b(ug,palette.woodDark,(S.x0+S.x1)/2,.52,S.z1,S.x1-S.x0,1.04,.07);
   // Bedrooms have actual walls and separate doors, and a shared corridor across the back landing.
   const split=d*.43,frontSplit=d*.72;
   // Left bedroom, right bedroom (both outside stair footprint).
   const lx=S.x0-.20,rx=S.x1+.20;
   partition(u,'z',lx,0,split,.72);partition(u,'x',split,0,lx,lx*.70,space&&craft?-1:1);
   partition(u,'z',rx,0,split,.72);partition(u,'x',split,rx,w,w-.63);
   bed(u,space&&craft?.82:Math.min(lx-.68,1.0),1.16,space&&craft?1.25:Math.min(1.40,lx*.55));dresser(u,.43,split-.40,.60,.39);room(1,'Bedroom 1',lx*.70,split-.30);
   const rw=w-rx,bw=space&&craft?.78:Math.min(1.35,rw-.72);bed(u,space&&craft?5.48:w-bw/2-.20,space&&craft?1.10:1.13,bw);room(1,'Bedroom 2',w-.63,split-.30);
   // Upstairs reading nook and desk in front of stairs. Narrow house gets compact desk.
   rug(u,lx*.45,d*.76,Math.max(1.2,lx-.35),1.35,skin.rug);table(u,.57,d-.42,.82,.46);seat(u,.57,d-1.03);lamp(u,.57,d-.42,.77);bookshelf(u,lx-.42,d-.25,.70,.31);
   if(id===4){sofa(u,w-1.03,d-.77,1.42,0x998ba2,space?Math.PI:0);table(u,w-1.03,d-(space?1.80:1.45),.75,.43,.42);
    if(villa){
     for(const [xx,zz] of [[2.10,.48],[7.09,.49]]){
      vf.nightstand(u.furn,xx,0,zz);rect(1,xx,zz,.45,.44,'nightstand');villaShadow(u.furn,xx,zz,.72,.69);
      const lg=assetGroup(u.furn,'bedside lamp '+xx,'Lamp',xx,zz,[.68,.7,.68],0,null,.65);cyl(lg,0xb38a51,xx,.72,zz,.09,.11);
     }
     vf.wardrobe(u.furn,6.52,0,2.68,.88,.44,Math.PI);rect(1,6.52,2.68,.88,.44,'wardrobe');villaShadow(u.furn,6.52,2.68,1.18,.73);
     const leftWardrobeX=space?3.05:3.25;vf.wardrobe(u.furn,leftWardrobeX,0,.46,.74,.43,0);rect(1,leftWardrobeX,.46,.74,.43,'wardrobe');villaShadow(u.furn,leftWardrobeX,.46,1.05,.72);
    }
   }
   else {dresser(u,w-.52,d-.45,.70,.43);
    if(craft){
     const wx=space?1.50:2.25,wz=space?d-.25:.43;vf.wardrobe(u.furn,wx,0,wz,.58,.39,space?Math.PI:0);rect(1,wx,wz,.58,.39,'wardrobe');villaShadow(u.furn,wx,wz,.80,.62);
    }
   }
   painting(u,.25,d-.17,'z',1.45);room(1,'Reading nook',lx*.70,d*.76);
 }
 if(id===3){
  const g=lv[0].furn,hi=lv[0].high;
  // Panelradiator under sidofönstret: håller sig intill väggen.
  bevel(hi,0xddd8c5,.17,.48,1.43,.10,.55,.83,.025);
  for(let j=0;j<7;j++)bevel(hi,0xece3cd,.23,.48,1.08+j*.115,.045,.46,.06,.013);
  // Kaffekopp, öppen bok och underlägg på det befintliga soffbordet.
  bevel(g,0xdad1ba,1.34,.50,3.98+(space?.30:0),.31,.038,.23,.012,0,.14);
  b(g,0x926e48,1.34,.522,3.98+(space?.30:0),.010,.007,.21,0,.14);
  cyl(g,0xefe9d7,1.68,.54,3.94+(space?.30:0),.075,.12);
  cyl(g,0x845d39,1.68,.602,3.94+(space?.30:0),.056,.008);
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.041,.012,6,12),material(0xefe9d7));handle.position.set(1.75,.55,3.94+(space?.30:0));g.add(handle);
  // Riktiga dörrfronter och grepp på köksmodulerna, kakel bakom diskbänken.
  for(let j=0;j<3;j++){const x=2.15+j*.65+(space?.10:0);
   if(j!==1){bevel(g,0xe9dbc0,x,.47,.697,.57,.79,.036,.015);bevel(g,0xaeb5b0,x,.70,.728,.23,.03,.046,.012);}
   for(let k=0;k<3;k++)for(let m=0;m<2;m++){const tx=x-.21+k*.21;if(tx>2.38)b(hi,(j+k+m)%2?0xd4dfd6:0xe6e4d1,tx,1.16+m*.21,.145,.20,.20,.025);}
  }
  bevel(g,0xc79962,3.54+(space?.10:0),1.015,.42,.29,.026,.29,.014,0,.14);
  cyl(g,0xdad1ba,3.45+(space?.10:0),1.036,.36,.11,.025);
  // Spisens emaljerade front, ugnsgrepp och reglage (dekor, inte ett nytt recept).
  bevel(g,0xaeb5b0,2.80+(space?.10:0),.82,.728,.56,.14,.037,.012);
  for(let n=0;n<4;n++)cyl(g,0x48504f,2.80+(space?.10:0)+(n-1.5)*.115,.82,.758,.033,.045,Math.PI/2);
  bevel(g,0xaeb5b0,2.80+(space?.10:0),.708,.743,.43,.045,.065,.015);
  // Ett par enkla gardinveck, på samma vägg och utanför alla dörröppningar.
  for(const x of frontWindows)for(const sg of [-1,1])for(let n=0;n<4;n++)bevel(hi,0x8eaaab,x+sg*(.53+n*.046),1.43,d-.216,.055,1.36,.055,.02);
  bevel(g,0x926e48,space?5.38:5.55,.777,4.42,.25,.025,.22,.008);
  cyl(g,0x839065,space?5.38:5.55,.85,4.42,.065,.14);
  for(let n=0;n<3;n++)ball(g,0x6d874f,(space?5.38:5.55)+(n-1)*.047,.96,4.42,.057,.091);
  // Garagets arbetsyta får synliga lådor och en verktygstavla i befintliga arbetsbänken.
  const eg=extensions[0]?.inside;if(eg){bevel(eg,0xa68a66,1.62,1.47,.15,2.04,.74,.07,.022);for(let j=0;j<7;j++)for(let k=0;k<3;k++)b(eg,0x665c4a,.76+j*.28,1.25+k*.20,.194,.027,.027,.015);for(let j=0;j<4;j++){bevel(eg,0x48504f,.93+j*.33,1.47,.23,.055,.28,.05,.009);bevel(eg,0xa47c5a,.93+j*.33,1.31,.24,.075,.13,.055,.015);}}
  // Liten hållbar belysning i hallen och vardagsrummet – bara färg och armatur, inga nya spelobjekt.
  bevel(hi,0xefe9d7,2.10,story-.12,3.25,.42,.14,.42,.05);
  // Båda lamporna är återhållsamma och har kort räckvidd; inga extra skuggkartor.
  for(const [x,z] of [[2.10,3.25],[3.22,1.25]]){const light=new THREE.PointLight(0xffe6c6,.64,3.1,1.5);light.position.set(x,story-.26,z);hi.add(light);}

 }
 if(villa){
  // Lugn, mer påkostad villa: separat dekor och varma läsljus utan ny spellogik.
  for(const [f,x,z] of [[0,2.09,3.98+(space?.52:0)],[0,7.96,5.70],[1,8.07,5.75]]){
   const r=lv[f],g=r.furn;
   bevel(g,0x9c714a,x,.48,z,.25,.033,.17,.010,0,.12);bevel(g,0xe0d4b8,x,.502,z,.22,.022,.15,.008,0,.12);
  }
  for(const [f,x,z] of [[0,2.16,2.78],[0,7.84,5.60],[1,2.2,5.3]]){
   const light=new THREE.PointLight(0xffe4c2,.68,4.2,1.55);light.position.set(x,story-.22,z);lv[f].g.add(light);
  }
  // Innertaksbjälklag och trappans handräcken har tydliga träprofiler.
  for(let j=0;j<8;j++){
   const xx=.55+j*1.12;if(xx<S.x0||xx>S.x1)bevel(lv[0].high,0xd0b899,xx,story-.10,d/2,.095,.10,d-.20,.014);
  }
  // Breda fönsterbrädor och vävda gardinveck, inga nya blockerande möbler.
  for(let i=0;i<floors;i++){
   const win=i===0?frontWindows:Array.from({length:4},(_,j)=>w*(j+1)/5);
   for(const xx of win)for(const sg of [-1,1])for(let n=0;n<4;n++)bevel(lv[i].high,0xd7c8a9,xx+sg*(.51+n*.041),1.43,d-.225,.046,1.37,.050,.014);
  }
  for(let f=0;f<floors;f++)for(const xx of [w*.25,w*.72]){
   for(const sg of [-1,1])for(let j=0;j<4;j++)bevel(lv[f].high,0xd7c8a9,xx+sg*(.51+j*.043),1.42,.206,.047,1.28,.05,.014);
   bevel(lv[f].high,0x845d39,xx,2.11,.22,1.62,.035,.04,.008);
  }
  // Smyckade planteringar och lykta på den befintliga verandan.
  flowers(details,2.06,d+.52,0,1.34);flowers(details,7.36,d+.52,0,1.22);
  lightFixture(details,3.47,ground+1.49,d+.13);
 }
 if(craft){
  // Ljus, gröna textilier och enkla trädetaljer; inga nya hinder i gångarna.
  for(const [f,x,z] of [[0,1.7,3.2],[0,4.7,5.6],[1,1.35,5.2]]){
   const light=new THREE.PointLight(0xffe4bd,.49,3.5,1.55);light.position.set(x,story-.21,z);lv[f].g.add(light);
  }
  for(let f=0;f<floors;f++)for(const xx of [w*.25,w*.72])for(const sg of [-1,1])for(let n=0;n<3;n++)bevel(lv[f].high,0xd9c899,xx+sg*(.54+n*.044),1.43,.209,.048,1.26,.051,.014);
  for(let f=0;f<floors;f++)for(const xx of f? [w/3,w*2/3]:frontWindows)for(const sg of [-1,1])for(let n=0;n<3;n++)bevel(lv[f].high,0xd9c899,xx+sg*(.54+n*.044),1.43,d-.209,.048,1.26,.051,.014);
  // Öppen bok och keramikkopp på det befintliga soffbordet.
  bevel(l.furn,0x9c714a,1.38,.49,d*.50+.38+(space?.58:0),.25,.028,.18,.009,0,.12);
  b(l.furn,0xe9dfbd,1.38,.509,d*.50+.38+(space?.58:0),.24,.014,.17,0,.12);
  cyl(l.furn,0xefe9d7,1.65,.53,d*.50+.42+(space?.58:0),.054,.105);
 }
 // Closed ceiling only above the top floor (lower floor has the real upper slab and stair opening).
 ceiling(lv[floors-1]);
 // Decorative indoor curtains and family pictures are attached to the full wall geometry.
 for(let i=0;i<floors;i++){let ll=lv[i],g=ll.high;let wins=i===0?frontWindows:Array.from({length:id===4?4:id===5?2:3},(_,k)=>w*(k+1)/(id===4?5:id===5?3:4));for(let xx of wins){if(i===0&&Math.abs(xx-s.doorX)<.82)continue;if(!polished)for(let dx of [-.63,.63])b(g,skin.bed,xx+dx,1.43,d-.19,.18,1.38,.10);b(g,palette.woodDark,xx,2.16,d-.23,1.47,.045,.055);}}
 // Lot dressing, kept separate for later placement in game.
 const minX=id===2?-2.5:id===4?-2.9:-1.5,maxX=w+(id===5?5.7:id===3?3.7:id===4?3.1:2.5);
 if(!site){
 b(grounds,palette.lawn,(minX+maxX)/2,-.15,d/2+.30,maxX-minX,.16,d+4.0);
 for(let i=0;i<4;i++)b(grounds,0xcdc0a3,s.doorX,-.035,d+1.25+i*.47,.88,.05,.39);
 for(let i=0;i<5;i++){bush(grounds,minX+.6+i*.43,d+.65,.33);bush(grounds,maxX-.5-i*.43,.75,.30);}
 for(let i=0;i<6;i++)bush(grounds,w*.2+i*.55,-.56,.31);
 }
 Object.assign(model,{root,s,lv,roof,annex,details,grounds,extensions,colliders,doors,regions,rooms,stair:S,ground,toggleDoor,furniture:vf,bounds:{minX,maxX,minZ:-1.55,maxZ:d+2.25},setView(mode='exterior',floor=0){
  let walk=mode==='walk',exterior=mode==='exterior';roof.visible=exterior||walk;details.visible=exterior||walk;grounds.visible=exterior||walk;annex.visible=exterior||walk||floor===0;extensions.forEach(e=>e.high.visible=exterior||walk);
  lv.forEach((l,i)=>{l.g.visible=exterior||walk||i===floor;l.high.visible=exterior||walk;if(l.ceiling)l.ceiling.visible=walk;});
 }});
 if(furnished)model.furnitureLoad=vf.load();
 return model;
}
