import {FARM_GEAR} from './farming-rules.js';
import { savedSeasoningBlend, validBlendRatio } from './seasoning-rules.js';
import { labTarget } from './seasoning-lab.js';
// Endast handlingar som redan fungerar från värdens kontorsdator i multiplayer.
import { BACKPACKS, BAGS, CARRY, CUTS, FLOORING, FLAVORS, FRIES, PARTS, POTATO_PACKS, SHED_DEED, VARIETIES } from './config.js';

import { officeDistance } from './office-space.js';

const owns=(book,id)=>typeof id==='string' && Object.hasOwn(book,id);
const index=(n,length,start=0)=>Number.isInteger(n) && n>=start && n<length;
const station=k=>index(k,6) ? {k} : null;
const line0=(a,x)=>a.line===0 ? {line:0,...x} : null;
const key=(id)=>typeof id==='string' && /^[a-z0-9_]{1,48}$/i.test(id);
const plain=['buyField','expandField','buyFarmLand','buyFieldShelter','newsSub','startShedDeed','varieties'];
const plans={variety:VARIETIES,cut:CUTS,fry:FRIES,bag:BAGS};
export const coopOfficeActions=new Set([...plain,'buyPotatoes','pickParcels','buyCarry','buyPack','buySurf',
  'buyStarterTool','buyTool','fixTool','buySupply','buyPart','buyFarmMachine','startResearch','buyFloor','payShedDeed',
  'plan','recipe','crateMode','buySeeds','fieldVar','testRecipe','seasoningLabTest','seasoningLabSave','acceptOffer','deliverDeal','counterOffer']);

// En kort version av den gemensamma orderbild gästen klickade på.
// Samma saldo eller paket får aldrig spenderas två gånger via en gammal vy.
export const officeVersion=g=>[
  Math.round(g.money*100),g.orders.length,g.orders.filter(o=>o.arrived).length,
  g.research?.active?.id||'',g.shedDeed?.remaining??null,
  JSON.stringify([savedSeasoningBlend(g)?.ratio??null,g.stock?.spice?.[10]||0,g.stock?.spice?.[11]||0]),
  JSON.stringify([g.lines[0]?.recipe,g.lines[0]?.plan,g.lines[0]?.crateMode,g.field?.v,g.field?.plots?.length,!!g.field?.land,!!g.field?.shelter,...Object.keys(FARM_GEAR).map(k=>!!g.field?.[k])]),
];
const sellingTypes=new Set(['acceptOffer','deliverDeal','counterOffer']);
export const sellingOfficeAction=t=>sellingTypes.has(t);
export const sellingOfficeVersion=(g,id)=>JSON.stringify([
  g.offers.find(o=>o.id===id)||null,g.deals.find(o=>o.id===id)||null,
  g.cartons[g.deals.find(o=>o.id===id)?.rid]||null,g.deals.length]);
export const validOfficeVersion=(actual,expected)=>Array.isArray(actual) &&
  actual.length===expected.length && expected.every((v,i)=>actual[i]===v);

// Samma riktning mot datorn som det ordinarie spelkontrollen.
export const labAction=t=>t==='seasoningLabTest'||t==='seasoningLabSave';
export const labVersion=g=>[
  savedSeasoningBlend(g)?.ratio??null,
  ...FLAVORS.flatMap((f,i)=>f.ingredient?[g.stock?.spice?.[i]||0]:[]),
];
export const labReach=p=>!!labTarget&&Math.hypot(p.x-labTarget.sx,p.z-labTarget.sz)<=2.35;
export function officeReach(p){
  return officeDistance(p)<=2.35;
}
// Namn från testköket renderas som speltext hos alla i fabriken.
export const safeRecipeName=name=>typeof name==='string'
  ? name.trim().slice(0,28).replace(/[^\p{L}\p{M}\p{N} .,'’!-]/gu,'').trim()
  : '';
export function officeArgs(type,a={}){
  if(!a||!coopOfficeActions.has(type))return null;
  switch(type){
    case 'acceptOffer': case 'deliverDeal': case 'counterOffer': return Number.isSafeInteger(a.id)&&a.id>=0?{id:a.id}:null;
    case 'seasoningLabTest': case 'seasoningLabSave': return validBlendRatio(a.ratio)==null?null:{ratio:a.ratio};
    case 'buyPotatoes': return index(a.i,POTATO_PACKS.length)&&owns(VARIETIES,a.variety)?{i:a.i,variety:a.variety}:null;
    case 'buyCarry': return index(a.lv,CARRY.length,1)?{lv:a.lv}:null;
    case 'buyPack': return index(a.lv,BACKPACKS.length,1)?{lv:a.lv}:null;
    case 'buyFloor': return index(a.lv,FLOORING.length,1)?{lv:a.lv}:null;
    case 'buySupply':
      if(a.item==='oil'||a.item==='filter')return {item:a.item,f:0};
      return a.item==='spice'&&index(a.f,FLAVORS.length)&&!FLAVORS[a.f].none?{item:a.item,f:a.f}:null;
    case 'buyFarmMachine': return owns(FARM_GEAR,a.m)?{m:a.m}:null;
    case 'buyPart': return owns(PARTS,a.part)?{part:a.part}:null;
    case 'buySurf': return station(a.k)&&['in','out'].includes(a.side)?{k:a.k,side:a.side}:null;
    case 'buyStarterTool': case 'buyTool': case 'fixTool': return station(a.k);
    case 'startResearch': return key(a.id)?{id:a.id}:null;
    case 'payShedDeed':
      return a.full===true?{full:true}:SHED_DEED.payments.includes(a.amount)?{amount:a.amount,full:false}:null;
    case 'crateMode': return ['shop','pack'].includes(a.mode)?line0(a,{mode:a.mode}):null;
    case 'recipe': return key(a.id)?line0(a,{id:a.id}):null;
    case 'testRecipe': {
      const r=a.r;
      if(!r||!index(r.flavor,FLAVORS.length)||!Object.entries(plans).every(([k,book])=>owns(book,r[k])))return null;
      const {variety,cut,fry,flavor,bag}=r;
      return {r:{variety,cut,fry,flavor,bag},name:safeRecipeName(a.name)};
    }
    case 'plan': {
      const v=a.k==='flavor'&&typeof a.v==='string'&&/^\d{1,2}$/.test(a.v)?+a.v:a.v;
      if(a.k==='flavor'? !index(v,FLAVORS.length):!(owns(plans,a.k)&&owns(plans[a.k],v)))return null;
      return line0(a,{k:a.k,v});
    }
    case 'buySeeds': case 'fieldVar': return owns(VARIETIES,a.v)?{v:a.v}:null;
    default: return {};
  }
}
