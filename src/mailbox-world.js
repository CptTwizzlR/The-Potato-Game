// Brevlåda med pakethylla, i samma emalj-/trästil som gårdens övriga skyltar.
import * as THREE from 'three';
import { scene,M,box,cyl,ctex } from './engine.js';
import { addCollider } from './collision.js';
import { mailboxLayout,mailboxReach } from './mailbox-rules.js';
import { PLACE } from './config.js';
import { mailboxParcelLayout } from './machine-parcels.js';
export let mailboxTarget=null;
let packages=null,flag=null,shown='';
const card=M(0xbb9160,{roughness:.94,metalness:0}),tape=M(0xe4c897,{roughness:.89,metalness:0});
const sackMat=M(0xb89c67,{roughness:1,metalness:0}),wood=M(0x9c7650,{roughness:.95,metalness:0});
function plaque(parent,text,w,h,x,y,z){
  const tex=ctex(512,128,(c,W,H)=>{c.fillStyle='#efe4c9';c.fillRect(0,0,W,H);c.strokeStyle='#46533b';c.lineWidth=7;c.strokeRect(7,7,W-14,H-14);c.fillStyle='#46533b';c.font='700 54px "Barlow Condensed",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H/2);});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));m.rotation.y=Math.PI;m.position.set(x,y,z);parent.add(m);return m;
}
export function buildMailbox(){
  if(mailboxTarget)return;
  const p=mailboxLayout(PLACE);if(!p)return;
  mailboxTarget={...p,mailbox:true};
  const group=new THREE.Group();group.name='Mailbox and deliveries';scene.add(group);
  const post=box(.16,.99,.16,wood,p.x,.5,p.z,group);post.castShadow=true;
  const body=M(0x58683f,{metalness:.22,roughness:.78}),door=M(0x6a7950,{metalness:.22,roughness:.72}),dark=M(0x374136,{roughness:.78}),red=M(0xb43b32,{roughness:.6,metalness:.2});
  const shape=new THREE.Shape();shape.moveTo(-.3,0);shape.lineTo(.3,0);shape.lineTo(.3,.25);shape.absarc(0,.25,.3,0,Math.PI,false);shape.lineTo(-.3,0);
  const geom=new THREE.ExtrudeGeometry(shape,{depth:.65,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.014,bevelThickness:.014,curveSegments:18});
  const shell=new THREE.Mesh(geom,body);shell.position.set(p.x,.92,p.z-.325);shell.castShadow=true;group.add(shell);
  box(.52,.026,.008,dark,p.x,1.22,p.z-.345,group);
  box(.42,.12,.02,door,p.x,1.11,p.z-.346,group);
  box(.10,.033,.055,dark,p.x,1.16,p.z-.37,group);
  plaque(group,'MAIL',.41,.10,p.x,1.04,p.z-.365);
  flag=new THREE.Group();flag.name='Delivery indicator';flag.position.set(p.x+.33,1.08,p.z+.12);group.add(flag);
  box(.035,.38,.034,red,0,.19,0,flag);box(.055,.105,.23,red,0,.34,-.10,flag);
  flag.rotation.x=-Math.PI/2;
  // Skylt och låg, torr pall för små och stora paket. Fri gång framför pallen.
  const padX=p.parcelX,padZ=p.parcelZ;
  for(let i=0;i<5;i++)box(1.62,.085,.20,wood,padX,.14,padZ+(i-2)*.21,group);
  for(const x of [-.6,0,.6])box(.13,.11,1.05,wood,padX+x,.05,padZ,group);
  box(.09,1.36,.09,wood,padX+.62,.68,padZ+.65,group);
  box(.09,1.36,.09,wood,padX-.62,.68,padZ+.65,group);
  box(1.48,.29,.06,body,padX,1.35,padZ+.65,group);
  plaque(group,'DELIVERIES',1.40,.25,padX,1.35,padZ+.61);
  addCollider(p.x-.35,p.x+.35,p.z-.4,p.z+.4,1.48);
  addCollider(padX-.84,padX+.84,padZ-.57,padZ+.73,.55);
  packages=new THREE.Group();packages.name='Mailbox packages';group.add(packages);
}
function removePackages(){
  while(packages.children.length){const p=packages.children[0];packages.remove(p);p.traverse(o=>o.geometry?.dispose());}
}
export function showMailboxParcels(orders){
  if(!packages)return;
  const arrived=orders.filter(o=>o.arrived);
  const sig=JSON.stringify(arrived.map(o=>[o.kind,o.machineId,o.tier,o.module,o.n||0]));
  if(sig===shown)return;shown=sig;
  removePackages();flag.rotation.x=arrived.length?0:-Math.PI/2;
  for(const p of mailboxParcelLayout(arrived)){
    const o=p.order,x=mailboxTarget.parcelX+p.x,z=mailboxTarget.parcelZ+p.z,y=p.y;
    if(o.kind==='potatoes'){
      const m=new THREE.Mesh(new THREE.SphereGeometry(.24,12,8),sackMat);m.position.set(x,y+.22,z);m.scale.set(1,1.06,.92);m.castShadow=true;packages.add(m);
      cyl(.058,.095,.07,wood,x,y+.46,z,packages,8);
    }else{
      const h=o.kind==='farmGear'?.38:p.h;
      const b=box(p.w,h,p.d,card,x,y+h/2,z,packages);b.castShadow=true;
      box(p.large?.09:.08,.003,p.d,tape,x,y+h+.004,z,packages);
      if(p.large){
        // Kraftigare emballage med trämedar och korsband, inte ett litet postpaket.
        for(const dx of [-.25,.25])box(.13,.06,p.d,wood,x+dx,y+.035,z,packages);
        box(p.w,.003,.075,tape,x,y+h+.006,z,packages);
        for(const dx of [-.24,.24])box(.055,h,.004,tape,x+dx,y+h/2,z-.5*p.d-.004,packages);
      }
    }
  }
}
export const mailboxAim=(p)=>mailboxTarget&&mailboxReach(PLACE,p,1.95)?mailboxTarget:null;
