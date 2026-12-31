import * as THREE from 'three';
import {hotelTexture,hotelBox,hotelContactMaterial} from './neighborhood-hotel-finish.js';

export const WAREHOUSES={
 'warehouse-1':{w:13,d:10,h:6.4,story:6.4,doorX:6.5,sign:-1,ground:.10,label:'MILLHAVEN STORAGE',sub:'DRY GOODS  ·  LOCAL DISTRIBUTION',old:true},
 'warehouse-2':{w:11,d:14,h:7.8,story:7.8,doorX:5.5,sign:-1,west:true,ground:.10,label:'NORTH RIDGE LOGISTICS',sub:'WAREHOUSE 02  ·  GOODS IN / OUT',old:false}
};
const materials=new Map(),paint=c=>new THREE.Color(c).convertSRGBToLinear(),rect=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
const palette={concrete:0xb1aaa0,concreteDark:0x85847b,iron:0x354549,dark:0x394244,steel:0x778481,white:0xd9d8cd,orange:0xc78740,blue:0x496b7b,wood:0xa47c4c,woodDark:0x715432,cardboard:0xbd9b69,cardboardLight:0xc7a779,cardboardDark:0xaa8452,glass:0xb8c9ca};
function mat(c,kind='plaster'){
 const key=c+'|'+kind;
 if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color:paint(c),roughness:kind==='metal'?.44:kind==='light'?.33:.87,metalness:kind==='metal'?.35:0,map:kind==='metal'||kind==='light'?null:hotelTexture(kind),emissive:kind==='light'?paint(c):0,emissiveIntensity:kind==='light'?.65:0}));
 return materials.get(key);
}
const glass=new THREE.MeshStandardMaterial({color:paint(palette.glass),roughness:.19,metalness:.06,transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide});
const group=(g,name,x=0,y=0,z=0)=>{const a=new THREE.Group();a.name=name;a.position.set(x,y,z);g.add(a);return a;};
function mesh(g,geo,m,x,y,z,name=''){const a=new THREE.Mesh(geo,m);a.name=name;a.position.set(x,y,z);a.castShadow=!m.transparent;a.receiveShadow=true;g.add(a);return a;}
function box(g,c,x,y,z,w,h,d,kind='plaster',name='',bevel=true){return mesh(g,hotelBox(w,h,d,bevel),typeof c==='number'?mat(c,kind):c,x,y,z,name);}
function cyl(g,c,x,y,z,r,h,kind='metal',r2=r,name=''){return mesh(g,new THREE.CylinderGeometry(r2,r,h,16),typeof c==='number'?mat(c,kind):c,x,y,z,name);}
function shadow(g,x,z,w,d,y){const a=mesh(g,new THREE.PlaneGeometry(w,d),hotelContactMaterial(),x,y,z,'Soft contact');a.rotation.x=-Math.PI/2;a.castShadow=false;return a;}
function beam(g,c,a,b,thick=.10,depth=thick,kind='metal'){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),M=A.clone().add(B).multiplyScalar(.5);const v=box(g,c,M.x,M.y,M.z,thick,A.distanceTo(B),depth,kind,'Steel brace');v.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());return v;}
function sign(g,title,sub,x,y,z,w,h,turn=Math.PI,background='#384f4f'){
 const a=group(g,title+' sign',x,y,z);a.rotation.y=turn;
 box(a,palette.dark,0,0,0,w+.08,h+.07,.11,'metal');
 box(a,palette.white,0,0,.063,w,h,.015,'metal');
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#e3d3ad';ctx.lineWidth=5;ctx.strokeRect(12,12,1000,232);ctx.fillStyle='#eee2ca';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 72px Arial';ctx.fillText(title,512,sub?91:128,964);if(sub){ctx.font='27px Arial';ctx.fillText(sub,512,184,940);}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;mesh(a,new THREE.PlaneGeometry(w-.025,h-.025),new THREE.MeshStandardMaterial({map:t,roughness:.85}),0,0,.075,'Painted lettering');
 }
 return a;
}
function lamp(g,x,y,z,turn=0,out=false){
 const a=group(g,out?'Loading yard light':'Industrial luminaire',x,y,z);a.rotation.y=turn;
 box(a,palette.iron,0,.04,0,out?.34:.95,.12,.19,'metal');box(a,0xffe6bb,0,-.041,.018,out?.27:.84,.035,.15,'light');
 if(out){box(a,palette.iron,0,.14,-.095,.12,.17,.13,'metal');}
}
function pallet(g,c,x,y,z,w=.90,d=.82){
 const a=group(g,'Wooden pallet',x,y,z);
 for(const u of [-.35,0,.35])box(a,palette.woodDark,u*w/.9,.035,0,.11,.07,d,'wood');
 for(let i=0;i<5;i++)box(a,c,0,.095,-d/2+(i+.5)*d/5,w,.045,d/5-.019,'wood');
}
function carton(g,x,y,z,w=.48,h=.38,d=.43,i=0){
 const a=group(g,'Shipping carton',x,y,z),c=[palette.cardboard,palette.cardboardLight,palette.cardboardDark][i%3];
 box(a,c,0,h/2,0,w,h,d,'plaster','Cardboard',false);
 box(a,0xd4ba92,0,h+.003,0,.065,.008,d+.006,'plaster','Packing tape',false);
 box(a,0xd4ba92,0,h*.53,d/2+.003,.063,h*.94,.008,'plaster','Tape end',false);
 box(a,0xe5dfcf,-w*.22,h*.37,d/2+.009,.13,.085,.006,'plaster','Shipping label',false);
 for(let k=0;k<6;k++)box(a,0x535754,-w*.22-.05+k*.018,h*.369,d/2+.013,.008,.047,.005,'plaster','Barcode',false);
 return a;
}
function rack(g,x,z,w,d,y,levels,metal){
 const r=group(g,'Heavy-duty pallet rack',x,y,z);const H=levels*.97+.27;
 for(const X of [-w/2+.055,w/2-.055])for(const Z of [-d/2+.045,d/2-.045]){
  box(r,metal,X,H/2,Z,.09,H,.09,'metal','Rack upright',false);box(r,palette.concreteDark,X,.017,Z,.18,.035,.17,'metal','Baseplate',false);
  for(let n=0;n<levels;n++)box(r,palette.dark,X,.27+n*.97,Z+Math.sign(Z)*.049,.045,.06,.014,'metal','Rack slots',false);
 }
 for(let n=0;n<levels;n++){
  const h=.23+n*.97;
  for(const Z of [-d/2+.04,d/2-.04])box(r,palette.orange,0,h,Z,w,.115,.09,'metal','Pallet beam',false);
  box(r,palette.woodDark,0,h+.057,0,w-.12,.04,d-.10,'wood','Shelf deck',false);
  for(let j=0;j<Math.floor(w/.96);j++){
   const C=-w/2+.51+j*.95;
   if((j+2*n)%4===3)continue;
   pallet(r,palette.wood,C,h+.075,0,.88,d-.15);
   const count=(j+n)%3===1?2:1;
   for(let p=0;p<count;p++)for(const dz of [-.18,.18])carton(r,C,h+.208+p*.325,dz,.67,.316,.34,j+n+p);
  }
 }
 for(const X of [-w/2+.055,w/2-.055])for(let n=0;n<levels-1;n++)beam(r,metal,[X,.21+n*.97,-d/2+.045],[X,.21+(n+1)*.97,d/2-.045],.048,.052);
 shadow(g,x,z,w+.45,d+.4,y+.016);
}
function crates(g,x,z,y,w=1.30,d=1.02,stack=2){
 pallet(g,palette.wood,x,y,z,w,d);
 for(let n=0;n<stack;n++)for(const X of [-w*.23,w*.23])for(const Z of [-d*.22,d*.22])carton(g,x+X,y+.136+n*.39,z+Z,w*.45,.38,d*.43,n+Math.round(X*10+Z*10)+7);
 shadow(g,x,z,w+.35,d+.35,y+.014);
}
function officeDesk(g,x,z,y,rot=0){
 const a=group(g,'Shipping desk and computer',x,y,z);a.rotation.y=rot;
 box(a,palette.wood,0,.79,0,1.35,.075,.65,'wood','Desk top');
 for(const X of [-.59,.59])for(const Z of [-.25,.25])box(a,palette.iron,X,.39,Z,.065,.76,.065,'metal');
 box(a,palette.steel,.44,.40,0,.34,.68,.54,'metal','Steel drawer unit');
 for(let n=0;n<3;n++){box(a,palette.concrete,.44,.19+n*.22,.284,.31,.20,.025,'metal');box(a,palette.iron,.44,.19+n*.22,.312,.12,.035,.03,'metal','Handle');}
 box(a,palette.dark,-.16,.85,-.16,.40,.038,.29,'metal','Monitor base');box(a,palette.iron,-.16,1.00,-.16,.08,.28,.08,'metal');
 box(a,palette.dark,-.16,1.17,-.16,.51,.34,.09,'metal','Monitor');box(a,0x526d72,-.16,1.17,-.106,.446,.275,.015,'light','Display');
 box(a,palette.iron,-.15,.84,.12,.40,.025,.135,'metal','Keyboard');box(a,palette.iron,.13,.843,.12,.08,.035,.11,'metal','Mouse');
 for(let i=0;i<3;i++)box(a,0xe1dfd0,.40,.839+i*.018,-.16,.24,.013,.32,'plaster','Forms');
 const chair=group(a,'Desk chair',-.16,0,.78);cyl(chair,palette.iron,0,.22,0,.035,.43);for(let n=0;n<5;n++){const q=box(chair,palette.iron,0,.055,0,.38,.045,.05,'metal');q.rotation.y=n*Math.PI/5;}box(chair,0x59645f,0,.46,0,.43,.09,.43,'fabric','Cushion');box(chair,0x59645f,0,.77,.21,.42,.41,.075,'fabric','Backrest');box(chair,palette.iron,0,.61,.20,.055,.34,.055,'metal');
}
export function createWarehouse(parent,id,{finish=true}={}){
 const s=WAREHOUSES[id];if(!s)throw Error('Unknown warehouse');const {w:W,d:D,ground:Y,sign:S,old}=s,T=.24,E=old?4.75:6.15,FRONT=S<0?.16:D-.16,BACK=S<0?D-.16:.16,LEFT=.16,RIGHT=W-.16;
 const main=group(parent,id),root=s.west?group(main,'West-facing loading bays',0,0,W):main,shell=group(root,'Exterior'),inside=group(root,'Interior'),roof=group(root,'Roof'),moves=group(root,'Working doors');
 const colliders=[[]],doors=[],regions=[rect(LEFT+T/2,RIGHT-T/2,.29,D-.29)];
 const model={root:main,s:s.west?{...s,w:D,d:W,doorX:D/2}:s,ground:Y,colliders,doors,regions,stair:null,bounds:{minX:-1.6,maxX:(s.west?D:W)+1.6,minZ:-1.6,maxZ:(s.west?W:D)+1.6},setView(view){roof.visible=view!=='interior';},toggleDoor(d){d.open=!d.open;if(d.slide){d.pivot.position.y=d.open?d.slide*.91:0;d.pivot.scale.y=d.open?.09:1;}else d.pivot.rotation.y=d.open?d.angle:0;}};
 if(s.west)root.rotation.y=Math.PI/2;
 if(!finish){box(root,0x748782,W/2,s.h/2,D/2,W,s.h,D,'plaster','Former blockout',false);return model;}
 const face=old?0xa38572:0x8c9fa0,base=old?0x9d6450:0xa9aba1,clad=old?0xa4a29a:0x92a6a7,trim=old?0x585a55:0x52676e,roofC=old?0x505c5b:0x687a80,staff=old?0x8b6c48:0x597379;
 function block(x,z,w,d){colliders[0].push(rect(x-w/2,x+w/2,z-d/2,z+d/2));}
 function strip(g,axis,f,a,b,y,h,c,depth=T,kind='plaster',name='Wall'){
  if(b-a<.0001||h<.0001)return;
  return axis==='x'?box(g,c,(a+b)/2,y,f,b-a,h,depth,kind,name,false):box(g,c,f,y,(a+b)/2,depth,h,b-a,kind,name,false);
 }
 function skin(axis,f,a,b,y0,y1,exterior){
  if(y1-y0<.0001||b-a<.0001)return;
  strip(exterior?shell:inside,axis,f,a,b,(y0+y1)/2,y1-y0,exterior?face:0xd9d5c8,T,'plaster','Wall section');
  if(!exterior)return;
  const side=axis==='x'?(f< D/2?-1:1):(f<W/2?-1:1),v=f+side*(T/2+.016),wallBase=old?2.36:1.04;
  // Riktiga tegel-/betongskift och stående plåtprofiler på respektive väggfält.
  const lower=Math.min(y1,wallBase);
  if(lower>y0){
   strip(shell,axis,v,a,b,(y0+lower)/2,lower-y0,base,.047,'stone','Masonry base');
   const step=old?.22:.51,unit=old?.55:1.45;
   for(let j=Math.floor(y0/step);j*step<lower;j++){
    const lo=Math.max(y0,j*step+.009),hi=Math.min(lower,(j+1)*step-.010);if(hi-lo<.005)continue;
    for(let i=Math.floor((a-(j%2)*unit/2)/unit);i*unit+(j%2)*unit/2<b;i++){const start=Math.max(a,i*unit+(j%2)*unit/2+.014),end=Math.min(b,(i+1)*unit+(j%2)*unit/2-.014);if(end-start>.008)strip(shell,axis,v+side*.017,start,end,(lo+hi)/2,hi-lo,[base,old?0xa5735e:0xb7b8ab,old?0x8d5d4c:0xa1a69e][Math.abs(i*19+j*7)%3],.066,'stone',old?'Brick course':'Concrete panel');}
   }
  }
  const upper=Math.max(y0,wallBase);
  if(y1>upper){
   strip(shell,axis,v,a,b,(upper+y1)/2,y1-upper,clad,.065,'metal','Metal cladding');
   for(let i=Math.ceil(a/.29);i*.29<b;i++)strip(shell,axis,v+side*.037,Math.max(a,i*.29-.022),Math.min(b,i*.29+.022),(upper+y1)/2,y1-upper,trim,.052,'metal','Standing seam');
  }
  if(y0<wallBase&&y1>wallBase)strip(shell,axis,v,a,b,wallBase,.10,trim,.14,'metal','Drip flashing');
 }
 function windowFrame(axis,f,o,exterior=true){
  const g=exterior?shell:inside,h=o.y1-o.y0,y=o.y0+h/2;
  for(const off of [-1,1]){
   const at=f+off*(T/2+.035);
   for(const v of [o.a-.04,o.b+.04])strip(g,axis,at,v-.041,v+.041,y,h+.12,trim,.075,'metal','Window jamb');
   for(const v of [o.y0-.045,o.y1+.045])strip(g,axis,at,o.a-.083,o.b+.083,v,.088,trim,.085,'metal','Window sill');
   const count=Math.max(2,Math.round((o.b-o.a)/.57));
   for(let i=1;i<count;i++){const u=o.a+i*(o.b-o.a)/count;strip(g,axis,at,u-.018,u+.018,y,h,trim,.052,'metal','Mullion');}
   if(h>.65)strip(g,axis,at,o.a,o.b,y,.038,trim,.052,'metal','Transom');
  }
  strip(g,axis,f,o.a,o.b,y,h,glass,.026,'plaster','Real glass pane');
 }
 function wall(axis,f,a,b,openings=[],exterior=true,top=E){
  let from=a;for(const o of [...openings].sort((a,b)=>a.a-b.a).concat([{a:b,b:b,y0:Y,y1:top}])){
   if(from<o.a-.001){skin(axis,f,from,o.a,Y,top,exterior);if(axis==='x')colliders[0].push(rect(from,o.a,f-T/2,f+T/2));else colliders[0].push(rect(f-T/2,f+T/2,from,o.a));}
   if(o.b>o.a){
    skin(axis,f,o.a,o.b,Y,o.y0,exterior);skin(axis,f,o.a,o.b,o.y1,top,exterior);
    if(o.kind==='window'){if(axis==='x')colliders[0].push(rect(o.a,o.b,f-T/2,f+T/2));else colliders[0].push(rect(f-T/2,f+T/2,o.a,o.b));windowFrame(axis,f,o,exterior);}
   }from=o.b;
  }
 }
 const entry={a:W/2-.56,b:W/2+.56,y0:Y,y1:2.31,kind:'door'},loadA={a:1.04,b:4.48,y0:Y,y1:3.64,kind:'door'},loadB={a:W-4.48,b:W-1.04,y0:Y,y1:3.64,kind:'door'};
 const win=(a,b,y0=2.92,y1=4.23)=>({a,b,y0,y1,kind:'window'});
 wall('x',FRONT,LEFT,RIGHT,[loadA,entry,loadB]);
 wall('x',BACK,LEFT,RIGHT,[win(1.05,3.8,3.20,4.35),win(W/2-1.45,W/2+1.45,3.20,4.35),win(W-3.8,W-1.05,3.20,4.35)]);
 wall('z',LEFT,.16,D-.16,[win(2.0,4.05),win(D-3.26,D-1.04,3.03,4.24)]);
 wall('z',RIGHT,.16,D-.16,[win(2.0,4.05),win(D-3.26,D-1.04,3.03,4.24)]);
 // Tre separata öppningar på lastfasaden; fällbar persondörr och två
 // rullportar med fri höjd och vertikal portkollision i samma gångsystem.
 function door(axis,f,o,label,external=false,slide=false){
  const mid=(o.a+o.b)/2,h=o.y1-o.y0,span=o.b-o.a,x=axis==='x'?o.a:f,z=axis==='x'?f:o.a,turn=axis==='x'?0:-Math.PI/2;
  const a=group(moves,label,x,Y,z);a.rotation.y=turn;const pivot=group(a,'Hinge');
  const panel=slide?(old?0x818e89:0x718a92):staff;
  if(slide){
   box(pivot,panel,span/2,h/2,0,span-.032,h,.11,'metal','Roller door');
   for(let i=0;i<Math.floor(h/.17);i++){box(pivot,trim,span/2,.12+i*.17,.063,span-.06,.028,.034,'metal','Shutter slat',false);box(pivot,trim,span/2,.12+i*.17,-.063,span-.06,.028,.034,'metal','Shutter slat',false);}
   box(pivot,palette.iron,span/2,.12,0,span,.17,.16,'metal','Bottom bar');
   for(const Z of [-.12,.12])box(pivot,palette.iron,span/2,.61,Z,.31,.07,.07,'metal','Pull handle');
  }else{
   box(pivot,panel,span/2,h*.33,0,span-.02,h*.66,.075,'metal','Lower panel');
   box(pivot,panel,span/2,h*.945,0,span-.02,h*.11,.075,'metal');
   for(const u of [.05,span-.05])box(pivot,panel,u,h*.79,0,.10,h*.30,.075,'metal');
   box(pivot,glass,span/2,h*.79,0,span-.20,h*.24,.022,'plaster','Real glass pane');
   for(const side of [-1,1]){box(pivot,palette.iron,span-.13,.99,.059*side,.065,.15,.025,'metal');box(pivot,palette.iron,span-.20,.99,.092*side,.17,.038,.055,'metal','Lever handle');}
  }
  for(const v of [o.a-.065,o.b+.065])strip(shell,axis,f,v-.061,v+.061,Y+h/2,h+.08,trim,.31,'metal','Door jamb');
  strip(shell,axis,f,o.a-.12,o.b+.12,o.y1+.07,.14,trim,.32,'metal','Door lintel');
  if(slide){strip(shell,axis,f,o.a-.14,o.b+.14,o.y1+.31,.42,trim,.49,'metal','Roller housing');}
  const angle=external?(S<0?-1:1)*Math.PI*.48:Math.PI*.48;
  const d={axis,fixed:f,a:o.a,q:o.b,x:axis==='x'?mid:f,z:axis==='x'?f:mid,floor:0,label,open:false,pivot,angle,slide:slide?h:0};doors.push(d);return d;
 }
 door('x',FRONT,entry,'Entrance',true);
 door('x',FRONT,loadA,'Loading bay 1',true,true);door('x',FRONT,loadB,'Loading bay 2',true,true);
 for(const X of [loadA.a-.27,loadA.b+.27,loadB.a-.27,loadB.b+.27]){
  const y=Y+.48,z=FRONT+S*.16;
  cyl(shell,palette.orange,X,y,z,.082,.92,'metal');cyl(shell,palette.orange,X,y+.46,z,.085,.05,'metal');
  for(const dy of [-.22,.16])cyl(shell,palette.iron,X,y+dy,z,.084,.13,'metal');block(X,z,.18,.18);
 }
 const signz=FRONT+S*.19,turn=S<0?Math.PI:0;
 sign(shell,s.label,s.sub,W/2,old?4.34:5.25,signz,old?5.76:6.45,.64,turn,old?'#594d43':'#385762');
 for(const [i,o] of [loadA,loadB].entries()){
  sign(shell,'0'+(i+1),'',(o.a+o.b)/2,3.76,signz+.07*S,.47,.32,turn,'#354545');
  lamp(shell,(o.a+o.b)/2,4.54,FRONT+S*.28,turn,true);
 }
 lamp(shell,entry.a-.3,2.52,FRONT+S*.26,turn,true);
 for(const x of old?[.65,W-.65]:[W*.23,W*.77]){
  const y=old?3.11:5.60,g=group(shell,'Louvred ventilation',x,y,FRONT+S*.164);g.rotation.y=turn;
  box(g,palette.dark,0,0,0,.49,.42,.12,'metal');box(g,palette.steel,0,0,.076,.43,.36,.045,'metal');
  for(let i=0;i<5;i++)box(g,palette.iron,0,-.139+i*.068,.119,.37,.025,.052,'metal','Louvre slat',false);
 }
 const meter=group(shell,'Utility meter',entry.b+.24,1.66,FRONT+S*.19);meter.rotation.y=turn;
 box(meter,palette.iron,0,0,0,.28,.46,.12,'metal');box(meter,palette.steel,0,.05,.074,.21,.23,.033,'metal');box(meter,palette.dark,0,.075,.096,.16,.11,.015,'metal');
 box(meter,palette.iron,0,-.48,-.01,.052,.57,.055,'metal','Electrical conduit');

 // Sadeltak med slutna gavelspetsar, profiler, nockplåt och hängrännor.
 const ridge=s.h-.19,center=D/2,slope=(ridge-E)/(center-.13);
 for(const side of [-1,1]){
  const a=side<0?.035:center,b=side<0?center:D-.035,z=(a+b)/2,y=ridge-Math.abs(z-center)*slope,rot=side<0?-Math.atan(slope):Math.atan(slope);
  const deck=box(roof,roofC,W/2,y,z,W-.02,.17,(b-a)*Math.sqrt(1+slope*slope),'metal','Sealed roof deck',false);deck.rotation.x=rot;
  for(let i=0;i<Math.ceil(W/.37);i++){const x=.13+i*.37;if(x>W-.10)break;const seam=box(roof,i%4===0?trim:roofC,x,y+.095,z,.07,.08,(b-a)*Math.sqrt(1+slope*slope),'metal','Roof sheet seam',false);seam.rotation.x=rot;}
  for(const x of [.07,W-.07]){const v=box(roof,trim,x,y,z,.13,.20,(b-a)*Math.sqrt(1+slope*slope),'metal','Rake board',false);v.rotation.x=rot;}
  const zE=side<0?.045:D-.045,yE=ridge-Math.abs(zE-center)*slope-.065;
  box(roof,trim,W/2,yE,zE,W-.02,.19,.15,'metal','Eave and gutter');
  for(const x of [.23,W-.23]){cyl(roof,trim,x,yE/2,zE,.058,yE,'metal');box(roof,trim,x,.12,zE+.04,.14,.12,.17,'metal');}
 }
 box(roof,trim,W/2,ridge+.094,center,W,.17,.26,'metal','Ridge flashing',false);
 for(const x of [LEFT,RIGHT]){
  const v=new THREE.BufferGeometry();v.setAttribute('position',new THREE.Float32BufferAttribute([x,E,.16,x,E,D-.16,x,ridge,center,x,E,D-.16,x,E,.16,x,ridge,center],3));v.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1,1,0,0,0,.5,1],2));v.computeVertexNormals();mesh(roof,v,mat(clad,'metal'),0,0,0,'Sealed gable');
  box(shell,trim,x,E-.10,center,.14,.15,D-.30,'metal','Eave trim');
 }
 // Våta/färska skift ger det gamla lagret en egen karaktär. Den nyare
 // byggnaden har högre balkar och blågrå profilerad plåt.
 box(inside,palette.concrete,W/2,Y-.047,D/2,W-.34,.095,D-.34,'stone','Concrete slab',false);
 for(const x of [W/3,W*2/3])box(inside,palette.concreteDark,x,Y+.004,D/2,.023,.009,D-.42,'stone','Concrete expansion joint',false);
 for(const z of [D/3,D*2/3])box(inside,palette.concreteDark,W/2,Y+.005,z,W-.43,.009,.023,'stone','Concrete expansion joint',false);
 for(const x of [.31,W-.31])for(let z=1.0;z<D;z+=2.80){
  box(inside,trim,x,(E+Y)/2,z,.17,E-Y,.16,'metal','Structural column');
  box(inside,palette.iron,x,Y+.07,z,.29,.12,.27,'metal','Column foot');
 }
 for(let z=1.19;z<D-.60;z+=2.55){
  const y=E-.26;beam(inside,trim,[.29,y,z],[W-.29,y,z],.16,.19);beam(inside,trim,[.37,y,z],[W/2,y+.70,z],.12,.14);beam(inside,trim,[W/2,y+.70,z],[W-.37,y,z],.12,.14);
  beam(inside,trim,[W*.25,y,z],[W*.40,y+.48,z],.07,.08);beam(inside,trim,[W*.75,y,z],[W*.60,y+.48,z],.07,.08);
  for(const x of [W*.28,W*.72]){beam(inside,palette.iron,[x,y-.06,z],[x,y-.40,z],.041);lamp(inside,x,y-.45,z);}
 }
 // Markerade fria transportgångar, pallställ längs väggarna med en
 // bred mittgång, lastzoner vid portarna och ett separat arbetsrum.
 const innerZ=z=>S<0?z:D-z;
 for(const x of [W/2-1.05,W/2+1.05])box(inside,0xd3be76,x,Y+.007,D/2,.07,.009,D-.76,'plaster','Marked central aisle',false);
 for(const [n,x] of [[0,2.75],[1,W-2.75]]){
  const z=innerZ(1.10);
  box(inside,0xd3be76,x,Y+.008,z,3.34,.009,.07,'plaster','Loading line',false);
  for(const X of [x-1.64,x+1.64])box(inside,0xd3be76,X,Y+.008,innerZ(1.86),.07,.009,1.62,'plaster','Loading boundary',false);
  sign(inside,'BAY 0'+(n+1),'',x,3.87,FRONT-S*.18,.88,.28,turn+Math.PI,'#555a54');
 }
 // Håll lastportarnas passage fri. Sidopallställ och bakkantens arbetsrum
 // lämnar mittgång och alla dörrar åtkomliga även med spelarkollision.
 const rackStart=3.10,rackEnd=old?6.10:8.60,rowZ=innerZ((rackStart+rackEnd)/2),rowLength=rackEnd-rackStart,levels=old?3:4;
 // Fyra parallella pallställ. Mellan väggställen och de inre ställen
 // finns 1,16 m fria sidogångar i stället för nästan noll avstånd.
 function sideRack(x,z,w,d,tiers=levels,metal=old?palette.steel:palette.blue){const a=group(inside,'Side pallet rack',x,0,z);a.rotation.y=Math.PI/2;rack(a,0,0,w,d,Y,tiers,metal);block(x,z,d,w);}
 sideRack(1.12,rowZ,rowLength,1.18);sideRack(W-1.12,rowZ,rowLength,1.18);
 sideRack(3.43,rowZ,rowLength,1.12,levels-1,palette.steel);
 sideRack(W-3.43,rowZ,rowLength,1.12,levels-1,palette.steel);
 // Lastpallarna ligger nära väggarna före och efter ställraderna,
 // inte i sidogångarnas inlopp eller i passagen till expeditionsrummet.
 for(const [x,z,n] of [[1.14,innerZ(2.15),2],[W-1.14,innerZ(2.15),1],[1.14,innerZ(D-1.30),old?2:3]]){
  crates(inside,x,z,Y,1.28,1.04,n);block(x,z,1.28,1.04);
 }
 // Bakre expeditionsrum, del av hallen men avskärmat med verklig vägg,
 // dörr och glas mot arbetsgolvet.
 const officeX=W-4.08,officeZ=innerZ(D-2.93),oz0=Math.min(officeZ,BACK),oz1=Math.max(officeZ,BACK),oWin={a:officeX+.34,b:W-2.10,y0:1.02,y1:2.12,kind:'window'},oDoor={a:W-1.70,b:W-.64,y0:Y,y1:2.22,kind:'door'};
 wall('x',officeZ,officeX,RIGHT,[oWin,oDoor],false,2.75);wall('z',officeX,oz0,oz1,[],false,2.75);
 door('x',officeZ,oDoor,'Dispatch office');
 box(inside,0xb7b2a1,(officeX+RIGHT)/2,Y+.016,(officeZ+BACK)/2,RIGHT-officeX-.25,.025,Math.abs(BACK-officeZ)-.24,'tile','Office floor',false);
 box(inside,0xd1cbbd,(officeX+RIGHT)/2,2.71,(officeZ+BACK)/2,RIGHT-officeX,.08,Math.abs(BACK-officeZ),'plaster','Office ceiling');
 const deskx=officeX+1.70,deskz=BACK+S*.49;
 officeDesk(inside,deskx,deskz,Y,S>0?0:Math.PI);block(deskx,deskz,1.42,.70);
 // Stolen har en fri utdragsyta från bordet; kollisionen följer dess
 // verkliga centrum och rymmer även ryggstödet. Ingen stolinteraktion.
 block(deskx+(S>0?-.16:.16),deskz+(S>0?.78:-.78),.47,.50);
 const cx=officeX+.39,cz=officeZ+Math.sign(BACK-officeZ)*.62;
 box(inside,palette.steel,cx,Y+.91,cz,.57,1.82,.78,'metal','Filing cabinet');block(cx,cz,.60,.82);
 for(let i=0;i<4;i++){box(inside,palette.concrete,cx+.297,Y+.24+i*.43,cz,.023,.39,.69,'metal','Filing drawer');box(inside,palette.iron,cx+.327,Y+.24+i*.43,cz,.042,.04,.16,'metal','Drawer pull');}
 sign(inside,'DISPATCH','OFFICE',W-1.17,2.51,officeZ+S*.16,.79,.31,turn,'#455c5b');
 lamp(inside,W-2.0,2.65,(officeZ+BACK)/2);
 // Expeditionsrummets detaljer är dekorativa, placerade på bakväggen
 // med en fri gång mellan skrivbord, dörr och arkivskåp.
 const boardX=W-1.10,boardZ=BACK+S*.145,by=1.73,board=group(inside,'Dispatch board',boardX,by,boardZ);board.rotation.y=S<0?Math.PI:0;
 box(board,palette.woodDark,0,0,0,1.47,.87,.065,'wood');box(board,0xd5c8a9,0,0,.039,1.38,.79,.024,'plaster','Cork board');
 for(let i=0;i<5;i++){
  const px=-.49+(i%3)*.42,py=i<3?.18:-.19,paper=group(board,'Pinned shipping notice',px,py,.065);paper.rotation.z=((i*7)%5-2)*.045;
  box(paper,0xe6e1d3,0,0,0,.26,.29,.012,'plaster');
  for(let j=0;j<4;j++)box(paper,0x93948a,0,.076-j*.045,.008,.18-j*.016,.013,.004,'plaster','Printed line',false);
  box(paper,0xae6848,0,.124,.009,.025,.025,.013,'plaster','Push pin');
 }
 const clock=group(inside,'Office wall clock',officeX+.52,2.28,boardZ);clock.rotation.y=S<0?Math.PI:0;
 cyl(clock,palette.iron,0,0,0,.18,.065,'metal').rotation.x=Math.PI/2;cyl(clock,palette.white,0,0,.04,.155,.018,'plaster').rotation.x=Math.PI/2;
 for(let i=0;i<12;i++){const t=i*Math.PI/6,mark=box(clock,palette.dark,Math.sin(t)*.132,Math.cos(t)*.132,.053,.012,.024,.009,'metal');mark.rotation.z=-t;}
 const hour=box(clock,palette.iron,.024,.03,.063,.017,.089,.009,'metal');hour.rotation.z=-.66;
 const minute=box(clock,palette.iron,-.032,.053,.063,.012,.124,.009,'metal');minute.rotation.z=.51;
 const matX=W-1.14,matZ=officeZ+Math.sign(BACK-officeZ)*.60;
 box(inside,0x696d5f,matX,Y+.034,matZ,1.03,.026,.64,'fabric','Entrance mat');
 
 // Eldsläckare och anslagstavla är dekoration, inte nya spelobjekt.
 const fireX=W/2+.91,fireZ=FRONT-S*.27;
 cyl(inside,0xa84b3f,fireX,.60,fireZ,.102,.47,'metal',.102,'Extinguisher');box(inside,palette.iron,fireX,.87,fireZ,.19,.07,.12,'metal');box(inside,palette.white,fireX,.60,fireZ-S*.104,.12,.18,.012,'plaster');block(fireX,fireZ,.25,.25);
 if(s.west){
  // Portarna på det andra lagret vetter mot den befintliga västra
  // infarten. Omvandla även kollision, mål och navigeringsregioner.
  const transform=r=>rect(r.z0,r.z1,W-r.x1,W-r.x0);
  colliders[0]=colliders[0].map(transform);regions.splice(0,regions.length,...regions.map(transform));
  for(const d of doors){
   const {axis,fixed,a,q,x,z}=d;d.x=z;d.z=W-x;
   if(axis==='x'){d.axis='z';d.fixed=fixed;d.a=W-q;d.q=W-a;}
   else{d.axis='x';d.fixed=W-fixed;d.a=a;d.q=q;}
  }
 }
 // Samla stationär lagerinredning per fasad/golv/tak för att befintlig
 // materialbatchning ska ge låga draw calls även med många kartonger.
 model.batchStatics=()=>{
  for(const g of [shell,inside,roof]){
   g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),meshes=[];
   g.traverse(m=>{if(m.isMesh){meshes.push({m,t:inv.clone().multiply(m.matrixWorld)});}});
   g.clear();for(const {m,t} of meshes){m.parent?.remove(m);t.decompose(m.position,m.quaternion,m.scale);g.add(m);}
  }
 };
 return model;
}
