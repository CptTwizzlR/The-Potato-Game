// The Rumour: sällsynt kundkontakt, delas av hela fabriken och sparas en gång.
// Reglerna är rena funktioner; bara logic.js får ändra spelstatus.
export const RUMOUR = Object.freeze({sold:500,chance:1/100,delay:55,waitAtRegister:18,
  research:'underground_storage',researchPrice:350,researchSeconds:20});
export const BUNKER=Object.freeze({x0:74,x1:86,z0:-4,z1:4,price:950,buildSeconds:30});
export const bunkerBuilt=g=>(g.rumour?.bunkerLevel||0)>=1;
export const bunkerContains=(g,x,z,m=0)=>bunkerBuilt(g)&&x>=BUNKER.x0-m&&x<=BUNKER.x1+m&&z>=BUNKER.z0-m&&z<=BUNKER.z1+m;
export const bunkerBuildDue=g=>g.rumour?.stage==='surveyed'&&!bunkerBuilt(g)&&Number.isFinite(g.rumour?.excavateAt)&&g.time>=g.rumour.excavateAt;
export const chipBagsSold = g => Math.max(0,(Number(g.sold)||0)-(Number(g.soldR?.fries)||0)-(Number(g.soldR?.vodka)||0));
export const rumourEligible = g => !g.rumour && !!g.field?.land && !!g.field?.shelter && chipBagsSold(g)>=RUMOUR.sold;
export const rumourCandidate = (g,roll) => rumourEligible(g) && Number.isFinite(roll) && roll>=0 && roll<RUMOUR.chance;
export function beginRumour(g,customer,pid){
  if(!customer?.mystery||!rumourEligible(g)||!/^p[0-9]+$/.test(pid)||!Number.isFinite(g.time))return null;
  return {stage:'met',by:pid,metAt:g.time,noteAt:g.time+RUMOUR.delay,dialogueRead:false};
}
export function normalizeRumour(r){
  if(!r||!['met','note','surveyed'].includes(r.stage)||!/^p[0-9]+$/.test(r.by||'')||
    !Number.isFinite(r.metAt)||!Number.isFinite(r.noteAt)||r.metAt<0||r.noteAt<r.metAt)return null;
  const out={stage:r.stage,by:r.by,metAt:r.metAt,noteAt:r.noteAt,dialogueRead:r.dialogueRead===true};
  if(r.stage==='surveyed'){
    if(Number.isInteger(r.bunkerLevel)&&r.bunkerLevel>=1&&r.bunkerLevel<=3)out.bunkerLevel=r.bunkerLevel;
    if(!out.bunkerLevel&&Number.isFinite(r.excavateAt)&&r.excavateAt>=r.metAt)out.excavateAt=r.excavateAt;
    if(out.bunkerLevel&&r.revealed===true)out.revealed=true;
  }
  return out;
}
export const noteDue = g=>g.rumour?.stage==='met' && g.time>=g.rumour.noteAt;
export const surveyVisible = g=>['note','surveyed'].includes(g.rumour?.stage);
export const dialogueAvailable = (g,pid)=>!!g.rumour&&g.rumour.by===pid&&!g.rumour.dialogueRead;
// Gamla licenser/färdiga linjer förändras inte. Nya spelare får inte se den gamla vodkagrenen.
export const oldVodkaBusiness = g=>g.research?.done?.includes('vodka')||g.research?.active?.id==='vodka'||
  g.licenses?.includes('vodka')||g.lines?.some(l=>l.product==='vodka')||Number(g.soldR?.vodka)>0;
export function strangerWait(g,c){
  return !!c?.rumourEncounter && !!g.rumour && !g.rumour.dialogueRead && g.time<g.rumour.metAt+RUMOUR.waitAtRegister;
}
