import { OFFICE, PLACE } from './config.js';
import { stationPoint } from './station-space.js';

// OFFICE är planritningens originalplats. Datorns siktpunkt och varor följer den levande möbeln.
export let officeFurniture;
export const registerOfficeFurniture=f=>{officeFurniture=f;return f;};
const home = {x:OFFICE.x,z:OFFICE.z+1.4,facing:2};
export const officePoint = (x,y,z) => stationPoint(officeFurniture||home,x,y,z);
export function officeDistance(p) {
  if(!p||officeFurniture?.carried)return Infinity;
  const f=officeFurniture, x=f?.x??home.x, z=f?.z??home.z;
  const dist=Math.hypot(p.x-(f?.sx??OFFICE.x),p.z-(f?.sz??OFFICE.z));
  const moved=f&&(f.x!==home.x||f.z!==home.z||f.facing!==home.facing);
  if(!PLACE.shopDivider&&!moved)return dist;
  const dx=x-p.x,dz=z-p.z;
  return -Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz>Math.hypot(dx,dz)*.55 ? dist : Infinity;
}
