// Fictional game orders: only saved cellar-carton inventory and game-clock events.
// All quantities, prices and timings are prototype gameplay balance values.
import {CELLAR_CARTON_SIZE} from './cellar-extra-round.js';
export const CELLAR_ORDER_RULES=Object.freeze({firstDelay:16,betweenOrders:38,visitDelay:22,approach:12,depart:11,maxHistory:30});
export const emptyCellarSales=()=>({version:1,nextId:1,nextAt:null,active:null,visit:null,history:[],totalCartons:0,totalCash:0});
const int=(n,a,b,def=a)=>Number.isSafeInteger(n)?Math.min(b,Math.max(a,n)):def;
const validCarton=c=>!!c&&Number.isSafeInteger(c.serial)&&c.serial>0&&c.n===CELLAR_CARTON_SIZE&&Number.isFinite(c.q)&&c.q>=0&&c.q<=2;
// Independent process-quality scale for cellar items, not the public shop's quality score.
export const cellarCartonQuality=c=>Math.max(1,Math.min(100,Math.round((Number(c?.q)-.75)/.35*100)||1));
export function makeCellarOrder(id,now){
  const n=[1,2,1,3][(id-1)%4],quality=[15,20,25,30][(id-1)%4];
  return {id,n,quality,pay:n*(220+quality*2),phase:'offered',offeredAt:now,staged:[]};
}
const validOrder=o=>{
 if(!o||!Number.isSafeInteger(o.id)||o.id<1||!['offered','accepted','staged'].includes(o.phase)||!Number.isFinite(o.offeredAt))return null;
 const template=makeCellarOrder(o.id,o.offeredAt);
 const seen=new Set(),staged=(Array.isArray(o.staged)?o.staged:[]).filter(c=>validCarton(c)&&cellarCartonQuality(c)>=template.quality&&!seen.has(c.serial)&&seen.add(c.serial)).slice(0,template.n);
 const phase=o.phase==='offered'?'offered':staged.length===template.n?'staged':'accepted';
 return {...template,phase,staged,...(Number.isFinite(o.acceptedAt)?{acceptedAt:o.acceptedAt}:{})};
};
export function normalizeCellarSales(value,pack){
 const s=emptyCellarSales(),old=value||{};
 s.history=(Array.isArray(old.history)?old.history:[]).filter(h=>h&&Number.isSafeInteger(h.id)&&h.id>0&&Number.isSafeInteger(h.n)&&h.n>0&&h.n<=3&&Number.isSafeInteger(h.pay)&&h.pay>=0&&Number.isFinite(h.at)).slice(-CELLAR_ORDER_RULES.maxHistory);
 const ids=new Set();s.history=s.history.filter(h=>!ids.has(h.id)&&ids.add(h.id)).map(h=>({id:h.id,n:h.n,pay:h.pay,at:h.at}));
 s.totalCartons=Math.max(int(old.totalCartons,0,1e9),s.history.reduce((a,h)=>a+h.n,0));
 s.totalCash=Math.max(int(old.totalCash,0,1e12),s.history.reduce((a,h)=>a+h.pay,0));
 s.active=validOrder(old.active);
 if(s.active&&ids.has(s.active.id))s.active=null;
 s.nextId=Math.max(int(old.nextId,1,1e9,1),1,...s.history.map(h=>h.id+1),s.active?s.active.id+1:1);
 s.nextAt=Number.isFinite(old.nextAt)?old.nextAt:null;
 const v=old.visit;
 if(v&&Number.isSafeInteger(v.orderId)&&Number.isFinite(v.start)&&Number.isFinite(v.arrive)&&Number.isFinite(v.end)&&v.arrive>=v.start&&v.end>=v.arrive&&(s.active?.id===v.orderId||ids.has(v.orderId)||v.handled===true)){
  s.visit={orderId:v.orderId,start:v.start,arrive:v.arrive,end:v.end,handled:v.handled===true||ids.has(v.orderId),collected:v.collected===true||ids.has(v.orderId)};
 }
 if(pack){
  const reserved=new Set(s.active?.staged?.map(c=>c.serial)||[]);
  const stock=Array.isArray(pack.cartons)?pack.cartons:[],seen=new Set();
  pack.cartons=stock.filter(c=>validCarton(c)&&!reserved.has(c.serial)&&!seen.has(c.serial)&&seen.add(c.serial));
  // Restore valid reservations if the order record could not be retained.
  if(!ids.has(old.active?.id)){
   for(const c of (Array.isArray(old.active?.staged)?old.active.staged:[]))if(validCarton(c)&&!reserved.has(c.serial)&&!seen.has(c.serial)){pack.cartons.push(c);seen.add(c.serial);}
  }
  pack.serial=Math.max(int(pack.serial,0,1e12),0,...pack.cartons.map(c=>c.serial),...Array.from(reserved));
 }
 return s;
}
export function eligibleCellarCartons(pack,o){
 const seen=new Set();return (pack?.cartons||[]).filter(c=>validCarton(c)&&cellarCartonQuality(c)>=o.quality&&!seen.has(c.serial)&&seen.add(c.serial))
   .sort((a,b)=>a.q-b.q||a.serial-b.serial);
}
export const stageRemaining=o=>Math.max(0,o.n-(o.staged?.length||0));
export function acceptCellarOrder(s,id,now){
 const o=s?.active;if(!o||o.id!==id||o.phase!=='offered')return false;
 o.phase='accepted';o.acceptedAt=now;s.visit=makePickupVisit(o.id,now);return true;
}
export function stageCellarOrder(s,pack,id){
 const o=s?.active;if(!o||o.id!==id||o.phase!=='accepted')return false;
 const have=eligibleCellarCartons(pack,o),need=stageRemaining(o);
 if(have.length<need)return false;
 const chosen=have.slice(0,need),ids=new Set(chosen.map(c=>c.serial));
 pack.cartons=pack.cartons.filter(c=>!ids.has(c.serial));
 o.staged=[...(o.staged||[]),...chosen];o.phase='staged';return true;
}
export function makePickupVisit(orderId,now){
 const start=now+CELLAR_ORDER_RULES.visitDelay+(orderId%3)*5;
 return {orderId,start,arrive:start+CELLAR_ORDER_RULES.approach,end:start+CELLAR_ORDER_RULES.approach+CELLAR_ORDER_RULES.depart,handled:false,collected:false};
}
export function cellarSalesDue(s,time){
 if(!s)return true;
 if(s.visit)return !s.visit.handled&&time>=s.visit.arrive||s.visit.handled&&time>=s.visit.end;
 if(s.active)return s.active.phase!=='offered';
 return s.nextAt===null||time>=s.nextAt;
}
// Only the world's authoritative tick calls this, and the returned payout is
// applied synchronously with the save. A visit with no ready order pays zero.
export function tickCellarSales(s,time){
 const r={changed:false,payout:0,notice:''};
 if(!s||!Number.isFinite(time))return r;
 if(s.visit){
  const v=s.visit;
  if(!v.handled&&time>=v.arrive){
   v.handled=true;r.changed=true;
   const o=s.active;
   if(o?.id===v.orderId&&o.phase==='staged'&&o.staged.length===o.n&&!s.history.some(h=>h.id===o.id)){
    v.collected=true;r.payout=o.pay;
    s.history.push({id:o.id,n:o.n,pay:o.pay,at:time});s.history=s.history.slice(-CELLAR_ORDER_RULES.maxHistory);
    s.totalCartons+=o.n;s.totalCash+=o.pay;s.active=null;s.nextAt=Math.max(time,v.end)+CELLAR_ORDER_RULES.betweenOrders;
    r.notice='Order collected. Payment received.';
   }else r.notice='Collection visit missed. The order remains open.';
  }
  if(v.handled&&time>=v.end){
   s.visit=null;r.changed=true;
   if(s.active&&s.active.phase!=='offered')s.visit=makePickupVisit(s.active.id,time);
  }
  return r;
 }
 if(s.active){
  if(s.active.phase!=='offered'){s.visit=makePickupVisit(s.active.id,time);r.changed=true;}
  return r;
 }
 if(s.nextAt===null){s.nextAt=time+CELLAR_ORDER_RULES.firstDelay;r.changed=true;return r;}
 if(time>=s.nextAt){s.active=makeCellarOrder(s.nextId++,time);s.nextAt=null;r.changed=true;r.notice='New message on the Backroom Computer.';}
 return r;
}
export const pickupPhase=(v,time)=>!v||time<v.start||time>=v.end?'away':time<v.arrive?'arriving':'leaving';
