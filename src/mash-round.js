// Pure, fictional four-zone game mechanics.
export const MASH_BRANCHES=['Mash Technique','Batch Precision','Tool Mastery'];
export const MASH_NODES=[
  {id:'mash_steady',name:'Steady Press',branch:0,lvl:1,desc:'The first press on an untouched zone adds two progress marks.'},
  {id:'mash_cross',name:'Cross Press',branch:0,lvl:3,parent:'mash_steady',desc:'A press on an untouched zone also advances its next neighbour by one mark.'},
  {id:'mash_finish',name:'Light Finish',branch:0,lvl:5,parent:'mash_cross',desc:'A final press stops exactly at the target, even with a stronger tool.'},
  {id:'mash_read',name:'Read the Texture',branch:1,lvl:1,desc:'See the exact progress of all four zones and the quality penalty.'},
  {id:'mash_fold',name:'Fold Back',branch:1,lvl:2,parent:'mash_read',desc:'Tap 3 to correct two excess marks in the selected zone once per batch.'},
  {id:'mash_second',name:'Second Pass',branch:1,lvl:4,parent:'mash_fold',desc:'Make two corrections per batch, rather than one.'},
  {id:'mash_lever',name:'Lever Feel',branch:2,lvl:2,tier:3,desc:'Partly worked zones get a controlled final stroke when using a hand press or higher.'},
  {id:'mash_sweep',name:'Sweep Control',branch:2,lvl:4,tier:4,parent:'mash_lever',desc:'A press advances a neighbouring unfinished zone by one mark on a machine.'},
  {id:'mash_flow',name:'Find the Next Spot',branch:2,lvl:6,tier:4,parent:'mash_sweep',desc:'Completing a zone automatically selects the next unfinished one.'},
].map(Object.freeze);
export const MASH_TIERS=Object.freeze([
  {name:'Wooden Masher',research:null,price:0,marks:1,desc:'Manual four-zone work.'},
  {name:'Reinforced Masher',research:'Reinforced Tools',researchPrice:90,price:180,lvl:1,marks:2,desc:'A stronger hand tool: two marks per press.'},
  {name:'Lever Press',research:'Mechanical Press',researchPrice:220,price:450,lvl:2,need:'mash_steady',marks:2,desc:'A hand-operated press with a larger working head.'},
  {name:'Industrial Mixer',research:'Batch Machinery',researchPrice:500,price:1200,lvl:4,need:'mash_cross',marks:3,desc:'Three marks per stroke; precision skills help avoid excess.'},
  {name:'Auto Mash Unit',research:'Advanced Automation',researchPrice:1300,price:3200,lvl:6,need:'mash_sweep',marks:4,auto:true,desc:'A self-running work cycle after loading and starting it.'},
].map(Object.freeze));
export const MASH_TARGET=4;
export const clampInt=(n,lo,hi,def=lo)=>Number.isInteger(n)?Math.min(hi,Math.max(lo,n)):def;
export const mashHas=(p,id)=>Array.isArray(p?.mashNodes)&&p.mashNodes.includes(id);
export const newMashRound=tier=>({tier,zone:0,fill:[0,0,0,0],excess:[0,0,0,0],corrections:0});
export function normalizeMashRound(r){
  if(!r||!Array.isArray(r.fill)||r.fill.length!==4||!Array.isArray(r.excess)||r.excess.length!==4)return null;
  return {tier:clampInt(r.tier,1,4,1),zone:clampInt(r.zone,0,3),fill:r.fill.map(n=>clampInt(n,0,MASH_TARGET)),excess:r.excess.map(n=>clampInt(n,0,4)),corrections:clampInt(r.corrections,0,2)};
}
export const mashComplete=r=>!!r&&r.fill.every(n=>n>=MASH_TARGET);
export function mashStroke(r,p){
  if(!r||mashComplete(r))return false;
  const z=r.zone,old=r.fill[z],tier=r.tier;
  let marks=MASH_TIERS[tier-1]?.marks||1;
  if(old===0&&mashHas(p,'mash_steady'))marks=Math.max(marks,2);
  if(old<MASH_TARGET&&(mashHas(p,'mash_finish')||(tier>=3&&old>0&&mashHas(p,'mash_lever'))))marks=Math.min(marks,MASH_TARGET-old);
  const extra=Math.max(0,old+marks-MASH_TARGET);
  r.fill[z]=Math.min(MASH_TARGET,old+marks);
  r.excess[z]=Math.min(4,r.excess[z]+extra);
  if((old===0&&mashHas(p,'mash_cross'))||(tier>=4&&mashHas(p,'mash_sweep'))){
    const next=(z+1)%4;r.fill[next]=Math.min(MASH_TARGET,r.fill[next]+1);
  }
  if(tier>=4&&mashHas(p,'mash_flow')&&r.fill[z]>=MASH_TARGET){
    for(let i=1;i<4;i++){const j=(z+i)%4;if(r.fill[j]<MASH_TARGET){r.zone=j;break;}}
  }
  return true;
}
export function mashSelect(r,d){if(!r||![-1,1].includes(d))return false;r.zone=(r.zone+d+4)%4;return true;}
export function mashCorrect(r,p){
  if(!r||!mashHas(p,'mash_fold')||r.corrections>=(mashHas(p,'mash_second')?2:1)||r.excess[r.zone]===0)return false;
  r.excess[r.zone]=Math.max(0,r.excess[r.zone]-2);r.corrections++;return true;
}
export const mashPenalty=r=>r?Math.min(.4,r.excess.reduce((a,b)=>a+b,0)*.025):0;
