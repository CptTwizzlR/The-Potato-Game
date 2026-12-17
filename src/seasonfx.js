// Manuell kryddning: samma positioner för utrustning, varor och sikte.
import * as THREE from 'three';
import { G } from './state.js';
import { productOf } from './products.js';
import { FLAVORS, TOOLS, CONSUME } from './config.js';
import { M, box, cyl, ctex } from './engine.js';
import { emit, pm } from './particles.js';

const BOWL = { x: -0.13, z: 1.04, top: 1.11, floor: 0.975 };
const OUT = { x: 0.52, z: 1.10, y: 0.94, w: 0.44, d: 0.64 };
export const TUB_GAP = 0.18;
const REST = { x: -0.65, y: .948, z: 1.4 };
const DIAL = { x: -.89, y: 1.12, z: 1.43 };
const bowls = [
  { n: 1, r: .235, orbit: 0 },
  { n: TOOLS.krydd.batch, r: 0.255, orbit: 0.137 },
  { n: TOOLS.krydd.up[0].batch, r: 0.34, orbit: 0.225 },
];
export const aimedSeasoning = (s) => !!s && s.k === 4 && s.d.id === 'krydd' && !!s.data && !s.data.tier && !G.lines[s.line.i].belt && productOf(s.line.i) === 'chips';
const spec = (s) => bowls[s.data.tool ? (s.data.tool.lv ? 2 : 1) : 0];
export const seasonCompartments = (s) => s.data.tool?.lv ? 3 : 1;
export const seasonCapacity = (s) => !aimedSeasoning(s) ? CONSUME.hopper : seasonCompartments(s) === 3 ? CONSUME.carousel : CONSUME.shaker;
export const isSeasonRefill = (part) => part === 'spiceFill';
const world = (s, x, y, z) => [s.x + x, y, s.z + z];
export const seasonWorkArea = (s) => ({
  part: 'work', xyz: world(s, BOWL.x, BOWL.top, BOWL.z), w: spec(s).r * 1.8, d: spec(s).r * 1.7,
});
export const seasonControls = (s) => {
  const carousel = seasonCompartments(s) === 3;
  const a = [{ part: 'spiceFill', xyz: world(s, REST.x, REST.y + (carousel ? .29 : .235), REST.z),
    w: carousel ? .25 : .17, d: carousel ? .25 : .17 }];
  if (carousel) a.push({ part: 'spiceDial', xyz: world(s, DIAL.x, DIAL.y, DIAL.z), w: .085, d: .11 });
  return a;
};
export const seasonOutArea = (s) => ({ part: 'out', xyz: world(s, OUT.x, OUT.y, OUT.z), w: OUT.w, d: OUT.d });
export const seasonOutSpot = (s, i) => world(s, OUT.x + (i % 2 - 0.5) * 0.207, OUT.y, OUT.z + (Math.floor(i / 2) - 1) * 0.202);
export const seasonSlot = (s, i, turn = 0, hop = 0) => {
  const { n, orbit } = spec(s), a = i * (2 * Math.PI / n) + 0.25 + turn;
  return world(s, BOWL.x + Math.cos(a) * orbit, BOWL.floor + hop, BOWL.z + Math.sin(a) * orbit);
};

const steel = M(0x9caeb2, { metalness: 0.42, roughness: 0.43 });
const frame = M(0x344c47, { metalness: 0.23, roughness: 0.6 });
const bronze = M(0xc89b58, { roughness: 0.46 });
const label = (tag, ink, x, y, z, p) => {
  const t = ctex(256,64,(c,w,h)=>{
    c.fillStyle = '#172921'; c.fillRect(0,0,w,h);
    c.font = 'bold 31px sans-serif'; c.fillStyle = ink;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tag,w/2,h/2+1);
  });
  const a = new THREE.Mesh(new THREE.PlaneGeometry(0.34,0.085), new THREE.MeshBasicMaterial({ map:t }));
  a.position.set(x,y,z); a.rotation.x = -0.43; p.add(a);
};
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

function buildShaker(p, n) {
  const g = new THREE.Group(), rotor = new THREE.Group(), dial = new THREE.Group();
  const r = n === 1 ? .085 : .138, h = n === 1 ? .20 : .25;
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
  const p=s.mp, workspace=new THREE.Group(), out=new THREE.Group();
  box(.44,.028,.37,steel,REST.x-.035,REST.y-.014,REST.z,workspace);
  label('REFILL SHAKER','#b6ddff',REST.x,.889,REST.z+.20,workspace);
  box(OUT.w,.028,OUT.d,steel,OUT.x,OUT.y-.014,OUT.z,out);
  for(const sign of [-1,1]) box(.015,.05,OUT.d,frame,OUT.x+sign*OUT.w/2,OUT.y+.018,OUT.z,out);
  box(OUT.w,.045,.02,frame,OUT.x,OUT.y+.016,OUT.z+OUT.d/2,out);
  label('OUT','#b4f7bd',OUT.x,OUT.y-.025,OUT.z+OUT.d/2+.015,out);
  workspace.add(out); workspace.visible=false; p.add(workspace);
  const jar = new THREE.Group(), lid = M(0xf4f3e7);
  cyl(.035,.035,.092,M(0xf2efe6),0,0,0,jar,14);
  cyl(.038,.038,.023,lid,0,.052,0,jar,14);
  p.add(jar); jar.visible=false;
  const shakers = [buildShaker(p,1), buildShaker(p,3)];
  s.seasonWorkspace={g:workspace,out,bowls:bowls.map(v=>buildBowl(p,v)),shakers,jar,lid,phase:0,dust:0,pourDust:0};
}

export function animateSeasonWorkspace(s, modern, dt) {
  const w=s.seasonWorkspace;
  w.g.visible=modern; w.out.visible=!s.data.sout;
  const bowl = modern ? w.bowls[bowls.indexOf(spec(s))] : null;
  const H = modern ? w.shakers[seasonCompartments(s) === 1 ? 0 : 1] : null;
  for (const g of w.bowls) g.visible = g === bowl;
  for (const q of w.shakers) q.g.visible = q === H;
  if (!H) { w.jar.visible=false; return; }
  const cap=seasonCapacity(s), sel=s.data.sel, tub=s.data.tubs[sel], busy=s.wt>0 && !!s.busy && tub.n>0;
  const key=s.data.tubs.slice(0,H.n).map(t=>`${t.f}:${t.n}`).join('/');
  if (key !== H.key) {
    H.key=key;
    H.bands.forEach((g,i)=>{
      const t=s.data.tubs[i], ratio=t.n/cap;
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
  if(busy) w.phase+=dt;
  const shake=busy ? Math.sin(w.phase*25) : 0;
  H.g.position.x+=((busy? BOWL.x+.11+shake*.053:REST.x)-H.g.position.x)*u;
  H.g.position.y+=((busy? 1.32+Math.abs(shake)*.05:REST.y)-H.g.position.y)*u;
  H.g.position.z+=((busy? BOWL.z+.055:REST.z)-H.g.position.z)*u;
  H.g.rotation.z+=((busy? 2.55+shake*.16:0)-H.g.rotation.z)*u;
  if(busy) {
    w.dust+=dt;
    if(w.dust>.07) {
      w.dust=0;
      emit(s.x+BOWL.x+.02,1.26,s.z+BOWL.z+.07,pm.dust[tub.f],5,{s:.09,v:.11,vy:-.8,life:.45,size:.025});
    }
  }
  if(s.busy) [s.busy,...s.more].forEach((it,i)=>{
    const hop=busy ? Math.abs(Math.sin(w.phase*11+i))*.038 : 0;
    it.g.position.set(...seasonSlot(s,i,busy? w.phase*.62 : 0,hop));
    it.g.rotation.y=i+(busy? w.phase:0);
  });
}

export function animateShakerRefill(s, pour, f, dt) {
  const w=s.seasonWorkspace, h=w.shakers[seasonCompartments(s)===1 ? 0 : 1].h;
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
  const from=seasonSlot(s,index,(s.seasonWorkspace?.phase||0)*.62);
  it.seasonSlide={from,to,t:-index*.045};
  it.g.position.set(...from);
  it.g.visible=true;
}
export function animateSeasonOutput(s,dt) {
  for(const it of s.ready ? [s.ready,...s.rdy] : []) {
    const f=it.seasonSlide;
    if(!f)continue;
    f.t+=dt;
    const u=Math.max(0,Math.min(1,f.t/.46)), t=u*u*(3-2*u);
    it.g.position.set(f.from[0]+(f.to[0]-f.from[0])*t,f.from[1]+(f.to[1]-f.from[1])*t+.11*Math.sin(Math.PI*u),f.from[2]+(f.to[2]-f.from[2])*t);
    if(u>=1)delete it.seasonSlide;
  }
}
