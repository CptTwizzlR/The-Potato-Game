// Isolerad bulkprototyp. Alla mängder i portionsekvivalenter; 12 portioner = en kartong.
// Inga ändringar i spelets G, ekonomi, nätverk eller ordinarie sparfiler.
export const GRID = Object.freeze({ cols: 13, rows: 5, maxMachines: 28, cell: 3.75 });
export const CASE = 12;
const machine = (label, stage, batch, seconds, power, price, wear, requirements = {}) =>
  Object.freeze({label, stage, batch, seconds, power, price, wear, requirements, buffer: batch * 4});
// Provisoriska cykeltider (sekunder): Used, New, Industrial, Robotics.
export const BULK_TIMINGS=Object.freeze({
  intake:Object.freeze([6,9,13,18]),
  wash:Object.freeze([10,15,22,32]),
  peel:Object.freeze([12,18,26,38]),
  slice:Object.freeze([10,15,22,32]),
  fry:Object.freeze([14,21,30,43]),
  season:Object.freeze([8,12,18,26]),
  pack:Object.freeze([10,15,22,32]),
  carton:Object.freeze([8,12,18,26]),
  dispatch:Object.freeze([4,6,9,13])
});
export const MACHINES = Object.freeze({
  intake: machine('Bulk intake', 0, 24, BULK_TIMINGS.intake[1], .04, 850, .15),
  wash: machine('Industrial washer', 1, 24, BULK_TIMINGS.wash[1], .08, 1300, .25, {water:.5}),
  peel: machine('Drum peeler', 2, 24, BULK_TIMINGS.peel[1], .09, 1600, .35),
  slice: machine('Slicing module', 3, 24, BULK_TIMINGS.slice[1], .08, 1850, .45),
  fry: machine('Continuous fryer', 4, 12, BULK_TIMINGS.fry[1], .15, 2600, .55, {oil:.25}),
  season: machine('Seasoning drum', 5, 24, BULK_TIMINGS.season[1], .07, 1250, .2, {spice:1}),
  pack: machine('Automatic bagger', 6, 24, BULK_TIMINGS.pack[1], .08, 1950, .3, {bags:1}),
  carton: machine('Carton packer', 7, 24, BULK_TIMINGS.carton[1], .06, 1700, .25, {cardboard:1/CASE}),
  dispatch: machine('Dispatch pallet', 8, 24, BULK_TIMINGS.dispatch[1], .02, 650, .1)
});
// Tier 2 behåller tidigare kapacitet, pris och förbrukning. Preliminära playtestvärden.
export const BULK_TIERS = Object.freeze({
  1:Object.freeze({label:'Used',batchScale:.5,priceScale:.5,wearScale:1.65}),
  2:Object.freeze({label:'New',batchScale:1,priceScale:1,wearScale:1}),
  3:Object.freeze({label:'Industrial',batchScale:2,priceScale:2.4,wearScale:.65}),
  4:Object.freeze({label:'Robotics',batchScale:4,priceScale:5,wearScale:.45})
});
export const validBulkTier=tier=>Number.isInteger(tier)&&Object.hasOwn(BULK_TIERS,tier);
export const bulkTier=tier=>validBulkTier(tier)?tier:2;
const TIER_SPECS=Object.fromEntries(Object.keys(MACHINES).map(kind=>[kind,Object.fromEntries(Object.entries(BULK_TIERS).map(([tier,v])=>{
  const d=MACHINES[kind],batch=d.batch*v.batchScale;
  return [+tier,+tier===2?d:machine(d.label,d.stage,batch,BULK_TIMINGS[kind][+tier-1],d.power,Math.round(d.price*v.priceScale),d.wear*v.wearScale,d.requirements)];
}))]));
export const bulkSpec=(kind,tier=2)=>Object.hasOwn(MACHINES,kind)?TIER_SPECS[kind][bulkTier(tier)]:undefined;
export const bulkNodeSpec=n=>bulkSpec(n.kind,n.tier);
export const MATERIALS = Object.freeze([
  'Raw potatoes','Washed potatoes','Peeled potatoes','Raw slices','Fried chips',
  'Seasoned chips','Sealed bags','Finished cartons','Pickup cartons'
]);
// Interna portionsekvivalenter konverteras bara vid visning; en kartong = tolv.
export const bulkMaterialQty=(qty,stage)=>stage>=7?`${qty/CASE} cartons`:stage>=6?`${qty} bags`:stage>=3?`${qty} portions`:`${qty} potatoes`;
export const STOCK = Object.freeze({
  potatoes:{label:'Potatoes', unit:'portions', lot:240, price:120},
  water:{label:'Wash water',unit:'L',lot:180,price:25},
  oil:{label:'Fryer oil',unit:'L',lot:72,price:95},
  spice:{label:'Seasoning',unit:'doses',lot:240,price:75},
  bags:{label:'Empty bags',unit:'bags',lot:240,price:60},
  cardboard:{label:'Flat cartons',unit:'cartons',lot:24,price:48},
  power:{label:'Power credit',unit:'kWh',lot:240,price:90},
  parts:{label:'Service kits',unit:'kits',lot:4,price:160}
});
const node = (id,kind,x,z,tier=2)=>({id,kind,x,z,tier:bulkTier(tier),input:0,output:0,job:null,wear:0,enabled:true,turn:0,processed:0,serviceCount:0});
const idAt = (s,x,z)=>s.nodes.find(n=>n.x===x&&n.z===z);
const get = (s,id)=>s.nodes.find(n=>n.id===id);
const validCell=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&z>=0&&x<GRID.cols&&z<GRID.rows;
const key=(x,z)=>x+','+z;
const eps=1e-8;
const fail=message=>({ok:false,message});
const pass=message=>({ok:true,message});
const priceRoute=path=>Math.max(1,path.length-1)*25;
const stockEnough=(s,k,q)=>s.stock[k]+eps>=q;
const available=(s,n)=>bulkNodeSpec(n).buffer-n.input;
const outputFree=n=>bulkNodeSpec(n).buffer-n.output;
function edgesFor(s,id){return s.edges.filter(e=>e.from===id);}
function pathBetween(s, a,b, ignoredId=null){
  // Rutnäts-BFS runt andra maskiner. Korsningar kan användas som gemensam transportkorridor.
  const occupied=new Set([...s.nodes.filter(n=>n.id!==a.id&&n.id!==b.id&&n.id!==ignoredId).map(n=>key(n.x,n.z)),...(s.blocked||[])]);
  if(s.integrated)for(const e of s.edges)if(e.id!==ignoredId)for(const p of e.path.slice(1,-1))occupied.add(key(...p));
  const queue=[[a.x,a.z]], found=new Map([[key(a.x,a.z),null]]);
  const dest=key(b.x,b.z);
  for(let i=0;i<queue.length;i++){
    const [x,z]=queue[i], k=key(x,z);
    if(k===dest){const route=[];for(let p=k;p!==null;p=found.get(p))route.push(p.split(',').map(Number));return route.reverse();}
    const directions=[[1,0],[0,-1],[0,1],[-1,0]].sort((d1,d2)=>
      Math.abs(x+d1[0]-b.x)+Math.abs(z+d1[1]-b.z)-Math.abs(x+d2[0]-b.x)-Math.abs(z+d2[1]-b.z));
    for(const [dx,dz] of directions){const nx=x+dx,nz=z+dz,nk=key(nx,nz);if(validCell(nx,nz)&&!found.has(nk)&&!occupied.has(nk)){found.set(nk,k);queue.push([nx,nz]);}}
  }
  return null;
}
export function connectionProblem(s,from,to){
  const a=get(s,from),b=get(s,to);
  if(!a||!b||from===to)return 'Choose two different modules.';
  if(MACHINES[b.kind].stage!==MACHINES[a.kind].stage+1)return 'Connect only matching OUT → next-stage IN.';
  if(s.edges.some(e=>e.from===from&&e.to===to))return 'Already connected.';
  if(!pathBetween(s,a,b))return 'No free grid route.';
  if(!s.integrated&&s.cash<priceRoute(pathBetween(s,a,b)))return 'Not enough test funds for belt.';
  return null;
}
function makeEdge(s,from,to,free=false){
  const path=pathBetween(s,get(s,from),get(s,to));
  if(!free&&!s.integrated)s.cash-=priceRoute(path);
  return {id:'B'+s.nextEdge++,from,to,path,cargo:0,remaining:0,travel:Math.max(.5,(path.length-1)*.5),sent:0};
}
export function createEmptyProduction(){
  return {nodes:[],edges:[],nextNode:1,nextEdge:1,cash:0,stock:Object.fromEntries(Object.keys(STOCK).map(k=>[k,0])),
    elapsed:0,running:false,flush:false,speed:1,loaded:0,dispatched:0,collected:0,sold:0,cartons:0,version:0};
}
export function createProduction(){
  const nodes=[node('M1','intake',0,2),node('M2','wash',2,2),node('M3','peel',4,2),node('M4','slice',6,2),
    node('M5','fry',8,2),node('M6','season',10,2),node('M7','pack',12,2),node('M8','carton',12,4),node('M9','dispatch',10,4)];
  const s={nodes,edges:[],nextNode:10,nextEdge:1,cash:18000,stock:{potatoes:480,water:240,oil:120,spice:480,bags:480,cardboard:48,power:240,parts:6},
    elapsed:0,running:false,flush:false,speed:1,loaded:0,dispatched:0,collected:0,sold:0,cartons:0,version:0};
  for(let i=0;i<nodes.length-1;i++)s.edges.push(makeEdge(s,nodes[i].id,nodes[i+1].id,true));
  return s;
}
// En Used-fritös kan ha sex färdiga portioner men nästa back måste innehålla tolv.
export function bulkCrateHint(s,n){
  const d=bulkNodeSpec(n);
  if(s.flush||d.stage>=7||n.output<=0||n.output>=CASE||!s.edges.some(e=>e.from===n.id))return '';
  return ` · Waiting for full conveyor crate (${n.output}/${CASE} portions)`;
}
export function statusOf(s,n){
  if(!n.enabled)return 'Stopped';
  if(n.job)return 'Working';
  if(n.wear>=100-eps)return 'Service required';
  const d=bulkNodeSpec(n);
  const gran=s.flush?(n.kind==='dispatch'||n.kind==='carton'?CASE:1):d.batch;
  if(n.input<gran)return 'Waiting for input';
  if(outputFree(n)<gran)return 'Output full';
  for(const [k,q] of Object.entries(d.requirements))if(!stockEnough(s,k,q*gran))return 'Needs '+STOCK[k].label.toLowerCase();
  if(!stockEnough(s,'power',d.power*gran))return 'Needs power';
  return s.running?'Ready':'Ready / paused';
}
function transport(s,dt){
  // Varje transport har egen last; den står kvar om IN är fullt, aldrig dubbel kreditering.
  for(const e of s.edges){
    if(!e.cargo)continue;
    e.remaining=Math.max(0,e.remaining-dt);
    if(e.remaining<=eps){
      const target=get(s,e.to),max=available(s,target);
      const gran=MACHINES[target.kind].stage===8?CASE:1;
      // En ny full back levereras som en enhet. Gamla större/delvisa laster får tömmas enligt tidigare regler.
      const qty=e.cargo===CASE?(max>=CASE?CASE:0):Math.floor(Math.min(max,e.cargo)/gran)*gran;
      if(qty>0){e.cargo-=qty;target.input+=qty;e.sent+=qty;}
    }
  }
  for(const n of s.nodes){
    if(!n.output||n.kind==='dispatch')continue;
    const es=edgesFor(s,n.id);
    if(!es.length)continue;
    const gran=n.kind==='carton'||!s.flush?CASE:1;
    // Round-robin, backpressure och en transportlast per band.
    for(let i=0;i<es.length;i++){
      const index=(n.turn+i)%es.length,e=es[index];
      const target=get(s,e.to);
      if(e.cargo||available(s,target)<gran)continue;
      const q=Math.floor(Math.min(CASE,n.output,available(s,target))/gran)*gran;
      if(!q)continue;
      n.output-=q;e.cargo=q;e.remaining=e.travel;n.turn=(index+1)%es.length;break;
    }
  }
}
function process(s,n,dt){
  const d=bulkNodeSpec(n);
  if(!n.enabled)return;
  if(n.job){
    n.job.remaining=Math.max(0,n.job.remaining-dt);
    if(n.job.remaining>eps)return;
    if(outputFree(n)<n.job.qty)return;
    n.output+=n.job.qty;n.processed+=n.job.qty;
    if(n.kind==='dispatch')s.dispatched+=n.job.qty/CASE;
    n.wear=Math.min(100,n.wear+d.wear*n.job.qty/d.batch);
    n.job=null;
    return;
  }
  if(n.wear>=100-eps)return;
  const gran=n.kind==='carton'||n.kind==='dispatch'?CASE:1;
  let qty=Math.floor(Math.min(d.batch,n.input,outputFree(n))/gran)*gran;
  if(qty<gran)return;
  for(const [k,q] of Object.entries(d.requirements))qty=Math.min(qty,Math.floor((s.stock[k]+eps)/q/gran)*gran);
  qty=Math.min(qty,Math.floor((s.stock.power+eps)/d.power/gran)*gran);
  if(qty<gran||(!s.flush&&qty<d.batch))return;
  // Förbrukning debiteras en gång när satsen startar.
  for(const [k,q] of Object.entries(d.requirements))s.stock[k]=Math.max(0,s.stock[k]-q*qty);
  s.stock.power=Math.max(0,s.stock.power-d.power*qty);n.input-=qty;
  n.job={qty,remaining:d.seconds,total:d.seconds};
}
export function tick(s,dt){
  if(!s.running)return;
  // Max 0,25 s steg gör samma modell stabil vid 1x, 2x och 4x.
  let t=Math.max(0,Math.min(dt,1));
  while(t>eps){const step=Math.min(.25,t);s.elapsed+=step;transport(s,step);for(const n of s.nodes)process(s,n,step);t-=step;}
}
function reroute(s){
  const paths=s.edges.map(e=>pathBetween(s,get(s,e.from),get(s,e.to)));
  if(paths.some(p=>!p))return false;
  paths.forEach((p,i)=>{const e=s.edges[i];if(e.cargo){const frac=e.remaining/e.travel;e.path=p;e.travel=Math.max(.5,(p.length-1)*.5);e.remaining=e.travel*frac;}else{e.path=p;e.travel=Math.max(.5,(p.length-1)*.5);}});
  return true;
}
export function act(s,type,p={}){
  const n=get(s,p.id);
  if(type==='run'){s.running=!!p.value;return pass(s.running?'Line running':'Line paused');}
  if(type==='flush'){if(typeof p.value!=='boolean')return fail('Invalid flush setting');s.flush=p.value;return pass(s.flush?'Flush enabled':'Full batches only');}
  if(type==='speed'){if(![1,2,4].includes(p.value))return fail('Invalid speed');s.speed=p.value;return pass('Speed '+s.speed+'×');}
  if(type==='load'){
    if(!n||n.kind!=='intake')return fail('Select a bulk intake.');
    const cap=bulkNodeSpec(n).batch*2;
    const requested=Number.isInteger(p.qty)&&p.qty>=0?Math.min(p.qty,cap):cap;
    const qty=Math.min(requested,Math.floor(s.stock.potatoes),available(s,n));
    if(!qty)return fail('Intake full or stock empty.');
    s.stock.potatoes-=qty;n.input+=qty;s.loaded+=qty;return pass(qty+' potatoes loaded.');
  }
  if(type==='buy'){
    const d=STOCK[p.key];if(!d)return fail('Unknown supply.');
    if(s.cash<d.price)return fail('Not enough test funds.');
    s.cash-=d.price;s.stock[p.key]+=d.lot;return pass('Received '+d.lot+' '+d.label.toLowerCase()+'.');
  }
  if(type==='collect'){
    if(!n||n.kind!=='dispatch')return fail('Select dispatch pallet.');
    const cases=Math.floor(n.output/CASE);if(!cases)return fail('No finished cartons yet.');
    n.output-=cases*CASE;s.collected+=cases;s.cartons+=cases;return pass('Collected '+cases+' finished cartons.');
  }
  if(type==='sell'){
    if(!s.cartons)return fail('No collected cartons.');
    const q=s.cartons;s.cartons=0;s.sold+=q;s.cash+=q*72;return pass('Sold '+q+' test cartons.');
  }
  if(type==='service'){
    if(!n)return fail('Choose a machine.');
    if(n.job)return fail('Wait until the current batch finishes.');
    if(n.wear<=eps)return fail('Machine is already serviced.');
    if(!s.stock.parts)return fail('Need a service kit.');
    s.stock.parts--;n.wear=0;n.serviceCount++;return pass('Machine serviced.');
  }
  if(type==='toggle'){
    if(!n)return fail('Choose a machine.');
    n.enabled=!n.enabled;return pass(n.enabled?'Machine enabled':'Machine stopped');
  }
  if(s.running)return fail('Pause the line before rebuilding.');
  if(type==='add'){
    if(!Object.hasOwn(MACHINES,p.kind)||(p.tier!==undefined&&!validBulkTier(p.tier))||!validCell(p.x,p.z)||idAt(s,p.x,p.z))return fail('Choose a free grid tile and a module.');
    if(s.nodes.length>=GRID.maxMachines)return fail('Prototype module limit reached.');
    const d=bulkSpec(p.kind,p.tier);
    if(!s.integrated&&s.cash<d.price)return fail('Not enough test funds.');
    if(s.integrated&&(s.blocked?.includes(key(p.x,p.z))||s.edges.some(e=>e.path.slice(1,-1).some(v=>key(...v)===key(p.x,p.z)))))return fail('Keep the module clear of other equipment and belts.');
    const m=node('M'+s.nextNode,p.kind,p.x,p.z,p.tier);if(s.integrated)m.facing=[0,1,2,3].includes(p.facing)?p.facing:0;s.nodes.push(m);
    if(!s.integrated&&!reroute(s)){s.nodes.pop();return fail('Placement would block an existing belt.');}
    s.nextNode++;if(!s.integrated)s.cash-=d.price;s.version++;return {ok:true,id:m.id,message:MACHINES[p.kind].label+' placed.'};
  }
  if(type==='move'){
    if(!n||!validCell(p.x,p.z)||idAt(s,p.x,p.z))return fail('Choose a free grid tile.');
    if(s.integrated&&(s.edges.some(e=>e.from===n.id||e.to===n.id)||s.blocked?.includes(key(p.x,p.z))||s.edges.some(e=>e.path.slice(1,-1).some(v=>key(...v)===key(p.x,p.z)))))return fail('Disconnect the module and choose clear floor.');
    const old=[n.x,n.z];n.x=p.x;n.z=p.z;if(s.integrated&&[0,1,2,3].includes(p.facing))n.facing=p.facing;
    if(!s.integrated&&!reroute(s)){[n.x,n.z]=old;return fail('Move would block an existing belt.');}
    s.version++;return pass('Module moved.');
  }
  if(type==='connect'){
    const why=connectionProblem(s,p.from,p.to);if(why)return fail(why);
    const e=makeEdge(s,p.from,p.to);s.edges.push(e);s.version++;return {...pass('Bulk belt connected.'),id:e.id,segments:e.path.length-1};
  }
  if(type==='disconnect'){
    const e=s.edges.find(e=>e.id===p.edge);if(!e)return fail('Choose a belt.');
    if(e.cargo)return fail('Wait until this belt is empty.');
    s.edges=s.edges.filter(v=>v!==e);s.version++;return {...pass('Belt removed.'),segments:e.path.length-1};
  }
  if(type==='remove'){
    if(!n)return fail('Choose a machine.');
    if(n.input||n.output||n.job||s.edges.some(e=>(e.from===n.id||e.to===n.id)&&e.cargo))return fail('Empty this module and its belts first.');
    if(s.integrated&&s.edges.some(e=>e.from===n.id||e.to===n.id))return fail('Disconnect its belts first.');
    s.edges=s.edges.filter(e=>e.from!==n.id&&e.to!==n.id);s.nodes=s.nodes.filter(m=>m!==n);if(!s.integrated)s.cash+=Math.floor(bulkNodeSpec(n).price*.5);s.version++;return pass('Module removed (50% test refund).');
  }
  if(type==='doubleFryer'){
    const first=s.nodes.find(m=>m.kind==='fry'),up=s.nodes.find(m=>m.kind==='slice'),down=s.nodes.find(m=>m.kind==='season');
    if(!first||!up||!down||s.nodes.filter(m=>m.kind==='fry').length!==1)return fail('Requires a single fryer and the slicing and seasoning modules.');
    const pos=[[first.x,0],[first.x,4],[first.x-1,0],[first.x+1,0]].find(([x,z])=>validCell(x,z)&&!idAt(s,x,z));
    if(!pos)return fail('No free tile beside the fryer.');
    const snapshot=JSON.parse(JSON.stringify(s));
    const a=act(s,'add',{kind:'fry',x:pos[0],z:pos[1]});
    const b=a.ok?act(s,'connect',{from:up.id,to:a.id}):a;
    const c=b.ok?act(s,'connect',{from:a.id,to:down.id}):b;
    if(!c.ok){Object.assign(s,snapshot);return fail(c.message);}
    return {ok:true,id:a.id,message:'Second fryer installed and connected. Compare throughput!'};
  }
  return fail('Unknown action.');
}
export function connectionPath(s,from,to){const a=get(s,from),b=get(s,to);return a&&b?pathBetween(s,a,b):null;}
export function audit(s){
  const input=s.nodes.reduce((v,n)=>v+n.input+n.output+(n.job?.qty||0),0);
  const belts=s.edges.reduce((v,e)=>v+e.cargo,0);
  return {loaded:s.loaded,onsite:input+belts,collected:s.collected*CASE,balanced:s.loaded===input+belts+s.collected*CASE};
}
