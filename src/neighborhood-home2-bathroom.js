import * as THREE from 'three';
import {home2Space as space} from './neighborhood-home12-space.js';
import {BufferGeometryUtils} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {hotelBox,hotelTexture,hotelContactMaterial} from './neighborhood-hotel-finish.js';

// Inredning inom Home 2:s redan reserverade badrumsutrymme.
// Siluetterna är verklig 3D-geometri: urholkat porslin, böjda rör,
// rundade snickerier och separata glasprofiler. Ingen spelstatus här.
const paint=c=>new THREE.Color(c).convertSRGBToLinear();
const make=(c,rough=.8,extra={})=>new THREE.MeshStandardMaterial({color:paint(c),roughness:rough,...extra});
const ceramic=make(0xf1eee4,.24,{side:THREE.DoubleSide});
const white=make(0xe4ded1,.35);
const chrome=make(0xa6afb0,.25,{metalness:.63});
const darkMetal=make(0x646c69,.34,{metalness:.42});
const rubber=make(0x445252,.85);
const water=make(0xb5c4c0,.16,{metalness:.09});
const timber=make(0xa37c54,.72,{map:hotelTexture('wood')});
const sage=make(0x829181,.77,{map:hotelTexture('plaster')});
const sageInset=make(0x9dab98,.8,{map:hotelTexture('plaster')});
const brass=make(0xb99b61,.34,{metalness:.54});
const slate=make(0x9fa7a1,.87,{map:hotelTexture('stone')});
const grout=make(0xb6b8ad,.93);
const fabric=make(0x708d96,.96,{map:hotelTexture('fabric')});
const linen=make(0xdacdb2,.93,{map:hotelTexture('fabric')});
const glass=make(0xb8cecc,.15,{transparent:true,opacity:.17,depthWrite:false,side:THREE.DoubleSide,metalness:.06});
const mirror=make(0x9eafb2,.16,{metalness:.31});
const lamp=make(0xffefd1,.42,{emissive:0xffe6b1,emissiveIntensity:.42});

function mesh(g,geometry,mat,x,y,z,name='Bathroom detail'){
 const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);m.name=name;m.castShadow=!mat.transparent;m.receiveShadow=true;g.add(m);return m;
}
function b(g,mat,x,y,z,w,h,d,name,bevel=true){return mesh(g,hotelBox(w,h,d,bevel),mat,x,y,z,name);}
function cyl(g,mat,x,y,z,r,h,name,rt=r){return mesh(g,new THREE.CylinderGeometry(rt,r,h,28,1),mat,x,y,z,name);}
function pipe(g,mat,points,r,name){
 const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 return mesh(g,new THREE.TubeGeometry(path,24,r,10,false),mat,0,0,0,name);
}
// Profilen löper från ytterbotten, över läppen och tillbaka ned i skålen.
// Den inre ytan har faktisk volym och avlopp, inte en ogenomskinlig kupol.
export function basinGeometry(profile){
 const pts=profile.map(([r,y])=>new THREE.Vector2(r,y));return new THREE.LatheGeometry(pts,48);
}
function basin(g,profile,x,y,z,sx,sz,name){
 const m=mesh(g,basinGeometry(profile),ceramic,x,y,z,name);m.scale.set(sx,1,sz);return m;
}
function contact(g,x,y,z,w,d){
 const m=mesh(g,new THREE.PlaneGeometry(w,d),hotelContactMaterial(),x,y,z,'Soft contact shadow');m.rotation.x=-Math.PI/2;m.castShadow=false;return m;
}
function bottle(g,x,y,z,bodyMat,h=.12,r=.035){
 cyl(g,bodyMat,x,y+h*.45,z,r,h*.9,'Bottle',r*.92);
 cyl(g,white,x,y+h*.94,z,r*.57,h*.18,'Bottle cap');
 b(g,white,x,y+h*.45,z,r*1.3,h*.35,.006,'Paper label',false);
}
export function buildHome2Bathroom(parent,ground,furniture=null){
 const root=new THREE.Group();root.name='Home 2 · refined bathroom';root.position.y=ground;parent.add(root);
 const g=root;
 // Sätt klinker mellan väggarna utan att gå utanför befintlig rumsgräns.
 b(g,grout,5.935,.005,(.20+space.bathEnd)/2,2.73,.012,space.bathEnd-.20,'Grout subfloor',false);
 const tiles=[0xa8afa5,0xa0aaa1,0xb0b5ac,0x9da79f,0xabb1a6].map(c=>make(c,.84,{map:hotelTexture('stone')}));
 for(let i=0,x=4.57;x<7.30-.008;x+=.275,i++)for(let j=0,z=.20;z<space.bathEnd-.008;z+=.275,j++){
  const W=Math.min(.270,7.30-x),D=Math.min(.270,space.bathEnd-z);
  b(g,tiles[(i*3+j*2)%tiles.length],x+W/2,.017,z+D/2,W,.016,D,'Stone floor tile',false);
 }
 const wallTiles=[0xdcd9cc,0xe3ded0,0xd4d5c9,0xd9d8cd].map(c=>make(c,.58,{map:hotelTexture('plaster')}));
 const stripe=[0x738a83,0x82968e,0x9aa99b].map(c=>make(c,.46));
 // Våtväggarna får skarvar och diskret salviegrön bård. Glasfönstret bevaras.
 b(g,grout,5.935,.597,.239,2.73,1.19,.014,'Grout backing',false);
 for(const [a,c,y0,y1] of [[6.16,6.45,1.19,2.17],[7.03,7.3,1.19,2.17],[6.45,7.03,2.10-ground,2.17]]){
  b(g,grout,(a+c)/2,(y0+y1)/2,.239,c-a,y1-y0,.014,'Grout around real window',false);
 }
 b(g,grout,7.263,.597,(.27+space.bathEnd)/2,.014,1.19,space.bathEnd-.27,'Grout backing',false);
 b(g,grout,7.263,1.68,.73,.014,.98,.92,'Wet wall grout',false);
 b(g,grout,4.583,.597,(.21+space.bathEnd)/2,.014,1.19,space.bathEnd-.21,'Side wall grout',false);
 for(let i=0,z=.23;z<space.bathEnd-.008;z+=.23,i++)for(let j=0,y=.02;y<1.18;y+=.20,j++){
  const zz=Math.min(space.bathEnd,z+.224),yy=Math.min(1.19,y+.194);
  b(g,j===5?stripe[i%3]:wallTiles[(i*3+j)%4],4.598,(y+yy)/2,(z+zz)/2,.022,yy-y,zz-z,'Shower wall tile',false);
 }

 function backTile(x0,x1,y0,y1,mat){
  b(g,mat,(x0+x1)/2,(y0+y1)/2,.255,x1-x0,y1-y0,.022,'Back wall tile',false);
 }
 for(let i=0,x=4.56;x<7.30-.008;x+=.23,i++)for(let j=0,y=.02;y<2.17-.008;y+=.20,j++){
  const xx=Math.min(x+.224,7.30),yy=Math.min(y+.194,2.17),wet=x>=6.16;
  if(!wet&&y>1.16)continue;
  // Befintlig fönsteröppning: x 6,45–7,03 och y 1,35–2,10 i huskoordinater.
  if(xx>6.45&&x<7.03&&yy>1.35-ground&&y<2.10-ground)continue;
  backTile(x,xx,y,yy,j===5?stripe[i%3]:wallTiles[(i+j*2)%4]);
 }
 for(let i=0,z=.27;z<space.bathEnd-.008;z+=.23,i++)for(let j=0,y=.02;y<2.17-.008;y+=.20,j++){
  const zz=Math.min(space.bathEnd,z+.224),yy=Math.min(2.17,y+.194);if(z>1.19&&y>1.16)continue;
  b(g,j===5?stripe[i%3]:wallTiles[(i*3+j)%4],7.247,(y+yy)/2,(z+zz)/2,.022,yy-y,zz-z,'Shower wall tile',false);
 }
 // Den lilla kommoden är anpassad till samma 55 × 42 cm kollisionsyta.
 const vx=5.025,vz=.56;
 contact(g,vx,.027,vz,.75,.66);
 const vanity=new THREE.Group();vanity.name='Rounded vanity carcass';vanity.position.set(vx,0,vz);g.add(vanity);
 for(const side of [-1,1]){
  b(vanity,sage,side*.248,.395,0,.044,.67,.40,'Vanity cabinet side');
  for(const z of [-.14,.14])b(vanity,timber,side*.21,.065,z,.065,.13,.065,'Vanity foot');
 }
 b(vanity,sage,0,.395,-.18,.45,.67,.038,'Vanity cabinet back');
 for(const y of [.083,.435,.708])b(vanity,sage,0,y,0,.45,.040,.38,'Drawer partition');
 b(vanity,timber,0,.725,0,.55,.050,.42,'Oak edge');
 // Två självständiga lådor som faktiskt är ihåliga; översta har grundare
 // förvaringsfack så avloppsstammen kan ligga bakom skåpet.
 for(const [j,cy,hh] of [[0,.57,.23],[1,.29,.27]]){
  const slide=new THREE.Group();slide.name=j===0?'Top vanity drawer':'Bottom vanity drawer';slide.position.set(0,cy,.014);vanity.add(slide);
  const D=j===0?.23:.32,back=.17-D,mid=(back+.17)/2;
  b(slide,timber,0,-hh/2+.033,mid,.40,.029,D,'Drawer bottom');
  for(const side of [-1,1])b(slide,timber,side*.194,-.017,mid,.021,hh-.075,D,'Drawer side');
  b(slide,timber,0,-.017,back,.39,hh-.075,.020,'Drawer rear');
  if(j===0)b(slide,timber,0,-.025,mid,.018,hh-.095,D-.022,'Small organizer partition');
  b(slide,sageInset,0,0,.194,.49,hh,.029,'Shaker vanity front');
  b(slide,sage,0,0,.214,.39,hh-.075,.020,'Recessed panel');
  for(const a of [-1,1])cyl(slide,brass,a*.055,.063,.239,.012,.026,'Pull mount').rotation.x=Math.PI/2;
  pipe(slide,brass,[[-.055,.063,.245],[-.055,.063,.264],[.055,.063,.264],[.055,.063,.245]],.008,'Rounded brass pull');
  const ring=mesh(slide,new THREE.RingGeometry(.047,.058,32),new THREE.MeshBasicMaterial({color:0xffd477,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}),0,.063,.281,'Vanity drawer focus');ring.visible=false;
  furniture?.targets.push({kind:'drawer',label:slide.name,floor:0,x:vx,y:ground+cy+.063,get z(){return vz+.014+.281+.23*this.amount;},dir:1,ring,slide,amount:0,open:false});
 }
 // Inbyggt handfat med djup skål och synligt metallavlopp.
 basin(g,[[0,0],[.44,0],[.66,.018],[.88,.065],[1,.126],[.98,.147],[.91,.158],[.83,.148],[.75,.114],[.60,.064],[.34,.039],[.04,.031],[0,.031]],vx,.758,vz,.253,.194,'Hollow ceramic wash basin');
 cyl(g,chrome,vx,.797,vz,.023,.007,'Sink drain');
 cyl(g,rubber,vx,.802,vz,.012,.004,'Drain inset');
 cyl(g,chrome,vx,.927,.393,.046,.026,'Tap flange');
 pipe(g,chrome,[[vx,.924,.393],[vx,.994,.393],[vx,1.045,.420],[vx,1.045,.500],[vx,1.022,.515]],.019,'Curved chrome spout');
 pipe(g,chrome,[[vx+.028,.952,.395],[vx+.080,.970,.393]],.009,'Mixer lever');
 b(g,timber,vx,1.37,.278,.52,.62,.045,'Bevelled oak mirror frame');
 b(g,mirror,vx,1.37,.307,.455,.55,.018,'Silvered mirror');
 // Tunn, dämpad ljusreflex i spegeln.
 const glint=make(0xe2e7df,.38,{transparent:true,opacity:.27,depthWrite:false});
 const reflection=b(g,glint,vx-.145,1.37,.319,.025,.51,.003,'Soft mirror highlight',false);reflection.rotation.z=-.08;
 b(g,darkMetal,vx,1.78,.30,.32,.045,.086,'Mirror lamp housing');
 b(g,lamp,vx,1.755,.344,.29,.035,.077,'Frosted vanity lamp');
 bottle(g,vx+.207,.819,.408,make(0x9b7856,.62),.095,.024);
 // WC – separat fot, cistern, oval skål, verklig sits, vattenyta långt under sitsen.
 const tx=5.75,tz=.78;
 contact(g,tx,.027,tz,.65,.75);
 basin(g,[[0,0],[.75,0],[.88,.025],[.84,.065],[.62,.135],[.66,.19],[.94,.235],[1,.27],[.18,.27],[0,.27]],tx,.025,tz,.139,.161,'Rounded WC pedestal');
 b(g,ceramic,tx,.45,.46,.38,.68,.22,'Soft cistern');
 b(g,ceramic,tx,.805,.46,.40,.05,.23,'Cistern lid');
 cyl(g,chrome,tx,.839,.46,.031,.013,'Dual flush button');
 cyl(g,darkMetal,tx+.012,.847,.46,.011,.005,'Flush divider');
 basin(g,[[0,0],[.45,0],[.69,.035],[.86,.090],[.98,.158],[1,.187],[.96,.204],[.84,.205],[.77,.19],[.68,.125],[.49,.065],[.25,.049],[0,.049]],tx,.264,tz,.218,.254,'Hollow toilet bowl');
 const seat=mesh(g,basinGeometry([[.92,0],[1,.012],[1,.030],[.94,.044],[.78,.043],[.74,.026],[.76,.009],[.92,0]]),white,tx,.466,tz,'Open oval toilet seat');seat.scale.set(.222,1,.257);
 const surface=mesh(g,new THREE.CircleGeometry(1,32),water,tx,.323,tz,'Recessed water surface');surface.rotation.x=-Math.PI/2;surface.scale.set(.103,.111,1);
 for(const x of [tx-.105,tx+.105])b(g,chrome,x,.485,.574,.069,.026,.067,'Seat hinges');
 // Hållare på cisternens sida, rulle och nedhängande papper.
 const holder=cyl(g,chrome,6.1,.535,.33,.017,.24,'Paper holder');holder.rotation.z=Math.PI/2;
 const roll=cyl(g,linen,6.08,.535,.34,.066,.12,'Toilet paper roll');roll.rotation.z=Math.PI/2;
 b(g,linen,6.085,.442,.396,.118,.145,.007,'Paper edge',false);
 // Duschkar med synligt avlopp och profilerat glas, inom tidigare duschens 83 × 88 cm.
 const sx=6.735,sz=.74;
 b(g,ceramic,sx,.056,sz,.83,.095,.88,'Rounded shower tray');
 b(g,slate,sx,.107,sz,.74,.012,.79,'Non-slip shower floor',false);
 for(const x of [6.335,7.135])b(g,ceramic,x,.115,sz,.033,.036,.86,'Shower rim');
 for(const z of [.315,1.165])b(g,ceramic,sx,.115,z,.78,.036,.033,'Shower rim');
 cyl(g,chrome,6.88,.117,.92,.047,.012,'Drain grate');
 for(let i=-2;i<=2;i++)b(g,darkMetal,6.88+i*.014,.125,.92,.006,.003,.070-Math.abs(i)*.013,'Drain slot',false);
 // Glasets fronter med tunna profiler, karm, gångjärn, handtag.
 b(g,glass,6.33,1.025,.74,.014,1.78,.84,'Clear side screen',false);
 b(g,glass,6.73,1.025,1.167,.79,1.78,.014,'Clear shower door',false);
 for(const z of [.32,1.16])b(g,chrome,6.32,1.025,z,.033,1.82,.036,'Shower vertical profile');
 b(g,chrome,7.14,1.025,1.17,.034,1.82,.036,'Door profile');
 for(const y of [.136,1.912]){
  b(g,chrome,6.32,y,.74,.034,.030,.88,'Side profile');
  b(g,chrome,6.73,y,1.17,.83,.030,.034,'Front profile');
 }
 for(const y of [.51,1.54])b(g,darkMetal,7.105,y,1.18,.058,.094,.035,'Shower hinge');
 pipe(g,chrome,[[6.43,.93,1.18],[6.43,.93,1.22],[6.43,1.13,1.22],[6.43,1.13,1.18]],.014,'Curved shower pull');
 // Duschkolonn, rund taksil, handdusch, termostat och böjlig slang.
 const px=6.92,pz=.31;
 pipe(g,chrome,[[px,.88,pz],[px,1.37,pz],[px,1.79,pz],[px,1.89,.36],[px,1.89,.58],[px,1.855,.61]],.018,'Bent shower riser');
 cyl(g,chrome,px,1.84,.61,.112,.030,'Rain head');
 cyl(g,darkMetal,px,1.821,.61,.101,.008,'Rain head nozzle plate');
 for(let i=0;i<13;i++){const a=i*2.399,r=.018+.073*(i%4)/3;cyl(g,white,px+Math.cos(a)*r,1.814,.61+Math.sin(a)*r,.006,.009,'Rubber nozzle');}
 const mixer=cyl(g,chrome,px,.99,.32,.027,.29,'Thermostat bar');mixer.rotation.z=Math.PI/2;
 for(const x of [px-.148,px+.148]){const k=cyl(g,darkMetal,x,.99,.32,.032,.032,'Mixer knob');k.rotation.z=Math.PI/2;}
 pipe(g,chrome,[[px,.958,.34],[px-.10,.70,.38],[px-.11,.47,.44],[px-.24,.62,.43],[px-.25,1.28,.34]],.012,'Curved shower hose');
 const hand=cyl(g,chrome,px-.25,1.35,.34,.022,.17,'Hand shower handle');hand.rotation.x=-.25;
 const spray=cyl(g,chrome,px-.25,1.445,.37,.056,.028,'Hand shower head');spray.rotation.x=Math.PI/3;
 b(g,darkMetal,7.19,.79,.64,.105,.032,.33,'Bottle shelf');
 bottle(g,7.185,.815,.55,make(0x88a49a,.51),.135,.035);
 bottle(g,7.185,.815,.73,make(0x9c7658,.59),.105,.029);
 // Textilier, småsaker och varmt lokalt ljus gör att rummet känns bebott.
 b(g,fabric,6.23,.035,1.50,.65,.022,.29,'Woven bath mat');
 for(const z of [1.375,1.625])b(g,linen,6.23,.050,z,.62,.008,.016,'Woven mat border',false);
 pipe(g,brass,[[5.98,1.25,.32],[5.98,1.25,.39],[6.24,1.25,.39],[6.24,1.25,.32]],.011,'Towel bar');
 for(let i=0;i<6;i++)b(g,fabric,6.11+(i-2.5)*.043,1.065,.402+(i%2)*.012,.046,.37,.041,'Folded towel pleat');
 // Diskret takarmatur i samma färgtemperatur som övriga huset.
 cyl(g,darkMetal,5.91,2.16,.98,.145,.036,'Ceiling lamp rim');
 cyl(g,lamp,5.91,2.13,.98,.132,.034,'Ceiling diffuser');
 const light=new THREE.PointLight(0xffe7c5,.62,3.0,1.75);light.position.set(5.93,2.06,1.0);g.add(light);
 // Sammanfoga de många statiska plattorna per material, utan att förlora
 // det individuella porslinets, beslagens och glasets tydliga geometri.
 const batches=new Map();
 for(const m of [...g.children])if(m.isMesh&&['Stone floor tile','Back wall tile','Shower wall tile'].includes(m.name)){
  const key=m.material.uuid;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(m);
 }
 for(const list of batches.values()){
  if(list.length<2)continue;
  const geos=list.map(m=>{m.updateMatrix();const q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();q.applyMatrix4(m.matrix);return q;});
  const merged=BufferGeometryUtils.mergeBufferGeometries(geos);geos.forEach(q=>q.dispose());if(!merged)continue;
  for(const m of list)g.remove(m);
  mesh(g,merged,list[0].material,0,0,0,'Batched bathroom tiles');
 }
 return root;
}
