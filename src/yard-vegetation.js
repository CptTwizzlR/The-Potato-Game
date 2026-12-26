// Ett fåtal instansierade meshgrupper och vinduniform; inga objekt per strå.
import * as THREE from 'three';
import { M } from './engine.js';
import { vegetationPlan } from './yard-vegetation-layout.js';
let group=null;
const wind={value:0};
const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function material(){
  const m=M(0xffffff,{vertexColors:true,side:THREE.DoubleSide,roughness:1,metalness:0});
  m.onBeforeCompile=s=>{
    s.uniforms.grassTime=wind;
    s.vertexShader='uniform float grassTime;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 origin=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
      float breeze=sin(origin.x*.62+origin.z*.42-grassTime*1.65)*.63+sin(origin.z*1.5-origin.x*.46-grassTime*2.7)*.30;
      float bend=pow(max(transformed.y,0.)/.32,2.)*.055*breeze;
      vec3 worldWind=vec3(.86,0.,.51);
      transformed.x+=bend*dot(normalize(instanceMatrix[0].xyz),worldWind);
      transformed.z+=bend*dot(normalize(instanceMatrix[2].xyz),worldWind);
    `);
  };
  m.customProgramCacheKey=()=> 'yard-breeze-v1';return m;
}
function builder(){
  const pos=[],col=[];
  const tri=(a,b,c,ca,cb=ca,cc=ca)=>{pos.push(...a,...b,...c);col.push(...ca,...cb,...cc);};
  const geom=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;};
  return {tri,geom};
}
function bladeGeometry(){
  const {tri,geom}=builder();
  const root=[.42,.51,.37],middle=[.72,.84,.53],tip=[1,.98,.69];
  for(let i=0;i<7;i++){
    const a=i*2.399963,dx=Math.cos(a),dz=Math.sin(a),w=.022+(i%3)*.008,h=.13+(i%4)*.042;
    const bx=dx*(.015+i*.009),bz=dz*(.015+i*.009),lean=.045+(i%3)*.024;
    const edge=(t,sign)=>[bx+dx*(lean*t*t)-dz*w*(1-t)*sign/2,h*t,bz+dz*(lean*t*t)+dx*w*(1-t)*sign/2];
    const l=edge(0,-1),r=edge(0,1),L=edge(.52,-1),R=edge(.52,1),u=edge(1,0);
    tri(l,r,L,root,root,middle);tri(r,R,L,root,middle,middle);tri(L,R,u,middle,middle,tip);
  }
  return geom();
}
function cloverGeometry(){
  const {tri,geom}=builder(),leaf=[.20,.42,.12],light=[.43,.68,.19];
  for(let i=0;i<4;i++){
    const a=i*2.4,bx=Math.cos(a)*.10,bz=Math.sin(a)*.10,h=.042+(i%3)*.025;
    tri([0,0,0],[.008,0,0],[bx,h,bz],leaf);
    for(let j=0;j<3;j++){
      const theta=a+j*Math.PI*2/3,dx=Math.cos(theta),dz=Math.sin(theta),center=[bx,h,bz],outer=[bx+dx*.055,h+.006,bz+dz*.055],l=[bx+dx*.027-dz*.026,h+.009,bz+dz*.027+dx*.026],r=[bx+dx*.027+dz*.026,h+.009,bz+dz*.027-dx*.026];
      tri(center,l,outer,light,leaf,light);tri(center,outer,r,light,light,leaf);
    }
  }
  return geom();
}
function flowerGeometry(){
  const {tri,geom}=builder(),green=[.21,.40,.12],white=[.99,.96,.83],yellow=[1,.66,.08];
  for(let n=0;n<3;n++){
    const a=n*2.4,bx=Math.cos(a)*.065,bz=Math.sin(a)*.065,h=.15+n*.044;
    const top=[bx,h,bz];tri([bx-.009,0,bz],[bx+.009,0,bz],top,green);tri([bx,0,bz-.009],[bx,0,bz+.009],top,green);
    for(let j=0;j<6;j++){
      const t=j*Math.PI/3+n,dx=Math.cos(t),dz=Math.sin(t),s=.043;
      const center=[bx,h+.003,bz],l=[bx+dx*.024-dz*.014,h-.005,bz+dz*.024+dx*.014],r=[bx+dx*.024+dz*.014,h-.005,bz+dz*.024-dx*.014],outer=[bx+dx*s,h+.006,bz+dz*s];
      tri(center,l,outer,white);tri(center,outer,r,white);
      tri([bx,h+.009,bz],[bx+dx*.015,h+.007,bz+dz*.015],[bx+Math.cos(t+Math.PI/3)*.015,h+.007,bz+Math.sin(t+Math.PI/3)*.015],yellow);
    }
  }
  return geom();
}
function instances(g,mat,list,name,tint){
  if(!list.length){g.dispose();return null;}
  const m=new THREE.InstancedMesh(g,mat,list.length),o=new THREE.Object3D(),color=new THREE.Color();
  for(let i=0;i<list.length;i++){
    const v=list[i];o.position.set(v.x,-.032,v.z);o.scale.set(v.width,v.height,v.width);o.rotation.set(0,v.rotation,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);
    if(tint)color.setHex(0x507d35).lerp(new THREE.Color(0x99a84e),v.tone);else color.setHex(0xffffff);
    m.setColorAt(i,color);
  }
  m.name=name;m.castShadow=false;m.receiveShadow=true;m.instanceMatrix.needsUpdate=true;
  if(m.instanceColor)m.instanceColor.needsUpdate=true;return m;
}
export function rebuildYardVegetation(scene,y,options){
  if(group){scene.remove(group);const materials=new Set();group.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material);});for(const m of materials)m.dispose();}
  group=new THREE.Group();group.name='Living meadow';const plan=vegetationPlan(y,options),mat=material();
  for(const mesh of [instances(bladeGeometry(),mat,plan.grass,'Wind animated grass',true),instances(cloverGeometry(),mat,plan.clover,'Meadow clover',false),instances(flowerGeometry(),mat,plan.flowers,'Wildflower clusters',false)])if(mesh)group.add(mesh);
  scene.add(group);
}
export function animateYardVegetation(now){wind.value=reduced?0:(now*.001)%3600;}
// Storskalig färgvariation ovanpå den befintliga småskaliga marktexturen.
export function meadowMaterial(mat){
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 meadowXZ;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmeadowXZ=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader='varying vec2 meadowXZ;\n'+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=meadowXZ;float meadowTone=sin(p.x*.71+cos(p.y*.54)*1.7)*.23+sin(p.y*.94+p.x*.23)*.17+cos(p.x*1.6-p.y*1.2)*.10;
      diffuseColor.rgb*=mix(vec3(.79,.88,.79),vec3(1.13,1.08,.88),clamp(.5+meadowTone,0.,1.));
    `);
  };
  mat.customProgramCacheKey=()=> 'meadow-patches-v1';return mat;
}
