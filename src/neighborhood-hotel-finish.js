import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Samma matta, lätt rundade trä-, sten- och textiluttryck som Home 3.
// Kartorna är sömlösa och deterministiska; inga nätverksanrop eller stora bitmapfiler.
const textures=new Map(),geometries=new Map();
export function hotelTexture(kind){
 if(textures.has(kind))return textures.get(kind);
 const n=256,a=new Uint8Array(n*n*4),tau=Math.PI*2;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,f=Math.sin(tau*(u*27+v*19))*Math.cos(tau*(u*13-v*23)),coarse=Math.sin(tau*(u*3+v*2))*Math.cos(tau*(u*2-v*4));
  let g=247+3*f;
  if(kind==='wood')g=236+9*Math.sin(tau*(u*17+.13*Math.sin(v*tau)+.06*Math.sin(v*tau*3)))+7*coarse+3*f;
  if(kind==='planks'){
   const col=Math.floor(u*6),j=(v+col*.333)%1,edge=Math.min((u*6)%1,1-(u*6)%1,j,1-j);
   const variation=19*Math.sin((col+1)*2.67)+7*Math.cos((col+1)*8.71),grain=5*Math.sin(tau*(u*53+.18*Math.sin(v*tau)+.08*Math.sin(v*tau*3)));
   const knotR=Math.hypot((u-(col+.47)/6)*13,v-.57);
   g=edge<.013?160:229+variation+grain+5*coarse+4*f+7*Math.cos(knotR*74)*Math.exp(-knotR*18);
  }
  if(kind==='fabric')g=239+4*Math.cos(x*Math.PI)+4*Math.cos(y*Math.PI)+2*f;
  if(kind==='stone')g=235+8*coarse+5*f;
  if(kind==='plaster')g=245+3*coarse+3*f;
  if(kind==='tile'){let edge=Math.min((u*4)%1,1-(u*4)%1,(v*4)%1,1-(v*4)%1);g=edge<.022?180:243+3*coarse;}
  const i=(y*n+x)*4;a[i]=a[i+1]=a[i+2]=Math.max(0,Math.min(255,g));a[i+3]=255;
 }
 const t=new THREE.DataTexture(a,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;textures.set(kind,t);return t;
}
const wood=[0x9b6439,0xbc8a50,0x503320,0xad8154,0x855535,0xc0986d,0x6a4832,0x987046,0xe3c59a];
const fabric=[0x476776,0xa99874,0xa68b7c,0x70834a,0xf4eee1,0xe3d3b9,0xa4533b,0xcbb38b,0x829a98,0xb6b9a2,0x8e514a];
const metal=[0x67696a,0xc9a05d,0xb58a48,0x3c4142,0xb9b8ad,0x6b6660];
export function hotelMaterial(c,glow=false){
 let kind=wood.includes(c)?'wood':fabric.includes(c)?'fabric':metal.includes(c)?'metal':c===0x7d9ca5?'glass':c===0xb78d60?'planks':c===0xc6b393||c===0xd9d3c7?'tile':[0x9b9180,0xa45136,0xb45e41,0x434d52,0x596268,0x85513c,0x9c6a50,0xb46848,0x9a4f38,0xc17755,0xd3c0a3,0x9e9584,0x515e66,0x48565e,0x5b6870,0x46525b,0xa4593b,0xaf6247,0xa96145,0xa05a3f,0xb16649,0x48545d,0x4e5a62,0x4a5760,0x525d65].includes(c)?'stone':'plaster';
 if(c===0x7d9ca5)return new THREE.MeshStandardMaterial({color:new THREE.Color(0x9eafb2).convertSRGBToLinear(),roughness:.19,metalness:.08,transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide});
 let col=new THREE.Color(c).convertSRGBToLinear();
 return new THREE.MeshStandardMaterial({color:col,roughness:kind==='metal'?.32:kind==='fabric'?.95:kind==='wood'?.72:.88,metalness:kind==='metal'?.45:0,map:kind==='metal'?null:hotelTexture(kind),emissive:glow?col:0,emissiveIntensity:glow?.60:0});
}
// Radien är i världsenheter, inte skalad med möbeln. Golv och väggar förblir täta.
export function hotelBox(w,h,d,bevel=true,soft=false){
 const smallest=Math.min(w,h,d),round=soft&&smallest>.12&&Math.max(w,h,d)<2.5,r=bevel&&smallest>.045&&Math.max(w,h,d)<5?Math.min(round?.075:.026,smallest*(round?.37:.22)):0;
 const k=[w,h,d,r,round?2:1].map(v=>v.toFixed(5)).join('/');
 if(geometries.has(k))return geometries.get(k);
 const g=r?new RoundedBoxGeometry(w,h,d,round?2:1,r):new THREE.BoxGeometry(w,h,d);
 const p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
  // En repeterad textur motsvarar ca 1,35 m på varje yta.
  uv.setXY(i,(nx>ny&&nx>nz?z:x)/1.35,(ny>nx&&ny>nz?z:y)/1.35);
 }
 geometries.set(k,g);return g;
}

// Mjuka lokala kontaktskuggor (som det bakade AO-lagret i Home 3).
let contact;
export function hotelContactMaterial(){
 if(contact)return contact;
 const n=64,a=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const d=Math.hypot((x+.5-n/2)/(n/2),(y+.5-n/2)/(n/2)),i=(y*n+x)*4;
  a[i]=a[i+1]=a[i+2]=0;a[i+3]=Math.round(115*Math.pow(Math.max(0,1-d*d),2.1));
 }
 const map=new THREE.DataTexture(a,n,n,THREE.RGBAFormat);map.needsUpdate=true;map.magFilter=THREE.LinearFilter;
 contact=new THREE.MeshBasicMaterial({map,transparent:true,opacity:.65,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 return contact;
}
