import * as THREE from 'three';
import {TERRAIN_BASE} from './neighborhood-terrain.js';

// Gemensam höjdgeometri för ordinarie spel och kvarterets översikt.
export function makeTerrainMesh(terrain,material){
  const {x0,x1,z0,z1}=terrain.bounds,w=x1-x0,d=z1-z0;
  const geometry=new THREE.PlaneGeometry(w,d,terrain.nx,terrain.nz);
  geometry.rotateX(-Math.PI/2);
  const position=geometry.attributes.position;
  const color=new Float32Array(position.count*3);
  const cx=(x0+x1)/2,cz=(z0+z1)/2;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)+cx,z=position.getZ(i)+cz,h=terrain.gridHeight(i%(terrain.nx+1),Math.floor(i/(terrain.nx+1)));
    position.setY(i,h);
    const shade=.94+.055*Math.sin(x*.17+z*.08)+.045*Math.cos(z*.13-x*.055)+.055*Math.tanh(h/5);
    color.set([shade,shade+.008,shade-.012],i*3);
  }
  // Terrängtrianglar som korsar trappschaktet måste bort även under
  // tomtens separata beläggning. Övriga marktrianglar behålls.
  if(terrain.excavations?.length){const old=geometry.index.array,indices=[];for(let i=0;i<old.length;i+=3){const ids=[old[i],old[i+1],old[i+2]],xx=ids.map(j=>position.getX(j)+cx),zz=ids.map(j=>position.getZ(j)+cz);if(terrain.excavations.some(r=>Math.min(...xx)<r.x1&&Math.max(...xx)>r.x0&&Math.min(...zz)<r.z1&&Math.max(...zz)>r.z0))continue;indices.push(...ids);}geometry.setIndex(indices);}
  geometry.setAttribute('color',new THREE.BufferAttribute(color,3));
  geometry.computeVertexNormals();
  material.vertexColors=true;
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(cx,TERRAIN_BASE,cz);mesh.receiveShadow=true;mesh.name='Rolling neighborhood terrain';
  return mesh;
}

// Klipp varje marktriangel mot den rektangulära ytan. Det ger identiska
// höjder även i backar, vid vägkorsningar och under uppfarter.
function clip(poly,axis,edge,sign){
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],A=(a[axis]-edge)*sign,B=(b[axis]-edge)*sign;
    if(A>=0)out.push(a);
    if((A>=0)!==(B>=0)){
      const t=A/(A-B);out.push(a.map((v,k)=>v+(b[k]-v)*t));
    }
  }
  return out;
}
export function appendTerrainRect(target,terrain,r,offset,skipExcavations=false){
  if(!skipExcavations&&terrain.excavations?.length){
    let parts=[r];for(const e of terrain.excavations){parts=parts.flatMap(q=>{
      const a=Math.max(q.x0,e.x0),b=Math.min(q.x1,e.x1),c=Math.max(q.z0,e.z0),d=Math.min(q.z1,e.z1);
      if(a>=b||c>=d)return [q];return [{...q,x1:a},{...q,x0:b},{x0:a,x1:b,z0:q.z0,z1:c},{x0:a,x1:b,z0:d,z1:q.z1}].filter(p=>p.x1>p.x0&&p.z1>p.z0);});}
    for(const p of parts)appendTerrainRect(target,terrain,p,offset,true);return;
  }
  const {bounds:{x0,z0},nx,nz,dx,dz,gridHeight}=terrain;
  const i0=Math.max(0,Math.floor((r.x0-x0)/dx)),j0=Math.max(0,Math.floor((r.z0-z0)/dz));
  const i1=Math.min(nx-1,Math.floor((r.x1-x0)/dx)),j1=Math.min(nz-1,Math.floor((r.z1-z0)/dz));
  const point=(i,j)=>[x0+i*dx,TERRAIN_BASE+gridHeight(i,j)+offset,z0+j*dz];
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j);
    for(let poly of [[a,b,d],[b,c,d]]){
      for(const [axis,edge,sign] of [[0,r.x0,1],[0,r.x1,-1],[2,r.z0,1],[2,r.z1,-1]]){poly=clip(poly,axis,edge,sign);if(poly.length<3)break}
      for(let k=1;k+1<poly.length;k++)target.push(...poly[0],...poly[k],...poly[k+1]);
    }
  }
}

// Rektangulär häck/staketvolym med terrängföljande ovansida och
// lodräta sidor. Inga svävande raka balkar över sänkor.
export function appendTerrainBlock(target,terrain,r,height){
  const top=[];appendTerrainRect(top,terrain,r,height+.055);
  target.push(...top);
  const bottom=p=>[p[0],p[1]-height-.09,p[2]];
  const edge=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])>1e-7 &&
    [[0,r.x0],[0,r.x1],[2,r.z0],[2,r.z1]].some(([i,k])=>Math.abs(a[i]-k)<1e-7&&Math.abs(b[i]-k)<1e-7);
  for(let i=0;i<top.length;i+=9){
    const tri=[top.slice(i,i+3),top.slice(i+3,i+6),top.slice(i+6,i+9)];
    for(let j=0;j<3;j++){
      const a=tri[j],b=tri[(j+1)%3];if(!edge(a,b))continue;
      const A=bottom(a),B=bottom(b);
      target.push(...b,...a,...A,...b,...A,...B);
    }
  }
}
