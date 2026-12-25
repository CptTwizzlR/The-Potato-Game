// Abstract three-dial timing/coverage minigame. Values are game units, not a production recipe.
import {skillProgress, skillWallet} from './skill-progression.js';
import {CONVERT_NODES,CONVERT_TIERS,clampInt,convertHas} from './convert-round.js';
export * from './convert-round.js';
export const convertDefault=()=>({tier:1,done:[],research:null,order:null,bestLevel:0,learned:[]});
export function normalizeConvertFactory(g){
  const r=g.convertFactory||{},tier=clampInt(r.tier,1,5,1);
  const done=[...new Set((Array.isArray(r.done)?r.done:[]).filter(n=>Number.isInteger(n)&&n>=2&&n<=5))];
  for(let n=2;n<=tier;n++)if(!done.includes(n))done.push(n);
  const research=r.research,order=r.order;
  return {tier,done:done.sort((a,b)=>a-b),
    research:research?.tier===tier+1&&tier<5&&!done.includes(research.tier)&&Number.isFinite(research.until)?{tier:research.tier,until:research.until}:null,
    order:order?.tier===tier+1&&done.includes(order.tier)&&Number.isFinite(order.until)?{tier:order.tier,until:order.until}:null,
    bestLevel:Math.max(clampInt(r.bestLevel,0,20),0,...Object.values(g.players||{}).map(p=>convertLevel(p))),
    learned:[...new Set([...(Array.isArray(r.learned)?r.learned:[]),...Object.values(g.players||{}).flatMap(p=>p.convertNodes||[])].filter(id=>CONVERT_NODES.some(n=>n.id===id)))]};
}
export const convertFactory=g=>g.convertFactory||convertDefault();
export const convertLevel=p=>skillProgress('convert',p).lvl;
export function convertSkillVisible(n,p,g){
  return convertHas(p,n.id)||((!n.tier||convertFactory(g).tier>=n.tier)&&(!n.parent||convertHas(p,n.parent)));
}
export function convertSkillBlock(n,p,g){
  if(!n||!p)return 'Unavailable';
  if(convertHas(p,n.id))return 'Learned';
  if(!convertSkillVisible(n,p,g))return 'Requires earlier technique or equipment';
  if(convertLevel(p)<n.lvl)return 'Conversion Tank level '+n.lvl;
  if(skillWallet(p)<1)return 'Need 1 skill point';
  return '';
}
export function convertResearchBlock(g,tier){
  const f=convertFactory(g),d=CONVERT_TIERS[tier-1];
  if(!d||tier<2)return 'Unavailable';
  if(f.done.includes(tier))return 'Researched';
  if(f.research)return f.research.tier===tier?'Researching':'Another project is running';
  if(tier!==f.tier+1)return 'Install the previous equipment';
  if(f.bestLevel<d.lvl)return 'Conversion Tank level '+d.lvl;
  if(d.need&&!f.learned.includes(d.need))return 'Learn '+CONVERT_NODES.find(n=>n.id===d.need).name;
  if(g.money<d.researchPrice)return 'Need $'+d.researchPrice;
  return '';
}
export function convertOrderBlock(g,tier){
  const f=convertFactory(g),d=CONVERT_TIERS[tier-1];
  if(!d||tier<=1)return 'Unavailable';
  if(tier<=f.tier)return 'Installed';
  if(f.order)return f.order.tier===tier?'Ordered':'Another item is on order';
  if(tier!==f.tier+1)return 'Install the previous equipment';
  if(!f.done.includes(tier))return 'Research required';
  if(g.money<d.price)return 'Need $'+d.price;
  return '';
}
