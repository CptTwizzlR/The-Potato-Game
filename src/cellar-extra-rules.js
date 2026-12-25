import {skillProgress,skillWallet} from './skill-progression.js';
import {EXTRA_CONFIG,extraHas} from './cellar-extra-round.js';
export * from './cellar-extra-round.js';
const fresh=()=>({tier:1,done:[],research:null,order:null,bestLevel:0,learned:[]});
export const extraDefaults=()=>Object.fromEntries(Object.values(EXTRA_CONFIG).map(d=>[d.key,fresh()]));
export const extraFactory=(g,d)=>g.cellarExtras?.[d.key]||fresh();
export const extraLevel=(d,p)=>skillProgress(d.key,p).lvl;
export function normalizeExtraFactories(g){
 const out=extraDefaults();
 for(const d of Object.values(EXTRA_CONFIG)){
  const r=g.cellarExtras?.[d.key]||{},tier=Number.isInteger(r.tier)?Math.max(1,Math.min(5,r.tier)):1;
  const done=[...new Set((Array.isArray(r.done)?r.done:[]).filter(n=>Number.isInteger(n)&&n>=2&&n<=5))];
  for(let n=2;n<=tier;n++)if(!done.includes(n))done.push(n);
  const research=r.research,order=r.order;
  out[d.key]={tier,done:done.sort((a,b)=>a-b),
   research:research?.tier===tier+1&&tier<5&&!done.includes(research.tier)&&Number.isFinite(research.until)?{tier:research.tier,until:research.until}:null,
   order:order?.tier===tier+1&&done.includes(order.tier)&&Number.isFinite(order.until)?{tier:order.tier,until:order.until}:null,
   bestLevel:Math.max(Number.isInteger(r.bestLevel)?Math.max(0,Math.min(20,r.bestLevel)):0,...Object.values(g.players||{}).map(p=>extraLevel(d,p))),
   learned:[...new Set([...(Array.isArray(r.learned)?r.learned:[]),...Object.values(g.players||{}).flatMap(p=>p[d.key+'Nodes']||[])].filter(id=>d.nodes.some(n=>n.id===id)))]};
 }
 return out;
}
export function normalizeExtraPlayer(p){
 for(const d of Object.values(EXTRA_CONFIG)){
  const k=d.key+'Nodes';
  if(p[k])p[k]=[...new Set((Array.isArray(p[k])?p[k]:[]).filter(id=>d.nodes.some(n=>n.id===id)))];
  if(p.xp&&(!Number.isFinite(p.xp[d.key])||p.xp[d.key]<0))delete p.xp[d.key];
 }
}
export const extraOwn=(d,p,id)=>Array.isArray(p?.[d.key+'Nodes'])&&p[d.key+'Nodes'].includes(id);
export const extraSkillVisible=(d,n,p,g)=>extraOwn(d,p,n.id)||((!n.tier||extraFactory(g,d).tier>=n.tier)&&(!n.parent||extraOwn(d,p,n.parent)));
export function extraSkillBlock(d,n,p,g){
 if(!n||!p)return 'Unavailable';
 if(extraOwn(d,p,n.id))return 'Learned';
 if(!extraSkillVisible(d,n,p,g))return 'Requires earlier technique or equipment';
 if(extraLevel(d,p)<n.lvl)return d.name+' level '+n.lvl;
 if(skillWallet(p)<1)return 'Need 1 skill point';
 return '';
}
export function extraResearchBlock(g,d,tier){
 const f=extraFactory(g,d),t=d.tiers[tier-1];
 if(!t||tier<2)return 'Unavailable';
 if(f.done.includes(tier))return 'Researched';
 if(f.research)return f.research.tier===tier?'Researching':'Another project is running';
 if(tier!==f.tier+1)return 'Install the previous equipment';
 if(f.bestLevel<t.lvl)return d.name+' level '+t.lvl;
 if(t.need&&!f.learned.includes(t.need))return 'Learn '+d.nodes.find(n=>n.id===t.need).name;
 if(g.money<t.researchPrice)return 'Need $'+t.researchPrice;
 return '';
}
export function extraOrderBlock(g,d,tier){
 const f=extraFactory(g,d),t=d.tiers[tier-1];
 if(!t||tier<=1)return 'Unavailable';
 if(tier<=f.tier)return 'Installed';
 if(f.order)return f.order.tier===tier?'Ordered':'Another item is on order';
 if(tier!==f.tier+1)return 'Install the previous equipment';
 if(!f.done.includes(tier))return 'Research required';
 if(g.money<t.price)return 'Need $'+t.price;
 return '';
}
export const extraCapacity=(g,d)=>d.tiers[extraFactory(g,d).tier-1].capacity;
