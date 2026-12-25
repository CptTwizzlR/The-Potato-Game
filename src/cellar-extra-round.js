// Fictional game challenges. All timing, markers and quantities are invented gameplay values.
const makeNodes=(prefix,branches)=>branches.flatMap((branch,b)=>branch.map((n,row)=>({id:prefix+'_'+n[0],name:n[1],desc:n[2],branch:b,lvl:n[3],...(row?{parent:prefix+'_'+branch[row-1][0]}:{}),...(n[4]?{tier:n[4]}:{})})));
const tiers=(names,projects,prices,needs)=>names.map((name,i)=>({name,capacity:[1,1,2,2,3][i],research:projects[i],price:prices[i],researchPrice:Math.round(prices[i]*.42),lvl:[0,1,2,4,6][i],need:needs[i],auto:i===4,desc:i===4?'Automated work cycle; handles three batches together.':i>=2?'Load up to two batches before starting.':i===1?'Improved feedback and a more forgiving interaction.':'Manual station; one batch.'}));
const config=(idx,key,name,branches,nodes,ts,labels)=>Object.freeze({idx,key,name,branches,nodes:makeNodes(key,nodes),tiers:ts,labels});
export const EXTRA_CONFIG={
  2:config(2,'ferment','Fermentation Vat',['Inspection','Timing','Machine Mastery'],[
    [['read','Read the Status','Show exact game progress and remaining time.',1],['spot','Spot Check','Wider inspection windows around the three status checkpoints.',3],['review','Final Review','A final review records one missed check when you finish.',5]],
    [['early','Early Look','The first checkpoint can be inspected earlier.',1],['revisit','Revisit','Press 3 to recover one previously missed checkpoint.',2],['second','Follow-up Check','Recover two missed checkpoints per batch.',4]],
    [['panel','Panel Sense','Wider inspection windows when using upgraded machinery.',2,3],['batch','Batch Check','An inspection near another checkpoint can mark it too.',4,4],['smart','Smart Review','With industrial equipment, recover one more missed checkpoint at completion.',6,4]]
  ],tiers(['Wooden Vat','Reinforced Vat','Twin Vat Rack','Industrial Vat','Smart Vat Unit'],[null,'Reinforced Vats','Twin Batch Rack','Industrial Monitoring','Automated Monitoring'],[0,260,650,1600,4200],[null,null,'ferment_read','ferment_spot','ferment_batch']),['First check','Mid check','Final check']),
  3:config(3,'still','Distillation Station',['Precision','Recovery','Machine Mastery'],[
    [['read','Read the Marker','See the exact game marker and target values.',1],['steady','Steady Timing','The target window becomes wider.',3],['edge','Edge Control','Give a near miss a narrow second margin.',5]],
    [['sense','Fault Sense','See which completed cues missed their targets.',1],['retry','Retry Pulse','Press 3 to retry one missed cue.',2],['double','Second Retry','Retry two missed cues per batch.',4]],
    [['panel','Panel Control','An installed machine gives a wider target window.',2,3],['rhythm','Rhythm Memory','The next cue begins closer to its target after a good hit.',4,4],['assist','Sequence Assist','Two good cues can complete the last one on industrial equipment.',6,4]]
  ],tiers(['Basic Station','Precision Station','Twin Control Unit','Industrial Control Unit','Automatic Station'],[null,'Precision Controls','Dual Control','Industrial Sequence','Automatic Sequence'],[0,320,800,1950,4800],[null,null,'still_read','still_steady','still_rhythm']),['Cue A','Cue B','Cue C']),
  4:config(4,'bottle','Bottling Bench',['Filling','Sealing','Machine Mastery'],[
    [['read','Fill Line','See the exact game fill indicator.',1],['steady','Steady Fill','Wider window for the filling cue.',3],['edge','Clean Pour','Give a near miss on the fill cue a narrow second margin.',5]],
    [['sense','Seal Check','See which finished moments missed the target.',1],['retry','Reseal','Press 3 to retry a missed moment.',2],['double','Firm Seal','Retry two missed moments per batch.',4]],
    [['panel','Holder Alignment','Wider window with an installed holder or machine.',2,3],['rhythm','Pack Rhythm','Pack up to two held finished bottles with one interaction.',4,4],['assist','Next Bottle','Two good cues can complete the final tray placement automatically on industrial equipment.',6,4]]
  ],tiers(['Manual Bottling Bench','Improved Bottle Stand','Dual Bottle Holder','Industrial Bottling Machine','Automatic Bottling Unit'],[null,'Bottle Stand','Dual Bottle Holder','Batch Bottling','Automatic Bottling'],[0,210,520,1350,3600],[null,null,'bottle_read','bottle_steady','bottle_rhythm']),['Fill','Seal','Tray'])
};
export const extraDef=i=>Number.isInteger(i)&&i>=2&&i<=4?EXTRA_CONFIG[i]:null;
export const extraHas=(p,d,part)=>Array.isArray(p?.[d.key+'Nodes'])&&p[d.key+'Nodes'].includes(d.key+'_'+part);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const newExtraRound=(d,tier,now)=>({tier,start:now,entries:[null,null,null],retries:0,duration:d.idx===2?[15,15,16,16,12][tier-1]:0});
export function normalizeExtraRound(d,r){
 if(!d||!r||!Number.isFinite(r.start)||!Array.isArray(r.entries)||r.entries.length!==3||!Number.isInteger(r.tier)||r.tier<1||r.tier>4)return null;
 return {tier:r.tier,start:r.start,entries:r.entries.map(x=>x===1?1:x===0?0:null),retries:clamp(Number.isInteger(r.retries)?r.retries:0,0,2),duration:d.idx===2?[15,15,16,16,12][r.tier-1]:0};
}
const markMissing=(r,i)=>{if(i>=0&&i<3&&r.entries[i]!==1){r.entries[i]=1;return true;}return false;};
const checkpoints=[.25,.5,.75];
export const fermentationProgress=(r,now)=>clamp((now-r.start)/r.duration,0,1);
export function fermentationCheck(r,p,d,now){
 const progress=fermentationProgress(r,now);
 if(progress>=1)return false;
 const width=.10+(extraHas(p,d,'spot')?.055:0)+(r.tier>=2?.025:0)+(r.tier>=3&&extraHas(p,d,'panel')?.04:0);
 let near=-1,dist=Infinity;
 for(let i=0;i<3;i++){const dx=Math.abs(progress-checkpoints[i]);if(r.entries[i]!==1&&dx<=width&&(dx<dist)){near=i;dist=dx;}}
 if(near<0&&extraHas(p,d,'early')&&progress>=.07&&progress<.25&&r.entries[0]!==1)near=0;
 if(near<0)return false;
 r.entries[near]=1;
 if(r.tier>=4&&extraHas(p,d,'batch'))for(let i=0;i<3;i++)if(i!==near&&Math.abs(progress-checkpoints[i])<=width+.10)markMissing(r,i);
 return true;
}
export function fermentationFinish(r,p,d,now){
 if(fermentationProgress(r,now)<1)return false;
 if(extraHas(p,d,'review'))markMissing(r,r.entries.findIndex(x=>x!==1));
 if(r.tier>=4&&extraHas(p,d,'smart'))markMissing(r,r.entries.findIndex(x=>x!==1));
 return true;
}
export const nextCue=r=>r.entries.findIndex(x=>x===null);
const centers={3:[.32,.63,.47],4:[.66,.48,.35]};
export function cueView(d,r,p,now){
 const cue=nextCue(r),center=centers[d.idx]?.[cue]??.5;
 const cycle=2.8;
 const marker=((Math.max(0,now-r.start)%cycle)/cycle);
 let width=.105+(r.tier>=2?.025:0);
 if(extraHas(p,d,'steady')&&(d.idx===3||cue===0))width+=.065;
 if(r.tier>=3&&extraHas(p,d,'panel'))width+=.045;
 return {cue,center,marker,width,cycle};
}
export function cueTap(d,r,p,now){
 const v=cueView(d,r,p,now);if(v.cue<0)return false;
 const grace=extraHas(p,d,'edge')&&(d.idx===3||v.cue===0)?.035:0;
 const good=Math.abs(v.marker-v.center)<=v.width+grace;
 r.entries[v.cue]=good?1:0;
 r.start=now-(good&&d.idx===3&&r.tier>=4&&extraHas(p,d,'rhythm')?.5:0);
 if(r.tier>=4&&extraHas(p,d,'assist')&&r.entries[0]===1&&r.entries[1]===1&&r.entries[2]===null)r.entries[2]=1;
 return true;
}
export function extraCorrect(d,r,p,now){
 if(d.idx===2){
  if(!extraHas(p,d,'revisit')||r.retries>=(extraHas(p,d,'second')?2:1))return false;
  const progress=fermentationProgress(r,now),i=r.entries.findIndex((v,i)=>v!==1&&progress>=checkpoints[i]);
  if(!markMissing(r,i))return false;r.retries++;return true;
 }
 if(!extraHas(p,d,'retry')||r.retries>=(extraHas(p,d,'double')?2:1))return false;
 const i=r.entries.findIndex(x=>x===0);if(i<0)return false;
 r.entries[i]=null;r.retries++;r.start=now;return true;
}
export const extraPenalty=(d,r)=>r?Math.min(.4,r.entries.filter(x=>x!==1).length*(d.idx===2?.025:.055)):0;
export const isCellarBottle=it=>!!it&&it.cellarStep===5&&it.rid==='vodka'&&it.st===5&&Number.isFinite(it.q)&&it.q>=0&&it.q<=2;
export const CELLAR_CARTON_SIZE=4;
export const emptyCellarPacking=()=>({partial:[],cartons:[],serial:0});
export function normalizeCellarPacking(p){
 const partial=Array.isArray(p?.partial)?p.partial.filter(isCellarBottle).slice(0,CELLAR_CARTON_SIZE-1):[];
 const cartons=Array.isArray(p?.cartons)?p.cartons.filter(c=>Number.isSafeInteger(c.serial)&&c.n===CELLAR_CARTON_SIZE&&Number.isFinite(c.q)&&c.q>=0&&c.q<=2):[];
 return {partial,cartons,serial:Math.max(Number.isSafeInteger(p?.serial)?p.serial:0,0,...cartons.map(c=>c.serial))};
}
export function packCellarBottle(pack,it){
 if(!isCellarBottle(it)||pack.partial.length>=CELLAR_CARTON_SIZE)return false;
 pack.partial.push(it);
 if(pack.partial.length===CELLAR_CARTON_SIZE){
   const q=pack.partial.reduce((n,b)=>n+b.q,0)/CELLAR_CARTON_SIZE;
   pack.cartons.push({serial:++pack.serial,n:CELLAR_CARTON_SIZE,q});pack.partial=[];
 }
 return true;
}
