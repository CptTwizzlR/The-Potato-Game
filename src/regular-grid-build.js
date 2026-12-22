// Build Mode för ordinarie spel. Rutorna prövas utan köp tills spelaren bekräftar.
import * as THREE from 'three';
import { cam, scene, clamp } from './engine.js';
import { session } from './state.js';
import { P } from './player.js';
import { pad } from './gamepad.js';
import { FACTORY_GRID as C, BELT_Y, money } from './config.js';
import { meter, tile, tileKey, byBelt, extendRoute, routeProblem, endItem, beltCostBase } from './grid-belts.js';
import { act, gridBeltBlock } from './logic.js';
import { openPanel, toast } from './ui.js';
import { showFloorGrid, hideFloorGrid } from './factory-grid-view.js';

let draft=null, hold=null;
const ray=new THREE.Vector3(), preview=new THREE.Group();
const square=new THREE.BoxGeometry(C.cell*.96,.035,C.cell*.96);
const green=new THREE.MeshBasicMaterial({color:0x67d484,transparent:true,opacity:.6,depthWrite:false,toneMapped:false});
const red=new THREE.MeshBasicMaterial({color:0xf06450,transparent:true,opacity:.6,depthWrite:false});
const hud=()=>document.getElementById('gridBuild');
export function beginBelt(){
  const error=gridBeltBlock();
  if(error){toast(error);return;}
  if(!draft){draft={path:[],undo:[],drawing:false};session.gridBuild=true;scene.add(preview);}
}
export function stopBelt(){
  draft=null;session.gridBuild=false;scene.remove(preview);preview.clear();hideFloorGrid();hud().hidden=true;
}
export function buildHoldDown(){if(!hold) hold={time:0};}
export function buildHoldUp(){hold=null;}
export function openBeltMenu(){
  if(!session.started||session.panel||session.mode==='tour')return;
  if(draft)draft.drawing=false;
  openPanel('grid');
}
function project(){
  if(session.mode==='fp'){
    cam.getWorldDirection(ray);
    const depth=clamp((cam.position.y-.025)/Math.max(.09,-ray.y),1,5.25);
    return [cam.position.x+ray.x*depth,cam.position.z+ray.z*depth];
  }
  const d=clamp(1.65/Math.max(.24,Math.tan(-P.pitch)),1,4.45);
  return [P.x-Math.sin(P.yaw)*d,P.z-Math.cos(P.yaw)*d];
}
export function renderBeltEditor(dt){
  if(hold){
    if(session.panel||session.mode==='tour'||document.hidden)hold=null;
    else if((hold.time+=dt)>=.65){hold=null;openBeltMenu();}
  }
  const h=hud();
  if(!draft){h.hidden=!hold;if(hold)h.textContent='Opening Build Menu…';return;}
  if(session.panel){h.hidden=true;preview.visible=false;hideFloorGrid();return;}
  preview.visible=true;
  const [x,z]=project().map(tile);showFloorGrid(meter(x),meter(z));
  const path=extendRoute(draft.path,[x,z]),problem=routeProblem(path);
  draft.next=path;draft.error=problem;
  const sig=path.map(tileKey).join(';')+'|'+!!problem;
  if(sig!==draft.sig){
    draft.sig=sig;preview.clear();
    for(const [a,b] of path){const m=new THREE.Mesh(square,problem?red:green);m.position.set(meter(a),BELT_Y+.08,meter(b));preview.add(m);}
  }
  const hint=pad.active?'✕ draw · R2 build · L1 undo · ↑ menu · ○ exit':'Q draw · E build · Backspace undo · B menu · Esc exit';
  h.hidden=false;h.textContent='Build Mode · Conveyors\n'+(problem||`${path.length} tiles · ${money(beltCostBase(path))}`)+'\n'+hint;
}
function commit(){
  draft.drawing=false;renderBeltEditor(0);
  if(!draft.error&&draft.next?.length>draft.path.length){draft.undo.push(draft.path);draft.path=draft.next;}
}
export function editBeltKey(code,down){
  const pick=code==='KeyQ'||code==='PadX';
  if(!down){if(pick&&draft?.drawing)commit();return;}
  if(code==='Escape'){stopBelt();return;}
  if(code==='Backspace'||code==='PadBuildUndo'){draft.path=draft.undo.pop()||[];return;}
  if(pick){draft.drawing=true;return;}
  if(code==='KeyE'){
    if(draft.drawing)commit();
    if(act('buildGridBelt',{path:draft.path})){draft.undo=[];draft.path=[];}
  }
}
export function aimedGridPort(){
  if(session.panel||session.gridBuild||session.mode==='tour')return null;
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
