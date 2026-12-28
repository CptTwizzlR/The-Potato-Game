import { FACTORY_GRID } from './config.js';
import { showFloorGrid, hideFloorGrid } from './factory-grid-view.js';
// Bordet bärs i den vanliga spelvyn. Den gröna/röda modellen är en lokal
// förhandsvisning; först när spelaren ställer ned det ändras spelstatus.
import * as THREE from 'three';
import { scene, clamp } from './engine.js';
import { session } from './state.js';
import { P } from './player.js';
import { pad, padLabel } from './gamepad.js';
import { COL, clearFraction, fitStationCol, collide } from './collision.js';
import { act, furnitureMoveCheck, stationMoveCheck, loose } from './logic.js';
import { anchoredPosition, customPosition, currentPosition, defaultStationPosition, stationMoveBlock } from './station-layout.js';
import { defaultFurniturePosition, furnitureCustomPosition, furnitureMoveBlock, furnitureYaw, setFurnitureCarried } from './world.js';
import { stationYaw } from './station-space.js';
import { storageCustomPosition, defaultStoragePosition, setStorageCarried, storageYaw, storageName, storageMoveBlock, storageMoveCheck } from './storage.js';

let held = null;
const previewMat=new THREE.MeshBasicMaterial({color:0x7fdb9a,transparent:true,opacity:.50,depthWrite:false,side:THREE.FrontSide});
const cell = FACTORY_GRID.cell;
const kitIds=['inQ','out','more','rdy','insp','back','pin','hung'];
const itemObjects = s => new Set([...kitIds.flatMap(k=>s[k]||[]),s.busy,s.ready,s.cur,...s.toss.map(x=>x.it)].filter(Boolean).map(it=>it.g));
const startPoint = () => ({x:P.x,z:P.z});
const removeColliders = s => {
  for (const c of [s.col,s.binCol]) {
    const i=COL.indexOf(c);
    if(i>=0) COL.splice(i,1);
  }
};
function carryGhost(model) {
  const ghost=model.clone(true);
  ghost.traverse(o=>{
    if(o.isMesh){o.material=previewMat;o.castShadow=false;o.receiveShadow=false;o.raycast=()=>{};}
  });
  return ghost;
}
export function beginStationCarry(s) {
  if (held || session.panel || session.factoryEdit!=='furniture' || stationMoveBlock(s) || session.coopPickFixture?.(s)===false) return;
  // Klona bänk och verktyg, inte taklamporna. Delad geometri rör inte originalet.
  const ghost=carryGhost(s.mp);
  const visibility=new Map([...itemObjects(s)].map(o=>[o,o.visible]));
  for(const [o] of visibility) o.visible=false;
  scene.add(ghost); s.g.visible=false; removeColliders(s);
  session.heldStation=s;
  if (s.k===4) act('stopShakerRefill',{s});
  held={s,ghost,visibility,facing:currentPosition(s).facing,start:startPoint(),snapHome:false,problem:''};
  updateStationCarry();
}
export function beginStorageCarry(target) {
  if(held||session.panel||session.factoryEdit!=='furniture'||storageMoveBlock(target)||session.coopPickFixture?.(target)===false)return;
  const ghost=carryGhost(target.g);
  scene.add(ghost);setStorageCarried(target.k,true);
  session.heldStation=target;
  held={s:target,storage:true,ghost,facing:target.facing,start:startPoint(),snapHome:false,problem:''};
  updateStationCarry();
}
export function beginFurnitureCarry(f) {
  if(held||session.panel||session.factoryEdit!=='furniture'||furnitureMoveBlock(f)||session.coopPickFixture?.(f)===false)return;
  const ghost=carryGhost(f.group);
  scene.add(ghost);setFurnitureCarried(f,true);
  session.heldStation=f;
  held={s:f,fixture:true,ghost,facing:f.facing,start:startPoint(),snapHome:false,problem:''};
  updateStationCarry();
}
function finish(placed) {
  const {s,storage,fixture,ghost,visibility,start}=held;
  scene.remove(ghost);
  if(storage||fixture){
    if(fixture)setFurnitureCarried(s,false);
    else setStorageCarried(s.k,false);
    if(!placed){
      collide(P,.46);
      const c=s.col||s.collider;
      if(c&&P.x>c[0]&&P.x<c[1]&&P.z>c[2]&&P.z<c[3])Object.assign(P,start);
    }
  } else s.g.visible=true;
  if (!storage&&!fixture&&!placed) {
    for(const [o,wasVisible] of visibility) o.visible=wasVisible;
    fitStationCol(s);
    // Står spelaren precis där bordet kom tillbaka, välj närmaste fria sida.
    collide(P,.46);
    if (s.col && P.x>s.col[0]&&P.x<s.col[1]&&P.z>s.col[2]&&P.z<s.col[3]) Object.assign(P,start);
  }
  held=null; session.heldStation=null;hideFloorGrid();
  document.getElementById('stationCarry').hidden=true;
}
export function updateStationCarry() {
  if (!held) return;
  const {s,storage,fixture,facing,snapHome,ghost}=held;
  // Håll golvprojektionen framför spelaren även när blicken är horisontell.
  const reach=clamp((1.68+P.jy)/Math.max(.35,Math.tan(-P.pitch)),1.9,4.0);
  const snap=v=>Math.round(v/cell)*cell;
  const p=snapHome ? (fixture?defaultFurniturePosition(s):storage?defaultStoragePosition(s.k):defaultStationPosition(s)) : {x:snap(P.x-Math.sin(P.yaw)*reach),z:snap(P.z-Math.cos(P.yaw)*reach),facing};
  const dist=Math.hypot(p.x-P.x,p.z-P.z);
  const clipped=clearFraction(P.x,P.z,p.x-P.x,p.z-P.z,.025,.75);
  const problem=dist>4.6?'Walk closer to the original spot.':clipped<.995?'Move around the obstacle.':fixture?furnitureMoveCheck(s,p,snapHome):storage?storageMoveCheck(s,p,P,loose,snapHome):stationMoveCheck(s,p,snapHome);
  held.position=p; held.problem=problem;
  const rig=storage||fixture?p:anchoredPosition(s,p);
  ghost.position.set(rig.x,.012,rig.z);
  ghost.rotation.y=fixture?furnitureYaw(s,p):storage?storageYaw(s,p):stationYaw(rig); ghost.visible=dist<=5.2;
  if(ghost.visible)showFloorGrid(p.x,p.z);else hideFloorGrid();
  previewMat.color.setHex(problem?0xf66a57:0x80e4a5);
  const hud=document.getElementById('stationCarry');
  hud.hidden=false;hud.classList.toggle('bad',!!problem);
  hud.querySelector('b').textContent=`Carrying ${fixture?s.name:storage?storageName(s):s.d.name}`;
  hud.querySelector('span').textContent=problem||'Ready to place';
  hud.querySelector('small').textContent=(pad.active?`${padLabel('cross')} Place · ${padLabel('l1')} Rotate · ${padLabel('circle')} Cancel`:'Q Place · R Rotate · Esc Cancel')
     +((fixture?furnitureCustomPosition(s):storage?storageCustomPosition(s.k):customPosition(s))?(pad.active?` · ${padLabel('triangle')} Original spot`:' · H Original spot'):'');
}
export function stationCarryKey(code) {
  if (!held) return;
  if (code==='Escape') { finish(false); return; }
  if (code==='KeyR'||code==='PadRotateBench') {
    held.facing=(held.facing+3)%4; held.snapHome=false;
  } else if ((code==='Home'||code==='PadOriginalBench'||code==='KeyH') && (held.fixture?furnitureCustomPosition(held.s):held.storage?storageCustomPosition(held.s.k):customPosition(held.s))) {
    held.snapHome=!held.snapHome;
  } else if (code==='KeyQ'||code==='PadX') {
    updateStationCarry();
    if (held.problem) return;
    const action=held.fixture?'moveFurniture':held.storage?'moveStorage':'moveStation';
    const target=held.fixture?{f:held.s,pos:held.position}:held.storage?{index:held.s.k}:{s:held.s};
    if(act(action,{...target,position:held.position,reset:held.snapHome}))finish(session.coopRole!=='guest');
  }
}
