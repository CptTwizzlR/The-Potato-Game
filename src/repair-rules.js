// Abstract service mechanics shared by desktop, controller, saves and host authority.
export const REPAIR_SKILLS = [
  ['repair_wear_check','Wear Check','See the exact wear of each component.',0,2,1],
  ['repair_warning','Early Warning','Hear a warning before a machine stops.',0,4,1],
  ['repair_fault_finder','Fault Finder','Identify the most worn component immediately.',0,7,1],
  ['repair_test_run','Test Run','Test alignment before fitting or servicing the component.',0,10,2],
  ['repair_steady_wrench','Steady Wrench','A wider acceptable alignment zone when loosening and fitting parts.',1,2,1],
  ['repair_part_recovery','Part Recovery','Restore a worn, unbroken component without buying a spare by aligning it precisely.',1,4,1],
  ['repair_fast_hands','Fast Hands','Fit a replacement in one alignment step instead of two.',1,7,1],
  ['repair_precision_fit','Precision Fit','A perfectly aligned replacement restores full condition.',1,10,2],
  ['repair_clean_sweep','Clean Sweep','One correctly aimed cleaning pass instead of two.',2,2,1],
  ['repair_gentle_adjust','Gentle Adjustment','Keep progress after a missed service adjustment.',2,4,1],
  ['repair_service_rhythm','Service Rhythm','Combine the final cleaning and adjustment into one action.',2,7,1],
  ['repair_fine_tune','Fine Tune','A perfect service reduces future wear until the next service.',2,10,2],
].map(([id,n,d,br,lvl,pts],i,all)=>({id,n,d,br,lvl,pts,v:1,skill:'repair',row:i%4,...(i%4?{par:all[i-1][0]}:{})}));
export const REPAIR_RESEARCH=[
  {id:'repair_diagnostic_meter',skill:'repair',lvl:2,price:45,seconds:15,n:'Diagnostic Meter',d:'Makes the exact target range visible while working on a component.'},
  {id:'repair_workshop_tools',skill:'repair',lvl:3,price:70,seconds:15,n:'Workshop Tools',d:'Equip your factory with a fitting kit: the alignment window for replacements is wider.'},
  {id:'repair_precision_tools',skill:'repair',lvl:6,parent:'repair_workshop_tools',price:180,seconds:20,n:'Precision Tools',d:'Fitting a replacement needs less effort and starts closer to the correct alignment.'},
  {id:'repair_service_kit',skill:'repair',lvl:3,price:65,seconds:15,n:'Service Kit',d:'Service removes more wear with the same careful cleaning and adjustment.'},
  {id:'repair_service_equipment',skill:'repair',lvl:7,parent:'repair_service_kit',price:200,seconds:20,n:'Service Equipment',d:'Advanced maintenance restores more condition during a successful service.'},
];
const clamp=n=>Math.min(1,Math.max(0,Number.isFinite(n)?n:0));
export const wearLevel=(d,id)=>id==='tool'?clamp(d.tool?.w):id===d.broken?1:clamp(d.wear?.[id]);
export function setWear(d,id,value) {
  if(id==='tool'&&d.tool)d.tool.w=clamp(value);
  else { d.wear||={}; d.wear[id]=clamp(value); }
}
export const conditionName=w=>w>=1?'Failed':w>=.8?'Critical':w>=.5?'Worn':w>=.18?'Used':'Good';
export const worstPart=(d,ids)=>[...ids].sort((a,b)=>wearLevel(d,b)-wearLevel(d,a))[0];
export function wearCycle(d,ids,rate,legacyFactor=1) {
  if(d.broken||!ids.length)return {};
  const worst=worstPart(d,ids), before=wearLevel(d,worst);
  for(let i=0;i<ids.length;i++){
    const id=ids[i], modifier=d.repairTuned?.[id]===true ? .72 : 1;
    setWear(d,id,wearLevel(d,id)+rate*(1-i*.17)*modifier*legacyFactor);
  }
  const part=worstPart(d,ids), after=wearLevel(d,part);
  return {part,failed:after>=1,warning:before<.8&&after>=.8,wear:after};
}
export function newRepairJob(part,mode,pid,{precision=false,fast=false,clean=false,rhythm=false}={},serial=1){
  const stages=mode==='service'?(rhythm?['Clean & adjust']:clean?['Clean','Adjust']:['Clean','Clean','Adjust'])
    :mode==='recover'?['Adjust','Test fit']:fast?['Fit']:['Loosen','Fit'];
  // Each stage has its own abstract alignment target, independent of real machine design.
  const hash=[...part].reduce((n,c)=>n+c.charCodeAt(0),0);
  const targets=stages.map((_,i)=>2+((hash+serial+i*3)%5));
  return {part,mode,pid,stages,targets,step:0,dial:precision?targets[0]-1:4,misses:0,perfect:true,rev:0,serial};
}
export function repairTolerance(job,skill,research){
  if(job.mode==='service')return 0;
  if(job.mode==='recover')return 0;
  return Math.min(2,(skill('repair_steady_wrench')||skill('quickfix')?1:0)+(research('repair_workshop_tools')?1:0));
}
export function moveDial(job,delta){
  if(delta!==-1&&delta!==1)return false;
  const n=Math.max(0,Math.min(8,job.dial+delta));
  if(n===job.dial)return false;
  job.dial=n;job.rev++;return true;
}
export function repairTap(job,tolerance,gentle){
  const error=Math.abs(job.dial-job.targets[job.step]);
  job.rev++;
  if(error>tolerance){
    job.misses++;job.perfect=false;
    if(!gentle&&job.step>0){job.step=0;job.dial=4;}
    return 'miss';
  }
  if(error)job.perfect=false;
  job.step++;
  if(job.step===job.stages.length)return 'done';
  job.dial=4;
  return 'next';
}
export const serviceRestore=(research)=>.22+(research('repair_service_kit') ? .12 : 0)+(research('repair_service_equipment') ? .18 : 0);
