import * as THREE from 'three';
import {hotelTexture,hotelBox,hotelContactMaterial} from './neighborhood-hotel-finish.js';
import {basinGeometry} from './neighborhood-home2-bathroom.js';
import {createHome2Furniture} from './neighborhood-home2-finish.js';
import {home1Space as space} from './neighborhood-home12-space.js';

// Snickarens stuga: samma materialfamilj som hotellet, men handgjorda timmerdetaljer.
const paint=c=>new THREE.Color(c).convertSRGBToLinear(),materials=new Map();
const wood=new Set([0xb5834f,0xad7a48,0xbd8c58,0xa87545,0xd9b27c,0x9a6f45,0xc79c66,0x5b432f,0xa9835a,0xb18b60,0xa98053,0x8a6540,0xa67c4e,0xb0875a,0x9c7548,0x6a4a35,0x7a573f,0xb48a57]);
const metal=new Set([0x33383a,0xaeb4b3,0xc2a05a,0x4a5052,0x54595a,0x202426]);
const stone=new Set([0x8f8c83,0x9d998d,0x7f7e78,0xa8a294,0x77746c,0x55646d,0x5f6f77,0x4d5b64,0x68777c,0x8a867b]);
const fabric=new Set([0xe6dcc6,0xc99a3f,0xa8563a,0x8ea284,0x6b7f92,0x5c7a70,0x54716a,0xc9bda3,0xb35f42,0x9db09a]);
export function cottageMaterial(g,c,alpha=1,glow=0){
  const key=[g,c,alpha,glow].join('/');
  if(!materials.has(key)){
    const kind=alpha<1?'glass':metal.has(c)?'metal':g==='floor'?'planks':wood.has(c)?'wood':g==='roof'||g==='chimney'||g==='base'||stone.has(c)?'stone':fabric.has(c)?'fabric':'plaster';
    const toned={
      0xb5834f:0xa97747,0xad7a48:0xa67449,0xbd8c58:0xb38253,0xa87545:0xa16f47,
      0x55646d:0x566268,0x5f6f77:0x5b676b,0x4d5b64:0x505c63,0x68777c:0x5f6b6d,0x71804f:0x62705b
    };
    const clear=kind==='glass',col=paint(g.startsWith('wall-')||g==='roof'||g==='shed'?toned[c]??c:c);
    materials.set(key,new THREE.MeshStandardMaterial({color:col,roughness:clear?.16:kind==='metal'?.32:kind==='wood'?.72:.90,metalness:kind==='metal'?.42:clear?.04:0,map:clear||kind==='metal'?null:hotelTexture(kind),transparent:clear,opacity:clear?.23:1,depthWrite:!clear,side:clear?THREE.DoubleSide:THREE.FrontSide,emissive:glow?col:0,emissiveIntensity:glow}));
  }
  return materials.get(key);
}
function mesh(g,geo,mat,x,y,z,name){
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.name=name||'';m.castShadow=!mat.transparent;m.receiveShadow=true;g.add(m);return m;
}
function b(g,c,x,y,z,w,h,d,n,bev=true){return mesh(g,hotelBox(w,h,d,bev),cottageMaterial('detail',c),x,y,z,n);}
function cylinder(g,c,x,y,z,r,h,n){return mesh(g,new THREE.CylinderGeometry(r,r,h,28),cottageMaterial('detail',c),x,y,z,n);}
function pipe(g,c,points,r,n){return mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),20,r,8,false),cottageMaterial('detail',c),0,0,0,n);}
function anchor(g,x,y,z,turn=0){const p=new THREE.Group();p.position.set(x,y,z);p.rotation.y=turn;g.add(p);return p;}
function shadow(g,x,y,z,w,d){const m=mesh(g,new THREE.PlaneGeometry(w,d),hotelContactMaterial(),x,y,z,'Soft contact shadow');m.rotation.x=-Math.PI/2;m.castShadow=false;return m;}
function ring(g,x,y,z){const r=mesh(g,new THREE.RingGeometry(.045,.056,32),new THREE.MeshBasicMaterial({color:0xffd477,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}),x,y,z,'Storage handle focus');r.visible=false;r.castShadow=false;return r;}
function targetFor(furniture,root,floorX,groundY,floorZ,turn,p,label,kind,node,side=0){
  const dir=Math.cos(turn),dirX=Math.sin(turn),target={kind,label,floor:0,dir,dirX,amount:0,open:false,ring:node};
  // Koordinaterna följer handtaget när lådan glider ut; luckor öppnas runt ett eget gångjärn.
  Object.defineProperties(target,{
    x:{get(){return floorX+p[0]*dir+(p[2]+(kind==='drawer'?.23*this.amount:0))*dirX;}},
    y:{value:groundY+p[1]},
    z:{get(){return floorZ-p[0]*dirX+(p[2]+(kind==='drawer'?.23*this.amount:0))*dir;}}
  });
  if(kind==='drawer')target.slide=root;else target.hinges=[{pivot:root,side}];
  furniture.targets.push(target);return target;
}
function cabinet(parent,furniture,x,y,z,turn,W=.48,D=.54,H=.61,label='Kitchen cupboard'){
  const g=anchor(parent,x,y,z,turn),wood=0x9a6f45,frame=0x3f6257,front=0x8ea284;
  for(const s of [-1,1])b(g,wood,s*(W/2-.022),H/2,0,.044,H,D,'Cabinet side');
  b(g,wood,0,H/2,-D/2+.02,W-.08,H,.04,'Cabinet back');
  for(const h of [.025,H*.52,H-.03])b(g,wood,0,h,0,W-.08,.045,D-.04,'Cabinet shelf');
  const hinge=anchor(g,-W/2+.02,0,D/2+.012),leaf=anchor(hinge,0,0,0);
  b(leaf,frame,(W-.04)/2,H/2,0,W-.038,H-.04,.042,'Cabinet door');
  b(leaf,front,(W-.04)/2,H/2,.029,W-.13,H-.13,.024,'Inset door panel');
  pipe(leaf,0xc2a05a,[[W-.11,H-.17,.048],[W-.11,H-.17,.081],[W-.11,H-.30,.081],[W-.11,H-.30,.048]],.008,'Brass pull');
  const node=ring(g,W/2-.09,H-.235,D/2+.112);
  targetFor(furniture,hinge,x,y,z,turn,[W/2-.09,H-.235,D/2+.112],label,'cupboard',node,-1);
  return g;
}
function drawers(parent,furniture,x,y,z,turn,W=.48,D=.46){
  const g=anchor(parent,x,y,z,turn),wood=0x9a6f45,front=0xc79c66;
  for(const s of [-1,1])b(g,wood,s*(W/2-.022),.36,0,.044,.66,D,'Vanity side');
  b(g,wood,0,.36,-D/2+.02,W-.08,.66,.04,'Vanity rear');
  for(const h of [.065,.39,.69])b(g,wood,0,h,0,W-.08,.035,D-.04,'Vanity framework');
  for(let i=0;i<2;i++){
    const cy=.23+i*.30,slide=anchor(g,0,cy,.014);
    b(slide,front,0,-.09,0,W-.10,.025,D-.07,'Drawer base');
    for(const s of [-1,1])b(slide,front,s*(W/2-.06),-.02,0,.022,.14,D-.07,'Drawer side');
    b(slide,front,0,-.02,-D/2+.055,W-.12,.14,.026,'Drawer back');
    b(slide,wood,0,0,D/2-.01,W-.045,.25,.045,'Drawer face');
    b(slide,front,0,0,D/2+.02,W-.135,.175,.020,'Inset drawer face');
    pipe(slide,0xc2a05a,[[-.055,0,D/2+.032],[-.055,0,D/2+.061],[.055,0,D/2+.061],[.055,0,D/2+.032]],.009,'Brass drawer pull');
    const node=ring(slide,0,0,D/2+.085);
    targetFor(furniture,slide,x,y,z,turn,[0,cy,D/2+.099],i?'Top vanity drawer':'Bottom vanity drawer','drawer',node);
  }
  return g;
}
function basin(g,x,y,z,profile,rx,rz,n){
  const m=mesh(g,basinGeometry(profile),new THREE.MeshStandardMaterial({color:paint(0xefe3c8),roughness:.27,side:THREE.DoubleSide}),x,y,z,n);m.scale.set(rx,1,rz);return m;
}
export function cottageSink(g,ground){
  const x=.52,z=4.52,metal=new THREE.MeshStandardMaterial({color:paint(0xaeb4b3),roughness:.30,metalness:.50,side:THREE.DoubleSide});
  const m=mesh(g,basinGeometry([[0,0],[.64,0],[.89,.025],[1,.11],[1,.115],[.92,.115],[.86,.095],[.66,.018],[0,.015]]),metal,x,ground+.785,z,'Recessed steel kitchen sink');m.scale.set(.20,1,.265);
  cylinder(g,0x33383a,x,ground+.806,z,.026,.008,'Sink drain');
  pipe(g,0xc2a05a,[[.27,ground+.90,z],[.27,ground+1.12,z],[.30,ground+1.18,z],[.44,ground+1.18,z],[.48,ground+1.13,z]],.018,'Kitchen mixer');
  cylinder(g,0xc2a05a,.28,ground+.947,z+.12,.03,.095,'Mixer handle');
}
function batchStatic(g,names){
  const groups=new Map();
  for(const m of [...g.children])if(m.isMesh&&!m.isInstancedMesh&&names.includes(m.name)){
    const k=m.geometry.uuid+'|'+m.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m);
  }
  for(const list of groups.values())if(list.length>1){
    const first=list[0],m=new THREE.InstancedMesh(first.geometry,first.material,list.length);m.name=first.name+' batch';m.castShadow=first.castShadow;m.receiveShadow=true;
    list.forEach((v,i)=>{v.updateMatrix();m.setMatrixAt(i,v.matrix);g.remove(v);});m.instanceMatrix.needsUpdate=true;g.add(m);
  }
}
export function cottageBathroom(g,ground,furniture){
  // Oförändrade mått: badtunna, toalett och tvättkommod står exakt i sina gamla kollisionsvolymer.
  const cream=0xefe3c8,bronze=0xc2a05a,ch=0xaeb4b3;
  const wood=0x9a6f45;
  // Badtunnans trästavar och mässingsband; urholkad insida i stället för en solid cylinder.
  const tub=mesh(g,basinGeometry([[0,0],[.94,0],[1,.64],[.985,.675],[.88,.675],[.85,.61],[.82,.16],[0,.16]]),new THREE.MeshStandardMaterial({color:paint(wood),roughness:.78,map:hotelTexture('wood'),side:THREE.DoubleSide}),5.62,ground,.84,'Hollow wooden bath tub');
  tub.scale.set(.55,1,.55);
  for(let i=0;i<28;i++){
    const a=2*Math.PI*i/28,r=.519;
    const m=b(g,i%3===0?0xc79c66:wood,5.62+Math.sin(a)*r,ground+.34,.84+Math.cos(a)*r,.106,.61,.038,'Tub stave');m.rotation.y=a;
  }
  for(const y of [.10,.51,.65]){
    const band=mesh(g,new THREE.TorusGeometry(.552,.014,6,40),cottageMaterial('detail',bronze),5.62,ground+y,.84,'Tub hoop');band.rotation.x=Math.PI/2;
  }
  const water=mesh(g,new THREE.CircleGeometry(.448,40),new THREE.MeshStandardMaterial({color:paint(0x8fb6bb),roughness:.2,metalness:.10}),5.62,ground+.34,.84,'Recessed bath water');water.rotation.x=-Math.PI/2;
  pipe(g,bronze,[[5.47,ground+.67,.36],[5.47,ground+.92,.36],[5.47,ground+.97,.47],[5.47,ground+.92,.54]],.018,'Tub spout');
  for(const x of [5.36,5.58])cylinder(g,bronze,x,ground+.72,.37,.036,.10,'Tub mixer');
  // Porslin och sits har riktig hålighet.
  const tx=4.31,tz=.70;
  b(g,cream,tx,ground+.44,.365,.36,.78,.18,'Cistern');
  b(g,cream,tx,ground+.845,.365,.38,.055,.20,'Cistern lid');
  cylinder(g,bronze,tx,ground+.882,.365,.027,.02,'Flush button');
  basin(g,tx,ground+.02,tz,[[0,0],[.85,0],[.85,.12],[.58,.22],[.72,.27],[0,.27]],.125,.16,'WC pedestal');
  basin(g,tx,ground+.26,tz,[[0,0],[.55,0],[.85,.07],[1,.16],[.94,.20],[.81,.20],[.70,.14],[.5,.072],[0,.04]],.188,.24,'Open WC bowl');
  basin(g,tx,ground+.461,tz,[[.92,0],[1,.01],[.99,.034],[.78,.034],[.74,.01],[.92,0]],.19,.24,'Open WC seat');
  const w=mesh(g,new THREE.CircleGeometry(1,32),new THREE.MeshStandardMaterial({color:paint(0x87a9ac),roughness:.16}),tx,ground+.32,tz,'WC water');w.rotation.x=-Math.PI/2;w.scale.set(.082,.10,1);
  drawers(g,furniture,6.02,ground,2.21,-Math.PI/2,.54,.48);
  b(g,wood,6.02,ground+.755,2.21,.50,.045,.58,'Vanity countertop');
  basin(g,6.02,ground+.78,2.21,[[0,0],[.58,0],[.87,.05],[1,.13],[.90,.145],[.80,.13],[.63,.068],[.35,.025],[0,.024]],.19,.235,'Hollow wash basin');
  pipe(g,ch,[[6.21,ground+.83,2.21],[6.21,ground+1.02,2.21],[6.11,ground+1.06,2.21],[6.05,ground+1.01,2.21]],.017,'Mixer');
  b(g,wood,6.24,ground+1.43,2.21,.032,.64,.50,'Mirror frame');
  b(g,0x9fc0c0,6.216,ground+1.43,2.21,.015,.54,.41,'Mirror glass');
  b(g,0x8ea284,5.14,ground+.025,2.0,.48,.025,.40,'Woven bath mat');
  pipe(g,bronze,[[4.00,ground+1.35,1.35],[4.02,ground+1.35,1.35],[4.02,ground+1.35,1.75],[4.00,ground+1.35,1.75]],.012,'Towel rail');
  for(let i=0;i<7;i++)b(g,0xe6dcc6,4.047+(i%2)*.012,ground+1.14,1.37+i*.052,.045,.4,.055,'Towel fold');
  // Halvhögt kakel på väggarna och takarmatur i den låga alkoven.
  for(let i=0;i<11;i++)for(let j=0;j<5;j++){
    const z=.31+i*.21,c=(i+j)%3===0?0x9fb3aa:0xdcd9c8;
    b(g,c,3.966,ground+.12+j*.208,z,.018,.201,.205,'Wall tile',false);
    b(g,c,6.264,ground+.12+j*.208,z,.018,.201,.205,'Wall tile',false);
  }
  cylinder(g,bronze,5.13,2.25,1.50,.15,.035,'Ceiling lamp rim');
  cylinder(g,cream,5.13,2.221,1.50,.13,.025,'Ceiling diffuser');
  const light=new THREE.PointLight(0xffe6c6,.64,3.0,1.6);light.position.set(5.15,2.16,1.50);g.add(light);
}
export function cottageFurniture(model,root,ground){
  const f=createHome2Furniture(model),g=root;
  // Samma GLB som hotellet. Varje möbel passar den befintliga blockeraren.
  const wd=space.wardrobe;f.wardrobe(g,wd.x,ground,wd.z,wd.w,wd.d);f.targets.at(-1).floor=0;
  const ns=space.nightstand,p=anchor(g,ns.x,0,ns.z,ns.turn);
  f.nightstand(p,0,ground,0);
  // Samma GLB/beslag men lådorna öppnas längs rummets nya fria långsida.
  for(const t of f.targets.slice(-2)){
    t.floor=0;t.dir=0;t.dirX=1;
    Object.defineProperties(t,{x:{get(){return ns.x+.29+.23*this.amount;}},z:{get(){return ns.z;}}});
  }
  f.targets.forEach(t=>{if(t.dirX===undefined)t.dirX=0;});
  // Två öppningsbara köksskåp, i de ursprungliga luckornas positioner.
  for(const z of [4.08,4.605,5.13,5.655])cabinet(g,f,.50,ground+.10,z,Math.PI/2,.48,.55,.68);
  for(const [x,z,w,d] of [[wd.x,wd.z,wd.w+.18,wd.d+.20],[ns.x,ns.z,.59,.56],[space.bed.x,space.bed.z,space.bed.d+.24,space.bed.w+.24],[space.dining.x,space.dining.z,1.16,1.5],[4.84,5.58,1.18,1.01]])shadow(g,x,ground+.009,z,w,d);
  cottageBathroom(g,ground,f);cottageSink(g,ground);batchStatic(g,['Tub stave','Wall tile','Towel fold']);
  return f;
}
export function cottageTarget(targets,x,z,p,ground=.16){
  if(!p||!Number.isFinite(p.yaw)||!Number.isFinite(p.pitch))return null;
  const a=[-Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch)];
  let best=null,score=.952;
  for(const t of targets){
    if((x-t.x)*(t.dirX||0)+(z-t.z)*t.dir<-.05)continue;
    const dx=t.x-x,dy=t.y-ground-1.65,dz=t.z-z,dist=Math.hypot(dx,dy,dz);
    if(dist<.05||Math.hypot(dx,dz)>1.35)continue;
    const dot=(a[0]*dx+a[1]*dy+a[2]*dz)/dist;if(dot>score){best=t;score=dot;}
  }return best;
}
