// Abstract four-zone timing/coverage minigame. Values are game units, not a production recipe.
import {skillProgress, skillWallet} from './skill-progression.js';
import {MASH_NODES,MASH_TIERS,clampInt,mashHas} from './mash-round.js';
export * from './mash-round.js';
export const mashDefault=()=>({tier:1,done:[],research:null,order:null,bestLevel:0,learned:[]});
export function normalizeMashFactory(g){
  const r=g.mashFactory||{},tier=clampInt(r.tier,1,5,1);
  const done=[...new Set((Array.isArray(r.done)?r.done:[]).filter(n=>Number.isInteger(n)&&n>=2&&n<=5))];
  for(let n=2;n<=tier;n++)if(!done.includes(n))done.push(n);
  const research=r.research,order=r.order;
  return {tier,done:done.sort((a,b)=>a-b),
    research:research?.tier===tier+1&&tier<5&&!done.includes(research.tier)&&Number.isFinite(research.until)?{tier:research.tier,until:research.until}:null,
    order:order?.tier===tier+1&&done.includes(order.tier)&&Number.isFinite(order.until)?{tier:order.tier,until:order.until}:null,
    bestLevel:Math.max(clampInt(r.bestLevel,0,20),0,...Object.values(g.players||{}).map(p=>mashLevel(p))),
    learned:[...new Set([...(Array.isArray(r.learned)?r.learned:[]),...Object.values(g.players||{}).flatMap(p=>p.mashNodes||[])].filter(id=>MASH_NODES.some(n=>n.id===id)))]};
}
export const mashFactory=g=>g.mashFactory||mashDefault();
export const mashLevel=p=>skillProgress('mash',p).lvl;
export function mashSkillVisible(n,p,g){
  return mashHas(p,n.id)||((!n.tier||mashFactory(g).tier>=n.tier)&&(!n.parent||mashHas(p,n.parent)));
}
export function mashSkillBlock(n,p,g){
  if(!n||!p)return 'Unavailable';
  if(mashHas(p,n.id))return 'Learned';
  if(!mashSkillVisible(n,p,g))return 'Requires earlier technique or equipment';
  if(mashLevel(p)<n.lvl)return 'Cook & Mash level '+n.lvl;
  if(skillWallet(p)<1)return 'Need 1 skill point';
  return '';
}
export function mashResearchBlock(g,tier){
  const f=mashFactory(g),d=MASH_TIERS[tier-1];
  if(!d||tier<2)return 'Unavailable';
  if(f.done.includes(tier))return 'Researched';
  if(f.research)return f.research.tier===tier?'Researching':'Another project is running';
  if(tier!==f.tier+1)return 'Install the previous equipment';
  if(f.bestLevel<d.lvl)return 'Cook & Mash level '+d.lvl;
  if(d.need&&!f.learned.includes(d.need))return 'Learn '+MASH_NODES.find(n=>n.id===d.need).name;
  if(g.money<d.researchPrice)return 'Need $'+d.researchPrice;
  return '';
}
export function mashOrderBlock(g,tier){
  const f=mashFactory(g),d=MASH_TIERS[tier-1];
  if(!d||tier<=1)return 'Unavailable';
  if(tier<=f.tier)return 'Installed';
  if(f.order)return f.order.tier===tier?'Ordered':'Another item is on order';
  if(tier!==f.tier+1)return 'Install the previous equipment';
  if(!f.done.includes(tier))return 'Research required';
  if(g.money<d.price)return 'Need $'+d.price;
  return '';
}
