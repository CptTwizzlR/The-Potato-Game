import * as THREE from 'three';
import { OFFICE, PLACE, ROOM_LEFT, ROOM_RIGHT, FACTORY_GRID } from './config.js';
import { G,session } from './state.js';
import { scene, mat, M, box, cyl, ctex } from './engine.js';
import { COL, addCollider } from './collision.js';
import { hasResearch } from './skills.js';
export let labTarget = null;
export function mountSeasoningLab(remote) {
  if(!hasResearch('seasoning_lab'))return labTarget;
  const remoteSpot=session.coopRole==='guest' && Array.isArray(remote) && remote.length===2 && remote.every(Number.isFinite) ? remote : null;
  if(labTarget || (session.coopRole==='guest'&&!remoteSpot))return labTarget;
  const occupied = COL.slice(), w=FACTORY_GRID.beltWidth/2;
  for (const belt of G.gridBelts||[]) for (const cell of belt.path||[]) {
    const [x,z]=cell.map(v=>v*FACTORY_GRID.cell); occupied.push([x-w,x+w,z-w,z+w]);
  }
  for(const arm of G.gridArms||[])if(Array.isArray(arm.base)){
    const [x,z]=arm.base.map(v=>v*FACTORY_GRID.cell); occupied.push([x-.36,x+.36,z-.36,z+.36]);
  }
  const candidates = remoteSpot?[remoteSpot]:[2,3,4,5,6,8,10,12,16,20,24,28].flatMap(r=>
    [[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,-1],[-1,1],[1,-1]].map(axis=>[OFFICE.x+axis[0]*r,OFFICE.z+axis[1]*r]));
  for(const [x,z] of candidates){
    const footprint=[x-.73,x+.73,z-.33,z+1.00];
    if(footprint[0]<=ROOM_LEFT || footprint[1]>=ROOM_RIGHT || footprint[2]<=-PLACE.d/2 || footprint[3]>=PLACE.d/2)continue;
    if(!remoteSpot && occupied.some(b=>footprint[0]<b[1]&&footprint[1]>b[0]&&footprint[2]<b[3]&&footprint[3]>b[2]))continue;
    const g=new THREE.Group(), olive=M(0x53634a,{metalness:.2,roughness:.5}), cream=M(0xecdcb9), red=M(0x984f35);
    g.position.set(x,0,z);g.name='Seasoning Lab';scene.add(g);
    box(1.40,.10,.65,mat.wood,0,.92,0,g);
    box(1.36,.06,.58,olive,0,.3,0,g);
    for(const a of [-1,1])for(const b of [-1,1])box(.065,.87,.065,olive,a*.62,.44,b*.25,g);
    box(.35,.07,.29,mat.steel,-.45,1.005,.06,g);
    box(.25,.07,.12,mat.dark,-.45,1.047,.18,g);
    cyl(.19,.13,.16,mat.steel,.28,1.05,.08,g,24);
    for(const [i,m] of [cream,red,olive].entries()){
      cyl(.058,.058,.17,m,-.12+i*.17,1.055,-.20,g,16);
      cyl(.065,.065,.028,mat.steel,-.12+i*.17,1.145,-.20,g,16);
    }
    const signMap=ctex(400,95,(c,w,h)=>{
      c.fillStyle='#efe4c8';c.fillRect(0,0,w,h);
      c.fillStyle='#354833';c.textAlign='center';c.textBaseline='middle';
      c.font='700 51px Barlow Condensed,sans-serif';c.fillText('SEASONING LAB',w/2,h/2,w-36);
    });
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.33,.32),new THREE.MeshBasicMaterial({map:signMap,toneMapped:false}));
    sign.position.set(0,1.51,-.18);g.add(sign);
    for(const a of [-1,1])box(.045,.47,.045,olive,a*.56,1.20,-.26,g);
    addCollider(x-.70,x+.70,z-.32,z+.32,1.25);
    labTarget={seasoningLab:true,x,z,sx:x,sz:z+.93,g};
    return labTarget;
  }
  return null;
}
