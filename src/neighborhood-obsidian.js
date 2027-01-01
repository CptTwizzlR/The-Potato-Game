import * as THREE from 'three';
import {hotelBox,hotelTexture} from './neighborhood-hotel-finish.js';
import {OBSIDIAN_STAIR,OBSIDIAN_LIFT} from './neighborhood-layout.js';

// Fiktiv forskningsmiljö. Maskiner, robotarmar och experiment är dekorativa.
export const OBSIDIAN={w:22,d:19,h:7.45,story:3.40,ground:.10,doorX:8.15,sign:-1,wall:.20};
const C={graphite:0x26373e,frame:0x17262e,panel:0xe1e6e3,steel:0x788e96,floor:0x9ca9aa,deep:0x374c55,cyan:0x55e8e7,orange:0xf5a04d,white:0xe6fcfa,red:0xe66a53,green:0x7bbda1,seat:0x4e6870,plant:0x659274};
const materials=new Map(),paint=c=>new THREE.Color(c).convertSRGBToLinear(),R=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
const glass=new THREE.MeshStandardMaterial({color:0xb6ebf0,transparent:true,opacity:.22,roughness:.13,metalness:.1,depthWrite:false,side:THREE.DoubleSide});
function mat(c,k='metal'){let key=c+'|'+k;if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color:paint(c),roughness:k==='metal'?.40:.76,metalness:k==='metal'?.42:0,map:k==='stone'||k==='fabric'?hotelTexture(k):null,emissive:k==='light'?paint(c):0,emissiveIntensity:k==='light'?1.0:0}));return materials.get(key);}
function group(g,name,x=0,y=0,z=0){const a=new THREE.Group();a.name=name;a.position.set(x,y,z);g.add(a);return a;}
function mesh(g,geo,m,x,y,z,name){const a=new THREE.Mesh(geo,m);a.name=name;a.position.set(x,y,z);a.castShadow=!m.transparent;a.receiveShadow=true;g.add(a);return a;}
function box(g,c,x,y,z,w,h,d,k='metal',name='',bevel=true){if(Math.min(w,h,d)<=.001)return;return mesh(g,hotelBox(w,h,d,bevel),typeof c==='number'?mat(c,k):c,x,y,z,name);}
function cyl(g,c,x,y,z,r,h,k='metal',name=''){return mesh(g,new THREE.CylinderGeometry(r,r,h,24),mat(c,k),x,y,z,name);}
function sphere(g,c,x,y,z,r,k='metal',name=''){return mesh(g,new THREE.SphereGeometry(r,16,12),mat(c,k),x,y,z,name);}
function beam(g,c,a,b,t=.07,k='metal'){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),M=A.clone().add(B).multiplyScalar(.5);const v=box(g,c,M.x,M.y,M.z,t,A.distanceTo(B),t,k,'Support',false);v.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());return v;}
function label(g,title,sub,x,y,z,w,h,turn=0,accent='#58e3dd'){
 const a=group(g,title+' sign',x,y,z);a.rotation.y=turn;box(a,C.frame,0,0,0,w+.06,h+.06,.045,'metal','Sign frame');
 if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#192a30';ctx.fillRect(0,0,768,256);ctx.fillStyle=accent;ctx.fillRect(12,10,7,236);ctx.fillStyle='#ecf7f4';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=title.length<5?'bold 110px Arial':'bold 54px Arial';ctx.fillText(title,384,sub?91:128,700);if(sub){ctx.fillStyle=accent;ctx.font='29px Arial';ctx.fillText(sub,384,182,695);}const t=new THREE.CanvasTexture(canvas);t.encoding=THREE.sRGBEncoding;mesh(a,new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.64,emissive:0x192a30,emissiveIntensity:.3}),0,0,.03,'Lettering');}
 return a;
}
const rects=(x0,x1,z0,z1,holes)=>{let cells=[R(x0,x1,z0,z1)];for(const h of holes){cells=cells.flatMap(r=>{const a=Math.max(r.x0,h.x0),b=Math.min(r.x1,h.x1),c=Math.max(r.z0,h.z0),d=Math.min(r.z1,h.z1);if(a>=b||c>=d)return [r];return [R(r.x0,a,r.z0,r.z1),R(b,r.x1,r.z0,r.z1),R(a,b,r.z0,c),R(a,b,d,r.z1)].filter(q=>q.x1-q.x0>.005&&q.z1-q.z0>.005);});}return cells;};
export function createObsidian(parent){
 const s=OBSIDIAN,S=OBSIDIAN_STAIR,L=OBSIDIAN_LIFT,Y=s.ground,H=s.story,root=group(parent,'Obsidian Applied Science');
 const basementCeiling=group(root,'Basement perimeter ceiling',0,Y-H,0);
 const facade=group(root,'Exterior steel armor-like cladding'),roof=group(root,'Roof'),stairs=group(root,'Physical stairs'),shaft=group(root,'Elevator'),levels=[],colliders=[],doors=[],rooms=[],dyn={},flights={};
 for(const f of [-1,0,1]){let g=group(root,f<0?'B1 Experimental basement':f===0?'G Security and Robotics':'01 Engineering and gallery',0,Y+f*H,0);colliders[f]=[];levels[f]={g,colliders:colliders[f],doors:[],walls:[],rooms:[]};dyn[f]=group(root,'Doors level '+f,0,Y+f*H,0);}
 const model={root,s,S,L,minFloor:-1,ground:Y,levels,colliders,doors,rooms,regions:[R(1.5,20.5,2.5,16.5)],tour:false,
 insideAt(x,z,f){if(f<0)return x>.13&&x<21.87&&z>.13&&z<18.87;return x>1.63&&x<20.37&&z>2.63&&z<16.37&&(f!==1||z<9.1||x>15.8);},
 bounds:{minX:0,maxX:22,minZ:0,maxZ:19},
 setView(v){roof.visible=!['ground','upper','basement','interior'].includes(v);facade.visible=!['ground','upper','basement'].includes(v);for(const f of [-1,0,1]){const show=v==='ground'?f===0:v==='upper'?f===1:v==='basement'?f===-1:true;levels[f].g.visible=show;dyn[f].visible=show;}stairs.visible=!['ground','upper','basement'].includes(v);shaft.visible=stairs.visible;basementCeiling.visible=v!=='basement';},
 accessAction(f,x,z,aim){if(f!==0||model.tour||x<9.07||x>10.38||z<2.8||z>4.35)return null;if(aim&&Number.isFinite(aim.yaw)&&-Math.sin(aim.yaw)<.35)return null;return {label:'Guard reception',prompt:'E request guided tour',access:true,open:false};},
 grantAccess(){model.tour=true;for(const d of doors)if(d.restricted){for(const l of d.statusLights)l.material=mat(C.green,'light');}},
 canOpen(d){return !d.restricted||model.tour;},
 toggleDoor(d){if(!d.open&&!model.canOpen(d))return;if(!d.open&&['Security checkpoint','Research access'].includes(d.label)){const other=doors.find(a=>a!==d&&a.open&&['Security checkpoint','Research access'].includes(a.label));if(other)model.toggleDoor(other);}
 d.open=!d.open;if(d.restricted){d.pivot.position.y=d.open?2.16:0;d.pivot.scale.y=d.open?.055:1;}else d.pivot.rotation.y=d.open?d.angle:0;}
 };
 function obs(f,x,z,w,d,wall=false){const a=R(x-w/2,x+w/2,z-d/2,z+d/2);colliders[f].push(a);if(wall)levels[f].walls.push(a);return a;}
 function span(g,axis,f,a,b,y,h,c,depth=.20,name='Wall'){if(b-a<.004||h<.004)return;return axis==='x'?box(g,c,(a+b)/2,y,f,b-a,h,depth,'metal',name,false):box(g,c,f,y,(a+b)/2,depth,h,b-a,'metal',name,false);}
 const O=(a,b,name,restricted=false)=>({a,b,name,restricted}),V=(a,b,lo=.85,hi=2.75)=>({a,b,glass:true,lo,hi});
 function wall(f,axis,c,a,b,holes=[],height=H-.16,ext=false){const g=ext?facade:levels[f].g,base=ext?Y+f*H:0;let start=a;const th=.20;
 function seg(p,q,lo,hi,solid){if(q-p<=.004||hi-lo<=.004)return;span(g,axis,c,p,q,base+(lo+hi)/2,hi-lo,ext?C.graphite:f<0?C.deep:C.panel,th,ext?'Exterior wall':'Wall panel');if(solid){const x=axis==='x'?(p+q)/2:c,z=axis==='x'?c:(p+q)/2;obs(f,x,z,axis==='x'?q-p:th,axis==='x'?th:q-p,true);span(g,axis,c,p,q,base+.075,.13,C.frame,th+.018,'Skirting');if(ext){for(let t=p+.8;t<q-.08;t+=.85)span(g,axis,c,t-.014,t+.014,base+(lo+hi)/2,hi-lo,C.frame,th+.025,'Panel seam');}}}
 for(const h of holes.concat([{a:b,b:b}])){seg(start,h.a,0,height,true);if(h.b>h.a){const lo=h.glass?h.lo:0,hi=h.glass?h.hi:2.26;seg(h.a,h.b,0,lo,false);seg(h.a,h.b,hi,height,false);
 if(h.glass){const x=axis==='x'?(h.a+h.b)/2:c,z=axis==='x'?c:(h.a+h.b)/2;obs(f,x,z,axis==='x'?h.b-h.a:th,axis==='x'?th:h.b-h.a,true);span(g,axis,c,h.a,h.b,base+(lo+hi)/2,hi-lo,glass,.035,'Real glazing');for(const y of [lo,hi])span(g,axis,c,h.a-.03,h.b+.03,base+y,.074,C.frame,.25,'Window frame');for(let i=0;i<=Math.ceil((h.b-h.a)/1.15);i++){const u=h.a+(h.b-h.a)*i/Math.ceil((h.b-h.a)/1.15);span(g,axis,c,u-.035,u+.035,base+(lo+hi)/2,hi-lo,C.frame,.15,'Mullion');}}
 else{const x=axis==='x'?h.a:c,z=axis==='x'?c:h.a,w=h.b-h.a,outer=group(dyn[f],h.name,x,0,z);outer.rotation.y=axis==='x'?0:-Math.PI/2;const pivot=group(outer,'Door panel');
 box(pivot,h.restricted||h.name==='Entrance'?C.graphite:C.steel,w/2,1.13,0,w-.035,2.26,h.name==='Entrance'?.13:.085,'metal','Door panel');box(pivot,C.frame,w/2,1.12,-.052,w-.13,1.94,.035,'metal','Inset face');if(h.restricted){for(const zz of [-.077,.077])box(pivot,C.orange,w/2,1.68,zz,w-.25,.07,.018,'light','Restricted accent');}
 else for(const zz of [-.075,.075])box(pivot,C.steel,w-.16,1.04,zz,.21,.045,.045,'metal','Handle');
 const door={axis,fixed:c,a:h.a,q:h.b,x:axis==='x'?(h.a+h.b)/2:c,z:axis==='x'?c:(h.a+h.b)/2,floor:f,label:h.name,pivot,angle:h.angle??Math.PI*.48,slide:h.restricted?2.4:0,open:false,restricted:h.restricted};
 if(h.restricted){const lamps=[-.13,.13].map(z=>box(outer,C.red,w/2,2.45,z,.35,.075,.065,'light','Access status'));door.status=lamps[0];door.statusLights=lamps;lamps.forEach(m=>m.userData.dynamic=true);}doors.push(door);levels[f].doors.push(door);
 for(const u of [h.a-.045,h.b+.045])span(g,axis,c,u-.045,u+.045,base+1.14,2.32,C.frame,.27,'Door jamb');span(g,axis,c,h.a-.09,h.b+.09,base+2.32,.11,C.frame,.27,'Lintel');
 if(axis==='x')label(g,h.name.toUpperCase(),'',door.x,base+2.63,c-.13,Math.min(w+.32,1.85),.27,Math.PI,h.restricted?'#f5a04d':'#58e3dd');
 else label(g,h.name.toUpperCase(),'',c-.13,base+2.63,door.z,Math.min(w+.32,1.85),.27,-Math.PI/2,h.restricted?'#f5a04d':'#58e3dd');
 }}start=h.b;}
 }
 function room(f,name,x0,x1,z0,z1,color=C.floor){const r={floor:f,name,...R(x0,x1,z0,z1)};rooms.push(r);levels[f].rooms.push(r);return r;}
 function slab(g,r,c=C.floor,y=-.075){box(g,c,(r.x0+r.x1)/2,y,(r.z0+r.z1)/2,r.x1-r.x0,.15,r.z1-r.z0,'stone','Sealed floor',false);}
 const stairHole=R(S.x0,S.x1,S.z0,S.z2),liftHole=R(L.x0,L.x1,L.z0,L.z1);
 for(const r of rects(1.5,20.5,2.5,16.5,[stairHole,liftHole]))slab(levels[0].g,r);
 for(const [x0,x1,z0,z1] of [[1.5,20.5,2.5,9.1],[15.8,20.5,9.1,16.5]])for(const r of rects(x0,x1,z0,z1,[stairHole,liftHole]))slab(levels[1].g,r);
 slab(levels[-1].g,R(0,22,0,19),C.deep); // hela underjordiska våningen
 // Tjockt undertak täcker marken utanför den mindre ovanjordiska volymen.
 for(const r of rects(0,22,0,19,[R(1.5,20.5,2.5,16.5)]))slab(basementCeiling,r,C.graphite,H-.075);
 // Sluten, fiktiv industribyggnad: fasad av stål, ingen yttre insyn.
 // Entrén är enda öppningen i yttervolymen; de inre labbglasen bevaras.
 wall(0,'x',2.6,1.6,20.4,[{...O(7.10,9.20,'Entrance'),angle:-Math.PI*.48}],H-.16,true);
 wall(0,'x',16.4,1.6,20.4,[],H-.16,true);
 wall(0,'z',1.6,2.6,16.4,[],H-.16,true);
 wall(0,'z',20.4,2.6,16.4,[],H-.16,true);
 wall(1,'x',2.6,1.6,20.4,[],H-.14,true);
 wall(1,'x',16.4,1.6,20.4,[],H-.14,true);
 wall(1,'z',1.6,2.6,16.4,[],H-.14,true);
 wall(1,'z',20.4,2.6,16.4,[],H-.14,true);
 // Tung, modulär stålarkitektur med inkapslade installationer. Ingen
 // verklig säkerhetsutrustning eller ny säkerhetsmekanik tillkommer.
 const steelPalette=[0x3e4c54,0x4c5a62,0x424e56,0x536069,0x39464d];
 const shellTop=Y+2*H-.09;
 function metalSkin(axis,f,a,b,side,isFront=false){
  const q=(p0,p1,y,h,col,th=.105,name='Brushed steel panel')=>span(facade,axis,f,p0,p1,y,h,col,th,name);
  const sections=isFront?[[a,6.65],[9.65,b]]:[[a,b]];
  for(const [lo,hi] of sections){
   const count=Math.ceil((hi-lo)/2.05),w=(hi-lo)/count;
   for(let j=0;j<count;j++){
    const u=lo+j*w,v=u+w;
    for(let k=0;k<3;k++){
     const y0=Y+.44+k*2.00,y1=Math.min(shellTop-.22,y0+1.94);
     q(u+.06,v-.06,(y0+y1)/2,y1-y0,steelPalette[(j*3+k+(side>0?1:0))%steelPalette.length],.11,'Pressed steel facade panel');
     // diskret skarvprofil och mörk nederkant ger materialen djup.
     q(u+.08,v-.08,y1-.045,.04,0x25323a,.15,'Recessed panel seam');
    }
    q(u+.015,u+.052,Y+3.5,6.12,0x25323b,.16,'Vertical steel joint');
   }
  }
  q(a,b,Y+.20,.40,0x313a3c,.13,'Concrete and steel plinth');
  q(a,b,shellTop-.09,.21,C.frame,.18,'Upper steel fascia');
 }
 metalSkin('x',2.44,1.63,20.37,-1,true);
 metalSkin('x',16.56,1.63,20.37,1);
 metalSkin('z',1.44,2.66,16.34,-1);
 metalSkin('z',20.56,2.66,16.34,1);
 // Stora, sammanhängande mörka hörn och en stark silhuett, snarare än kontorsfönster.
 for(const x of [1.50,20.50])for(const z of [2.50,16.50]){
  box(facade,0x27343b,x,Y+3.4,z,.37,6.8,.39,'metal','Corner steel column');box(facade,0x69767a,x,Y+.20,z,.42,.4,.44,'metal','Column plinth');
 }
 for(const x of [5.47,15.08]){box(facade,0x293841,x,Y+3.39,2.34,.24,6.45,.29,'metal','Facade frame');box(facade,0x57646a,x,Y+3.39,2.21,.085,6.24,.06,'metal','Frame face');}
 for(const z of [6.8,12.25])for(const x of [1.39,20.61]){box(facade,0x2d3b43,x,Y+3.39,z,.29,6.45,.29,'metal','Side steel frame');}
 // Entréportal med tungt utskjutande plåttak och infälld varm ljuslist.
 box(facade,0x27353e,8.15,Y+2.99,1.99,3.54,.48,1.42,'metal','Deep steel entry canopy');
 box(facade,0x65727a,8.15,Y+3.18,1.38,3.54,.10,.10,'metal','Canopy fascia');
 box(facade,C.white,8.15,Y+2.71,1.74,2.56,.035,.16,'light','Entry downlight');
 for(const x of [6.60,9.70]){
  box(facade,0x34434b,x,Y+1.48,2.23,.33,2.96,.49,'metal','Portal pillar');
  box(facade,0x8e9ba0,x,Y+1.46,2.02,.16,2.72,.035,'metal','Pillar inset');
  box(facade,C.orange,x,Y+1.29,1.98,.061,1.10,.046,'light','Portal accent');
 }
 // Identiteten är medvetet återhållsam, en metallskylt i stället för glasfasad.
 label(facade,'OBSIDIAN','APPLIED SCIENCE',10.95,Y+5.88,2.29,5.7,1.22,Math.PI);
 label(facade,'VISITOR CHECK IN','RECEPTION',8.15,Y+2.54,2.35,2.10,.40,Math.PI);
 // Utvändiga indragna serviceluckor och ventilationsgaller är rent visuell rekvisita.
 for(const [axis,f,u] of [['z',1.33,10.15],['z',20.67,10.15],['x',16.67,5.2],['x',16.67,16.8]]){
  span(facade,axis,f,u-1.10,u+1.10,Y+5.43,.95,C.frame,.14,'Recessed opaque ventilation cover');
  for(let i=0;i<8;i++)span(facade,axis,f,u-1.0+i*.25,u-1.0+i*.25+.16,Y+5.43,.74,0x627078,.18,'Solid ventilation rib');
  span(facade,axis,f,u-1.13,u+1.13,Y+5.97,.10,0x69767a,.20,'Vent trim');
 }
 // Platt tak med separata låga installationer och mörka sarger.
 box(roof,0x3e474b,11,Y+2*H-.03,9.5,19.22,.25,14.22,'metal','Flat steel roof',false);
 for(const z of [2.41,16.59])box(roof,0x242f35,11,Y+2*H+.12,z,19.20,.20,.17);
 for(const x of [1.41,20.59])box(roof,0x242f35,x,Y+2*H+.12,9.5,.17,.20,14.22);
 for(const [x,z,w,d] of [[4.5,12,2.30,1.70],[12.9,13,3.1,1.75],[17.7,6,2.05,1.40]]){
  box(roof,0x55646a,x,Y+2*H+.24,z,w,.36,d);
  box(roof,0x253239,x,Y+2*H+.46,z,w+.14,.12,d+.12);
  for(let i=0;i<Math.floor(w/.23);i++)box(roof,0x27363b,x-w/2+.18+i*.23,Y+2*H+.28,z-d/2-.012,.15,.16,.025);
 }
 // Invändig artificiell belysning och stål/vita paneler tar över från fönstren.
 for(const f of [0,1]){
  const g=levels[f].g;
  for(const [x0,x1,z] of [[1.83,6.73,2.74],[9.47,20.16,2.74],[1.84,15.52,16.26]]){
   for(let x=x0;x<x1-.12;x+=1.36){
    const w=Math.min(1.23,x1-x);box(g,0x52636c,x+w/2,1.57,z,w,2.7,.048,'metal','Interior steel lining');
   }
  }
  for(const x of [2.3,5.65,10.95,15.35,19.55])box(g,C.white,x,3.05,2.83,.77,.075,.13,'light','Artificial wall light');
 }
 // Sittgruppen är nu en sluten lounge. Vägggrafik istället för fasadfönster.
 label(levels[0].g,'OBSIDIAN','VISITOR RECEPTION',3.65,1.92,2.77,2.50,.52,0);
 for(const x of [2.08,5.25])box(levels[0].g,C.cyan,x,1.85,2.84,.045,1.45,.045,'light','Recessed lounge accent');
 // Extra diffusa paneler i dubbelhöga hallen ger en mörk, teknisk känsla.
 for(const x of [3.7,8.7,13.7]){box(roof,0x52646b,x,Y+2*H-.18,12.7,2.65,.17,.61,'metal','Suspended industrial luminaire');box(roof,C.white,x,Y+2*H-.29,12.7,2.40,.065,.37,'light','Diffuse luminaire');}
 // Markplan enligt senaste godkända entréskiss.
 wall(0,'x',4.55,1.6,3.9);wall(0,'z',3.9,4.55,6.5,[O(5.07,6.12,'Visitor WC')]);
 wall(0,'z',10.5,2.6,6.5,[V(2.8,4.45,.82,2.67),O(4.83,6.23,'Security checkpoint',true)]);
 wall(0,'x',4.6,10.5,14.7);wall(0,'z',14.7,2.6,6.5,[O(3.5,4.4,'Guard office')]);
 wall(0,'x',6.5,1.6,20.4,[O(12.1,13.75,'Research access',true),O(17.55,18.7,'Security office')]);
 wall(0,'x',9.1,1.6,20.4,[V(2.0,6.9,.65,2.9),O(7.55,9.75,'Robotics test hall'),V(10.1,15.05,.65,2.9),O(17.25,19.05,'Staff lobby')]);
 wall(0,'z',15.8,9.1,16.4);wall(0,'x',10.5,15.8,20.4,[O(17.25,19.05,'Vertical core')]);
 room(0,'Reception',1.72,10.38,2.72,6.38);room(0,'Visitor WC',1.72,3.78,4.67,6.38);room(0,'Guard booth',10.62,14.58,2.72,4.48);room(0,'Security sluice',10.62,14.58,4.72,6.38);room(0,'Security office',14.82,20.28,2.72,6.38);room(0,'Robotics test hall',1.72,15.68,9.22,16.28);
 // Övervåning: balkong/glasräcke över dubbelhög hall.
 for(const x of [5.9,9.1,14.7])wall(1,'z',x,2.6,6.5);
 wall(1,'x',6.5,1.6,20.4,[O(3.1,4.35,'Engineering'),O(7,8.1,'Staff lounge'),O(10.8,12.05,'Data and design'),O(17,18.25,'Director office')]);
 wall(1,'z',15.8,9.1,16.4);wall(1,'x',10.5,15.8,20.4,[O(17.25,19.05,'Vertical core')]);
 for(let x=1.75;x<15.65;x+=1.15){const z=9.10,w=Math.min(1.08,15.68-x);box(levels[1].g,glass,x+w/2,.55,z,w,.92,.035,'metal','Gallery safety glazing');box(levels[1].g,C.frame,x,.55,z,.06,1.10,.08);}
 box(levels[1].g,C.frame,8.69,1.1,9.1,13.96,.07,.10);obs(1,8.69,9.10,14,.12,true);
 for(const r of [[1.72,5.78,'Engineering'],[6.02,8.98,'Staff lounge'],[9.22,14.58,'Data and design'],[14.82,20.28,'Director office']])room(1,r[2],r[0],r[1],2.72,6.38);
 room(1,'Observation gallery',1.72,15.68,6.62,9.0);
 // Källarens hela 22 x 19 m våningsplan.
 for(const z of [.12,18.88])wall(-1,'x',z,.12,21.88);
 for(const x of [.12,21.88])wall(-1,'z',x,.12,18.88);
 wall(-1,'z',8.25,.12,8);wall(-1,'z',14.5,.12,8);
 wall(-1,'x',6,.12,8.25,[V(.65,3.1,.7,2.75),O(3.55,4.7,'Experiment A',true),V(5.1,7.6,.7,2.75)]);
 wall(-1,'x',8,.12,21.88,[O(3.55,4.7,'Observation and control',true),O(10.75,12.05,'Robotics prototypes',true),O(17.6,18.9,'Sensor and electronics')]);
 wall(-1,'x',10.5,.12,21.88,[O(3.0,4.35,'Growth test lab'),O(9.55,10.8,'Prototype archive',true),O(13.65,14.8,'Service room'),O(17.25,19.05,'Basement access',true),O(20.75,21.75,'Technical access')]);
 for(const x of [7.2,13,15.8,20.5])wall(-1,'z',x,10.5,18.88,x===20.5?[O(17.1,18.3,'Tech store')]:[]);
 wall(-1,'x',16.5,15.8,20.5);
 for(const [n,x0,x1,z0,z1] of [['Experiment chamber A',.24,8.13,.24,5.88],['Observation and control',.24,8.13,6.12,7.88],['Robotics prototypes',8.37,14.38,.24,7.88],['Sensor and electronics',14.62,21.76,.24,7.88],['Growth test lab',.24,7.08,10.62,18.76],['Prototype archive',7.32,12.88,10.62,18.76],['Service room',13.12,15.68,10.62,18.76],['Tech store',15.92,20.38,16.62,18.76]])room(-1,n,x0,x1,z0,z1);
 // Möbler och rekvisita: riktiga volymer, material, tydliga arbetsplatser.
 function furniture(f,x,z,w,d,h=.76,color=C.steel){const g=levels[f].g;box(g,color,x,h,z,w,.085,d,'metal','Work surface');for(const X of [-w/2+.1,w/2-.1])for(const Z of [-d/2+.1,d/2-.1])box(g,C.frame,x+X,h/2,z+Z,.07,h,.07);obs(f,x,z,w,d);}
 function screen(g,x,y,z,turn=0){const a=group(g,'Research display',x,y,z);a.rotation.y=turn;box(a,C.frame,0,.02,0,.25,.04,.20);box(a,C.steel,0,.14,0,.055,.25,.08);box(a,C.frame,0,.33,0,.50,.32,.045);box(a,0x366a75,0,.33,.027,.45,.27,.012,'light','Screen');for(let i=0;i<4;i++)box(a,i===2?C.orange:C.cyan,-.03,.40-i*.045,.038,.30-i*.036,.013,.012,'light','Data trace');}
 function chair(f,x,z,turn=0){const g=group(levels[f].g,'Research chair',x,0,z);g.rotation.y=turn;box(g,C.seat,0,.47,0,.49,.11,.49,'fabric','Cushion');box(g,C.seat,0,.83,-.205,.49,.54,.11,'fabric','Backrest');cyl(g,C.frame,0,.24,0,.05,.43);for(let i=0;i<5;i++){const a=box(g,C.frame,0,.06,0,.49,.05,.045);a.rotation.y=i*Math.PI/5;}obs(f,x,z,.52,.52);}
 function desk(f,x,z,w=1.55){furniture(f,x,z,w,.66);screen(levels[f].g,x-.2,.81,z-.12,0);chair(f,x,z+.73,Math.PI);}
 function sofa(f,x,z,turn,len=1.65){const a=group(levels[f].g,'Waiting seating',x,0,z);a.rotation.y=turn;box(a,C.frame,0,.16,0,len,.20,.71);box(a,C.seat,0,.40,0,len,.27,.67,'fabric','Seat');box(a,C.seat,0,.71,-.3,len,.55,.13,'fabric','Back');for(const X of [-len/2+.08,len/2-.08])box(a,C.seat,X,.55,0,.13,.32,.67,'fabric','Armrest');const side=Math.abs(Math.sin(turn))>.5;obs(f,x,z,side?.74:len,side?len:.74);}
 function plant(f,x,z){const g=levels[f].g;cyl(g,C.frame,x,.19,z,.26,.38);for(let i=0;i<5;i++){const t=i*1.25;beam(g,C.plant,[x,.37,z],[x+.25*Math.cos(t),.85,z+.25*Math.sin(t)],.055);sphere(g,C.plant,x+.22*Math.cos(t),.85,z+.22*Math.sin(t),.15,'fabric');}obs(f,x,z,.54,.54);}
 sofa(0,2.12,3.65,Math.PI/2,1.52);sofa(0,4.70,3.62,-Math.PI/2,.76);furniture(0,3.39,3.57,.68,.66,.46);plant(0,4.78,5.98);
 // WC:s porslin är verkligt urholkat. Väggspegel och fri golvyta.
 const g0=levels[0].g;box(g0,C.panel,2.10,.36,5.93,.48,.70,.65);const t=mesh(g0,new THREE.TorusGeometry(.23,.075,10,28),mat(0xf1f3eb,'stone'),2.10,.52,5.8,'Toilet seat');t.rotation.x=-Math.PI/2;box(g0,0xf1f3eb,2.10,.83,6.16,.53,.73,.22,'stone','Cistern');obs(0,2.10,5.92,.56,.81);
 box(g0,C.steel,3.07,.58,4.95,.68,1.04,.48);box(g0,0xf1f3eb,3.07,1.10,4.95,.71,.12,.52,'stone','Basin');const sink=mesh(g0,new THREE.TorusGeometry(.20,.045,10,24),mat(0xf1f3eb,'stone'),3.07,1.17,4.95,'Basin rim');sink.rotation.x=-Math.PI/2;box(g0,C.steel,3.07,1.79,4.67,.66,.73,.055,'metal','Mirror');obs(0,3.07,4.95,.71,.52);
 furniture(0,10.96,3.77,.58,1.05);screen(g0,10.96,.81,3.47,Math.PI/2);screen(g0,10.96,.81,4.00,Math.PI/2);chair(0,11.72,3.72,-Math.PI/2);furniture(0,13.35,3.95,1.2,.46);
 // Stiliserad vakt som miljörekvisita, ingen NPC-AI eller quest ännu.
 const guard=group(g0,'Guard on reception duty',11.70,0,3.72);guard.rotation.y=-Math.PI/2;box(guard,0x344c55,0,1.02,0,.37,.45,.24,'fabric','Uniform');sphere(guard,0xc9a689,0,1.36,0,.15,'stone','Head');box(guard,C.frame,0,1.48,0,.30,.10,.31);box(guard,C.steel,.12,1.13,.13,.09,.08,.022);for(const x of [-.24,.24])beam(guard,0x344c55,[x,1.16,0],[x,.87,.23],.10,'fabric');
 label(g0,'SECURITY','CHECK IN FOR GUIDED TOUR',10.32,2.38,3.48,1.45,.36,-Math.PI/2);
 desk(0,16.38,4.10);desk(0,18.85,4.10);
 for(const x of [2.95,4.75,10.15,12.78])desk(1,x,4.06);
 furniture(1,7.42,4.25,1.25,.66);chair(1,7.42,3.52,0);chair(1,7.42,4.98,Math.PI);
 desk(1,16.3,4.06);furniture(1,18.85,4.06,1.28,.72);chair(1,18.85,4.79,Math.PI);
 function rack(f,x,z,w,d=.7){const g=levels[f].g;obs(f,x,z,w,d);for(const X of [-w/2+.045,w/2-.045])for(const Z of [-d/2+.045,d/2-.045])box(g,C.frame,x+X,1.05,z+Z,.07,2.06,.07);for(const y of [.15,.78,1.41,2.04])box(g,C.steel,x,y,z,w,.07,d);for(let i=0;i<4;i++)for(let j=0;j<3;j++){const h=.26+(i+j)%3*.055;box(g,[C.deep,C.panel,C.steel][(i+j)%3],x+(i-1.5)*w/4,.34+j*.63,z,w*.21,h,d*.72,'metal','Prototype storage case');}}
 function robot(f,x,z,variant=0){const g=group(levels[f].g,'Agricultural handling robot',x,0,z);const accent=variant?C.orange:C.cyan;cyl(g,C.frame,0,.12,0,.83,.24);cyl(g,C.steel,0,.40,0,.49,.32);cyl(g,C.graphite,0,.75,0,.37,.42);const p=[[0,.82,0],[-.10,1.60,.14],[.83,2.35,.32],[1.23,1.72,.60]];for(let i=0;i<p.length-1;i++){beam(g,C.panel,p[i],p[i+1],.22);sphere(g,C.steel,...p[i],.22);sphere(g,accent,p[i][0]+.13,p[i][1],p[i][2],.067,'light','Joint light');}sphere(g,C.steel,...p[3],.16);for(const dx of [-.11,.11]){beam(g,C.frame,[1.23+dx,1.72,.60],[1.23+dx,1.43,.67],.075);}box(g,C.steel,1.22,.65,.62,.66,.14,.65);for(let i=0;i<3;i++)sphere(g,0xb7a77b,1.04+i*.17,.80,.62,.095,'stone','Test potato');obs(f,x,z,3.1,2.35);}
 function chamber(f,x,z,w,d,height=2.62,accent=C.cyan){const a=group(levels[f].g,'Illuminated experimental test chamber',x,0,z);box(a,C.frame,0,.15,0,w,.30,d);box(a,C.panel,0,height,0,w,.22,d);for(const X of [-w/2+.08,w/2-.08])for(const Z of [-d/2+.08,d/2-.08])box(a,C.steel,X,height/2,Z,.16,height,.16);for(const X of [-w/2+.03,w/2-.03])box(a,glass,X,height/2,0,.04,height-.32,d-.16,'metal','Test chamber glazing');for(const Z of [-d/2+.03,d/2-.03])box(a,glass,0,height/2,Z,w-.15,height-.32,.04,'metal','Test chamber glazing');cyl(a,C.graphite,0,.38,0,Math.min(w,d)*.30,.3);const hoop=mesh(a,new THREE.TorusGeometry(Math.min(w,d)*.28,.055,12,48),mat(accent,'light'),0,1.39,0,'Illuminated test ring');hoop.rotation.x=Math.PI/2;cyl(a,C.steel,0,.79,0,.32,.5);sphere(a,accent,0,1.17,0,.24,'light','Abstract experimental specimen');for(const X of [-w*.40,w*.40])box(a,accent,X,height-.2,0,.04,.045,d*.76,'light','Interior light strip');obs(f,x,z,w,d);}
 robot(0,4.45,13.10);robot(0,12.75,13.10,1);chamber(0,8.70,13.0,3.3,3.2,3.5);
 for(const x of [4.45,8.7,12.75]){box(g0,C.orange,x,.018,10.89,3.1,.025,.06,'light','Test zone marking');label(g0,x===8.7?'CELL 02':'ROBOTICS',x===8.7?'DEMONSTRATION':'AUTOMATED HANDLING',x,3.04,10.2,2.2,.5,Math.PI);}
 // Stora experimentkällaren: simulatorcell, robotprototyper, komponenter, växter och arkiv.
 chamber(-1,4.12,2.82,5.55,4.15,2.48,C.orange);
 for(const x of [1.85,6.25]){furniture(-1,x,6.85,2.10,.55);for(let i=0;i<3;i++)screen(levels[-1].g,x+(i-1)*.52,.81,6.80,Math.PI);}
 robot(-1,11.15,3.85,1);furniture(-1,11.45,6.84,4.2,.76);for(let i=0;i<5;i++)cyl(levels[-1].g,C.steel,9.80+i*.72,.91,6.84,.13,.19);
 desk(-1,16.65,2.64,2.1);desk(-1,19.70,2.64,2.1);furniture(-1,18.15,5.60,5.2,.87);for(let i=0;i<5;i++){box(levels[-1].g,C.deep,16.2+i*.93,.86,5.60,.49,.06,.36);for(let j=0;j<3;j++)box(levels[-1].g,C.orange,16.06+i*.93+j*.13,.92,5.60,.08,.045,.12,'light','Abstract component');}
 for(const x of [1.78,5.22])for(const z of [12.6,15.0,17.4]){furniture(-1,x,z,2.4,.93,.84,C.panel);box(levels[-1].g,C.deep,x,.95,z,2.30,.19,.84);for(let i=0;i<5;i++){for(const Z of [-.21,.20]){const q=sphere(levels[-1].g,C.plant,x-0.93+i*.46,1.10,z+Z,.15,'fabric','Growing foliage');q.scale.set(.9,1.5,.9);}}box(levels[-1].g,C.white,x,2.45,z,2.25,.07,.11,'light','Grow light');}
 for(const z of [12.55,15,17.35])rack(-1,10.1,z,4.18,.74);
 for(const z of [13,15.18,17.38]){box(levels[-1].g,C.graphite,13.72,1.0,z,.67,2.0,.90);box(levels[-1].g,C.cyan,14.07,1.58,z,.018,.13,.38,'light','Status');obs(-1,13.72,z,.67,.9);}
 rack(-1,17.48,17.76,2.0,.75);
 // Vertikal kärna. Trappans ingång ligger norr om kärnan.
 for(const f of [-1,0,1]){
 const g=levels[f].g;
 wall(f,'z',S.x0,S.z0,S.z2);wall(f,'z',S.x1,S.z0,S.z2);
 wall(f,'x',S.z2,S.x0,S.x1);
 for(const x of [L.x0,L.x1])wall(f,'z',x,L.z0,L.z1);
 wall(f,'x',L.z1,L.x0,L.x1);
 span(g,'x',L.z0,L.x0,L.doorA,1.5,3,C.frame,.19,'Elevator jamb');span(g,'x',L.z0,L.doorB,L.x1,1.5,3,C.frame,.19,'Elevator jamb');
 const p1=box(dyn[f],C.steel,L.doorA+(L.doorB-L.doorA)/4,1.15,L.z0,(L.doorB-L.doorA)/2,2.25,.075);
 const p2=box(dyn[f],C.steel,L.doorB-(L.doorB-L.doorA)/4,1.15,L.z0,(L.doorB-L.doorA)/2,2.25,.075);
 p1.userData.dynamic=true;p2.userData.dynamic=true;levels[f].liftDoors={p1,p2,left:p1.position.x,right:p2.position.x,w:(L.doorB-L.doorA)/2};
 label(g,'ELEVATOR',f===-1?'B1 RESEARCH':f===0?'G RECEPTION':'01 ENGINEERING',(L.doorA+L.doorB)/2,2.56,L.z0-.13,1.6,.31,Math.PI);
 label(g,'STAIRS',f===-1?'UP':f===0?'UP / DOWN':'DOWN',(S.x0+S.x1)/2,2.56,S.z0-.13,1.7,.31,Math.PI);
 }
 for(const f of [-1,0]){const flight=group(stairs,'Stair flight '+f),base=Y+f*H,n=11,K=S.z0+S.z2;flights[f]=flight;const zz=z=>K-z;for(let i=0;i<n;i++){const k=(i+.5)/n,step=(S.z2-S.z1)/n,z=zz(S.z2-k*(S.z2-S.z1)),z2=zz(S.z1+k*(S.z2-S.z1)),y=base+(i+1)*H/2/n,y2=base+H/2+(i+1)*H/2/n;for(const [x,yy,cz] of [[(S.x0+S.split)/2,y,z],[(S.x1+S.split)/2,y2,z2]]){box(flight,C.steel,x,yy-.075,cz,S.split-S.x0-.10,.15,step+.009,'metal','Stair tread');box(flight,C.cyan,x,yy+.005,cz,.95,.018,.025,'light','Stair light');}}box(flight,C.steel,(S.x0+S.x1)/2,base+H/2-.08,zz((S.z0+S.z1)/2),S.x1-S.x0-.10,.16,S.z1-S.z0,'metal','Landing');}
 const cabin=group(shaft,'Elevator cabin',0,Y,0),cx=(L.x0+L.x1)/2,cz=(L.z0+L.z1)/2;box(cabin,C.steel,cx,-.06,cz,L.x1-L.x0-.23,.12,L.z1-L.z0-.20);box(cabin,C.panel,cx,2.38,cz,L.x1-L.x0-.22,.13,L.z1-L.z0-.21);box(cabin,C.cyan,cx,2.28,cz,1.25,.03,.10,'light','Cabin light');
 model.setLift=(y,f,a)=>{cabin.position.y=y;for(const j of [-1,0,1]){const p=levels[j].liftDoors,k=j===f?a:0;p.p1.position.x=p.left-k*p.w;p.p2.position.x=p.right+k*p.w;}};
 // Tak- och golvbelysning med emissiva paneler; endast ett lokalt punktljus.
 for(const f of [-1,0,1]){const g=levels[f].g;for(const r of levels[f].rooms){const x=(r.x0+r.x1)/2,z=(r.z0+r.z1)/2,high=f===0&&r.name==='Robotics test hall';if(!high){box(g,C.panel,x,3.16,z,Math.min(1.75,r.x1-r.x0-.2),.08,.30);box(g,C.white,x,3.105,z,Math.min(1.6,r.x1-r.x0-.35),.035,.23,'light','Ceiling diffuser');}else for(const X of [3.7,8.7,13.7])box(roof,C.white,X,Y+2*H-.23,12.7,2.1,.06,.30,'light','Hall light');}
 if(f===-1){for(const x of [2,6,10,14,18,21])box(g,C.white,x,H-.22,9.22,1.54,.06,.24,'light','Corridor light');}
 if(f>=0){for(const x of [3.5,8,12.5,17])box(g,C.white,x,H-.22,7.62,2.0,.055,.22,'light','Corridor light');}}
 const lamp=new THREE.PointLight(0xc8eeff,.8,8,2);lamp.visible=false;root.add(lamp);model.setInteriorLighting=(floor,x,z)=>{lamp.visible=Number.isInteger(floor)&&model.insideAt(x,z,floor);if(lamp.visible)lamp.position.set(x,Y+floor*H+2.8,z);};

 // Förfinade paneler, kontrasterande grafiska markörer och rumsproportioner.
 for(const [f,z,x0,x1] of [[0,6.35,4.2,10.05],[-1,8.15,.45,3.35],[-1,8.15,5,10.6],[-1,8.15,12.2,17.45],[-1,10.35,4.5,9.4],[-1,10.35,10.95,13.5],[1,6.63,4.5,6.8],[1,6.63,8.25,10.65],[1,6.63,12.2,16.85]]){
  const g=levels[f].g;box(g,C.graphite,(x0+x1)/2,.36,z,x1-x0,.42,.045,'metal','Lower composite cladding',false);
  box(g,f<0?C.orange:C.cyan,(x0+x1)/2,.61,z,x1-x0,.035,.048,'light','Wayfinding accent',false);
 }
 // Overhead panels are decorative; all circulation remains open.
 for(const f of [-1,0,1])for(const x of [3.4,8.55,13.7,18.3]){
  const g=levels[f].g,z=f<0?9.25:7.80;box(g,C.graphite,x,H-.24,z,2.4,.15,.68,'metal','Recessed ceiling module');
  for(const off of [-.22,.22])box(g,f<0?C.orange:C.cyan,x,H-.33,z+off,2.15,.027,.055,'light','Ceiling accent rail');
 }
 for(const x of [2.26,6.1,10.0,13.9]){
  const z=16.22;box(g0,C.graphite,x,1.75,z,.15,3.2,.19,'metal','Hall pilaster');box(g0,C.cyan,x,1.65,z-.11,.048,2.60,.045,'light','Vertical hall accent');
 }
 label(g0,'OBSIDIAN','APPLIED SCIENCE · VISITOR RECEPTION',6.9,1.87,6.34,3.0,.62,Math.PI);
 label(g0,'G','VISITOR RECEPTION',5.95,2.53,2.75,1.55,.37,0);
 label(levels[-1].g,'B1','EXPERIMENTAL RESEARCH',8.25,2.73,8.13,2.1,.38,0,'#f5a04d');
 for(const [x,z] of [[.45,3.5],[7.95,3.5],[8.46,4.2],[14.29,4.2],[14.78,4.2],[21.60,4.2]]){
  box(levels[-1].g,C.steel,x,1.63,z,.11,2.83,.21);box(levels[-1].g,C.orange,x,1.7,z+.12,.07,2.43,.04,'light','Laboratory accent');
 }
 for(const z of [12.6,15,17.4])for(const x of [1.78,5.22]){const g=levels[-1].g;
  for(let i=0;i<5;i++)for(const dz of [-.21,.2]){const px=x-.93+i*.46,pz=z+dz;for(let a=0;a<4;a++){const q=sphere(g,a%2?0x527c52:0x79a267,px+.14*Math.cos(a*1.57),1.19+(a%2)*.07,pz+.14*Math.sin(a*1.57),.12,'fabric','Individual plant leaf');q.scale.set(1.7,.32,.82);q.rotation.y=a*1.57+.4;q.rotation.z=(a%2?.35:-.45);}}
  for(const X of [x-1.11,x+1.11])beam(g,C.steel,[X,.9,z],[X,2.49,z],.05);
 }
 // Visuell testmodul med stiliserade belysningsringar, paneler och kontrollskärmar.
 for(const [f,x,z,accent] of [[0,8.7,13,C.cyan],[-1,4.12,2.82,C.orange]]){const g=levels[f].g;
  for(const [r,y,rot] of [[.59,1.53,.28],[.77,1.29,-.46]]){const h=mesh(g,new THREE.TorusGeometry(r,.038,12,48),mat(accent,'light'),x,y,z,'Decorative illuminated ring');h.rotation.x=Math.PI/2+rot;}
  for(const a of [-1,1]){box(g,C.graphite,x+a*.64,.48,z+.38,.29,.28,.39);box(g,accent,x+a*.64,.64,z+.38,.16,.03,.23,'light','Cell status');}
  const wallZ=f<0?z+2.10:z+1.62;for(const dx of [-.50,.50]){box(g,C.frame,x+dx,1.04,wallZ,.48,.30,.09);box(g,accent,x+dx,1.04,wallZ+.055,.40,.22,.025,'light','Cell display');}
 }
 // Stiliserade robotarmar får ledhylsor och kabeldragning som visuella detaljer.
 for(const [f,x,z,accent] of [[0,4.45,13.1,C.cyan],[0,12.75,13.1,C.orange],[-1,11.15,3.85,C.orange]]){const g=levels[f].g;
  for(const [dx,y,dz] of [[0,.82,0],[-.10,1.60,.14],[.83,2.35,.32]]){const c=cyl(g,C.graphite,x+dx,y,z+dz,.26,.12);c.rotation.z=Math.PI/2;const tip=cyl(g,accent,x+dx+.075,y,z+dz,.17,.028,'light','Joint status ring');tip.rotation.z=Math.PI/2;}
  for(const y of [.23,.52]){const c=mesh(g,new THREE.TorusGeometry(.44,.037,10,40),mat(accent,'light'),x,y,z,'Pedestal accent');c.rotation.x=Math.PI/2;}
  for(const u of [-.48,.48])box(g,C.steel,x+u,.20,z-.54,.32,.14,.12,'metal','Mounting detail');
 }
 // Fläktar och statisk miljögeometri grupperas, rörliga dörrar hålls isär.
 model.batchStatics=()=>{for(const g of [facade,roof,...[-1,0,1].map(f=>levels[f].g)]){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),meshes=[];g.traverse(m=>{if(m.isMesh)meshes.push({m,t:inv.clone().multiply(m.matrixWorld)});});g.clear();for(const {m,t} of meshes){m.parent?.remove(m);t.decompose(m.position,m.quaternion,m.scale);g.add(m);}}};
 return model;
}
