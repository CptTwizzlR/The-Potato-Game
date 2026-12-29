import { trayLayout, traySpot, trayCell, stationArea, stationPoint } from './station-space.js';
// Manuell kryddning: samma positioner för utrustning, varor och sikte.
import * as THREE from 'three';
import { G } from './state.js';
import { productOf } from './products.js';
import { FLAVORS, TOOLS, CONSUME, STARTER_TOOLS, STARTER_SHAKER_CAPACITY, manualStationLevel } from './config.js';
import { M, box, cyl, mesh, ctex } from './engine.js';
import { emit, pm } from './particles.js';
import { mixChips, resetChips } from './chipfx.js';
import { setStage } from './items.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const BOWL = { x: 0, z: 1.04, top: 1.11, floor: 0.975 };
export const TUB_GAP = 0.18;
const REST = { x: -.62, y: .948, z: 1.12 };
const DIAL = { x: REST.x-.24, y: 1.12, z: REST.z+.03 };
const bowls = [
  { n: 1, r: .235, orbit: 0 },
  { n: TOOLS.krydd.batch, r: 0.255, orbit: 0.137 },
  { n: TOOLS.krydd.up[0].batch, r: 0.34, orbit: 0.225 },
];
export const aimedSeasoning = (s) => !!s && s.k === 4 && s.d.id === 'krydd' && !!s.data && !s.data.tier && !G.lines[s.line.i].belt && productOf(s.line.i) === 'chips';
const spec = (s) => bowls[s.data.tool ? (s.data.tool.lv ? 2 : 1) : 0];
export const seasonCompartments = (s) => s.data.tool?.lv ? 3 : 1;
export const seasonCapacity = (s) => !aimedSeasoning(s) ? CONSUME.hopper : seasonCompartments(s) === 3 ? CONSUME.carousel : s.data.tool ? CONSUME.shaker : s.data.starterTool ? STARTER_TOOLS.krydd.capacity : STARTER_SHAKER_CAPACITY;
// Fyra visuella utrustningsnivåer, men samma logiska mål som tidigare.
const shakerIndex = (s) => Math.min(3,Math.max(0,manualStationLevel(s)-1));
export const isSeasonRefill = (part) => part === 'spiceFill';
const world = stationPoint;
export const seasonWorkArea = s => stationArea(s,'work',{x:BOWL.x,y:BOWL.top,z:BOWL.z,w:spec(s).r*1.8,d:spec(s).r*1.7});
export const seasonControls = (s) => {
  const carousel = seasonCompartments(s) === 3;
  const shaker = shakerIndex(s), size = [.125, .17, .17, .25][shaker];
  const a = [{ part: 'spiceFill', xyz: world(s, REST.x, REST.y + [.151, .235, .235, .29][shaker], REST.z), w: size, d: size }];
  if (carousel) a.push({ part: 'spiceDial', xyz: world(s, DIAL.x, DIAL.y, DIAL.z), w: .085, d: .11 });
  return a;
};
export const seasonOutArea = s => stationArea(s, 'out', trayLayout(s,'out'));
export const seasonOutSpot = (s,i) => traySpot(s,'out',i);
export const seasonSlot = (s, i, turn = 0, hop = 0) => {
  const { n, orbit } = spec(s), a = i * (2 * Math.PI / n) + 0.25 + turn;
  return world(s, BOWL.x + Math.cos(a) * orbit, BOWL.floor + hop, BOWL.z + Math.sin(a) * orbit);
};

const steel = M(0xa6b8bf, { metalness: 0.50, roughness: 0.38, side: THREE.DoubleSide });
const frame = M(0x536539, { metalness: 0.23, roughness: 0.6 });
const dark = M(0x293832,{roughness:.71}), worn=M(0x889693,{metalness:.43,roughness:.75,side:THREE.DoubleSide});
const bronze = M(0xc89b58, { roughness: 0.46 }), yellow=M(0xe4b436,{roughness:.52});
const plastic = M(0xd0eef0,{transparent:true,opacity:.25,roughness:.22,depthWrite:false,side:THREE.DoubleSide});
const geometry=new Map(), selectorMaps=[1,2,3].map(n=>new THREE.MeshBasicMaterial({toneMapped:false,map:ctex(96,64,(c,w,h)=>{c.fillStyle='#28382b';c.fillRect(0,0,w,h);c.fillStyle='#f0d788';c.font='bold 45px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(n),w/2,h/2+2);})}));
function round(p,m,w,h,d,x,y,z,r=.008){
  const k=[w,h,d,r].join('/');
  if(!geometry.has(k))geometry.set(k,new RoundedBoxGeometry(w,h,d,2,r));
  return mesh(geometry.get(k),m,x,y,z,p);
}
function bolt(p,x,y,z){cyl(.009,.009,.012,steel,x,y,z,p,8);}
function buildBowl(p, level) {
  const g = new THREE.Group(), { x, z, floor, top } = BOWL;
  g.name=['Small mixing bowl','Stainless mixing bowl','Three-portion batch tray','Six-portion wide carousel tray'][level-1];
  if(level<=2){
    const r=bowls[0].r;
    round(g,level===1?dark:frame,2*r+.025,.031,2*r+.025,x,.945,z,.012);
    cyl(r-.035,r-.045,.022,level===1?worn:steel,x,floor-.011,z,g,36);
    const wall=new THREE.Mesh(new THREE.CylinderGeometry(r,r-.032,top-floor,36,1,true),level===1?worn:steel);
    wall.position.set(x,(floor+top)/2,z);wall.castShadow=true;g.add(wall);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(r,.012,8,36),steel);
    rim.rotation.x=-Math.PI/2;rim.position.set(x,top,z);g.add(rim);
  }else{
    // Bredare fysisk arbetsbricka med samma golvhöjd och varuspår som skålen.
    const w=level===3?.575:.726,d=level===3?.50:.635,h=top-floor;
    round(g,frame,w+.036,.032,d+.028,x,.94,z,.01);
    round(g,steel,w,.025,d,x,floor-.013,z,.012);
    for(const sign of [-1,1]){
      round(g,steel,w,.135,.022,x,floor+h/2,z+sign*(d/2-.011),.008);
      round(g,steel,.022,.135,d,x+sign*(w/2-.011),floor+h/2,z,.008);
      round(g,steel,w+.01,.019,.027,x,top,z+sign*(d/2-.008),.006);
      round(g,steel,.027,.019,d+.01,x+sign*(w/2-.008),top,z,.006);
      for(const q of [-1,1])bolt(g,x+sign*(w/2-.035),.968,z+q*(d/2-.035));
    }
    round(g,dark,.19,.021,.022,x,.996,z+d/2+.011,.006);
  }
  g.visible=false;p.add(g);return g;
}
function handle(g,r,h){
  const x=r+.025,y=h*.67;
  const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(r-.005,h*.82,0),new THREE.Vector3(x,h*.84,0),
    new THREE.Vector3(x+.018,y+.012,0),new THREE.Vector3(x+.045,y,0)
  ]),12,.012,8,false),steel);g.add(tube);
  round(g,frame,.10,.043,.041,x+.081,y,0,.017);
  round(g,yellow,.012,.042,.041,x+.128,y,0,.006);
}
function buildShaker(p, level) {
  const g=new THREE.Group(),rotor=new THREE.Group(),dial=new THREE.Group(),n=level===4?3:1;
  const r=[.059,.085,.108,.172][level-1],h=[.116,.20,.225,.28][level-1];
  g.name=['Salt Shaker 12','Large Salt Shaker 24','Batch Shaker 30','Carousel Shaker 3 x 60'][level-1];
  cyl(r+.007,r+.007,.026,level===1?worn:frame,0,.013,0,g,32);
  const bands=[],labels=[];
  if(n===1){
    cyl(r+.009,r+.009,.032,steel,0,h+.016,0,g,32);
    cyl(r,r,h-.023,plastic,0,(h+.025)/2,0,g,36);
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r-.012,r-.013,h-.062,28),M(0xffffff,{roughness:.96}));
    rotor.add(m);bands.push(m);
    if(level>1)handle(g,r,h);
    if(level===3){
      // Enkel stor behållare, med styrkrage och bred fot för batchverktyget.
      const ring=new THREE.Mesh(new THREE.TorusGeometry(r+.005,.008,8,32),frame);ring.rotation.x=-Math.PI/2;ring.position.y=.045;g.add(ring);
      for(const x of [-r*.83,r*.83])round(g,steel,.018,h-.045,.018,x,(h+.025)/2,0,.004);
      round(g,steel,.27,.025,.225,0,.014,0,.009);
    }
  }else{
    // Tre separata, synliga behållare på samma roterande karusell. Det gamla
    // munstycket och rotationen väljer ett fack; ingen ny logik eller resurs.
    cyl(r+.010,r+.012,.044,frame,0,.03,0,g,40);
    cyl(r+.009,r+.009,.026,steel,0,h+.017,0,g,40);
    const cr=.061,orbit=.10;
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3,x=Math.sin(a)*orbit,z=Math.cos(a)*orbit;
      const shell=cyl(cr,cr,h-.042,plastic,x,(h+.025)/2,z,rotor,28);
      shell.name='Separate seasoning reservoir '+(i+1);
      const m=cyl(cr-.008,cr-.009,h-.062,M(0xffffff,{roughness:.96}),x,0,z,rotor,24);
      bands.push(m);m.name='Visible spice reservoir fill '+(i+1);
      cyl(cr+.006,cr+.006,.021,steel,x,.037,z,rotor,28);
      cyl(cr+.005,cr+.005,.024,steel,x,h-.019,z,rotor,28);
      round(rotor,frame,.023,.023,.018,x,h-.016,z+cr*.8,.004);
    }
    cyl(.042,.042,.10,frame,0,.15,0,g,20);
    cyl(.031,.031,.034,frame,0,h+.048,0,g,18);
    handle(g,r,h);
  }
  g.add(rotor);
  // Öppningen är låst i locket; karusellen vrids så att bara ett fack matar den.
  cyl(r*.36,r*.43,.02,level===1?steel:bronze,0,h+.039,r*.42,g,14);
  for(const [x,z] of [[-.016,0],[.016,0],[0,-.015],[0,.015]])cyl(.005,.005,.002,dark,x,h+.05,r*.42+z,g,8);
  if(n>1){
    const axle=cyl(.022,.022,.12,steel,-.17,.169,.03,g,12);axle.rotation.z=Math.PI/2;
    dial.position.set(-.24,.172,.03);g.add(dial);
    const knob=cyl(.056,.056,.046,frame,0,0,0,dial,24);knob.rotation.z=Math.PI/2;
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,grip=box(.049,.009,.014,dark,0,.053*Math.cos(a),.053*Math.sin(a),dial);grip.rotation.x=a;
    }
    round(dial,yellow,.026,.008,.024,-.024,.039,0,.002);
    // Läsbar fast markering intill den riktiga selektorns axel.
    round(g,yellow,.016,.026,.021,-.207,.235,.03,.004);
    round(g,dark,.077,.049,.008,-.218,.247,.067,.004);
    for(let i=0;i<3;i++){
      const label=new THREE.Mesh(new THREE.PlaneGeometry(.067,.041),selectorMaps[i]);
      label.name='Selected compartment '+(i+1);label.position.set(-.218,.247,.074);label.visible=i===0;g.add(label);labels.push(label);
    }
  }
  g.position.set(REST.x,REST.y,REST.z);p.add(g);g.visible=false;
  return {g,rotor,dial,n,h,bands,labels,key:'',angle:0};
}
function buildDock(p,level){
  const g=new THREE.Group();p.add(g);g.name='Shaker rest level '+level;
  const w=[.22,.31,.405,.445][level-1],d=level>2?.37:.25;
  round(g,level===1?worn:steel,w,.028,d,REST.x-.036,REST.y-.014,REST.z,.008);
  if(level>=3){
    // Utrustningen står på bänken när den inte används, med ett litet
    // fast stöd bakom ströaren. Den rörliga ströaren behåller sin gamla bana.
    const rear=level===4?.208:.153;
    round(g,frame,.095,.24,.084,REST.x-.035,1.065,REST.z-rear,.012);
    round(g,frame,.22,.059,.089,REST.x+.022,1.155,REST.z-rear,.011);
    for(const x of [-.075,.075])bolt(g,REST.x+x,REST.y+.005,REST.z-rear+.013);
  }
  g.visible=false;return g;
}
export function buildSeasonWorkspace(s) {
  const p=s.mp,workspace=new THREE.Group();workspace.visible=false;p.add(workspace);
  const docks=[1,2,3,4].map(level=>buildDock(workspace,level));
  const jar=new THREE.Group(),lid=M(0xf4f3e7);
  cyl(.035,.035,.092,M(0xf2efe6),0,0,0,jar,14);
  cyl(.038,.038,.023,lid,0,.052,0,jar,14);
  p.add(jar);jar.visible=false;
  const shakers=[1,2,3,4].map(level=>buildShaker(p,level));
  s.seasonWorkspace={g:workspace,docks,bowls:[1,2,3,4].map(level=>buildBowl(p,level)),shakers,jar,lid,phase:0,mix:0,dust:0,pourDust:0};
}

// Endast butikens 3D-produktbilder har exempelportioner; inget förs in i spelstatus.
export function populateSeasoningPreview(s,p,level){
  const w=s.seasonWorkspace,idx=level-1;
  w.g.visible=true;w.jar.visible=false;
  for(const [i,d] of w.docks.entries())d.visible=i===idx;
  for(const [i,b] of w.bowls.entries())b.visible=i===idx;
  for(const [i,H] of w.shakers.entries()){
    H.g.visible=i===idx;
    H.bands.forEach((b,j)=>{b.visible=true;b.material.color.set(j===0?'#e5e6ee':j===1?'#e8b482':'#d7c890');b.scale.y=.8;b.position.y=.026+(H.h-.062)*b.scale.y/2;});
  }
  const item=(i,pos,stage)=>{const it={g:new THREE.Group(),shape:i,q:1,fl:0};setStage(it,stage);it.g.position.set(...pos);p.add(it.g);};
  for(const side of ['in','out']){
    const t=trayLayout(s,side);
    for(let i=0;i<Math.min(t.cap,3);i++)item(i,trayCell(t,i),side==='in'?3:4);
  }
  const local={...s,x:0,z:0,facing:0};
  for(let i=0;i<spec(s).n;i++)item(i+3,seasonSlot(local,i),3);
}

export function animateSeasonWorkspace(s, modern, dt) {
  const w=s.seasonWorkspace;
  w.g.visible=modern;
  const index=shakerIndex(s);
  const bowl=modern?w.bowls[index]:null;
  const H=modern?w.shakers[index]:null;
  w.docks.forEach((d,i)=>d.visible=modern&&i===index);
  if(modern)s.seasonBenchDetails?.update(index+1);
  for (const g of w.bowls) g.visible = g === bowl;
  for (const q of w.shakers) q.g.visible = q === H;
  if (!H) { w.jar.visible=false; return; }
  const cap=seasonCapacity(s), sel=s.data.sel, tub=s.data.tubs[sel], busy=s.wt>0 && !!s.busy && tub.n>0;
  const key=s.data.tubs.slice(0,H.n).map(t=>`${t.f}:${t.n}`).join('/');
  if (key !== H.key) {
    H.key=key;
    H.bands.forEach((g,i)=>{
      const t=s.data.tubs[i], ratio=Math.min(1,t.n/cap);
      g.visible=t.n>0;
      g.material.color.set(t.n>0 ? (t.f===0 ? '#e5e6ee' : FLAVORS[t.f].c) : '#929b98');
      g.scale.y=Math.max(.045,ratio);
      g.position.y=.026+(H.h-.062)*g.scale.y/2;
    });
  }
  H.labels.forEach((label,i)=>label.visible=i===sel);
  const a=-sel*2*Math.PI/H.n;
  H.angle+=Math.atan2(Math.sin(a-H.angle),Math.cos(a-H.angle))*(1-Math.exp(-dt*13));
  H.rotor.rotation.y=H.angle; H.dial.rotation.x=-H.angle;
  const u=1-Math.exp(-dt*16);
  w.mix += ((busy ? 1 : 0) - w.mix) * (1 - Math.exp(-dt * (busy ? 12 : 14)));
  if(w.mix < .004) w.mix = 0;
  if(busy || w.mix) w.phase+=dt;
  const shake=busy ? Math.sin(w.phase*25) : 0;
  H.g.position.x+=((busy? BOWL.x+.11+shake*.053:REST.x)-H.g.position.x)*u;
  H.g.position.y+=((busy? 1.54+Math.abs(shake)*.05:REST.y)-H.g.position.y)*u;
  H.g.position.z+=((busy? BOWL.z+.055:REST.z)-H.g.position.z)*u;
  H.g.rotation.z+=((busy? 2.55+shake*.16:0)-H.g.rotation.z)*u;
  if(busy) {
    if (H.g.rotation.z>2.2) w.dust+=dt;
    if(w.dust>.07) {
      w.dust=0;
      const lip=new THREE.Vector3(0,H.h+.05,.04).applyEuler(H.g.rotation).add(H.g.position);
      emit(...world(s,lip.x,lip.y,lip.z),pm.dust[tub.f],7,{s:.035,v:.18,vy:-.72,life:.29,size:.012});
    }
  }
  if(s.busy) [s.busy,...s.more].forEach((it,i)=>{
    const turn = w.mix * Math.sin(w.phase * 4 + i * .8) * .23;
    it.g.position.set(...seasonSlot(s,i,turn));
    it.g.rotation.set(0,i*.7,0);
    if(w.mix) mixChips(it,w.phase,w.mix,i); else resetChips(it);
  });
}

export function animateShakerRefill(s, pour, f, dt) {
  const w=s.seasonWorkspace, h=w.shakers[shakerIndex(s)].h;
  w.jar.visible=pour!==null;
  if(pour===null) { w.pourDust=0; return; }
  w.lid.color.set(FLAVORS[f].c);
  const tilt=Math.min(1,pour*6);
  w.jar.position.set(REST.x+.086,REST.y+h+.135,REST.z);
  w.jar.rotation.z=2.15*tilt;
  w.pourDust+=dt;
  if(tilt>.8&&w.pourDust>.05) {
    w.pourDust=0;
    emit(...world(s,REST.x,REST.y+h+.09,REST.z),pm.dust[f],3,{s:.02,v:.04,vy:-.55,life:.38,size:.021});
  }
}

export function startSeasonSlide(s,it,index,to) {
  const from=it.g.position.toArray(), { phase = 0, mix = 0 } = s.seasonWorkspace || {};
  it.seasonSlide={from,to,t:-index*.045,phase,mix,index,yaw:it.g.rotation.y};
  it.g.rotation.set(0,it.g.rotation.y,0);
  if(mix) mixChips(it,phase,mix,index);
  it.g.visible=true;
}
export function animateSeasonOutput(s,dt) {
  for(const it of s.ready ? [s.ready,...s.rdy] : []) {
    const f=it.seasonSlide;
    if(!f)continue;
    f.t+=dt;
    const u=Math.max(0,Math.min(1,f.t/.46)), t=u*u*(3-2*u);
    it.g.position.set(f.from[0]+(f.to[0]-f.from[0])*t,f.from[1]+(f.to[1]-f.from[1])*t+.265*Math.sin(Math.PI*u),f.from[2]+(f.to[2]-f.from[2])*t);
    it.g.rotation.y=f.yaw * (1-t);
    if(u>=1) { resetChips(it); delete it.seasonSlide; }
    else if(f.mix) mixChips(it,f.phase+u*.44,f.mix*(1-t),f.index);
  }
}
