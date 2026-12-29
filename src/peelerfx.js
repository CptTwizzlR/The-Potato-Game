import { trayLayout, traySpot, trayCell } from './station-space.js';
import {potato,skinFor,flesh,peelProgress} from './potato.js';
import { stationPoint as xyz, stationArea, stationYaw } from './station-space.js';
// Modeller och animationer för manuell skalning. Måtten delas med siktet och varornas placering.
import * as THREE from 'three';
import { M, mat, box, cyl, mesh, ctex } from './engine.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { emit, pm } from './particles.js';
import { TOOLS } from './config.js';

const DRUM = { x: -0.075, z: 0.99, y: 1.035, rim: 1.175 };
const BOARD = { x: 0, y: 0.947, z: 1.05, w: 0.55, d: 0.41 };
const SMALL = { n: TOOLS.skal.batch, r: 0.29, orbit: 0.14, w: 0.28, d: 0.68, cols: 1 };
const LARGE = { n: TOOLS.skal.up[0].batch, r: 0.375, orbit: 0.244, w: 0.46, d: 0.68, cols: 2 };
const spec = (s) => s.data.tool?.lv ? LARGE : SMALL;
const area = (s, part, p, w = p.w, d = p.d) => stationArea(s, part, { ...p, w, d });

export function peelerWorkArea(s) {
  const d = spec(s).r * 1.82;
  return s.data.tool ? area(s, 'work', { ...DRUM, y: DRUM.rim }, d, d) : area(s, 'work', BOARD);
}
export const peelerCatchArea = s => area(s, 'out', trayLayout(s,'out'));
export const peelerBoard = (s) => xyz(s, BOARD.x, BOARD.y, BOARD.z);
export const peelerCatch = (s,i) => traySpot(s,'out',i);

function slot(s, i, spin = 0, bob = 0) {
  const { n, orbit } = spec(s), a = Math.PI * 2 * (i % n) / n + spin + Math.PI / 12;
  return xyz(s, DRUM.x + Math.cos(a) * orbit, DRUM.y + bob, DRUM.z + Math.sin(a) * orbit);
}
export const peelerInputSlot = (s, i) => slot(s, i);

const metal = M(0x9caab5, { side: THREE.DoubleSide, metalness: 0.5, roughness: 0.35 });
const frame = M(0x687746, { metalness: 0.28, roughness: 0.48 });
const darkFrame=M(0x354037,{metalness:.27,roughness:.65});
const abrasive = M(0x62615b, { roughness: 0.98 });
const amber = M(0xe4b436, { roughness: 0.48 });
const boardWood = M(0xffffff, { metalness: 0, roughness: 0.86,map:ctex(256,128,c=>{
  for(let i=0;i<8;i++){c.fillStyle=['#bc8651','#cc9962','#d4a36a'][i%3];c.fillRect(0,i*16,256,16);}
  for(let i=0;i<16;i++){c.strokeStyle='rgba(84,42,18,.18)';c.beginPath();for(let x=0;x<=256;x+=8)c.lineTo(x,4+i*8+Math.sin(x*.042+i)*1.5);c.stroke();}
}) });
const glass=M(0xc0d5d7,{side:THREE.DoubleSide,transparent:true,opacity:.13,depthWrite:false,roughness:.16,metalness:.05});
const peelSkin=M(0xae804e,{metalness:0,roughness:.9}),peelFlesh=M(0xe3c68a,{metalness:0,roughness:.82});
const geoms=new Map();
const geo=(key,make)=>{if(!geoms.has(key))geoms.set(key,make());return geoms.get(key);};
const round=(p,m,x,y,z,w,h,d,r=.012)=>mesh(geo([w,h,d,r].join('/'),()=>new RoundedBoxGeometry(w,h,d,2,r)),m,x,y,z,p);
function peelStrips(p,x,y,z,count=9,spread=1){
  const g=new THREE.Group();g.name='Decorative peel scraps';p.add(g);
  for(let i=0;i<count;i++){
    const a=i*2.399963,rr=(.035+.018*(i%4))*spread;
    // Lätt böjda remsor med skalsida och ljus insida. Endast dekor vid arbete.
    const geom=geo('peel-strip:'+i%3,()=>new THREE.TorusGeometry(.026+(i%3)*.008,.0045,5,9,Math.PI*.78));
    const o=mesh(geom,i%2?peelFlesh:peelSkin,x+Math.sin(a)*rr,y+(i%3)*.006,z+Math.cos(a)*rr,g);
    o.rotation.set(-1.35+(i%3)*.25,a,a*.32);o.scale.setScalar(spread);
  }
  g.visible=false;return g;
}
function catchTray(p,x,y,z,w,d){
  const g=new THREE.Group();g.name='Peel catch tray';p.add(g);
  round(g,metal,x,y+.012,z,w,.024,d,.008);
  for(const s of [-1,1]){
    round(g,metal,x+s*(w/2-.009),y+.041,z,.018,.063,d,.007);
    round(g,metal,x,y+.041,z+s*(d/2-.009),w,.063,.018,.007);
  }
  for(const q of [-1,1])round(g,darkFrame,x+q*w*.22,y+.058,z+d/2,.065,.016,.018,.005);
  return {g,scraps:peelStrips(g,x,y+.031,z,9,Math.min(1,d/.28,w/.28))};
}
export function buildPeelCatch(p){
  const r=catchTray(p,-.488,.923,1.0,.29,.26);
  r.g.peelScraps=r.scraps;
  return r.g;
}
export function buildPeelingBoard(p) {
  const g = new THREE.Group();g.name='Manual peeling board';
  const base=round(g,boardWood,BOARD.x,BOARD.y-.0135,BOARD.z,BOARD.w,.027,BOARD.d,.012);
  const lip=box(BOARD.w-.06,.005,.006,mat.wood,BOARD.x,BOARD.y+.001,BOARD.z-BOARD.d/2+.035,g);
  const improved=new THREE.Group();g.add(improved);
  // Tunn grön förbättrad bas och halksäkra kantlister. Samma brädyta.
  round(improved,frame,0,BOARD.y-.020,BOARD.z,BOARD.w+.075,.023,BOARD.d+.065,.018);
  for(const q of [-1,1]){
    round(improved,frame,q*(BOARD.w/2+.018),BOARD.y-.002,BOARD.z,.034,.018,BOARD.d,.010);
    round(improved,darkFrame,q*(BOARD.w/2+.018),BOARD.y+.009,BOARD.z,.022,.008,.18,.004);
  }
  const scraps=peelStrips(g,.17,BOARD.y+.003,BOARD.z+.105,5,.65);
  improved.visible=false;p.add(g);
  return {g,improved,scraps,update(level,working){improved.visible=level>=2;scraps.visible=!!working;}};
}

const OPEN = 0.49, EXIT = Math.PI / 2;
const aroundDrum = (r, y, theta = EXIT) => [DRUM.x + Math.sin(theta) * r, y, DRUM.z + Math.cos(theta) * r];
const channel = ({r}) => ({gate:aroundDrum(r-.016, DRUM.y+.045)});

function buildCrankPeeler(p, spec) {
  const g = new THREE.Group();
  const { x, z, y, rim } = DRUM, { r } = spec;
  round(g,frame,x,.947,z,2*r+.09,.047,.59,.010);
  for (const xx of [-r * 0.78, r * 0.78]) for (const zz of [-0.23, 0.23]) {
    round(g,frame,x+xx,.969,z+zz,.073,.095,.075,.009);
    round(g,darkFrame,x+xx,.93,z+zz,.108,.018,.098,.005);
  }
  cyl(r - 0.02, r - 0.045, 0.042, metal, x, y - 0.021, z, g);
  const disk = cyl(r - 0.022, r - 0.022, 0.015, abrasive, x, y - 0.007, z, g);
  for (let i = 0; i < 10; i++) {
    const t = i * Math.PI / 5;
    const rib = box(0.07, 0.008, 0.008, metal, Math.cos(t) * r * 0.72, 0.01, Math.sin(t) * r * 0.72, disk);
    rib.rotation.y = -t;
  }
  // Den verkliga lodräta öppna trumman behåller alla 3/6 positioner.
  // Ett krökt inspektionsglas i den främre sidan visar tumlingen, det
  // högra urtaget och luckan är oförändrade för utmatningen.
  const start=EXIT+OPEN,end=start+Math.PI*2-OPEN*2,frontA=Math.PI*2-.82,frontB=Math.PI*2+.82;
  const arc=(a,b,m,name)=>{
    const shell=mesh(geo(['drum-shell',r,a,b].join('/'),()=>new THREE.CylinderGeometry(r,r-.025,rim-y,32,1,true,a,b-a)),m,x,(y+rim)/2,z,g);
    shell.name=name;if(m===glass)shell.castShadow=false;return shell;
  };
  arc(start,frontA,metal,'Crank peeler stainless drum');
  arc(frontA,frontB,glass,'Crank peeler inspection window');
  arc(frontB,end,metal,'Crank peeler stainless drum');
  const lip = new THREE.Mesh(geo(['drum-lip',r].join('/'),()=>new THREE.TorusGeometry(r,.013,8,40,Math.PI*2-OPEN*2)),frame);
  lip.rotation.set(-Math.PI/2,0,EXIT+OPEN-Math.PI/2);lip.position.set(x,rim,z);g.add(lip);
  const bottomRing=new THREE.Mesh(geo(['drum-bottom-ring',r].join('/'),()=>new THREE.TorusGeometry(r-.012,.010,8,40,Math.PI*2-OPEN*2)),metal);
  bottomRing.rotation.copy(lip.rotation);bottomRing.position.set(x,y+.005,z);g.add(bottomRing);
  for(const a of [frontA,frontB,EXIT-OPEN,EXIT+OPEN]){
    const [postX,postY,postZ]=aroundDrum(r,(rim+y)/2,a);
    box(.026,.14,.032,frame,postX,postY,postZ,g).rotation.y=a;
  }
  for(let i=0;i<6;i++){
    const a=frontA+(frontB-frontA)*i/5;
    for(const yy of [y+.017,rim-.016]){
      const [bx,by,bz]=aroundDrum(r+.003,yy,a);
      const bolt=cyl(.007,.007,.008,metal,bx,by,bz,g,10);bolt.rotation.set(Math.PI/2,0,-a);
    }
  }
  // Gul säkerhetslist längs den främre ramen. Tunna grepp/ventdetaljer,
  // inga motorer eller automatiska arbetsdelar.
  for(const a of [frontA,frontB]){
    const [bx,by,bz]=aroundDrum(r,(rim+y)/2,a);
    box(.030,.104,.019,amber,bx,by,bz,g).rotation.y=a;
  }
  // Skal samlas i en dekorativ fångbricka på framsidan, inte i OUT-bufferten.
  const catchPan=catchTray(g,x,.921,z+r+.055,Math.min(.37,r*1.04),.16);
  const chute=round(g,metal,x,y-.061,z+r-.038,Math.min(.29,r*.88),.015,.15,.004);
  chute.rotation.x=.22;
  // Liten reservbräda vid utgången för visuellt sammanhang med putsningen.
  // Den riktiga spot-trim-tekniken använder fortfarande sina befintliga platser.
  round(g,boardWood,.38,.937,1.39,.13,.026,.16,.009);
  const knife=new THREE.Group();knife.position.set(.38,.956,1.39);knife.rotation.y=Math.PI/2;knife.scale.setScalar(.68);g.add(knife);
  round(knife,frame,.025,.012,0,.087,.019,.023,.009);box(.071,.004,.026,metal,-.052,.008,0,knife);
  const route = channel(spec), hinge = new THREE.Group(), flap = new THREE.Group();
  hinge.position.set(...route.gate); hinge.rotation.y = EXIT; g.add(hinge); hinge.add(flap);
  box(2 * Math.sin(OPEN) * r - 0.014, 0.096, 0.019, frame, 0, 0.048, 0, flap);
  box(0.10, 0.016, 0.024, amber, 0, 0.078, 0.018, flap);
  // Vevänden sitter mittemot utmatningen så att den inte skymmer potatisarna.
  const axleX = x - r - 0.06;
  round(g,frame,axleX+.02,1.14,z,.105,.113,.13,.012);
  const axle = cyl(0.034, 0.034, 0.11, metal, axleX - 0.035, 1.14, z, g, 16);
  axle.rotation.z = Math.PI / 2;
  const crank = new THREE.Group(); crank.position.set(axleX - 0.074, 1.14, z); g.add(crank);
  box(0.022, 0.164, 0.026, metal, 0, 0.073, 0, crank);
  const handle=round(crank,darkFrame,-.04,.15,0,.103,.049,.048,.022);
  const collar=cyl(.027,.027,.014,amber,.015,.15,0,crank,16);collar.rotation.z=Math.PI/2;

  p.add(g);
  return { g, crank, disk, flap, scraps:catchPan.scraps, ang: 0, last: 0 };
}

export const buildCrankPeelers = (p) => [SMALL, LARGE].map((v) => buildCrankPeeler(p, v));

const mix = (a, b, t) => a.map((v, j) => v + (b[j] - v) * t);
const ease = (dt, k) => 1 - Math.exp(-k * dt);
const modelOf = (s) => s.peelerModels?.[s.data.tool?.lv ? 1 : 0];

export function startPeelerRoll(s, it, index, to) {
  const model = modelOf(s), route = channel(spec(s));
  it.peelRoll = {
    from: slot(s, index, (model?.ang || 0) * 0.36),
    gate: xyz(s, ...route.gate),
    delay: 0.075 * index,
    t: 0,
    to,
  };
  it.g.position.set(...it.peelRoll.from);
  it.g.rotation.set(0, 0, 0);
  it.g.visible = true;
}

function roll(s, it, dt) {
  const f = it.peelRoll;
  if (!f) return;
  f.t += dt;
  const t = f.t - f.delay;
  if (t <= 0) return;
  const u = Math.min(1,t/.58);
  const path = u < .35 ? mix(f.from,f.gate,u/.35) : mix(f.gate,f.to,(u-.35)/.65);
  path[1] += .19*Math.sin(Math.PI*u);
  it.g.position.set(...path);
  it.g.rotation.set(0,stationYaw(s),0);
  if (u===1) delete it.peelRoll;
}

export function animateCrankPeeler(s, h, dt) {
  const turn = s.cr || 0;
  h.ang += (turn * Math.PI * 2 - h.ang) * ease(dt, 13);
  h.crank.rotation.x = -h.ang;
  h.disk.rotation.y = -h.ang * 0.7;
  if(h.scraps)h.scraps.visible=!!s.busy&&turn>0;
  const stepping = performance.now() / 1000 - (s.crT ?? -9) < 0.42;
  // Alla potatisar har samma grundvinkel så att avståndet mellan dem är konstant under vevningen.
  if (s.busy) [s.busy, ...s.more].forEach((it, i) => {
    const a = h.ang * 0.36;
    const bob = stepping ? Math.abs(Math.sin(h.ang * 1.5 + i * 0.8)) * 0.054 : 0;
    it.g.position.set(...slot(s, i, a, bob));
    it.g.rotation.y = stationYaw(s) + a + i;

  });
  const result = s.ready ? [s.ready, ...s.rdy] : [];
  const unloading = result.some((it) => it.peelRoll);
  h.flap.rotation.x += ((unloading ? Math.PI / 2 : 0) - h.flap.rotation.x) * ease(dt, 18);
  for (const it of result) roll(s, it, dt);
  if (turn !== h.last && stepping) emit(...xyz(s, DRUM.x, DRUM.rim, DRUM.z), pm.peel, 2, {
    s: 0.05, v: 0.3, vy: 0.6, g: 9, life: 0.4, size: 0.03,
  });
  h.last = turn;
}

// Endast butikens 3D-produktbilder: använd riktiga potatisgeometrier där
// de verkliga spelobjekten skulle stå. Ingen falsk vara i världen eller G.
export function populatePeelingPreview(s,p,level){
  const local={...s,x:0,z:0,facing:0};
  const item=(i,pos,progress=0,peeled=false)=>{
    const g=new THREE.Group();g.position.set(...pos);p.add(g);
    const m=new THREE.Mesh(potato(i).whole,peeled?flesh:skinFor('russet'));g.add(m);
    if(progress>0)peelProgress({g,stage:0,shape:i},progress);
  };
  for(const side of ['in','out']){
    const t=trayLayout(local,side);
    for(let i=0;i<3;i++)item(i, trayCell(t,i),0,side==='out');
  }
  if(level>=3){const n=spec(local).n;for(let i=0;i<n;i++)item(i+3,slot(local,i),.20+(i%3)*.18);}
  else item(4,[BOARD.x,BOARD.y,BOARD.z],.52);
}
