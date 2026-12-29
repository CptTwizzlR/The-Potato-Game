import {GRID,MACHINES,STOCK,CASE,BULK_TIERS,bulkTier,validBulkTier,bulkNodeSpec,createEmptyProduction,act as productionAct,connectionProblem,connectionPath,audit} from './bulk-production.js';
// Samma golvrutnät som alla andra byggobjekt: 15 x .25 m per stor maskinplats.
export const BULK_RESEARCH='bulk_production';
export const BULK_GRID_Z=4.25;
export const BULK_BELT_PACK={n:5,price:125};
export const BULK_STOCK=Object.keys(STOCK).filter(k=>k!=='potatoes');
export const BULK_QUALITY={q:.85,grade:7}; // provisorisk playtestnivå, balanseras senare
export const worldBulkCell=([x,z])=>[(x-(GRID.cols-1)/2)*GRID.cell,(z-(GRID.rows-1)/2)*GRID.cell+BULK_GRID_Z];
export const bulkCellAt=(x,z)=>[Math.round(x/GRID.cell+(GRID.cols-1)/2),Math.round((z-BULK_GRID_Z)/GRID.cell+(GRID.rows-1)/2)];
export const validBulkCell=p=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&Number.isInteger(p[1])&&p[0]>=0&&p[0]<GRID.cols&&p[1]>=0&&p[1]<GRID.rows;
export const newFactoryBulk=()=>({...createEmptyProduction(),integrated:true,inventory:{},storedModules:[],beltStock:0});
export const inventorDiscovered=G=>G.inventor?.bulkBlueprint===true;
// Provisorisk forskningsväg i väntan på det framtida Inventor-uppdraget.
export const bulkResearchReady=G=>G.premises==='hall'&&!!G.research?.done?.includes('industrial_line_design');
export const bulkUnlocked=G=>G.premises==='hall'&&!!G.research?.done?.includes(BULK_RESEARCH)&&(bulkResearchReady(G)||inventorDiscovered(G));
export const bulkKnown=G=>bulkResearchReady(G)||inventorDiscovered(G)||!!G.bulk?.nodes?.length||!!Object.values(G.bulk?.inventory||{}).some(Boolean);
const number=(n,max=1e9)=>Number.isFinite(n)&&n>=0&&n<=max;
export const bulkInventoryKey=(kind,tier=2)=>kind+':'+bulkTier(tier);
const inventoryQuantity=n=>Number.isSafeInteger(n)&&number(n,1e9)?n:0;
// En gammal nyckel ("wash") avser alltid New. Läs även gamla sparningar före migrering.
export function bulkInventoryCount(s,kind,tier=2){
  if(!Object.hasOwn(MACHINES,kind))return 0;
  const t=bulkTier(tier),inv=s.inventory||{};
  return inventoryQuantity(inv[bulkInventoryKey(kind,t)])+(t===2?inventoryQuantity(inv[kind]):0);
}
function setBulkInventory(s,kind,tier,qty){
  s.inventory ||= {};
  s.inventory[bulkInventoryKey(kind,tier)]=qty;
  if(bulkTier(tier)===2)delete s.inventory[kind];
}
export function bulkReceive(s,kind,tier=2,qty=1){
  if(!Object.hasOwn(MACHINES,kind)||!validBulkTier(tier)||!Number.isSafeInteger(qty)||qty<1)return false;
  const total=bulkInventoryCount(s,kind,tier)+qty;
  if(!inventoryQuantity(total))return false;
  setBulkInventory(s,kind,tier,total);
  return true;
}
export function normalizeFactoryBulk(value){
  if(!value||!value.integrated)return newFactoryBulk();
  // Valid data preserved exactly; invalid prototype data never imported into the production layer.
  if(!Array.isArray(value.nodes)||!Array.isArray(value.edges)||value.nodes.length>GRID.maxMachines||value.edges.length>100)return newFactoryBulk();
  const ids=new Set(),cells=new Set();
  for(const n of value.nodes){
    if(!/^M\d+$/.test(n.id)||ids.has(n.id)||!Object.hasOwn(MACHINES,n.kind)||(n.tier!==undefined&&!validBulkTier(n.tier))||!validBulkCell([n.x,n.z])||cells.has([n.x,n.z].join(','))||
       ![n.input,n.output,n.wear,n.turn,n.processed,n.serviceCount].every(v=>number(v))||
       n.input>bulkNodeSpec(n).buffer||n.output>bulkNodeSpec(n).buffer||
       (n.job&&(!number(n.job.qty,bulkNodeSpec(n).batch)||!number(n.job.remaining,60)||!number(n.job.total,60))))return newFactoryBulk();
    ids.add(n.id);cells.add([n.x,n.z].join(','));
  }
  const es=new Set();
  for(const e of value.edges){
    const from=value.nodes.find(n=>n.id===e.from),to=value.nodes.find(n=>n.id===e.to);
    if(!/^B\d+$/.test(e.id)||es.has(e.id)||!from||!to||MACHINES[to.kind].stage!==MACHINES[from.kind].stage+1||
      !Array.isArray(e.path)||e.path.length<2||e.path.length>GRID.cols*GRID.rows||e.path.some((p,i)=>!validBulkCell(p)||(i>0&&Math.abs(p[0]-e.path[i-1][0])+Math.abs(p[1]-e.path[i-1][1])!==1))||
      e.path[0].join(',')!==[from.x,from.z].join(',')||e.path.at(-1).join(',')!==[to.x,to.z].join(',')||
      ![e.cargo,e.remaining,e.travel,e.sent].every(v=>number(v)))return newFactoryBulk();
    es.add(e.id);
  }
  if(!['loaded','collected','dispatched','elapsed','nextNode','nextEdge','version','beltStock'].every(k=>number(value[k])))return newFactoryBulk();
  if(!audit(value).balanced)return newFactoryBulk();
  const out={...newFactoryBulk(),...value,integrated:true,speed:1,flush:value.flush===true,cash:0,cartons:0};
  delete out.blocked;
  out.nodes=value.nodes.map(n=>({...n,tier:bulkTier(n.tier)}));
  out.inventory=Object.fromEntries(Object.keys(MACHINES).flatMap(k=>Object.keys(BULK_TIERS).map(t=>[bulkInventoryKey(k,+t),bulkInventoryCount(value,k,+t)])));
  // Förvarade moduler räknas i inventory; deras identitet och skick ligger i en separat lista.
  out.storedModules=[];
  const storedCounts={};
  if(Array.isArray(value.storedModules))for(const n of value.storedModules){
    const t=bulkTier(n?.tier);
    if(!n||!/^M\d+$/.test(n.id)||ids.has(n.id)||!Object.hasOwn(MACHINES,n.kind)||
       (n.tier!==undefined&&!validBulkTier(n.tier))||n.input||n.output||n.job||
       ![n.wear,n.turn,n.processed,n.serviceCount].every(v=>number(v)))continue;
    const k=bulkInventoryKey(n.kind,t);
    if((storedCounts[k]||0)>=out.inventory[k])continue;
    storedCounts[k]=(storedCounts[k]||0)+1;ids.add(n.id);
    out.storedModules.push({...n,tier:t});
  }
  out.stock=Object.fromEntries(Object.keys(STOCK).map(k=>[k,number(value.stock?.[k])?value.stock[k]:0]));out.stock.potatoes=0;
  out.nextNode=Math.max(out.nextNode,1,...[...out.nodes,...out.storedModules].map(n=>+n.id.slice(1)+1));out.nextEdge=Math.max(out.nextEdge,1,...out.edges.map(e=>+e.id.slice(1)+1));
  return out;
}
const fail=message=>({ok:false,message});
export function bulkBuildProblem(s,kind,p,blocked=[],tier=2){
  if(s.running)return 'Pause bulk production before building.';
  if(!validBulkCell(p))return 'Aim at a free industrial floor tile.';
  if(!Object.hasOwn(MACHINES,kind)||!validBulkTier(tier)||bulkInventoryCount(s,kind,tier)<1)return 'Order and unpack this module first.';
  if(blocked.includes(p.join(','))||s.nodes.some(n=>n.x===p[0]&&n.z===p[1])||s.edges.some(e=>e.path.slice(1,-1).some(v=>v.join(',')===p.join(','))))return 'Keep the whole footprint clear.';
  return '';
}
export function bulkRoutePreview(s,from,to,blocked=[]){
  const copy={...s,blocked};const why=connectionProblem(copy,from,to);
  if(why)return {problem:why,path:[]};
  const path=connectionPath(copy,from,to);
  const n=path.length-1;
  return {problem:s.running?'Pause bulk production before connecting.':s.beltStock<n?`Need ${n} bulk belt segments; ${s.beltStock} unpacked.`:'',path};
}
export function bulkBuild(s,type,a,blocked=[]){
  s.blocked=blocked;
  try{
    if(type==='place'){
      const tier=a.tier===undefined?2:a.tier;
      const problem=bulkBuildProblem(s,a.kind,a.cell,blocked,tier);if(problem)return fail(problem);
      const r=productionAct(s,'add',{kind:a.kind,tier,x:a.cell[0],z:a.cell[1],facing:a.facing});
      if(r.ok){
        const index=(s.storedModules||[]).findIndex(n=>n.kind===a.kind&&bulkTier(n.tier)===tier);
        if(index>=0){
          const stored=s.storedModules.splice(index,1)[0],placed=s.nodes.find(n=>n.id===r.id);
          // Den nya platsen/rotationen gäller, men maskinen behåller sin identitet och sitt skick.
          const {x,z,facing}=placed;
          Object.assign(placed,stored,{x,z,facing,tier});r.id=stored.id;
        }
        setBulkInventory(s,a.kind,tier,bulkInventoryCount(s,a.kind,tier)-1);
      }
      return r;
    }
    if(type==='move'){
      if(!validBulkCell(a.cell))return fail('Choose a valid floor tile.');
      return productionAct(s,'move',{id:a.id,x:a.cell[0],z:a.cell[1],facing:a.facing});
    }
    if(type==='connect'){
      const {problem,path}=bulkRoutePreview(s,a.from,a.to,blocked);if(problem)return fail(problem);
      const r=productionAct(s,'connect',{from:a.from,to:a.to});if(r.ok)s.beltStock-=r.segments;return r;
    }
    if(type==='disconnect'){
      const r=productionAct(s,'disconnect',{edge:a.id});if(r.ok)s.beltStock+=r.segments;return r;
    }
    if(type==='stow'){
      const n=s.nodes.find(n=>n.id===a.id);if(!n)return fail('Choose a module.');
      if(bulkInventoryCount(s,n.kind,n.tier)>=1e9)return fail('Module inventory is full.');
      const r=productionAct(s,'remove',{id:a.id});if(r.ok){
        bulkReceive(s,n.kind,bulkTier(n.tier));
        (s.storedModules ||= []).push({...n,tier:bulkTier(n.tier)});
      }
      return r;
    }
    return fail('Unknown building action.');
  }finally{delete s.blocked;}
}
