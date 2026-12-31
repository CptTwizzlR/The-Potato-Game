import * as THREE from 'three';
import {BufferGeometryUtils} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {hotelTexture,hotelBox,hotelContactMaterial} from './neighborhood-hotel-finish.js';
import {basinGeometry} from './neighborhood-home2-bathroom.js';
import {villaDresser} from './neighborhood-home4-finish.js';
import {createHome2Furniture} from './neighborhood-home2-finish.js';
export const OFFICE_SPECS={
 'small-office':{w:11,d:6.8,h:6.6,story:2.86,count:2,wall:.18,doorX:5.35,sign:-1,name:'Millhaven Offices',modern:false},
 'tall-office':{w:11,d:7.4,h:17,story:3.18,count:5,wall:.18,doorX:5.35,sign:1,name:'Millhaven Business Centre',modern:true}
};
const ground=.12,T=.18;
const C={brick:0x9d6450,brick2:0xb2755c,cream:0xe9dfca,limestone:0xc2b6a1,stone:0x908e84,roof:0x39464a,oak:0xa88456,darkOak:0x785638,deep:0x42565b,blue:0x536e78,teal:0x60857b,black:0x303b3e,white:0xece9df,metal:0x8c9795,brass:0xb59b6d,carpet:0x83968f,green:0x5f794e,paper:0xe8e5c9,red:0x956157};
const cache=new Map(),paint=c=>new THREE.Color(c).convertSRGBToLinear(),glass=new THREE.MeshStandardMaterial({color:paint(0xa6c8c8),roughness:.16,metalness:.08,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide});
const privacyGlass=new THREE.MeshStandardMaterial({color:paint(0xc8d7d2),roughness:.74,metalness:.06,map:hotelTexture('stone'),side:THREE.DoubleSide});
function mat(c,kind='plaster'){
 const k=c+'|'+kind;if(!cache.has(k)){const col=paint(c);cache.set(k,new THREE.MeshStandardMaterial({color:col,roughness:kind==='metal'?.32:kind==='wood'?.77:kind==='fabric'?.96:kind==='ceramic'?.27:.91,metalness:kind==='metal'?.38:0,map:kind==='metal'||kind==='light'||kind==='ceramic'?null:hotelTexture(kind),emissive:kind==='light'?col:0,emissiveIntensity:kind==='light'?.85:0}));}return cache.get(k);
}
function group(g,name,x=0,y=0,z=0){const a=new THREE.Group();a.name=name;a.position.set(x,y,z);g.add(a);return a;}
function mesh(g,geometry,material,x,y,z,name=''){const m=new THREE.Mesh(geometry,material);m.name=name;m.position.set(x,y,z);m.castShadow=!material.transparent;m.receiveShadow=true;g.add(m);return m;}
function box(g,c,x,y,z,w,h,d,kind='plaster',name='',round=false){if(Math.min(w,h,d)<.00001)return;return mesh(g,hotelBox(w,h,d,round,round),typeof c==='number'?mat(c,kind):c,x,y,z,name);}
function cyl(g,c,x,y,z,r,h,kind='metal',r2=r){return mesh(g,new THREE.CylinderGeometry(r2,r,h,12),mat(c,kind),x,y,z);}
function sphere(g,c,x,y,z,r,sx=1,sy=1,sz=1){const a=mesh(g,new THREE.SphereGeometry(r,10,7),mat(c,'plaster'),x,y,z);a.scale.set(sx,sy,sz);return a;}
const rect=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
function sign(g,title,sub,x,y,z,w,h,angle=0,dark=true){
 const a=group(g,title+' lettering',x,y,z);a.rotation.y=angle;
 box(a,dark?C.deep:C.limestone,0,0,0,w,h,.055,dark?'metal':'stone','Sign panel');
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=768;c.height=192;const p=c.getContext('2d');p.fillStyle=dark?'#344d54':'#d7cdb5';p.fillRect(0,0,768,192);p.strokeStyle=dark?'#b4c1be':'#777869';p.lineWidth=3;p.strokeRect(7,7,754,178);p.fillStyle=dark?'#f0e5cc':'#36494a';p.textAlign='center';p.textBaseline='middle';p.font='bold 55px Arial';p.fillText(title,384,sub?72:96,720);if(sub){p.font='28px Arial';p.fillText(sub,384,133,710);}const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;mesh(a,new THREE.PlaneGeometry(w-.04,h-.03),new THREE.MeshBasicMaterial({map:t}),0,0,.033,'Readable sign');
 }return a;
}
function rail(g,x1,y1,z1,x2,y2,z2,color=C.metal,r=.024){
 const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2),delta=b.clone().sub(a),m=cyl(g,color,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,r,delta.length());m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;
}
function plant(g,x,z,size=.8){
 const p=group(g,'Leafy office plant',x,0,z);cyl(p,C.stone,0,size*.19,0,size*.21,size*.38,'stone',size*.27);cyl(p,0x645243,0,size*.385,0,size*.245,.022,'stone');
 for(let i=0;i<8;i++){const a=i*2.39,h=size*(.66+i%3*.15),r=size*.16;rail(p,0,size*.39,0,Math.sin(a)*r,h,Math.cos(a)*r,C.green,.012);const leaf=sphere(p,[0x658553,0x4a7352,0x8d9b61][i%3],Math.sin(a)*r,h,Math.cos(a)*r,size*.145,1.25,1.65,.60);leaf.rotation.y=a;leaf.rotation.z=Math.sin(a)*.5;}
}
function contact(g,x,z,w,d){const a=mesh(g,new THREE.PlaneGeometry(w,d),hotelContactMaterial(),x,.018,z,'Furniture shadow');a.rotation.x=-Math.PI/2;a.castShadow=false;}
function table(g,x,z,w=1.6,d=.75,color=C.oak,h=.75){const a=group(g,'Oak work surface',x,0,z);box(a,color,0,h,0,w,.075,d,'wood','Rounded top',true);for(let dx of [-1,1])for(let dz of [-1,1])box(a,C.black,dx*(w/2-.11),(h-.04)/2,dz*(d/2-.11),.055,h-.04,.055,'metal');contact(g,x,z,w+.35,d+.35);return a;}
function chair(g,x,z,turn=0,c=C.blue){const a=group(g,'Upholstered office chair',x,0,z);a.rotation.y=turn;box(a,C.black,0,.43,0,.43,.075,.42,'metal','Seat frame',true);box(a,c,0,.49,0,.47,.12,.43,'fabric','Cushion',true);box(a,c,0,.85,-.20,.46,.51,.11,'fabric','Backrest',true);for(const X of [-.22,.22]){box(a,C.black,X,.61,0,.045,.045,.29,'metal','Arm rest');box(a,C.black,X,.53,.065,.037,.18,.037,'metal');}cyl(a,C.black,0,.23,0,.039,.41);for(let i=0;i<5;i++){const f=i*Math.PI*2/5;rail(a,0,.08,0,Math.sin(f)*.25,.06,Math.cos(f)*.25,C.black,.022);cyl(a,C.black,Math.sin(f)*.25,.045,Math.cos(f)*.25,.04,.055);}contact(g,x,z,.64,.65);return a;}
function computer(g,x,z,turn=0,y=.80){const a=group(g,'Desktop computer',x,y,z);a.rotation.y=turn;box(a,C.black,0,.25,-.08,.44,.28,.05,'metal','Screen bezel',true);box(a,0x536e78,0,.25,-.047,.397,.23,.012,'light','Display');for(let i=0;i<3;i++)box(a,0xa9d0b9,-.08,.30-i*.057,-.038,.16+(i%2)*.08,.012,.007,'light');box(a,C.black,0,.085,-.08,.055,.16,.055,'metal');box(a,C.metal,0,.012,-.08,.23,.025,.13,'metal');box(a,C.black,0,.013,.14,.31,.025,.105,'metal','Keyboard');for(let i=0;i<5;i++)box(a,C.metal,-.10+i*.05,.028,.14,.025,.007,.08,'metal');box(a,C.black,.25,.016,.14,.073,.035,.092,'metal','Mouse',true);return a;}
function papers(g,x,z,y=.80){box(g,C.paper,x,y,z,.22,.025,.30,'plaster','Document stack');box(g,C.red,x+.06,y+.023,z+.05,.16,.015,.22,'fabric','Notebook');for(let j=0;j<4;j++)box(g,C.stone,x-.035,y+.018,z-.1+j*.035,.11,.004,.005,'plaster');}
function cup(g,x,z,y){cyl(g,C.white,x,y+.055,z,.043,.11,'stone');cyl(g,0x735640,x,y+.112,z,.034,.005,'stone');const a=mesh(g,new THREE.TorusGeometry(.026,.008,8,13),mat(C.white,'stone'),x+.045,y+.057,z,'Cup handle');}
function framed(g,x,z,y,w,title,turn){const a=group(g,'Framed office notice',x,y,z);a.rotation.y=turn;box(a,C.darkOak,0,0,0,w,.46,.045,'wood');box(a,C.white,0,0,.026,w-.08,.38,.015,'plaster');sign(a,title,'',0,0,.04,w-.12,.31,0,false);}
function deskPrinter(g,x,z){const a=group(g,'Printer',x,.80,z);box(a,C.white,0,.088,0,.42,.18,.32,'plaster','Printer housing',true);box(a,C.deep,0,.14,.12,.34,.045,.112,'metal','Paper slot');box(a,C.paper,0,.145,.20,.25,.012,.14,'plaster','Printout');box(a,C.black,.14,.18,-.07,.08,.012,.08,'metal');return a;}
function shelf(g,x,z,w=1.2,d=.32,h=1.89){const a=group(g,'Office bookshelf',x,0,z);box(a,C.darkOak,0,h/2,-d/2+.022,w,h,.04,'wood');for(const x of [-w/2+.026,w/2-.026])box(a,C.oak,x,h/2,0,.052,h,d,'wood');for(let j=0;j<5;j++){const y=.10+j*(h-.15)/4;box(a,C.oak,0,y,0,w-.08,.048,d,'wood');if(j===4)continue;for(let i=0;i<Math.floor((w-.12)/.12);i++)if((i+j)%5!==0)box(a,[C.blue,C.red,C.green,C.paper][(j+i)%4],-w/2+.12+i*.115,y+.16,-.024,.095,.25,.21,'fabric','Binder');}return a;}
// Fast bänk i receptionen: inga lösa stolar trängs mellan vägg och disk.
function waitingBench(g,x,z,w=1.42,turn=0){
 const a=group(g,'Fixed reception bench',x,0,z);a.rotation.y=turn;
 box(a,C.darkOak,0,.24,0,w,.45,.43,'wood','Base');
 box(a,C.teal,0,.49,.02,w,.13,.43,'fabric','Cushion',true);
 box(a,C.teal,0,.75,-.19,w,.45,.12,'fabric','Back',true);
 for(const side of [-1,1])box(a,C.oak,side*(w/2-.055),.65,.03,.095,.07,.37,'wood','Arm rest');
 contact(g,x,z,w+.2,.67);return a;
}
function pendant(g,x,y,z,w=.9){box(g,C.white,x,y-.02,z,w,.06,.20,'light','Ceiling fixture');box(g,C.metal,x,y+.035,z,w+.09,.035,.25,'metal');}
function radiator(g,x,z,turn=0){const a=group(g,'Painted radiator',x,.38,z);a.rotation.y=turn;box(a,C.white,0,0,0,.94,.46,.13,'metal');for(let i=0;i<10;i++)box(a,C.limestone,-.414+i*.092,0,.085,.044,.42,.045,'metal');}
// Samla statiska möbler och fasad per våningsplan, inklusive deras lokala
// transform. Låt öppningsbara dörrar, arkivlådor, hisspaneler och kabin
// ligga kvar i sina egna grupper så varje funktion behåller sin led.
export function batchOfficeStatic(model){
 const {root,levels,furniture}=model;
 root.updateMatrixWorld(true);
 const dynamic=new Set(levels.flatMap(l=>l.doors.map(d=>d.pivot)));
 for(const l of levels){if(l.liftDoors){dynamic.add(l.liftDoors.p1);dynamic.add(l.liftDoors.p2);}}
 for(const t of furniture.targets){if(t.slide)dynamic.add(t.slide);for(const h of t.hinges||[])dynamic.add(h.pivot);if(t.ring)dynamic.add(t.ring);}
 function batch(g){
  const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),batches=new Map();
  function visit(o){
   if(dynamic.has(o))return;
   if(o.isMesh&&!Array.isArray(o.material)){
    // Sammanfoga endast kompatibla geometrier (gaveltriangeln har ingen UV).
    const key=o.material.uuid+'|'+Object.keys(o.geometry.attributes).sort().join('/');
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(o);
   }else for(const c of o.children)visit(c);
  }
  visit(g);
  for(const list of batches.values()){
   if(list.length<2)continue;
   const transformed=list.map(m=>{const a=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();a.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));return a;});
   const geo=BufferGeometryUtils.mergeBufferGeometries(transformed);
   transformed.forEach(v=>v.dispose());
   if(!geo)continue;
   if(list[0].material===glass)geo.computeBoundingSphere();
   const a=new THREE.Mesh(geo,list[0].material);
   a.name=list[0].material===glass?'Transparent glazing':'Batched office surfaces';
   a.castShadow=!a.material.transparent;a.receiveShadow=true;
   for(const m of list)m.parent.remove(m);
   g.add(a);
  }
 }
 for(const l of levels)batch(l.g);
 // Statiska grupper utanför våningsnivåerna, men aldrig hisskabin.
 for(const g of root.children)if(['Roof trim and mechanicals','Exterior foundation','Stairwell'].includes(g.name))batch(g);
 return model;
}
export function createOffice(parent,id,{finish=true}={}){
 const s=OFFICE_SPECS[id];if(!s)throw Error('Unknown office '+id);
 const W=s.w,D=s.d,H=s.story,N=s.count,modern=s.modern,root=group(parent,s.name),roof=group(root,'Roof trim and mechanicals'),exterior=group(root,'Exterior foundation'),vertical=group(root,'Stairwell'),levels=[];
 // Trappkärnan ligger i samma del av plan på samtliga våningar.
 const S={x0:7.25,x1:10.70,split:8.975,z0:.23,z1:1.04,z2:3.75};
 const L=modern?{x0:8.48,x1:10.70,z0:5.00,z1:7.14,doorA:8.89,doorB:10.29}:null;
 const model={root,s,S,L,levels,ground,regions:[rect(s.wall,W-s.wall,s.wall,D-s.wall)],bounds:{minX:-1.6,maxX:W+1.6,minZ:-1.6,maxZ:D+1.6},setView(k){roof.visible=k!=='interior';},toggleDoor(d){d.open=!d.open;d.pivot.rotation.y=d.open?d.angle:0;}};
 if(!finish){box(root,0x688299,W/2,s.h/2,D/2,W,s.h,D,'plaster','Former office blockout');return model;}
 const furniture=createHome2Furniture(model);model.furniture=furniture;
 const obs=(l,x,z,w,d,wall=false)=>{const a=rect(x-w/2,x+w/2,z-d/2,z+d/2);l.colliders.push(a);if(wall)l.walls.push(a);return a;};
 // Stolens hjulbas sträcker sig nästan 0,29 m från centrum. Reserven
 // avser faktisk plats för att kunna dra ut stolen, inte en ny animation.
 function seat(l,x,z,turn,c=C.blue,room='',target=null){
  const chairModel=chair(l.inside,x,z,turn,c),bounds=new THREE.Box3().setFromObject(chairModel);
  const visual=rect(bounds.min.x,bounds.max.x,bounds.min.z,bounds.max.z);
  const radius=.29,pull=.65,dx=-Math.sin(turn)*pull,dz=-Math.cos(turn)*pull;
  const body=obs(l,x,z,radius*2,radius*2);
  const entry={room,x,z,turn,pull,body,visual,target,sweep:rect(Math.min(x,x+dx)-radius,Math.max(x,x+dx)+radius,Math.min(z,z+dz)-radius,Math.max(z,z+dz)+radius)};l.chairClearance.push(entry);return entry;
 }
 for(let f=0;f<N;f++){
  const g=group(root,'Floor '+(f+1),0,ground+f*H,0);levels.push({g,arch:group(g,'Facade'),inside:group(g,'Furnished interior'),doors:[],colliders:[],walls:[],rooms:[],chairClearance:[],walkClearance:[],wcClearance:[],computers:[],benches:[]});
 }
 function strip(g,axis,f,a,b,y,h,c,depth=T,kind='plaster',name='Wall'){if(b-a<.0001||h<.0001)return;return axis==='x'?box(g,c,(a+b)/2,y,f,b-a,h,depth,kind,name):box(g,c,f,y,(a+b)/2,depth,h,b-a,kind,name);}
 function window(l,axis,f,o,outer){
  const g=l.arch,mid=(o.a+o.b)/2,h=o.y1-o.y0,y=o.y0+h/2,c=modern?C.deep:C.limestone;
  const level=levels.indexOf(l),bathPane=(!modern&&level===0&&((axis==='x'&&f>D-.3&&o.b>8.42)||(axis==='z'&&f>W-.3&&o.b>4.65)))||(modern&&(level===0||level===2)&&axis==='x'&&f<.3&&o.a<7.08&&o.b>4.36);
  strip(g,axis,f,o.a,o.b,y,h,bathPane?privacyGlass:glass,.021,'plaster',bathPane?'Frosted restroom glazing':'Transparent glazing');
  for(const off of [-1,1]){
   const at=f+off*(T/2+.022);for(const p of [o.a-.018,o.b+.018])strip(g,axis,at,p-.045,p+.045,y,h+.12,c,.09,'metal','Window jamb');
   for(const v of [o.y0-.018,o.y1+.018])strip(g,axis,at,o.a-.065,o.b+.065,v,.072,c,.095,'metal','Sash');
   strip(g,axis,at,mid-.028,mid+.028,y,h,c,.056,'metal','Mullion');
   strip(g,axis,at,o.a,o.b,y+.30,.038,c,.046,'metal','Transom');
  }
  strip(g,axis,f+outer*.15,o.a-.11,o.b+.11,o.y0-.075,.095,modern?C.metal:C.limestone,.25,'stone','Deep sill');
  if(!modern)strip(g,axis,f+outer*.125,o.a-.105,o.b+.105,o.y1+.085,.14,C.limestone,.16,'stone','Stone lintel');
 }
 function wall(l,axis,f,a,b,open=[],outside=false,outer=1){
  const g=outside?l.arch:l.inside,color=outside?(modern?C.white:C.brick):C.cream,kind=outside?'stone':'plaster';let cur=a;
  const hit=(p,q)=>axis==='x'?obs(l,(p+q)/2,f,q-p,T,true):obs(l,f,(p+q)/2,T,q-p,true);
  for(const o of [...open,{a:b,b:b,y0:0,y1:H-.15}]){
   if(o.a>cur){strip(g,axis,f,cur,o.a,(H-.15)/2,H-.15,color,T,kind);hit(cur,o.a);}
   if(o.b>o.a){
    strip(g,axis,f,o.a,o.b,o.y0/2,o.y0,color,T,kind);
    strip(g,axis,f,o.a,o.b,(H-.15+o.y1)/2,H-.15-o.y1,color,T,kind);
    if(o.kind==='window'){hit(o.a,o.b);window(l,axis,f,o,outer);}
   }cur=o.b;
  }
  // Kontinuerlig sockel på väggdelar men inte över passagerna.
  const cuts=[...open.filter(v=>v.kind==='door'),{a:b,b:b}];cur=a;
  for(const o of cuts){strip(l.inside,axis,outside?f-outer*.106:f,cur,o.a,.055,.11,modern?C.deep:C.darkOak,T+.025,'wood','Baseboard');cur=o.b;}
  if(outside){
   strip(g,axis,f,a,b,H-.08,.16,modern?C.deep:C.limestone,T+.09,'stone','Cornice band');
   if(!modern){
    // Flacka tegelribbor läggs endast på intakta murfack, inte över öppningar.
    let p=a;
    for(const o of [...open,{a:b,b:b}]){
     if(o.a-p>.18)for(let y=.12;y<H-.16;y+=.18){strip(g,axis,f+outer*.098,p+.012,o.a-.012,y,.015,C.brick2,.025,'stone','Mortar course');}
     p=o.b;
    }
   }
  }
 }
 const win=(a,b)=>({a,b,y0:.84,y1:H-.56,kind:'window'}),doorO=(a,b)=>({a,b,y0:0,y1:2.19,kind:'door'});
 function door(l,axis,f,o,label,inward=1,glazed=false,reverse=false){
  const w=o.b-o.a,u=reverse?o.b:o.a,base=group(l.g,label,axis==='x'?u:f,0,axis==='x'?f:u);base.rotation.y=(axis==='x'?0:-Math.PI/2)+(reverse?Math.PI:0);
  const p=group(base,'Door hinge'),c=glazed?C.deep:C.oak;
  box(p,c,w/2,.32,0,w-.025,.64,.06,glazed?'metal':'wood','Lower panel');
  box(p,c,w/2,2.095,0,w-.025,.18,.06,glazed?'metal':'wood');
  for(const u of [.047,w-.047])box(p,c,u,1.32,0,.085,1.36,.06,glazed?'metal':'wood');
  box(p,glazed?glass:mat(C.oak,'wood'),w/2,1.32,0,w-.17,1.36,glazed?.021:.045,'wood','Door infill');
  if(glazed)box(p,C.deep,w/2,1.2,0,w-.15,.05,.06,'metal');
  for(const side of [-1,1]){box(p,C.brass,w-.13,1.04,side*.038,.06,.16,.025,'metal','Handle plate');rail(p,w-.13,1.04,side*.06,w-.28,1.04,side*.105,C.brass,.014);}
  for(const v of [o.a-.034,o.b+.034])strip(l.arch,axis,f,v-.045,v+.045,1.10,2.20,C.deep,.22,'wood','Door jamb');
  strip(l.arch,axis,f,o.a-.08,o.b+.08,2.23,.09,C.deep,.22,'wood','Lintel');
  const d={axis,fixed:f,a:o.a,q:o.b,x:axis==='x'?(o.a+o.b)/2:f,z:axis==='x'?f:(o.a+o.b)/2,floor:levels.indexOf(l),label,pivot:p,angle:inward*Math.PI*.49,open:false};l.doors.push(d);return d;
 }
 for(let f=0;f<N;f++){
  const l=levels[f],g=l.inside,A=l.arch,front=s.sign>0?D-.16:.16,back=s.sign>0?.16:D-.16;
  const entry=doorO(s.doorX-.65,s.doorX+.65);
  const xwins=[win(.64,2.06),win(2.40,3.83),win(4.44,6.27),win(7.21,8.66),win(9.03,10.36)];
  const facade=f===0?[...xwins.slice(0,2),entry,...xwins.slice(3)]:xwins;
  wall(l,'x',front,.16,W-.16,facade,true,s.sign);
  wall(l,'x',back,.16,W-.16,xwins,true,-s.sign);
  for(const side of [-1,1]){
   const X=side===1?W-.16:.16;wall(l,'z',X,.16,D-.16,[win(.64,1.98),win(2.55,3.94),win(D-2.25,D-.60)].filter((v,j,a)=>j===0||v.a>a[j-1].b+.15),true,side);
  }
  if(!f)door(l,'x',front,entry,'Entrance',s.sign>0?-1:1,true);
  // Slab polygons reserve both vertical openings. Ground floor remains solid.
  if(f===0)box(g,modern?C.stone:C.oak,W/2,-.06,D/2,W-.20,.12,D-.20,modern?'tile':'planks','Ground slab');
  else{
   box(g,modern?C.stone:C.oak,S.x0/2,-.06,D/2,S.x0,.12,D-.20,modern?'tile':'planks','Floor slab left');
   box(g,modern?C.stone:C.oak,(W+S.x1)/2,-.06,D/2,W-S.x1,.12,D-.20,'tile','Slab edge');
   if(L){box(g,C.stone,(S.x0+S.x1)/2,-.06,(S.z2+L.z0)/2,S.x1-S.x0,.12,L.z0-S.z2,'tile','Lift lobby slab');box(g,C.stone,(S.x0+L.x0)/2,-.06,(L.z0+D)/2,L.x0-S.x0,.12,D-L.z0,'tile','Lift shaft margin');}
   else box(g,C.oak,(S.x0+S.x1)/2,-.06,(S.z2+D)/2,S.x1-S.x0,.12,D-S.z2,'planks','Landing slab');
  }
  // Underside of the next slab follows the very same openings.
  if(f===N-1)box(g,C.white,W/2,H-.10,D/2,W-.23,.11,D-.23,'plaster','Top ceiling');
  else{
   box(g,C.white,S.x0/2,H-.13,D/2,S.x0-.15,.12,D-.20,'plaster','Ceiling left');
   box(g,C.white,(S.x0+S.x1)/2,H-.13,(S.z2+(L?L.z0:D))/2,S.x1-S.x0,.12,(L?L.z0:D)-S.z2,'plaster','Corridor ceiling');
  }
  // Bottenvåningarna har helt olika entrériktningar. Receptionen är
  // ett öppet, publikt rum som man ser från respektive ytterdörr.
  const X=4.36,Z=3.35,lobbyNorth=f===0&&!modern,lobbySouth=f===0&&modern,officeWC=modern&&(f===0||f===2);
  const d1=officeWC?doorO(2.28,3.18):doorO(.92,2.02),d2=doorO(4.13,5.25);
  const names=!modern?(f===0?['Reception','Consultation']:['Conference','Accounts']):[
   ['Consultation','Reception'],['Accounts','Administration'],['Project Room','Open Office'],['Archive','Records Office'],['Boardroom','Director']
  ][f];
  if(lobbyNorth)wall(l,'z',X,Z,D-.18,[d2]);else if(lobbySouth)wall(l,'z',X,.18,Z,[d1]);else wall(l,'z',X,.18,D-.18,[d1,d2]);
  wall(l,'x',Z,.18,X,[]);
  if(!lobbyNorth)door(l,'z',X,d1,names[0],officeWC?-1:1,modern,officeWC);
  if(!lobbySouth)door(l,'z',X,d2,names[1],1,modern);
  l.rooms.push({name:names[0],...rect(.25,lobbyNorth?S.x0-.19:X-.09,.25,Z-.09)},{name:names[1],...rect(.25,lobbySouth?S.x0-.19:X-.09,Z+.09,D-.25)});
  if(!lobbyNorth)sign(g,names[0].toUpperCase(),'',X+.12,2.35,(d1.a+d1.b)/2,1.02,.16,Math.PI/2);
  if(!lobbySouth)sign(g,names[1].toUpperCase(),'',X+.12,2.35,(d2.a+d2.b)/2,1.05,.16,Math.PI/2);
  if(!modern)box(g,0xaca78f,5.77,.011,D/2,2.13,.026,D-.65,'fabric','Hall runner');
  else box(g,C.carpet,5.77,.012,D/2,2.25,.025,D-.44,'fabric','Corridor carpet');
  for(let z=1.2;z<D-.3;z+=2.1)if(!officeWC||z>2.22)pendant(g,5.65,H-.15,z);
  for(const z of [1.73,(Z+D)/2])pendant(g,2.2,H-.15,z,1.4);
  // Riktning från entré till trappa/hiss visas i den faktiska öppna korridoren.
  sign(g,'FLOOR '+(f+1),modern?'STAIRS · ELEVATOR':'STAIRS',7.105,1.9,3.10,1.14,.36,-Math.PI/2);
  if(!f){sign(g,modern?'RECEPTION · LEFT':'RECEPTION · RIGHT',modern?'STAIRS & LIFT · AHEAD':'STAIRS · AHEAD',lobbyNorth?7.105:8.35,2.20,lobbyNorth?1.05:D-1.10,1.52,.47,-Math.PI/2);}
  plant(g,6.8,D-.58,.85);obs(l,6.8,D-.58,.39,.39);
  // 0,8 m eller bredare naturlig passage från entrén till vertikala kommunikationer.
  l.walkClearance.push({room:'Main hall',...rect(f===0?5.36:5.05,6.55,officeWC?2.45:.57,D-.88)});
  const roomPath=(room,z0,z1,x0=3.22,x1=4.22)=>l.walkClearance.push({room,...rect(x0,x1,z0,z1)});
  function workScreen(screen,worker){
   screen.updateWorldMatrix(true,false);
   const p=screen.getWorldPosition(new THREE.Vector3()),d=new THREE.Vector3(0,0,1).transformDirection(screen.matrixWorld);
   l.computers.push({x:p.x,z:p.z,dx:d.x,dz:d.z,worker});
  }
  function fixedBench(x,z,w,turn,target){
   waitingBench(g,x,z,w,turn);
   const rotated=Math.abs(Math.sin(turn))>.5;obs(l,x,z,rotated?.49:w,rotated?w:.49);
   l.benches.push({x,z,turn,target});
  }
  const addDesk=(x,z,turn=0,room='',w=1.60)=>{table(g,x,z,w,.73);const screen=computer(g,x-.21,z,turn);papers(g,x+w*.24,z);cup(g,x+w*.33,z-.15,.80);obs(l,x,z,w+.02,.76);const q=z+Math.cos(turn)*.71,worker=seat(l,x,q,turn===0?Math.PI:0,C.blue,room,{x,z});workScreen(screen,worker);};
  function frontMeeting(room,cy=1.73,seats=4,work=false){
   const tx=2.02,tableD=seats===4?1.34:1.04;
   box(g,modern?0x879a98:0x9d8b6b,tx,.015,cy,3.41,.026,seats===4?2.62:2.20,'fabric','Meeting rug');
   table(g,tx,cy,.72,tableD,C.oak);obs(l,tx,cy,.72,tableD);
   let worker=null;
   for(const z of seats===4?[cy-.44,cy+.40]:[cy])for(const side of [-1,1]){const v=seat(l,tx+side*.81,z,-side*Math.PI/2,C.teal,room,{x:tx,z:cy});if(side===-1)worker=v;}
   if(work){const screen=computer(g,tx-.03,cy-.21,-Math.PI/2);workScreen(screen,worker);papers(g,tx+.09,cy+.23);cup(g,tx-.20,cy+.30,.80);}
   else{papers(g,tx-.04,cy-.34);papers(g,tx,cy+.23);cup(g,tx+.22,cy-.08,.80);cup(g,tx-.22,cy+.36,.80);}
  }
  function whiteboard(){box(g,C.darkOak,1.95,1.55,Z-.13,1.58,.90,.065,'wood','Board frame');box(g,C.white,1.95,1.55,Z-.17,1.48,.81,.032,'plaster','Mounted whiteboard');for(let i=0;i<4;i++)box(g,C.blue,1.87,1.76-i*.14,Z-.19,.65-i*.10,.02,.01,'plaster');}
  function rearConsultation(){
   const cy=(Z+D)/2+.05;frontMeeting('Consultation',cy,2,true);
   const v=shelf(g,1.1,Z+.29,1.40,.33,1.45);obs(l,1.1,Z+.29,1.40,.33);
   framed(g,2.8,Z+.13,1.83,1.18,'CONSULTATION',0);
   roomPath('Consultation',Z+.43,D-.44);
  }
  function reception(){
   const dir=lobbyNorth?1:-1,tx=4.10,tz=lobbyNorth?1.55:D-1.64;
   // Lokala +Z är personalens arbetsyta. Rotera hela disken, inklusive
   // skärm och stol, så receptionisten alltid ser den verkliga entrén.
   const a=group(g,'Reception counter',tx,0,tz);a.rotation.y=dir===1?0:Math.PI;
   const deskW=2.12;
   box(a,C.darkOak,0,.49,-.22,deskW-.08,.96,.10,'wood','Public-facing oak front');
   box(a,C.oak,0,1.02,-.20,deskW,.095,.25,'wood','Public ledge',true);
   box(a,C.oak,0,.76,.08,deskW-.08,.075,.48,'wood','Lower staff worktop with knee space',true);
   for(const side of [-1,1])box(a,C.darkOak,side*(deskW/2-.08),.39,.09,.075,.72,.44,'wood','Desk side');
   for(let i=0;i<7;i++)box(a,C.oak,-.90+i*.30,.49,-.278,.25,.67,.033,'wood','Oak slats');
   const screen=computer(a,-.42,.09,0,.80);cup(a,.77,.13,.80);papers(a,.38,.08,.80);
   sign(a,'RECEPTION','WELCOME',dir*.48,.66,-.294,1.08,.29,Math.PI);
   obs(l,tx,tz,deskW,.65);const worker=seat(l,tx,tz+dir*.71,dir===1?Math.PI:0,C.teal,'Reception',{x:tx,z:tz});workScreen(screen,worker);
   // Besökaren väntar med ansiktet in mot receptionen, aldrig mot vägg.
   fixedBench(.58,lobbyNorth?1.84:D-1.86,1.65,Math.PI/2,{x:tx,z:tz});
   box(g,C.carpet,1.60,.014,lobbyNorth?1.84:D-1.86,1.54,.026,2.11,'fabric','Visitor waiting rug');
   framed(g,2.98,lobbyNorth?Z-.13:Z+.13,1.81,1.66,'WELCOME',lobbyNorth?Math.PI:0);
   // Möblerna är förskjutna från huvudentrén, så man kan både gå fram
   // till disken och passera vidare utan en andra dörr.
   l.reception={x:tx,z:tz,publicDir:-dir,chair:l.chairClearance.at(-1),bench:{x:.58,z:lobbyNorth?1.84:D-1.86,frontX:1},direct:true};
   roomPath('Reception',lobbyNorth?.42:Z+.55,lobbyNorth?Z-.25:D-.43,5.36,6.56);
  }
  if(lobbyNorth||lobbySouth)reception();
  if(lobbyNorth)rearConsultation();
  if(lobbySouth){frontMeeting('Consultation',1.33,2,true);whiteboard();roomPath('Consultation',.55,2.84);}
  if(f>0){
   if(!modern||f===4){frontMeeting(names[0]);whiteboard();roomPath(names[0],.55,2.88);}
   else if(f===1){frontMeeting('Accounts',1.60,2,true);shelf(g,1.12,3.00,1.50,.34,1.72).rotation.y=Math.PI;obs(l,1.12,3.00,1.50,.34);roomPath('Accounts',.55,2.88);}
   else if(f===2){frontMeeting('Project Room',1.33,2,false);whiteboard();roomPath('Project Room',.55,2.88);}
   else{for(const z of [.75,1.65,2.55]){const k=shelf(g,.45,z,.82,.39,1.94);k.rotation.y=Math.PI/2;obs(l,.45,z,.42,.86);}
    table(g,2.24,2.64,1.37,.64);papers(g,2.42,2.64);const printer=deskPrinter(g,1.95,2.64);printer.rotation.y=Math.PI;obs(l,2.24,2.64,1.38,.66);seat(l,2.24,1.96,0,C.blue,'Archive',{x:2.24,z:2.64});roomPath('Archive',.55,2.88);}
   if(modern&&f===2){addDesk(1.02,D-.74,Math.PI,'Open Office',1.15);addDesk(2.34,D-.74,Math.PI,'Open Office',1.15);}
   else addDesk(1.6,D-.74,Math.PI,names[1]);
   if(modern&&f===4){fixedBench(1.24,Z+.36,1.30,0,{x:1.6,z:D-.74});framed(g,2.92,Z+.13,1.85,1.05,'DIRECTOR',0);}
   else{shelf(g,1.12,3.65,1.56,.35,1.78);framed(g,3.15,3.49,1.76,.92,'STAFF',0);obs(l,1.12,3.65,1.56,.35);}
   // Bevara de fem ursprungliga arkivskåpen och deras 15 lådor.
   villaDresser(g,furniture,3.76,D-.51,.84,.42,f,Math.PI);
   obs(l,3.76,D-.51,.86,.44);
   roomPath(names[1],3.90,D-.86,3.30,4.16);
  }
  // Ett riktigt WC på bottenvåningen för besökare, och ytterligare ett
  // personal-WC på tornets tredje plan. Kompakt men med fri ståyta.
  function restroom({x0,x1,z0,z1,front,opening,dir,name}){
   const entry={kind:'door',a:opening[0],b:opening[1],y0:0,y1:2.19};
   if(x0!==X)wall(l,'z',x0,z0,z1,front==='west'?[entry]:[]);
   if(x1<W-.20)wall(l,'z',x1,z0,z1,[]);
   if(z0>.20)wall(l,'x',z0,x0,x1,[]);
   if(z1<D-.20)wall(l,'x',z1,x0,x1,front==='south'?[entry]:[]);
   if(front==='west')door(l,'z',x0,entry,name,1,false);
   else door(l,'x',z1,entry,name,1,false,true);
   const ax=front==='west'?x0-.12:(opening[0]+opening[1])/2,az=front==='west'?(opening[0]+opening[1])/2:z1+.12;
   sign(g,name.toUpperCase(),'',ax,2.34,az,.72,.17,front==='west'?-Math.PI/2:0);
   const ix=(x0+x1)/2,iz=(z0+z1)/2;box(g,0xc1c7bb,ix,.014,iz,x1-x0-.18,.026,z1-z0-.18,'tile','Bathroom tile floor');
   const back=dir===1?z0:z1,fixtureZ=back+dir*.48,tx=x1-.47;
   function oval(profile,x,y,z,rx,rz,label,parent=g){const a=mesh(parent,basinGeometry(profile),mat(C.white,'ceramic'),x,y,z,label);a.scale.set(rx,1,rz);return a;}
   // Porslinets skålar har öppna profiler, inga massiva vita block.
   oval([[0,0],[.8,0],[.92,.025],[.62,.16],[.90,.24],[0,.24]],tx,.015,fixtureZ,.13,.15,'WC pedestal');
   box(g,C.white,tx,.48,back+dir*.15,.35,.64,.17,'ceramic','WC cistern',true);
   oval([[0,0],[.52,0],[.80,.05],[1,.155],[.98,.20],[.85,.204],[.74,.17],[.57,.087],[.25,.04],[0,.04]],tx,.26,fixtureZ,.194,.232,'Open toilet bowl');
   oval([[.92,0],[1,.014],[.98,.036],[.78,.036],[.74,.018],[.92,0]],tx,.463,fixtureZ,.197,.235,'Oval toilet seat');
   const water=mesh(g,new THREE.CircleGeometry(.098,24),mat(0xb7c9c4,'plaster'),tx,.317,fixtureZ);water.rotation.x=-Math.PI/2;water.scale.y=1.13;
   cyl(g,C.metal,tx,.81,back+dir*.15,.026,.015,'metal');
   obs(l,tx,fixtureZ,.43,.50);
   // Handfat på innerväggen, spegeln är monterad på massiv vägg.
   // Fasadens badrumsfönster behåller karmar men får insynsskyddat glas.
   const vx=x0+.34,vz=front==='west'?z1-.47:z0+1.12,vanity=group(g,'Wall-mounted washbasin',vx,0,vz);vanity.rotation.y=Math.PI/2;
   box(vanity,C.oak,0,.40,0,.57,.60,.44,'wood','Washbasin vanity',true);
   box(vanity,C.limestone,0,.74,0,.61,.07,.45,'stone','Vanity top');
   oval([[0,0],[.55,.006],[.85,.043],[1,.11],[.94,.137],[.83,.13],[.67,.073],[.36,.028],[0,.025]],0,.77,.01,.27,.20,'Hollow wash basin',vanity);
   cyl(vanity,C.metal,0,.87,-.13,.018,.13,'metal');rail(vanity,0,.93,-.13,0,.93,-.02,C.metal,.018);
   box(vanity,C.oak,0,1.42,-.237,.58,.67,.05,'wood','Mirror frame');box(vanity,0x9eb7b6,0,1.42,-.204,.50,.59,.018,'metal','Mirror');
   obs(l,vx,vz,.45,.61);
   const standZ=back+dir*1.13;l.wcClearance.push({name,fixture:'Basin',x:vx+.76,z:vz});l.wcClearance.push({name,fixture:'WC',x:tx,z:standZ});
   l.rooms.push({name,...rect(x0+.09,x1-.09,z0+.09,z1-.09)});
  }
  if(!modern&&f===0)restroom({x0:8.42,x1:W-.16,z0:4.65,z1:D-.16,front:'west',opening:[4.91,5.94],dir:-1,name:'Restroom'});
  if(officeWC)restroom({x0:X,x1:7.08,z0:.16,z1:2.18,front:'south',opening:[5.58,6.58],dir:1,name:f===0?'Restroom':'Staff restroom'});
  // Trappans sido- och bakväggar, skyddsräcken, landningsmarkering.
  for(const z of [.55,1.42,2.32,3.18])box(g,C.deep,S.x0-.08,1.15,z,.065,2.30,.70,'metal','Stair enclosure panel');
  box(g,C.white,S.x0-.10,2.71,1.50,.09,.43,3.0,'plaster');
  obs(l,S.x0-.08,1.94,.17,3.60,true);
  // Hisschaktet har permanent väggar och verklig dörröppning på varje våning.
  if(L){
   wall(l,'z',L.x0,L.z0,L.z1,[]);wall(l,'z',L.x1,L.z0,L.z1,[]);wall(l,'x',L.z1,L.x0,L.x1,[]);
   wall(l,'x',L.z0,L.x0,L.x1,[doorO(L.doorA,L.doorB)]);
   const liftDoor=group(l.g,'Sliding elevator panels',0,0,L.z0);
   const p1=group(liftDoor,'Left panel',L.doorA+(L.doorB-L.doorA)/4,0,0),p2=group(liftDoor,'Right panel',L.doorB-(L.doorB-L.doorA)/4,0,0);
   const w=(L.doorB-L.doorA)/2;for(const p of [p1,p2]){box(p,C.metal,0,1.095,0,w-.025,2.19,.075,'metal','Brushed steel door');box(p,C.deep,0,1.55,-.043,.18,.35,.017,'metal');}
   l.liftDoors={p1,p2,left:p1.position.x,right:p2.position.x,w};
   for(const x of [L.doorA-.055,L.doorB+.055])box(l.g,C.metal,x,1.12,L.z0,.11,2.25,.22,'metal','Lift jamb');
   box(l.g,C.metal,(L.doorA+L.doorB)/2,2.255,L.z0,1.58,.12,.22,'metal','Lift lintel');
   sign(g,'LIFT · '+(f+1),'',L.doorB-.21,2.40,L.z0-.133,.90,.20,Math.PI);
   box(g,C.deep,L.x0+.18,1.3,L.z0-.12,.105,.27,.055,'metal','Call panel');box(g,0xffd18a,L.x0+.18,1.33,L.z0-.155,.055,.055,.012,'light','Call button');
  }else if(f>0){
   const br=group(g,'Break area');box(br,C.oak,10.14,.45,D-.58,1.02,.85,.58,'wood','Tea counter');box(br,C.stone,10.14,.92,D-.58,1.06,.08,.63,'stone','Worktop');obs(l,10.14,D-.58,1.06,.63);box(br,C.black,9.92,1.07,D-.60,.32,.26,.30,'metal','Coffee machine',true);cyl(br,C.white,10.42,1.01,D-.56,.05,.1,'stone');
   table(g,8.50,4.88,.75,.68);obs(l,8.50,4.88,.75,.68);seat(l,8.50,5.59,Math.PI,C.teal,'Break area',{x:8.50,z:4.88});
   l.walkClearance.push({room:'Break area',...rect(8.92,9.72,4.34,5.88)});
  }
 }
 // U-trappan består av två separata lopp med faktisk mellanlandning.
 const n=10;
 for(let f=0;f<N-1;f++){
  const base=ground+f*H,flight=group(vertical,'Stairs '+(f+1)+'–'+(f+2));
  for(let i=0;i<n;i++){
   const k=(i+.5)/n,z=S.z2-k*(S.z2-S.z1),y=base+(i+1)*H/2/n;
   const step=(S.z2-S.z1)/n;
   box(flight,modern?C.stone:C.darkOak,(S.x0+S.split)/2,y-.085,z,S.split-S.x0-.14,.17,step+.012,modern?'stone':'wood','Riser and tread');
   // Subtly highlighted non-slip nosing.
   box(flight,C.limestone,(S.x0+S.split)/2,y+.006,z+step/2-.028,S.split-S.x0-.15,.022,.052,'stone','Tread nosing');
   const z2=S.z1+k*(S.z2-S.z1),y2=base+H/2+(i+1)*H/2/n;
   box(flight,modern?C.stone:C.darkOak,(S.x1+S.split)/2,y2-.085,z2,S.x1-S.split-.14,.17,step+.012,modern?'stone':'wood','Return tread');
   box(flight,C.limestone,(S.x1+S.split)/2,y2+.006,z2+step/2-.028,S.x1-S.split-.15,.022,.052,'stone','Tread nosing');
  }
  box(flight,C.stone,(S.x0+S.x1)/2,base+H/2-.09,(S.z0+S.z1)/2,S.x1-S.x0-.10,.18,S.z1-S.z0,'stone','Intermediate landing');
  for(let j=0;j<=4;j++){
   const k=j/4,z=S.z2-k*(S.z2-S.z1),y=base+k*H/2;rail(flight,S.split-.065,y+.07,z,S.split-.065,y+.90,z,C.metal,.022);
   const z2=S.z1+k*(S.z2-S.z1),y2=base+H/2+k*H/2;rail(flight,S.split+.065,y2+.07,z2,S.split+.065,y2+.90,z2,C.metal,.022);
  }
  rail(flight,S.split-.065,base+.90,S.z2,S.split-.065,base+H/2+.90,S.z1,C.deep,.043);
  rail(flight,S.split+.065,base+H/2+.90,S.z1,S.split+.065,base+H+.90,S.z2,C.deep,.043);
 }
 if(L){
  const cabin=group(root,'Moving elevator cabin',0,ground,0);box(cabin,C.stone,(L.x0+L.x1)/2,-.07,(L.z0+L.z1)/2,L.x1-L.x0-.25,.14,L.z1-L.z0-.24,'tile','Cabin floor');
  for(const x of [L.x0+.13,L.x1-.13])box(cabin,C.metal,x,1.14,(L.z0+L.z1)/2,.08,2.28,L.z1-L.z0-.24,'metal','Cabin wall');
  box(cabin,C.metal,(L.x0+L.x1)/2,1.14,L.z1-.13,L.x1-L.x0-.25,2.28,.08,'metal','Cabin rear');
  box(cabin,C.white,(L.x0+L.x1)/2,2.29,(L.z0+L.z1)/2,L.x1-L.x0-.25,.12,L.z1-L.z0-.24,'light','Cabin ceiling');
  rail(cabin,L.x0+.30,.9,L.z1-.21,L.x1-.30,.9,L.z1-.21,C.brass,.032);
  const buttons=group(cabin,'Elevator control',L.x0+.20,1.19,L.z0+.30);box(buttons,C.deep,0,0,0,.07,.63,.24,'metal');for(let j=0;j<N;j++)box(buttons,j===0?0xffdda1:C.white,.042,-.22+j*.10,0,.015,.068,.068,'light','Floor button');
  model.setLift=(y,f,a)=>{cabin.position.y=y;for(let j=0;j<N;j++){const p=levels[j].liftDoors,k=j===f?a:0;p.p1.position.x=p.left-k*p.w;p.p2.position.x=p.right+k*p.w;}};
 }
 // Ytterfasaden skiljer två epoker. Tornet får metallfasad, vertikala
 // fönsterband och diskret mekaniskt tak; det äldre kontoret mer murverk.
 box(exterior,C.stone,W/2,.04,D/2,W,.12,D,'stone','Continuous foundation');
 for(const x of [.12,W-.12])for(const z of [.12,D-.12]){
  box(exterior,modern?C.deep:C.limestone,x,N*H/2+.05,z,.23,N*H,.23,modern?'metal':'stone','Corner pilaster');
  if(!modern)for(let i=0;i<13;i++)box(exterior,C.limestone,x,.34+i*.40,z,i%2?.32:.23,.28,i%2?.23:.32,'stone','Corner stone');
 }
 const top=ground+N*H;
 if(modern){
  box(roof,C.roof,W/2,top+.02,D/2,W-.05,.17,D-.05,'stone','Roof membrane');
  for(const x of [.09,W-.09])box(roof,C.white,x,top+.32,D/2,.18,.55,D-.15,'stone','Parapet');
  for(const z of [.09,D-.09])box(roof,C.white,W/2,top+.32,z,W-.15,.55,.18,'stone','Parapet');
  for(const x of [2.4,6.5]){box(roof,C.metal,x,top+.36,2.25,1.3,.60,.82,'metal','HVAC housing');for(let j=0;j<7;j++)box(roof,C.deep,x-.54+j*.18,top+.38,2.68,.125,.36,.045,'metal','Air grille');cyl(roof,C.deep,x,top+.70,2.2,.36,.07,'metal');}
  // Roof machinery stays within the approved 17m envelope.
  box(roof,C.roof,9.45,top+.29,5.65,1.8,.47,1.8,'metal','Lift cap');
 }else{
  const e=top-.04,g=6.43,center=D/2,slope=(g-e)/(D/2-.15);
  for(const dir of [-1,1]){
   const z=center+dir*(D/2-.12)/2,y=g-Math.abs(z-center)*slope;
   const a=box(roof,C.roof,W/2,y,z,W,.13,(D/2-.12)*Math.sqrt(1+slope*slope),'stone','Sealed standing seam roof');a.rotation.x=dir*Math.atan(slope);
   for(let x=.25;x<W;x+=.40){const m=box(roof,0x536063,x,y+.078,z,.035,.043,(D/2-.12)*Math.sqrt(1+slope*slope),'metal','Raised roof seam');m.rotation.x=dir*Math.atan(slope);}
   box(roof,C.deep,W/2,e-.06,dir<0?.02:D-.02,W,.13,.09,'metal','Gutter');
  }
  for(const x of [.13,W-.13]){const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute([x,e,.14,x,e,D-.14,x,g,D/2,x,e,D-.14,x,e,.14,x,g,D/2],3));geom.computeVertexNormals();mesh(roof,geom,mat(C.brick,'stone'),0,0,0,'Sealed masonry gable');}
  cyl(roof,C.deep,1.3,6.27,D/2+.70,.12,.55,'metal');box(roof,C.deep,1.3,6.53,D/2+.70,.33,.06,.33,'metal','Chimney cap');
  for(const x of [.28,W-.28]){cyl(exterior,C.deep,x,top/2,.04,.037,top-.10);rail(exterior,x,top-.16,.04,x,top-.10,.17,C.deep,.038);}
 }
 // Entrépartiet och planteringar håller sig inom originalets fotavtryck.
 const fz=s.sign===1?D-.04:.04;
 box(exterior,modern?C.deep:C.limestone,s.doorX,2.435,fz,2.28,.23,.64,modern?'metal':'stone','Entrance canopy');
 box(exterior,C.white,s.doorX,2.31,fz,1.14,.033,.25,'light','Canopy light');
 sign(exterior,modern?'MILLHAVEN BUSINESS CENTRE':'MILLHAVEN OFFICES',modern?'COMMERCIAL OFFICES':'EST. 1964',s.doorX,modern?2.89:2.57,fz+s.sign*.13,modern?3.9:2.9,.45,s.sign>0?0:Math.PI);
 // En enda aktiv punktbelysning följer aktuellt våningsplan, inte fem
 // permanenta lampor per kontor när spelaren är i fabriken.
 const light=new THREE.PointLight(0xffefd7,.67,6.7,1.5);light.visible=false;root.add(light);
 model.setInteriorLighting=(floor,x,z)=>{light.visible=floor>=0&&floor<N&&x>.16&&x<W-.16&&z>.16&&z<D-.16;if(light.visible)light.position.set(x,ground+floor*H+H-.44,z);};
 return batchOfficeStatic(model);
}
