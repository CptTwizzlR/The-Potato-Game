// Post- och paketplatsen är en fast del av starttomten, inte kundernas gång.
import { yardLayout } from './yard-layout.js';
export function mailboxLayout(place) {
  const y=yardLayout(place);
  if(!y)return null;
  const edge=y.pathX+y.pathWidth/2;
  const x=edge+1.35,z=y.base.z1-1.55;
  return {x,z,parcelX:x+1.42,parcelZ:z,sx:x+.71,sz:z-1.08};
}
export function mailboxReach(place,p,reach=2.15){
  const m=mailboxLayout(place);
  return !!m&&!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-m.sx,p.z-m.sz)<=reach&&p.z>=m.z-3.1;
}
// Byggarbeten är inga paket. Äldre lokaler utan gårdsplan behåller sin gamla leveranslogik.
export const LEGACY_PARCELS=['part','supply','seeds','carry','pack','tool','starterTool','gridArm','gridBeltPack','bulkModule','bulkBeltPack','bulkSupply'];
export const MAILBOX_PARCELS=[...LEGACY_PARCELS,'potatoes','machine','storage','srack','surf','farmGear'];
export const parcelKind=(kind,hasMailbox)=> (hasMailbox?MAILBOX_PARCELS:LEGACY_PARCELS).includes(kind);
export function dueDeliveries(orders,time,hasMailbox){
  const due=orders.filter(o=>!o.arrived&&o.eta<=time);
  // Nya fristående maskiner är också verkliga paket i äldre lokaler: hämta vid kontoret när brevlåda saknas.
  const physical=o=>parcelKind(o.kind,hasMailbox)||(o.kind==='machine'&&!!o.machineId);
  return {packages:due.filter(physical),building:due.filter(o=>!physical(o))};
}
