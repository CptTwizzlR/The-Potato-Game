import * as THREE from 'three';
import {hotelTexture,hotelBox} from './neighborhood-hotel-finish.js';
import {villaMaterial} from './neighborhood-home4-finish.js';

// Gulmålad locklistpanel, grön falsad plåt och en oljad snickarbänk.
const mats=new Map(),paint=c=>new THREE.Color(c).convertSRGBToLinear();
const paintWood=new Set([0xd9a43c,0x9a8d45,0xa59c59,0xd4b984,0xeccf91,0xf0dfbb,0xb6a06b]);
export function craftMaterial(c){
 if(!mats.has(c)){
  const s=new THREE.Color(c),h={};s.getHSL(h);
  const wood=paintWood.has(c)||(h.h>.065&&h.h<.17&&h.s>.35&&h.l>.30&&h.l<.70);
  const metal=[0x3d5a50,0x48504f,0x536d60,0x687a6b,0x5e6664,0x646e6a,0x7d8c87,0x676f6b].includes(c);
  const fabric=[0x8c704e,0x728065,0xb79c69,0xb4a07e,0xa3b29c,0xd9c899].includes(c);
  mats.set(c,wood||metal||fabric?new THREE.MeshStandardMaterial({color:paint(c),roughness:metal?.43:fabric?.97:.76,metalness:metal?.39:0,map:metal?null:hotelTexture(fabric?'fabric':'wood')}):villaMaterial(c));
 }return mats.get(c);
}
const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(g,c,x,y,z,w,h,d,bevel=true){const m=new THREE.Mesh(bevel?hotelBox(w,h,d,true):boxGeo,craftMaterial(c));m.position.set(x,y,z);if(!bevel)m.scale.set(w,h,d);g.add(m);return m;}
function cyl(g,c,x,y,z,r,h,rx=0,rz=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,16),craftMaterial(c));m.position.set(x,y,z);m.rotation.set(rx,0,rz);g.add(m);return m;}
function shaft(g,c,a,b,r){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),m=cyl(g,c,0,0,0,r,A.distanceTo(B));m.position.copy(A.clone().lerp(B,.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());return m;}
function peg(g,x,y,z){cyl(g,0x646e6a,x,y,z,.012,.034,Math.PI/2);}
function brassPull(g,x,y,z){box(g,0x9e8451,x,y,z,.12,.028,.05);}
export function craftWorkshop(g,W,D,H,kind){
 const shed=kind==='shed';
 // Betsad plankgolv i skjulet; sliten betong i verkstaden.
 for(let x=.075,i=0;x<W-.075;x+=shed?.19:.42,i++)for(let z=.075,j=0;z<D-.075;z+=shed?1.05:.56,j++){
  const a=Math.min(W-.075,x+(shed?.184:.414)),b=Math.min(D-.075,z+(shed?1.045:.554));if(a>x&&b>z)box(g,shed?[0xb18458,0x9b7856,0xa87c50][(i+j)%3]:[0xa6a49a,0x9e9a8f,0xb1afa4][(i+j)%3],(x+a)/2,.012,(z+b)/2,a-x,.018,b-z,false);
 }
 // Den befintliga bänken får en kraftigare framkant, separata lådfronter och grepp.
 const bw=W*.75,x=W*.5;
 box(g,0x96673b,x,.85,.40,bw+.035,.18,.61);
 for(let i=0;i<3;i++){const xx=x+(i-1)*bw/3;box(g,0xb18458,xx,.66,.68,bw/3-.028,.20,.045);brassPull(g,xx,.66,.721);}
 // Verktygen står på båda sidor om det riktiga bakfönstret, inte framför glaset.
 if(!shed){
  const boardW=(W-1.10)/2-.16;
  for(const x of [boardW/2+.11,W-boardW/2-.11]){
   box(g,0x9e7e59,x,1.43,.17,boardW,.78,.045);
   for(let i=0;i<Math.floor(boardW/.115);i++)for(let j=0;j<6;j++)peg(g,x-boardW/2+.065+i*.115,1.12+j*.12,.196);
  }
  const hammerX=.28;shaft(g,0xb18458,[hammerX,1.18,.24],[hammerX+.06,1.60,.24],.024);box(g,0x5e6664,hammerX+.06,1.62,.24,.25,.081,.09);
  const wrench=.59;shaft(g,0x687a6b,[wrench,1.18,.25],[wrench,1.60,.25],.021);box(g,0x687a6b,wrench-.045,1.60,.25,.055,.10,.045);box(g,0x687a6b,wrench+.045,1.60,.25,.055,.10,.045);
  for(let i=0;i<2;i++){const xx=W-.56+i*.13;shaft(g,0xa66b38,[xx,1.22,.25],[xx,1.45,.25],.027);shaft(g,0x646e6a,[xx,1.45,.25],[xx,1.69,.25],.011);}
  const saw=W-.21;box(g,0xa7aaa3,saw,1.41,.24,.13,.42,.019);box(g,0x8a603e,saw,1.20,.26,.17,.08,.07);
  for(let j=0;j<7;j++){const m=new THREE.Mesh(new THREE.ConeGeometry(.019,.046,3),craftMaterial(0x646e6a));m.position.set(saw-.073,1.26+j*.05,.24);m.rotation.z=Math.PI/2;g.add(m);}
 }else{
  // Lilla skjulets verktyg ligger på bänken så dagsljuset inte skärmas av.
  shaft(g,0xb18458,[.32,1.00,.28],[.61,1.00,.48],.025);box(g,0x5e6664,.30,1.01,.26,.15,.07,.10);
  shaft(g,0xa66b38,[.51,1.00,.30],[.65,1.00,.43],.024);shaft(g,0x646e6a,[.65,1.00,.43],[.78,1.00,.55],.010);
  box(g,0xa7aaa3,1.00,1.00,.33,.14,.026,.29);
  box(g,0x8a603e,1.00,1.035,.52,.17,.047,.09);
 }
 // Skruvstycke med synliga käftar, enbart dekor på bänkens befintliga yta.
 if(!shed){
  const vx=W*.24;box(g,0x4f5654,vx,1.005,.60,.25,.06,.24);box(g,0x536d60,vx,1.10,.60,.20,.17,.21);
  for(const z of [.48,.67])box(g,0x7d8c87,vx,1.20,z,.25,.075,.09);
  shaft(g,0x646e6a,[vx-.15,1.095,.69],[vx+.15,1.095,.69],.015);
  for(const a of [-1,1])cyl(g,0x646e6a,vx+a*.15,1.095,.69,.026,.045,0,Math.PI/2);
 }
 // Märkta trälådor, oljeburkar och plankor på redan reserverade hyllor.
 for(const [a,b] of [[D*.15,D*.5-.47],[D*.5+.47,D*.79]]){
  if(b-a<.16)continue;
  for(let j=0;j<3;j++){
   const yy=.46+j*.54,z=(a+b)/2;
   box(g,0x92734e,W-.29,yy,z,.45,.075,b-a);
   if(b-a>.31){box(g,0xb18458,W-.29,yy+.175,z,.33,.23,.30);box(g,0x8d6c4a,W-.467,yy+.175,z,.025,.060,.16);box(g,0xd9c899,W-.454,yy+.175,z,.011,.036,.105);}
   else cyl(g,[0x758870,0xaaa17f,0x9c6d45][j],W-.29,yy+.17,z,.065,.18);
  }
  for(const z of [a+.02,b-.02])box(g,0x8d6c4a,W-.095,.99,z,.055,1.14,.055);
 }
 // En varm, lång arbetslampa nära bakväggen, ingen ny blockerande geometri.
 box(g,0x48504f,W*.50,H-.13,.45,W*.72,.085,.19);box(g,0xffe6a1,W*.50,H-.19,.45,W*.67,.035,.16);
 const lamp=new THREE.PointLight(0xffe5b3,.42,3.8,1.55);lamp.position.set(W*.50,H-.29,D*.43);g.add(lamp);
}
export function craftExterior(g,w,d,ground){
 // Tre regntunnband och takavvattning intill verkstadens yttre hörn, inte dörrarna.
 const x=w+2.55,z=2.06;const rain=new THREE.Mesh(new THREE.CylinderGeometry(.24,.23,.70,20),craftMaterial(0x687a6b));rain.position.set(x,.35,z);g.add(rain);
 for(const y of [.08,.32,.66])cyl(g,0x48504f,x,y,z,.25,.045);
 cyl(g,0x536d60,x,.711,z,.245,.045);box(g,0x646e6a,x,.29,z+.26,.045,.045,.11);
 // Detaljer på framverandan, sliten dörrmatta och planteringskrukor.
 box(g,0x8c704e,4.6,ground+.006,d+.25,.58,.020,.31);
 for(let j=0;j<5;j++)box(g,0xb4a07e,4.6,ground+.019,d+.125+j*.054,.49,.005,.009);
}
