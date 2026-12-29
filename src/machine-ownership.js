// Fysisk äganderätt för fristående arbetsmaskiner. Spelreglerna (pris,
// forskning, plats, kollisionskontroll och gods) valideras av värdens act().
// De första sju stationsplatserna är alltid den gamla linjens egna stationer.
export const BASE_STATIONS=7;
export const OWNABLE_MACHINE_KINDS=6;
export const machineIdSerial=id=>{
  const m=typeof id==='string'&&/^machine-([1-9]\d*)$/.exec(id);
  const n=m?Number(m[1]):0;
  return Number.isSafeInteger(n)&&n>0&&n<Number.MAX_SAFE_INTEGER?n:0;
};
export const validMachineId=id=>machineIdSerial(id)>0;
const validKind=k=>Number.isInteger(k)&&k>=0&&k<OWNABLE_MACHINE_KINDS;
const validTier=t=>Number.isInteger(t)&&t>=1&&t<=4;
const validLine=(g,line)=>Number.isInteger(line)&&line>=0&&Array.isArray(g.lines?.[line]?.st)&&g.lines[line].st.length>=BASE_STATIONS;
const validDescriptor=(g,d)=>!!d&&validLine(g,d.line)&&validKind(d.k)&&validTier(d.tier);
const validPosition=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&[0,1,2,3].includes(p.facing);
const signature=(line,k,tier)=>`${line}:${k}:${tier}`;
const machineRows=g=>Array.isArray(g.lines)?g.lines.flatMap((l,line)=>
  Array.isArray(l?.st)?l.st.slice(BASE_STATIONS).map((data,i)=>({line,slot:BASE_STATIONS+i,data})):[]):[];
const usedIds=g=>new Set([
  ...machineRows(g).map(r=>r.data?.machineId),
  ...(Array.isArray(g.machineStock)?g.machineStock.map(d=>d?.machineId):[]),
  ...(Array.isArray(g.orders)?g.orders.filter(o=>o?.kind==='machine').map(o=>o.machineId):[]),
  ...(Array.isArray(g.retiredMachineIds)?g.retiredMachineIds:[]),
].filter(validMachineId));
function nextId(g,used=usedIds(g)){
  let n=Number.isSafeInteger(g.nextMachineId)&&g.nextMachineId>0&&g.nextMachineId<Number.MAX_SAFE_INTEGER?g.nextMachineId:1;
  for(const id of used)n=Math.max(n,machineIdSerial(id)+1);
  // En mycket gammal eller trasig räknare får inte göra alla framtida köp omöjliga.
  if(n>=Number.MAX_SAFE_INTEGER)n=1;
  while(used.has(`machine-${n}`))n++;
  g.nextMachineId=n+1;
  return `machine-${n}`;
}
const defaultData=(k,tier)=>{
  const data={kind:k,tier,lvl:0};
  if(k===3)Object.assign(data,{oil:0,filters:0});
  if(k===4)Object.assign(data,{sel:0,tubs:Array.from({length:3},()=>({f:null,n:0}))});
  return data;
};

// Idempotent migrering. Befintliga handverktyg, installerade maskiner och
// alla gamla orderfält bevaras; äldre väntande maskinköp får egna ID:n.
// Aktiva slotindex ändras aldrig här. En upprepad post för samma redan ägda
// fysiska enhet får inte skapa ännu ett exemplar efter en laddning.
export function normalizeMachineOwnership(g){
  if(!g||typeof g!=='object')return g;
  const used=usedIds(g), claimed=new Map();
  let n=Number.isSafeInteger(g.nextMachineId)&&g.nextMachineId>0?g.nextMachineId:1;
  for(const id of used)n=Math.max(n,machineIdSerial(id)+1);
  g.nextMachineId=n<Number.MAX_SAFE_INTEGER?n:1;
  const claim=(d,sign,distinct=false)=>{
    const id=d.machineId;
    if(validMachineId(id)&&!claimed.has(id)){claimed.set(id,sign);return true;}
    if(!distinct&&validMachineId(id)&&claimed.get(id)===sign)return false;
    d.machineId=nextId(g,used);used.add(d.machineId);claimed.set(d.machineId,sign);return true;
  };
  for(const {line,data} of machineRows(g)){
    if(!data||!validKind(data.kind)||!validTier(data.tier))continue;
    // Dubbel-ID på två redan placerade fysiska slotar repareras utan att
    // ta bort någon av maskinerna eller deras varor.
    claim(data,signature(line,data.kind,data.tier),true);
  }
  g.machineStock=(Array.isArray(g.machineStock)?g.machineStock:[]).filter(d=>
    !validDescriptor(g,d)||claim(d,signature(d.line,d.k,d.tier)));
  // Avyttrade ID:n är aldrig tillgängliga igen, även om en gammal
  // leverans skickas om. Om en korrupt äldre lista pekar på en redan
  // placerad eller lagrad fysisk enhet har den fysiska enheten företräde.
  g.retiredMachineIds=[...new Set((Array.isArray(g.retiredMachineIds)?g.retiredMachineIds:[])
    .filter(id=>validMachineId(id)&&!claimed.has(id)))];
  const retired=new Set(g.retiredMachineIds);
  if(Array.isArray(g.orders))g.orders=g.orders.filter(o=>o?.kind!=='machine'||
    !validDescriptor(g,o)||!retired.has(o.machineId)&&claim(o,signature(o.line,o.k,o.tier)));
  return g;
}

// Anropas först när act() validerat pris/forskning. Anroparen bokför köpet
// och lägger ordern på transportlistan, precis som övriga inköp.
export function allocateMachineOrder(g,details){
  if(!validDescriptor(g,details))return null;
  return {...details,kind:'machine',machineId:nextId(g)};
}

export function findOwnedMachine(g,machineId){
  if(!validMachineId(machineId))return null;
  return machineRows(g).find(r=>r.data?.machineId===machineId)||null;
}
export function machineStockEntry(g,machineId){
  if(!validMachineId(machineId))return null;
  return (g.machineStock||[]).find(d=>d?.machineId===machineId&&validDescriptor(g,d))||null;
}
export function ownsMachineTier(g,line,k,tier){
  if(!validDescriptor(g,{line,k,tier}))return false;
  return g.lines[line].st[k]?.tier===tier||
    machineRows(g).some(r=>r.line===line&&r.data?.kind===k&&r.data?.tier===tier)||
    (g.machineStock||[]).some(d=>d?.line===line&&d.k===k&&d.tier===tier);
}

// Leveransen övergår till lager. Den gamla stationens data lämnas orörd.
// Vid återspelning av samma paket är resultatet null och inget dupliceras.
export function receiveMachineOrder(g,order){
  if(order?.kind!=='machine'||!validDescriptor(g,order))return null;
  if(!validMachineId(order.machineId))order.machineId=nextId(g);
  if(findOwnedMachine(g,order.machineId)||(g.machineStock||[]).some(d=>d?.machineId===order.machineId)||(g.retiredMachineIds||[]).includes(order.machineId))return null;
  if(!Array.isArray(g.machineStock))g.machineStock=[];
  const entry={machineId:order.machineId,line:order.line,k:order.k,tier:order.tier};
  g.machineStock.push(entry);
  g.nextMachineId=Math.max(Number.isSafeInteger(g.nextMachineId)?g.nextMachineId:1,machineIdSerial(entry.machineId)+1);
  return entry;
}

// Placeringen skapar en ny maskinslot. Individuell data från tidigare
// stuvning följer samma fysiska maskin; positionen är alltid den nya platsen.
export function placeOwnedMachine(g,machineId,position){
  const entry=machineStockEntry(g,machineId);
  if(!entry||!validPosition(position)||findOwnedMachine(g,machineId))return null;
  const {line,k,tier}=entry,st=g.lines[line].st;
  const restored=entry.data&&typeof entry.data==='object'?entry.data:{};
  const data={...defaultData(k,tier),...restored,machineId,kind:k,tier,position:{...position}};
  const slot=st.length;
  st.push(data);
  g.machineStock.splice(g.machineStock.indexOf(entry),1);
  return {line,slot,data};
}

// Maskinen kan lämnas tillbaka till utrustningslagret eller avyttras.
// Anroparen måste först garantera att maskinen är tom, lossa armar och
// uppdatera runtime-slotar; ID:t är aldrig beroende av arrayindex.
export function releaseOwnedMachine(g,machineId,{keep=false}={}){
  const found=findOwnedMachine(g,machineId);
  if(!found)return null;
  const {line,slot,data}=found;
  if(keep&&(g.machineStock||[]).some(d=>d?.machineId===machineId))return null;
  const st=g.lines[line].st;
  let entry=null;
  if(keep){
    const stored={...data};delete stored.position;
    entry={machineId,line,k:data.kind,tier:data.tier,data:stored};
    if(!Array.isArray(g.machineStock))g.machineStock=[];
    g.machineStock.push(entry);
  }else{
    if(!Array.isArray(g.retiredMachineIds))g.retiredMachineIds=[];
    if(!g.retiredMachineIds.includes(machineId))g.retiredMachineIds.push(machineId);
  }
  st.splice(slot,1);
  return {...found,entry};
}
