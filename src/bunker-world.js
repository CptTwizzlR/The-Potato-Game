// Källaren ligger i en separat, sluten del av samma 3D-scen. Luckan är den
// enda åtkomsten från tomten; gemensamma koordinater används även i co-op.
import * as THREE from 'three';
import { scene, box, cyl, M, mat, ctex } from './engine.js';
import { addCollider } from './collision.js';
import { G } from './state.js';
import { FARM_SITE } from './config.js';
import { BUNKER, bunkerBuilt, bunkerContains } from './rumour-rules.js';

let hatchGroup=null,bunkerGroup=null,hatchSig='',roomLabel=null,revealedSign=false;
export let hatchTarget=null;
export const ladderTarget={bunker:true,exit:true,x:BUNKER.x1-.85,z:BUNKER.z1-.90,sx:BUNKER.x1-.85,sz:BUNKER.z1-.90};
const earth=()=>ctex(256,256,(c,w,h)=>{
  c.fillStyle='#523622';c.fillRect(0,0,w,h);
  let seed=51;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<3200;i++){
    c.fillStyle=['#6d492e','#503322','#604027','#795234','#402a1d'][Math.floor(rand()*5)];
    c.globalAlpha=.18+rand()*.32;c.beginPath();c.ellipse(rand()*w,rand()*h,1+rand()*5,.6+rand()*3,rand()*3,0,Math.PI*2);c.fill();
  }
});
function dirtMaterial(){
  const t=earth();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2);
  return M(0xffffff,{map:t,roughness:1,metalness:0});
}
function roughTimber(){
  const t=ctex(256,128,(c,W,H)=>{
    c.fillStyle='#704729';c.fillRect(0,0,W,H);
    let seed=105;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<320;i++){
      const y=rand()*H;c.globalAlpha=.12+rand()*.32;c.strokeStyle=i%2?'#4c2b17':'#b17848';c.lineWidth=.5+rand()*2.2;
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(W*.24,y+rand()*9-4,W*.7,y+rand()*9-4,W,y+rand()*2-1);c.stroke();
    }
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,1);
  return M(0xffffff,{map:t,roughness:.96,metalness:0});
}
function label(text,w,h,x,y,z,g){
  const t=ctex(512,128,(c,W,H)=>{c.fillStyle='#593c27';c.fillRect(0,0,W,H);c.strokeStyle='#b48a56';c.lineWidth=7;c.strokeRect(7,7,W-14,H-14);c.fillStyle='#f0d7a4';c.font='700 51px "Barlow Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H/2);});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));m.position.set(x,y,z);g.add(m);return m;
}
function makeRoom(){
  const g=new THREE.Group();g.name='Underground cellar – Level 1';scene.add(g);
  const x=(BUNKER.x0+BUNKER.x1)/2,z=(BUNKER.z0+BUNKER.z1)/2,W=BUNKER.x1-BUNKER.x0,D=BUNKER.z1-BUNKER.z0,H=3.45;
  g.position.set(x,0,z);const ew=dirtMaterial(),floor=dirtMaterial(),wood=roughTimber(),beam=wood,iron=M(0x4b4945,{roughness:.78,metalness:.18});
  const edge=.38;
  box(W,.12,D,floor,0,-.045,0,g);
  box(W+edge,.42,D+edge,ew,0,H+.21,0,g);
  for(const s of [-1,1]){
    box(edge,H,D+edge,ew,s*W/2,H/2,0,g);
    box(W+edge,H,edge,ew,0,H/2,s*D/2,g);
    for(let i=-1;i<=1;i++)box(.22,H,.23,beam,s*(W/2-.23),H/2,i*(D/3),g);
    for(let i=-2;i<=2;i++)box(.24,H,.24,beam,i*W/4.5,H/2,s*(D/2-.23),g);
    box(W,.24,.25,beam,0,H-.22,s*(D/2-.28),g);
    box(.25,.24,D,beam,s*(W/2-.28),H-.22,0,g);
  }
  for(const xx of [-W/3,0,W/3])box(.25,.24,D,beam,xx,H-.34,0,g);
  for(const s of [-1,1])for(const x of [-W/3,W/3]){const brace=box(.15,.80,.16,beam,x+s*.22,H-.68,s*(D/2-.28),g);brace.rotation.z=s*.62;}
  // Enkla träplank längs arbetsgången. Materialet motsvarar ett tidigt, handgrävt rum.
  for(let i=0;i<Math.floor((W-1.6)/.49);i++){const plank=box(.48,.045,2.1,wood,-W/2+.92+i*.49,.04,.45,g);plank.rotation.y=Math.sin(i*4.9)*.018;}
  for(let i=0;i<6;i++)box(.48,.045,1.66,wood,W/2-1.6+i%3*.49,.04,1.70+Math.floor(i/3)*.51,g);
  // Stegen upp till den hemliga luckan.
  const lx=ladderTarget.x-x,lz=ladderTarget.z-z+.48;
  for(const side of [-1,1])box(.10,H,.10,wood,lx+side*.37,H/2,lz,g);
  for(let y=.30;y<H;y+=.31)box(.78,.072,.10,wood,lx,y,lz,g);
  box(.92,.10,.95,wood,lx,H-.02,lz-.18,g);
  label('EXIT',.9,.25,lx,H-.47,lz-.06,g);
  // Den utplacerade utrustningen tillhör nästa produktionsetapp. Lämna golvet fritt att möblera.
  const noteX=-W/2+.75;
  box(1.3,.09,.7,wood,noteX,.98,-D/2+.88,g);
  for(const a of [-1,1])for(const b of [-1,1])box(.08,.98,.08,wood,noteX+a*.56,.49,-D/2+.88+b*.29,g);
  roomLabel=label('PRIVATE WORKSPACE',2.25,.47,W/4.5/2,2.15,-D/2+.22,g);
  const crateX=W/2-1.2,crateZ=-D/2+.62;
  for(let b=0;b<2;b++){
    const cx=crateX-b*.91;
    box(.76,.55,.72,wood,cx,.27,crateZ,g);
    for(const sy of [.12,.42])box(.79,.07,.07,beam,cx,sy,crateZ+.37,g);
    addCollider(x+cx-.38,x+cx+.38,z+crateZ-.36,z+crateZ+.36,.60);
  }
  for(const xx of [-W/3,0,W/3]){
    box(.04,.40,.04,iron,xx,H-.50,-D/2+.60,g);
    cyl(.15,.23,.09,iron,xx,H-.75,-D/2+.60,g,16);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.08,12,8),new THREE.MeshBasicMaterial({color:0xffe6ba}));bulb.position.set(xx,H-.81,-D/2+.60);g.add(bulb);
    const light=new THREE.PointLight(0xffc98d,.72,8,2);light.position.set(xx,H-.9,-D/2+.60);g.add(light);
  }
  // Kontinuerliga väggkolliderare; kamera och rörelse håller sig i rummet.
  addCollider(BUNKER.x0-edge/2,BUNKER.x0+edge/2,BUNKER.z0-edge,BUNKER.z1+edge,H);
  addCollider(BUNKER.x1-edge/2,BUNKER.x1+edge/2,BUNKER.z0-edge,BUNKER.z1+edge,H);
  addCollider(BUNKER.x0-edge,BUNKER.x1+edge,BUNKER.z0-edge/2,BUNKER.z0+edge/2,H);
  addCollider(BUNKER.x0-edge,BUNKER.x1+edge,BUNKER.z1-edge/2,BUNKER.z1+edge/2,H);
  addCollider(x+noteX-.65,x+noteX+.65,z-D/2+.53,z-D/2+1.23,1.05);
  return g;
}
export function updateBunker(shelter,p){
  const ready=!!G.rumour&&(G.rumour.stage==='surveyed'||bunkerBuilt(G)||G.rumour.excavateAt!=null);
  const sig=ready&&shelter?[bunkerBuilt(G),G.rumour.excavateAt??null].join(':'):'';
  if(sig!==hatchSig||ready&&shelter&&!hatchGroup){
    hatchSig=sig;
    if(hatchGroup){hatchGroup.parent?.remove(hatchGroup);hatchGroup.traverse(o=>o.geometry?.dispose());hatchGroup=null;}
    hatchTarget=null;
    if(ready&&shelter){
      const g=new THREE.Group();g.name='Field shed hatch';shelter.add(g);g.position.set(0,.085,-.37);hatchGroup=g;
      const wood=roughTimber(),dark=M(0x34251a,{roughness:.9}),metal=M(0x393b3b,{metalness:.5,roughness:.6});
      box(1.17,.085,1.05,dark,0,.005,0,g);
      for(const s of [-1,1]){box(.092,.10,1.12,wood,s*.55,.017,0,g);box(1.14,.10,.09,wood,0,.017,s*.52,g);}
      if(bunkerBuilt(G)){
        const lid=new THREE.Group();lid.position.set(0,.04,-.48);lid.rotation.x=-1.24;g.add(lid);
        for(let i=0;i<5;i++)box(.20,.07,.95,wood,-.40+.20*i,0,.47,lid);
        for(const x of [-.32,.32])box(.07,.025,.13,metal,x,.06,.10,lid);
      }else{
        for(let i=0;i<5;i++)box(.20,.06,.94,wood,-.40+.20*i,.054,0,g);
        box(.21,.045,.055,metal,0,.105,.32,g);
      }
      hatchTarget={bunker:true,exit:false,x:shelter.position.x,z:shelter.position.z-.37,sx:shelter.position.x,sz:shelter.position.z-.37};
    }
  }
  if(bunkerBuilt(G)&&!bunkerGroup)bunkerGroup=makeRoom();
  if(bunkerGroup&&G.rumour.revealed&&!revealedSign){revealedSign=true;roomLabel.parent.remove(roomLabel);roomLabel.geometry.dispose();roomLabel.material.map.dispose();roomLabel.material.dispose();
    roomLabel=label('POTATO VODKA',2.25,.47,(BUNKER.x1-BUNKER.x0)/9,2.15,-(BUNKER.z1-BUNKER.z0)/2+.22,bunkerGroup);}
  if(bunkerGroup)bunkerGroup.visible=bunkerContains(G,p.x,p.z,.7);
}
export function bunkerReach(t,p){
  if(!t||!p)return false;
  if(!t.exit&&(Math.abs(p.x-t.x)>FARM_SITE.shedW/2-.22||p.z<t.z+.37-FARM_SITE.shedD/2+.24||p.z>t.z+.37+FARM_SITE.shedD/2+.12))return false;
  const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz);
  return d<1.6&&(d<.35||(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)>d*.25);
}
export function aimedBunker(p){
  const t=bunkerContains(G,p.x,p.z,.05)?ladderTarget:hatchTarget;
  return bunkerReach(t,p)?t:null;
}
export function useBunkerLadder(t,p){
  if(!bunkerBuilt(G)||!bunkerReach(t,p))return false;
  // En färdig utgrävning kan aktiveras mellan två bilder. Bygg kollisionsrummet innan förflyttning.
  if(!bunkerGroup)bunkerGroup=makeRoom();
  if(t.exit){
    if(!hatchTarget)return false;
    Object.assign(p,{x:hatchTarget.x,z:hatchTarget.z+1.06,yaw:Math.PI,pitch:0,jy:0,vy:0});
  }else{
    Object.assign(p,{x:ladderTarget.x-.6,z:ladderTarget.z-1.04,yaw:Math.PI/2,pitch:0,jy:0,vy:0});
  }
  return true;
}
