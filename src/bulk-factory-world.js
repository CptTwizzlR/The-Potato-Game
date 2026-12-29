import * as T from 'three';
import {scene,cam} from './engine.js';
import {COL} from './collision.js';
import {G,session} from './state.js';
import {P} from './player.js';
import {roomBounds,keepClear} from './station-layout.js';
import {GRID,MACHINES,BULK_TIERS,bulkTier,bulkNodeSpec,bulkMaterialQty,bulkCrateHint,statusOf,CASE} from './bulk-production.js';
import {bulkKnown,bulkUnlocked,worldBulkCell,bulkCellAt,validBulkCell,BULK_GRID_Z} from './bulk-factory-rules.js';
import {buildNode,makeBelt,disposeGroup,animateBulkModel,animateBulkBelt,crate,textSprite} from './bulk-production-view.js';
import {makeAimPulse,animateAimPulse} from './aim-pulse.js';

const root=new T.Group();root.name='Integrated bulk production';root.position.z=BULK_GRID_Z;
const rackRoot=new T.Group();rackRoot.name='Bulk equipment delivery crate';
const models=new Map(),belts=new Map(),colliders=[];
let rack=null,rackCol=null,lastVersion=null;
const ray=new T.Ray(),direction=new T.Vector3(),tmp=new T.Vector3();
const pulses={in:makeAimPulse(12,true),out:makeAimPulse(12,true)};
for(const pulse of Object.values(pulses)){pulse.group.visible=false;scene.add(pulse.group);}
const overlap=(a,b,gap=0)=>a[0]<b[1]+gap&&a[1]>b[0]-gap&&a[2]<b[3]+gap&&a[3]>b[2]-gap;
const cellBounds=(p,r=1.69)=>{const [x,z]=worldBulkCell(p);return [x-r,x+r,z-r,z+r];};
const colFor=(box,height)=>{box.height=height;COL.push(box);colliders.push(box);return box;};
function clear(){
  for(const m of models.values())disposeGroup(m.g);
  for(const b of belts.values())disposeGroup(b.group);
  root.clear();models.clear();belts.clear();
  for(const c of colliders){const i=COL.indexOf(c);if(i>=0)COL.splice(i,1);}colliders.length=0;
}
function rackPosition(){
  if(rack)return rack;
  const spots=[[-30,10.5],[-31,7.75],[-30,12.25],[-25.75,13.5],[-31.5,3.75],[28,13.5]];
  const obs=COL.concat(keepClear());
  for(const [x,z] of spots){
    const c=[x-.83,x+.83,z-.68,z+.68];
    if(obs.some(b=>overlap(c,b,.35)))continue;
    return {x,z,col:c};
  }
  return null;
}
function mountRack(){
  if(rack||!bulkUnlocked(G))return;
  const p=rackPosition();if(!p)return;
  rack=p;scene.add(rackRoot);rackRoot.position.set(p.x,0,p.z);
  crate(rackRoot,0,0,0,false,1.30);
  const sign=textSprite('BULK EQUIPMENT',{w:2.05});sign.position.set(0,1.48,0);sign.material.depthTest=true;rackRoot.add(sign);
  rackCol=p.col;rackCol.height=1.05;COL.push(rackCol);
}
export function bulkRack(){return bulkUnlocked(G)?rack:null;}
// Bunta statiska delar så en stor produktionslinje inte lägger hundratals
// extra skuggritningar per maskin. Rörliga axlar, kartonger och skyltar behålls separat.
function batchBulkStatic(g,excluded=[]){
  const ignore=new Set(excluded),groups=new Map(),inv=new T.Matrix4();
  g.updateMatrixWorld(true);inv.copy(g.matrixWorld).invert();
  g.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||!o.visible)return;
    for(let p=o;p&&p!==g;p=p.parent)if(ignore.has(p)||p.name==='bulkCase')return;
    const k=o.geometry.uuid+'|'+o.material.uuid;
    if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o);
  });
  for(const meshes of groups.values()){
    if(meshes.length<2)continue;
    const first=meshes[0],inst=new T.InstancedMesh(first.geometry,first.material,meshes.length);
    inst.receiveShadow=true;inst.castShadow=false;inst.frustumCulled=false;
    for(let i=0;i<meshes.length;i++){inst.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,meshes[i].matrixWorld));meshes[i].parent.remove(meshes[i]);}
    inst.instanceMatrix.needsUpdate=true;g.add(inst);
  }
  g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
}
function install(s){
  clear();
  if(!root.parent)scene.add(root);
  for(const n of s.nodes){
    const m=buildNode(n);m.highlight.visible=false;m.g.rotation.y=(n.facing||0)*Math.PI/2;
    m.g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}if(o.isSprite)o.material.depthTest=true;});
    if(n.kind==='dispatch')m.g.children.filter(o=>o.name==='bulkCase').forEach(o=>o.visible=n.output/CASE>o.userData.caseIndex);
    batchBulkStatic(m.g,m.moving.map(([o])=>o));
    models.set(n.id,m);root.add(m.g);colFor(cellBounds([n.x,n.z],1.50),n.kind==='dispatch'?(bulkTier(n.tier)===4?2.45:bulkTier(n.tier)===3?1.90:1.7):3.85);
  }
  for(const e of s.edges){
    const b=makeBelt(e);batchBulkStatic(b.group,[b.cargo]);belts.set(e.id,b);root.add(b.group);
    for(let i=1;i<e.path.length;i++){
      const a=worldBulkCell(e.path[i-1]),c=worldBulkCell(e.path[i]),dx=Math.sign(c[0]-a[0]),dz=Math.sign(c[1]-a[1]);
      const start=i===1?1.40:0,end=i===e.path.length-1?1.40:0;
      const X=a[0]+dx*start,Z=a[1]+dz*start,Y=c[0]-dx*end,W=c[1]-dz*end;
      colFor([Math.min(X,Y)-.45,Math.max(X,Y)+.45,Math.min(Z,W)-.45,Math.max(Z,W)+.45],1.28);
    }
  }
}
export function bulkWorldUpdate(dt){
  const s=G.bulk;if(!s||G.premises!=='hall')return;
  if(bulkKnown(G))mountRack();
  if(lastVersion!==s.version){install(s);lastVersion=s.version;}
  for(const n of s.nodes){const m=models.get(n.id);if(m)animateBulkModel(m,n,s,dt);}
  for(const e of s.edges){const b=belts.get(e.id),n=s.nodes.find(n=>n.id===e.from);if(b&&n)animateBulkBelt(b,e,MACHINES[n.kind].stage);}
  for(const pulse of Object.values(pulses))pulse.group.visible=false;
}
export function bulkBlockedCells(){
  const blocked=[],obs=COL.filter(b=>!colliders.includes(b)).concat(keepClear());
  for(let x=0;x<GRID.cols;x++)for(let z=0;z<GRID.rows;z++){
    const p=[x,z],r=cellBounds(p);
    if(r[0]<roomBounds[0]+.10||r[1]>roomBounds[1]-.10||r[2]<roomBounds[2]+.10||r[3]>roomBounds[3]-.10||
      obs.some(b=>overlap(r,b,.06)))blocked.push(p.join(','));
  }
  return blocked;
}
export function bulkPlacementBlocked(cell,players=[],items=[]){
  if(!validBulkCell(cell))return true;
  const r=cellBounds(cell);
  return [...players.map(p=>[p.x-.46,p.x+.46,p.z-.46,p.z+.46]),...items.map(it=>{const p=it.g.position;return [p.x-.16,p.x+.16,p.z-.16,p.z+.16]})].some(b=>overlap(r,b));
}
export function bulkNodeReach(n,p,reach=3.45){
  const [x,z]=worldBulkCell([n.x,n.z]);return Math.hypot(p.x-x,p.z-z)<=reach;
}
export function bulkRackReach(p){const a=bulkRack();return !!a&&Math.hypot(p.x-a.x,p.z-a.z)<=3.2;}
function aimRay(p){
  if(session.mode==='fp'){ray.origin.copy(cam.position);cam.getWorldDirection(ray.direction);}
  else{ray.origin.set(p.x,1.68+(p.jy||0),p.z);const c=Math.cos(p.pitch);ray.direction.set(-Math.sin(p.yaw)*c,Math.sin(p.pitch),-Math.cos(p.yaw)*c);}
}
function boxHit(x,z,w,d,h){
  const a=new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2));
  const result=ray.intersectBox(a,tmp);return result?ray.origin.distanceTo(result):Infinity;
}
export function aimedBulk(build=false){
  if(session.panel||session.mode==='tour'||!bulkUnlocked(G)||!G.bulk)return null;
  aimRay(P);let hit=null,score=Infinity;
  for(const n of G.bulk.nodes){
    if(!bulkNodeReach(n,P,build?3.9:3.45))continue;
    const [x,z]=worldBulkCell([n.x,n.z]),d=boxHit(x,z,3.1,3.1,n.kind==='dispatch'?1.8:3.7);
    if(d<score){score=d;hit={node:n};}
  }
  if(build&&bulkRackReach(P)){
    const d=boxHit(rack.x,rack.z,1.8,1.5,1.55);
    if(d<score){score=d;hit={rack:true};}
  }
  if(build)for(const e of G.bulk.edges){
    for(let i=1;i<e.path.length;i++){
      const a=worldBulkCell(e.path[i-1]),b=worldBulkCell(e.path[i]);
      const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
      if(Math.hypot(x-P.x,z-P.z)>3.4)continue;
      const d=boxHit(x,z,Math.abs(a[0]-b[0])+.8,Math.abs(a[1]-b[1])+.8,1.35);
      if(d<score){score=d;hit={belt:e};}
    }
  }
  return hit;
}
export function showBulkHighlight(id){const m=models.get(id);if(m)m.highlight.visible=true;}
export function clearBulkHighlights(){for(const m of models.values())m.highlight.visible=false;}
export function showBulkPort(n,side,neighbor=null){
  const [x,z]=worldBulkCell([n.x,n.z]),pulse=pulses[side];
  let dx,dz;
  if(neighbor){dx=Math.sign(neighbor[0]-n.x)*1.44;dz=Math.sign(neighbor[1]-n.z)*1.44;}
  else{const a=(n.facing||0)*Math.PI/2;const sx=side==='in'?-1.44:1.44;dx=sx*Math.cos(a);dz=-sx*Math.sin(a);}
  pulse.group.position.set(x+dx,1.275,z+dz);
  pulse.group.scale.setScalar(1.7);pulse.group.visible=true;animateAimPulse(pulse,performance.now()/1000);
}
export function bulkPlayHint(n){
  const s=G.bulk,d=bulkNodeSpec(n),status=statusOf(s,n);
  const state=status==='Waiting for input'&&!s.flush?'Waiting for full batch':status;
  const body=`${state}${s.flush?' · FLUSH MODE':''} · Batch ${bulkMaterialQty(d.batch,Math.max(0,d.stage-1))} · IN ${bulkMaterialQty(n.input,Math.max(0,d.stage-1))} / ${bulkMaterialQty(d.buffer,Math.max(0,d.stage-1))} · OUT ${bulkMaterialQty(n.output,d.stage)}${bulkCrateHint(s,n)} · Wear ${Math.round(n.wear)}%`;
  return {title:`${BULK_TIERS[bulkTier(n.tier)].label} · ${d.label}`,body};
}
export function bulkCursor(x,z){return bulkCellAt(x,z);}
