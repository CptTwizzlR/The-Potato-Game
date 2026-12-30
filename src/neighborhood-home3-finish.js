import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Återanvänd små sömlösa materialkartor – inga externa texturer eller slump mellan klienter.
const maps=new Map(),rounded=new Map();
export function finishTexture(kind){
  if(maps.has(kind))return maps.get(kind);
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size;
    const grain=Math.sin((v*13+Math.sin(u*2*Math.PI)*.17+Math.sin(u*4*Math.PI)*.09)*2*Math.PI);
    const fine=Math.sin((u*19+v*23)*2*Math.PI)*Math.cos((u*9-v*17)*2*Math.PI);
    const n=kind==='wood'?244+6*grain+3*fine:kind==='fabric'?242+4*Math.cos(x*Math.PI)+4*Math.cos(y*Math.PI)+3*fine:kind==='glass'?240+13*Math.cos((v+.16)*Math.PI*2):250+2*fine;
    const i=4*(y*size+x);data[i]=data[i+1]=data[i+2]=Math.max(0,Math.min(255,n));data[i+3]=255;
  }
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  maps.set(kind,t);return t;
}
export function home3Material(c){
 const color=new THREE.Color(c).convertSRGBToLinear();
 const wood=[0xb88650,0x845d39,0x987245,0x9c714a,0x966542,0xd4a365,0xb38a51,0xe0b57c,0xa77b4f,0xa68a66,0x926e48,0xbe905c,0xb98955,0xc19665,0xaf8050,0xba8d56].includes(c);
 const fabric=[0x68879c,0x607d8e,0x87a9ad,0x819ca4,0xefe9d7,0xd7c8a9,0xc0ad8e,0x9ca8a3,0xa47c5a,0xdad1ba,0x8eaaab].includes(c);
 const glass=[0x9cafad,0x638088,0x829b9e,0x8ca4a7,0x8eb0b6].includes(c);
 const metal=[0x4f5654,0x5e6664,0x484c4b,0x3e4444,0x48504f,0xbcae90,0xaeb5b0].includes(c);
 const light=c===0xffe6a1||c===0xffe6ac||c===0xf5dfab;
 return new THREE.MeshStandardMaterial({color,roughness:glass?.26:metal?.36:wood?.72:fabric?.95:.84,metalness:metal?.48:glass?.10:0,
   map:finishTexture(glass?'glass':wood?'wood':fabric?'fabric':'paint'),
   ...(glass?{transparent:true,opacity:.32,depthWrite:false,envMapIntensity:.7}:{}),
   ...(light?{emissive:new THREE.Color(0xf6d49d),emissiveIntensity:.28}:{}),
 });
}
export function finishedBoxGeometry(w,h,d,r=.025){
 const radius=Math.min(r,w*.24,h*.24,d*.24);
 const key=[w,h,d,radius].map(v=>v.toFixed(5)).join('/');
 if(!rounded.has(key))rounded.set(key,new RoundedBoxGeometry(w,h,d,1,radius));
 return rounded.get(key);
}

// Klippt häck: behåller exakt samma gräns och gångöppningar som skissblocket.
// Instansierade låga lövvolymer håller antalet draw calls konstant.
export function addHome3Hedges(parent,boundaries,terrain){
 const instances=[],colors=[0x476c37,0x54783b,0x628345,0x577a40,0x3f6938];
 for(const b of boundaries){
  const alongX=b.w>b.d,length=alongX?b.w:b.d,count=Math.max(1,Math.ceil(length/.37)),step=length/count,thickness=alongX?b.d:b.w;
  for(let n=0;n<count;n++){
   const off=-length/2+(n+.5)*step,x=b.x+(alongX?off:0),z=b.z+(alongX?0:off),y=terrain.sample(x,z);
   for(let k=0;k<3;k++){
    const shift=k===0?Math.sin(n*2.7)*thickness*.05:(k===1?-1:1)*thickness*.17;
    const px=x+(alongX?0:shift),pz=z+(alongX?shift:0);
    const pos=new THREE.Vector3(px,y+b.h*(k===0?.72+Math.sin(n*1.9)*.055:.46+Math.cos(n*2.2+k)*.035),pz);
    const scale=new THREE.Vector3(alongX?step*.55:thickness*(k===0?.43:.32),b.h*(k===0?.26:.42),alongX?thickness*(k===0?.43:.32):step*.55);
    instances.push({pos,scale,c:colors[(n*3+k)%colors.length]});
   }
  }
 }
 if(!instances.length)return;
 const m=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.98}),instances.length),obj=new THREE.Object3D();
 instances.forEach((v,i)=>{obj.position.copy(v.pos);obj.scale.copy(v.scale);obj.rotation.y=0;obj.updateMatrix();m.setMatrixAt(i,obj.matrix);m.setColorAt(i,new THREE.Color(v.c).convertSRGBToLinear());});
 m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.castShadow=true;m.receiveShadow=true;m.name='Home 3 clipped hedge';parent.add(m);
}
