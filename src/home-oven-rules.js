// En provbakning i besöksplatsen, inte en separat produktionslinje.
// En portion skivor reserveras exakt en gång och blir ett smakprov.
export const OVEN_DISCOVERY='oven_baked_chips';
export const HOME_OVEN={x:3.05,z:.96,y:.60,seconds:9};
export const freshHomeOven=()=>({open:false,phase:'empty',portion:null,until:null,discovered:false});
export function ovenPortionValid(o){
  return !!o&&o.st===2&&Number.isFinite(o.q)&&!o.cellarStep&&o.rid!=='vodka'&&o.rid!=='fries';
}
export function normalizeHomeOven(value){
  const n=freshHomeOven();
  if(!value||typeof value!=='object')return n;
  n.discovered=value.discovered===true;
  if(!ovenPortionValid(value.portion)){n.open=value.open===true;return n;}
  if(!['loaded','baking','ready'].includes(value.phase))return n;
  n.portion={...value.portion};n.phase=value.phase;
  n.open=value.phase!=='baking'&&value.open===true;
  if(n.phase==='baking'){
    if(Number.isFinite(value.until)&&value.until>=0)n.until=value.until;
    else{n.phase='loaded';n.open=true;}
  }
  return n;
}
export function ovenCommand(s,command,time,portion){
  if(command==='toggle'){
    if(s.phase==='baking')return {ok:false,reason:'The oven is baking. Wait until the sample is ready.'};
    s.open=!s.open;
    if(!s.open&&s.phase==='loaded'){s.phase='baking';s.until=time+HOME_OVEN.seconds;}
    return {ok:true};
  }
  if(command==='load'&&s.open&&s.phase==='empty'&&ovenPortionValid(portion)){
    s.portion={...portion};s.phase='loaded';return {ok:true};
  }
  if(command==='unload'&&s.open&&s.phase==='loaded'){
    const item=s.portion;s.portion=null;s.phase='empty';return {ok:true,item};
  }
  if(command==='finish'&&s.phase==='baking'&&time>=s.until){
    s.phase='ready';s.until=null;return {ok:true};
  }
  if(command==='taste'&&s.phase==='ready'&&s.open){
    const first=!s.discovered;s.discovered=true;s.portion=null;s.phase='empty';return {ok:true,first};
  }
  return {ok:false};
}
export function ovenProgress(s,time){
  if(s.phase==='ready')return 1;
  return s.phase==='baking'?Math.max(0,Math.min(1,1-(s.until-time)/HOME_OVEN.seconds)):0;
}
export function ovenPrompt(s,time,hasSlices){
  if(s.phase==='baking')return `Baking · ${Math.ceil(Math.max(0,s.until-time))} s<div class="pb"><i style="width:${Math.round(ovenProgress(s,time)*100)}%"></i></div>`;
  if(!s.open)return s.phase==='ready'?'<b>E</b> open oven · sample ready':'<b>E</b> open oven';
  if(s.phase==='ready')return '<b>Q</b> taste the baked chips · <b>E</b> close';
  if(s.phase==='loaded')return '<b>E</b> close & bake · <b>Q</b> take back slices';
  return hasSlices?'<b>Q</b> place potato slices on tray · <b>E</b> close':'Bring raw potato slices · <b>E</b> close';
}
