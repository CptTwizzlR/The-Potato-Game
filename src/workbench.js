// En sammanhängande plåt med pressade hörn och vikt kant, även på maskinhyllorna.
import * as THREE from 'three';
import { M, mat, box, mesh, ctex } from './engine.js';
import { benchLayout, TOP } from './station-space.js';
import {addInspectionBenchDetails} from './inspection-bench-models.js';

const colors = { in:'#449ff4', out:'#37bf83', rejects:'#ed5345', refill:'#ffca45' };
const labels = new Map(), pans = new Map(), trim = {};
const rail = M(0x46525b, {metalness:.61});
const steel = M(0xb9c6ce, {metalness:.61, roughness:.39, side: THREE.DoubleSide,
  roughnessMap:ctex(64,128,(c,w,h)=>{
    for(let i=0;i<h;i++) { const k=201+Math.round(Math.sin(i*37)*40); c.fillStyle='rgb('+[k,k,k]+')'; c.fillRect(0,i,w,1); }
  }) });

export function stationLabel(p, side, title, x, y, z) {
  const width = Math.max(.19, .035*title.length+.07);
  if (!labels.has(title)) {
    const map = ctex(Math.round(width*1100), 92, (c,w,h) => {
      c.fillStyle='#18252d'; c.fillRect(0,0,w,h);
      c.fillStyle=colors[side]; c.fillRect(0,0,13,h);
      c.font='bold 56px sans-serif'; c.fillStyle='#ffffff';
      c.textBaseline='middle'; c.textAlign='center'; c.fillText(title,w/2+6,h/2+3,w-32);
    });
    labels.set(title, new THREE.MeshBasicMaterial({ map, toneMapped:false }));
  }
  const plaque = box(width+.014,.096,.018,rail,x,y,z+.016,p);
  plaque.rotation.x=-.26;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width,.084),labels.get(title));
  sign.position.z=.0095; plaque.add(sign);
}

function pan(w,d) {
  const key = w+'/'+d;
  if (pans.has(key)) return pans.get(key);
  const pos=[], uv=[], ids=[], n=24;
  // Profilen går från botten upp längs insidan och tillbaka längs utsidan.
  for(const [inset,h] of [[.021,.018],[.014,.024],[.009,.070],[.005,.074],[0,.071],[.005,.016],[.012,0]]) {
    for(let i=0;i<n;i++) {
      const q=Math.floor(i/6), a=(q+i%6/5)*Math.PI/2;
      const x=(q===0||q===3?1:-1)*(w/2-.043)+(.043-inset)*Math.cos(a);
      const z=(q<2?1:-1)*(d/2-.043)+(.043-inset)*Math.sin(a);
      pos.push(x,h,z); uv.push(.5+x/w,.5+z/d);
    }
  }
  for(let i=0;i<n;i++) {
    for(let j=0;j<6;j++) {
      const a=j*n+i, b=j*n+(i+1)%n;
      ids.push(a,b,a+n,b,b+n,a+n);
    }
    if(i>0 && i<n-1) ids.push(0,i+1,i);
  }
  // Slut plåtens undersida så att kanten också håller ihop från låg kameravinkel.
  for(let i=1;i<n-1;i++) ids.push(6*n,6*n+i,6*n+i+1);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(ids); g.computeVertexNormals(); pans.set(key,g);
  return g;
}

export function createSteelTray(p,t,base=TOP) {
  const {x,z,w,d,side}=t;
  const g = mesh(pan(w,d),steel,x,base,z,p);
  g.name='Steel tray '+side+' '+t.name;
  if (colors[side]) {
    trim[side] ??= M(colors[side]);
    box(w-.105,.018,.006,trim[side],0,.047,d/2,g);
  }
  if (t.drain) for(let j=0;j<12;j++)
    box(w-.05,.008,.012,rail,0,.022,(j-5.5)*(d-.065)/11,g);
}

// Limträ och olivgrönt underrede. Ådringen delas av alla arbetsbänkar.
const oak = M(0xffffff,{roughness:.72,metalness:0,map:ctex(512,256,c=>{
  for(let i=0;i<8;i++){
    c.fillStyle=['#cd9257','#daab70','#d49d60'][i%3];
    c.fillRect(0,i*32,512,32);
    c.fillStyle='#af7844'; c.fillRect(0,i*32,512,1);
    for(let k=1;k<7;k++){
      c.strokeStyle='rgba(99,51,13,.13)'; c.beginPath();
      for(let x=0;x<=512;x+=8)c.lineTo(x,i*32+k*4+Math.sin(x*.027+i+k*.25)*1.6);
      c.stroke();
    }
  }
})});
const enamel = M(0x536539,{roughness:.5,metalness:.25});
export function workBench(s,p) {
  const {x,z,w,d,trays,front}=benchLayout(s);
  box(w,.092,d,oak,x,TOP-.046,z,p);
  box(w-.04,.065,d-.044,enamel,x,TOP-.1245,z,p);
  for (const i of [-1,1]) {
    box(.065,.075,d-.16,enamel,x+i*(w/2-.09),.24,z,p);
  }
  box(w-.18,.075,.065,enamel,x,.24,z-d/2+.09,p);
  for (const i of [-1,1]) for (const j of [-1,1]) {
    const a=x+i*(w/2-.09), b=z+j*(d/2-.09);
    box(.083,.78,.083,enamel,a,.438,b,p);
    box(.092,.048,.092,rail,a,.024,b,p);
  }
  for (const t of trays) {
    createSteelTray(p,t);
    stationLabel(p,t.side,t.bag?'OUT · SEALED':t.side.toUpperCase(),t.x,TOP-.054,front);
  }
  if(s.k===0)addInspectionBenchDetails(s,p);
  if(s.k===1)addInspectionBenchDetails(s,p,{name:"Peeling",store:"peelBenchDetails",peeling:true});
  if(s.k===2)addInspectionBenchDetails(s,p,{name:"Slicing",store:"sliceBenchDetails",peeling:true});
  if(s.k===3&&s.d.id==='fry')addInspectionBenchDetails(s,p,{name:"Frying",store:"fryBenchDetails",peeling:true,steelAt3:true});
  if(s.k===4&&s.d.id==='krydd')addInspectionBenchDetails(s,p,{name:"Seasoning",store:"seasonBenchDetails",peeling:true,steelAt3:true});
  if(s.k===5&&s.d.id==='pase')addInspectionBenchDetails(s,p,{name:'Bagging',store:'bagBenchDetails',steelAt3:true});
  if (s.k===4) stationLabel(p,'refill','REFILL',-.61,TOP-.054,front);
}
