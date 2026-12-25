// Odlingsytans geometri är helt visuell. Samma sparade växtstadier driver alla klienter.
import * as THREE from 'three';
import { M, ctex } from './engine.js';
import { FARM, VARIETIES } from './config.js';
import { potato, skinFor } from './potato.js';
import { moisture, stress } from './farming-rules.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const color=(hex)=>new THREE.Color(hex);
const dummy=new THREE.Object3D();
const rowX=[-.60,0,.60],rowZ=[-.60,0,.60];
const size=FARM.plot,half=size/2;

function soilTexture(){
  const rand=rng(39199);
  const t=ctex(384,384,(c,w,h)=>{
    c.fillStyle='#59412e';c.fillRect(0,0,w,h);
    const dirt=['#37281d','#71513a','#654733','#8c6950','#463122','#9b7a56'];
    for(let i=0;i<11500;i++){
      c.fillStyle=dirt[Math.floor(rand()*dirt.length)];c.globalAlpha=.22+rand()*.45;
      c.beginPath();c.ellipse(rand()*w,rand()*h,1+rand()*3.8,.7+rand()*2.2,rand()*Math.PI,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=.8;
    for(let i=0;i<110;i++){
      const x=rand()*w,y=rand()*h,r=1.5+rand()*3.2;
      c.fillStyle='#37291e';c.beginPath();c.ellipse(x,y,r,r*.6,.4,0,Math.PI*2);c.fill();
      c.fillStyle='#8c6b4c';c.beginPath();c.ellipse(x-.6,y-.7,r*.65,r*.35,.4,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1;
  });
  return t;
}
const dirtMap=soilTexture();
const soil=[0xffffff,0xd4c3a8,0x776a57].map(hex=>M(hex,{map:dirtMap,roughness:1,metalness:0,vertexColors:true}));

// En mjuk jordvall med tre kupade rader, ojämn yta och avfasade kanter.
function ridgeHeight(x,z,seed){
  const edge=smooth((half-Math.max(Math.abs(x),Math.abs(z)))/.20);
  let row=0;
  for(const zz of rowZ)row=Math.max(row,Math.exp(-Math.pow((z-zz-.026*Math.sin(x*6+seed))/ .125,2)));
  return .018+edge*(.045+.138*row+.014*Math.sin(x*19+z*13+seed)+.012*Math.cos(z*23-x*12-seed));
}
function bedGeometry(seed){
  const n=36, v=[],uv=[],cols=[],idx=[],r=rng(seed*71+3);
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const a=i/n,b=j/n,x=(a-.5)*size,z=(b-.5)*size;
    const edgeX=i===0||i===n,edgeZ=j===0||j===n;
    const jitterX=edgeX?(.018*Math.sin(z*12+seed)):(r()-.5)*.021;
    const jitterZ=edgeZ?(.018*Math.cos(x*13+seed)):(r()-.5)*.021;
    const xx=x+jitterX,zz=z+jitterZ;
    const y=ridgeHeight(xx,zz,seed);
    v.push(xx,y,zz);uv.push(a,b);
    const s=.80+r()*.15+Math.min(.10,y*.42);cols.push(s,s,s);
    if(i<n&&j<n){const k=j*(n+1)+i;idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);}
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;
}

// En kompakt planta med sammansatta blad (bladpar och ändblad), mittnerv och böjda stjälkar.
// En enda geometri per planta håller kostnaden låg även när fältet byggs ut.
function plantGeometry(seed){
  const r=rng(seed),verts=[],cols=[];
  const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  const tri=(a,b,c,ca,cb=ca,cc=ca)=>{for(const [p,q] of [[a,ca],[b,cb],[c,cc]]){verts.push(p.x,p.y,p.z);cols.push(q.r,q.g,q.b);}};
  const stem=(a,b,r1,r2,c)=>{
    const dir=b.clone().sub(a).normalize(),u=vec(0,1,0).cross(dir);
    if(u.lengthSq()<.001)u.set(1,0,0);else u.normalize();
    const w=dir.clone().cross(u);
    for(let i=0;i<5;i++){
      const ring=(p,rad,k)=>p.clone().addScaledVector(u,Math.cos(k*Math.PI*2/5)*rad).addScaledVector(w,Math.sin(k*Math.PI*2/5)*rad);
      const p=ring(a,r1,i),q=ring(a,r1,i+1),s=ring(b,r2,i),t=ring(b,r2,i+1);
      tri(p,q,s,c);tri(q,t,s,c);
    }
  };
  const leaflet=(origin,dir,length,width,shade)=>{
    const d=dir.clone().normalize(),side=vec(-d.z,0,d.x).normalize();
    const base=origin,tip=origin.clone().addScaledVector(d,length);tip.y-=length*.18;
    const mid=origin.clone().addScaledVector(d,length*.49);mid.y+=length*.11;
    const leaf=color(shade).convertSRGBToLinear(),edge=leaf.clone().multiplyScalar(.74),vein=leaf.clone().lerp(color(0x9ca34a).convertSRGBToLinear(),.20);
    const rings=[.21,.48,.74].map((t,i)=>{
      const p=origin.clone().addScaledVector(d,length*t);
      p.y+=length*(Math.sin(t*Math.PI)*.05-t*.10);
      return [-1,1].map(s=>p.clone().addScaledVector(side,width*[.68,1,.67][i]*s));
    });
    const outline=[base,rings[0][0],rings[1][0],rings[2][0],tip,rings[2][1],rings[1][1],rings[0][1]];
    for(let i=0;i<outline.length;i++)tri(mid,outline[i],outline[(i+1)%outline.length],vein,edge,leaf);
    // Tunn, ljus mittnerv på ovansidan.
    stem(base.clone().add(vec(0,.002,0)),mid.clone().add(vec(0,.002,0)),.0025,.0017,vein);
    stem(mid.clone().add(vec(0,.002,0)),tip.clone().add(vec(0,.002,0)),.0017,.0005,vein);
  };
  const greens=[0x467c32,0x326829,0x518237,0x3e742f,0x588f3d];
  const stalk=color(0x60823a).convertSRGBToLinear(),height=.36+r()*.11;
  stem(vec(0,0,0),vec(.012,height,0),.017,.006,stalk);
  for(let i=0;i<8;i++){
    const a=i*2.399963+r()*.22,dx=Math.cos(a),dz=Math.sin(a);
    const h=.065+i*.033+r()*.025,length=.22+(1-i/9)*.13+r()*.04;
    const root=vec(0,h,0),end=vec(dx*length,h+.09+(i>5?.07:0),dz*length);
    stem(root,end,.009,.0025,stalk);
    for(const t of [.38,.67]){
      for(const s of [-1,1]){
        const p=root.clone().lerp(end,t),d=vec(dx*.48-dz*s*.88,.12+(.12*r()),dz*.48+dx*s*.88);
        leaflet(p,d,(.115+r()*.045)*(1-t*.23),.045+r()*.016,greens[(i+(s+1)/2)%greens.length]);
      }
    }
    leaflet(root.clone().lerp(end,.82),vec(dx,.19,dz),.135+r()*.036,.05,greens[i%greens.length]);
  }
  // Ett par upprättstående yngre blad i mitten.
  for(let i=0;i<3;i++){const a=i*2.1;leaflet(vec(.012,height-.025,0),vec(Math.cos(a)*.5,.75,Math.sin(a)*.5),.16,.045,greens[(i+2)%greens.length]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));g.computeVertexNormals();return g;
}
const plantGeo=plantGeometry(12811);
const plantMat=M(0xffffff,{vertexColors:true,side:THREE.DoubleSide,roughness:.92,metalness:0});
const skins=new Map();
function dirtSkin(v){
  v=VARIETIES[v]?v:'russet';
  if(!skins.has(v)){const m=skinFor(v).clone();m.color.multiplyScalar(.5);m.roughness=1;skins.set(v,m);}
  return skins.get(v);
}
// Samma råpotatis som på arbetsbänkarna, lite mörkare eftersom den just har grävts upp.
const potatoGeo=potato(3).whole;
const moundMat=M(0x8c7660,{map:dirtMap,roughness:1,metalness:0});
const moundGeo=new THREE.SphereGeometry(.105,10,5);
const healthy=color(0xd8f3c6),young=color(0xe4f6b8),gold=new THREE.Color(1.65,.78,.28),wilt=new THREE.Color(1.3,.57,.23);

export function createFarmPlot(group,i){
  const bed=new THREE.Mesh(bedGeometry(i+1),soil[1]);bed.name='Ridged soil';bed.castShadow=bed.receiveShadow=true;group.add(bed);
  const sprouts=new THREE.InstancedMesh(plantGeo,plantMat,9);sprouts.name='Potato plants';sprouts.castShadow=sprouts.receiveShadow=true;sprouts.frustumCulled=false;group.add(sprouts);
  const mounds=new THREE.InstancedMesh(moundGeo,moundMat,9);mounds.name='Planted soil marks';mounds.castShadow=mounds.receiveShadow=true;mounds.frustumCulled=false;group.add(mounds);
  const tubers=new THREE.InstancedMesh(potatoGeo,dirtSkin("russet"),12);tubers.name='Uprooted potatoes';tubers.castShadow=tubers.receiveShadow=true;tubers.frustumCulled=false;group.add(tubers);
  const points=[],r=rng(781+i*59);
  for(const z of rowZ)for(const x of rowX){
    const px=x+(r()-.5)*.085,pz=z+(r()-.5)*.060;
    points.push({x:px,z:pz,y:ridgeHeight(px,pz,i+1)-.012,rot:r()*Math.PI*2,scale:.88+r()*.22,tint:.86+r()*.14});
  }
  const roots=Array.from({length:12},(_,k)=>{
    const p=points[k%9],a=r()*6.28,dist=.13+r()*.15;
    const x=p.x+Math.cos(a)*dist,z=p.z+Math.sin(a)*dist;
    return {x,z,y:ridgeHeight(x,z,i+1),rot:r()*6.28,scale:.88+r()*.37};
  });
  for(let k=0;k<points.length;k++){
    const p=points[k];dummy.position.set(p.x,p.y+.006,p.z);dummy.rotation.set(0,p.rot,0);dummy.scale.set(1.05,.31,1.10);dummy.updateMatrix();mounds.setMatrixAt(k,dummy.matrix);
  }
  mounds.instanceMatrix.needsUpdate=true;
  const result={bed,sprouts,mounds,tubers,points,roots,visualKey:null};
  updateFarmPlot(result,null,0,null,0,i);return result;
}

export function updateFarmPlot(p,d,g,job,time,i){
  const planted=!!d?.v,moist=planted?moisture(d):.65;
  const activeJob=job&&job.plot===i&&job.end>job.start;
  const phase=activeJob?clamp((time-job.start)/(job.end-job.start)):0;
  const digging=planted&&g>=1?(d.work?.kind==='harvest'?smooth((d.work.p-.14)/.65):activeJob?smooth((phase-.30)/.18):0):0;
  const recovered=!planted&&d?.leftovers?.n?Math.min(12,d.leftovers.n):0;
  const damage=planted?stress(d):0;
  const growth=planted?smooth((g-.045)/.86):0;
  // Kvantisera renderuppdateringar; bladens baser ligger kvar på respektive jordrad.
  const key=[planted,Math.round(g*150),Math.round(digging*60),Math.round(damage*30),moist<.24?0:moist>.91?2:1,activeJob?Math.round(phase*80):0,recovered].join(':');
  if(key===p.visualKey)return;p.visualKey=key;
  p.bed.material=soil[moist<.24?0:moist>.91?2:1];
  p.mounds.visible=planted&&g<.13;
  p.sprouts.visible=planted&&g>.045&&digging<.999;
  const baseTint=young.clone().lerp(healthy,smooth(g/.4)).lerp(gold,smooth((g-.77)/.23)*.90).lerp(wilt,damage*.74);
  const s=.13+.87*growth;
  p.points.forEach((v,k)=>{
    const lift=smooth((digging-k*.06)/.47);
    const sc=s*v.scale*(1-lift);
    dummy.position.set(v.x,v.y,v.z);dummy.rotation.set(0,v.rot,0);dummy.scale.set(sc,sc,sc);dummy.updateMatrix();
    p.sprouts.setMatrixAt(k,dummy.matrix);
    p.sprouts.setColorAt(k,baseTint.clone().multiplyScalar(v.tint));
  });
  p.sprouts.instanceMatrix.needsUpdate=true;if(p.sprouts.instanceColor)p.sprouts.instanceColor.needsUpdate=true;
  // Potatisen är under jorden fram till att spelaren eller HD-01 faktiskt gräver.
  // Efter gripögonblicket finns lasten i drönarmodellen, inte dubbelt på marken.
  const count=activeJob?(phase>=.30&&phase<.48?3:0):planted?Math.floor(digging*12):recovered;
  p.tubers.visible=count>0;p.tubers.count=count;p.tubers.material=dirtSkin(d?.v||d?.leftovers?.v);
  for(let k=0;k<count;k++){
    const root=activeJob?{x:(k-1)*.14,z:.035+(k%2)*.11,y:.18,rot:k*1.4,scale:.84}:p.roots[k];
    const rise=activeJob?smooth((phase-.30)/.13):planted?smooth((digging-k*.06)/.36):1;
    dummy.position.set(root.x,root.y-.10+rise*.115,root.z);dummy.rotation.set(.08*Math.sin(k),root.rot,.08*Math.cos(k));dummy.scale.setScalar(root.scale);dummy.updateMatrix();p.tubers.setMatrixAt(k,dummy.matrix);
  }
  p.tubers.instanceMatrix.needsUpdate=true;
}
