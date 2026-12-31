import * as THREE from 'three';
import {hotelTexture,hotelBox,hotelContactMaterial} from './neighborhood-hotel-finish.js';
import {createHome2Furniture} from './neighborhood-home2-finish.js';

// Stålfabrikens tre separata linjer och personalutrymmen är en miljömodell,
// inte en del av spelarens produktionssystem.
export const MILLHAVEN={w:21,d:13.5,h:7.3,story:7.3,ground:.10,doorX:14.35,sign:-1};
const C={brick:0xa16b50,mortar:0x9b8a78,cream:0xc9c5b5,concrete:0x9da19a,iron:0x424e50,steel:0x879698,dark:0x303a3c,teal:0x4a7473,blue:0x627d8b,yellow:0xd9a438,orange:0xc88337,oak:0xa57b50,light:0xffe6b5,white:0xe1e0d4,green:0x8b9b76,red:0xaf5141};
const paint=c=>new THREE.Color(c).convertSRGBToLinear(),materials=new Map(),R=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
const glass=new THREE.MeshStandardMaterial({color:paint(0xb6d0ce),roughness:.18,metalness:.05,transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide});
function mat(c,k='metal'){const key=c+'|'+k;if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color:paint(c),roughness:k==='metal'?.44:k==='wood'?.78:.87,metalness:k==='metal'?.36:0,map:k==='metal'||k==='light'?null:hotelTexture(k),emissive:k==='light'?paint(c):0,emissiveIntensity:k==='light'?.65:0}));return materials.get(key);}
function group(g,name,x=0,y=0,z=0){const a=new THREE.Group();a.name=name;a.position.set(x,y,z);g.add(a);return a;}
function mesh(g,geo,m,x,y,z,name){const a=new THREE.Mesh(geo,m);a.name=name;a.position.set(x,y,z);a.castShadow=!m.transparent;a.receiveShadow=true;g.add(a);return a;}
function box(g,c,x,y,z,w,h,d,k='metal',name='',b=true){return mesh(g,hotelBox(w,h,d,b),typeof c==='number'?mat(c,k):c,x,y,z,name);}
function cyl(g,c,x,y,z,r,h,k='metal',name=''){return mesh(g,new THREE.CylinderGeometry(r,r,h,18),mat(c,k),x,y,z,name);}
function beam(g,c,a,b,t=.09,k='metal'){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),M=A.clone().add(B).multiplyScalar(.5);const v=box(g,c,M.x,M.y,M.z,t,A.distanceTo(B),t,k,'Structural brace',false);v.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());return v;}
function label(g,title,sub,x,y,z,w,h,turn=0,bg='#394e4c'){
 const a=group(g,title+' sign',x,y,z);a.rotation.y=turn;box(a,C.iron,0,0,0,w+.035,h+.035,.05,'metal','Sign frame');
 if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,256);ctx.strokeStyle='#c8b99a';ctx.lineWidth=4;ctx.strokeRect(10,10,748,236);ctx.fillStyle='#eee8db';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=title.length<=3?'bold 126px Arial':'bold 54px Arial';ctx.fillText(title,384,sub?90:128,720);if(sub){ctx.font='28px Arial';ctx.fillText(sub,384,183,720);}const t=new THREE.CanvasTexture(canvas);t.encoding=THREE.sRGBEncoding;mesh(a,new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.85}),0,0,.03,'Lettering');}
 return a;
}
function contact(g,x,z,w,d){const a=mesh(g,new THREE.PlaneGeometry(w,d),hotelContactMaterial(),x,.012,z,'Contact shadow');a.rotation.x=-Math.PI/2;a.castShadow=false;}
function light(g,x,y,z,w=1.35){box(g,C.dark,x,y,z,w,.16,.25,'metal','Pendant body');box(g,C.light,x,y-.09,z,w-.12,.04,.18,'light','Warm overhead strip');}
function chair(g,x,z,turn,desk=false){const a=group(g,desk?'Office swivel chair':'Break-room chair',x,0,z);a.rotation.y=turn;box(a,C.dark,0,.45,0,.48,.08,.47,'metal','Seat frame');box(a,desk?C.teal:C.green,0,.50,0,.47,.10,.46,'fabric','Cushion');box(a,desk?C.teal:C.green,0,.82,-.20,.46,.49,.09,'fabric','Backrest');if(desk){for(const X of [-.23,.23]){box(a,C.dark,X,.64,0,.055,.05,.31);box(a,C.iron,X,.54,.035,.038,.19,.038);}cyl(a,C.iron,0,.23,0,.035,.43);for(let n=0;n<5;n++){const q=box(a,C.iron,0,.06,0,.49,.04,.045,'metal');q.rotation.y=n*Math.PI/5;}}else for(const X of [-.18,.18])for(const Z of [-.18,.18])box(a,C.iron,X,.22,Z,.045,.44,.045);return a;}
function table(g,x,z,w,d){box(g,C.oak,x,.76,z,w,.085,d,'wood','Rounded worktop');for(const X of [-w/2+.10,w/2-.10])for(const Z of [-d/2+.09,d/2-.09])box(g,C.iron,x+X,.37,z+Z,.065,.75,.065);contact(g,x,z,w+.25,d+.25);}
function monitor(g,x,z,turn){const a=group(g,'Desk monitor',x,.805,z);a.rotation.y=turn;box(a,C.dark,0,.015,0,.28,.03,.20);box(a,C.iron,0,.12,-.03,.055,.22,.07);box(a,C.dark,0,.30,-.04,.48,.31,.06);box(a,0x678e95,0,.30,.001,.43,.26,.012,'light','Display');for(let i=0;i<4;i++)box(a,0xb0c3b9,-.08,.38-i*.045,.011,.22-i*.025,.012,.008,'light','Display text');box(a,C.dark,0,.017,.19,.36,.025,.13);box(a,C.dark,.26,.025,.19,.08,.04,.09);}
export function createMillhaven(parent,{finish=true}={}){
 const s=MILLHAVEN,{w:W,d:D,ground:Y}=s,root=group(parent,'Millhaven Manufacturing'),shell=group(root,'Brick and steel shell'),inside=group(root,'Factory interior',0,Y,0),roof=group(root,'Roof and roof trusses'),dynamic=group(root,'Moving doors and lockers'),colliders=[[]],doors=[],rooms=[],lines=[],chairClearance=[],walkClearance=[],lockerClearance=[];
 const model={root,s,ground:Y,colliders,doors,rooms,lines,chairClearance,walkClearance,lockerClearance,regions:[R(.27,W-.27,.27,D-.27)],stair:null,bounds:{minX:-1.6,maxX:W+1.6,minZ:-1.6,maxZ:D+1.6},setView(v){roof.visible=v!=='interior';},toggleDoor(d){d.open=!d.open;if(d.slide){d.pivot.position.y=d.open?d.slide*.92:0;d.pivot.scale.y=d.open?.08:1;}else d.pivot.rotation.y=d.open?d.angle:0;}};
 if(!finish){box(root,0xa38369,W/2,3.5,D/2,W,7,D,'plaster','Previous blockout');return model;}
 const furniture=createHome2Furniture(model);model.furniture=furniture;
 const obs=(x,z,w,d)=>{const a=R(x-w/2,x+w/2,z-d/2,z+d/2);colliders[0].push(a);return a;};
 const E=5.28, T=.22, P=15.30;
 function strip(g,axis,f,a,b,y,h,c,depth=T,k='plaster',name='Wall'){if(h<.005||b-a<.005)return;return axis==='x'?box(g,c,(a+b)/2,y,f,b-a,h,depth,k,name,false):box(g,c,f,y,(a+b)/2,depth,h,b-a,k,name,false);}
 function skin(axis,f,a,b,y0,y1,ext){if(y1-y0<.005||b-a<.005)return;const g=ext?shell:inside,offset=axis==='x'?(f<D/2?-1:1):(f<W/2?-1:1);strip(g,axis,f,a,b,(y0+y1)/2,y1-y0,ext?C.mortar:C.cream,T,'plaster','Wall section');
  if(ext){const face=f+offset*.125;const top=Math.min(y1,3.08);if(top>y0){for(let j=Math.floor(y0/.24);j*.24<top;j++){const lo=Math.max(y0,j*.24+.015),hi=Math.min(top,(j+1)*.24-.013);if(hi-lo<.005)continue;for(let i=Math.floor((a-j%2*.29)/.58);i*.58+j%2*.29<b;i++){const u=Math.max(a,i*.58+j%2*.29+.013),v=Math.min(b,(i+1)*.58+j%2*.29-.013);if(v-u>.01){const col=[C.brick,0xa6755c,0x92614d][Math.abs(i*11+j*7)%3];strip(g,axis,face,u,v,(lo+hi)/2,hi-lo,col,.056,'stone','Brickwork');if((axis==='z'&&f<W/2)||(axis==='x'&&v<P-.08))strip(g,axis,f-offset*.125,u,v,(lo+hi)/2,hi-lo,col,.034,'stone','Interior brickwork');}}}}
   const lo=Math.max(3.08,y0);if(y1>lo){strip(g,axis,face,a,b,(lo+y1)/2,y1-lo,0xa6afa6,.055,'metal','Steel siding');for(let i=Math.ceil(a/.34);i*.34<b;i++)strip(g,axis,face+offset*.04,Math.max(a,i*.34-.023),Math.min(b,i*.34+.023),(lo+y1)/2,y1-lo,C.steel,.036,'metal','Standing seam');}}
 }
 const win=(a,b,y0=3.10,y1=4.78)=>({a,b,y0,y1,kind:'window'}),opening=(a,b,h=2.2)=>({a,b,y0:Y,y1:h,kind:'door'});
 function wall(axis,f,a,b,holes=[],ext=true,top=E){let u=a;for(const o of [...holes].sort((a,b)=>a.a-b.a).concat([{a:b,b:b,y0:Y,y1:top}])){
  const coll=(a,b)=>axis==='x'?obs((a+b)/2,f,b-a,T):obs(f,(a+b)/2,T,b-a);
  if(u<o.a-.005){skin(axis,f,u,o.a,Y,top,ext);coll(u,o.a);}
  if(o.b>o.a){skin(axis,f,o.a,o.b,Y,o.y0,ext);skin(axis,f,o.a,o.b,o.y1,top,ext);if(o.kind==='window'){coll(o.a,o.b);const g=ext?shell:inside;strip(g,axis,f,o.a,o.b,(o.y0+o.y1)/2,o.y1-o.y0,glass,.024,'metal','Real glazing');for(const sign of [-1,1]){const at=f+sign*.13;for(let j=0;j<=Math.ceil((o.b-o.a)/.66);j++){const v=o.a+(o.b-o.a)*j/Math.ceil((o.b-o.a)/.66);strip(g,axis,at,v-.025,v+.025,(o.y0+o.y1)/2,o.y1-o.y0+.09,C.iron,.065,'metal','Mullion');}for(const y of [o.y0,(o.y0+o.y1)/2,o.y1])strip(g,axis,at,o.a-.05,o.b+.05,y,.065,C.iron,.075,'metal','Glazing frame');}}}u=o.b;}}
 const entry=opening(13.68,15.02),loading=opening(.85,4.35,3.54),mgt=opening(2.85,4.02),breakD=opening(6.03,7.23),lockD=opening(9.12,10.32);
 wall('x',.16,.16,W-.16,[loading,win(4.82,9.52),win(10.0,12.98),entry,win(16.13,19.98,.93,2.38)]);
 wall('x',D-.16,.16,W-.16,[win(.75,4.30,1.18,4.80),win(4.85,8.35,1.18,4.80),win(8.9,12.00,1.18,4.80),win(12.45,14.67,1.18,4.80),win(16.45,19.8,3.28,4.67)]);
 wall('z',.16,.16,D-.16,[win(1.0,4.0),win(5.15,8.15),win(9.25,12.2)]);
 wall('z',W-.16,.16,D-.16,[win(1.1,3.4,.95,2.38),win(5.0,8.2,.95,2.38),win(10.55,12.6,2.18,2.83)]);
 wall('z',P,.16,D-.16,[win(.62,2.53,1.02,2.39),mgt,win(4.62,5.75,1.0,2.37),breakD,lockD],false,3.05);
 wall('x',4.26,P,W-.16,[],false,3.05);wall('x',8.65,P,W-.16,[],false,3.05);
 function door(axis,f,o,name,slide=false,angle=Math.PI*.48){const X=axis==='x'?o.a:f,Z=axis==='x'?f:o.a,a=group(dynamic,name,X,Y,Z);a.rotation.y=axis==='x'?0:-Math.PI/2;const h=o.y1-Y,w=o.b-o.a,pivot=group(a,'Hinge');
  box(pivot,slide?C.steel:C.teal,w/2,h/2,0,w-.025,h,.075,'metal',slide?'Rolling shutter':'Steel door');
  if(slide){for(let i=.13;i<h-.07;i+=.17)for(const z of [-.055,.055])box(pivot,C.iron,w/2,i,z,w-.045,.029,.023,'metal','Shutter slat',false);box(pivot,C.dark,w/2,.095,0,w,.17,.13);}
  else{for(const zz of [-.06,.06]){box(pivot,C.dark,w-.14,1.02,zz,.07,.15,.025);box(pivot,C.steel,w-.22,1.02,zz*1.65,.21,.04,.05);}}
  const g=axis==='x'?shell:inside;for(const u of [o.a-.05,o.b+.05])strip(g,axis,f,u-.045,u+.045,Y+h/2,h+.09,C.iron,.26,'metal','Door jamb');strip(g,axis,f,o.a-.09,o.b+.09,o.y1+.06,.11,C.iron,.26,'metal','Lintel');
  const d={axis,fixed:f,a:o.a,q:o.b,x:axis==='x'?(o.a+o.b)/2:f,z:axis==='x'?f:(o.a+o.b)/2,floor:0,label:name,pivot,angle,slide:slide?h:0,open:false};doors.push(d);return d;}
 door('x',.16,entry,'Entrance',false,Math.PI*.48);door('x',.16,loading,'Loading bay',true);
 for(const [o,name] of [[mgt,'Manager office'],[breakD,'Break room'],[lockD,'Locker room']]){door('z',P,o,name,false,Math.PI*.48);label(inside,name.toUpperCase(),'',P-.15,2.52,(o.a+o.b)/2,1.30,.26,-Math.PI/2);}
 box(inside,C.concrete,W/2,-.07,D/2,W-.12,.14,D-.12,'stone','Concrete slab',false);
 for(let x=1;x<W;x+=3.8)box(inside,0x777e79,x,.004,D/2,.016,.009,D-.3,'stone','Expansion joint',false);
 for(const Z of [2.26,6.45,10.95])box(inside,0xb5b6a8,18.10,.009,Z,5.35,.018,Z===2.26?3.9:Z===6.45?4.15:4.22,'tile','Staff floor',false);
 // Täta takanslutningar, stålbalkar, takfackverk och travers som i konceptet.
 const ridge=7.06,run=D/2-.16;
 for(const side of [-1,1]){const z=D/2+side*run/2,slope=Math.atan((ridge-E)/run),p=box(roof,0x65706b,W/2,(E+ridge)/2,z,W+.44,.16,Math.hypot(run,ridge-E)+.42,'metal','Seamed pitched roof',false);p.rotation.x=side*slope;for(let i=.05;i<W;i+=.46){const b=box(roof,C.iron,i,(E+ridge)/2+.11,z,.035,.045,Math.hypot(run,ridge-E)+.35,'metal','Roof seam',false);b.rotation.x=side*slope;}}
 for(const X of [.16,W-.16]){
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([X,E,.16,X,E,D-.16,X,ridge,D/2],3));geo.computeVertexNormals();mesh(roof,geo,new THREE.MeshStandardMaterial({color:paint(0x8e9990),side:THREE.DoubleSide,roughness:.86}),0,0,0,'Closed gable');
 }
 for(const x of [.30,3.9,7.85,11.8,15.75,20.7]){
  beam(roof,C.iron,[x,E,.29],[x,ridge-.13,D/2],.14);beam(roof,C.iron,[x,ridge-.13,D/2],[x,E,D-.29],.14);beam(roof,C.iron,[x,E,.29],[x,E,D-.29],.15);
  for(const z of [2.4,4.6,8.9,11.1])beam(roof,C.steel,[x,E,z],[x,E+(ridge-E-.13)*(1-Math.abs(z-D/2)/run),D/2],.075);
 }
 for(const x of [.35,15.05])for(const z of [.48,4.30,8.55,13.0]){box(inside,C.iron,x,2.64,z,.19,5.28,.19,'metal','Steel column');obs(x,z,.22,.22);}
 for(const x of [.35,15.05])box(roof,C.iron,x,4.68,D/2,.18,.24,D-.64,'metal','Crane runway');
 const crane=group(roof,'Overhead bridge crane',7.7,4.60,8.65);box(crane,C.orange,0,0,0,14.8,.40,.34);box(crane,C.yellow,1.4,-.23,0,.65,.36,.54);beam(crane,C.dark,[1.4,-.35,0],[1.4,-1.34,0],.035);const hook=mesh(crane,new THREE.TorusGeometry(.15,.032,8,18,Math.PI*1.5),mat(C.iron),1.4,-1.44,0,'Crane hook');hook.rotation.z=Math.PI*.25;
 for(const x of [2.68,7.35,12.01])for(const z of [2.3,6.7,11.0]){beam(roof,C.iron,[x,5.25,z],[x,4.65,z],.04);light(roof,x,4.60,z);}
 for(const z of [2.25,6.45,10.95]){box(roof,C.white,18.16,3.07,z,5.45,.12,z===2.25?4.05:z===6.45?4.26:4.48,'plaster','Staff ceiling',false);light(roof,18.2,2.92,z,1.15);}
 label(shell,'MILLHAVEN MANUFACTURING','STEEL WORKS  ·  EST. 1968',9.2,4.78,-.28,6.8,.87,Math.PI,'#594641');
 label(shell,'GOODS IN','01',2.6,4.07,-.12,2.05,.44,Math.PI);label(shell,'PERSONNEL','ENTRANCE',14.35,2.94,-.12,1.58,.44,Math.PI);
 // Utvändiga pilastrar, skyddsbågar, lastportskåpa och separat entréskärmtak.
 for(const x of [.44,4.62,9.82,13.32,15.32,20.57]){box(shell,0x777e76,x,2.64,-.013,.29,5.24,.23,'stone','Facade pier');box(shell,C.iron,x,2.22,-.15,.095,.35,.17,'metal','Pier fixture');}
 box(shell,C.iron,2.6,3.63,-.04,3.75,.31,.43,'metal','Shutter housing');
 box(shell,C.steel,14.35,2.50,-.45,1.94,.13,.86,'metal','Entrance canopy');for(const x of [13.52,15.18])beam(shell,C.iron,[x,2.40,-.80],[x,2.19,.07],.075);
 for(const x of [.54,4.64]){cyl(shell,C.yellow,x,.45,-.33,.095,.90);cyl(shell,C.dark,x,.58,-.33,.099,.12);obs(x,-.33,.20,.20);}
 for(const x of [5.0,9.1,12.4,14.38]){box(shell,C.iron,x,4.01,-.16,.22,.33,.15);box(shell,C.dark,x,3.91,-.38,.38,.16,.39,'metal','Exterior lamp shade');box(shell,C.light,x,3.82,-.38,.28,.035,.29,'light','Lamp');}
 for(const x of [2.4,7.1,11.7,18.2]){box(roof,C.iron,x,6.42,3.39,.60,.33,.58,'metal','Roof ventilator base');box(roof,C.steel,x,6.68,3.39,.72,.24,.70,'metal','Vent cowl');for(let j=0;j<3;j++)box(roof,C.dark,x,6.60+j*.07,3.755,.54,.025,.02,'metal','Vent louvre');}
 for(const x of [.1,W-.1]){box(shell,C.iron,x,2.65,-.04,.085,5.1,.10);box(shell,C.steel,x,.23,.09,.13,.40,.13);}
 for(const z of [.07,D-.07])box(roof,C.dark,W/2,E-.02,z,W+.34,.15,.16,'metal','Gutter');
 // Tillverkningshall: tre tydligt olika, sammanhängande linjer med fria servicelängder.
 function roller(g,cx,cz,len,w=1.43){const a=group(g,'Roller conveyor',cx,0,cz);for(const X of [-w/2,w/2]){box(a,C.teal,X,.76,0,.12,.19,len);for(const Z of [-len/2+.15,len/2-.15]){box(a,C.iron,X,.37,Z,.09,.74,.09);box(a,C.dark,X,.027,Z,.20,.055,.19);}}for(let z=-len/2+.12;z<len/2;z+=.18){const c=cyl(a,C.steel,0,.82,z,.082,w-.14);c.rotation.z=Math.PI/2;}box(a,C.iron,0,.25,0,w,.09,len);return a;}
 function control(g,x,z){const a=group(g,'Operator console',x,0,z);box(a,C.iron,0,.56,0,.16,1.12,.16);box(a,C.dark,0,1.21,0,.42,.32,.32);box(a,0x81b3ac,.0,1.24,.167,.32,.19,.018,'light','Status screen');for(let i=0;i<3;i++){const b=cyl(a,i===0?C.red:i===1?C.green:C.yellow,-.10+i*.10,1.076,.12,.035,.05);b.rotation.x=Math.PI/2;}}
 function coil(g,x,z,r=.43){const a=group(g,'Coil stock',x,.23+r,z);const m=mesh(a,new THREE.TorusGeometry(r*.66,r*.34,14,32),mat(C.steel),0,0,0,'Steel coil');m.rotation.y=Math.PI/2;for(let i=-1;i<=1;i++){const q=mesh(a,new THREE.TorusGeometry(r*.66,r*.34,12,32),mat(C.steel),i*.17,0,0,'Wound steel');q.rotation.y=Math.PI/2;}box(g,C.oak,x,.10,z,.95,.18,.95,'wood','Stock pallet');}
 function sheet(g,x,z,w=1.0,n=4){for(let i=0;i<n;i++)box(g,C.steel,x,.88+i*.024,z,w,.024,.72,'metal','Sheet steel');}
 function panel(g,x,y,z,w,h,d){box(g,C.teal,x,y,z,w,h,d);box(g,C.dark,x,y,z+d/2+.013,w*.68,h*.55,.025,'metal','Inset access panel');for(const X of [-w*.25,w*.25])box(g,C.steel,x+X,y,z+d/2+.038,.045,.15,.03);}
 for(const [id,x,title] of [[1,2.68,'ROLL FORMING'],[2,7.35,'PRESS & CUT'],[3,12.01,'FINISHING']]){
  const g=group(inside,'Line '+id+' · '+title);const extent=R(x-1.10,x+1.10,1.66,11.82);lines.push({id,title,extent});
  box(g,0x686f69,x,.012,6.75,2.18,.023,10.24,'stone','Machine bay',false);
  for(const X of [x-1.1,x+1.1])box(g,C.yellow,X,.028,6.75,.055,.012,10.28,'metal','Safety stripe',false);
  for(const Z of [1.62,11.89])box(g,C.yellow,x,.028,Z,2.25,.012,.055,'metal','Safety stripe',false);
  roller(g,x,2.73,2.10);sheet(g,x,2.35,.98,3);roller(g,x,6.83,2.10);roller(g,x,10.54,2.38);
  if(id===1){
   coil(g,x-.55,4.18,.40);box(g,C.iron,x,.28,4.76,1.83,.56,1.85);
   for(const X of [x-.76,x+.76])panel(g,X,1.28,4.82,.38,1.53,1.51);
   for(let j=0;j<4;j++){const z=4.29+j*.35;for(const y of [.96,1.32]){const c=cyl(g,C.steel,x,y,z,.16,1.31);c.rotation.z=Math.PI/2;}}
   box(g,C.yellow,x,2.01,4.82,1.82,.14,1.63);control(g,x+.83,5.74);
   box(g,C.teal,x,.45,8.58,1.73,.34,1.38);box(g,C.teal,x,1.86,8.58,1.73,.16,1.38);for(const X of [x-.76,x+.76])box(g,C.teal,X,1.15,8.58,.20,1.42,1.38);box(g,C.dark,x,1.15,9.23,1.40,1.42,.09);box(g,glass,x,1.26,7.868,1.28,.95,.035,'metal','Roller inspection glass');for(let j=0;j<3;j++){const r=cyl(g,C.steel,x,.93+j*.20,8.27,.09,1.20);r.rotation.z=Math.PI/2;}
  }else if(id===2){
   box(g,C.iron,x,.39,4.81,1.97,.78,1.67);for(const X of [x-.76,x+.76]){box(g,C.teal,X,1.45,4.81,.37,2.72,1.67);box(g,C.yellow,X,1.35,3.97,.13,1.46,.13);}
   box(g,C.teal,x,2.59,4.81,1.97,.42,1.75);box(g,C.steel,x,1.85,4.81,1.13,.37,1.15);for(const X of [x-.37,x+.37])cyl(g,C.steel,X,2.17,4.81,.09,.55);
   box(g,C.steel,x,.84,4.81,1.22,.10,1.20);box(g,glass,x,1.40,5.60,1.24,1.15,.027,'metal','Press guard');control(g,x+.81,5.76);
   panel(g,x,1.13,8.58,1.80,1.76,1.44);box(g,C.yellow,x,1.90,8.58,1.85,.13,1.48);box(g,C.dark,x,.84,7.84,1.30,.27,.12);
  }else{
   box(g,C.dark,x,.31,4.81,1.94,.62,1.82);for(const X of [x-.84,x+.84])box(g,C.cream,X,1.51,4.81,.26,1.78,1.80);box(g,C.cream,x,.79,4.81,1.45,.34,1.80);box(g,C.cream,x,2.29,4.81,1.45,.22,1.80);box(g,C.iron,x,1.52,5.67,1.44,1.42,.08);for(const X of [x-.69,x+.69])box(g,C.iron,X,1.54,3.897,.08,1.24,.07);box(g,glass,x,1.54,3.849,1.26,1.12,.035,'metal','Enclosed finishing cell');box(g,C.steel,x-.47,1.40,4.24,.16,.66,.17);const r=cyl(g,C.steel,x+.25,1.40,4.34,.33,.24);r.rotation.x=Math.PI/2;box(g,C.yellow,x+.70,1.33,3.82,.075,.36,.055);control(g,x+.82,5.72);
   box(g,C.teal,x,.45,8.57,1.84,.90,1.55);box(g,C.steel,x,.92,8.57,1.90,.12,1.58);for(let j=0;j<5;j++)box(g,C.steel,x-.65+j*.30,1.0,8.48,.20,.14,.56);label(g,'QUALITY CHECK','',x,1.65,8.0,1.36,.27,Math.PI);
  }
  for(const z of [2.73,4.82,6.83,8.58,10.54])obs(x,z,z===4.82||z===8.58?2.16:1.55,z===4.82?2.07:z===8.58?1.80:z===10.54?2.40:2.10);
  if(id===1)obs(x-.55,4.18,.98,.98);
  label(g,'LINE 0'+id,title,x,3.52,2.05,1.94,.56,Math.PI);
  contact(g,x,6.73,2.16,10.0);
 }
 for(const x of [2.68,7.35,12.01]){
  box(inside,C.iron,x,.18,12.98,1.46,.32,.43,'metal','Stock rack');box(inside,C.steel,x,.37,12.98,1.52,.07,.45);for(let n=0;n<4;n++)box(inside,C.steel,x,.43+n*.035,12.98,1.36,.030,.38,'metal','Stacked steel stock');obs(x,12.98,1.52,.45);
  for(const z of [4.81,8.58])for(const side of [-1,1]){box(inside,C.dark,x+side*1.04,.42,z,.055,.39,.62,'metal','Motor cover');for(let i=0;i<4;i++)box(inside,C.steel,x+side*1.076,.34+i*.063,z,.024,.026,.48,'metal','Vent slots');for(const Z of [z-.29,z+.29]){const bolt=cyl(inside,C.steel,x+side*1.083,.57,Z,.027,.02);bolt.rotation.z=Math.PI/2;}}
 }
 // Fria korridorer visas som kontrasterande målade gångstråk.
 for(const [a,b] of [[.55,1.42],[3.86,6.17],[8.53,10.83],[13.19,14.88]]){walkClearance.push(R(a,b,1.20,12.2));box(inside,0x9a9f91,(a+b)/2,.014,6.7,b-a,.016,11.0,'stone','Pedestrian lane',false);for(const x of [a,b])box(inside,C.yellow,x,.025,6.7,.045,.012,11.0,'metal','Walkway edge',false);}
 walkClearance.push(R(.6,14.92,.49,1.35));box(inside,C.yellow,7.7,.025,1.38,14.7,.014,.055,'metal','Front cross aisle',false);
 // Personalutrymmen – möbler riktade mot arbetsytor och reserv bakom stolar.
 function seat(x,z,turn,room,target,desk=false){chair(inside,x,z,turn,desk);const r=.27,p=.65,dx=-Math.sin(turn)*p,dz=-Math.cos(turn)*p,body=obs(x,z,r*2,r*2);chairClearance.push({room,x,z,turn,target,pull:p,body,sweep:R(Math.min(x,x+dx)-r,Math.max(x,x+dx)+r,Math.min(z,z+dz)-r,Math.max(z,z+dz)+r)});}
 rooms.push({name:'Manager office',...R(P+.16,W-.26,.27,4.11)},{name:'Break room',...R(P+.16,W-.26,4.42,8.49)},{name:'Locker room',...R(P+.16,W-.26,8.81,D-.27)});
 table(inside,18.72,1.30,1.85,.76);obs(18.72,1.30,1.85,.76);seat(18.72,2.02,Math.PI,'Manager office',{x:18.72,z:1.3},true);monitor(inside,18.55,1.29,0);
 box(inside,C.white,19.36,.815,1.46,.25,.025,.35,'plaster','Production forms');box(inside,C.dark,17.95,.815,1.20,.20,.028,.27,'plaster','Notebook');
 box(inside,C.oak,20.32,.90,2.86,.50,1.80,1.45,'wood','Document cupboard');obs(20.32,2.86,.50,1.45);for(const z of [2.53,3.18]){box(inside,C.oak,20.05,.92,z,.048,1.60,.63,'wood','Cabinet front');box(inside,C.steel,20.009,1.0,z+.13,.04,.15,.04);}
 label(inside,'MANAGER','SHIFT PLANS',17.9,2.05,4.10,1.30,.52,Math.PI);box(inside,C.iron,16.98,1.83,4.10,.64,.73,.055,'metal','Notice frame');box(inside,C.white,16.98,1.83,4.064,.56,.64,.015,'plaster','Shift schedule');for(let i=0;i<5;i++)box(inside,C.steel,16.98,1.58+i*.09,4.052,.41,.018,.009,'metal','Schedule rows');cyl(inside,C.dark,19.42,.84,1.08,.09,.04);beam(inside,C.iron,[19.42,.86,1.08],[19.42,1.22,1.08],.04);box(inside,C.dark,19.42,1.24,1.21,.26,.10,.34,'metal','Desk lamp');box(inside,C.light,19.42,1.182,1.21,.20,.025,.26,'light','Desk light');box(inside,C.green,17,.29,1.0,.30,.58,.30,'plaster','Planter');obs(17,1.0,.34,.34);
 for(let j=0;j<3;j++){const q=mesh(inside,new THREE.SphereGeometry(.18,8,6),mat(C.green,'plaster'),17+Math.sin(j*2)*.10,.72+j*.07,1.0+Math.cos(j*2)*.10,'Plant');q.scale.y=1.5;}
 table(inside,18.2,6.43,1.65,.82);obs(18.2,6.43,1.65,.82);for(const x of [17.82,18.58]){seat(x,5.68,0,'Break room',{x,z:6.43});seat(x,7.18,Math.PI,'Break room',{x,z:6.43});}
 for(const [x,z] of [[17.8,6.19],[18.6,6.66]]){cyl(inside,C.white,x,.87,z,.07,.13,'ceramic','Coffee mug');box(inside,C.white,x+.17,.813,z,.22,.014,.28,'plaster','Lunch napkin');}
 box(inside,C.cream,20.25,.48,6.36,.62,.92,2.72,'wood','Kitchen base units');box(inside,C.dark,20.25,.96,6.36,.68,.085,2.76,'metal','Kitchen worktop');obs(20.25,6.36,.68,2.76);
 for(let i=0;i<4;i++){box(inside,C.oak,19.91,.51,5.37+i*.66,.045,.75,.63,'wood','Cabinet door');box(inside,C.steel,19.86,.75,5.37+i*.66,.05,.035,.19);}
 box(inside,C.dark,20.22,1.16,5.45,.38,.35,.40);box(inside,C.steel,20.12,1.13,5.45,.18,.14,.21);box(inside,C.white,20.09,1.06,5.45,.105,.1,.11,'ceramic','Coffee cup');
 box(inside,C.steel,20.22,1.16,7.22,.50,.30,.53);box(inside,C.dark,19.95,1.16,7.20,.03,.20,.34);box(inside,C.dark,20.18,1.008,6.27,.40,.035,.45);beam(inside,C.steel,[20.42,1.00,6.43],[20.42,1.22,6.43],.04);beam(inside,C.steel,[20.42,1.22,6.43],[20.17,1.22,6.43],.035);
 label(inside,'WORKERS','BREAK ROOM',18,1.90,4.42,1.48,.44,0);
 box(inside,C.cream,20.26,.90,8.12,.66,1.78,.57,'metal','Fridge');box(inside,C.white,19.91,1.28,8.12,.052,.91,.53,'metal','Fridge door');box(inside,C.white,19.91,.43,8.12,.052,.70,.53,'metal','Freezer door');for(const y of [.64,1.39])box(inside,C.steel,19.86,y,7.99,.05,.22,.045);obs(20.26,8.12,.72,.60);
 box(inside,C.oak,17.54,1.85,8.49,1.66,.86,.06,'wood','Bulletin board');box(inside,0xad9169,17.54,1.85,8.448,1.54,.74,.018,'fabric','Cork board');for(let i=0;i<4;i++){const a=box(inside,i===1?0xe9cb89:C.white,17.05+i*.31,1.87+(i%2)*.12,8.421,.24,.36,.011,'plaster','Staff notice');a.rotation.z=(i-1.5)*.045;}
 const clk=cyl(inside,C.dark,19.8,2.16,4.43,.22,.08);clk.rotation.x=Math.PI/2;const face=cyl(inside,C.white,19.8,2.16,4.48,.19,.02,'plaster');face.rotation.x=Math.PI/2;beam(inside,C.dark,[19.8,2.16,4.50],[19.86,2.27,4.50],.015);beam(inside,C.dark,[19.8,2.16,4.50],[19.68,2.18,4.50],.015);

 // Sex individuella plåtskåp med riktiga dörrar, ventilation, hylla och klädstång.
 for(let i=0;i<6;i++){const x=16.05+i*.74,z=12.79,w=.69,d=.58,h=1.94,a=group(dynamic,'Locker '+(i+1),x,Y,z);a.rotation.y=Math.PI;
  for(const side of [-1,1])box(a,C.steel,side*(w/2-.024),h/2,0,.048,h,d);
  box(a,C.dark,0,h/2,-d/2+.025,w-.085,h,.05);for(const y of [.075,1.57,1.91])box(a,C.steel,0,y,0,w-.08,.055,d-.05);
  beam(a,C.steel,[-w*.36,1.47,0],[w*.36,1.47,0],.033);
  const pivot=group(a,'Locker hinge',-w/2+.035,0,d/2-.016),panel=group(pivot,'Locker door panel');box(panel,i%3===0?C.blue:0x828e86,w/2-.035,h/2,0,w-.048,h-.09,.06);
  for(const cy of [.24,1.69])for(let n=0;n<4;n++)box(panel,C.iron,w/2-.035,cy+n*.041,.034,.32,.017,.012);
  box(panel,C.steel,w-.126,1.09,.046,.054,.15,.034);box(panel,C.dark,w-.126,1.12,.07,.025,.034,.02);
  label(panel,String(i+1).padStart(2,'0'),'',w/2-.035,1.53,.036,.16,.11,0,'#414d4c');
  const ring=mesh(panel,new THREE.RingGeometry(.047,.058,26),new THREE.MeshBasicMaterial({color:0xffd477,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}),w-.126,1.09,.083,'Locker focus');ring.visible=false;
  const target={kind:'wardrobe',label:'Locker '+(i+1),floor:0,dir:-1,ring,hinges:[{pivot,side:-1}],amount:0,open:false,
    get x(){const angle=pivot.rotation.y;return x-(-w/2+.035+(w-.126)*Math.cos(angle)+.083*Math.sin(angle));},y:1.09,get z(){const angle=pivot.rotation.y;return z-(d/2-.016-(w-.126)*Math.sin(angle)+.083*Math.cos(angle));}};
  furniture.targets.push(target);obs(x,z,w,d);lockerClearance.push({target,rect:R(x-w/2,x+w/2,11.53,12.44)});
 }
 for(const z of [10.38,10.55,10.72])box(inside,C.oak,18.2,.47,z,2.33,.115,.15,'wood','Changing bench slat');for(const x of [17.25,19.15])box(inside,C.iron,x,.22,10.55,.09,.44,.42);obs(18.2,10.55,2.33,.48);
 label(inside,'LOCKER ROOM','PPE REQUIRED ON FLOOR',18.05,2.07,8.84,2.10,.44,0);box(inside,C.steel,20.6,1.22,10.85,.055,1.44,.80,'metal','Mirror frame');box(inside,0xa6c0c3,20.56,1.22,10.85,.018,1.35,.72,'metal','Mirror');box(inside,C.iron,19.95,1.72,8.86,1.37,.11,.075,'metal','Coat hooks');for(let x=19.42;x<20.5;x+=.27)box(inside,C.steel,x,1.68,8.95,.055,.20,.13);
 for(const z of [4.10,4.42,8.49,8.82])box(inside,C.steel,18.12,.07,z,5.35,.14,.035,'metal','Skirting',false);
 for(const Z of [2.20,6.45,10.95])box(inside,C.steel,20.73,.07,Z,.035,.14,Z===2.20?3.8:4.15,'metal','Skirting',false);
 walkClearance.push(R(15.54,16.42,2.00,3.91),R(15.54,16.42,5.00,8.20),R(15.54,16.42,9.04,11.40));
 // Samla statisk geometri per skal, hall och tak. Dörrar och skåp behåller separata leder.
 model.batchStatics=()=>{for(const g of [shell,inside,roof]){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),meshes=[];g.traverse(m=>{if(m.isMesh)meshes.push({m,t:inv.clone().multiply(m.matrixWorld)});});g.clear();for(const {m,t} of meshes){m.parent?.remove(m);t.decompose(m.position,m.quaternion,m.scale);g.add(m);}}};
 return model;
}
