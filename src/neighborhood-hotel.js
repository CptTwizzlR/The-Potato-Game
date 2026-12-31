import * as THREE from 'three';
import {hotelMaterial,hotelBox,hotelContactMaterial} from './neighborhood-hotel-finish.js';
import {basinGeometry} from './neighborhood-home2-bathroom.js';
export const HOTEL={w:15,d:10,levels:[0.18,3.04,5.90],core:12.4,roomRows:[[201,202,203],[204,205,206],[301,302],[303,304]]};
const C={cream:0xe5d1ac,brick:0xa45136,brick2:0xb45e41,stone:0x9b9180,trim:0xf0dfbb,wood:0x9b6439,oak:0xbc8a50,dark:0x503320,blue:0x476776,glass:0x7d9ca5,roof:0x434d52,green:0x70834a,grass:0x88aa63,white:0xf4eee1,tile:0xd9d3c7,metal:0x67696a,light:0xffe4ad,red:0xa4533b,purple:0xac91bf};
const sphereGeo=new THREE.SphereGeometry(1,9,6),cylGeo=new THREE.CylinderGeometry(1,1,1,10);
export function createHotel(parent,{site=false}={}){
 const root=new THREE.Group();root.name='Country Hotel (3 floors)';parent.add(root);
 const levels=HOTEL.levels.map((y,i)=>{const g=new THREE.Group();g.name='Floor '+(i+1);g.position.y=y;root.add(g);let cut=new THREE.Group();cut.name='Upper wall sections';g.add(cut);let ceiling=new THREE.Group();ceiling.name='Ceiling';g.add(ceiling);return {g,cut,ceiling,doors:[],drawers:[],wardrobes:[],colliders:[],rooms:[],seats:[],baths:[]};});
 const roof=new THREE.Group();roof.name='Slate roof and dormers';root.add(roof);
 const vertical=new THREE.Group();vertical.name='Connected stairwell & elevator';root.add(vertical);const flights=[];const liftDoors=[];
 const grounds=new THREE.Group();grounds.name='Terrace and grounds';root.add(grounds);
 const interiorLight=new THREE.PointLight(0xffe6bc,.68,5.5,1.35);interiorLight.name='Hotel room warm light';interiorLight.visible=false;root.add(interiorLight);
 const fillLight=new THREE.PointLight(0xffeacb,.24,7,1.3);fillLight.name='Hotel corridor warm fill';fillLight.visible=false;root.add(fillLight);
 function setInteriorLighting(floor,x=0,z=0){
  const on=Number.isInteger(floor)&&floor>=0&&floor<3&&x>0&&x<15&&z>0&&z<10;
  interiorLight.visible=fillLight.visible=on;if(!on)return;
  let lx,lz;
  if(x>=12.4){lx=13.7;lz=z<3?1.3:7.3;}
  else if(floor===0){lx=x<6?3.0:x<9?7.2:10.8;lz=z<4?2:7.6;}
  else{const span=12.35/(floor===1?3:2);lx=(Math.floor(x/span)+.5)*span;lz=z<4?2.1:z>6?8:5;}
  interiorLight.position.set(lx,HOTEL.levels[floor]+2.18,lz);fillLight.position.set(x,HOTEL.levels[floor]+1.9,z);
 }

 const mats=new Map(),assetParts=[];
 function part(group,asset,scale=[1,1,1],tint=null,keep=null){assetParts.push({group,asset,scale,tint,keep});return group;}
 function pivot(parent,x,y,z,rotation=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rotation;parent.add(g);return g;}

 function mat(c,glow=false){let k=c+':'+glow;if(!mats.has(k))mats.set(k,hotelMaterial(c,glow));return mats.get(k);}
 function mesh(g,geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,glow=false){let m=new THREE.Mesh(geo,mat(c,glow));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);g.add(m);return m;}
 const b=(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,bevel=true)=>mesh(g,hotelBox(w,h,d,bevel,[C.blue,C.white,C.red,C.green,0xa99874,0xa68b7c,0xe3d3b9,0xcbb38b].includes(c)),c,x,y,z,1,1,1,rx,ry,rz);
 const ball=(g,c,x,y,z,r,h=r)=>mesh(g,sphereGeo,c,x,y,z,r,h,r);
 const cyl=(g,c,x,y,z,r,h)=>mesh(g,cylGeo,c,x,y,z,r,h,r);
 function shadow(l,x,z,w,d){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),hotelContactMaterial());m.position.set(x,.078,z);m.rotation.x=-Math.PI/2;l.g.add(m);
 }
 function collider(l,x,z,w,d){l.colliders.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});}
 function slab(l,x,z,w,d,c=C.wood){b(l.g,c,x,-.06,z,w,.16,d);}
 function block(l,c,x,y,z,w,h,d,solid=true){b(l.g,c,x,y,z,w,h,d);if(solid)collider(l,x,z,w,d);}
 const textTex=(s,color='#fff0cc',bg='#334d59')=>{if(typeof document==='undefined'){const tex=new THREE.DataTexture(new Uint8Array([105,120,128,255]),1,1);tex.needsUpdate=true;return tex;}let cn=document.createElement('canvas');cn.width=512;cn.height=128;let ct=cn.getContext('2d');ct.fillStyle=bg;ct.fillRect(0,0,512,128);ct.font='bold 77px Georgia';ct.fillStyle=color;ct.textAlign='center';ct.textBaseline='middle';ct.fillText(s,256,69);let tx=new THREE.CanvasTexture(cn);tx.encoding=THREE.sRGBEncoding;return tx;};
 function sign(g,s,x,y,z,w=.54,h=.15,rotation=0){let m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:textTex(s),side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rotation;g.add(m);}
 function segment(l,axis,fixed,a,q,y0,y1,color,solid=false){let w=q-a,h=y1-y0;if(w<.001||h<.001)return;let parts=y0<1.04&&y1>1.04?[[y0,1.04],[1.04,y1]]:[[y0,y1]];for(let [lo,hi] of parts){let g=lo>=1.04?l.cut:l.g;if(axis==='x')b(g,color,(a+q)/2,(lo+hi)/2,fixed,w,hi-lo,.14,0,0,0,false);else b(g,color,fixed,(lo+hi)/2,(a+q)/2,.14,hi-lo,w,0,0,0,false);}if(solid){if(axis==='x')collider(l,(a+q)/2,fixed,w,.14);else collider(l,fixed,(a+q)/2,.14,w);}}
 // Skapa verkliga öppningar, inte påmålade dörrar.
 function wall(l,axis,fixed,a,q,height=2.66,open=[],color=C.cream){const cuts=[0,height,...open.flatMap(o=>[o.lo||0,Math.min(height,o.hi||2.08)])].filter(v=>v>=0&&v<=height);const ys=[...new Set(cuts)].sort((a,b)=>a-b);
  for(let i=0;i<ys.length-1;i++){let lo=ys[i],hi=ys[i+1],holes=open.filter(o=>(o.lo||0)<hi-.0001&&(o.hi||2.08)>lo+.0001).sort((a,b)=>a.a-b.a),p=a;for(let o of holes){segment(l,axis,fixed,p,Math.max(p,o.a),lo,hi,color,lo===0);p=Math.max(p,o.b);}segment(l,axis,fixed,p,q,lo,hi,color,lo===0);}
  // Sockellist under intakta väggdelar.
  let p=a;for(let o of open.filter(o=>!o.lo).sort((a,b)=>a.a-b.a)){if(o.a>p){if(axis==='x')b(l.g,C.wood,(p+o.a)/2,.10,fixed,o.a-p,.16,.18);else b(l.g,C.wood,fixed,.10,(p+o.a)/2,.18,.16,o.a-p);}p=o.b;}if(q>p){if(axis==='x')b(l.g,C.wood,(p+q)/2,.10,fixed,q-p,.16,.18);else b(l.g,C.wood,fixed,.10,(p+q)/2,.18,.16,q-p);}
 }
 function door(l,axis,fixed,a,q,label,side=1,alwaysOpen=false,reverseHinge=false){
  const len=q-a,rot=axis==='x'?0:Math.PI/2,hinge=reverseHinge?q:a,px=axis==='x'?hinge:fixed,pz=axis==='x'?fixed:hinge;
  // Pivot vid gångjärnet. Dörrar är öppningsbara i promenadvyn.
  let pivot=new THREE.Group();pivot.position.set(px,0,pz);pivot.rotation.y=rot*(axis==='z'?-1:1)+(reverseHinge?Math.PI:0);l.g.add(pivot);
  let frameW=.09;for(let p of [a,q]){if(axis==='x')b(l.g,C.trim,p,1.08,fixed,.09,2.16,.22);else b(l.g,C.trim,fixed,1.08,p,.22,2.16,.09);}
  if(axis==='x')b(l.g,C.trim,(a+q)/2,2.12,fixed,len+.14,.12,.22);else b(l.g,C.trim,fixed,2.12,(a+q)/2,.22,.12,len+.14);
  let panel=new THREE.Group();pivot.add(panel);b(panel,C.blue,len/2,1.02,0,len-.08,2.02,.08);
  for(let f of [-1,1]){
   for(let [y,h] of [[.55,.70],[1.48,.78]]){b(panel,C.dark,len/2,y,f*.046,len*.73,h,.021);b(panel,C.blue,len/2,y,f*.060,len*.64,h-.11,.023);}
   b(panel,C.dark,len-.13,1.04,f*.054,.073,.19,.025);b(panel,0xc9a05d,len-.19,1.05,f*.104,.14,.035,.075);
   for(let y of [.24,1.81])b(panel,0x3c4142,.065,y,f*.048,.045,.15,.045);
  }
  if(label)sign(l.cut,label,axis==='x'?(a+q)/2:fixed+.1,2.26,axis==='x'?fixed+side*.095:(a+q)/2,.55,.16,axis==='x'?(side>0?0:Math.PI):Math.PI/2);
  let d={pivot,panel,axis,fixed,a,q,x:axis==='x'?(a+q)/2:fixed,z:axis==='x'?fixed:(a+q)/2,rot:pivot.rotation.y,side,open:alwaysOpen,label:label||'Door'};l.doors.push(d);if(alwaysOpen)pivot.rotation.y+=side*Math.PI/2;return d;
 }
 function window(l,axis,fixed,a,q,lo,hi,exteriorSign=1){let u=(a+q)/2,w=q-a,h=hi-lo;
  const place=(c,U,Y,W,H,D,off=0)=>axis==='x'?b(l.cut,c,U,Y,fixed+off,W,H,D):b(l.cut,c,fixed+off,Y,U,D,H,W);
  place(C.glass,u,(lo+hi)/2,w-.04,h-.04,.035);for(let t of [a,q,u])place(C.trim,t,(lo+hi)/2,.085,h+.12,.13);
  for(let t of [a-.062,q+.062])place(0xd3c0a3,t,(lo+hi)/2,.08,h+.26,.20,exteriorSign*.06);
  place(C.trim,u,hi+.09,w+.26,.14,.21,exteriorSign*.065);
  for(let t of [lo,hi,(lo+hi)/2])place(C.trim,u,t,w+.14,.08,.13);
  place(C.trim,u,lo-.07,w+.22,.10,.26,exteriorSign*.08);
  if(axis==='x'){for(let t of [a-.24,q+.24]){
   place(C.blue,t,(lo+hi)/2,.30,h+.06,.075,exteriorSign*.12);
   for(let j=0;j<3;j++)place(0x355763,t+(j-1)*.095,(lo+hi)/2,.014,h-.02,.012,exteriorSign*.165);
   for(let y of [lo+.16,hi-.16])place(C.blue,t,y,.29,.085,.025,exteriorSign*.18);
  }}
 }
 function rug(l,x,z,w,d,c=C.blue){b(l.g,c,x,.035,z,w,.025,d);b(l.g,0xcbb38b,x,.052,z,w-.12,.012,d-.12);b(l.g,c,x,.063,z,w-.20,.012,d-.20);
  if(w<3&&d<4){for(let j=0;j<Math.ceil(w/.125);j++)for(let side of [-1,1])b(l.g,0xe3d3b9,x-w/2+.065+j*.125,.039,z+side*(d/2+.033),.025,.014,.067,0,0,0,false);}
}
 function table(l,x,z,w,d,c=C.wood,h=.74){
  shadow(l,x,z,w+.45,d+.45);collider(l,x,z,w,d);
  const g=pivot(l.g,x,0,z);b(g,c,0,h,0,w,.10,d);
  for(let dx of [-1,1])for(let dz of [-1,1])b(g,C.dark,dx*(w/2-.11),h/2,dz*(d/2-.11),.09,h,.09);
  if(c!==C.stone)part(g,'Table',[w/1.30,h/.74,d/.72]);
 }
 function chair(l,x,z,ry=0,c=C.blue){shadow(l,x,z,.75,.75);let g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;l.g.add(g);b(g,C.wood,0,.42,0,.48,.12,.48);b(g,c,0,.50,0,.47,.12,.45);b(g,C.wood,0,.78,-.20,.49,.53,.10);b(g,c,0,.79,-.14,.42,.37,.09);for(let a of [-1,1])for(let d of [-1,1])b(g,C.dark,a*.18,.20,d*.17,.07,.40,.07);collider(l,x,z,.49,.49);l.seats.push({x,z,ry,w:.49,d:.49});part(g,'Chair',[1,1,1],c);}
 function lamp(l,x,z,y=.82){
  const g=pivot(l.g,x,y,z);cyl(g,C.dark,0,.05,0,.11,.08);cyl(g,0xb58a48,0,.18,0,.025,.27);
  mesh(g,new THREE.CylinderGeometry(.13,.21,.23,24),C.light,0,.37,0,1,1,1,0,0,0,true);part(g,'Lamp');
 }
 function bed(l,x,z,wide=1.5,reverse=false,cover=C.blue){shadow(l,x,z,wide+.50,2.38);let g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=reverse?Math.PI:0;l.g.add(g);b(g,C.dark,0,.23,0,wide,.35,1.92);
  for(let dx of [-1,1])for(let dz of [-1,1])b(g,C.wood,dx*(wide/2-.10),.075,dz*.82,.09,.15,.09);
b(g,C.wood,0,.61,-.95,wide+.09,1.08,.12);
  b(g,C.oak,0,1.15,-.95,wide+.13,.075,.16);
  b(g,C.dark,0,.77,-.879,wide-.11,.61,.025);
  b(g,C.oak,0,.77,-.86,wide-.23,.50,.024);
b(g,C.white,0,.49,0,wide-.05,.24,1.86);b(g,cover,0,.63,.36,wide-.05,.15,1.13);b(g,0xe3d3b9,0,.715,-.21,wide-.08,.045,.18);
  for(let j=0;j<5;j++)b(g,0xe3d3b9,0,.712,-.10+j*.22,wide-.15,.012,.014);
  for(let dx of [-1,1])b(g,cover,dx*(wide/2-.055),.51,.40,.075,.29,1.04);let n=wide>1.2?2:1;for(let i=0;i<n;i++)b(g,C.white,(i-(n-1)/2)*.60,.70,-.65,.55,.14,.40,0,0,.02);collider(l,x,z,wide,1.92);part(g,wide<1?'BedSingle':'BedDouble',[wide/(wide<1?.78:1.50),1,1],cover);}
 // Garderoben har en verklig tom stomme och två dörrar på gångjärn.
 function cupboard(l,x,z,w=.62,depth=.46,front=true,room={id:'staff',x0:5.7,x1:9.4,z0:0,z1:4.05}){
  const dir=front?1:-1;shadow(l,x,z,w+.4,depth+.35);collider(l,x,z,w,depth);
  const g=pivot(l.g,x,0,z,dir===1?0:Math.PI),shell=pivot(g,0,0,0),sx=w/.65,sz=depth/.48;
  shell.scale.set(sx,1,sz);
  for(const side of [-1,1])b(shell,C.wood,side*.30,.99,0,.045,1.75,.46);
  b(shell,C.dark,0,.99,-.207,.56,1.75,.045);
  b(shell,C.wood,0,.19,0,.57,.058,.44);b(shell,C.wood,0,1.80,0,.57,.060,.44);
  b(shell,C.oak,0,1.89,0,.70,.09,.51);b(shell,C.dark,0,.12,0,.69,.15,.50);
  b(shell,C.wood,0,1.48,0,.56,.035,.42);b(shell,C.wood,0,.43,0,.56,.035,.42);
  mesh(shell,cylGeo,0xb58a48,0,1.36,-.015,.014,.54,.014,0,0,Math.PI/2);
  // Tomma hyllor, klädstång och galgar – inget plockbart innehåll ännu.
  for(let px of [-.17,.08]){
   b(shell,C.oak,px,1.27,-.015,.19,.018,.023);b(shell,C.oak,px-.045,1.30,-.015,.102,.018,.023,0,0,.5);b(shell,C.oak,px+.045,1.30,-.015,.102,.018,.023,0,0,-.5);
   b(shell,C.metal,px,1.345,-.015,.013,.075,.013);
  }
  // Separat skalgrupp: Blender-ersättningen ska inte dubbelskala procedurreserven.
  const fallback=pivot(g,0,0,0);fallback.add(shell);part(fallback,'Wardrobe',[sx,1,sz]);
  const hinges=[];
  for(const side of [-1,1]){
   const hinge=pivot(g,side*.305*sx,0,.239*sz),body=pivot(hinge,0,0,0),panel=pivot(body,0,0,0);
   panel.scale.set(-side*sx,1,sz);
   b(panel,C.wood,.15,.98,0,.295,1.52,.045);
   for(const [cy,hh] of [[.57,.60],[1.38,.67]]){
    b(panel,C.dark,.15,cy,.026,.245,hh,.016);b(panel,C.oak,.15,cy,.037,.203,hh-.075,.020);
   }
   ball(panel,0xc9a05d,.261,1.02,.066,.023);
   for(const y of [.36,1.60])b(panel,0xb58a48,.018,y,.025,.026,.11,.025);
   part(body,'WardrobeDoor',[-side*sx,1,sz]);hinges.push({pivot:hinge,side});
  }
  const ring=new THREE.Mesh(new THREE.RingGeometry(.064,.076,32),new THREE.MeshBasicMaterial({color:0xffd477,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));
  ring.position.set(0,1.07,.335*sz);ring.visible=false;ring.name='Wardrobe focus';g.add(ring);
  l.wardrobes.push({id:room.id,room,hinges,ring,open:false,amount:0,height:1.07,dir,label:'Wardrobe',x,z:z+dir*.335*sz});
 }
 function toggleWardrobe(w){w.open=!w.open;return w;}
 // Ett riktigt sängbord med två öppningsbara, ihåliga lådor.
 // Lådornas förflyttning är helt lokal till hotellet, som befintliga rumsdörrar.
 function nightstand(l,x,z,front,room){
  const w=.42,d=.40,g=pivot(l.g,x,0,z,front?Math.PI:0);
  collider(l,x,z,w,d);shadow(l,x,z,w+.35,d+.35);
  const shell=pivot(g,0,0,0);for(let sx of [-1,1]){
   b(shell,C.wood,sx*.188,.335,0,.044,.515,.38);
   for(let sz of [-1,1])b(shell,C.dark,sx*.16,.055,sz*.14,.072,.11,.072);
  }
  b(shell,C.dark,0,.335,-.174,.34,.50,.035);b(shell,C.wood,0,.125,0,.41,.075,.40);
  b(shell,C.wood,0,.345,0,.34,.033,.36);b(shell,C.oak,0,.592,0,.45,.075,.435);b(shell,C.wood,0,.636,0,.409,.017,.392);
  part(shell,'Nightstand');
  for(let j=0;j<2;j++){
   const height=j===0?.455:.255,dir=front?-1:1;
   const slide=pivot(g,0,height,.014),body=pivot(slide,0,0,0);
   b(body,C.wood,0,-.077,-.012,.338,.024,.314);
   for(let sx of [-1,1])b(body,C.oak,sx*.159,-.008,-.012,.021,.129,.312);
   b(body,C.oak,0,-.008,-.158,.32,.13,.025);b(body,C.dark,0,0,.157,.377,.169,.045);
   b(body,C.oak,0,0,.185,.338,.132,.021);b(body,0xc9a05d,0,0,.239,.14,.026,.067);
   part(body,'NightDrawer');
   const ring=new THREE.Mesh(new THREE.RingGeometry(.049,.058,32),new THREE.MeshBasicMaterial({color:0xffd477,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));
   ring.position.set(0,0,.276);ring.visible=false;ring.name='Drawer focus';slide.add(ring);
   const drawer={id:room.id+'-'+j,room,slide,ring,open:false,amount:0,height,dir,label:j===0?'Top bedside drawer':'Bottom bedside drawer',x,
     get z(){return z+dir*(.254+.23*this.amount);}};
   l.drawers.push(drawer);
  }
 }
 function toggleDrawer(drawer){drawer.open=!drawer.open;return drawer;}
 function setDrawerFocus(drawer){for(const l of levels)for(const d of [...l.drawers,...l.wardrobes])d.ring.visible=d===drawer;}
 let drawerPulse=0;

 function updateDrawers(dt){drawerPulse+=dt;for(const l of levels)for(const d of l.drawers){
  const target=d.open?1:0;d.amount+=Math.sign(target-d.amount)*Math.min(Math.abs(target-d.amount),dt*4.5);
  d.slide.position.z=.014+.23*d.amount;if(d.ring.visible)d.ring.scale.setScalar(1+.12*Math.sin(drawerPulse*5));
 }for(const l of levels)for(const w of l.wardrobes){
  const target=w.open?1:0;w.amount+=Math.sign(target-w.amount)*Math.min(Math.abs(target-w.amount),dt*3.2);
  const ease=w.amount*w.amount*(3-2*w.amount);for(const h of w.hinges)h.pivot.rotation.y=h.side*ease*Math.PI*.56;
  if(w.ring.visible)w.ring.scale.setScalar(1+.12*Math.sin(drawerPulse*5));
 }}
 function sofa(l,x,z,w=1.7,rot=0,c=C.blue){shadow(l,x,z,rot?1.12:w+.45,rot?w+.45:1.12);const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;l.g.add(g);b(g,C.dark,0,.16,0,w,.22,.65);b(g,c,0,.36,0,w-.12,.31,.67);b(g,c,0,.65,-.27,w,.65,.16);
  for(let t of [-1,1]){b(g,c,t*(w/2-.11),.57,0,.22,.40,.72);b(g,c,t*w*.18,.55,.055,w*.36,.16,.50);b(g,c,t*w*.18,.79,-.18,w*.36,.30,.15);b(g,0xe3d3b9,t*w*.22,.79,-.065,.25,.25,.13,-.1,0,t*.13);}
  for(let t of [-1,1])for(let q of [-1,1])b(g,C.dark,t*(w/2-.14),.08,q*.25,.085,.16,.085);collider(l,x,z,rot? .75:w,rot?w:.75);part(g,'Sofa',[w/1.7,1,1],c);}
 function plant(g,x,z,y=0){
  const p=pivot(g,x,y,z);mesh(p,new THREE.CylinderGeometry(.21,.15,.34,18),0xb46d43,0,.18,0,1,1,1);
  cyl(p,0xad8154,0,.34,0,.22,.055);cyl(p,C.dark,0,.373,0,.18,.018);
  for(let j=0;j<9;j++){let a=j*2.399,xq=Math.sin(a)*(.11+j%3*.045),zq=Math.cos(a)*(.11+j%3*.045);ball(p,[0x548047,0x6a8a4c,0x77934d][j%3],xq,.43+Math.cos(j)*.08,zq,.12,.19);}
  part(p,'Plant');
 }
 // Kompakt men användbart badrum: två skilda våtzoner och en fri yta innanför dörren.
 function bathroom(l,x0,x1,z0,z1,front){
  const za=front?z1:z0,far=front?z0:z1,dir=front?1:-1,doorA=Math.min(za-dir*.08,za-dir*.93),doorB=Math.max(za-dir*.08,za-dir*.93);
  wall(l,'x',za,x0,x1,2.35,[],C.tile);wall(l,'z',x1,z0,z1,2.35,[{a:doorA,b:doorB}],C.tile);door(l,'z',x1,doorA,doorB,'',front?1:-1,true,front);
  b(l.g,C.tile,(x0+x1)/2,.031,(z0+z1)/2,x1-x0-.08,.018,z1-z0-.08,0,0,0,false);
  for(let x=x0+.13;x<x1-.07;x+=.29)b(l.g,0xb9b8ad,x,.042,(z0+z1)/2,.009,.005,z1-z0-.15,0,0,0,false);
  for(let z=z0+.13;z<z1-.07;z+=.29)b(l.g,0xb9b8ad,(x0+x1)/2,.042,z,x1-x0-.1,.005,.009,0,0,0,false);
  const tX=x0+.34,tZ=far+dir*.40,vX=x0+.26,vZ=za-dir*.32,sX=x1-.43,sZ=far+dir*.44;
  // Sits och separat cistern; fri ståyta framför WC.
  b(l.g,C.white,tX,.40,far+dir*.14,.38,.72,.24);
  b(l.g,C.white,tX,.18,tZ,.26,.34,.35);
  mesh(l.g,basinGeometry([[0,0],[.65,.015],[.92,.08],[1,.155],[.91,.182],[.78,.175],[.62,.105],[.2,.042],[0,.042]]),C.white,tX,.27,tZ,.22,1,.26);
  cyl(l.g,C.metal,tX,.78,far+dir*.14,.027,.02);
  collider(l,tX,far+dir*.34,.44,.66);
  b(l.g,C.wood,vX,.37,vZ,.38,.62,.48);b(l.g,C.oak,vX,.70,vZ,.42,.045,.51);
  mesh(l.g,basinGeometry([[0,0],[.76,0],[1,.085],[.96,.122],[.82,.122],[.67,.075],[.26,.025],[0,.025]]),C.white,vX,.73,vZ,.194,1,.217);
  cyl(l.g,C.metal,vX-.13,.91,vZ,.025,.13);b(l.g,C.metal,vX-.08,.98,vZ,.11,.025,.05);
  b(l.cut,C.wood,x0+.09,1.36,vZ,.05,.55,.44);b(l.cut,0xb9b8ad,x0+.12,1.36,vZ,.025,.47,.36);
  collider(l,vX,vZ,.42,.51);
  // Duschkar med fast transparent sidoglas och öppen entré mot den fria golvytan.
  b(l.g,C.white,sX,.055,sZ,.71,.105,.76);b(l.g,0xd1d8d1,sX,.115,sZ,.65,.025,.68);
  cyl(l.g,C.metal,sX,.134,sZ,.041,.009);
  b(l.cut,C.glass,sX-.35,1.01,far+dir*.31,.027,1.74,.50);
  for(let z of [far+dir*.07,far+dir*.56])b(l.cut,C.metal,sX-.36,1.00,z,.035,1.79,.035);
  cyl(l.cut,C.metal,x1-.13,1.30,sZ,.014,.87);b(l.cut,C.metal,x1-.25,1.76,sZ,.24,.035,.035);cyl(l.cut,C.metal,x1-.36,1.75,sZ,.10,.045);
  l.baths.push({x0,x1,z0,z1,doorA,doorB,openX:x0+.99,openZ:za-dir*.48});
 }
 // The same full-height core connects every floor, with real openings in slabs.
 const stair={x0:12.48,x1:14.88,split:13.68,z0:6.0,z1:8.60,z2:9.78};
 const shaft={x0:12.60,x1:14.72,z0:.22,z1:2.08};
 function dividedSlab(l,g,y,h,c,stairHole,liftHole){
   b(g,c,6.20,y,5,12.40,h,10);
   b(g,c,13.70,y,5,2.60,h,10); // replaced below with openings
   g.remove(g.children[g.children.length-1]);
   let holes=[];if(liftHole)holes.push([shaft.x0,shaft.x1,shaft.z0,shaft.z1]);if(stairHole)holes.push([stair.x0,stair.x1,stair.z0,stair.z2]);
   const zs=[...new Set([0,10,...holes.flatMap(o=>o.slice(2))])].sort((a,b)=>a-b);
   for(let j=0;j<zs.length-1;j++){let z0=zs[j],z1=zs[j+1],hh=holes.find(o=>o[2]<(z0+z1)/2&&o[3]>(z0+z1)/2);let seg=hh?[[12.40,hh[0]],[hh[1],15]]:[[12.40,15]];
    for(let [a,q] of seg)if(q>a)b(g,c,(a+q)/2,y,(z0+z1)/2,q-a,h,z1-z0);}
 }
 function core(l,i){
  wall(l,'z',12.35,0,4.05,2.66,[{a:2.5,b:3.47}],C.cream);door(l,'z',12.35,2.5,3.47,'',1,true);
  wall(l,'z',12.35,5.95,10,2.66,[],C.cream);
  // Shaft walls and a sliding landing door.
  block(l,C.cream,12.53,1.33,1.15,.14,2.66,1.94);block(l,C.cream,14.79,1.33,1.15,.14,2.66,1.94);
  block(l,C.cream,13.66,1.33,.16,2.38,2.66,.14);
  for(let x of [12.83,14.49])block(l,C.dark,x,1.13,2.08,.46,2.26,.15);
  b(l.cut,C.dark,13.66,2.22,2.08,2.12,.24,.15);
  const a=b(l.g,C.metal,13.31,1.08,2.08,.72,2.16,.09),q=b(l.g,C.metal,14.01,1.08,2.08,.72,2.16,.09);
  a.userData.dynamic=q.userData.dynamic=true;liftDoors.push({a,q});sign(l.cut,'LIFT · '+(i+1),13.66,2.43,2.18,.92,.17);
  b(l.cut,C.dark,14.70,1.16,2.21,.17,.27,.12);b(l.cut,C.light,14.70,1.17,2.28,.07,.07,.025);
  sign(l.cut,'STAIRS',13.65,2.42,5.76,.75,.19,Math.PI);
  rug(l,13.65,4.75,1.65,1.30);
  // Balustrades at the unused flight entrances.
  for(const [x,guard] of [[13.08,i===2],[14.28,i===0]])if(guard){
    b(l.g,C.dark,x,.52,5.99,1.08,1.04,.08);b(l.g,C.wood,x,1.08,5.99,1.14,.11,.14);}
 }
 function stairFlight(i){
  const g=new THREE.Group();g.position.y=HOTEL.levels[i];g.name='Stair '+(i+1)+' to '+(i+2);vertical.add(g);
  const h=(HOTEL.levels[i+1]-HOTEL.levels[i])/2,n=8,run=stair.z1-stair.z0,step=run/n;
  for(let k=0;k<n;k++){
   let a=(k+1)*h/n,z=stair.z0+(k+.5)*step;
   b(g,C.wood,13.08,a-.08,z,1.13,.16,step+.015);
   b(g,C.dark,13.08,a-.19,z,1.13,.09,step+.015);
   let yy=h+(k+1)*h/n,zz=stair.z1-(k+.5)*step;
   b(g,C.wood,14.28,yy-.08,zz,1.13,.16,step+.015);b(g,C.dark,14.28,yy-.19,zz,1.13,.09,step+.015);
  }
  b(g,C.wood,13.68,h-.08,(stair.z1+stair.z2)/2,2.35,.16,stair.z2-stair.z1);
  // Central partition prevents crossing to a higher tread before the turn.
  for(let k=0;k<=n;k++){let z=stair.z0+k*step;
    b(g,C.dark,13.68,h+((1-k/n)*h)+.43,z,.075,.86,.075);
    b(g,C.dark,13.68,k/n*h+.43,z,.075,.86,.075);
  }
  let angle=Math.atan2(h,run);
  b(g,C.wood,13.68,h/2+.90,(stair.z0+stair.z1)/2,.10,.10,Math.hypot(run,h),-angle);
  b(g,C.wood,13.68,h+h/2+.90,(stair.z0+stair.z1)/2,.10,.10,Math.hypot(run,h),angle);
  for(let [x,y,a] of [[12.53,h/2-.06,-angle],[14.83,h+h/2-.06,angle]]){
   b(g,C.dark,x,y,(stair.z0+stair.z1)/2,.09,.26,Math.hypot(run,h),a);
   b(g,C.oak,x,y+.94,(stair.z0+stair.z1)/2,.10,.10,Math.hypot(run,h),a);
  }
  flights.push(g);
 }
 const car=new THREE.Group();car.name='Moving elevator car';vertical.add(car);car.position.set(13.66,HOTEL.levels[0],1.15);
 b(car,C.stone,0,-.045,0,1.94,.09,1.74);
 b(car,C.wood,0,1.10,-.86,1.94,2.20,.10);for(let x of [-.94,.94]) b(car,C.wood,x,1.10,0,.10,2.20,1.74);
 b(car,C.cream,0,2.18,0,1.94,.08,1.74);
 b(car,C.dark,0,1.12,-.79,1.0,.07,.08);
 b(car,C.oak,0,1.125,-.73,1.30,.065,.09);
 b(car,C.dark,0,1.57,-.795,1.06,.64,.035);b(car,0xb9b8ad,0,1.57,-.767,.96,.54,.028);
 for(let x of [-.875,.875]){b(car,C.dark,x,.60,0,.03,.87,1.50);b(car,C.oak,x+(x<0?.016:-.016),.60,0,.026,.77,1.40);b(car,C.oak,x,1.12,0,.10,.065,1.35);}

 b(car,C.light,0,2.12,-.35,.70,.04,.45);
 b(car,C.metal,.87,1.30,.54,.07,.45,.26);for(let j=0;j<3;j++){b(car,C.dark,.82,1.18+j*.12,.54,.025,.075,.09);b(car,C.light,.80,1.18+j*.12,.54,.016,.04,.05);sign(car,String(j+1),.795,1.18+j*.12,.45,.12,.052,-Math.PI/2);}
 const carA=b(car,C.metal,-.35,1.08,.87,.72,2.16,.07),carB=b(car,C.metal,.35,1.08,.87,.72,2.16,.07);
 carA.userData.dynamic=carB.userData.dynamic=true;
 function setLift(y,openFloor=-1,amount=0){
  car.position.y=y;carA.position.x=-.35-.68*amount;carB.position.x=.35+.68*amount;
  liftDoors.forEach((v,i)=>{let o=i===openFloor?amount:0;v.a.position.x=13.31-.68*o;v.q.position.x=14.01+.68*o;});
 }
 function exterior(l,i){const h=2.66,color=C.cream;let front=[],back=[];
  if(i===0){front=[{a:6.40,b:8.60,lo:0,hi:2.23},{a:1.00,b:2.35,lo:.65,hi:2.18},{a:3.65,b:5.0,lo:.65,hi:2.18},{a:9.55,b:10.9,lo:.65,hi:2.18},{a:12.0,b:13.6,lo:.65,hi:2.18}];back=[1.0,4.2,7.1,10.1].map(a=>({a,b:a+1.3,lo:.9,hi:2.18}));}
  else {let n=i===1?3:2,span=12.35/n;for(let k=0;k<n;k++){
   for(const f of i===2?[.29,.71]:[.5]){const ww=i===2?.99:1.12,a=k*span+span*f-ww/2;front.push({a,b:a+ww,lo:.83,hi:2.06});back.push({a,b:a+ww,lo:.83,hi:2.06});}
  }}
  wall(l,'x',10,0,15,h,front,color);wall(l,'x',0,0,15,h,back,color);
  const win=[{a:2.1,b:3.3,lo:.86,hi:2.06},{a:6.7,b:7.9,lo:.86,hi:2.06}];for(let x of [0,15]){wall(l,'z',x,0,10,h,win,color);for(let o of win)window(l,'z',x,o.a,o.b,o.lo,o.hi,x===0?-1:1);}
  for(let o of front){if(o.lo)window(l,'x',10,o.a,o.b,o.lo,o.hi,1);else{door(l,'x',10,o.a,o.b,'',1,true);}}
  for(let o of back)window(l,'x',0,o.a,o.b,o.lo,o.hi,-1);
  if(i===0){
   function bricks(axis,fixed,opens,dir,length){
    const hues=[0xa4593b,0xaf6247,0xa96145,0xa05a3f,0xb16649];
    for(let row=0;row<12;row++){const y0=row*.218,y1=Math.min(h,y0+.205);if(y1<=y0)continue;
     let segments=[],p=0;for(let o of [...opens.filter(o=>y0<o.hi&&y1>(o.lo||0)).sort((a,b)=>a.a-b.a),{a:length,b:length}]){if(o.a>p)segments.push([p,o.a]);p=Math.max(p,o.b);}
     for(let [lo,hi] of segments)for(let k=-1;k<Math.ceil(length/.46)+1;k++){
      const left=Math.max(lo,k*.46+(row%2)*.23+.007),right=Math.min(hi,(k+1)*.46+(row%2)*.23-.007);
      if(right-left<.025)continue;const g=y0>=1.04?l.cut:l.g,c=hues[((k+3)*11+row*7)%hues.length],u=(left+right)/2;
      if(axis==='x')b(g,c,u,(y0+y1)/2,fixed+dir*.088,right-left,y1-y0,.039,0,0,0,false);
      else b(g,c,fixed+dir*.088,(y0+y1)/2,u,.039,y1-y0,right-left,0,0,0,false);
     }
    }
   }
   bricks('x',10,front,1,15);bricks('x',0,back,-1,15);bricks('z',0,win,-1,10);bricks('z',15,win,1,10);
  }
  if(i===0){
   // Bröstpaneler klädda med riktigt trä på receptionens och restaurangens insida.
   const addPanel=(axis,fixed,a,q,dir)=>{
    if(q-a<.08)return;const u=(a+q)/2;
    const place=(c,U,Y,W,H,D)=>axis==='x'?b(l.g,c,U,Y,fixed+dir*.112,W,H,D):b(l.g,c,fixed+dir*.112,Y,U,D,H,W);
    place(0x9eae9d,u,.31,q-a,.46,.045);
    place(C.wood,u,.55,q-a,.075,.09);
    place(C.wood,u,.105,q-a,.08,.08);
    for(let k=a+.08;k<q-.04;k+=.57)place(0xe3c59a,k,.31,.033,.41,.035);
   };
   for(const [axis,fixed,dir,length,opens] of [['x',10,-1,15,front],['x',0,1,15,back],['z',0,1,10,win],['z',15,-1,10,win]]){
    let pos=0;for(let o of [...opens.filter(o=>(o.lo||0)<.58).sort((a,b)=>a.a-b.a),{a:length,b:length}]){addPanel(axis,fixed,pos,o.a,dir);pos=o.b;}
   }
  }
  // Våningsband, stenhörn och blomlådor.
  b(l.g,C.stone,7.5,-.05,10.06,15.2,.22,.21);b(l.g,C.stone,7.5,-.05,-.06,15.2,.22,.21);
  for(let x of [0,15])b(l.g,C.stone,x,-.05,5,.23,.22,10.2);
  for(let z of [0,10])b(l.g,C.trim,7.5,.075,z,15.15,.065,.24);
  for(let x of [0,15])b(l.g,C.trim,x,.075,5,.24,.065,10.15);
  for(let x of [0,15])for(let z of [0,10])for(let j=0;j<6;j++)b(l.g,C.stone,x+(x===0?-.12:.12),j*.43+.20,z+(z===0?-.12:.12),.26,.31,.26);
  if(i>0)for(let o of front){const x=(o.a+o.b)/2;b(l.cut,C.wood,x,.67,10.21,1.18,.25,.38);b(l.cut,C.oak,x,.79,10.21,1.23,.055,.43);b(l.cut,C.dark,x,.825,10.21,1.10,.023,.34);
   for(let j=0;j<8;j++){let xx=x-.48+j*.137;ball(l.cut,[0x548047,0x6a8a4c,0x77934d][j%3],xx,.87,10.22+Math.sin(j)*.07,.12,.13);for(let k=0;k<3;k++)ball(l.cut,[0xd3b9db,0xb899c8,0xe1c7d7][(j+k)%3],xx+Math.sin(k*2)*.045,.985+Math.cos(j+k)*.03,10.23+Math.cos(k*2)*.04,.055,.05);}
  }
 }
 function guestFloor(l,i,n){const span=12.35/n;wall(l,'x',4.03,0,12.35,2.66,Array.from({length:n},(_,k)=>({a:k*span+span-.98,b:k*span+span-.14})),C.cream);
 wall(l,'x',5.97,0,12.35,2.66,Array.from({length:n},(_,k)=>({a:k*span+span-.98,b:k*span+span-.14})),C.cream);rug(l,6.18,5,12,.94);for(let row=0;row<2;row++)for(let k=0;k<n;k++){
   let x0=k*span,x1=(k+1)*span,front=row===1,z0=front?5.97:0,z1=front?10:4.03,nr=(i===1?200:300)+row*n+k+1;
   if(k>0)wall(l,'z',x0,z0,z1,2.66,[],C.cream);
   door(l,'x',front?5.97:4.03,x1-.98,x1-.14,String(nr),front?-1:1,false);
   const bathroomDepth=1.65,bathWidth=1.76;
   if(front)bathroom(l,x0+.12,x0+bathWidth,6.05,6.05+bathroomDepth,true);else bathroom(l,x0+.12,x0+bathWidth,4.03-bathroomDepth,3.95,false);
   let zz=front?8.78:1.22,xc=x0+span*.43,cv=[C.blue,0xa99874,0xa68b7c,C.green][(nr+i)%4];
   let winX=x0+span/2, zc=front?9.83:.17;
   for(let z of [z0+.10,z1-.10])b(l.cut,C.trim,(x0+x1)/2,2.58,z,span-.16,.105,.12);
   for(let x of [x0+.10,x1-.10])b(l.cut,C.trim,x,2.58,(z0+z1)/2,.12,.105,z1-z0-.15);

   for(const center of i===2?[x0+span*.29,x0+span*.71]:[winX]){
    for(let dx of [-.69,.69]){
     for(let j=0;j<7;j++)b(l.cut,cv,center+dx+(j-3)*.042,1.54,zc+(front?-1:1)*(.04+.017*Math.sin(j*2.1)),.052,1.49,.065);
     b(l.cut,C.wood,center+dx,1.31,zc+(front?-.09:.09),.31,.045,.07);
    }
    b(l.cut,C.wood,center,2.32,zc,1.80,.06,.10);
   }
   const artX=x0+span*(i===2?.5:.84), artZ=front?9.81:.19;
   b(l.cut,C.wood,artX,1.67,artZ,.48,.36,.065);b(l.cut,0xe3d3b9,artX,1.67,artZ+(front?-.042:.042),.42,.30,.015);
   b(l.cut,0x90b9c9,artX,1.67,artZ+(front?-.055:.055),.35,.24,.012);
   b(l.cut,0x77934d,artX,1.60,artZ+(front?-.065:.065),.35,.10,.009);
   for(let j=0;j<3;j++)b(l.cut,0x548047,artX+(j-1)*.083,1.64+j*.018,artZ+(front?-.075:.075),.035,.10,.007);

   if(i===1&&k===1){bed(l,xc-.70,zz,.78,front,cv);bed(l,xc+.70,zz,.78,front,cv);}else bed(l,xc,zz,i===2?1.67:1.37,front,cv);
   rug(l,x0+span*.62,front?7.68:2.33,Math.min(1.55,span*.36),.66);
   const tx=i===1&&k===1?xc:Math.min(x1-.42,xc+1.18),tz=front?9.37:.63;
   nightstand(l,tx,tz,front,{id:nr,x0,x1,z0,z1});lamp(l,tx,tz,.65);
   b(l.g,0x9a4f38,tx-.09,.654,tz+.10,.16,.035,.13);b(l.g,0xe3d3b9,tx-.09,.678,tz+.10,.146,.015,.112);

   cyl(l.cut,C.dark,winX,2.52,front?7.9:2.15,.07,.07);cyl(l.cut,C.wood,winX,2.40,front?7.9:2.15,.025,.18);
   mesh(l.cut,new THREE.CylinderGeometry(.15,.23,.20,20),C.light,winX,2.25,front?7.9:2.15,1,1,1,0,0,0,true);
   cupboard(l,x0+2.18,front?6.45:3.55,.65,.48,front,{id:nr,x0,x1,z0,z1});
   if(i===2){sofa(l,x1-.45,front?8.15:1.89,1.35,-Math.PI/2,cv);table(l,x1-1.80,front?8.2:1.80,.46,.62,C.wood,.40);}else if(k===2){chair(l,x1-.60,front?8.68:1.34,-Math.PI/2,cv);}
   l.rooms.push({id:nr,position:[x1-.54,front?6.75:3.22],door:l.doors.find(d=>d.label===String(nr))});
 }
 for(let x of [1.1,5.1,9.3])plant(l.g,x,4.34);
 for(let x of [2.4,6.2,10.0]){
  b(l.cut,C.wood,x,2.56,5,.25,.08,.23);
  mesh(l.cut,new THREE.CylinderGeometry(.13,.25,.16,20),C.light,x,2.43,5,1,1,1,0,0,0,true);
  b(l.cut,C.wood,x,1.65,5.884,.68,.44,.05);b(l.cut,C.trim,x,1.65,5.85,.60,.36,.027);
  b(l.cut,0x90b9c9,x,1.65,5.832,.50,.29,.012);b(l.cut,0x77934d,x,1.58,5.818,.50,.14,.01);
 }

 core(l,i);
 }
 function reception(l){rug(l,7.5,7.1,2.0,4.6);shadow(l,2.7,6.05,3.95,1.1);collider(l,2.7,6.05,3.5,.70);const desk=pivot(l.g,2.7,0,6.05);
   b(desk,C.wood,0,.50,0,3.5,.95,.70);b(desk,C.oak,0,1.02,0,3.65,.14,.85);
   for(let j=0;j<5;j++){let x=-1.34+j*.67;b(desk,C.dark,x,.49,.368,.56,.67,.035);b(desk,C.oak,x,.49,.398,.46,.56,.035);}
   part(desk,'Reception');sign(l.cut,'RECEPTION',2.7,1.70,5.63,1.7,.30);
   b(l.g,C.dark,2.50,1.12,6.08,.42,.045,.29);b(l.g,C.white,2.50,1.15,6.08,.39,.025,.27);
   cyl(l.g,0xc9a05d,3.8,1.12,6.17,.085,.08);ball(l.g,0xc9a05d,3.8,1.18,6.17,.065,.055);
   lamp(l,1.05,5.97,1.11);
   mesh(l.cut,new THREE.CylinderGeometry(.215,.215,.055,32),C.wood,2.70,2.14,4.145,1,1,1,Math.PI/2);
   mesh(l.cut,new THREE.CylinderGeometry(.185,.185,.012,32),C.white,2.70,2.14,4.182,1,1,1,Math.PI/2);
   for(let j=0;j<12;j++){let a=j*Math.PI/6;b(l.cut,C.dark,2.70+Math.sin(a)*.155,2.14+Math.cos(a)*.155,4.195,.017,.031,.013,0,0,-a);}
   b(l.cut,C.dark,2.73,2.17,4.199,.015,.11,.015,0,0,-.8);b(l.cut,C.dark,2.66,2.18,4.201,.012,.14,.012,0,0,.7);

   for(let x of [5.75,8.85]){cyl(l.cut,C.dark,x,2.52,7.1,.08,.08);cyl(l.cut,C.wood,x,2.37,7.1,.024,.22);mesh(l.cut,new THREE.CylinderGeometry(.16,.27,.25,20),C.light,x,2.18,7.1,1,1,1,0,0,0,true);}
   rug(l,2.31,8.35,3.60,2.25,0x829a98);
   sofa(l,1.00,8.35,1.5,Math.PI/2);sofa(l,3.70,8.35,1.5,-Math.PI/2);
   table(l,2.35,8.35,.70,.70,C.wood,.45);
   b(l.g,0x9a4f38,2.24,.519,8.35,.28,.036,.19);b(l.g,C.white,2.24,.543,8.35,.26,.02,.17);
   cyl(l.g,C.white,2.48,.56,8.38,.05,.11);cyl(l.g,C.dark,2.48,.615,8.38,.039,.008);
   plant(l.g,.6,9.15);
   for(let x of [0.12,14.88])b(l.cut,C.trim,x,2.59,7.02,.16,.105,5.90);
   b(l.cut,C.trim,7.50,2.59,9.9,14.84,.105,.15);
   for(let x of [2.91,5.65,11.45]){
    b(l.cut,C.wood,x,1.59,9.902,.63,.49,.06);b(l.cut,C.trim,x,1.59,9.866,.55,.41,.026);b(l.cut,0x90b9c9,x,1.59,9.85,.44,.32,.01);b(l.cut,0x77934d,x,1.52,9.84,.44,.15,.008);
   }

   wall(l,'x',4.05,0,12.35,2.66,[{a:3.9,b:4.87},{a:7.5,b:8.4},{a:10.65,b:11.5}],C.cream);door(l,'x',4.05,3.9,4.87,'KITCHEN',-1,true);door(l,'x',4.05,7.5,8.4,'STAFF',-1,true);door(l,'x',4.05,10.65,11.5,'WC',-1,true);
   wall(l,'z',5.7,0,4.05,2.66);wall(l,'z',9.4,0,4.05,2.66);
   for(let x of [1.0,2.2,3.4,4.6]){block(l,C.metal,x,.49,.45,1.05,.95,.75);b(l.g,C.stone,x,1.01,.45,1.05,.10,.83);}
   table(l,2.75,2.02,1.80,.70,C.stone,.92);
   for(let z of [1.0,2.5])block(l,C.metal,.43,.84,z,.55,1.68,.65);block(l,C.metal,5.1,.94,1.0,.75,1.88,.75);
   table(l,7.35,1.7,1.45,.75);chair(l,7.35,2.55,Math.PI);cupboard(l,8.9,.65);
   block(l,C.white,10.6,.38,.70,.5,.5,.60);ball(l.g,C.white,10.6,.56,.92,.28,.09);block(l,C.white,11.7,.8,1.9,.55,.16,.44);
   // Två rymliga bord i stället för fyra täta; stolar mot bordet och fria utdragszoner.
   for(let z of [6.65,8.55]){const x=10.55;table(l,x,z,.80,1.05,C.wood,.74);b(l.g,C.red,x,.81,z,.72,.025,.97);
    b(l.g,0xe3d3b9,x,.83,z,.70,.015,.22);
    for(let dx of [-.23,.23]){cyl(l.g,C.white,x+dx,.847,z,.13,.025);cyl(l.g,0xd9d3c7,x+dx,.862,z,.09,.009);b(l.g,0xb9b8ad,x+dx,.85,z+.19,.19,.015,.021);b(l.g,0xe3d3b9,x+dx,.85,z-.16,.14,.016,.09);}
    cyl(l.g,0xb46d43,x,.89,z+.28,.062,.12);ball(l.g,C.green,x,.99,z+.28,.08,.10);
    chair(l,x-.75,z,Math.PI/2,C.red);chair(l,x+.75,z,-Math.PI/2,C.red);}
   core(l,0);
 }
 levels.forEach((l,i)=>{dividedSlab(l,l.ceiling,2.68,.09,C.cream,i<2,i<2);dividedSlab(l,l.g,-.06,.16,i===0?0xc6b393:0xb78d60,i>0,true);exterior(l,i);if(i===0)reception(l);else guestFloor(l,i,i===1?3:2);});stairFlight(0);stairFlight(1);
 // Tak kring vindsplanet: branta sluttningar, takkupor, skorsten och taksprång.
 const baseY=HOTEL.levels[2]+2.66,run=5.28,rise=2.25,angle=Math.atan2(rise,run),slant=Math.hypot(run,rise);
 const slate=[0x48545d,0x4e5a62,0x4a5760,0x525d65,0x46525b];
 for(let side of [-1,1]){
  b(roof,C.roof,7.5,baseY+rise/2,5+side*run/2,15.72,.13,slant,side*angle);
  const rows=14,step=run/rows;
  for(let j=0;j<rows;j++){const v=(j+.5)*step,yy=baseY+rise-v*rise/run;
   for(let k=-1;k<Math.ceil(15.7/.56)+1;k++){const a=Math.max(-.36,k*.56+(j%2)*.28+.012),q=Math.min(15.36,(k+1)*.56+(j%2)*.28-.012);if(q-a<.025)continue;
    b(roof,slate[((k+3)*11+j*7+side+1)%5],(a+q)/2,yy+.096,5+side*v,q-a,.035,slant/rows-.012,side*angle,0,0,false);}
  }
  b(roof,C.trim,7.5,baseY-.01,5+side*run,15.84,.20,.14);
  b(roof,C.trim,7.5,baseY+.025,5+side*5.04,15.16,.14,.56,0,0,0,false);
  b(roof,0x3c4142,7.5,baseY-.045,5+side*(run+.12),15.86,.13,.18);
  for(let x=.20;x<15;x+=.66)b(roof,C.wood,x,baseY-.15,5+side*5.10,.105,.23,.48);
 }
 b(roof,0x3c4142,7.5,baseY+rise+.10,5,15.85,.14,.20);
 for(let x of [-.08,15.08]){
  const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(10,0);sh.lineTo(10,.14);sh.lineTo(5,rise);sh.lineTo(0,.14);sh.closePath();const g=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.15,bevelEnabled:false}),mat(C.cream));g.rotation.y=-Math.PI/2;g.position.set(x,baseY-.02,0);roof.add(g);
  for(let side of [-1,1])b(roof,C.trim,x,baseY+rise/2+.015,5+side*run/2,.16,.23,slant,side*angle);
 }
 // Ett tvärställt mittparti ger taket ett tydligt hotelluttryck utan en extra spelbar våning.
 const cg={x:7.5,w:3.72,z0:6.48,z1:10.38,y:baseY+.12,h:1.75};
 // Hela gaveln har samma täta silhuett som takkupans tak.
 const pediment=new THREE.Shape();pediment.moveTo(-cg.w/2,0);pediment.lineTo(cg.w/2,0);pediment.lineTo(0,cg.h);pediment.closePath();
 const ped=new THREE.Mesh(new THREE.ExtrudeGeometry(pediment,{depth:.20,bevelEnabled:false}),mat(C.cream));ped.position.set(cg.x,cg.y,cg.z1-.20);roof.add(ped);
 for(let side of [-1,1]){
  const length=Math.hypot(cg.w/2,cg.h),rot=-side*Math.atan2(cg.h,cg.w/2),x=cg.x+side*cg.w/4,y=cg.y+cg.h/2,z=(cg.z0+cg.z1)/2;
  b(roof,C.roof,x,y,z,length+.20,.14,cg.z1-cg.z0+.25,0,0,rot);
  for(let j=0;j<7;j++)for(let k=0;k<8;k++){const t=(j+.5)/7,p=(k+.5)/8;
   b(roof,slate[(j*7+k*11+side+1)%5],cg.x+side*t*cg.w/2,cg.y+cg.h*(1-t)+.10,cg.z0+p*(cg.z1-cg.z0),length/7-.011,.038,(cg.z1-cg.z0)/8-.01,0,0,rot,false);
  }
  b(roof,C.trim,x,y,cg.z1+.065,length+.16,.17,.13,0,0,rot);
 }
 b(roof,C.roof,cg.x,cg.y+cg.h+.09,(cg.z0+cg.z1)/2,.18,.15,cg.z1-cg.z0+.25);
 b(roof,C.trim,cg.x,cg.y+.10,cg.z1+.035,cg.w,.16,.12);
 b(roof,C.wood,cg.x,cg.y+.65,cg.z1+.028,.59,.63,.09);
 for(let j=0;j<6;j++)b(roof,C.dark,cg.x,cg.y+.41+j*.095,cg.z1+.083,.48,.035,.035);
 for(let x of [1.1,12.9]){b(roof,C.stone,x,baseY+1.5,3.4,.65,1.65,.65);for(let j=0;j<6;j++)b(roof,0xd3c0a3,x,baseY+.89+j*.25,3.4,.69,.045,.69);b(roof,C.stone,x,baseY+2.32,3.4,.82,.16,.81);cyl(roof,C.brick,x-.14,baseY+2.52,3.4,.11,.32);cyl(roof,C.brick,x+.14,baseY+2.52,3.4,.11,.32);}
 // Stuprören sitter mot fasaden och är frikopplade från våningsplanens visningsläge.
 for(let x of [.20,14.80])for(let z of [-.23,10.23]){
  cyl(roof,0x3c4142,x,baseY/2,z,.05,baseY-.09);
  for(let y=1;y<baseY;y+=1.9)b(roof,0x3c4142,x,y,z,.135,.06,.12);
 }
 // Förstukvist och verandarestaurang i samma trä som konceptbilden.
 b(grounds,C.stone,7.5,-.13,5,15.2,.30,10.2);
 b(grounds,C.stone,7.50,.01,11.1,3.10,.23,2.4);b(grounds,C.stone,7.50,-.08,12.55,3.30,.12,.60);
 for(let x of [6.03,8.97,9.55,12.1,14.75])b(grounds,C.wood,x,1.38,12.05,.20,2.75,.20);
 b(grounds,C.roof,12.2,2.91,11.48,5.70,.14,2.36,-.10);
 for(let s of [-1,1])b(grounds,C.roof,7.50+s*.83,3.05,11.40,1.96,.14,2.64,0,0,-s*.43);
 b(grounds,C.wood,7.5,2.52,12.12,2.9,.57,.17);
 const porchGable=new THREE.Shape();porchGable.moveTo(-1.60,0);porchGable.lineTo(1.60,0);porchGable.lineTo(0,.73);porchGable.closePath();
 const pg=new THREE.Mesh(new THREE.ExtrudeGeometry(porchGable,{depth:.14,bevelEnabled:false}),mat(C.wood));pg.position.set(7.5,2.58,12.47);grounds.add(pg);
 for(let side of [-1,1])b(grounds,C.oak,7.5+side*.82,2.96,12.63,1.88,.113,.11,0,0,-side*.43);
 b(grounds,C.dark,7.5,2.60,12.66,2.69,.55,.12);
 sign(grounds,'HOTEL',7.5,2.60,12.73,2.45,.46,0);
 b(grounds,C.wood,12.2,.06,11.2,5.55,.22,2.2);
 // Terrassens sittplatser riktas längs terrassen, inte direkt mot räcket.
 {const x=12.25,z=11.15;b(grounds,C.wood,x,.87,z,.86,.12,.76);b(grounds,C.red,x,.94,z,.78,.04,.68);b(grounds,C.dark,x,.45,z,.12,.77,.12);
 for(let dx of [-.75,.75]){b(grounds,C.wood,x+dx,.44,z,.42,.12,.42);b(grounds,C.wood,x+dx+Math.sign(dx)*.20,.71,z,.09,.47,.45);for(let a of [-1,1])for(let q of [-1,1])b(grounds,C.dark,x+dx+a*.16,.23,z+q*.16,.055,.38,.055);}}
 for(let x=9.6;x<=15;x+=.55)b(grounds,C.wood,x,.56,12.25,.065,.95,.065);b(grounds,C.wood,12.2,1.02,12.25,5.52,.11,.13);
 for(let x of [6.03,8.97,9.55,12.1,14.75]){
  b(grounds,C.stone,x,.18,12.05,.34,.36,.33);b(grounds,C.trim,x,.35,12.05,.29,.10,.29);
  b(grounds,C.oak,x,2.69,12.05,.30,.13,.30);
 }
 for(let x of [9.6,12.15]){b(grounds,C.wood,x+.58,2.52,12.05,1.35,.105,.12,0,0,.57);b(grounds,C.wood,x+.58,.56,12.25,1.20,.065,.09,0,0,.59);b(grounds,C.wood,x+.58,.56,12.25,1.20,.065,.09,0,0,-.59);}
 b(grounds,C.wood,12.2,2.75,12.05,5.7,.20,.21);
 // Slate on veranda roof and porch, same muted shades as the main roof.
 for(let j=0;j<6;j++)for(let k=0;k<11;k++){
  const zz=10.30+(j+.5)*2.36/6,xx=9.35+(k+.5)*5.70/11;
  b(grounds,slate[(j*7+k*11)%5],xx,3.00-Math.sin(-.10)*(zz-11.48),zz,5.70/11-.012,.027,2.36/6-.012,-.10,0,0,false);
 }
 for(let side of [-1,1])for(let row=0;row<5;row++)for(let k=0;k<6;k++){
  const off=(row+.5)*1.70/5,x=7.5+side*off,z=10.08+(k+.5)*2.64/6;
  b(grounds,slate[(row*7+k*11+side+1)%5],x,3.05+(.83-off)*Math.tan(.43)+.085,z,1.70/5/Math.cos(.43)-.012,.025,2.64/6-.012,0,0,-side*.43,false);
 }

 for(let x of [6.03,8.97,10.25,13.4]){
  b(grounds,0x3c4142,x,2.18,12.29,.10,.21,.08);
  b(grounds,0x3c4142,x,2.04,12.33,.24,.04,.20);b(grounds,C.light,x,1.90,12.33,.18,.24,.16);
  b(grounds,0x3c4142,x,1.76,12.33,.23,.045,.20);
  for(let dx of [-.095,.095])for(let dz of [-.085,.085])b(grounds,0x3c4142,x+dx,1.9,12.33+dz,.024,.27,.024);
 }
 // Trappsteg, slitna stenfogar och en tydlig entréskylt.
 for(let x=6.0;x<9.0;x+=.56)b(grounds,0x9e9584,x,.035,12.50,.54,.11,.48);
 b(grounds,C.trim,7.5,2.32,12.73,2.78,.075,.08);b(grounds,C.trim,7.5,2.87,12.73,2.78,.075,.08);

 for(let x of [5.82,9.15]){plant(grounds,x,11.72,.1);}
 for(let x=1;x<6;x+=.65){
  for(let j=0;j<7;j++){const a=j*2.399;ball(grounds,[0x548047,0x6a8a4c,0x77934d][j%3],x+Math.sin(a)*.23,.19+(j%3)*.10,10.45+Math.cos(a)*.16,.17,.23);}
  for(let j=0;j<6;j++)ball(grounds,[0xd3b9db,0xb899c8,0xe1c7d7][j%3],x+Math.sin(j*2.4)*.20,.49+Math.cos(j)*.04,10.45+Math.cos(j*2.4)*.16,.065,.060);
 }
 if(!site){
 const lawn=b(grounds,C.grass,7.5,-.20,5,24,.10,19);b(grounds,0xc3b69e,7.5,-.13,14.45,2.45,.04,4.0);b(grounds,0xa59f8d,7.5,-.13,-2.16,11.8,.05,3.9);
 for(let x of [3,6,9,12])b(grounds,C.white,x,-.09,-2.16,.05,.018,3.6);
 for(let [x,z] of [[-2.2,2.8],[17.1,1.2]]){cyl(grounds,C.wood,x,1.2,z,.17,2.4);for(let i=0;i<7;i++)ball(grounds,C.green,x+Math.sin(i*2.4)*.7,2.6+Math.cos(i)*.45,z+Math.cos(i*2.4)*.65,.92,.91);}
 }
 return {root,levels,roof,grounds,stair,shaft,car,flights,liftDoors,assetParts,toggleDrawer,toggleWardrobe,updateDrawers,setDrawerFocus,setLift,setInteriorLighting,openDoor(d,yes=!d.open){d.open=yes;d.pivot.rotation.y=d.rot+(yes?d.side*Math.PI/2:0);},setView(mode,index=0){let world=mode==='world',exterior=mode==='exterior'||world,walk=mode==='walk',section=mode==='section';grounds.visible=exterior;roof.visible=exterior;vertical.visible=true;flights.forEach((g,i)=>g.visible=mode!=='plan'||i===index||i===index-1);car.visible=mode!=='plan'||Math.abs(car.position.y-HOTEL.levels[index])<.1;levels.forEach((l,i)=>{l.g.visible=exterior||walk||section||i===index;l.cut.visible=exterior||walk;for(let m of l.g.children)if(m.isMesh&&m.position.x>=14.95)m.visible=!section;l.ceiling.visible=walk||(world&&i<2);l.doors.forEach(d=>d.panel.visible=exterior||walk);});}};
}
