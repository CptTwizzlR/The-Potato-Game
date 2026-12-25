import * as THREE from 'three';
import { box,cyl,M,ctex } from './engine.js';
import { addCollider } from './collision.js';
import { G } from './state.js';
import { cellarActive } from './cellar-rules.js';
import { CELLAR_ADMIN_STATIONS } from './cellar-admin.js';
import { makeAimPulse,animateAimPulse } from './aim-pulse.js';

const views=[];
const wood=M(0x69492d,{roughness:.94});
const edge=M(0x3f3025,{roughness:.88});
const iron=M(0x4e5654,{roughness:.57,metalness:.5});
const brass=M(0x967243,{roughness:.65,metalness:.35});
const paper=M(0xdcc9a4,{roughness:.96});
const keys=M(0x9c9b82,{roughness:.8});
const black=M(0x252b27,{roughness:.72});
const glass = new THREE.MeshBasicMaterial({color:0x84b29b});
function plaque(g,name){
  const t=ctex(512,128,(c,W,H)=>{
    c.fillStyle='#4b3427';c.fillRect(0,0,W,H);c.strokeStyle='#c19a60';c.lineWidth=7;c.strokeRect(7,7,W-14,H-14);
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f7dfb0';c.font='700 51px "Barlow Condensed",sans-serif';c.fillText(name,W/2,44,W-24);
    c.font='600 25px "Barlow Condensed",sans-serif';c.fillStyle='#c1a477';c.fillText('ADMIN STATION',W/2,91);
  });
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.98,.49),new THREE.MeshBasicMaterial({map:t}));sign.position.set(0,2.38,-.50);g.add(sign);
}
function monitor(g){
  box(.38,.09,.33,iron,.12,1.02,-.15,g);
  box(.12,.21,.13,iron,.12,1.17,-.20,g);
  box(.76,.57,.4,black,.12,1.49,-.18,g);
  box(.68,.48,.07,iron,.12,1.49,.045,g);
  const t=ctex(256,192,(c,W,H)=>{c.fillStyle='#142a27';c.fillRect(0,0,W,H);c.strokeStyle='#5e8e74';c.lineWidth=2;c.strokeRect(8,8,W-16,H-16);
    c.fillStyle='#a8d7af';c.font='bold 19px monospace';c.fillText('BACKROOM',23,46);c.font='12px monospace';c.fillText('BLACK MARKET',23,82);c.fillText('ORDERS',23,109);c.fillStyle='#79aa8e';c.fillRect(23,144,82,3);});
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.58,.37),new THREE.MeshBasicMaterial({map:t}));screen.position.set(.12,1.49,.087);g.add(screen);
  box(.56,.055,.23,black,.12,.996,.29,g);
  for(let r=0;r<3;r++)for(let i=0;i<10;i++)box(.043,.014,.046,keys,-.113+i*.052,1.032,.22+r*.065,g);
  box(.10,.055,.15,keys,.54,.996,.29,g);
  box(.25,.42,.3,iron,-.60,1.17,-.29,g);box(.028,.035,.01,glass,-.60,1.30,-.129,g);
}
function drafting(g){
  // Blueprint board, notebook, pencil, lamp and a closed parts drawer.
  const bp=ctex(256,192,(c,W,H)=>{c.fillStyle='#405b5b';c.fillRect(0,0,W,H);c.strokeStyle='#6b8480';c.lineWidth=1;
    for(let i=16;i<W;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,H);c.stroke();}
    for(let i=16;i<H;i+=16){c.beginPath();c.moveTo(0,i);c.lineTo(W,i);c.stroke();}
    c.strokeStyle='#d3c5a1';c.lineWidth=2;c.strokeRect(25,27,83,60);c.strokeRect(133,27,95,60);c.strokeRect(76,115,98,49);
    c.beginPath();c.moveTo(108,57);c.lineTo(133,57);c.moveTo(176,87);c.lineTo(125,115);c.stroke();});
  const board=new THREE.Mesh(new THREE.PlaneGeometry(.92,.56),new THREE.MeshBasicMaterial({map:bp}));board.position.set(-.07,1.67,-.39);g.add(board);
  box(.98,.62,.045,edge,-.07,1.67,-.43,g);
  box(.37,.042,.28,paper,-.43,.99,.22,g);box(.018,.012,.22,edge,-.43,1.018,.22,g);
  const pencil=box(.015,.016,.23,brass,-.1,1.016,.26,g);pencil.rotation.y=.56;
  box(.32,.23,.39,iron,.55,1.09,-.13,g);box(.17,.032,.04,brass,.55,1.1,.084,g);
  cyl(.18,.18,.045,iron,.63,1.01,-.40,g,16);box(.043,.57,.04,iron,.63,1.30,-.40,g);
  box(.31,.10,.26,brass,.55,1.63,-.31,g);
  const lamp=new THREE.PointLight(0xffcc88,.25,2.4,2);lamp.position.set(.55,1.54,-.27);g.add(lamp);
}
export function mountCellarAdmin(parent,ox,oz){
  for(const s of CELLAR_ADMIN_STATIONS){
    const g=new THREE.Group();g.name=s.name;g.position.set(s.x-ox,0,s.z-oz);g.rotation.y=s.yaw;parent.add(g);
    box(2.06,.12,1.08,wood,0,.92,0,g);
    box(2.08,.04,1.09,edge,0,.865,0,g);
    for(const x of [-.9,.9])for(const z of [-.42,.42])box(.13,.86,.13,wood,x,.43,z,g);
    box(1.75,.10,.12,edge,0,.36,-.4,g);
    box(.43,.58,.72,wood,-.64,.52,-.05,g);
    for(const y of [.35,.58,.81]){box(.39,.17,.035,edge,-.64,y,.327,g);box(.14,.035,.035,brass,-.64,y,.358,g);}
    plaque(g,s.name);
    if(s.id==='bench')drafting(g);else monitor(g);
    const pulse=makeAimPulse(7,true);pulse.group.position.set(0,1.0,.48);pulse.group.visible=false;g.add(pulse.group);
    views.push({g,pulse,id:s.id});
    addCollider(s.x-1.04,s.x+1.04,s.z-.55,s.z+.55,1.01);
  }
  updateCellarAdmin(null);
}
export function updateCellarAdmin(target){
  for(const v of views){
    v.g.visible=cellarActive(G);
    v.pulse.group.visible=target?.backroom===v.id;
    if(v.pulse.group.visible)animateAimPulse(v.pulse,performance.now()/1000);
  }
}
