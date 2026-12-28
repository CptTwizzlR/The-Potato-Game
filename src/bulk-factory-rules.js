import {GRID,MACHINES,STOCK,CASE,createEmptyProduction,act as productionAct,connectionProblem,connectionPath,audit} from './bulk-production.js';
// Samma golvrutnät som alla andra byggobjekt: 15 x .25 m per stor maskinplats.
export const BULK_RESEARCH='bulk_production';
export const BULK_GRID_Z=4.25;
export const BULK_BELT_PACK={n:5,price:125};
export const BULK_STOCK=Object.keys(STOCK).filter(k=>k!=='potatoes');
export const BULK_QUALITY={q:.85,grade:7}; // provisorisk playtestnivå, balanseras senare
export const worldBulkCell=([x,z])=>[(x-(GRID.cols-1)/2)*GRID.cell,(z-(GRID.rows-1)/2)*GRID.cell+BULK_GRID_Z];
export const bulkCellAt=(x,z)=>[Math.round(x/GRID.cell+(GRID.cols-1)/2),Math.round((z-BULK_GRID_Z)/GRID.cell+(GRID.rows-1)/2)];
export const validBulkCell=p=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&Number.isInteger(p[1])&&p[0]>=0&&p[0]<GRID.cols&&p[1]>=0&&p[1]<GRID.rows;
export const newFactoryBulk=()=>({...createEmptyProduction(),integrated:true,inventory:{},beltStock:0});
export const inventorDiscovered=G=>G.inventor?.bulkBlueprint===true;
// Provisorisk forskningsväg i väntan på det framtida Inventor-uppdraget.
export const bulkResearchReady=G=>G.premises==='hall'&&!!G.research?.done?.includes('industrial_line_design');
export const bulkUnlocked=G=>G.premises==='hall'&&!!G.research?.done?.includes(BULK_RESEARCH)&&(bulkResearchReady(G)||inventorDiscovered(G));
export const bulkKnown=G=>bulkResearchReady(G)||inventorDiscovered(G)||!!G.bulk?.nodes?.length||!!Object.values(G.bulk?.inventory||{}).some(Boolean);
const number=(n,max=1e9)=>Number.isFinite(n)&&n>=0&&n<=max;
export function normalizeFactoryBulk(value){
  if(!value||!value.integrated)return newFactoryBulk();
  // Valid data preserved exactly; invalid prototype data never imported into the production layer.
  if(!Array.isArray(value.nodes)||!Array.isArray(value.edges)||value.nodes.length>GRID.maxMachines||value.edges.length>100)return newFactoryBulk();
  const ids=new Set(),cells=new Set();
  for(const n of value.nodes){
    if(!/^M\d+$/.test(n.id)||ids.has(n.id)||!Object.hasOwn(MACHINES,n.kind)||!validBulkCell([n.x,n.z])||cells.has([n.x,n.z].join(','))||
       ![n.input,n.output,n.wear,n.turn,n.processed,n.serviceCount].every(v=>number(v))||
       n.input>MACHINES[n.kind].buffer||n.output>MACHINES[n.kind].buffer||
       (n.job&&(!number(n.job.qty,MACHINES[n.kind].batch)||!number(n.job.remaining,60)||!number(n.job.total,60))))return newFactoryBulk();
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
  const out={...newFactoryBulk(),...value,integrated:true,speed:1,cash:0,cartons:0};
  delete out.blocked;
  out.inventory=Object.fromEntries(Object.keys(MACHINES).map(k=>[k,Number.isSafeInteger(value.inventory?.[k])&&number(value.inventory[k],100)?value.inventory[k]:0]));
  out.stock=Object.fromEntries(Object.keys(STOCK).map(k=>[k,number(value.stock?.[k])?value.stock[k]:0]));out.stock.potatoes=0;
  out.nextNode=Math.max(out.nextNode,1,...out.nodes.map(n=>+n.id.slice(1)+1));out.nextEdge=Math.max(out.nextEdge,1,...out.edges.map(e=>+e.id.slice(1)+1));
  return out;
}
const fail=message=>({ok:false,message});
export function bulkBuildProblem(s,kind,p,blocked=[]){
  if(s.running)return 'Pause bulk production before building.';
  if(!validBulkCell(p))return 'Aim at a free industrial floor tile.';
  if(!Object.hasOwn(MACHINES,kind)||(s.inventory[kind]||0)<1)return 'Order and unpack this module first.';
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
      const problem=bulkBuildProblem(s,a.kind,a.cell,blocked);if(problem)return fail(problem);
      const r=productionAct(s,'add',{kind:a.kind,x:a.cell[0],z:a.cell[1],facing:a.facing});
      if(r.ok)s.inventory[a.kind]--;return r;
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
      const r=productionAct(s,'remove',{id:a.id});if(r.ok)s.inventory[n.kind]=(s.inventory[n.kind]||0)+1;return r;
    }
    return fail('Unknown building action.');
  }finally{delete s.blocked;}
}
