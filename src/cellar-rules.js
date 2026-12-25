import {extraDef,normalizeExtraRound} from './cellar-extra-round.js';
import {normalizeConvertRound} from './convert-round.js';
import {normalizeMashRound} from './mash-round.js';
// Abstrakt spelproduktion, inte verkliga tillverkningsinstruktioner.
// Varje station äger en enda vara i IN, WORK eller OUT. Samma vara går vidare.
import { bunkerContains } from './rumour-rules.js';
export const CELLAR_STATIONS=Object.freeze([
  {name:'Cook & Mash',x:75.0,z:1.55,yaw:Math.PI/2,seconds:4},
  {name:'Conversion Tank',x:75.0,z:-.65,yaw:Math.PI/2,seconds:6},
  {name:'Fermentation Vat',x:77.4,z:-2.75,yaw:0,seconds:12},
  {name:'Distillation Station',x:80.25,z:-2.75,yaw:0,seconds:7},
  {name:'Bottling Bench',x:83.1,z:-2.75,yaw:0,seconds:4}
].map(Object.freeze));
// Stegen är spelmarkörer som håller gamla linjer och den nya grenen separata.
export const CELLAR_MATERIALS=['potato','mash bucket','prepared batch','fermented batch','clear batch','vodka bottle'];
export const CELLAR_STAGES=[0,2,2,3,4,5];
export const cellarActive=g=>!!g.rumour?.revealed&&g.rumour.bunkerLevel>=1;
export const emptyCellar=()=>CELLAR_STATIONS.map(()=>null);
export const cellarRec=(g,i)=>g.cellar?.[i]||null;
export function cellarAccepts(i,it){
  return Number.isInteger(i)&&i>=0&&i<CELLAR_STATIONS.length&&!!it&&
    (i===0? !it.cellarStep&&(it.stage===0||it.stage===1) : it.cellarStep===i&&it.stage===CELLAR_STAGES[i]);
}
export function cellarPoint(i,part){
  const s=CELLAR_STATIONS[i];if(!s||!['in','work','out'].includes(part))return null;
  const dx=part==='in'?-.65:part==='out'?.65:0,c=Math.cos(s.yaw),n=Math.sin(s.yaw);
  return [s.x+c*dx+n*.39,1.04,s.z-n*dx+c*.39];
}
export function cellarTarget(g,p){
  if(!cellarActive(g)||!p||!bunkerContains(g,p.x,p.z,.01))return null;
  let best=null,score=Infinity;
  for(let i=0;i<CELLAR_STATIONS.length;i++)for(const part of ['in','work','out']){
    const [x,y,z]=cellarPoint(i,part),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    if(d>2.25||d<.12)continue;
    const s=CELLAR_STATIONS[i];if(-(Math.sin(s.yaw)*dx+Math.cos(s.yaw)*dz)<.03)continue;
    const ahead=-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz;
    if(ahead<.12)continue;
    const miss=Math.abs(Math.cos(p.yaw)*dx-Math.sin(p.yaw)*dz);
    if(miss>Math.min(.48,ahead*.43))continue;
    const rank=miss+d*.045;if(rank<score){score=rank;best={cellar:true,i,part,x,y,z,sx:x,sz:z};}
  }
  return best;
}
export function cellarReach(g,p,i,part){
  const hit=cellarTarget(g,p);return !!hit&&hit.i===i&&hit.part===part;
}
export const cellarDue=(g,i)=>cellarRec(g,i)?.phase==='work'&&Number.isFinite(cellarRec(g,i).until)&&g.time>=cellarRec(g,i).until;
export function normalizeCellar(g){
  if(!cellarActive(g)||!Array.isArray(g.cellar))return emptyCellar();
  return CELLAR_STATIONS.map((s,i)=>{
    const o=g.cellar[i],v=o?.item;
    if(!v||!['in','work','out'].includes(o.phase)||!Number.isFinite(v.q)||v.q<0||v.q>2)return null;
    const n=o.phase==='out'?i+1:i;
    if(n===0?(![0,1].includes(v.st)||v.cellarStep):v.cellarStep!==n||v.st!==CELLAR_STAGES[n]||v.rid!=='vodka')return null;
    if(i===0&&o.phase==='work'&&o.mash){const mash=normalizeMashRound(o.mash);if(mash)return {phase:'work',item:v,mash};}
    if(i===1&&o.phase==='work'&&o.convert){const convert=normalizeConvertRound(o.convert);if(convert)return {phase:'work',item:v,convert};}
    const d=extraDef(i),extra=d&&Array.isArray(o.extra)?o.extra.filter(b=>b&&Number.isFinite(b.q)&&b.q>=0&&b.q<=2&&b.cellarStep===n&&b.st===CELLAR_STAGES[n]&&b.rid==='vodka').slice(0,2):[];
    if(d&&o.phase==='work'&&o.extraRound){const extraRound=normalizeExtraRound(d,o.extraRound);if(extraRound)return {phase:'work',item:v,extra,extraRound};}
    if(o.phase==='work'&&!Number.isFinite(o.until))return {phase:'in',item:v,...(d?{extra}:{})};
    return {phase:o.phase,item:v,...(d?{extra}:{}),...(o.phase==='work'?{until:o.until,...(i===0&&/^p[0-9]+$/.test(o.mashActor||'')?{mashActor:o.mashActor}:{}),...(i===1&&/^p[0-9]+$/.test(o.convertActor||'')?{convertActor:o.convertActor}:{}),...(d&&/^p[0-9]+$/.test(o.extraActor||'')?{extraActor:o.extraActor}:{})}:{})};
  });
}
