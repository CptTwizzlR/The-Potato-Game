import { trayLayout, traySpot, stationArea } from './station-space.js';
// Manuell kryddning: samma positioner för utrustning, varor och sikte.
import * as THREE from 'three';
import { G } from './state.js';
import { productOf } from './products.js';
import { FLAVORS, TOOLS, CONSUME, STARTER_TOOLS, STARTER_SHAKER_CAPACITY } from './config.js';
import { M, box, cyl, ctex } from './engine.js';
import { emit, pm } from './particles.js';
import { mixChips, resetChips } from './chipfx.js';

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
const shakerIndex = (s) => seasonCompartments(s) === 3 ? 2 : s.data.tool || s.data.starterTool ? 1 : 0;
export const isSeasonRefill = (part) => part === 'spiceFill';
const world = (s, x, y, z) => [s.x + x, y, s.z + z];
export const seasonWorkArea = (s) => ({
  part: 'work', xyz: world(s, BOWL.x, BOWL.top, BOWL.z), w: spec(s).r * 1.8, d: spec(s).r * 1.7,
});
export const seasonControls = (s) => {
  const carousel = seasonCompartments(s) === 3;
  const a = [{ part: 'spiceFill', xyz: world(s, REST.x, REST.y + [0.151, 0.235, 0.29][shakerIndex(s)], REST.z),
    w: carousel ? .25 : shakerIndex(s) ? .17 : .125, d: carousel ? .25 : shakerIndex(s) ? .17 : .125 }];
  if (carousel) a.push({ part: 'spiceDial', xyz: world(s, DIAL.x, DIAL.y, DIAL.z), w: .085, d: .11 });
  return a;
};
export const seasonOutArea = s => stationArea(s, 'out', trayLayout(s,'out'));
export const seasonOutSpot = (s,i) => traySpot(s,'out',i);
export const seasonSlot = (s, i, turn = 0, hop = 0) => {
  const { n, orbit } = spec(s), a = i * (2 * Math.PI / n) + 0.25 + turn;
  return world(s, BOWL.x + Math.cos(a) * orbit, BOWL.floor + hop, BOWL.z + Math.sin(a) * orbit);
};

const steel = M(0x9caeb2, { metalness: 0.42, roughness: 0.43 });
const frame = M(0x344c47, { metalness: 0.23, roughness: 0.6 });
const bronze = M(0xc89b58, { roughness: 0.46 });
function buildBowl(p, v) {
  const g = new THREE.Group(), { x, z, floor, top } = BOWL, { r } = v;
  box(2*r+.045, .045, 2*r+.03, frame, x, .945, z, g);
  cyl(r-.035, r-.045, .022, steel, x, floor-.011, z, g, 36);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r-.032, top-floor, 36, 1, true),
    M(0x95acac, { metalness: .37, roughness: .43, side: THREE.DoubleSide }));
  wall.position.set(x, (floor+top)/2, z); wall.castShadow = true; g.add(wall);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r,.012,8,36), frame);
  rim.rotation.x = -Math.PI/2; rim.position.set(x, top, z); g.add(rim);
  g.visible = false; p.add(g); return g;
}

function buildShaker(p, n, starter = false) {
  const g = new THREE.Group(), rotor = new THREE.Group(), dial = new THREE.Group();
  const r = starter ? .059 : n === 1 ? .085 : .138, h = starter ? .116 : n === 1 ? .20 : .25;
  cyl(r+.007,r+.007,.026,frame,0,.013,0,g,32);
  cyl(r+.009,r+.009,.032,steel,0,h+.016,0,g,32);
  cyl(r,r,h-.023,M(0xd0eef0,{ transparent:true, opacity:.22, roughness:.25, depthWrite:false }),0,(h+.025)/2,0,g,36);
  const bands = [];
  const step = 2 * Math.PI / n;
  for (let i=0; i<n; i++) {
    const start = step*i - step/2, gap = n === 1 ? 0 : .055, material = M(0xffffff, { roughness: .96, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r-.012,r-.013,h-.062,28,1,false,start+gap,step-gap*2), material);
    rotor.add(m); bands.push(m);
    if (n > 1) {
      const partition = box(.008, h-.04, r-.012, steel, 0, (h+.025)/2, 0, rotor);
      partition.rotation.y = start;
      partition.position.x = Math.sin(start)*(r-.017)/2;
      partition.position.z = Math.cos(start)*(r-.017)/2;
    }
  }
  g.add(rotor);
  // Öppningen är låst i locket; karusellen vrids så att bara ett fack matar den.
  cyl(r*.36,r*.43,.02,bronze,0,h+.039,r*.42,g,14);
  for (const [x,z] of [[-.016,0],[.016,0],[0,-.015],[0,.015]]) cyl(.005,.005,.002,frame,x,h+.05,r*.42+z,g,8);
  if (n > 1) {
    const axle = cyl(.022,.022,.12,steel,-.17,.169,.03,g,12); axle.rotation.z = Math.PI/2;
    dial.position.set(-.24,.172,.03); g.add(dial);
    const knob = cyl(.056,.056,.046,bronze,0,0,0,dial,16); knob.rotation.z = Math.PI/2;
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3, grip=box(.049,.009,.014,frame,0,.053*Math.cos(a),.053*Math.sin(a),dial);
      grip.rotation.x=a;
    }
  }
  g.position.set(REST.x,REST.y,REST.z); p.add(g); g.visible=false;
  return { g, rotor, dial, n, h, bands, key:'', angle:0 };
}

export function buildSeasonWorkspace(s) {
  const p=s.mp, workspace=new THREE.Group();
  box(.445,.028,.37,steel,REST.x-.036,REST.y-.014,REST.z,workspace);
  workspace.visible=false; p.add(workspace);
  const jar = new THREE.Group(), lid = M(0xf4f3e7);
  cyl(.035,.035,.092,M(0xf2efe6),0,0,0,jar,14);
  cyl(.038,.038,.023,lid,0,.052,0,jar,14);
  p.add(jar); jar.visible=false;
  const shakers = [buildShaker(p,1,true), buildShaker(p,1), buildShaker(p,3)];
  s.seasonWorkspace={g:workspace,bowls:bowls.map(v=>buildBowl(p,v)),shakers,jar,lid,phase:0,mix:0,dust:0,pourDust:0};
}

export function animateSeasonWorkspace(s, modern, dt) {
  const w=s.seasonWorkspace;
  w.g.visible=modern;
  const bowl = modern ? w.bowls[bowls.indexOf(spec(s))] : null;
  const H = modern ? w.shakers[shakerIndex(s)] : null;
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
      emit(s.x+lip.x,lip.y,s.z+lip.z,pm.dust[tub.f],7,{s:.035,v:.18,vy:-.72,life:.29,size:.012});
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
    emit(s.x+REST.x,REST.y+h+.09,s.z+REST.z,pm.dust[f],3,{s:.02,v:.04,vy:-.55,life:.38,size:.021});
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
