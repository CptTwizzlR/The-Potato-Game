// Lätta, formade modeller för potatislagret och den första bärkorgen.
import * as THREE from 'three';
import { M, ctex } from './engine.js';

const TAU = Math.PI * 2;
let jute, hem, seam, stamp, wicker, willow, binding;

function sackMats() {
  if (jute) return;
  const weave = ctex(256,128,(c,w,h)=>{
    c.fillStyle='#be9b6b'; c.fillRect(0,0,w,h);
    for(let i=0;i<4000;i++){
      const x=(i*67+(i>>6)*137)%w, y=(i*47+(i>>5)*17)%h;
      c.fillStyle=i%3 ? '#69513b22' : '#f7d8a943';
      c.fillRect(x,y,1+i%3,1);
    }
    for(let y=0;y<h;y+=3){
      c.fillStyle=y%2 ? '#f0d7b23a' : '#694c2e44'; c.fillRect(0,y,w,1);
    }
    for(let x=0;x<w;x+=4){
      c.fillStyle='#65472b26'; c.fillRect(x,0,1,h);
    }
  });
  jute=M(0xffffff,{map:weave,roughness:.99,side:THREE.DoubleSide});
  hem=M(0xa48659,{roughness:.99});
  seam=M(0xb69b6b,{roughness:1});
  const print=ctex(256,128,(c,w,h)=>{
    c.fillStyle='#4b4b2b'; c.globalAlpha=.78;
    c.lineWidth=4;c.strokeStyle='#4b4b2b';c.strokeRect(7,7,w-14,h-14);
    c.font='900 48px sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText('POTATOES',w/2,50,w-30);
    c.font='bold 20px sans-serif';c.fillText('FARM PRODUCE',w/2,91);
    // Färg som inte tagit överallt i den grova väven.
    c.globalCompositeOperation='destination-out';c.globalAlpha=.30;
    for(let i=0;i<170;i++)c.fillRect((i*71)%w,(i*53)%h,1+i%4,1);
  });
  stamp=new THREE.MeshBasicMaterial({map:print,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
}

function surface(rows, cols, vertex, material, shadow=true) {
  const pos=[],uv=[],tri=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows;pos.push(...vertex(u,v));uv.push(u,v);
    if(i<cols&&j<rows){
      const a=j*(cols+1)+i,b=a+1,d=a+cols+1;
      tri.push(a,b,d,b,d+1,d);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);geo.computeVertexNormals();
  // Släta ut normalerna i UV-sömmen när den första och sista punkten möts.
  const n=geo.attributes.normal,p=geo.attributes.position;
  for(let j=0;j<=rows;j++){
    const a=j*(cols+1), b=a+cols;
    if(Math.hypot(p.getX(a)-p.getX(b),p.getY(a)-p.getY(b),p.getZ(a)-p.getZ(b))>1e-5)continue;
    const m=new THREE.Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();
    n.setXYZ(a,m.x,m.y,m.z);n.setXYZ(b,m.x,m.y,m.z);
  }
  const mesh=new THREE.Mesh(geo,material);
  mesh.castShadow=shadow;mesh.receiveShadow=shadow;return mesh;
}

function tube(points,r,material,closed=false,steps=24) {
  const path=new THREE.CatmullRomCurve3(points.map((p)=>new THREE.Vector3(...p)),closed);
  const m=new THREE.Mesh(new THREE.TubeGeometry(path,steps,r,6,closed),material);m.castShadow=true;return m;
}

const sackProfile=[[0,.012],[.015,.29],[.045,.346],[.12,.382],[.23,.396],[.34,.372],[.425,.326],[.49,.348],[.52,.332]];
const profile=new THREE.SplineCurve(sackProfile.map(([y,r])=>new THREE.Vector2(y,r)));

export function potatoSack(front, seed=0) {
  sackMats();
  const g=new THREE.Group(), p=seed*.61;
  g.name='Jute potato sack';
  const point=(a,t,extra=0)=>{
    const shape=profile.getPoint(t), lip=Math.pow(t,6), fold=.013*Math.sin(6*a+t*3+p)+.006*Math.sin(11*a-t+p);
    const r=shape.y+(fold*(.4+.6*t)+.014*Math.cos(2*a+p))*Math.min(1,t*8)+extra;
    const y=shape.x+lip*(.032*Math.sin(3*a+p)+.019*Math.cos(5*a+p));
    return [Math.sin(a)*r+.032*t*t*Math.sin(p),y,Math.cos(a)*r*.9+.018*t*t*Math.cos(p)];
  };
  g.add(surface(24,56,(u,v)=>point(u*TAU,v),jute));
  g.add(surface(4,56,(u,v)=>{
    const [x,y,z]=point(u*TAU,1,-.002-v*.04);
    return [x,y-v*.058,z];
  },jute,false));
  g.add(tube(Array.from({length:56},(_,i)=>point(i*TAU/56,1)),.013,hem,true,56));
  for (const a of [-Math.PI/2,Math.PI/2]) {
    const pts=Array.from({length:12},(_,i)=>point(a+.06*Math.sin(i/1.8+p),.13+i*.076,.003));
    g.add(tube(pts,.0045,seam,false,24));
  }
  const face=front ? Math.PI : 0;
  const text=surface(6,16,(u,v)=>point(face+(u-.5)*.98,.43+v*.235,.0017),stamp,false);
  g.add(text);
  return g;
}

function basketMats() {
  if(wicker)return;
  // Vävd yta med omväxlande över- och understrån. Fysiska ribbor och kant fångar ljuset.
  const pattern=ctex(256,96,(c,w,h)=>{
    c.fillStyle='#725036';c.fillRect(0,0,w,h);
    for(let y=0;y<6;y++)for(let x=0;x<24;x++) {
      const px=x*w/24,py=y*h/6;
      c.fillStyle=(x+y)%2 ? '#c29b64':'#997245';
      c.fillRect(px,py+1,w/24+.3,h/6-2);
      c.fillStyle=(x+y)%2 ? '#795638' : '#d8b27b';
      c.fillRect(px+1,py,2.4,h/6);
      c.fillStyle='#e3ba7144';c.fillRect(px+3,py+3,w/24-3,1.3);
    }
  });
  wicker=M(0xffffff,{map:pattern,roughness:.95,side:THREE.DoubleSide});
  willow=M(0xc5a16b,{roughness:.83});
  binding=M(0x87623e,{roughness:.9});
}

// Samma mitt och höjd som tidigare, så fram- och tredjeperson delar korg och varuplatser.
export function wovenBasket() {
  basketMats();
  const g=new THREE.Group();
  g.name='Woven carrying basket';g.position.set(0,.92,-.5);
  const at=(a,v,dr=0)=> {
    const r=.307+.015*v+.004*Math.sin(12*a)*v+dr;
    return [r*Math.sin(a),-.080+.157*v,r*.84*Math.cos(a)];
  };
  g.add(surface(8,48,(u,v)=>at(u*TAU,v),wicker));
  const floor=new THREE.Mesh(new THREE.CircleGeometry(.307,32),wicker);
  floor.rotation.x=-Math.PI/2;floor.position.y=-.078;floor.scale.y=.84;g.add(floor);
  for (const [v,r,m] of [[.013,.009,binding],[.19,.006,willow],[.41,.006,willow],[.64,.006,willow],[.86,.006,willow],[1,.013,willow]]) {
    g.add(tube(Array.from({length:48},(_,i)=>at(i*TAU/48,v,.001)),r,m,true,48));
  }
  const arch=Array.from({length:13},(_,i)=>{
    const a=Math.PI-i*Math.PI/12;return [.306*Math.cos(a),.068+.055*Math.sin(a),-.265*Math.sin(a)];
  });
  g.add(tube(arch,.014,willow));
  for(const x of [-.306,.306]){
    const band=new THREE.Mesh(new THREE.SphereGeometry(.023,10,6),binding);
    band.position.set(x,.063,0);band.scale.y=1.3;g.add(band);
  }
  return g;
}
