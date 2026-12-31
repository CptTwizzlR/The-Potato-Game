import * as THREE from 'three';
import {hotelTexture,hotelBox,hotelContactMaterial} from './neighborhood-hotel-finish.js';
import {createHome2Furniture} from './neighborhood-home2-finish.js';
import {MILLHAVEN_STAIR} from './neighborhood-layout.js';

// Stålfabrikens tre separata linjer och personalutrymmen är en miljömodell,
// inte en del av spelarens produktionssystem.
export const MILLHAVEN={w:23,d:13.5,h:8.55,story:3.15,ground:.10,doorX:18.05,sign:-1,wall:.27};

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
 const s=MILLHAVEN,{w:W,d:D,ground:Y,story:H}=s,root=group(parent,'Millhaven Manufacturing'),shell=group(root,'Brick and steel shell'),inside=group(root,'Factory interior',0,Y,0),roof=group(root,'Roof and roof trusses'),dynamic=group(root,'Moving doors and lockers'),colliders=[[]],doors=[],rooms=[],lines=[],chairClearance=[],walkClearance=[],lockerClearance=[];
 const S=MILLHAVEN_STAIR, U=16.95, levels=[{g:inside,colliders:colliders[0],doors:[],walls:[],rooms:[],chairClearance:[],walkClearance:[]}];
 const upper=group(root,'Level 1 · Offices',0,Y+H,0),basement=group(root,'Level B · Staff and technical rooms',0,Y-H,0),stairs=group(root,'Steel stairs and landings');
 for(const [f,g] of [[-1,basement],[1,upper]]){colliders[f]=[];levels[f]={g,colliders:colliders[f],doors:[],walls:[],rooms:[],chairClearance:[],walkClearance:[]};}
 const model={root,s,S,L:null,minFloor:-1,levels,ground:Y,colliders,doors,rooms,lines,chairClearance,walkClearance,lockerClearance,
 regions:[R(.27,W-.27,.27,D-.27)],insideAt(x,z,f){return x>(f===1?U+.05:.27)&&x<W-.27&&z>.27&&z<D-.27;},
 bounds:{minX:-1.6,maxX:W+1.6,minZ:-1.6,maxZ:D+1.6},
 setView(v){roof.visible=!['interior','ground','upper','basement'].includes(v);shell.visible=v!=='basement';inside.visible=v!=='basement';upper.visible=!['ground','basement'].includes(v);basement.visible=v!=='ground'&&v!=='upper';stairs.visible=!['ground','upper','basement'].includes(v);dynamic.visible=v!=='upper';},
 toggleDoor(d){d.open=!d.open;if(d.slide){d.pivot.position.y=d.open?d.slide*.92:0;d.pivot.scale.y=d.open?.08:1;}else d.pivot.rotation.y=d.open?d.angle:0;}
 };
 if(!finish){box(root,0xa38369,W/2,3.5,D/2,W,7,D,'plaster','Previous blockout');return model;}
 const furniture=createHome2Furniture(model);model.furniture=furniture;
 const obs=(x,z,w,d)=>{const a=R(x-w/2,x+w/2,z-d/2,z+d/2);colliders[0].push(a);return a;};
 const E=6.50, T=.22, P=17.03;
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
 const entry=opening(17.38,18.72),loading=opening(.85,4.35,3.54),rear=opening(17.38,18.72);
 wall('x',.16,.16,W-.16,[loading,win(4.82,9.52,3.10,5.55),win(10.0,16.75,3.10,5.55),entry,win(19.45,22.43,3.65,5.78)]);
 wall('x',D-.16,.16,W-.16,[win(.75,4.30,1.18,5.50),win(4.85,8.35,1.18,5.50),win(8.9,12.00,1.18,5.50),win(12.45,16.8,1.18,5.50),rear,win(19.45,22.43,3.65,5.78)]);
 wall('z',.16,.16,D-.16,[win(1.0,4.0,3.10,5.65),win(5.15,8.15,3.10,5.65),win(9.25,12.2,3.10,5.65)]);
 wall('z',W-.16,.16,D-.16,[win(1.1,3.4,3.68,5.78),win(5.0,8.2,3.68,5.78),win(9.55,12.6,3.68,5.78)]);
 function door(axis,f,o,name,slide=false,angle=Math.PI*.48){const X=axis==='x'?o.a:f,Z=axis==='x'?f:o.a,a=group(dynamic,name,X,Y,Z);a.rotation.y=axis==='x'?0:-Math.PI/2;const h=o.y1-Y,w=o.b-o.a,pivot=group(a,'Hinge');
  box(pivot,slide?C.steel:C.teal,w/2,h/2,0,w-.025,h,.075,'metal',slide?'Rolling shutter':'Steel door');
  if(slide){for(let i=.13;i<h-.07;i+=.17)for(const z of [-.055,.055])box(pivot,C.iron,w/2,i,z,w-.045,.029,.023,'metal','Shutter slat',false);box(pivot,C.dark,w/2,.095,0,w,.17,.13);}
  else{for(const zz of [-.06,.06]){box(pivot,C.dark,w-.14,1.02,zz,.07,.15,.025);box(pivot,C.steel,w-.22,1.02,zz*1.65,.21,.04,.05);}}
  const g=axis==='x'?shell:inside;for(const u of [o.a-.05,o.b+.05])strip(g,axis,f,u-.045,u+.045,Y+h/2,h+.09,C.iron,.26,'metal','Door jamb');strip(g,axis,f,o.a-.09,o.b+.09,o.y1+.06,.11,C.iron,.26,'metal','Lintel');
  const d={axis,fixed:f,a:o.a,q:o.b,x:axis==='x'?(o.a+o.b)/2:f,z:axis==='x'?f:(o.a+o.b)/2,floor:0,label:name,pivot,angle,slide:slide?h:0,open:false};doors.push(d);levels[0].doors.push(d);return d;}
 door('x',.16,entry,'Entrance',false,Math.PI*.48);door('x',.16,loading,'Loading bay',true);door('x',D-.16,rear,'Rear exit',false,-Math.PI*.48);
 // Hål i bjälklaget för källartrappan, motsvarande hål i terrängen.
 function slab(g,x0,x1,z0,z1,color=C.concrete){if(x1-x0>.01&&z1-z0>.01)box(g,color,(x0+x1)/2,-.08,(z0+z1)/2,x1-x0,.16,z1-z0,'stone','Floor slab',false);}
 function cutSlab(g,x0,x1){slab(g,x0,S.x0,.06,D-.06);slab(g,S.x1,x1,.06,D-.06);slab(g,S.x0,S.x1,.06,S.z0);slab(g,S.x0,S.x1,S.z2,D-.06);}
 cutSlab(inside,.06,W-.06);cutSlab(upper,U,W-.06);slab(basement,.06,W-.06,.06,D-.06);
 for(let x=1;x<U;x+=3.8)box(inside,0x777e79,x,.004,D/2,.016,.009,D-.3,'stone','Expansion joint',false);
 // Täta takanslutningar, stålbalkar, takfackverk och travers som i konceptet.
 const ridge=8.28,run=D/2-.16;
 for(const side of [-1,1]){const z=D/2+side*run/2,slope=Math.atan((ridge-E)/run),p=box(roof,0x65706b,W/2,(E+ridge)/2,z,W+.44,.16,Math.hypot(run,ridge-E)+.42,'metal','Seamed pitched roof',false);p.rotation.x=side*slope;for(let i=.05;i<W;i+=.46){const b=box(roof,C.iron,i,(E+ridge)/2+.11,z,.035,.045,Math.hypot(run,ridge-E)+.35,'metal','Roof seam',false);b.rotation.x=side*slope;}}
 for(const X of [.16,W-.16]){
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([X,E,.16,X,E,D-.16,X,ridge,D/2],3));geo.computeVertexNormals();mesh(roof,geo,new THREE.MeshStandardMaterial({color:paint(0x8e9990),side:THREE.DoubleSide,roughness:.86}),0,0,0,'Closed gable');
 }
 for(const x of [.30,4.6,9.1,13.7,18.2,22.7]){
  beam(roof,C.iron,[x,E,.29],[x,ridge-.13,D/2],.14);beam(roof,C.iron,[x,ridge-.13,D/2],[x,E,D-.29],.14);beam(roof,C.iron,[x,E,.29],[x,E,D-.29],.15);
  for(const z of [2.4,4.6,8.9,11.1])beam(roof,C.steel,[x,E,z],[x,E+(ridge-E-.13)*(1-Math.abs(z-D/2)/run),D/2],.075);
 }
 for(const x of [.35,16.95])for(const z of [.48,4.30,8.55,13.0]){box(inside,C.iron,x,3.25,z,.19,6.50,.19,'metal','Steel column');obs(x,z,.22,.22);}
 for(const x of [.35,16.95])box(roof,C.iron,x,5.38,D/2,.18,.24,D-.64,'metal','Crane runway');
 const crane=group(roof,'Overhead bridge crane',8.65,5.30,8.65);box(crane,C.orange,0,0,0,16.6,.40,.34);box(crane,C.yellow,1.4,-.23,0,.65,.36,.54);beam(crane,C.dark,[1.4,-.35,0],[1.4,-1.34,0],.035);const hook=mesh(crane,new THREE.TorusGeometry(.15,.032,8,18,Math.PI*1.5),mat(C.iron),1.4,-1.44,0,'Crane hook');hook.rotation.z=Math.PI*.25;
 for(const x of [2.8,8.60,14.40])for(const z of [2.3,6.7,11.0]){beam(roof,C.iron,[x,6.45,z],[x,5.65,z],.04);light(roof,x,5.60,z);}
 label(shell,'MILLHAVEN MANUFACTURING','STEEL WORKS  ·  EST. 1968',9.2,5.93,-.28,6.8,.87,Math.PI,'#594641');
 label(shell,'GOODS IN','01',2.6,4.07,-.12,2.05,.44,Math.PI);label(shell,'PERSONNEL','ENTRANCE',18.05,2.94,-.12,1.58,.44,Math.PI);
 // Utvändiga pilastrar, skyddsbågar, lastportskåpa och separat entréskärmtak.
 for(const x of [.44,4.62,9.82,17.13,18.95,22.57]){box(shell,0x777e76,x,3.25,-.013,.29,6.44,.23,'stone','Facade pier');box(shell,C.iron,x,2.22,-.15,.095,.35,.17,'metal','Pier fixture');}
 box(shell,C.iron,2.6,3.63,-.04,3.75,.31,.43,'metal','Shutter housing');
 box(shell,C.steel,18.05,2.50,-.45,1.94,.13,.86,'metal','Entrance canopy');for(const x of [17.22,18.88])beam(shell,C.iron,[x,2.40,-.80],[x,2.19,.07],.075);
 for(const x of [.54,4.64]){cyl(shell,C.yellow,x,.45,-.33,.095,.90);cyl(shell,C.dark,x,.58,-.33,.099,.12);obs(x,-.33,.20,.20);}
 for(const x of [5.0,9.1,12.4,18.08]){box(shell,C.iron,x,4.01,-.16,.22,.33,.15);box(shell,C.dark,x,3.91,-.38,.38,.16,.39,'metal','Exterior lamp shade');box(shell,C.light,x,3.82,-.38,.28,.035,.29,'light','Lamp');}
 for(const x of [2.4,7.1,12.4,20.5]){box(roof,C.iron,x,7.64,3.39,.60,.33,.58,'metal','Roof ventilator base');box(roof,C.steel,x,7.90,3.39,.72,.24,.70,'metal','Vent cowl');for(let j=0;j<3;j++)box(roof,C.dark,x,7.82+j*.07,3.755,.54,.025,.02,'metal','Vent louvre');}
 for(const x of [.1,W-.1]){box(shell,C.iron,x,3.25,-.04,.085,6.4,.10);box(shell,C.steel,x,.23,.09,.13,.40,.13);}
 for(const z of [.07,D-.07])box(roof,C.dark,W/2,E-.02,z,W+.34,.15,.16,'metal','Gutter');
 // Tillverkningshall: tre tydligt olika, sammanhängande linjer med fria servicelängder.
 function roller(g,cx,cz,len,w=1.43){const a=group(g,'Roller conveyor',cx,0,cz);for(const X of [-w/2,w/2]){box(a,C.teal,X,.76,0,.12,.19,len);for(const Z of [-len/2+.15,len/2-.15]){box(a,C.iron,X,.37,Z,.09,.74,.09);box(a,C.dark,X,.027,Z,.20,.055,.19);}}for(let z=-len/2+.12;z<len/2;z+=.18){const c=cyl(a,C.steel,0,.82,z,.082,w-.14);c.rotation.z=Math.PI/2;}box(a,C.iron,0,.25,0,w,.09,len);return a;}
 function control(g,x,z){const a=group(g,'Operator console',x,0,z);box(a,C.iron,0,.56,0,.16,1.12,.16);box(a,C.dark,0,1.21,0,.42,.32,.32);box(a,0x81b3ac,.0,1.24,.167,.32,.19,.018,'light','Status screen');for(let i=0;i<3;i++){const b=cyl(a,i===0?C.red:i===1?C.green:C.yellow,-.10+i*.10,1.076,.12,.035,.05);b.rotation.x=Math.PI/2;}}
 function coil(g,x,z,r=.43){const a=group(g,'Coil stock',x,.23+r,z);const m=mesh(a,new THREE.TorusGeometry(r*.66,r*.34,14,32),mat(C.steel),0,0,0,'Steel coil');m.rotation.y=Math.PI/2;for(let i=-1;i<=1;i++){const q=mesh(a,new THREE.TorusGeometry(r*.66,r*.34,12,32),mat(C.steel),i*.17,0,0,'Wound steel');q.rotation.y=Math.PI/2;}box(g,C.oak,x,.10,z,.95,.18,.95,'wood','Stock pallet');}
 function sheet(g,x,z,w=1.0,n=4){for(let i=0;i<n;i++)box(g,C.steel,x,.88+i*.024,z,w,.024,.72,'metal','Sheet steel');}
 function panel(g,x,y,z,w,h,d){box(g,C.teal,x,y,z,w,h,d);box(g,C.dark,x,y,z+d/2+.013,w*.68,h*.55,.025,'metal','Inset access panel');for(const X of [-w*.25,w*.25])box(g,C.steel,x+X,y,z+d/2+.038,.045,.15,.03);}
 for(const [id,x,title] of [[1,2.8,'ROLL FORMING'],[2,8.60,'PRESS & CUT'],[3,14.40,'FINISHING']]){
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
 for(const x of [2.8,8.60,14.40]){
  box(inside,C.iron,x,.18,12.98,1.46,.32,.43,'metal','Stock rack');box(inside,C.steel,x,.37,12.98,1.52,.07,.45);for(let n=0;n<4;n++)box(inside,C.steel,x,.43+n*.035,12.98,1.36,.030,.38,'metal','Stacked steel stock');obs(x,12.98,1.52,.45);
  for(const z of [4.81,8.58])for(const side of [-1,1]){box(inside,C.dark,x+side*1.04,.42,z,.055,.39,.62,'metal','Motor cover');for(let i=0;i<4;i++)box(inside,C.steel,x+side*1.076,.34+i*.063,z,.024,.026,.48,'metal','Vent slots');for(const Z of [z-.29,z+.29]){const bolt=cyl(inside,C.steel,x+side*1.083,.57,Z,.027,.02);bolt.rotation.z=Math.PI/2;}}
 }
 // Fria korridorer visas som kontrasterande målade gångstråk.
 for(const [a,b] of [[.55,1.60],[4.00,7.40],[9.80,13.20],[15.60,16.76],[17.18,18.80]]){walkClearance.push(R(a,b,1.20,12.2));box(inside,0x9a9f91,(a+b)/2,.014,6.7,b-a,.016,11.0,'stone','Pedestrian lane',false);for(const x of [a,b])box(inside,C.yellow,x,.025,6.7,.045,.012,11.0,'metal','Walkway edge',false);}
 walkClearance.push(R(.60,18.80,.62,1.43));box(inside,C.yellow,9.7,.025,1.46,18.2,.014,.055,'metal','Front cross aisle',false);
 // Källar- och kontorsvåningen har riktiga rum, dörrar och kollisionsytor.
 buildFloors({model,levels,colliders,doors,rooms,chairClearance,walkClearance,lockerClearance,furniture,inside,upper,basement,stairs,dynamic,S,U,W,D,Y,H,slab,cutSlab});
 // Samla statisk geometri per skal, hall och tak. Dörrar och skåp behåller separata leder.
 model.batchStatics=()=>{for(const g of [shell,inside,roof,upper,basement]){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),meshes=[];g.traverse(m=>{if(m.isMesh)meshes.push({m,t:inv.clone().multiply(m.matrixWorld)});});g.clear();for(const {m,t} of meshes){m.parent?.remove(m);t.decompose(m.position,m.quaternion,m.scale);g.add(m);}}};
 return model;
}

// Tre verkliga våningsnivåer. Källaren ligger under marken, kontorsplanet
// upptar bara sidoflygeln så maskinhallen har kvar sin höga travers.
function buildFloors({model,levels,colliders,doors,rooms,chairClearance,walkClearance,lockerClearance,furniture,inside,upper,basement,stairs,dynamic,S,U,W,D,Y,H,slab,cutSlab}){
 const dyn={0:group(dynamic,'Ground room doors',0,Y,0),[-1]:group(model.root,'Basement doors and lockers',0,Y-H,0),1:group(model.root,'Office doors',0,Y+H,0)};
 const ceiling=group(model.root,'Office ceilings',0,Y+H,0),flights={};
 const oldView=model.setView;model.setView=v=>{oldView(v);dyn[-1].visible=!['ground','upper'].includes(v);dyn[1].visible=!['ground','basement'].includes(v);dynamic.visible=!['upper','basement'].includes(v);ceiling.visible=!['ground','upper','basement','interior'].includes(v);stairs.visible=true;for(const f of [-1,0])if(flights[f])flights[f].visible=v==='basement'?f===-1:v==='upper'?f===0:true;};
 const obs=(f,x,z,w,d,wall=false)=>{const a=R(x-w/2,x+w/2,z-d/2,z+d/2);colliders[f].push(a);if(wall)levels[f].walls.push(a);return a;};
 function wall(f,axis,c,a,b,holes=[],h=H-.18){
  const g=levels[f].g,th=.18;let start=a;
  function span(p,q,y,height,block){if(q-p<=.001||height<=.001)return;const x=axis==='x'?(p+q)/2:c,z=axis==='x'?c:(p+q)/2,w=axis==='x'?q-p:th,d=axis==='x'?th:q-p;box(g,f<0?0x9ca5a0:C.cream,x,y,z,w,height,d,'plaster','Painted wall',false);if(block){obs(f,x,z,w,d,true);box(g,C.dark,x,.07,z,w+.015,.14,d+.03,'metal','Skirting',false);}}
  for(const o of holes.concat([{a:b,b:b}])){span(start,o.a,h/2,h,true);if(o.b>o.a){
    span(o.a,o.b,(2.21+h)/2,h-2.21,false);const x=axis==='x'?o.a:c,z=axis==='x'?c:o.a,w=o.b-o.a,g=levels[f].g;
    const a=group(dyn[f],o.name,x,0,z);a.rotation.y=axis==='x'?0:-Math.PI/2;const pivot=group(a,'Hinge');
    box(pivot,C.teal,w/2,1.10,0,w-.035,2.2,.075,'metal','Painted steel door');
    for(const k of [-1,1]){box(pivot,C.iron,w-.14,1.04,k*.052,.075,.16,.026);box(pivot,C.steel,w-.21,1.04,k*.085,.20,.045,.045);}
    for(const p of [o.a-.04,o.b+.04])box(g,C.iron,axis==='x'?p:c,1.10,axis==='x'?c:p,axis==='x'?.09:.25,2.24,axis==='x'?.25:.09,'metal','Jamb');
    box(g,C.iron,axis==='x'?(o.a+o.b)/2:c,2.24,axis==='x'?c:(o.a+o.b)/2,axis==='x'?w+.17:.25,.10,axis==='x'?.25:w+.17,'metal','Door lintel');
    const door={axis,fixed:c,a:o.a,q:o.b,x:axis==='x'?(o.a+o.b)/2:c,z:axis==='x'?c:(o.a+o.b)/2,floor:f,label:o.name,pivot,angle:o.angle??(axis==='x'&&o.front===-1?-Math.PI*.48:Math.PI*.48),slide:0,open:false};doors.push(door);levels[f].doors.push(door);
    if(axis==='x')label(g,o.name.toUpperCase(),'',door.x,2.51,c+(o.front??-1)*.12,1.25,.25,(o.front??-1)<0?Math.PI:0);
    else label(g,o.name.toUpperCase(),'',c-.12,2.52,door.z,1.25,.25,-Math.PI/2);
   }start=o.b;}
 }
 const O=(a,b,name,front=-1)=>({a,b,name,front});
 function room(f,name,x0,x1,z0,z1,color){const r={floor:f,name,...R(x0,x1,z0,z1)};rooms.push(r);levels[f].rooms.push(r);box(levels[f].g,color,(x0+x1)/2,.008,(z0+z1)/2,x1-x0,.016,z1-z0,'tile','Room floor',false);return r;}
 function seat(f,x,z,turn,roomName,target,desk=false){chair(levels[f].g,x,z,turn,desk);const r=.27,p=.65,dx=-Math.sin(turn)*p,dz=-Math.cos(turn)*p,body=obs(f,x,z,r*2,r*2),entry={floor:f,room:roomName,x,z,turn,target,pull:p,body,sweep:R(Math.min(x,x+dx)-r,Math.max(x,x+dx)+r,Math.min(z,z+dz)-r,Math.max(z,z+dz)+r)};chairClearance.push(entry);levels[f].chairClearance.push(entry);}
 function desk(f,x,z,name,turn=0){const g=levels[f].g;table(g,x,z,1.65,.73);obs(f,x,z,1.65,.73);seat(f,x,z+.73*Math.cos(turn),turn+Math.PI,name,{x,z},true);monitor(g,x-.20,z,turn);box(g,C.white,x+.45,.815,z,.26,.024,.32,'plaster','Forms');}
 function shelf(f,x,z,w,d=1.0,h=1.9){const g=levels[f].g;obs(f,x,z,w,d);for(const X of [-w/2+.06,w/2-.06])for(const Z of [-d/2+.05,d/2-.05])box(g,C.iron,x+X,h/2,z+Z,.085,h,.085);for(const yy of [.18,.80,1.43]){box(g,C.steel,x,yy,z,w,.085,d,'metal','Shelf');for(let j=0;j<3;j++)box(g,j%2?C.steel:C.oak,x+(j-1)*w*.29,yy+.19,z,w*.23,.30,d*.70,j%2?'metal':'wood','Parts crate');}}
 function bench(f,x,z,w,d){const g=levels[f].g;table(g,x,z,w,d);obs(f,x,z,w,d);for(let i=0;i<4;i++){box(g,C.dark,x-w*.31+i*w*.19,.84,z,.18,.12,.19,'metal','Tool case');box(g,C.steel,x-w*.31+i*w*.19,.93,z,.12,.06,.12,'metal','Tool');}}
 function path(f,x0,x1,z0,z1){const r={floor:f,...R(x0,x1,z0,z1)};levels[f].walkClearance.push(r);if(f!==0)walkClearance.push(r);}
 // Markplanet: produktionshallen är öppen men personalområdet under
 // kontorsvåningen används till verktygsförråd och expedition.
 wall(0,'z',19.06,5.97,D-.16,[O(6.84,8.0,'Tool crib'),O(10.47,11.67,'Dispatch office')]);
 wall(0,'x',9.55,19.06,W-.16,[]);wall(0,'x',5.97,22.28,W-.16,[]);
 room(0,'Tool crib',19.18,W-.27,6.10,9.43,0x89938c);room(0,'Dispatch office',19.18,W-.27,9.67,D-.27,0xb6b8a8);
 shelf(0,21.02,6.63,2.4,.74);bench(0,21.08,8.89,2.3,.74);
 desk(0,21.05,10.65,'Dispatch office');box(inside,C.oak,22.45,.92,12.37,.50,1.84,.85,'wood','Dispatch cabinet');obs(0,22.45,12.37,.50,.85);
 for(const z of [7.75,11.50])light(inside,21.0,2.89,z,1.45);
 label(inside,'DISPATCH','GOODS OUT',21.10,1.9,9.67,1.40,.38,0);
 label(inside,'TOOLS','RETURN AFTER SHIFT',21.10,1.9,9.42,1.40,.38,Math.PI);
 // Kontorsplanet: fri glasad gång med utsikt ner på produktionen.
 const railY=.98;
 for(let z=.42;z<D-.20;z+=1.25){box(upper,C.iron,U+.05,.51,z,.09,1.02,.09);box(upper,glass,U+.055,.52,Math.min(z+.59,D-.27),.035,.74,Math.min(1.17,D-.23-z),'metal','Gallery safety glazing');}
 box(upper,C.iron,U+.05,railY,D/2,.095,.105,D-.46,'metal','Gallery handrail');
 // Korridor och två faktiska kontorsrum.
 wall(1,'z',19.06,5.97,D-.16,[O(6.84,8.0,'Planning office'),O(10.47,11.67,'Manager office')]);
 wall(1,'x',9.55,19.06,W-.16,[]);wall(1,'x',5.97,22.28,W-.16,[]);
 room(1,'Planning office',19.18,W-.27,6.10,9.43,0xc0bca8);room(1,'Manager office',19.18,W-.27,9.67,D-.27,0xc6c0aa);
 box(upper,0x899487,17.92,.012,9.5,1.52,.022,6.95,'fabric','Gallery runner',false);
 desk(1,21.03,7.0,'Planning office');desk(1,21.05,10.65,'Manager office');
 for(const z of [7.95,12.37]){box(upper,C.oak,22.45,.92,z,.50,1.84,.85,'wood','Document cabinet');obs(1,22.45,z,.50,.85);box(upper,C.steel,22.17,.95,z+.14,.045,.16,.06);}
 label(upper,'PRODUCTION PLANNING','SHIFT RECORDS',21.10,1.85,9.42,1.5,.44,Math.PI);
 label(upper,'MANAGER','MILLHAVEN STEEL WORKS',21.10,1.96,9.67,1.5,.44,0);
 for(const z of [7.70,11.50]){box(ceiling,C.white,21.0,2.85,z,3.8,.12,3.55,'plaster','Office ceiling',false);light(ceiling,21.02,2.73,z,1.40);}
 path(1,17.18,18.75,5.55,13.05);
 // Planeringstavla, pärmar, skrivbordslampor och små kontorsdetaljer.
 function pinboard(g,x,z,title,turn=0){const a=group(g,title+' board',x,1.92,z);a.rotation.y=turn;box(a,C.iron,0,0,0,1.7,.74,.065);box(a,0xd4cbb2,0,0,.043,1.60,.64,.027,'wood','Cork board');for(let i=0;i<4;i++){const q=box(a,C.white,-.53+i*.35,(i%2)*.08-.04,.065,.25,.36,.013,'plaster','Pinned notice');q.rotation.z=(i-1.5)*.045;for(let j=0;j<4;j++)box(a,C.steel,-.53+i*.35,(i%2)*.08+.07-j*.052,.075,.16,.012,.008,'metal','Printed line');}}
 pinboard(upper,20.98,5.99,'Planning',0);pinboard(upper,20.75,D-.28,'Manager',Math.PI);
 pinboard(inside,21.1,D-.28,'Dispatch',Math.PI);
 for(const z of [7.0,10.65]){cyl(upper,C.white,21.55,.87,z-.18,.065,.13,'ceramic','Mug');cyl(upper,C.dark,21.69,.84,z+.16,.065,.035);beam(upper,C.dark,[21.69,.86,z+.16],[21.69,1.24,z+.16],.035);box(upper,C.dark,21.69,1.24,z+.05,.25,.10,.31);box(upper,C.light,21.69,1.18,z+.05,.22,.025,.27,'light','Desk lamp');}
 // Under marken: personalutrymmen och tekniska rum kring en bred mittgång.
 for(const z of [.16,D-.16])wall(-1,'x',z,.16,W-.16);
 for(const x of [.16,W-.16])wall(-1,'z',x,.16,D-.16);
 const front=[O(2.40,3.65,'Break room',1),O(8.63,9.83,'Locker room',1),O(14.55,15.75,'Parts storage',1)];
 const back=[O(3.1,4.35,'Maintenance workshop'),O(10.55,11.8,'Electrical room'),O(17.2,18.45,'Materials archive')];
 wall(-1,'x',5.48,.16,18.75,front);wall(-1,'x',7.77,.16,W-.16,back);
 for(const x of [6.65,12.80,18.75])wall(-1,'z',x,.16,5.48);
 for(const x of [7.75,15.35])wall(-1,'z',x,7.77,D-.16);
 const B=basement;
 room(-1,'Break room',.27,6.53,.27,5.36,0xb6b8a8);room(-1,'Locker room',6.77,12.68,.27,5.36,0xaab1a9);room(-1,'Parts storage',12.92,18.63,.27,5.36,0x89938c);
 room(-1,'Maintenance workshop',.27,7.63,7.89,D-.27,0x969b91);room(-1,'Electrical room',7.87,15.23,7.89,D-.27,0x919a91);room(-1,'Materials archive',15.47,W-.27,7.89,D-.27,0xa1a79e);
 box(B,0x898e85,W/2,.012,6.63,W-.56,.024,1.94,'stone','Basement corridor',false);
 for(const x of [2.4,6.8,11.2,15.6,20.0])light(B,x,2.92,6.63,1.4);
 for(const r of levels[-1].rooms){const x=(r.x0+r.x1)/2,z=(r.z0+r.z1)/2;light(B,x,2.92,z,1.55);}
 // Fikarummet: fyra fria stolar och en separat bänk för kaffe och lunch.
 table(B,3.05,2.45,1.8,.82);obs(-1,3.05,2.45,1.8,.82);for(const x of [2.62,3.48]){seat(-1,x,1.69,0,'Break room',{x,z:2.45});seat(-1,x,3.21,Math.PI,'Break room',{x,z:2.45});cyl(B,C.white,x,.87,2.45,.07,.13,'ceramic','Coffee mug');}
 box(B,C.cream,.65,.49,2.56,.65,.94,3.1,'wood','Kitchen base units');box(B,C.dark,.65,.98,2.56,.69,.085,3.15,'metal','Countertop');obs(-1,.65,2.56,.69,3.15);
 for(let i=0;i<4;i++){box(B,C.oak,.995,.50,1.48+i*.68,.05,.79,.64,'wood','Cupboard door');box(B,C.steel,1.029,.78,1.48+i*.68,.04,.04,.21);}
 box(B,C.dark,.69,1.16,1.55,.40,.34,.40);box(B,C.steel,.86,1.16,1.55,.09,.16,.22);box(B,C.steel,.69,1.14,3.46,.52,.30,.53);box(B,C.dark,.97,1.14,3.46,.03,.20,.33);
 box(B,C.steel,.64,1.00,2.49,.43,.045,.48);beam(B,C.steel,[.45,1.0,2.62],[.45,1.23,2.62],.04);beam(B,C.steel,[.45,1.23,2.62],[.73,1.23,2.62],.04);
 box(B,C.white,5.99,.91,.69,.67,1.82,.66);box(B,C.steel,5.62,1.26,.69,.075,.28,.06);obs(-1,5.99,.69,.67,.66);
 // Skåpraden står mot nordväggen. Dörrar och handtag fungerar enskilt.
 for(let i=0;i<6;i++){
  const x=7.20+i*.84,z=.65,w=.72,d=.60,h=1.94,a=group(dyn[-1],'Locker '+(i+1),x,0,z);
  for(const k of [-1,1])box(a,C.steel,k*(w/2-.024),h/2,0,.048,h,d);
  box(a,C.dark,0,h/2,-d/2+.025,w-.085,h,.05);for(const y of [.075,1.57,1.91])box(a,C.steel,0,y,0,w-.08,.055,d-.05);
  beam(a,C.steel,[-w*.36,1.47,0],[w*.36,1.47,0],.033);
  const pivot=group(a,'Locker hinge',-w/2+.035,0,d/2-.016),panel=group(pivot,'Locker door panel');box(panel,i%3===0?C.blue:0x828e86,w/2-.035,h/2,0,w-.048,h-.09,.06);
  for(const cy of [.24,1.69])for(let n=0;n<4;n++)box(panel,C.iron,w/2-.035,cy+n*.041,.034,.32,.017,.012);
  box(panel,C.steel,w-.126,1.09,.046,.054,.15,.034);box(panel,C.dark,w-.126,1.12,.07,.025,.034,.02);
  label(panel,String(i+1).padStart(2,'0'),'',w/2-.035,1.53,.036,.16,.11,0,'#414d4c');
  const ring=mesh(panel,new THREE.RingGeometry(.047,.058,26),new THREE.MeshBasicMaterial({color:0xffd477,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}),w-.126,1.09,.083,'Locker focus');ring.visible=false;
  const target={kind:'wardrobe',label:'Locker '+(i+1),floor:-1,dir:1,ring,hinges:[{pivot,side:-1}],amount:0,open:false,
    get x(){const angle=pivot.rotation.y;return x+(-w/2+.035+(w-.126)*Math.cos(angle)+.083*Math.sin(angle));},y:1.09,get z(){const angle=pivot.rotation.y;return z+(d/2-.016-(w-.126)*Math.sin(angle)+.083*Math.cos(angle));}};
  furniture.targets.push(target);obs(-1,x,z,w,d);lockerClearance.push({target,rect:R(x-w/2,x+w/2,1.03,2.10)});
 }
 for(const z of [3.18,3.35,3.52])box(B,C.oak,9.70,.47,z,2.55,.115,.15,'wood','Changing bench');for(const x of [8.6,10.8])box(B,C.iron,x,.22,3.35,.09,.44,.42);obs(-1,9.7,3.35,2.55,.48);
 box(B,C.steel,12.48,1.24,3.62,.055,1.44,.95,'metal','Mirror frame');box(B,0xa7bec0,12.44,1.24,3.62,.018,1.35,.85,'metal','Mirror');
 // Små vardagsdetaljer i personaldelen; ingen ny plockbar rekvisita.
 pinboard(B,3.8,.29,'Shift notices',0);const clk=cyl(B,C.dark,4.92,2.19,.31,.23,.08);clk.rotation.x=Math.PI/2;const face=cyl(B,C.white,4.92,2.19,.365,.19,.02,'plaster');face.rotation.x=Math.PI/2;beam(B,C.dark,[4.92,2.19,.39],[4.92,2.33,.39],.017);beam(B,C.dark,[4.92,2.19,.39],[4.82,2.17,.39],.017);
 for(const x of [7.65,7.99,8.33,8.67]){box(B,C.iron,x,1.80,5.31,.24,.13,.06,'metal','Hook rail');box(B,C.steel,x,1.77,5.23,.045,.19,.13);}
 label(B,'LOCKERS','PERSONAL BELONGINGS',9.7,2.39,5.30,1.6,.34,Math.PI);
 // Förråd, verkstad, elcentral och arkiv har olika funktioner och möbler.
 for(const x of [14.2,17.1])shelf(-1,x,.88,2.05,.82);shelf(-1,17.5,3.85,1.75,.95);shelf(-1,13.50,3.45,.82,1.54);
 for(const x of [1.70,5.64])bench(-1,x,12.50,2.45,1.00);shelf(-1,1.60,8.47,2.1,.78);shelf(-1,6.90,9.25,.78,2.10);pinboard(B,2.0,D-.28,'Maintenance log',Math.PI);
 for(const x of [9.18,11.54,13.90]){box(B,C.dark,x,.98,12.56,1.45,1.96,.68,'metal','Electrical cabinet');box(B,C.teal,x,1.04,12.19,1.35,1.82,.05,'metal','Cabinet face');for(const q of [-.40,.0,.40])box(B,q===0?C.green:C.red,x+q,1.62,12.155,.10,.10,.02,'light','Status light');obs(-1,x,12.56,1.45,.68);}
 for(const x of [9.18,11.54,13.90])beam(B,C.steel,[x,2.02,12.48],[x,2.82,12.48],.10);
 for(const x of [16.8,20.75])shelf(-1,x,12.40,2.20,.95);shelf(-1,21.7,9.18,1.55,.85);shelf(-1,16.0,9.44,.78,2.0);
 for(const x of [3.5,11.0,19.0])label(B,'B1','STAFF & SERVICE',x,2.75,7.62,1.35,.25,Math.PI);
 path(-1,.45,W-.45,5.72,7.46);
 // U-trappor i samma kärna, två lopp per våning, fysisk mellanlandning.
 for(const f of [-1,0]){
  const base=Y+f*H,n=10,flight=group(stairs,f===-1?'Basement flight':'Office flight');flights[f]=flight;
  for(let i=0;i<n;i++){const k=(i+.5)/n,step=(S.z2-S.z1)/n,z=S.z2-k*(S.z2-S.z1),y=base+(i+1)*H/2/n,z2=S.z1+k*(S.z2-S.z1),y2=base+H/2+(i+1)*H/2/n;
   for(const [x,yy,zz] of [[(S.x0+S.split)/2,y,z],[(S.x1+S.split)/2,y2,z2]]){box(flight,C.steel,x,yy-.08,zz,S.split-S.x0-.13,.16,step+.009,'metal','Steel tread');box(flight,C.yellow,x,yy+.005,zz+step/2-.025,S.split-S.x0-.15,.025,.049,'metal','Nosing');}
  }
  box(flight,C.concrete,(S.x0+S.x1)/2,base+H/2-.09,(S.z0+S.z1)/2,S.x1-S.x0-.10,.18,S.z1-S.z0,'stone','Intermediate landing');
  for(const [x,z0,z1,y0,y1] of [[S.split-.06,S.z2,S.z1,base,base+H/2],[S.split+.06,S.z1,S.z2,base+H/2,base+H]]){beam(flight,C.iron,[x,y0+.92,z0],[x,y1+.92,z1],.055);for(let j=0;j<=5;j++){const v=j/5,z=z0+(z1-z0)*v,y=y0+(y1-y0)*v;beam(flight,C.iron,[x,y+.05,z],[x,y+.92,z],.05);}}
 }
 for(const f of [-1,0,1]){const g=levels[f].g;label(g,f===-1?'B1':f===0?'G':'1',f===-1?'STAIRS UP':f===0?'OFFICES UP · STAFF DOWN':'PRODUCTION DOWN',22.52,2.31,5.26,1.18,.34,-Math.PI/2);}
 // Staket längs trapphålet för att undvika att golvöppningen ser oskyddad ut.
 for(const g of [inside,upper]){for(const x of [S.x0+.035,S.x1-.035]){box(g,C.iron,x,1.04,(S.z0+S.z2)/2,.07,.09,S.z2-S.z0);for(let z=S.z0+.10;z<S.z2;z+=.75)box(g,C.iron,x,.52,z,.065,1.04,.065);}box(g,C.iron,(S.x0+S.x1)/2,1.04,S.z0,.0+S.x1-S.x0,.09,.07);}
 label(inside,'STAIRWELL','OFFICES / STAFF ROOMS',19.0,2.58,5.45,2.0,.38,0);
 label(inside,'REAR EXIT','KEEP CLEAR',18.05,2.43,D-.29,1.50,.34,Math.PI);
 // Belys bara spelarens aktuella våningsplan, samma budget som övriga hus.
 const lamp=new THREE.PointLight(0xffeed9,.85,7,2);lamp.visible=false;model.root.add(lamp);
 model.setInteriorLighting=(floor,x,z)=>{lamp.visible=Number.isInteger(floor)&&model.insideAt(x,z,floor);if(lamp.visible)lamp.position.set(x,Y+floor*H+2.67,z);};
}
