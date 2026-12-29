import * as THREE from 'three';
export const HOTEL={w:15,d:10,levels:[0.18,3.04,5.90],core:12.4,roomRows:[[201,202,203],[204,205,206],[301,302],[303,304]]};
const C={cream:0xe5d1ac,brick:0xa45136,brick2:0xb45e41,stone:0x9b9180,trim:0xf0dfbb,wood:0x9b6439,oak:0xbc8a50,dark:0x503320,blue:0x476776,glass:0x7d9ca5,roof:0x434d52,green:0x70834a,grass:0x88aa63,white:0xf4eee1,tile:0xd9d3c7,metal:0x67696a,light:0xffe4ad,red:0xa4533b,purple:0xac91bf};
const boxGeo=new THREE.BoxGeometry(1,1,1),sphereGeo=new THREE.SphereGeometry(1,9,6),cylGeo=new THREE.CylinderGeometry(1,1,1,10);
export function createHotel(parent,{site=false}={}){
 const root=new THREE.Group();root.name='Country Hotel (3 floors)';parent.add(root);
 const levels=HOTEL.levels.map((y,i)=>{const g=new THREE.Group();g.name='Floor '+(i+1);g.position.y=y;root.add(g);let cut=new THREE.Group();cut.name='Upper wall sections';g.add(cut);let ceiling=new THREE.Group();ceiling.name='Ceiling';g.add(ceiling);return {g,cut,ceiling,doors:[],colliders:[],rooms:[]};});
 const roof=new THREE.Group();roof.name='Slate roof and dormers';root.add(roof);
 const vertical=new THREE.Group();vertical.name='Connected stairwell & elevator';root.add(vertical);const flights=[];const liftDoors=[];
 const grounds=new THREE.Group();grounds.name='Terrace and grounds';root.add(grounds);
 const mats=new Map();
 function mat(c,glow=false){let k=c+':'+glow;if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:.8,emissive:glow?new THREE.Color(c).convertSRGBToLinear():0,emissiveIntensity:glow?.42:0}));return mats.get(k);}
 function mesh(g,geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,glow=false){let m=new THREE.Mesh(geo,mat(c,glow));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);g.add(m);return m;}
 const b=(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>mesh(g,boxGeo,c,x,y,z,w,h,d,rx,ry,rz);
 const ball=(g,c,x,y,z,r,h=r)=>mesh(g,sphereGeo,c,x,y,z,r,h,r);
 const cyl=(g,c,x,y,z,r,h)=>mesh(g,cylGeo,c,x,y,z,r,h,r);
 function collider(l,x,z,w,d){l.colliders.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});}
 function slab(l,x,z,w,d,c=C.wood){b(l.g,c,x,-.06,z,w,.16,d);}
 function block(l,c,x,y,z,w,h,d,solid=true){b(l.g,c,x,y,z,w,h,d);if(solid)collider(l,x,z,w,d);}
 const textTex=(s,color='#fff0cc',bg='#334d59')=>{if(typeof document==='undefined'){const tex=new THREE.DataTexture(new Uint8Array([105,120,128,255]),1,1);tex.needsUpdate=true;return tex;}let cn=document.createElement('canvas');cn.width=512;cn.height=128;let ct=cn.getContext('2d');ct.fillStyle=bg;ct.fillRect(0,0,512,128);ct.font='bold 77px Georgia';ct.fillStyle=color;ct.textAlign='center';ct.textBaseline='middle';ct.fillText(s,256,69);let tx=new THREE.CanvasTexture(cn);tx.encoding=THREE.sRGBEncoding;return tx;};
 function sign(g,s,x,y,z,w=.54,h=.15,rotation=0){let m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:textTex(s),side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rotation;g.add(m);}
 function segment(l,axis,fixed,a,q,y0,y1,color,solid=false){let w=q-a,h=y1-y0;if(w<.001||h<.001)return;let parts=y0<1.04&&y1>1.04?[[y0,1.04],[1.04,y1]]:[[y0,y1]];for(let [lo,hi] of parts){let g=lo>=1.04?l.cut:l.g;if(axis==='x')b(g,color,(a+q)/2,(lo+hi)/2,fixed,w,hi-lo,.14);else b(g,color,fixed,(lo+hi)/2,(a+q)/2,.14,hi-lo,w);}if(solid){if(axis==='x')collider(l,(a+q)/2,fixed,w,.14);else collider(l,fixed,(a+q)/2,.14,w);}}
 // Skapa verkliga öppningar, inte påmålade dörrar.
 function wall(l,axis,fixed,a,q,height=2.66,open=[],color=C.cream){const cuts=[0,height,...open.flatMap(o=>[o.lo||0,Math.min(height,o.hi||2.08)])].filter(v=>v>=0&&v<=height);const ys=[...new Set(cuts)].sort((a,b)=>a-b);
  for(let i=0;i<ys.length-1;i++){let lo=ys[i],hi=ys[i+1],holes=open.filter(o=>(o.lo||0)<hi-.0001&&(o.hi||2.08)>lo+.0001).sort((a,b)=>a.a-b.a),p=a;for(let o of holes){segment(l,axis,fixed,p,Math.max(p,o.a),lo,hi,color,lo===0);p=Math.max(p,o.b);}segment(l,axis,fixed,p,q,lo,hi,color,lo===0);}
  // Sockellist under intakta väggdelar.
  let p=a;for(let o of open.filter(o=>!o.lo).sort((a,b)=>a.a-b.a)){if(o.a>p){if(axis==='x')b(l.g,C.wood,(p+o.a)/2,.10,fixed,o.a-p,.16,.18);else b(l.g,C.wood,fixed,.10,(p+o.a)/2,.18,.16,o.a-p);}p=o.b;}if(q>p){if(axis==='x')b(l.g,C.wood,(p+q)/2,.10,fixed,q-p,.16,.18);else b(l.g,C.wood,fixed,.10,(p+q)/2,.18,.16,q-p);}
 }
 function door(l,axis,fixed,a,q,label,side=1,alwaysOpen=false){
  const len=q-a,rot=axis==='x'?0:Math.PI/2,px=axis==='x'?a:fixed,pz=axis==='x'?fixed:a;
  // Pivot vid gångjärnet. Dörrar är öppningsbara i promenadvyn.
  let pivot=new THREE.Group();pivot.position.set(px,0,pz);pivot.rotation.y=rot*(axis==='z'?-1:1);l.g.add(pivot);
  let frameW=.09;for(let p of [a,q]){if(axis==='x')b(l.g,C.trim,p,1.08,fixed,.09,2.16,.22);else b(l.g,C.trim,fixed,1.08,p,.22,2.16,.09);}
  if(axis==='x')b(l.g,C.trim,(a+q)/2,2.12,fixed,len+.14,.12,.22);else b(l.g,C.trim,fixed,2.12,(a+q)/2,.22,.12,len+.14);
  let panel=new THREE.Group();pivot.add(panel);b(panel,C.blue,len/2,1.02,0,len-.08,2.02,.08);b(panel,C.dark,len/2,.72,.045,len*.63,.68,.018);b(panel,C.blue,len/2,.72,.062,len*.54,.58,.02);
  ball(panel,0xc9a05d,len-.13,1.04,.08,.05);
  if(label)sign(l.cut,label,axis==='x'?(a+q)/2:fixed+.1,2.26,axis==='x'?fixed+side*.095:(a+q)/2,.55,.16,axis==='x'?(side>0?0:Math.PI):Math.PI/2);
  let d={pivot,panel,axis,fixed,a,q,x:axis==='x'?(a+q)/2:fixed,z:axis==='x'?fixed:(a+q)/2,rot:pivot.rotation.y,side,open:alwaysOpen,label:label||'Door'};l.doors.push(d);if(alwaysOpen)pivot.rotation.y+=side*Math.PI/2;return d;
 }
 function window(l,axis,fixed,a,q,lo,hi,exteriorSign=1){let u=(a+q)/2,w=q-a,h=hi-lo;
  const place=(c,U,Y,W,H,D,off=0)=>axis==='x'?b(l.cut,c,U,Y,fixed+off,W,H,D):b(l.cut,c,fixed+off,Y,U,D,H,W);
  place(C.glass,u,(lo+hi)/2,w-.04,h-.04,.035);for(let t of [a,q,u])place(C.trim,t,(lo+hi)/2,.085,h+.12,.13);
  for(let t of [lo,hi,(lo+hi)/2])place(C.trim,u,t,w+.14,.08,.13);
  place(C.trim,u,lo-.07,w+.22,.10,.26,exteriorSign*.08);
  if(axis==='x'){for(let t of [a-.20,q+.20])place(C.blue,t,(lo+hi)/2,.28,h+.06,.06,exteriorSign*.11);}
 }
 function rug(l,x,z,w,d,c=C.blue){b(l.g,c,x,.035,z,w,.025,d);b(l.g,0xcbb38b,x,.052,z,w-.12,.012,d-.12);b(l.g,c,x,.063,z,w-.20,.012,d-.20);}
 function table(l,x,z,w,d,c=C.wood,h=.74){block(l,c,x,h,z,w,.10,d);for(let dx of [-1,1])for(let dz of [-1,1])b(l.g,C.dark,x+dx*(w/2-.11),h/2,z+dz*(d/2-.11),.09,h,.09);}
 function chair(l,x,z,ry=0,c=C.blue){let g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;l.g.add(g);b(g,C.wood,0,.42,0,.48,.12,.48);b(g,c,0,.50,0,.47,.12,.45);b(g,C.wood,0,.78,-.20,.49,.53,.10);b(g,c,0,.79,-.14,.42,.37,.09);for(let a of [-1,1])for(let d of [-1,1])b(g,C.dark,a*.18,.20,d*.17,.07,.40,.07);collider(l,x,z,.45,.45);}
 function lamp(l,x,z,y=.82){cyl(l.g,C.dark,x,y+.05,z,.11,.08);cyl(l.g,0xb58a48,x,y+.18,z,.025,.27);mesh(l.g,new THREE.CylinderGeometry(.13,.21,.23,10),C.light,x,y+.37,z,1,1,1,0,0,0,true);}
 function bed(l,x,z,wide=1.5,reverse=false,cover=C.blue){let g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=reverse?Math.PI:0;l.g.add(g);b(g,C.dark,0,.23,0,wide,.35,1.92);b(g,C.wood,0,.61,-.95,wide+.09,1.08,.12);b(g,C.white,0,.49,0,wide-.05,.24,1.86);b(g,cover,0,.63,.36,wide-.05,.11,1.13);b(g,0xe3d3b9,0,.69,-.21,wide-.08,.04,.18);let n=wide>1.2?2:1;for(let i=0;i<n;i++)b(g,C.white,(i-(n-1)/2)*.60,.70,-.65,.55,.14,.40,0,0,.02);collider(l,x,z,wide,1.92);}
 function cupboard(l,x,z,w=.62,depth=.46){block(l,C.wood,x,.95,z,w,1.9,depth);b(l.cut,C.dark,x,1.0,z+depth/2,w-.12,1.74,.025);b(l.cut,C.oak,x,1.0,z+depth/2+.02,w-.17,1.68,.025);ball(l.g,0xc9a05d,x+w*.29,.94,z+depth/2+.05,.035);}
 function sofa(l,x,z,w=1.7,rot=0,c=C.blue){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;l.g.add(g);b(g,C.dark,0,.16,0,w,.22,.65);b(g,c,0,.36,0,w-.12,.31,.67);b(g,c,0,.65,-.27,w,.65,.16);for(let t of [-1,1])b(g,c,t*(w/2-.11),.57,0,.22,.40,.72);collider(l,x,z,rot? .75:w,rot?w:.75);}
 function plant(g,x,z,y=0){cyl(g,0xb46d43,x,y+.18,z,.18,.35);for(let j=0;j<5;j++)ball(g,C.green,x+Math.sin(j*2.7)*.15,y+.43+Math.cos(j)*.08,z+Math.cos(j*2.7)*.15,.18,.23);}
 function bathroom(l,x0,x1,z0,z1,front){const za=front?z1:z0,doorA=x0+.15,doorB=x0+.85;wall(l,'x',za,x0,x1,2.35,[{a:doorA,b:doorB}],C.tile);door(l,'x',za,doorA,doorB,'',front?1:-1,true);wall(l,'z',x1,z0,z1,2.35,[],C.tile);
  slab(l,(x0+x1)/2,(z0+z1)/2,x1-x0-.08,z1-z0-.08,C.tile);const zz=(z0+z1)/2;
  b(l.g,C.white,x0+.37,.37,front?z0+.32:z1-.32,.38,.42,.48);ball(l.g,C.white,x0+.37,.52,front?z0+.47:z1-.47,.25,.11);
  b(l.g,C.white,x1-.25,.75,zz,.42,.18,.38);b(l.g,C.metal,x1-.25,.90,zz,.07,.12,.05);
  b(l.g,0xacc3c4,x1-.22,.18,front?z0+.23:z1-.23,.48,.10,.44);b(l.cut,C.glass,x1-.50,1.06,front?z0+.14:z1-.14,.035,1.65,.38);}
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
  flights.push(g);
 }
 const car=new THREE.Group();car.name='Moving elevator car';vertical.add(car);car.position.set(13.66,HOTEL.levels[0],1.15);
 b(car,C.stone,0,-.045,0,1.94,.09,1.74);
 b(car,C.wood,0,1.10,-.86,1.94,2.20,.10);for(let x of [-.94,.94]) b(car,C.wood,x,1.10,0,.10,2.20,1.74);
 b(car,C.cream,0,2.18,0,1.94,.08,1.74);
 b(car,C.dark,0,1.12,-.79,1.0,.07,.08);
 b(car,C.light,0,2.12,-.35,.70,.04,.45);
 b(car,C.metal,.87,1.30,.54,.07,.45,.26);for(let j=0;j<3;j++){b(car,C.dark,.82,1.18+j*.12,.54,.025,.075,.09);b(car,C.light,.80,1.18+j*.12,.54,.016,.04,.05);}
 const carA=b(car,C.metal,-.35,1.08,.87,.72,2.16,.07),carB=b(car,C.metal,.35,1.08,.87,.72,2.16,.07);
 carA.userData.dynamic=carB.userData.dynamic=true;
 function setLift(y,openFloor=-1,amount=0){
  car.position.y=y;carA.position.x=-.35-.68*amount;carB.position.x=.35+.68*amount;
  liftDoors.forEach((v,i)=>{let o=i===openFloor?amount:0;v.a.position.x=13.31-.68*o;v.q.position.x=14.01+.68*o;});
 }
 function exterior(l,i){const h=i===2?2.45:2.66,color=i===0?C.brick:C.cream;let front=[],back=[];
  if(i===0){front=[{a:6.40,b:8.60,lo:0,hi:2.23},{a:1.00,b:2.35,lo:.65,hi:2.18},{a:3.65,b:5.0,lo:.65,hi:2.18},{a:9.55,b:10.9,lo:.65,hi:2.18},{a:12.0,b:13.6,lo:.65,hi:2.18}];back=[1.0,4.2,7.1,10.1].map(a=>({a,b:a+1.3,lo:.9,hi:2.18}));}
  else {let n=i===1?3:2,span=12.35/n;for(let k=0;k<n;k++){let a=k*span+span/2-.56;front.push({a,b:a+1.12,lo:.83,hi:2.06});back.push({a,b:a+1.12,lo:.83,hi:2.06});}}
  wall(l,'x',10,0,15,h,front,color);wall(l,'x',0,0,15,h,back,color);
  const win=[{a:2.1,b:3.3,lo:.86,hi:2.06},{a:6.7,b:7.9,lo:.86,hi:2.06}];for(let x of [0,15]){wall(l,'z',x,0,10,h,win,color);for(let o of win)window(l,'z',x,o.a,o.b,o.lo,o.hi,x===0?-1:1);}
  for(let o of front){if(o.lo)window(l,'x',10,o.a,o.b,o.lo,o.hi,1);else{door(l,'x',10,o.a,o.b,'',1,true);}}
  for(let o of back)window(l,'x',0,o.a,o.b,o.lo,o.hi,-1);
  if(i===0){for(let [z,opens,off] of [[10,front,.079],[0,back,-.079]]) for(let y=.20;y<2.66;y+=.25){let p=0;const hs=opens.filter(o=>y>=o.lo&&y<=o.hi).sort((a,b)=>a.a-b.a);for(let o of [...hs,{a:15,b:15}]){if(o.a>p){b(y>1.04?l.cut:l.g,0x85513c,(p+o.a)/2,y,z+off,o.a-p,.014,.010);for(let x=p+.38+(Math.round(y*4)%2)*.22;x<o.a-.08;x+=.48)b(y>1.04?l.cut:l.g,0x85513c,x,y-.10,z+off,.012,.20,.01);}p=o.b;}}}

  // Våningsband, stenhörn och blomlådor.
  b(l.g,C.stone,7.5,-.05,10.06,15.2,.22,.21);b(l.g,C.stone,7.5,-.05,-.06,15.2,.22,.21);
  for(let x of [0,15])for(let z of [0,10])for(let j=0;j<(i===2?2:6);j++)b(l.g,C.stone,x,j*.43+.20,z,.24,.31,.24);
  if(i>0)for(let o of front){const x=(o.a+o.b)/2;b(l.cut,C.wood,x,.67,10.21,1.14,.25,.38);for(let j=0;j<5;j++){ball(l.cut,C.green,x-.43+j*.215,.86,10.22,.16);ball(l.cut,C.purple,x-.43+j*.215,.98,10.23,.11);}}
 }
 function guestFloor(l,i,n){const span=12.35/n;wall(l,'x',4.03,0,12.35,2.66,Array.from({length:n},(_,k)=>({a:k*span+span-.98,b:k*span+span-.14})),C.cream);
 wall(l,'x',5.97,0,12.35,2.66,Array.from({length:n},(_,k)=>({a:k*span+span-.98,b:k*span+span-.14})),C.cream);rug(l,6.18,5,12,.94);for(let row=0;row<2;row++)for(let k=0;k<n;k++){
   let x0=k*span,x1=(k+1)*span,front=row===1,z0=front?5.97:0,z1=front?10:4.03,nr=(i===1?200:300)+row*n+k+1;
   if(k>0)wall(l,'z',x0,z0,z1,2.66,[],C.cream);
   door(l,'x',front?5.97:4.03,x1-.98,x1-.14,String(nr),front?-1:1,false);
   const bathroomDepth=1.48,bathWidth=1.4;
   if(front)bathroom(l,x0+.12,x0+bathWidth,6.05,6.05+bathroomDepth,true);else bathroom(l,x0+.12,x0+bathWidth,4.03-bathroomDepth,3.95,false);
   let zz=front?8.68:1.35,xc=x0+span*.43,cv=[C.blue,0xa99874,0xa68b7c,C.green][(nr+i)%4];
   let winX=x0+span/2, zc=front?9.83:.17;
   for(let dx of [-.72,.72]){b(l.cut,C.blue,winX+dx,1.56,zc,.29,1.47,.065);b(l.cut,C.blue,winX+dx*.92,1.52,zc+.025,.07,1.39,.075);}
   b(l.cut,C.wood,winX,2.32,zc,1.86,.06,.10);
   const artX=x0+span*.72, artZ=front?9.81:.19;
   b(l.cut,C.wood,artX,1.67,artZ,.48,.36,.065);b(l.cut,0xaac09b,artX,1.67,artZ+(front?-.04:.04),.40,.28,.015);

   if(i===1&&k===1){bed(l,xc-.55,zz,.78,!front,cv);bed(l,xc+.55,zz,.78,!front,cv);}else bed(l,xc,zz,i===2?1.67:1.37,!front,cv);
   rug(l,x0+span*.62,front?7.68:2.33,Math.min(1.55,span*.36),.66);
   table(l,Math.min(x1-.42,xc+1.20),front?9.32:.67,.42,.40,C.wood,.58);lamp(l,Math.min(x1-.42,xc+1.20),front?9.32:.67,.65);
   cupboard(l,x0+1.86,front?6.58:3.46,.65,.48);
   if(i===2){sofa(l,x1-1.10,front?8.15:1.89,1.35,Math.PI/2,cv);table(l,x1-2.0,front?8.2:1.80,.58,.62,C.wood,.40);}else if(k===2){chair(l,x1-.69,front?8.15:1.86,Math.PI/2,cv);}
   l.rooms.push({id:nr,position:[x1-.54,front?6.75:3.22],door:l.doors.find(d=>d.label===String(nr))});
 }
 for(let x of [1.1,5.1,9.3])plant(l.g,x,4.34);
 core(l,i);
 }
 function reception(l){rug(l,7.5,7.1,2.0,4.6);block(l,C.wood,2.7,.50,6.05,3.5,.95,.70);b(l.g,C.oak,2.7,1.02,6.05,3.65,.14,.85);sign(l.cut,'RECEPTION',2.7,1.70,5.63,1.7,.30);
   for(let x of [1.4,3.2]){sofa(l,x,8.35,1.5,Math.PI/2);};table(l,2.35,8.35,.70,.70,C.wood,.45);plant(l.g,.6,9.15);
   wall(l,'x',4.05,0,12.35,2.66,[{a:3.9,b:4.87},{a:7.5,b:8.4},{a:10.65,b:11.5}],C.cream);door(l,'x',4.05,3.9,4.87,'KITCHEN',-1,true);door(l,'x',4.05,7.5,8.4,'STAFF',-1,true);door(l,'x',4.05,10.65,11.5,'WC',-1,true);
   wall(l,'z',5.7,0,4.05,2.66);wall(l,'z',9.4,0,4.05,2.66);
   for(let x of [1.0,2.2,3.4,4.6]){block(l,C.metal,x,.49,.45,1.05,.95,.75);b(l.g,C.stone,x,1.01,.45,1.05,.10,.83);}
   for(let x of [1.2,3.3]){table(l,x,2.02,1.20,.78,C.stone,.92);}
   for(let z of [1.0,2.5])block(l,C.metal,.43,.84,z,.55,1.68,.65);block(l,C.metal,5.1,.94,1.0,.75,1.88,.75);
   table(l,7.35,1.7,1.45,.75);chair(l,7.35,2.55,Math.PI);cupboard(l,8.9,.65);
   block(l,C.white,10.6,.38,.70,.5,.5,.60);ball(l.g,C.white,10.6,.56,.92,.28,.09);block(l,C.white,11.7,.8,1.9,.55,.16,.44);
   for(let x of [9.5,11.3])for(let z of [6.9,9.0]){table(l,x,z,1.30,.72,C.wood,.74);b(l.g,C.red,x,.81,z,1.18,.025,.64);chair(l,x,z-.72,0,C.red);chair(l,x,z+.72,Math.PI,C.red);}
   core(l,0);
 }
 levels.forEach((l,i)=>{dividedSlab(l,l.ceiling,2.68,.09,C.cream,i<2,i<2);dividedSlab(l,l.g,-.06,.16,i===0?0xc6b393:C.wood,i>0,true);for(let x=.25;x<12.35;x+=.31)b(l.g,0x8e613b,x,.026,5,.008,.006,9.95);exterior(l,i);if(i===0)reception(l);else guestFloor(l,i,i===1?3:2);});stairFlight(0);stairFlight(1);
 // Tak kring vindsplanet: branta sluttningar, takkupor, skorsten och taksprång.
 const baseY=HOTEL.levels[2]+1.10,run=5.28,rise=2.38,angle=Math.atan2(rise,run);
 for(let s of [-1,1]){b(roof,C.roof,7.5,baseY+rise/2,5+s*run/2,15.64,.15,Math.hypot(run,rise),s*angle);for(let j=0;j<17;j++)b(roof,0x596268,.03+j*.93,baseY+rise/2+.087,5+s*run/2,.025,.025,Math.hypot(run,rise),s*angle);}
 for(let x of [0,15]){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(10,0);sh.lineTo(5,rise);sh.closePath();const g=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.15,bevelEnabled:false}),mat(C.cream));g.rotation.y=-Math.PI/2;g.position.set(x,baseY,0);roof.add(g);}
 for(let x of [3.1,9.3]){b(roof,C.cream,x,baseY+.65,9.32,1.40,1.27,1.15);b(roof,C.roof,x-.28,baseY+1.35,9.38,.83,.11,1.48,0,0,.50);b(roof,C.roof,x+.28,baseY+1.35,9.38,.83,.11,1.48,0,0,-.50);b(roof,C.glass,x,baseY+.63,9.94,.76,.76,.05);for(let dx of [-.42,0,.42])b(roof,C.trim,x+dx,baseY+.63,9.99,.045,.84,.05);b(roof,C.trim,x,baseY+.63,10,.88,.05,.05);}
 for(let x of [1.1,12.9]){b(roof,C.stone,x,baseY+1.5,3.4,.65,1.65,.65);b(roof,C.stone,x,baseY+2.32,3.4,.82,.16,.81);cyl(roof,C.brick,x-.14,baseY+2.52,3.4,.11,.32);cyl(roof,C.brick,x+.14,baseY+2.52,3.4,.11,.32);}
 // Förstukvist och verandarestaurang i samma trä som konceptbilden.
 b(grounds,C.stone,7.5,-.13,5,15.2,.30,10.2);
 b(grounds,C.stone,7.50,.01,11.1,3.10,.23,2.4);b(grounds,C.stone,7.50,-.08,12.55,3.30,.12,.60);
 for(let x of [6.03,8.97,9.55,12.1,14.75])b(grounds,C.wood,x,1.38,12.05,.20,2.75,.20);
 b(grounds,C.roof,12.2,2.91,11.25,5.70,.14,2.8,-.10);
 for(let s of [-1,1])b(grounds,C.roof,7.50+s*.83,3.05,11.0,1.96,.14,3.3,0,0,-s*.43);
 b(grounds,C.wood,7.5,2.55,12.12,2.9,.57,.17);sign(grounds,'HOTEL',7.5,2.66,12.22,2.45,.50,0);
 b(grounds,C.wood,12.2,.06,11.2,5.55,.22,2.2);
 for(let x of [10.2,12.3,14.0]){b(grounds,C.wood,x,.87,11.42,1.04,.12,.68);b(grounds,C.red,x,.94,11.42,.96,.04,.60);b(grounds,C.dark,x,.45,11.42,.12,.77,.12);for(let z of [10.86,11.91]){b(grounds,C.wood,x,.44,z,.42,.12,.42);b(grounds,C.wood,x,.71,z+(z>11.4?.20:-.20),.45,.47,.09);}}
 for(let x=9.6;x<=15;x+=.55)b(grounds,C.wood,x,.56,12.25,.065,.95,.065);b(grounds,C.wood,12.2,1.02,12.25,5.52,.11,.13);
 for(let x of [5.82,9.15]){plant(grounds,x,11.72,.1);}
 for(let x=1;x<6;x+=.65){ball(grounds,C.green,x,.25,10.45,.34,.30);if(Math.round(x*2)%2)ball(grounds,C.purple,x,.51,10.49,.14);}
 if(!site){
 const lawn=b(grounds,C.grass,7.5,-.20,5,24,.10,19);b(grounds,0xc3b69e,7.5,-.13,14.45,2.45,.04,4.0);b(grounds,0xa59f8d,7.5,-.13,-2.16,11.8,.05,3.9);
 for(let x of [3,6,9,12])b(grounds,C.white,x,-.09,-2.16,.05,.018,3.6);
 for(let [x,z] of [[-2.2,2.8],[17.1,1.2]]){cyl(grounds,C.wood,x,1.2,z,.17,2.4);for(let i=0;i<7;i++)ball(grounds,C.green,x+Math.sin(i*2.4)*.7,2.6+Math.cos(i)*.45,z+Math.cos(i*2.4)*.65,.92,.91);}
 }
 return {root,levels,roof,grounds,stair,shaft,car,flights,liftDoors,setLift,openDoor(d,yes=!d.open){d.open=yes;d.pivot.rotation.y=d.rot+(yes?d.side*Math.PI/2:0);},setView(mode,index=0){let world=mode==='world',exterior=mode==='exterior'||world,walk=mode==='walk',section=mode==='section';grounds.visible=exterior;roof.visible=exterior;vertical.visible=true;flights.forEach((g,i)=>g.visible=mode!=='plan'||i===index||i===index-1);car.visible=mode!=='plan'||Math.abs(car.position.y-HOTEL.levels[index])<.1;levels.forEach((l,i)=>{l.g.visible=exterior||walk||section||i===index;l.cut.visible=exterior?i!==2:walk;for(let m of l.g.children)if(m.isMesh&&m.position.x>=14.95)m.visible=!section;l.ceiling.visible=walk||(world&&i<2);l.doors.forEach(d=>d.panel.visible=exterior||walk);});}};
}
