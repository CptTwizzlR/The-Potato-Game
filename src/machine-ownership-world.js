// Visuell utrustningsförvaring och fri golvplacering i den vanliga fabriken.
import * as T from 'three';
import {scene} from './engine.js';
import {G} from './state.js';
import {COL} from './collision.js';
import {entryOffset,SHELF_W,FACTORY_GRID} from './config.js';
import {roomBounds,keepClear} from './station-layout.js';
import {stationBounds} from './station-space.js';
import {officeFurniture} from './office-space.js';
import {crate,textSprite} from './bulk-production-view.js';
import {machineStockEntry} from './machine-ownership.js';
const root=new T.Group();root.name='Unpacked ordinary machines';
let placed=null, bound=null;
const overlap=(a,b,gap=0)=>a[0]<b[1]+gap&&a[1]>b[0]-gap&&a[2]<b[3]+gap&&a[3]>b[2]-gap;
const inside=(b)=>b.every((v,i)=>i%2===0?v>roomBounds[i]+.08:v<roomBounds[i]-.08);
export function machineFootprint(k,p){
 const rig={...p};return stationBounds(rig,0,0,(entryOffset(k)+SHELF_W/2)*2,2.4);
}
export function machinePlacementProblem(k,p,player,others=[],items=[],s=null){
 if(!p||![p.x,p.z].every(Number.isFinite)||![0,1,2,3].includes(p.facing))return 'Choose a floor tile.';
 if([p.x,p.z].some(v=>Math.abs(v/FACTORY_GRID.cell-Math.round(v/FACTORY_GRID.cell))>.001))return 'Use the floor grid.';
 if(Math.hypot(p.x-player.x,p.z-player.z)>5.9)return 'Walk closer to the placement.';
 const footprint=machineFootprint(k,p),approach=stationBounds(p,0,2.1,1.3,1.4);
 if(!inside(footprint)||!inside(approach))return 'Keep the machine and access inside the room.';
 const ignore=[s?.col,s?.binCol,s?.loaderCol,...(s?.trayCols||[])];
 if([...COL.filter(b=>!ignore.includes(b)),...keepClear()].some(b=>overlap(footprint,b,.08)||overlap(approach,b,.08)))return 'Leave space around the machine and its working area.';
 for(const q of [player,...others,...items.map(i=>i.g.position)]){
 const r=q===player||others.includes(q)?.46:.18;
 if(overlap(footprint,[q.x-r,q.x+r,q.z-r,q.z+r]))return 'Clear players and items from the footprint.';
 }
 return '';
}
export function machineStockPoint(){
 const stock=(G.machineStock||[]).filter(d=>machineStockEntry(G,d?.machineId));
 if(!stock.length){root.visible=false;if(bound&&COL.includes(bound))COL.splice(COL.indexOf(bound),1);return null;}
 if(bound&&(!inside(bound)||[...COL.filter(v=>v!==bound),...keepClear()].some(v=>overlap(v,bound,.2)))){if(COL.includes(bound))COL.splice(COL.indexOf(bound),1);placed=null;bound=null;}
 if(!placed){
   const f=officeFurniture, x=f?.x??roomBounds[0]+2,z=f?.z??roomBounds[3]-2;
   for(const [dx,dz] of [[2.3,-1.7],[3.3,-2.5],[1.7,-3.3],[4,-1.5],[-2.2,-2.2],[0,-4.1]]){
    const p={x:x+dx,z:z+dz},b=[p.x-.75,p.x+.75,p.z-.6,p.z+.6];
    if(inside(b)&&![...COL,...keepClear()].some(v=>overlap(v,b,.2))){placed=p;bound=b;break;}
   }
 }
 if(!placed){root.visible=false;return null;}
 root.position.set(placed.x,0,placed.z);
 if(!root.parent){scene.add(root);crate(root,0,0,0,false,1.2);const sign=textSprite('MACHINES',{w:1.75});sign.position.set(0,1.40,0);sign.material.depthTest=true;root.add(sign);}
 root.visible=true;
 if(bound&&!COL.includes(bound)){bound.height=.85;COL.push(bound);}
 return [placed.x,.85,placed.z];
}
export function machineStockReach(p){const a=machineStockPoint();return !!a&&Math.hypot(a[0]-p.x,a[2]-p.z)<=3.25;}
