import * as THREE from 'three';
import { box, M, ctex } from './engine.js';
import { officeFurniture, officePoint } from './office-space.js';

const root=new THREE.Group();
let crate;
root.name='Unpacked conveyor tiles';
export function beltStockPoint(){return officePoint(-.64,1.12,.13);}

export function showBeltStock(n) {
  if(!n||!officeFurniture){root.visible=false;return;}
  if(!crate){
    const wood=M(0x9a6b40,{roughness:.92}), steel=M(0x536d61,{metalness:.32,roughness:.58});
    box(.43,.11,.4,wood,0,.055,0,root);
    for(const x of [-.187,.187])box(.055,.24,.4,wood,x,.13,0,root);
    box(.43,.12,.045,wood,0,.12,-.181,root);
    crate=new THREE.Group();root.add(crate);
    for(let i=0;i<5;i++){
      const y=.122+i*.037;
      box(.31,.027,.29,steel,0,y,0,crate);
      box(.018,.031,.29,wood,-.14,y,0,crate);
      box(.018,.031,.29,wood,.14,y,0,crate);
    }
    const tex=ctex(256,96,(ctx,w,h)=>{
      ctx.fillStyle='#283631';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#e7c77f';ctx.lineWidth=5;ctx.strokeRect(4,4,w-8,h-8);
      ctx.fillStyle='#fff4d6';ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText('BELT TILES',w/2,h/2+1);
    });
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(.31,.112),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
    sign.position.set(0,.122,-.206);sign.rotation.y=Math.PI;root.add(sign);
    root.position.set(-.64,.9,.13);root.rotation.y=Math.PI;officeFurniture.group.add(root);
  }
  root.visible=true;
  const count=Math.max(1,Math.min(5,Math.ceil(n/10)));
  crate.children.forEach((v,i)=>{v.visible=i<count*3;});
}
