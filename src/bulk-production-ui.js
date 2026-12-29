import { GRID,MACHINES,CASE,MATERIALS,STOCK,createProduction,act,tick,statusOf,audit } from './bulk-production.js';
import { createView } from './bulk-production-view.js';
const $=id=>document.getElementById(id);
let s=createProduction(),selected='M1',mode=null,buildMode=false,plan=false,planVersion=-1,view;
const nameOf=n=>MACHINES[n.kind].label;
const sNode=id=>s.nodes.find(n=>n.id===id);
const short={intake:'Intake',wash:'Wash',peel:'Peel',slice:'Slice',fry:'Fry',season:'Season',pack:'Bag',carton:'Carton',dispatch:'Dispatch'};
const emoji={intake:'🥔',wash:'💧',peel:'◉',slice:'≋',fry:'♨',season:'✦',pack:'▣',carton:'▧',dispatch:'▤'};
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const qty=n=>Number.isInteger(n)?n:Math.round(n*10)/10;
const fmt=(n,stage)=>stage>=7?Math.floor(n/CASE)+' cases':qty(n)+' portions';
function notify(r){const f=$('feedback');f.textContent=r.message;f.classList.toggle('error',!r.ok);return r;}
function action(type,p){const r=notify(act(s,type,p));if(r.ok&&r.id)selected=r.id;if(!sNode(selected))selected=s.nodes[0]?.id||null;refresh();return r;}
function enterBuild(){buildMode=true;s.running=false;mode=null;refresh();}
function exitBuild(){buildMode=false;mode=null;$('moduleType').value='';refresh();}
function choose(x,z){
  const found=s.nodes.find(n=>n.x===x&&n.z===z);
  if(mode?.type==='add'){if(action('add',{kind:mode.kind,x,z}).ok){mode=null;$('moduleType').value='';}}
  else if(mode?.type==='move'){if(action('move',{id:mode.id,x,z}).ok)mode=null;}
  else if(mode?.type==='connect'){
    if(!found){notify({ok:false,message:'Choose the next processing module, not an empty tile.'});return;}
    if(action('connect',{from:mode.id,to:found.id}).ok)mode=null;
  } else if(found)selected=found.id;
  refresh();
}
view=createView($('factoryCanvas'),choose);
function setPlan(b){plan=b;$('factoryCanvas').hidden=b;$('factoryCanvas').style.display=b?'none':'block';$('gridView').hidden=!b;$('viewToggle').textContent=b?'3D view':'Grid view';$('viewToggle').disabled=!view;for(const k of ['turnLeft','turnRight','zoomIn','zoomOut'])$(k).disabled=b||!view;if(b)renderPlan(true);}
setPlan(!view);$('factoryCanvas').addEventListener('bulk-lost',()=>{view=null;setPlan(true);notify({ok:false,message:'3D unavailable on this device. The interactive grid remains fully playable.'});});
$('viewToggle').onclick=()=>setPlan(!plan);$('turnLeft').onclick=()=>view?.rotate(-1);$('turnRight').onclick=()=>view?.rotate(1);$('zoomIn').onclick=()=>view?.zoom(1.13);$('zoomOut').onclick=()=>view?.zoom(.885);
function renderPlan(force=false){
  if(!plan)return;
  if(force||planVersion!==s.version){
    const wrapper=document.createElement('div');wrapper.className='plan';
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 1300 500');svg.setAttribute('preserveAspectRatio','none');svg.classList.add('belt-svg');
    for(const e of s.edges){const pts=e.path.map(([x,z])=>[x*100+50,z*100+50].join(',')).join(' ');const p=document.createElementNS(svg.namespaceURI,'polyline');p.setAttribute('points',pts);p.setAttribute('fill','none');p.setAttribute('stroke','#323b32');p.setAttribute('stroke-width','18');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.append(p);const center=p.cloneNode();center.setAttribute('stroke','#e4c666');center.setAttribute('stroke-width','3');center.setAttribute('stroke-dasharray','7 8');svg.append(center);const c=document.createElementNS(svg.namespaceURI,'circle');c.dataset.cargo=e.id;c.setAttribute('r','8');c.setAttribute('fill','#fff1ac');c.setAttribute('stroke','#8b622a');c.setAttribute('stroke-width','2');svg.append(c);}
    wrapper.append(svg);
    for(let z=0;z<GRID.rows;z++)for(let x=0;x<GRID.cols;x++){
      const n=s.nodes.find(n=>n.x===x&&n.z===z),b=document.createElement('button');b.className='cell'+(n?' occupied':' normal-empty');b.dataset.x=x;b.dataset.z=z;b.style.gridColumn=x+1;b.style.gridRow=z+1;b.setAttribute('aria-label',n?nameOf(n)+' at '+x+','+z:'Empty grid tile '+x+','+z);
      if(n){b.dataset.machine=n.id;b.innerHTML='<span>'+emoji[n.kind]+'</span><strong>'+short[n.kind]+'</strong><small></small>';}
      b.onclick=()=>choose(x,z);wrapper.append(b);
    }
    $('gridView').replaceChildren(wrapper);planVersion=s.version;
  }
  for(const b of $('gridView').querySelectorAll('[data-machine]')){const n=sNode(b.dataset.machine);if(!n)continue;b.classList.toggle('selected',n.id===selected);b.classList.toggle('working',!!n.job&&s.running&&n.enabled);b.querySelector('small').textContent=n.job?'Working '+Math.round(100*(1-n.job.remaining/n.job.total))+'%':n.output?'OUT '+fmt(n.output,MACHINES[n.kind].stage):'IN '+fmt(n.input,MACHINES[n.kind].stage-1);}
  for(const c of $('gridView').querySelectorAll('[data-cargo]')){const e=s.edges.find(e=>e.id===c.dataset.cargo);if(!e||!e.cargo){c.style.display='none';continue;}c.style.display='';const p=Math.min(.99999,Math.max(0,1-e.remaining/e.travel))*(e.path.length-1),i=Math.floor(p),a=e.path[i],b=e.path[i+1];c.setAttribute('cx',50+(a[0]+(b[0]-a[0])*(p-i))*100);c.setAttribute('cy',50+(a[1]+(b[1]-a[1])*(p-i))*100);}
}
function stat(label,value,extra='',progress=null,wear=false){return '<div class="statbox'+(progress!==null?' full':'')+'"><span>'+label+'</span><b>'+value+'</b>'+(extra?'<small>'+extra+'</small>':'')+(progress!==null?'<div class="bar"><i class="'+(wear?'wear':'')+'" style="width:'+Math.min(100,Math.max(0,progress))+'%"></i></div>':'')+'</div>';}
for(const [k,d] of Object.entries(MACHINES)){$('moduleType').append(new Option(d.label+' · '+money(d.price),k));}
for(const [k,d] of Object.entries(STOCK)){
  const b=document.createElement('button');b.className='stock';b.id='stock-'+k;b.innerHTML='<span>'+d.label+'</span><b></b><small>＋ '+d.lot+' · '+money(d.price)+'</small>';b.onclick=()=>action('buy',{key:k});$('stock').append(b);
}
$('run').onclick=()=>{if(buildMode)exitBuild();action('run',{value:!s.running});};
for(const b of document.querySelectorAll('[data-speed]'))b.onclick=()=>action('speed',{value:Number(b.dataset.speed)});
$('load').onclick=()=>action('load',{id:sNode(selected)?.kind==='intake'?selected:(s.nodes.find(n=>n.kind==='intake')?.id)});
$('flush').onclick=()=>action('flush',{value:!s.flush});
$('collect').onclick=()=>action('collect',{id:sNode(selected)?.kind==='dispatch'?selected:s.nodes.find(n=>n.kind==='dispatch')?.id});
$('sell').onclick=()=>action('sell');
$('build').onclick=()=>{if(buildMode)exitBuild();else enterBuild();};
$('moduleType').onchange=()=>{const v=$('moduleType').value;if(v){if(!buildMode)enterBuild();mode={type:'add',kind:v};}else mode=null;refresh();};
$('doubleFryer').onclick=()=>{if(!buildMode)enterBuild();action('doubleFryer');};
$('cancel').onclick=()=>{mode=null;$('moduleType').value='';refresh();};
$('reset').onclick=()=>{if(!window.confirm('Reset this test factory and all prototype stock?'))return;s=createProduction();s.version=planVersion+1+Math.floor(performance.now());selected='M1';buildMode=false;mode=null;notify({ok:true,message:'Test factory reset.'});refresh();};
$('toggleMachine').onclick=()=>action('toggle',{id:selected});
$('service').onclick=()=>action('service',{id:selected});
$('move').onclick=()=>{mode={type:'move',id:selected};refresh();};
$('connect').onclick=()=>{mode={type:'connect',id:selected};refresh();};
$('remove').onclick=()=>action('remove',{id:selected});
let connKey='';
function refresh(){
  $('cash').textContent=money(s.cash);$('loaded').textContent=s.loaded;$('finished').textContent=s.dispatched;$('collected').textContent=s.collected;
  const rates=Object.keys(MACHINES).map(kind=>{const d=MACHINES[kind];return {kind,rate:s.nodes.filter(n=>n.kind===kind&&n.enabled&&n.wear<100).length*d.batch/d.seconds};});
  const slow=rates.reduce((a,b)=>a.rate<=b.rate?a:b);$('bottleneck').textContent=short[slow.kind];$('rate').textContent='≈ '+Math.floor(slow.rate*60/CASE)+' cartons/min max';
  $('run').textContent=s.running?'Ⅱ Pause line':'▶ Start line';$('flush').textContent=s.flush?'Full batches':'Flush remaining';$('flush').classList.toggle('active',s.flush);$('lineState').textContent=s.running?'● RUNNING':'● PAUSED';$('lineState').classList.toggle('running',s.running);
  for(const b of document.querySelectorAll('[data-speed]'))b.classList.toggle('active',Number(b.dataset.speed)===s.speed);
  $('build').textContent=buildMode?'✓ Exit build mode':'▦ Build mode';$('build').classList.toggle('active',buildMode);
  $('cancel').hidden=!mode;
  $('moduleType').disabled=!buildMode;$('doubleFryer').disabled=s.nodes.filter(n=>n.kind==='fry').length!==1;
  $('sell').disabled=!s.cartons;$('sell').textContent='Sell collected'+(s.cartons?' ('+s.cartons+')':'');
  $('modeHint').textContent=mode?.type==='add'?'Choose empty tile for '+MACHINES[mode.kind].label:mode?.type==='move'?'Choose an empty grid tile to move module':mode?.type==='connect'?'Select next module’s IN port':buildMode?'Build mode · select module or add equipment':'Select a module to inspect it.';
  const n=sNode(selected);
  $('moduleActions').hidden=!n;
  if(n){
    const d=MACHINES[n.kind],stage=d.stage,st=statusOf(s,n);
    $('moduleName').textContent=d.label;$('moduleTag').textContent=st;$('moduleTag').className='module-status '+(st==='Working'?'busy':(/full|needs|service/i.test(st)?'warn':''));
    $('moduleStats').innerHTML=stat('IN',fmt(n.input,stage-1),fmt(d.buffer,stage-1)+' capacity')+stat('OUT',fmt(n.output,stage),fmt(d.buffer,stage)+' capacity')+stat('Batch limit',fmt(d.batch,stage),d.seconds+'s cycle')+stat('Processed',fmt(n.processed,stage))+stat('Cycle',n.job?Math.round(100*(1-n.job.remaining/n.job.total))+'%':'Idle',n.job?fmt(n.job.qty,stage):'',n.job?100*(1-n.job.remaining/n.job.total):0)+stat('Wear',qty(n.wear)+'%','Service kit restores condition',n.wear,true);
    $('toggleMachine').textContent=n.enabled?'Stop module':'Enable module';$('service').disabled=!!n.job||!n.wear||!s.stock.parts;$('move').disabled=!buildMode;$('connect').disabled=!buildMode||stage===8;$('remove').disabled=!buildMode||!!n.job||!!n.input||!!n.output;
    const es=s.edges.filter(e=>e.from===n.id||e.to===n.id);
    const key=selected+'|'+buildMode+'|'+s.version+'|'+es.map(e=>e.id+':'+e.cargo+':'+e.sent).join(';');
    if(key!==connKey){connKey=key;$('connections').replaceChildren();if(!es.length)$('connections').textContent='No belts connected.';for(const e of es){const line=document.createElement('div');line.className='conn';const t=document.createElement('span');t.textContent=(e.from===n.id?'OUT → ':'IN ← ')+short[sNode(e.from===n.id?e.to:e.from).kind]+(e.cargo?' · loaded':'');line.append(t);if(buildMode){const b=document.createElement('button');b.textContent='Remove';b.disabled=!!e.cargo;b.onclick=()=>action('disconnect',{edge:e.id});line.append(b);}$('connections').append(line);}}
  }else{$('moduleName').textContent='Select a module';$('moduleTag').textContent='No module selected';$('moduleStats').replaceChildren();$('connections').replaceChildren();}
  $('stages').innerHTML=rates.map(({kind,rate})=>{const count=s.nodes.filter(n=>n.kind===kind).length;return '<div class="stage'+(kind===slow.kind?' bottleneck':'')+'"><span>'+short[kind]+' × '+count+'</span><b>'+Math.round(rate*60/CASE)+'/min</b></div>';}).join('');
  for(const [k,d] of Object.entries(STOCK)){const b=$('stock-'+k);b.querySelector('b').textContent=qty(s.stock[k])+' '+d.unit;b.classList.toggle('low',s.stock[k]<d.lot*.20);b.disabled=s.cash<d.price;}
  renderPlan();
}
let last=performance.now(),acc=0,renderElapsed=0;
function frame(now){
  const dt=Math.min(.25,(now-last)/1000);last=now;
  tick(s,dt*s.speed);acc+=dt;
  if(acc>=.14){refresh();acc=0;}
  if(view&&!plan)view.render(s,selected,dt);requestAnimationFrame(frame);
}
refresh();requestAnimationFrame(frame);
// Testbar prototyp utan koppling till riktiga sparningar.
window.__bulkPreview={get state(){return s;},act:(type,p)=>action(type,p),tick:(dt)=>{tick(s,dt);refresh();},audit:()=>audit(s),get view3D(){return !!view;},choose};

if(import.meta.env.DEV||import.meta.env.VITE_BULK_BUILD_PREVIEW==='1'){const b=$('realBuild');b.hidden=false;b.onclick=async()=>{b.disabled=true;try{const {launchBulkBuildPreview}=await import('./bulk-build-preview-launch.js');await launchBulkBuildPreview();}catch(e){b.disabled=false;notify({ok:false,message:e.message});}};}
