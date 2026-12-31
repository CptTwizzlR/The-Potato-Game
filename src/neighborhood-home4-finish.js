import * as THREE from 'three';
import {hotelTexture,hotelBox,hotelContactMaterial} from './neighborhood-hotel-finish.js';
import {basinGeometry} from './neighborhood-home2-bathroom.js';
const EYE=1.64;

// Villans palett: kalkputs, varm ek, terrakotta, dämpat salviagrönt och plommontextil.
const paint=c=>new THREE.Color(c).convertSRGBToLinear(),matCache=new Map();
const wood=new Set([0xb88650,0x845d39,0xbe905c,0xb98955,0xc19665,0xaf8050,0xba8d56,0x9c714a,0xd4b574,0x926e48,0xb38a51,0xd2bd98,0xd6c6a9,0xa77b4f,0x96673b,0x9b7856]);
const fabrics=new Set([0xb39a76,0x827394,0xb39591,0xbcaa93,0xa48b73,0x998ba2,0xdad1ba,0xe0d4b8,0xefe9d7,0xb7a276,0xd7c8a9,0xc0ad8e]);
const metal=new Set([0x4f5654,0x48504f,0x7b7f75,0xaeb5b0,0x64716f,0xbcae90,0xc3a068,0xd2ac62,0x5c5b53]);
export function villaMaterial(c){
 if(!matCache.has(c)){
  let kind=wood.has(c)?'wood':fabrics.has(c)?'fabric':metal.has(c)?'metal':'plaster';
  // Terrakottans mjuka kornighet, utan plastglans.
  if([0xaa6745,0xa65d3b,0x8e8576,0x948a79,0xa39784,0x998e7c].includes(c))kind='stone';
  matCache.set(c,new THREE.MeshStandardMaterial({color:paint(c),roughness:kind==='metal'?.38:kind==='fabric'?.96:kind==='wood'?.72:.90,metalness:kind==='metal'?.43:0,map:kind==='metal'?null:hotelTexture(kind),emissive:c===0xffe6a1?0xffdda0:0,emissiveIntensity:c===0xffe6a1?.24:0}));
 }return matCache.get(c);
}
export const villaGlass=new THREE.MeshStandardMaterial({color:paint(0xacc5c2),roughness:.19,metalness:.06,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide});
const white=new THREE.MeshStandardMaterial({color:paint(0xf1eee4),roughness:.24,side:THREE.DoubleSide}),chrome=new THREE.MeshStandardMaterial({color:paint(0xa6afb0),roughness:.27,metalness:.62}),water=new THREE.MeshStandardMaterial({color:paint(0xb5c4c0),roughness:.32,metalness:.05});
function mesh(g,geo,mat,x,y,z,name){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(name)m.name=name;m.castShadow=!mat.transparent;m.receiveShadow=true;g.add(m);return m;}
function box(g,c,x,y,z,w,h,d,name,bevel=true){const m=typeof c==='number'?villaMaterial(c):c;return mesh(g,hotelBox(w,h,d,bevel),m,x,y,z,name);}
function cyl(g,c,x,y,z,r,h,name){return mesh(g,new THREE.CylinderGeometry(r,r,h,24),typeof c==='number'?villaMaterial(c):c,x,y,z,name);}
function pipe(g,mat,points,r,name){return mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),20,r,10,false),mat,0,0,0,name);}
function oval(g,profile,x,y,z,rx,rz,name,mat=white){const m=mesh(g,basinGeometry(profile),mat,x,y,z,name);m.scale.set(rx,1,rz);return m;}
export function villaShadow(g,x,z,w,d,y=.023){const m=mesh(g,new THREE.PlaneGeometry(w,d),hotelContactMaterial(),x,y,z,'Furniture contact shadow');m.rotation.x=-Math.PI/2;m.castShadow=false;return m;}
export function villaDresser(parent,furniture,x,z,W,D,floor,turn=0){
 const g=new THREE.Group();g.name='Villa oak chest of drawers';g.position.set(x,0,z);g.rotation.y=turn;parent.add(g);
 for(const side of [-1,1]){box(g,0x845d39,side*(W/2-.022),.48,0,.044,.84,D);for(const q of [-1,1])box(g,0x845d39,side*(W/2-.075),.065,q*(D/2-.07),.09,.13,.09);}
 box(g,0x845d39,0,.48,-D/2+.02,W-.08,.84,.04);
 box(g,0xb88650,0,.932,0,W+.02,.055,D+.015);
 for(let i=0;i<4;i++)box(g,0x845d39,0,.125+i*.246,0,W-.08,.035,D-.05);
 const dir=Math.cos(turn),dirX=Math.sin(turn);
 for(let i=0;i<3;i++){
  const y=.25+i*.246,slide=new THREE.Group();slide.position.set(0,y,.014);g.add(slide);
  box(slide,0xb88650,0,-.09,0,W-.12,.027,D-.07);
  for(const a of [-1,1])box(slide,0xb88650,a*(W/2-.070),-.022,0,.025,.16,D-.073);
  box(slide,0xb88650,0,-.022,-D/2+.065,W-.13,.16,.026);
  box(slide,0x9c714a,0,0,D/2-.01,W-.045,.222,.045);
  box(slide,0xb88650,0,0,D/2+.019,W-.13,.157,.021);
  pipe(slide,chrome,[[-.055,0,D/2+.035],[-.055,0,D/2+.057],[.055,0,D/2+.057],[.055,0,D/2+.035]],.009,'Brass drawer pull');
  const ring=mesh(slide,new THREE.RingGeometry(.047,.058,32),new THREE.MeshBasicMaterial({color:0xffd477,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}),0,0,D/2+.072,'Dresser focus');ring.visible=false;
  furniture.targets.push({kind:'drawer',floor,label:['Bottom dresser drawer','Middle dresser drawer','Top dresser drawer'][i],get x(){return x+dirX*(D/2+.086+.23*this.amount);},y,get z(){return z+dir*(D/2+.086+.23*this.amount);},dir,dirX,ring,slide,amount:0,open:false});
 }
 villaShadow(parent,x,z,W+.3,D+.25);
}
// Lokal siktning i Home 4:s koordinater (ingen rotation på husets root i kvarteret).
export function villaFurnitureTarget(targets,floor,x,z,aim){
 if(!aim||!Number.isFinite(aim.yaw)||!Number.isFinite(aim.pitch))return null;
 const direction=[-Math.sin(aim.yaw)*Math.cos(aim.pitch),Math.sin(aim.pitch),-Math.cos(aim.yaw)*Math.cos(aim.pitch)];
 let best=null,score=.952;
 for(const t of targets){
  if(t.floor!==floor||(z-t.z)*t.dir+(x-t.x)*(t.dirX||0)<-.05)continue;
  const dx=t.x-x,dy=t.y-EYE,dz=t.z-z,dist=Math.hypot(dx,dy,dz);
  if(dist<.05||Math.hypot(dx,dz)>1.35)continue;
  const dot=(direction[0]*dx+direction[1]*dy+direction[2]*dz)/dist;if(dot>score){best=t;score=dot;}
 }
 return best;
}
// Kompakt, beboeligt badrum: samma reserverade 1,65 × 1,79 m som den tidigare villaskissen.
export function buildVillaBathroom(parent,x0,z0,W,D,furniture){
 const g=new THREE.Group();g.position.set(x0,0,z0);g.name='Villa · compact bathroom';parent.add(g);
 const shades=[0xc9cbc0,0xd4d3c8,0xdedbcf,0xbfc6bc],floor=[0xb0b4a8,0xa3ada2,0xaeb3a8];
 box(g,0xa9aea3,W/2,.006,D/2,W-.10,.012,D-.10,'Grout subfloor',false);
 for(let x=.075,i=0;x<W-.075;x+=.245,i++)for(let z=.075,j=0;z<D-.075;z+=.245,j++){
  let a=Math.min(W-.075,x+.239),b=Math.min(D-.075,z+.239);if(a>x&&b>z)box(g,floor[(i+j*2)%3],(x+a)/2,.019,(z+b)/2,a-x,.019,b-z,'Floor tile',false);
 }
 for(let x=.075,i=0;x<W-.075;x+=.22,i++)for(let y=.02,j=0;y<1.38;y+=.20,j++){
  const a=Math.min(W-.075,x+.215);if(a>x)box(g,j===5?0x83978e:shades[(i+j)%4],(x+a)/2,y+.095,.181,a-x,.19,.018,'Wall tile',false);
 }
 for(let z=.09,i=0;z<D-.075;z+=.22,i++)for(let y=.02,j=0;y<(z> D-.85?2.12:1.38);y+=.20,j++){
  const a=Math.min(D-.075,z+.215);if(a>z)box(g,j===5?0x83978e:shades[(i+j)%4],.181,y+.095,(z+a)/2,.018,.19,a-z,'Shower tile',false);
 }
 // Keramiken ligger framför puts/riktig väggkärna, inte bakom den.
 box(g,0xb6b8ad,W/2,.61,.163,W-.14,1.20,.017,'Back grout',false);
 box(g,0xb6b8ad,.163,.61,D/2,.017,1.20,D-.14,'Side grout',false);
 box(g,0xb6b8ad,W-.085,.61,D/2,.018,1.20,D-.14,'Partition grout',false);
 for(let z=.09,i=0;z<D-.075;z+=.22,i++)for(let y=.02,j=0;y<1.38;y+=.20,j++){
  const a=Math.min(D-.075,z+.215);if(a>z)box(g,j===5?0x83978e:shades[(i+j)%4],W-.105,y+.095,(z+a)/2,.018,.19,a-z,'Partition tile',false);
 }
 // Den kompakta toaletten har en separat cistern och verkligt öppet porslin.
 const tx=.37,tz=.45;
 oval(g,[[0,0],[.8,0],[.95,.035],[.62,.16],[.9,.25],[0,.25]],tx,.025,tz,.125,.155,'WC pedestal');
 box(g,white,tx,.45,.17,.35,.65,.16,'WC cistern');
 box(g,white,tx,.792,.17,.37,.045,.18,'Cistern top');cyl(g,chrome,tx,.822,.17,.026,.013,'Flush');
 oval(g,[[0,0],[.52,0],[.80,.05],[1,.155],[.98,.20],[.85,.204],[.74,.17],[.57,.087],[.25,.04],[0,.04]],tx,.26,tz,.194,.232,'Open toilet bowl');
 oval(g,[[.92,0],[1,.014],[.98,.036],[.78,.036],[.74,.018],[.92,0]],tx,.463,tz,.197,.235,'Oval seat');
 const surf=mesh(g,new THREE.CircleGeometry(1,32),water,tx,.321,tz,'Recessed water');surf.rotation.x=-Math.PI/2;surf.scale.set(.088,.09,1);
 // Träkommod, rymlig oval tvättskål och väggspegel.
 const vx=W-.34,vz=.47;
 const vg=new THREE.Group();vg.position.set(vx,0,vz);g.add(vg);vg.name='Villa vanity';
 for(const side of [-1,1])box(vg,0xc5b298,side*.227,.40,0,.043,.65,.40,'Vanity side');
 box(vg,0xc5b298,0,.40,-.18,.41,.65,.036,'Vanity back');
 for(const y of [.083,.387,.65])box(vg,0x9c714a,0,y,0,.411,.036,.38,'Vanity partition');
 for(let i=0;i<2;i++){
  const cy=.265+i*.24,slide=new THREE.Group();slide.position.set(0,cy,.014);vg.add(slide);
  box(slide,0xb88650,0,-.076,0,.37,.025,.32,'Vanity drawer bottom');
  for(const a of [-1,1])box(slide,0xb88650,a*.176,-.016,0,.023,.13,.32,'Vanity drawer side');
  box(slide,0xb88650,0,-.016,-.15,.35,.13,.026,'Vanity drawer rear');
  if(i)box(slide,0xb88650,0,-.016,0,.02,.13,.31,'Vanity drawer divider');
  box(slide,0xd5c8ae,0,0,.194,.44,.215,.035,'Vanity panel');box(slide,0xb39a76,0,0,.217,.35,.15,.016,'Inset panel');
  pipe(slide,chrome,[[-.055,.045,.236],[-.055,.045,.254],[.055,.045,.254],[.055,.045,.236]],.007,'Vanity handle');
  const ring=mesh(slide,new THREE.RingGeometry(.045,.056,32),new THREE.MeshBasicMaterial({color:0xffd477,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}),0,.045,.271,'Vanity drawer focus');ring.visible=false;
  furniture?.targets.push({kind:'drawer',floor:0,label:i?'Top vanity drawer':'Bottom vanity drawer',x:x0+vx,y:cy+.045,get z(){return z0+vz+.014+.271+.23*this.amount;},dir:1,ring,slide,amount:0,open:false});
 }
 box(g,0x9c714a,vx,.74,vz,.51,.045,.41,'Oak counter');
 oval(g,[[0,0],[.55,.006],[.85,.043],[1,.11],[.94,.137],[.83,.13],[.67,.073],[.36,.028],[0,.025]],vx,.762,vz,.241,.190,'Hollow wash basin');
 cyl(g,chrome,vx,.791,vz,.021,.008,'Drain');
 pipe(g,chrome,[[vx,.906,.30],[vx,.99,.30],[vx,1.016,.36],[vx,1.016,.42],[vx,.99,.43]],.017,'Mixer');
 box(g,0x9c714a,vx,1.43,.204,.48,.61,.038,'Mirror frame');
 box(g,0x8ca4a7,vx,1.43,.230,.415,.55,.015,'Mirror glass');
 // Duschkar med äkta transparenta glasväggar, handtag och taksil i befintlig hörna.
 const sx=.42,sz=D-.44;
 box(g,white,sx,.069,sz,.60,.13,.64,'Rounded shower tray');
 box(g,0x9ba9a4,sx,.14,sz,.52,.014,.56,'Shower floor',false);
 cyl(g,chrome,sx,.151,sz,.039,.008,'Drain grate');
 box(g,villaGlass,.72,1.00,sz,.014,1.72,.60,'Glass side',false);
 box(g,villaGlass,sx,1.00,sz-.31,.60,1.72,.014,'Glass shower front',false);
 for(const z of [sz-.31,sz+.30])box(g,chrome,.72,1, z,.028,1.75,.028,'Glass profile');
 for(const y of [.14,1.87]){box(g,chrome,.72,y,sz,.028,.028,.62,'Glass rail');box(g,chrome,sx,y,sz-.31,.61,.028,.028,'Glass rail');}
 pipe(g,chrome,[[.17,.92,sz+.17],[.17,1.71,sz+.17],[.18,1.81,sz+.14],[.32,1.81,sz+.11]],.015,'Shower riser');
 cyl(g,chrome,.32,1.79,sz+.11,.083,.025,'Shower head');
 pipe(g,chrome,[[.17,.96,sz+.15],[.30,.72,sz+.10],[.32,.53,sz+.07],[.42,.65,sz+.05],[.42,1.36,sz+.18]],.010,'Shower hose');
 cyl(g,chrome,.42,1.40,sz+.18,.021,.15,'Hand shower');
 const head=cyl(g,chrome,.42,1.50,sz+.14,.042,.022,'Hand shower plate');head.rotation.x=Math.PI/3;
 pipe(g,chrome,[[.62,.91,sz-.32],[.62,.91,sz-.36],[.62,1.10,sz-.36],[.62,1.10,sz-.32]],.011,'Shower pull');
 box(g,0x83978e,1.04,.037,1.34,.40,.025,.39,'Textile mat');
 const light=new THREE.PointLight(0xffe8c8,.35,2.7,1.5);light.position.set(W/2,2.18,D/2);g.add(light);
 return g;
}
