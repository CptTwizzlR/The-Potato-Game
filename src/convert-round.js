// Abstract three-dial matching game. Indices, marks and targets are invented game units.
export const CONVERT_BRANCHES=['Precision','Recovery','Machine Mastery'];
export const CONVERT_NODES=[
 {id:'convert_read',name:'Read the Dial',branch:0,lvl:1,desc:'Show exact symbols and the current quality penalty.'},
 {id:'convert_touch',name:'Fine Touch',branch:0,lvl:3,parent:'convert_read',desc:'A press one mark from its target stops at the target.'},
 {id:'convert_lock',name:'Hold Center',branch:0,lvl:5,parent:'convert_touch',desc:'A press on a matched dial leaves it matched and selects the next incomplete dial.'},
 {id:'convert_back',name:'Backstep',branch:1,lvl:1,desc:'Tap 3 to move the selected dial back one mark once per batch.'},
 {id:'convert_clear',name:'Clear Fault',branch:1,lvl:2,parent:'convert_back',desc:'When correcting a dial, also clear one fault from that dial.'},
 {id:'convert_retry',name:'Second Chance',branch:1,lvl:4,parent:'convert_clear',desc:'Two corrections per batch rather than one.'},
 {id:'convert_gear',name:'Gear Feel',branch:2,lvl:2,tier:3,desc:'Two marks away from the target? A controlled machine press moves exactly two.'},
 {id:'convert_next',name:'Next Dial',branch:2,lvl:4,tier:4,parent:'convert_gear',desc:'Matching a dial automatically selects the next incomplete dial.'},
 {id:'convert_twin',name:'Twin Balance',branch:2,lvl:6,tier:4,parent:'convert_next',desc:'A successful machine press also advances a neighbouring unfinished dial by one mark.'},
].map(Object.freeze);
export const CONVERT_TIERS=[
 {name:'Basic Control Tank',research:null,price:0,marks:1,desc:'Match three dials by hand.'},
 {name:'Precision Dial Tank',research:'Improved Controls',researchPrice:110,price:230,lvl:1,marks:2,desc:'Two marks per press.'},
 {name:'Mechanical Control Unit',research:'Mechanical Controls',researchPrice:270,price:580,lvl:2,need:'convert_read',marks:2,desc:'A dedicated mechanical panel, unlocking Machine Mastery.'},
 {name:'Industrial Control Tank',research:'Industrial Controls',researchPrice:650,price:1500,lvl:4,need:'convert_touch',marks:3,desc:'Three marks per press.'},
 {name:'Automated Control Unit',research:'Automated Balancing',researchPrice:1550,price:3900,lvl:6,need:'convert_next',marks:4,auto:true,desc:'Automatic matching after the batch starts.'}
].map(Object.freeze);
export const CONVERT_MARKS=7;
export const clampInt=(n,lo,hi,def=lo)=>Number.isInteger(n)?Math.min(hi,Math.max(lo,n)):def;
export const convertHas=(p,id)=>Array.isArray(p?.convertNodes)&&p.convertNodes.includes(id);
export const newConvertRound=(tier,variant=0)=>{
 const seed=Math.abs(Math.trunc(Number(variant)||0))%7;
 return {tier,zone:0,dials:[0,1,2],targets:[(2+seed)%7,(4+seed)%7,(6+seed)%7],faults:[0,0,0],corrections:0};
};
export function normalizeConvertRound(r){
 if(!r||!['dials','targets','faults'].every(k=>Array.isArray(r[k])&&r[k].length===3))return null;
 return {tier:clampInt(r.tier,1,4,1),zone:clampInt(r.zone,0,2),dials:r.dials.map(n=>clampInt(n,0,6)),targets:r.targets.map(n=>clampInt(n,0,6)),faults:r.faults.map(n=>clampInt(n,0,4)),corrections:clampInt(r.corrections,0,2)};
}
export const convertComplete=r=>!!r&&r.dials.every((n,i)=>n===r.targets[i]);
const nextIncomplete=r=>{for(let i=1;i<=3;i++){const j=(r.zone+i)%3;if(r.dials[j]!==r.targets[j]){r.zone=j;return;}}};
const distance=(r,z)=>(r.targets[z]-r.dials[z]+7)%7;
export function convertTap(r,p){
 if(!r||convertComplete(r))return false;
 const z=r.zone,d=distance(r,z);
 if(!d&&convertHas(p,'convert_lock')){nextIncomplete(r);return true;}
 let marks=CONVERT_TIERS[r.tier-1]?.marks||1;
 if(d===1&&convertHas(p,'convert_touch'))marks=1;
 if(r.tier>=3&&d===2&&convertHas(p,'convert_gear'))marks=2;
 if(marks>d)r.faults[z]=Math.min(4,r.faults[z]+1);
 r.dials[z]=(r.dials[z]+marks)%7;
 if(r.tier>=4&&d===marks&&convertHas(p,'convert_twin')){
   const j=(z+1)%3;if(distance(r,j)>0)r.dials[j]=(r.dials[j]+1)%7;
 }
 if(r.tier>=4&&r.dials[z]===r.targets[z]&&convertHas(p,'convert_next'))nextIncomplete(r);
 return true;
}
export function convertSelect(r,d){if(!r||![-1,1].includes(d))return false;r.zone=(r.zone+d+3)%3;return true;}
export function convertCorrect(r,p){
 if(!r||!convertHas(p,'convert_back')||r.corrections>=(convertHas(p,'convert_retry')?2:1))return false;
 const z=r.zone;r.dials[z]=(r.dials[z]+6)%7;
 if(convertHas(p,'convert_clear'))r.faults[z]=Math.max(0,r.faults[z]-1);
 r.corrections++;return true;
}
export const convertPenalty=r=>r?Math.min(.4,r.faults.reduce((a,b)=>a+b,0)*.035):0;
