// Skillspoäng förändrar återkopplingen, inte betyget. Mängd och jämnhet bedöms separat.
export const SEASONING = Object.freeze({ doseCenter: .60, doseGreen: .10, sweepSecs: 1.65,
  zones: [.20,.50,.80], twoZones: [.30,.70], window: .082, evenWindow: .125,
  sampleServings: 1 });
export const SEASONING_BLEND = Object.freeze({
  id: 'sour-cream-onion', name: 'Sour Cream & Onion', flavor: 1,
  a: 'Sour cream', b: 'Onion', target: 65,
});
const clamp = (x,lo=0,hi=1) => Math.min(hi,Math.max(lo,x));
export function seasoningAmount(value) {
  const ratio = Number.isFinite(value) ? clamp(value) : 0;
  const delta = ratio - SEASONING.doseCenter;
  return { ratio, label: Math.abs(delta) <= SEASONING.doseGreen ? 'balanced' : delta < 0 ? 'low' : 'high',
    score: Math.round(100 * clamp(1 - Math.max(0, Math.abs(delta) - SEASONING.doseGreen) / .55)) };
}
export function seasoningCoverage(hits, expected = 3) {
  return Math.round(100 * Math.min(expected,new Set(hits.filter(i=>Number.isInteger(i)&&i>=0&&i<expected)).size)/expected);
}
export function seasoningHit(progress, points, width, hits) {
  const i = points.findIndex((point,index)=>!hits.includes(index)&&Math.abs(point-progress)<=width);
  return i < 0 ? hits : [...hits,i];
}
export function blendFeedback(ratio, expertise = 0, blend = SEASONING_BLEND) {
  const a = Number.isFinite(ratio) ? Math.round(clamp(ratio,0,100)) : null;
  if (a == null || a < 1 || a > 99) return null;
  const delta=a-blend.target, score=Math.max(0,100-Math.abs(delta)*2);
  const dominant=delta>0?blend.a:blend.b;
  const hint = !delta ? 'The flavours are balanced.' : !expertise
    ? 'The two flavours are out of balance.'
    : expertise === 1 ? `Too much ${dominant.toLowerCase()}.`
      : `Reduce ${dominant.toLowerCase()} by ${Math.abs(delta)<=4?'a few':Math.abs(delta)<=12?'several':'at least ten'} percentage points and try again.`;
  return {a,b:100-a,score,hint};
}

export function savedSeasoningBlend(g) {
  const b=g?.seasoningBlueprints?.[SEASONING_BLEND.id];
  if(!b || !Number.isInteger(b.ratio) || b.ratio<1 || b.ratio>99) return null;
  const result=blendFeedback(b.ratio);
  return { ratio:result.a, score:result.score };
}

// Lagerbok för färdigblandningar: ändrat recept påverkar inte äldre leveranser.
export const validBlendRatio = ratio => Number.isInteger(ratio) && ratio >= 1 && ratio <= 99 ? ratio : null;
function blendLots(stock,total) {
  const clean=[];
  let remaining=total;
  if(Array.isArray(stock.seasoningLots))for(const lot of stock.seasoningLots){
    if(remaining<=0)break;
    if(!Number.isSafeInteger(lot?.n)||lot.n<=0)continue;
    const n=Math.min(remaining,lot.n);
    clean.push({n,ratio:validBlendRatio(lot.ratio)});
    remaining-=n;
  }
  if(remaining>0)clean.unshift({ n:remaining,ratio:null });
  stock.seasoningLots=clean;
  return clean;
}
export function stashSeasoning(stock,f,n,ratio=null) {
  const total=stock.spice[f]||0;
  if(f===SEASONING_BLEND.flavor){
    const lots=blendLots(stock,total), clean=validBlendRatio(ratio), last=lots[lots.length-1];
    if(last && last.ratio===clean)last.n+=n;
    else lots.push({n,ratio:clean});
  }
  stock.spice[f]=total+n;
}
export function scoopSeasoning(stock,f,count) {
  const total=stock.spice[f]||0;
  if(total<=0||count<=0)return null;
  let n=Math.min(total,count), ratio=null;
  if(f===SEASONING_BLEND.flavor){
    const lots=blendLots(stock,total);
    n=Math.min(n,lots[0].n); ratio=lots[0].ratio;
    lots[0].n-=n;
    if(!lots[0].n)lots.shift();
  }
  stock.spice[f]=total-n;
  return {f,n,...(ratio==null?{}:{ratio})};
}

// En ny dos börjar bara på en tryckkant. En köad ingrediens eller en
// gammal hållsignal har ingen väg till den här övergången.
export const canStartSeasoningDose = (round, pid) => !round || (round.pid === pid && round.phase === 'dose2');
export function releaseSeasoningDose(round, pid, progress) {
  if (!round || round.pid !== pid || round.phase !== 'dose' || !round.edgeHeld) return null;
  round.edgeHeld = false;
  round.doses.push(progress);
  if (round.blend && round.separate && round.doses.length === 1) {
    round.phase = 'dose2'; round.idle = 0;
  } else {
    round.phase = 'sweep'; round.elapsed = 0;
  }
  return round.phase;
}
