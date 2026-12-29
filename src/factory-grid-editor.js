import {machineFootprint,machinePlacementProblem,machineStockPoint} from './machine-ownership-world.js';
import {machineStockEntry,findOwnedMachine} from './machine-ownership.js';
import {MACHINES as BULK_MACHINES,BULK_TIERS,bulkTier,GRID as BULK_GRID} from './bulk-production.js';
import {bulkInventoryCount,bulkUnlocked,bulkBuildProblem,bulkRoutePreview,worldBulkCell,validBulkCell} from './bulk-factory-rules.js';
import {aimedBulk,bulkBlockedCells,bulkPlacementBlocked,bulkCursor,showBulkHighlight,clearBulkHighlights,showBulkPort,bulkPlayHint} from './bulk-factory-world.js';
import { bunkerContains } from './rumour-rules.js';
import { beltStockPoint, showBeltStock } from './belt-stock.js';
import { makeAimPulse, animateAimPulse } from './aim-pulse.js';
import { gridArmReachTiles, GRID_ARM_TOO_FAR } from './logic.js';
import { BELT_PORT_Y, BELT_PORT_RADIUS, drawBeltFootprint } from './belt-markers.js';
// Bygg i den vanliga kameravyn. Rutor som väljs i byggläget ändrar inte sparningen
// förrän bygg eller programmera bekräftas.
import * as THREE from 'three';
import { cam, scene, clamp, ctex } from './engine.js';
import { G, session } from './state.js';
import { P } from './player.js';
import { pad, padLabel } from './gamepad.js';
import { FACTORY_GRID as C, BELT_Y,STATIONS,TIERS } from './config.js';
import { meter, tile, tileKey, byBelt, extendRoute, routeProblem, endItem, runs } from './grid-belts.js';
import { act, armStationPorts, gridArmPickupProblem, gridArmPlan, gridArms, availableBeltTiles, gridBeltMoveBlock, gridBeltBlock, moveGridArmProblem } from './logic.js';
import { showGridArm, gridArmVisualBusy } from './grid-arm-view.js';
import { showFloorGrid, hideFloorGrid } from './factory-grid-view.js';
import { toast } from './ui.js';
import { beginStorageCarry, beginStationCarry, beginFurnitureCarry } from './station-move-view.js';
import { storageMoveBlock, storageName, storeTargets } from './storage.js';
import { stationMoveBlock } from './station-layout.js';
import { lines, furnitureTargets, furnitureMoveBlock } from './world.js';
import { aimBuildFurniture } from './build-hover.js';


let draft=null;
const ray=new THREE.Vector3(), portRay=new THREE.Vector3(), portOrigin=new THREE.Vector3(), group=new THREE.Group(), preview=new THREE.Group();
const square=new THREE.PlaneGeometry(C.cell*.97,C.cell*.97).rotateX(-Math.PI/2);
const good=new THREE.MeshBasicMaterial({color:0x67d484,transparent:true,opacity:.62,depthWrite:false,toneMapped:false});
const bad=new THREE.MeshBasicMaterial({color:0xf06450,transparent:true,opacity:.62,depthWrite:false});
const chosen=new THREE.MeshBasicMaterial({color:0xffd675,transparent:true,opacity:.89,depthWrite:false});
const spot=new THREE.Mesh(square,chosen), pickMark=new THREE.Mesh(new THREE.RingGeometry(.19,.28,32).rotateX(-Math.PI/2),chosen);
const furnitureOutline=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),
  new THREE.LineBasicMaterial({color:0xffd675,transparent:true,opacity:.85,depthWrite:false,toneMapped:false}));
furnitureOutline.name='Build Mode furniture highlight';
furnitureOutline.visible=false;
const locked=new THREE.MeshBasicMaterial({color:0xffd64b,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
pickMark.material=locked;
const dropMark=new THREE.Mesh(new THREE.RingGeometry(.22,.32,32).rotateX(-Math.PI/2),locked);
const stationRing=new THREE.RingGeometry(.165,.23,40).rotateX(-Math.PI/2);
const cursorPulse=makeAimPulse(10,true), {group:cursorRing}=cursorPulse;
cursorRing.name='Arm aim pulse';
const baseMark=new THREE.Mesh(new THREE.BoxGeometry(.63,.055,.63),good);
const portGroup=new THREE.Group(), portRings=[];
const pointBadge=(num, label, set)=>{
  const map=ctex(384,112,(ctx,w,h)=>{
    ctx.beginPath();ctx.roundRect(5,5,w-10,h-10,23);
    ctx.fillStyle=set?'#263c24':'#322714';ctx.fill();
    ctx.strokeStyle='#ffda65';ctx.lineWidth=7;ctx.stroke();
    ctx.beginPath();ctx.arc(57,56,33,0,Math.PI*2);ctx.fillStyle='#ffda65';ctx.fill();
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#302515';ctx.font='bold 49px sans-serif';ctx.fillText(num,57,58);
    ctx.fillStyle='#fff3c9';ctx.font='bold 41px sans-serif';ctx.fillText(label,215,58);
    if(set){ctx.fillStyle='#beeead';ctx.font='bold 46px sans-serif';ctx.fillText('✓',336,56);}
  });
  const badge=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  badge.name=`Arm point ${num}${set?' set':' aimed'}`;
  badge.renderOrder=12;badge.scale.set(1.34,.39,1);
  return badge;
};
const pickBadge=pointBadge('1','PICK-UP',true), dropBadge=pointBadge('2','DROP-OFF',true);
const aimPickBadge=pointBadge('1','PICK-UP',false), aimDropBadge=pointBadge('2','DROP-OFF',false);
const putBadge=(badge,[x,y,z])=>{badge.position.set(x,y+.43,z);badge.visible=true;};
group.add(furnitureOutline,preview,spot,pickMark,dropMark,cursorRing,baseMark,portGroup,pickBadge,dropBadge,aimPickBadge,aimDropBadge);
const projectTile=p=>[meter(p[0]),meter(p[1])];
const putRing=(m,[x,y,z])=>{m.position.set(x,y+.035,z);m.visible=true;};
function portRing(i, xyz) {
  if(!portRings[i]){portRings[i]=new THREE.Mesh(stationRing,chosen);portGroup.add(portRings[i]);}
  putRing(portRings[i],xyz);portRings[i].renderOrder=6;
}
const hud=()=>document.getElementById('factoryBuild');
const text=(title,body,hint,error)=>{const h=hud();h.hidden=false;h.querySelector('b').textContent=title;h.querySelector('span').textContent=body;h.querySelector('small').textContent=hint;h.classList.toggle('bad',!!error);};
const cues=()=>pad.active?{q:padLabel('cross'),finish:padLabel('r2'),undo:padLabel('l1'),cancel:padLabel('circle')}:{q:'Q',finish:'E',undo:'Backspace',cancel:'Esc'};
const updateRouteView=(path,error)=>{
  const key=path.map(tileKey).join(';')+'|'+!!error;
  if(draft.viewKey===key)return;
  draft.viewKey=key;drawBeltFootprint(preview,path,runs,!!error);
};
function project(y){
  if(session.mode==='fp'){
    cam.getWorldDirection(ray);
    const depth=clamp((cam.position.y-y)/Math.max(.09,-ray.y),1.0,5.25);
    return [cam.position.x+ray.x*depth,cam.position.z+ray.z*depth];
  }
  const reach=clamp((1.68-y)/Math.max(.24,Math.tan(-P.pitch)),1.0,4.45);
  return [P.x-Math.sin(P.yaw)*reach,P.z-Math.cos(P.yaw)*reach];
}
// Sikta på samma plan som den målade ringen. Inget golvprojicerat reservval,
  // ingen låsning till en ruta på bandets mitt, och inga fantomträffar bakom spelaren.
function aimPort(ports) {
  if(session.mode==='fp'){
    portOrigin.copy(cam.position);cam.getWorldDirection(portRay);
  }else{
    portOrigin.set(P.x,1.68+(P.jy||0),P.z);
    const c=Math.cos(P.pitch);
    portRay.set(-Math.sin(P.yaw)*c,Math.sin(P.pitch),-Math.cos(P.yaw)*c);
  }
  if(portRay.y>=-.025)return null;
  let hit=null,best=Infinity;
  for(const a of ports){
    const [x,y,z]=a.xyz, t=(y-portOrigin.y)/portRay.y;
    if(t<=0||t>8)continue;
    const d=Math.hypot(x-portOrigin.x-portRay.x*t,z-portOrigin.z-portRay.z*t);
    if(d>a.radius)continue;
    const score=d/a.radius+t*.014;
    if(score<best){best=score;hit=a;}
  }
  return hit;
}
function start(data){
  if(session.heldStation||session.panel||session.mode==='tour')return false;
  releaseArm();releaseBelt();preview.clear();bulkRouteRoot.clear();draft=data;session.factoryEdit=data.kind;
  if(!group.parent)scene.add(group);
  return true;
}
export function beginBuildMode(){if(bunkerContains(G,P.x,P.z))return toast('There is no equipment to move down here yet.');return start({kind:'furniture'});}
function takeBeltTiles(){
  return start({kind:'belt',path:[],undo:[],preview:[],drawing:false,viewKey:''});
}
export function aimedGridArm() {
  if(session.panel||session.mode==='tour')return null;
  let best=null,score=Infinity;
  if(session.mode==='fp'){
    portOrigin.copy(cam.position);cam.getWorldDirection(portRay);
  }else{
    const c=Math.cos(P.pitch);
    portOrigin.set(P.x,1.68+(P.jy||0),P.z);
    portRay.set(-Math.sin(P.yaw)*c,Math.sin(P.pitch),-Math.cos(P.yaw)*c);
  }
  for(const arm of gridArms()){
    if(arm.base?.length!==2)continue;
    const [x,z]=projectTile(arm.base),near=Math.hypot(x-P.x,z-P.z);
    if(near>2.65||near<.2)continue;
    const t=(x-portOrigin.x)*portRay.x+(1.02-portOrigin.y)*portRay.y+(z-portOrigin.z)*portRay.z;
    if(t<=0)continue;
    const off=Math.hypot(x-portOrigin.x-portRay.x*t,1.02-portOrigin.y-portRay.y*t,z-portOrigin.z-portRay.z*t);
    if(off<.58&&off+near*.03<score){score=off+near*.03;best=arm;}
  }
  return best;
}
const claimHardware=(kind,id,purpose='move')=>!session.coopPickHardware||session.coopPickHardware(kind,id,purpose);
export function beginGridArm(id) {
  if(draft||session.panel)return false;
  const arm=gridArms().find(a=>a.id===id);
  if(!arm)return false;
  if(gridArmVisualBusy(id)){toast('Wait for the arm to finish.');return false;}
  if(!claimHardware('arm',id,'program'))return false;
  return start({kind:'arm',id,base:arm.base,pick:null,source:null,drop:null,choosing:'pick'});
}
function releaseArm(){
  if(!draft?.carry)return;
  showGridArm(draft.carry.id,true,projectTile(draft.carry.base));
  session.carriedGridArm=null;draft.carry=null;
}
function releaseBelt(){if(draft?.movingBelt)draft.movingBelt.root.visible=true;}
export function endGridEditor(){
  if(!draft)return;
  releaseArm();releaseBelt();
  draft=null;session.factoryEdit=null;scene.remove(group);preview.clear();bulkRouteRoot.clear();hideFloorGrid();hud().hidden=true;
}
function buildTarget(){
  const machineStock=machineStockPoint();
  if(machineStock&&Math.hypot(P.x-machineStock[0],P.z-machineStock[2])<3&&aimPort([{xyz:machineStock,radius:.65}]))return {machineStock:true};
  const bulk=aimedBulk(true);if(bulk)return {bulk};
  const arm=aimedGridArm();
  if(arm)return {arm,block:gridArmVisualBusy(arm.id)?'Wait for the arm to finish.':''};
  const xyz=beltStockPoint();
  if(availableBeltTiles()&&Math.hypot(P.x-xyz[0],P.z-xyz[2])<2.6&&aimPort([{xyz,radius:.35}]))
    return {stock:true};
  const ports=[];
  for(const b of byBelt.values())for(const {x,z} of b.ports){
    if(Math.hypot(P.x-x,P.z-z)<2.6)ports.push({belt:b,anchor:[tile(x),tile(z)],xyz:[x,BELT_PORT_Y,z],radius:.34});
  }
  const port=aimPort(ports);
  if(port)return {belt:port.belt,anchor:port.anchor,block:gridBeltMoveBlock(port.belt)};
  const hit=aimBuildFurniture(P,[...lines.filter(Boolean).flatMap(l=>l.st.filter(s=>s.k<6)),...storeTargets(),...furnitureTargets]);
  if(!hit)return null;
  const {s,bounds}=hit;
  const [x0,x1,z0,z1,h]=bounds;
  furnitureOutline.position.set((x0+x1)/2,h/2,(z0+z1)/2);
  furnitureOutline.scale.set(x1-x0+.12,Math.max(.4,h)+.10,z1-z0+.12);
  const block=s.data?.machineId?'':s.fixtureId?furnitureMoveBlock(s):s.store?storageMoveBlock(s):stationMoveBlock(s);
  furnitureOutline.material.color.setHex(block?0xff855c:0xffd675);
  furnitureOutline.visible=true;
  return {fixture:s.fixtureId?s:null,storage:s.store?s:null,station:s.d&&!s.fixtureId?s:null,block};
}
const bulkFootprint=new THREE.Mesh(new THREE.PlaneGeometry(3.38,3.38).rotateX(-Math.PI/2),good);
const bulkRouteRoot=new THREE.Group();
const bulkFront=new THREE.Mesh(new THREE.BoxGeometry(1.08,.035,.16),chosen);
bulkFootprint.add(bulkFront);bulkFront.position.set(0,.02,1.58);
group.add(bulkFootprint,bulkRouteRoot);bulkFootprint.visible=false;
const bulkPathGeo=new THREE.BoxGeometry(1,.045,.85);
function drawBulkRoute(path,problem){
  const k=path.map(p=>p.join(',')).join(';')+'|'+!!problem;
  if(draft.viewKey===k)return;draft.viewKey=k;bulkRouteRoot.clear();
  for(let i=1;i<path.length;i++){
    const [a,c]=worldBulkCell(path[i-1]),[b,d]=worldBulkCell(path[i]),len=Math.hypot(b-a,d-c);
    const m=new THREE.Mesh(bulkPathGeo,problem?bad:good);m.position.set((a+b)/2,1.22,(c+d)/2);
    m.rotation.y=Math.atan2(c-d,b-a);m.scale.x=len;bulkRouteRoot.add(m);
  }
}
function bulkActions(n){
  const c=cues(),k=n.kind;
  return k==='intake'?`${pad.active?padLabel('l2'):'Q'} load stock · ${pad.active?padLabel('cross'):'E'} ${G.bulk.running?'pause':'start'} line · ${pad.active?padLabel('l1'):'R'} ${G.bulk.flush?'return to full batches':'flush remaining material'}`:
    k==='dispatch'?`${pad.active?padLabel('l2'):'Q'} collect cartons · ${pad.active?padLabel('triangle'):'F'} service`:
    `${pad.active?padLabel('cross'):'E'} ${n.enabled?'stop':'enable'} module · ${pad.active?padLabel('triangle'):'F'} service`;
}
export function bulkPlayKey(code){
  if(session.factoryEdit||session.panel||session.heldStation)return false;
  const n=aimedBulk(false)?.node;if(!n)return false;
  const q=code==='KeyQ'||code==='PadPick',e=code==='KeyE'||code==='PadX';
  const flush=n.kind==='intake'&&(code==='KeyR'||code==='PadRotateBench');
  const cmd=flush?'flush':q?n.kind==='intake'?'load':n.kind==='dispatch'?'collect':null:e?n.kind==='intake'?'run':'toggle':code==='KeyF'?'service':null;
  if(cmd){act('bulkOperate',{id:n.id,command:cmd});return true;}
  return q||e;
}
const stockedBulk=s=>Object.keys(BULK_MACHINES).flatMap(kind=>[1,2,3,4].filter(tier=>bulkInventoryCount(s,kind,tier)>0).map(tier=>({kind,tier,key:`${kind}:${tier}`})));
const bulkName=(kind,tier=2)=>BULK_MACHINES[kind]?`${BULK_TIERS[bulkTier(tier)].label} · ${BULK_MACHINES[kind].label}`:'No unpacked modules';
function bulkEditorUpdate(c,raw){
  const s=G.bulk,p=bulkCursor(...raw);draft.cursor=p;
  spot.visible=false;
  if(draft.kind==='bulk-place'||draft.kind==='bulk-move'){
    const stocked=stockedBulk(s);
    if(draft.kind==='bulk-place'&&!stocked.some(v=>v.kind===draft.module&&v.tier===draft.tier)){draft.module=stocked[0]?.kind;draft.tier=stocked[0]?.tier;}
    const n=s.nodes.find(n=>n.id===draft.id);
    const module=draft.kind==='bulk-place'?draft.module:n?.kind,tier=draft.kind==='bulk-place'?draft.tier:bulkTier(n?.tier);
    const valid=validBulkCell(p),[x,z]=valid?worldBulkCell(p):raw;
    if(valid){
      showFloorGrid(x,z);bulkFootprint.position.set(x,.032,z);bulkFootprint.rotation.y=(draft.facing||0)*Math.PI/2;bulkFootprint.visible=true;
    }
    const blocked=bulkBlockedCells();
    const block=draft.kind==='bulk-place'?bulkBuildProblem(s,module,p,blocked,tier):
      s.running?'Pause bulk production first.':!n?'Module no longer exists.':s.edges.some(e=>e.from===n.id||e.to===n.id)?'Disconnect its belts first.':
      !valid||blocked.includes(p.join(','))||s.nodes.some(o=>o.x===p[0]&&o.z===p[1])||s.edges.some(e=>e.path.slice(1,-1).some(v=>v.join(',')===p.join(',')))?'Keep the footprint clear.':'';
    draft.block=block||(valid&&bulkPlacementBlocked(p,[P])?'Step out of the footprint.':'');
    bulkFootprint.material=draft.block?bad:good;
    const name=bulkName(module,tier);
    text('Build Mode · Bulk equipment',name+(draft.kind==='bulk-place'?` · ${bulkInventoryCount(s,module,tier)} unpacked`:'')+(draft.block?' · '+draft.block:''),
      `${c.q} place · ${c.undo} rotate · ${draft.kind==='bulk-place'?'1 / 2 choose module · ':''}${c.cancel} cancel`,!!draft.block);return;
  }
  if(draft.kind==='bulk-connect'){
    const n=s.nodes.find(n=>n.id===draft.from);
    const target=aimedBulk(true)?.node;
    const to=s.nodes.find(n=>n.id===draft.to)||target;
    if(n){showBulkHighlight(n.id);showBulkPort(n,'out');const [x,z]=worldBulkCell([n.x,n.z]);putBadge(pickBadge,[x,1.45,z]);}
    if(to&&to!==n){showBulkHighlight(to.id);showBulkPort(to,'in');const [x,z]=worldBulkCell([to.x,to.z]);putBadge(dropBadge,[x,1.45,z]);}
    const result=n&&to?bulkRoutePreview(s,n.id,to.id,bulkBlockedCells()):{problem:'Aim at the next module’s IN.',path:[]};
    draft.candidate=target?.id;draft.block=result.problem;drawBulkRoute(result.path,!!result.problem);
    if(result.path.length>1){showBulkPort(n,'out',result.path[1]);showBulkPort(to,'in',result.path.at(-2));}
    text('Build Mode · Bulk conveyor',result.problem||`${result.path.length-1} segments · OUT → IN`,draft.to?`${c.finish} connect · ${c.undo} change IN · ${c.cancel} cancel`:`${c.q} set IN · ${c.cancel} cancel`,!!result.problem);
  }
}
export function updateFactoryEditor(){
  showBeltStock(availableBeltTiles());machineStockPoint();
  clearBulkHighlights();bulkFootprint.visible=false;bulkRouteRoot.visible=false;
  if(!draft){
    const bulk=!session.heldStation&&aimedBulk(false)?.node;
    if(bulk){const hint=bulkPlayHint(bulk);showBulkPort(bulk,bulk.kind==='intake'?'in':'out');text(hint.title,hint.body,bulkActions(bulk));return;}
    const arm=!session.heldStation&&aimedGridArm();
    if(arm)text(`Robot arm ${arm.id}`,arm.drop?'Programmed':'Not programmed',`${pad.active?padLabel('cross'):'E'} ${arm.drop?'reprogram':'program'} · ${pad.active?'D-pad ↑':'hold B'} to move`);
    else hud().hidden=true;
    return;
  }
  if(session.heldStation){hud().hidden=true;group.visible=false;return;}
  group.visible=true;furnitureOutline.visible=false;
  const c=cues(), raw=project(.025), tileAt=raw.map(tile);
  const p=tileAt, x=meter(p[0]),z=meter(p[1]);
  if(draft.kind==='arm'||draft.kind==='furniture')hideFloorGrid();else showFloorGrid(x,z,draft.kind==='belt'||draft.kind==='belt-move');
  spot.position.set(x,.04,z);spot.visible=true;
  draft.cursor=p;
  pickMark.visible=dropMark.visible=cursorRing.visible=baseMark.visible=portGroup.visible=false;
  pickBadge.visible=dropBadge.visible=aimPickBadge.visible=aimDropBadge.visible=false;
  if(draft.kind.startsWith('machine-')){
    spot.visible=false;const row=draft.kind==='machine-place'?machineStockEntry(G,draft.id):findOwnedMachine(G,draft.id);
    const k=row?.k??row?.data?.kind;
    const pos={x,z,facing:draft.facing||0};draft.position=pos;
    const s=row?.slot!=null?lines[row.line]?.st[row.slot]:null;
    draft.block=row?machinePlacementProblem(k,pos,P,[],[],s):'Machine unavailable';
    if(row){const f=machineFootprint(k,pos);bulkFootprint.position.set((f[0]+f[1])/2,.032,(f[2]+f[3])/2);bulkFootprint.rotation.y=0;bulkFootprint.scale.set((f[1]-f[0])/3.38,1,(f[3]-f[2])/3.38);bulkFootprint.visible=true;bulkFootprint.material=draft.block?bad:good;}
    text('Build Mode · Machines',row?(`${TIERS[row.tier??row.data.tier].n} ${STATIONS[k].name} · ${draft.block||'Ready to place'}`):'No machine',`${c.q} place · ${c.undo} rotate · 1/2 choose · ${c.cancel} cancel`,!!draft.block);return;
  }
  if(draft.kind.startsWith('bulk-')){bulkFootprint.scale.set(1,1,1);bulkRouteRoot.visible=true;bulkEditorUpdate(c,raw);return;}
  if(draft.kind==='arm-move'){
    spot.visible=false;
    const arm=draft.carry||aimedGridArm();
    draft.aimed=arm;
    if(draft.carry){
      draft.block=moveGridArmProblem(arm,p);
      baseMark.position.set(x,.04,z);baseMark.visible=true;baseMark.material=draft.block?bad:good;
      showGridArm(arm.id,true,[x,z]);
    }
    const body=draft.carry?(draft.block||'Choose where the arm should stand.'):
      arm?`Robot arm ${arm.id}`:'Aim at an unpacked robot arm.';
    text('Build Mode · Robot arms',body,`${c.q} place · ${c.cancel} put back`,!!(draft.carry&&draft.block));
    return;
  }
  if(draft.kind==='furniture'){
    spot.visible=false;
    const target=draft.target=buildTarget();
    if(target?.bulk){
      const a=target.bulk,s=G.bulk,n=a.node;
      if(n){
        showBulkHighlight(n.id);
        const connected=s.edges.some(e=>e.from===n.id||e.to===n.id);
        text('Build Mode · Bulk equipment',bulkName(n.kind,n.tier),`${connected?'Disconnect belts to move · ':c.q+' move · '}${n.kind!=='dispatch'?c.finish+' connect OUT · ':''}${c.undo} stow empty · ${c.cancel} exit`,s.running);
      }else if(a.rack)text('Build Mode · Bulk equipment',`${Object.values(s.inventory).reduce((a,b)=>a+b,0)} unpacked modules · ${s.beltStock} belt segments`,`${c.q} pick module · ${c.cancel} exit`);
      else text('Build Mode · Bulk conveyor',`${a.belt.path.length-1} segments`,`${c.q} disconnect empty belt · ${c.cancel} exit`);
      return;
    }
    if(target?.machineStock){text('Build Mode · Machines',`${G.machineStock.length} unpacked machines`,c.q+' choose machine · '+c.cancel+' exit');return;}
    if(target?.station?.data.machineId){text('Build Mode · Machines',target.station.d.name,c.q+' move · Backspace store empty · '+c.cancel+' exit');return;}
    const label=target?.arm?`Robot arm ${target.arm.id}`:target?.stock?`Conveyor tiles · ${availableBeltTiles()} available`:
      target?.belt?`Conveyor ${target.belt.rec.id}`:target?.fixture?target.fixture.name:target?.storage?storageName(target.storage):target?.station?.d?.name;
    text('Build Mode',label||'Walk up and aim at the whole station, table or storage container.',
      `${target?.block|| (label?`${c.q} picks up · `:'')}${target?.block?' · ':''}${c.cancel} exits Build Mode`,!!target?.block);
    return;
  }
  if(draft.kind==='belt-move'){
    spot.visible=false;
    const belt=draft.movingBelt,[sx,sz]=draft.anchor;
    const dx=p[0]-sx,dz=p[1]-sz;
    const next=belt.rec.path.map(([i,j])=>[i+dx,j+dz]);
    draft.moveStart=next[0];
    const block=gridBeltMoveBlock(belt)||routeProblem(next,belt.cols)
      || (next.some(([i,j])=>Math.hypot(P.x-meter(i),P.z-meter(j))<.64)?'Step off the route before placing the conveyor.':'');
    draft.block=block;
    text('Moving conveyor',block||`${next.length} tiles · same length and orientation`,`${c.q} place · ${c.cancel} put back`,block);
    updateRouteView(next,block);
    return;
  }
  if(draft.kind==='belt'){
    spot.visible=false;
    const researchBlock=gridBeltBlock();
    if(researchBlock){
      spot.visible=false;preview.clear();draft.viewKey='';draft.block=researchBlock;
      text('Build Mode · Conveyors',researchBlock,`${c.cancel} cancel`,true);return;
    }
    const next=extendRoute(draft.path,p),stock=availableBeltTiles();
    const block=next.length>stock?`Only ${stock} tiles available. Order more at the office.`:routeProblem(next);
    draft.preview=next;draft.block=block;
    const step=!draft.path.length?`1. Aim at IN, then press ${c.q} to start.`:`2. Hold ${c.q} and aim; release to keep each stretch.`;
    const body=step+' '+(block||`${next.length} of ${stock} tiles`);
    text('Build Mode · Conveyors',body,`${c.finish} build · ${c.undo} undo · ${c.cancel} cancel`,block);
    updateRouteView(next,block);
    return;
  }
  // Bara vid den utplacerade armen i vanliga vyn väljer man pickup och drop-off.
  const choosing=draft.choosing, title='Program robot arm';
  spot.visible=false;
  const [bx,bz]=projectTile(draft.base);
  baseMark.position.set(bx,.04,bz);baseMark.visible=true;baseMark.material=good;
  if(draft.pick){
    putRing(pickMark,draft.pickPoint.xyz);
    pickMark.scale.setScalar(draft.pickPoint.port.kind==='belt'?.79:1);
    putBadge(pickBadge,draft.pickPoint.xyz);
  }
  if(draft.drop){
    putRing(dropMark,draft.dropPoint.xyz);
    dropMark.scale.setScalar(draft.dropPoint.port.kind==='belt'?.69:1);
    putBadge(dropBadge,draft.dropPoint.xyz);
  }
  if(choosing==='ready'){
    const block=gridArmPlan(draft.pick,draft.drop,draft.id,draft.base,draft.source).error;
    text(title,block||'Ready · ✓ 1 Pick-up set · ✓ 2 Drop-off set',`${c.finish} saves both points · ${c.undo} back · ${c.cancel} cancel`,block);
    return;
  }
  const pick=choosing==='pick';
  const ports=armStationPorts(pick?'out':'in').map(a=>({
    ...a,radius:.23,xyz:[a.xyz[0],a.xyz[1]+.035,a.xyz[2]],
  }));
  // Samma höjd som den synliga ringen på bandets ovansida.
  for(const b of byBelt.values()){
    const t=pick?b.rec.path.at(-1):b.rec.path[0];
    const [x,z]=projectTile(t);
    ports.push({port:{kind:'belt',tile:t,id:b.rec.id},xyz:[x,BELT_PORT_Y,z],radius:BELT_PORT_RADIUS,label:`Conveyor ${b.rec.id} ${pick?'OUT':'IN'}`});
  }
  const eligible=[], tooFar=[];
  let rings=0;portGroup.visible=true;
  for(const a of ports){
    const {port,xyz}=a;
    const t=port.tile||[tile(xyz[0]),tile(xyz[2])];
    const source=port.kind==='station'?{line:port.line,k:port.k,...(port.machineId?{machineId:port.machineId}:{})}:null;
    const problem=pick?gridArmPickupProblem(draft.base,t,source):gridArmPlan(draft.pick,port,draft.id,draft.base,draft.source).error;
    const candidate={...a,t,source};
    if(problem===GRID_ARM_TOO_FAR)tooFar.push({...candidate,tooFar:true});
    else if(!problem)eligible.push(candidate);
  }
  const target=aimPort(eligible.concat(tooFar));
  const blocked=target?.tooFar;
  for(const a of eligible){
    if(!a.source||a===target)continue;
    const [x,y,z]=a.xyz;portRing(rings++,[x,y-.035,z]);
  }
  for(let i=rings;i<portRings.length;i++)portRings[i].visible=false;
  draft.aimedPort=target;draft.candidate=target?.port||null;draft.cursor=target?.t||null;draft.candidateSource=target?.source||null;
  draft.block=!target||!!blocked;
  if(target){
    const [x,y,z]=target.xyz;
    cursorRing.position.set(x,y+.012,z);cursorRing.visible=true;
    cursorRing.scale.setScalar(1.68);
    for(const ring of [cursorPulse.prCore,cursorPulse.prFill,cursorPulse.prWave])
      ring.material.color.setHex(blocked?0xff654b:0xffd23a);
    animateAimPulse(cursorPulse,performance.now()/1000);
    if(!blocked)putBadge(pick?aimPickBadge:aimDropBadge,target.xyz);
  }
  const step=pick?'1/2 · Pick-up':'2/2 · ✓ 1 Pick-up set · Drop-off';
  const need=pick?'OUT':'IN';
  const max=`${gridArmReachTiles()} tiles max`;
  const instruction=blocked?`${GRID_ARM_TOO_FAR} · ${target.label} · ${max}`:target?target.label:eligible.length?`Aim at a yellow ${need} circle`:`No ${need} circle within reach`;
  text(title,`${step}: ${instruction}`,`${target&&!blocked?c.q+' sets this point · ':''}${c.undo} back · ${c.cancel} cancel`,!!blocked||!eligible.length);
}


function commitStretch(){
  if(!draft||draft.kind!=='belt'||gridBeltBlock())return;
  updateFactoryEditor();draft.drawing=false;
  if(draft.block||draft.preview.length===draft.path.length)return;
  draft.undo.push(draft.path);draft.path=draft.preview;
}
export function editorKey(code,down){
  if(!draft)return false;
  const select=code==='KeyQ'||code==='PadX';
  if(!down){if(select&&draft.drawing)commitStretch();return true;}
  if(code==='Escape'){if(['belt','belt-move','arm-move'].includes(draft.kind)||draft.kind.startsWith('bulk-')||draft.kind.startsWith('machine-'))beginBuildMode();else endGridEditor();return true;}
  if(draft.kind.startsWith('machine-')){
    updateFactoryEditor();
    if(draft.kind==='machine-place'&&['Digit1','Digit2','PadPrev','PadNext'].includes(code)){
      const a=G.machineStock.filter(x=>machineStockEntry(G,x?.machineId));if(a.length)draft.id=a[(a.findIndex(x=>x.machineId===draft.id)+(['Digit2','PadNext'].includes(code)?1:a.length-1))%a.length].machineId;
    }else if(code==='Backspace'||code==='PadRotateBench'||code==='KeyR'){draft.facing=(draft.facing+1)%4;}
    else if(select&&!draft.block&&act('machineBuild',{id:draft.id,command:draft.kind==='machine-place'?'place':'move',position:draft.position}))beginBuildMode();
    return true;
  }
  if(draft.kind.startsWith('bulk-')){
    updateFactoryEditor();
    const s=G.bulk;
    if(draft.kind==='bulk-place'&&(code==='Digit1'||code==='Digit2'||code==='PadPrev'||code==='PadNext')){
      const keys=stockedBulk(s),i=keys.findIndex(v=>v.kind===draft.module&&v.tier===draft.tier);
      if(keys.length){const next=keys[(i+(code==='Digit2'||code==='PadNext'?1:keys.length-1))%keys.length];draft.module=next.kind;draft.tier=next.tier;}
    }else if((draft.kind==='bulk-place'||draft.kind==='bulk-move')&&(code==='Backspace'||code==='PadRotateBench')){draft.facing=((draft.facing||0)+1)%4;
    }else if((draft.kind==='bulk-place'||draft.kind==='bulk-move')&&select&&!draft.block){
      const args={command:draft.kind==='bulk-place'?'place':'move',kind:draft.module,tier:draft.tier,id:draft.id,cell:draft.cursor,facing:draft.facing||0,version:s.version};
      if(act('bulkBuild',args))beginBuildMode();
    }else if(draft.kind==='bulk-connect'){
      if(select&&draft.candidate&&!draft.block){draft.to=draft.candidate;draft.viewKey='';}
      if(code==='Backspace'||code==='PadRotateBench'){draft.to=null;draft.viewKey='';}
      if(code==='KeyE'&&draft.to&&!draft.block&&act('bulkBuild',{command:'connect',from:draft.from,to:draft.to,version:s.version}))beginBuildMode();
    }
    return true;
  }
  if(draft.kind==='arm-move'){
    if(!select)return true;
    updateFactoryEditor();
    if(!draft.carry){
      if(!draft.aimed)return true;
      if(gridArmVisualBusy(draft.aimed.id)){toast('Wait for the arm to finish.');return true;}
      if(!claimHardware('arm',draft.aimed.id))return true;
      draft.carry=draft.aimed;session.carriedGridArm=draft.carry.id;
    }else if(!draft.block&&act('moveGridArm',{id:draft.carry.id,base:draft.cursor})){
      session.carriedGridArm=null;draft.carry=null;
      beginBuildMode();toast(`Arm placed. Exit Build Mode to program it with ${pad.active?padLabel('cross'):'E'}.`);
    }
    return true;
  }
  if(draft.kind==='belt-move'){
    if(select){updateFactoryEditor();if(!draft.block&&act('moveGridBelt',{id:draft.movingBelt.rec.id,start:draft.moveStart}))beginBuildMode();}
    return true;
  }
  if(draft.kind==='furniture'){
    updateFactoryEditor();
    const a=draft.target;
    if(a?.machineStock&&select){const row=G.machineStock.find(v=>machineStockEntry(G,v?.machineId));if(row)start({kind:'machine-place',id:row.machineId,facing:0});return true;}
    if(a?.station?.data.machineId){
      if(select)start({kind:'machine-move',id:a.station.data.machineId,facing:a.station.facing||0});
      else if(code==='Backspace'||code==='PadRotateBench')act('machineBuild',{command:'stow',id:a.station.data.machineId});
      return true;
    }
    if(a?.bulk){
      const b=a.bulk,s=G.bulk;
      if(s.running){if(select||code==='KeyE'||code==='Backspace')toast('Pause bulk production at an intake first.');return true;}
      if(b.rack&&select){
        const module=stockedBulk(s)[0];
        if(!module)toast('Order and unpack a bulk module first.');
        else start({kind:'bulk-place',module:module.kind,tier:module.tier});
      }else if(b.node){
        const n=b.node;
        if(select){
          if(s.edges.some(e=>e.from===n.id||e.to===n.id))toast('Disconnect its belts first.');
          else start({kind:'bulk-move',id:n.id,facing:n.facing||0});
        }else if(code==='KeyE'&&n.kind!=='dispatch')start({kind:'bulk-connect',from:n.id,viewKey:''});
        else if(code==='Backspace'||code==='PadRotateBench')act('bulkBuild',{command:'stow',id:n.id,version:s.version});
      }else if(b.belt&&select)act('bulkBuild',{command:'disconnect',id:b.belt.id,version:s.version});
      return true;
    }
    if(!select)return true;
    if(!a||a.block)return true;
    if(a.arm&&claimHardware('arm',a.arm.id)){start({kind:'arm-move',carry:a.arm});session.carriedGridArm=a.arm.id;}
    else if(a.stock)takeBeltTiles();
    else if(a.belt&&claimHardware('belt',a.belt.rec.id)){start({kind:'belt-move',movingBelt:a.belt,anchor:a.anchor,viewKey:''});a.belt.root.visible=false;}
    else if(a.fixture)beginFurnitureCarry(a.fixture);
    else if(a.storage)beginStorageCarry(a.storage);
    else if(a.station)beginStationCarry(a.station);
    return true;
  }
  if(draft.kind==='belt'&&gridBeltBlock())return true;
  if(code==='Backspace'||code==='PadRotateBench'){
    if(draft.kind==='belt')draft.path=draft.undo.pop()||[];
    else if(draft.choosing==='ready'){draft.drop=null;draft.dropPoint=null;draft.choosing='drop';}
    else if(draft.choosing==='drop'){draft.pick=null;draft.pickPoint=null;draft.source=null;draft.choosing='pick';}
    return true;
  }
  updateFactoryEditor();
  if(select){
    if(draft.kind==='belt')draft.drawing=true;
    else if(!draft.block&&draft.choosing==='pick'){draft.pick=draft.cursor;draft.source=draft.candidateSource;draft.pickPoint=draft.aimedPort;draft.choosing='drop';}
    else if(!draft.block&&draft.choosing==='drop'){draft.drop=draft.candidate;draft.dropPoint=draft.aimedPort;draft.choosing='ready';}
    return true;
  }
  if(code==='KeyE'){
    if(draft.kind==='belt'){
      if(draft.drawing)commitStretch();
      if(act('buildGridBelt',{path:draft.path}))beginBuildMode();
    }else if(draft.choosing==='ready'&&act('programGridArm',{id:draft.id,base:draft.base,pick:draft.pick,source:draft.source,drop:draft.drop}))endGridEditor();
  }
  return true;
}
export function aimedGridPort(){
  if(session.panel||session.factoryEdit||session.heldStation||session.mode==='tour')return null;
  let best=null, score=Infinity;
  for(const b of byBelt.values())for(const p of b.ports){
    const dx=p.x-P.x,dz=p.z-P.z, d=Math.hypot(dx,dz);
    if(d>1.82||d<.01)continue;
    if(p.side==='out'&&!endItem(b))continue;
    if(p.side==='in'&&!session.carry.length)continue;
    let off;
    if(session.mode==='fp'){
      cam.getWorldDirection(ray);
      // Sikta på själva bandänden eller dess ring på golvet.
      const aimAt=y=>{
        const t=(y-cam.position.y)/ray.y;
        return ray.y<-.045&&t>0?Math.hypot(cam.position.x+ray.x*t-p.x,cam.position.z+ray.z*t-p.z):Infinity;
      };
      off=Math.min(aimAt(BELT_Y+.11),aimAt(.035));
    }else{
      const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);if(dx*fx+dz*fz<.22)continue;
      off=Math.abs(dx*fz-dz*fx);
    }
    const value=off+d*.1;
    if(off<.45&&value<score){score=value;best=p;}
  }
  return best;
}
