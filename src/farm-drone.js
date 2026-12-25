// HD-01: spelmodell från Ottos godkända Blender-skiss. Rörelsen följer den delade skördejobbstiden.
import * as THREE from 'three';
import { M, box, cyl, mat } from './engine.js';
import { loadModel, prepare } from './models.js';
import { droneFlight } from './farming-rules.js';

const SCALE=.38, BODY=3.2;
function attachModel(group,root){
  root.scale.setScalar(SCALE);root.position.y=-BODY*SCALE;group.add(root);
  group.userData.rig={rotors:[1,2,3,4].map(i=>root.getObjectByName('Rotor'+i)).filter(Boolean),
    left:root.getObjectByName('ClawL'),right:root.getObjectByName('ClawR'),elbow:root.getObjectByName('Elbow'),cargo:root.getObjectByName('HarvestCargo')};
}
function fallback(){
  const g=new THREE.Group(),olive=M(0x66783a),cream=M(0xdcd3b5),yellow=M(0xe4a52c);
  box(.62,.27,.54,olive,0,0,0,g);box(.6,.15,.53,cream,0,.19,0,g);
  box(.37,.07,.29,yellow,0,.29,0,g);
  const rotors=[];for(const x of [-.47,.47])for(const z of [-.36,.36]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.23,.04,8,24),olive);ring.rotation.x=Math.PI/2;ring.position.set(x,.12,z);g.add(ring);
    const rotor=new THREE.Group();rotor.position.set(x,.12,z);g.add(rotor);rotors.push(rotor);box(.39,.025,.065,mat.dark,0,0,0,rotor);cyl(.06,.06,.065,yellow,0,.04,0,rotor);
  }
  box(.10,.51,.10,cream,0,-.34,.04,g);box(.22,.08,.14,yellow,0,-.57,.04,g);
  const left=new THREE.Group(),right=new THREE.Group();left.position.set(-.08,-.59,.04);right.position.set(.08,-.59,.04);g.add(left,right);
  box(.065,.19,.09,cream,-.035,-.09,0,left);box(.065,.19,.09,cream,.035,-.09,0,right);
  const cargo=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),mat.potato);cargo.scale.y=1.15;cargo.position.set(0,-.72,.04);g.add(cargo);
  return {g,rig:{rotors,left,right,cargo}};
}
export function makeHarvestDrone(){
  const group=new THREE.Group();group.name='Harvest Drone HD-01';
  const {g,rig}=fallback();group.add(g);group.userData.rig=rig;group.userData.rig.cargo.visible=false;
  loadModel('harvest-drone').then(glb=>{
    group.remove(g);attachModel(group,prepare(glb.scene.clone(true)));group.userData.rig.cargo.visible=false;group.userData.modelReady=true;
  }).catch(e=>console.warn('Harvest Drone model unavailable; using backup model',e));
  return group;
}
export function animateHarvestDrone(bot,home,plot,job,time){
  const p=droneFlight(job,home,plot,time);bot.position.set(p.x,p.y,p.z);
  bot.rotation.y=p.yaw;bot.rotation.z=p.bank;
  const r=bot.userData.rig;if(!r)return;
  r.rotors.forEach((v,i)=>{v.rotation.y=time*22*(i%2?-1:1);});
  // Klorna vrids runt sina riktiga gångjärn, potatisen syns först efter lyftet.
  if(r.left)r.left.rotation.z=-p.open*.36;
  if(r.right)r.right.rotation.z=p.open*.36;
  if(r.elbow)r.elbow.rotation.x=p.reach*.13;
  if(r.cargo)r.cargo.visible=p.carry;
}
