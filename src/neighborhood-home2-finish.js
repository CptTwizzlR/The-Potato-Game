import * as THREE from 'three';
import {finishTexture} from './neighborhood-home3-finish.js';
import {hotelTexture} from './neighborhood-hotel-finish.js';
import {loadHotelFurnitureScene} from './neighborhood-hotel-assets.js';
import {normalizeQuantizedPosition} from './neighborhood-home3-asset.js';

// Samma materialfamilj och Blender-möbler som hotellet, med egen kulörpalett för bostaden.
const mats=new Map(),paint=c=>new THREE.Color(c).convertSRGBToLinear();
const red=new Set([0x9e4c3a,0xa34d3b,0xa6523f,0x9c4636,0xa14b39,0xac5843,0x9f4b39]);
const wood=new Set([0xb18458,0xa87c50,0x92734e,0xc6a273,0xd1bb93,0xbf9a70,0xb88b60,0x8d6c4a,0xccac81,0xa78a66,0xbb9564,0xc7a779,0xc4a177,0xb89668,0xbe9b70,0x986c42,0x977751,0x9b7856]);
const cloth=new Set([0xdeceb1,0x7d9273,0x6f8796,0x667f8b,0x788e98,0x94a9ae,0xd3c0a3,0x9f6549,0xb49b77,0x80977c,0x7894a7,0xb5c6bf,0xc6a27c,0xf0e8d6]);
const metal=new Set([0x626e6b,0x555e58,0xb99b61,0x5e6664,0xabb7b2]);
export function home2Material(c,alpha=1){
 const key=c+'|'+alpha;if(!mats.has(key)){
  const kind=alpha<1?'glass':wood.has(c)||red.has(c)?'wood':cloth.has(c)?'fabric':'paint';
  const rough=alpha<1?.29:metal.has(c)?.42:cloth.has(c)?.94:wood.has(c)?.72:.84;
  mats.set(key,new THREE.MeshStandardMaterial({color:paint(c),roughness:rough,metalness:metal.has(c)?.40:alpha<1?.04:0,map:kind==='wood'?hotelTexture('wood'):kind==='paint'?hotelTexture('plaster'):finishTexture(kind),transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,side:alpha<1?THREE.DoubleSide:THREE.FrontSide}));
 }return mats.get(key);
}
const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(g,c,x,y,z,w,h,d){
 const m=new THREE.Mesh(boxGeo,home2Material(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;g.add(m);return m;
}
function pivot(g,x,y,z,turn=0){const p=new THREE.Group();p.position.set(x,y,z);p.rotation.y=turn;g.add(p);return p;}
function ring(g,x,y,z,r){const m=new THREE.Mesh(new THREE.RingGeometry(r,r+.011,32),new THREE.MeshBasicMaterial({color:0xffd477,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));m.position.set(x,y,z);m.visible=false;g.add(m);return m;}
export function createHome2Furniture(model){
 const parts=[],targets=[];let pulse=0;
 function part(group,asset,scale=[1,1,1],tint=null){parts.push({group,asset,scale,tint});return group;}
 function staticPart(fallback,asset,x,y,z,scale,turn=0,tint=null){
  // Fallbacken ligger redan på rätt plats; dölj bara när hela GLB:n har installerats.
  parts.push({group:pivot(fallback,x,y,z,turn),fallback,asset,scale,tint,external:true});
 }
 function wardrobe(parent,x,y,z,W,D,turn=0){
  const g=pivot(parent,x,y,z,turn),shell=pivot(g,0,0,0),sx=W/.70,sz=D/.51;
  const s=pivot(shell,0,0,0);s.scale.set(sx,1,sz);
  for(const a of [-1,1])box(s,0xb18458,a*.30,.99,0,.045,1.75,.46);
  box(s,0x8d6c4a,0,.99,-.207,.56,1.75,.045);
  for(const h of [.19,.43,1.48,1.80])box(s,0xb18458,0,h,0,.57,.047,.44);
  box(s,0xc7a779,0,1.89,0,.70,.09,.51);box(s,0xa87c50,0,.12,0,.69,.15,.50);
  part(shell,'Wardrobe',[sx,1,sz]);
  const hinges=[];
  for(const side of [-1,1]){
   const h=pivot(g,side*.305*sx,0,.239*sz),body=pivot(h,0,0,0),p=pivot(body,0,0,0);p.scale.set(-side*sx,1,sz);
   box(p,0xb18458,.15,.98,0,.295,1.52,.045);
   for(const [cy,hh] of [[.57,.60],[1.38,.67]]){box(p,0x8d6c4a,.15,cy,.026,.245,hh,.016);box(p,0xc7a779,.15,cy,.037,.203,hh-.075,.020);}
   box(p,0xb99b61,.261,1.02,.066,.052,.052,.045);
   part(body,'WardrobeDoor',[-side*sx,1,sz]);hinges.push({pivot:h,side});
  }
  const r=ring(g,0,1.07,.335*sz,.065);
  targets.push({kind:'wardrobe',label:'Wardrobe',floor:1,x,y:y+1.07,z:z+Math.cos(turn)*.335*sz,dir:Math.cos(turn),ring:r,hinges,amount:0,open:false});
 }
 function cupboard(parent,x,y,z){
  const g=pivot(parent,x,y,z),W=.68,H=.49,D=.30;
  // Riktigt ihålig stomme, hyllplan och ramfronter.
  for(const a of [-1,1])box(g,0x657b55,a*(W/2-.022),0,0,.044,H,D);
  for(const h of [-H/2+.022,0,H/2-.022])box(g,0xaab39d,0,h,0,W-.08,.044,D-.02);
  box(g,0x657b55,0,0,-D/2+.018,W-.07,H-.05,.036);
  const hinge=pivot(g,-W/2+.018,0,D/2+.012),leaf=pivot(hinge,0,0,0);
  box(leaf,0xc9d1bc,W/2-.018,0,0,W-.035,H-.04,.042);
  box(leaf,0x829181,W/2-.018,0,.026,W-.12,H-.12,.022);
  box(leaf,0xc9d1bc,W/2-.018,0,.04,W-.18,H-.18,.018);
  box(leaf,0xb99b61,W-.112,-.14,.065,.08,.024,.035);
  const r=ring(g,W/2-.125,-.14,D/2+.09,.051);
  targets.push({kind:'cupboard',label:'Kitchen cupboard',floor:0,x:x+W/2-.125,y:y-.14,z:z+D/2+.09,dir:1,ring:r,hinges:[{pivot:hinge,side:-1}],open:false,amount:0});
 }
 function nightstand(parent,x,y,z){
  const g=pivot(parent,x,y,z),shell=pivot(g,0,0,0);
  for(const a of [-1,1])box(shell,0xb18458,a*.188,.335,0,.044,.515,.38);
  box(shell,0x8d6c4a,0,.335,-.174,.34,.50,.035);
  for(const [cy,hh] of [[.125,.075],[.345,.033],[.592,.075]])box(shell,0xb18458,0,cy,0,.42,hh,.40);
  part(shell,'Nightstand');
  for(let j=0;j<2;j++){
   const h=j===0?.455:.255,slide=pivot(g,0,h,.014),body=pivot(slide,0,0,0);
   box(body,0xb18458,0,-.077,-.012,.338,.024,.314);
   for(const a of [-1,1])box(body,0xb18458,a*.159,-.008,-.012,.021,.129,.312);
   box(body,0xa87c50,0,-.008,-.158,.32,.13,.025);
   box(body,0xb18458,0,0,.17,.377,.169,.045);box(body,0xb99b61,0,0,.239,.14,.026,.067);
   part(body,'NightDrawer');const r=ring(slide,0,0,.276,.049);
   targets.push({kind:'drawer',label:j===0?'Top bedside drawer':'Bottom bedside drawer',floor:1,x,y:y+h,get z(){return z+.29+.23*this.amount;},dir:1,ring:r,slide,amount:0,open:false});
  }
 }
 function update(dt){pulse+=dt;for(const t of targets){
  const target=t.open?1:0;t.amount+=Math.sign(target-t.amount)*Math.min(Math.abs(target-t.amount),dt*(t.kind==='drawer'?4.5:3.2));
  if(t.slide)t.slide.position.z=.014+.23*t.amount;
  else for(const h of t.hinges)h.pivot.rotation.y=h.side*t.amount*t.amount*(3-2*t.amount)*Math.PI*.56;
  if(t.ring.visible)t.ring.scale.setScalar(1+.12*Math.sin(pulse*5));
 }}
 function focus(t){for(const a of targets)a.ring.visible=a===t;}
 function install(scene){
  if(model.furnitureReady)return true;
  const replacements=parts.map(p=>{
   const source=scene.getObjectByName(p.asset);if(!source)throw Error('Missing Home 2 furniture: '+p.asset);
   const v=source.clone(true);v.position.set(0,0,0);v.rotation.set(0,0,0);v.scale.set(...p.scale);
   v.name='Home 2 · '+p.asset;
   v.traverse(m=>{if(!m.isMesh)return;normalizeQuantizedPosition(m.geometry);m.castShadow=!m.material.transparent;m.receiveShadow=true;
    const recolor=mat=>{if(!p.tint||!mat.name.startsWith('HotelTint'))return mat;const c=mat.clone();c.color=paint(p.tint);return c;};
    m.material=Array.isArray(m.material)?m.material.map(recolor):recolor(m.material);
   });return {p,v};
  });
  for(const {p,v} of replacements){
   for(const c of (p.fallback||p.group).children)if(c!==p.group)c.visible=false;
   p.group.add(v);
  }
  model.furnitureReady=true;return true;
 }
 function load(){if(typeof window==='undefined')return Promise.resolve(false);return loadHotelFurnitureScene().then(g=>model.root.parent?install(g.scene):false).catch(e=>{console.warn('Home 2 furniture could not load; using fallback.',e);return false;});}
 return {parts,targets,staticPart,wardrobe,cupboard,nightstand,update,focus,install,load};
}

// Välj samlingsmålets faktiska handtag på rätt våning, framifrån och inom räckvidd.
export function home2FurnitureTarget(targets,local,p){
 if(!Number.isFinite(p.yaw)||!Number.isFinite(p.pitch))return null;
 let best=null,score=.952;
 // Huset har rotation PI i kvarteret: lokal riktning är negationen av världens X/Z.
 const ax=Math.sin(p.yaw)*Math.cos(p.pitch),ay=Math.sin(p.pitch),az=Math.cos(p.yaw)*Math.cos(p.pitch);
 for(const t of targets){
  if(t.floor!==(p.homeFloor||0)||(local.z-t.z)*t.dir<-.04)continue;
  const dx=t.x-local.x,dy=t.y-((t.floor?2.55:.16)+1.65),dz=t.z-local.z,dist=Math.hypot(dx,dy,dz);
  if(dist<.05||Math.hypot(dx,dz)>1.35)continue;
  const dot=(ax*dx+ay*dy+az*dz)/dist;if(dot>score){best=t;score=dot;}
 }return best;
}
