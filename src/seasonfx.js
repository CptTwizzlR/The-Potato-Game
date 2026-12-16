// Manuell kryddning: samma positioner för utrustning, varor och sikte.
import * as THREE from 'three';
import { G } from './state.js';
import { productOf } from './products.js';
import { FLAVORS, TOOLS, UNSALTED } from './config.js';
import { M, box, cyl, ctex } from './engine.js';
import { emit, pm } from './particles.js';

const DRUM = { x: -0.13, z: 1.11, top: 1.16, floor: 1.01 };
const OUT = { x: 0.52, z: 1.10, y: 0.94, w: 0.44, d: 0.64 };
export const TUB_GAP = 0.18;
export const SEASON_TUBS = { x: -0.69, y: 0.948, z: 1.53, sx: 1.22, sy: 1.30, sz: 1.5 };
const variants = [
  { n: TOOLS.krydd.batch, r: 0.255, orbit: 0.137 },
  { n: TOOLS.krydd.up[0].batch, r: 0.34, orbit: 0.225 },
];
export const aimedSeasoning = (s) => !!s && s.k === 4 && s.d.id === 'krydd' && !!s.data && !s.data.tier && !G.lines[s.line.i].belt && productOf(s.line.i) === 'chips';
const spec = (s) => variants[s.data.tool?.lv ? 1 : 0];
const world = (s, x, y, z) => [s.x + x, y, s.z + z];
export const seasonWorkArea = (s) => s.data.tool
  ? { part: 'work', xyz: world(s, DRUM.x, DRUM.top, DRUM.z), w: spec(s).r * 1.78, d: spec(s).r * 1.65 }
  : { part: 'work', xyz: world(s, -0.20, 1.025, 1.05), w: 0.46, d: 0.40 };
export const seasonTubAt = (part) => /^refill[0-2]$/.test(part ?? '') ? Number(part.slice(-1)) : null;
export const seasonRefillAreas = (s) => s.data.tubs.map((_, i) => ({
  part: `refill${i}`, xyz: world(s, SEASON_TUBS.x + i * TUB_GAP * SEASON_TUBS.sx, SEASON_TUBS.y + .075 * SEASON_TUBS.sy, SEASON_TUBS.z),
  w: .17 * SEASON_TUBS.sx, d: .13 * SEASON_TUBS.sz,
}));
export const seasonOutArea = (s) => ({ part: 'out', xyz: world(s, OUT.x, OUT.y, OUT.z), w: OUT.w, d: OUT.d });
export const seasonOutSpot = (s, i) => world(s, OUT.x + (i % 2 - 0.5) * 0.207, OUT.y, OUT.z + (Math.floor(i / 2) - 1) * 0.202);
export const seasonSlot = (s, i, turn = 0, hop = 0) => {
  const { n, orbit } = spec(s), a = i * (2 * Math.PI / n) + 0.25 + turn;
  return world(s, DRUM.x + Math.cos(a) * orbit, DRUM.floor + hop, DRUM.z + Math.sin(a) * orbit);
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
function buildSeasonDrum(p, v) {
  const g = new THREE.Group(), { x, z, floor, top } = DRUM, { r } = v;
  box(2*r+0.075,0.05,2*r+0.025,frame,x,0.949,z,g);
  const disk = cyl(r-0.01,r-0.025,0.03,steel,x,floor-0.015,z,g);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r,r-.018,top-floor,36,1,true),M(0x95acac,{metalness:.37,roughness:.43,side:THREE.DoubleSide}));
  wall.position.set(x,(floor+top)/2,z); wall.castShadow=true; wall.receiveShadow=true; g.add(wall);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r,.012,8,36),frame);rim.rotation.x=-Math.PI/2;rim.position.set(x,top,z);g.add(rim);
  for(let i=0;i<v.n;i++){
    const a=2*Math.PI*i/v.n+.25;
    const mark=box(.07,.009,.012,bronze,Math.cos(a)*v.orbit,.017,Math.sin(a)*v.orbit,disk);
    mark.rotation.y=-a;
  }
  const crank = new THREE.Group();crank.position.set(x-r-.057,1.08,z);g.add(crank);
  box(.028,.145,.03,steel,0,.065,0,crank);
  const knob=cyl(.022,.022,.09,bronze,-.045,.136,0,crank,12);knob.rotation.z=Math.PI/2;
  g.visible=false;p.add(g);
  return {g,disk,crank,angle:0,last:0};
}
export function buildSeasonWorkspace(s) {
  const p=s.mp, workspace=new THREE.Group(), out=new THREE.Group();
  const tubMid = SEASON_TUBS.x + TUB_GAP * SEASON_TUBS.sx;
  box(.67,.034,.30,steel,tubMid,SEASON_TUBS.y-.017,1.50,workspace);
  for (const x of [tubMid-.245,tubMid+.245]) {
    const brace = box(.045,.047,.31,frame,x,.899,1.46,workspace);
    brace.rotation.x = -.12;
  }
  label('REFILL TUBS','#b6ddff',tubMid,.882,1.663,workspace);
  box(OUT.w,.028,OUT.d,steel,OUT.x,OUT.y-.014,OUT.z,out);
  for(const sign of [-1,1]) box(.015,.05,OUT.d,frame,OUT.x+sign*OUT.w/2,OUT.y+.018,OUT.z,out);
  box(OUT.w,.045,.02,frame,OUT.x,OUT.y+.016,OUT.z+OUT.d/2,out);
  label('OUT','#b4f7bd',OUT.x,OUT.y-.025,OUT.z+OUT.d/2+.015,out);
  workspace.add(out);workspace.visible=false;p.add(workspace);
  s.seasonWorkspace={g:workspace,out,drums:variants.map(v=>buildSeasonDrum(p,v))};
}
export function showSeasonWorkspace(s, modern, hasTool) {
  const w=s.seasonWorkspace;
  w.g.visible=modern;w.out.visible=!s.data.sout;
  const drum=modern && hasTool ? w.drums[s.data.tool?.lv ? 1 : 0] : null;
  for(const h of w.drums)h.g.visible=h===drum;
  return drum;
}
export function animateSeasonDrum(s,h,dt) {
  const turn=s.cr||0;
  h.angle+=(turn*Math.PI*2-h.angle)*(1-Math.exp(-dt*12));
  h.crank.rotation.x=-h.angle;h.disk.rotation.y=-h.angle*.28;
  if(s.busy) [s.busy,...s.more].forEach((it,i)=>{
    const bump=Math.abs(Math.sin(h.angle*2+i))*.026*(s.wt>0 ? 1:0);
    it.g.position.set(...seasonSlot(s,i,h.angle*.28,bump));
    it.g.rotation.y=h.angle*.28+i;
  });
  if(s.busy&&turn!==h.last) {
    const t=s.data.tubs?.[s.data.sel], f=t?.n ? t.f : UNSALTED;
    if(f!==UNSALTED)emit(s.x+DRUM.x,DRUM.top,s.z+DRUM.z,pm.dust[f],5,{s:.07,v:.22,vy:.6,g:6,life:.46,size:.025});
  }
  h.last=turn;
}
export function startSeasonSlide(s,it,index,to) {
  const d=s.seasonWorkspace?.drums[s.data.tool?.lv ? 1 : 0];
  const from=s.data.tool ? seasonSlot(s,index,(d?.angle||0)*.28) : world(s,-.20,1.015,1.05);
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
