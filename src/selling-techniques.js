// Allocate stock without mutating it. Reserve the lowest qualifying grade
// for older commitments first, matching what a normal delivery consumes.
export function wholesaleStock(stock, offer, commitments) {
  const available=Object.entries(stock?.gs || {}).map(([g,n])=>[Number(g),n])
    .filter(([g,n])=>Number.isInteger(g)&&g>=1&&Number.isInteger(n)&&n>0).sort((a,b)=>a[0]-b[0]);
  const consume=d=>{
    let remaining=d.n;
    for (const pair of available) if(pair[0]>=(d.minG||1) && remaining>0){
      const take=Math.min(pair[1],remaining);
      pair[1]-=take; remaining-=take;
    }
    return d.n-remaining;
  };
  commitments.filter(d=>d.id!==offer.id&&d.rid===offer.rid)
    .sort((a,b)=>a.due-b.due || (b.minG||1)-(a.minG||1) || a.id-b.id).forEach(consume);
  const ready=consume(offer);
  return {ready,missing:offer.n-ready};
}
export function counterTerms(o) {
  return o && !o.countered ? { due:o.due+1, ppc:Math.max(1,Math.floor(o.ppc*.9)), countered:true }:null;
}
