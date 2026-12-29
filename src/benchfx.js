import { setStage } from "./items.js";
import { pctColor } from './washing-rules.js';
import { fryTechniqueView, raisedCartonBag, washPct } from './logic.js';
import { starterToolActive, manualStationLevel } from './config.js';
import {buildInspectionModels,populateInspectionPreview,INSPECTION_RINSE,INSPECTION_PAIR} from './inspection-bench-models.js';
import { stationPoint, stationYaw } from './station-space.js';
import { trayLayout, trayCell } from './station-space.js';
import { stationLabel, workBench } from './workbench.js';
import { PEEL } from './peeling-techniques.js';
import { cutProgress, peelProgress, peelRemainder, POTATO } from './potato.js';
import { CHECK_SCALE, BAG_SLOT_X, BAG_SLOT_Z, BAG_TRAY, bagInputSlot } from './handstations.js';
import { buildBagging, animateBagging, animateBagHolder } from './baggingfx.js';
export { PASE_STEPS, paseStep } from './baggingfx.js';
// Handarbetsbänkarnas verktyg: skalare, kniv, frityrkorg och kryddströare som syns röra sig när spelaren arbetar.
// Bara utseende: inget här ändrar spelstatus G. Allt ligger i stationens s.mp-grupp och döljs när en maskin köps.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { M, mat, box, cyl, ctex, scene } from './engine.js';
import { emit, pm } from './particles.js';
import { FLAVORS, CARTON, TOOLS, UNSALTED, STATIONS } from './config.js';
import { recipeById, potStock, lineRecipe } from './recipes.js';
import { G, session } from './state.js';
import { aimedSeasoning, buildSeasonWorkspace, animateSeasonWorkspace, animateSeasonOutput } from './seasonfx.js';
import { buildSlicingBoard, styleSlicerPress, populateSlicingPreview } from "./slicing-bench-models.js";
import { buildPeelingBoard, buildPeelCatch, buildCrankPeelers, animateCrankPeeler, populatePeelingPreview } from './peelerfx.js';
import { buildFryerProgression, dressFryerGrip, populateFryingPreview } from './frying-bench-models.js';
import { FRY_WELL as FRY, FRY_SHIFT, FRY_SCALE_X, preciseFryer, fryBasketX, animateFryDrain } from './fryerfx.js';


// Var varan ligger på bänken [x, y] (lokalt, z = 1.05). Fritösen: varan ligger i korgen.
export const BENCH_POS = { skal: [0, 0.92], skiv: [-0.12, 0.975], fry: [FRY.x, FRY.up + 0.005], krydd: [-0.2, 0.93], pase: [BAG_TRAY.x,BAG_TRAY.y] };

// Öppen skål (cylinder utan lock) så att man ser vad som ligger i den.
const bowlOpen = (...a) => bowl(...a);
function bowl(rt, rb, h, color, x, y, z, p) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 28, 1, true), M(color, { side: THREE.DoubleSide }));
  const bot = new THREE.Mesh(new THREE.CircleGeometry(rb, 28), m.material);
  bot.rotation.x = -Math.PI / 2; bot.position.y = -h / 2 + 0.002; m.add(bot);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m);
  return m;
}

const ease = (dt, k) => 1 - Math.exp(-k * dt);
const tmpV = new THREE.Vector3();
const world = (s, x, y, z) => tmpV.set(...stationPoint(s, x, y, z));

// ---------- bygg ----------

export function buildTools(s, flavorColor) {
  const p = s.mp, id = s.d.id;
  s.handG = []; // det som döljs när ett köpt handverktyg (Next 21) står på bänken
  if (id === 'skal') {
    buildPeel(s, p); s.handG.push(s.tool.g);
    s.ht = crankDrum(p, 0x8a99a8, false); // behåll den tidigare modellen på linjer med band
    s.peelerBench = buildPeelingBoard(p);
    s.peelerModels = buildCrankPeelers(p);
    for (const model of s.peelerModels) model.g.visible = false;
  }
  if (id === 'skiv') {
    buildSlice(s, p); s.handG.push(s.tool.g, s.tool.board);
    s.leverModels = [TOOLS.skiv.batch, ...TOOLS.skiv.up.map((u) => u.batch)].map((n) => leverSlicer(p, n));
  }
  if (id === 'fry') {
    const v = new THREE.Group(); p.add(v);
    s.tool = buildFryer(v);
  }
  if (id === 'krydd') { buildSeason(s, p, flavorColor); s.handG.push(s.tool.g, s.tool.bowl); s.ht = crankDrum(p, 0xe6e2d8, true); buildSeasonWorkspace(s); }
  if (id === 'pase') {
    buildBagging(s, p, drawScale);
    s.handG.push(s.tool.g);
    s.ht = scaleSealer(p);
  }
  if (id === 'in') buildInspect(s,p);
  if (s.ht) s.ht.g.visible = false;
}

// ---------- Next 21: handverktygen ----------
// Var varorna ligger när verktyget står på bänken [x, y], i samma ordning som de läggs dit.
const DRUM = { x: 0.06, z: 1.05, floor: 0.95, r: 0.09 };
export const TOOL_POS = {
  skal: [0, 1, 2].map((i) => [DRUM.x + Math.cos(i * 2.1) * DRUM.r, DRUM.floor]),
  krydd: [0, 1, 2].map((i) => [DRUM.x + Math.cos(i * 2.1) * 0.04, DRUM.floor + i * 0.03]),
};
const drumR = (id) => (id === 'krydd' ? 0.04 : DRUM.r); // chipsen är bredare än potatisarna
const toolZ = (id, i) => (id === 'skal' || id === 'krydd' ? DRUM.z + Math.sin(i * 2.1) * drumR(id) : 1.05);
export const leverLanes = (lv = 0) => TOOLS.skiv.up[lv - 1]?.batch || TOOLS.skiv.batch;
const PRESS_Z = 1.05, PRESS_Y = 1.235, PAN_Y = 0.946, LANE_GAP = 0.19;
export const leverLaneX = (i, n) => (i - (n - 1) / 2) * LANE_GAP;
export const leverPan = (s, i) => {
  const n = leverLanes(s.data.tool?.lv);
  return stationPoint(s, leverLaneX(i % n, n), PAN_Y, PRESS_Z + .11);
};
export const toolSlot = (id, i, lv = 0) => {
  if (id === 'skiv') return [leverLaneX(i, leverLanes(lv)), PRESS_Y + 0.01, PRESS_Z];
  if (id === 'pase') return bagInputSlot(i);
  const a = TOOL_POS[id]; if (!a) return null;
  const v = a[Math.min(i, a.length - 1)]; return [v[0], v[1], toolZ(id, i)];
};

// Vevad trumma (skalslunga eller kryddslunga): öppen hink med vev på sidan.
function crankDrum(p, color, spice) {
  const g = new THREE.Group(), c = M(color, { side: THREE.DoubleSide, metalness: 0.4, roughness: 0.4 });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.26, 28, 1, true), c);
  wall.position.set(DRUM.x, 1.05, DRUM.z); wall.castShadow = true; g.add(wall);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), M(spice ? 0xd8d2c4 : 0x9c8f7c, { roughness: 0.95 })); // sandpappersbotten i skalaren
  bot.rotation.x = -Math.PI / 2; bot.position.set(DRUM.x, 0.95, DRUM.z); g.add(bot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 8, 28), mat.steel); rim.rotation.x = Math.PI / 2; rim.position.set(DRUM.x, 1.18, DRUM.z); g.add(rim);
  for (const a of [0.6, 2.6, 4.6]) box(0.03, 0.04, 0.03, mat.dark, DRUM.x + Math.cos(a) * 0.19, 0.94, DRUM.z + Math.sin(a) * 0.19, g);
  // växellåda och vev på höger sida
  box(0.07, 0.1, 0.1, mat.dark, DRUM.x + 0.25, 1.06, DRUM.z, g);
  const crank = new THREE.Group(); crank.position.set(DRUM.x + 0.3, 1.06, DRUM.z); g.add(crank);
  box(0.02, 0.15, 0.025, mat.steel, 0, 0.075, 0, crank);
  const knob = cyl(0.018, 0.018, 0.09, M(0xb8322a), 0.045, 0.15, 0, crank, 12); knob.rotation.z = Math.PI / 2;
  let spiceBox = null;
  if (spice) { // kryddbehållare på bakkanten, färgen följer trummans krydda (spicedisplay.js)
    spiceBox = box(0.12, 0.1, 0.07, M(0xd9a03a), DRUM.x, 1.25, DRUM.z - 0.22, g);
    box(0.03, 0.05, 0.03, mat.steel, DRUM.x, 1.19, DRUM.z - 0.19, g);
  }
  p.add(g);
  return { kind: spice ? 'spiceDrum' : 'peelDrum', g, crank, ang: 0, last: 0, spiceBox };
}

// Skärmaskin med spak: varje tryck drar ned spaken och knivgallret.
function leverSlicer(p, n) {
  const g = new THREE.Group(), w = n * LANE_GAP + 0.12;
  const metal = M(0xa6b1b8, { metalness: 0.48, roughness: 0.34 }), grip = M(0x282f32);
  // Öppen ram på ben, så att man ser skivorna mellan knivgallret och brickan.
  for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) {
    for (const z of [PRESS_Z - 0.19, PRESS_Z + 0.19]) {
      const leg = box(0.055, 0.33, 0.055, metal, x, 1.08, z, g);
      leg.rotation.z = Math.sign(x) * 0.16;
      box(0.07, 0.022, 0.07, grip, x + Math.sign(x) * 0.022, 0.933, z, g);
    }
    cyl(0.016, 0.016, 0.53, mat.steel, x, PRESS_Y + 0.25, PRESS_Z - 0.14, g, 12);
    box(0.065, 0.06, 0.39, metal, x, PRESS_Y - 0.025, PRESS_Z, g);
  }
  for (const z of [PRESS_Z - 0.195, PRESS_Z + 0.195]) box(w, 0.06, 0.04, metal, 0, PRESS_Y - 0.026, z, g);
  for (let i = 0; i < n; i++) {
    const x = leverLaneX(i, n);
    for (let j=1;j<POTATO.cuts;j++) {
      const dx=POTATO.length*(j/POTATO.cuts-.5);
      box(.002,.018,.28,mat.steel,x+dx,PRESS_Y,PRESS_Z,g);
    }
    if (i < n - 1) box(0.012, 0.09, 0.30, metal, x + LANE_GAP / 2, PRESS_Y + 0.025, PRESS_Z, g);
  }
  box(w - 0.04, 0.016, 0.48, metal, 0, PAN_Y - 0.008, PRESS_Z + 0.03, g);
  box(w - 0.04, 0.045, 0.021, metal, 0, PAN_Y + 0.008, PRESS_Z - .20, g);
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) box(0.02, 0.045, 0.48, metal, x, PAN_Y + 0.008, PRESS_Z + 0.03, g);
  const grid = new THREE.Group(); grid.position.set(0, PRESS_Y + 0.29, PRESS_Z - 0.008); g.add(grid);
  box(w - 0.05, 0.055, 0.27, metal, 0, 0.03, 0, grid);
  for (let i = 0; i < n; i++) box(0.175, 0.042, 0.22, grip, leverLaneX(i, n), -0.014, 0, grid);
  const arm = new THREE.Group(); arm.position.set(w / 2 - 0.05, PRESS_Y + 0.39, PRESS_Z - 0.15); g.add(arm);
  box(.067,.058,.068,metal,arm.position.x,arm.position.y,arm.position.z,g);
  box(0.034, 0.034, 0.46, metal, 0, 0, 0.23, arm);
  box(0.054, 0.052, 0.15, grip, 0, 0, 0.44, arm);
  styleSlicerPress(g, arm, grid, n, {w, PRESS_Z, PRESS_Y, PAN_Y, LANE_GAP});
  g.visible = false; p.add(g);
  return { kind: 'lever', g, arm, grid, a: -0.55 };
}

// Våg och handsvets för påsarna.
function scaleSealer(p) {
  const g = new THREE.Group(), bars = [], rows = [];
  const pale = M(0xe4e9e9, { roughness: 0.48 }), blue = M(0x285578);
  const coil = M(0xd86841, { emissive: 0x5a0a00, emissiveIntensity: 0.4 });
  for (const z of BAG_SLOT_Z) {
    const row = new THREE.Group(); g.add(row); rows.push(row);
    box(0.61, 0.055, 0.205, blue, -0.425, 0.9475, z, row);
    for (const x of BAG_SLOT_X) {
      box(0.234, 0.01, 0.166, pale, x, .980, z, row);
      box(0.19, 0.005, 0.15, mat.steel, x, 0.9875, z, row);
    }
    const bar = new THREE.Group(); bar.position.set(-.425,1.09,z-.083); row.add(bar);
    for(const sign of [-1,1]) {
      box(.032,.13,.034,blue,-.425+sign*.283,1.04,z-.083,row);
      box(.026,.028,.09,mat.dark,sign*.282,.015,.037,bar);
    }
    box(0.61, 0.027, 0.055, mat.dark, 0, 0.024, 0.07, bar);
    box(0.55, 0.012, 0.017, coil, 0, 0.006, 0.085, bar);
    box(0.08, 0.035, 0.052, blue, 0.23, 0.025, 0.116, bar);
    bars.push(bar);
  }
  box(0.21, 0.058, 0.19, pale, 0.04, 0.949, 1.07, g);
  const disp = box(0.13, 0.036, 0.017, M(0x193629, { emissive: 0x2fe07a, emissiveIntensity: 0.42 }), 0.04, 0.949, 1.167, g);
  p.add(g);
  return { kind: 'sealer', g, bars, rows, disp, a: -0.6 };
}

function buildPeel(s, p) {
  s.peelScrap = buildPeelCatch(p); // samma plats, separat fångbricka för skal
  // Y-skalare: handtag längs x, en gaffel och ett tvärställt blad i spetsen. Origo = bladet.
  const g = new THREE.Group();
  const grip = new THREE.Mesh(new RoundedBoxGeometry(.12,.024,.032,2,.011),M(0xb17943,{roughness:.85,metalness:0}));grip.position.set(.115,.012,0);g.add(grip);
  const betterGrip = new THREE.Mesh(new RoundedBoxGeometry(.155,.032,.042,2,.015),M(0x44634d));betterGrip.position.set(.121,.012,0);g.add(betterGrip);
  const gripEnd=box(.015,.021,.029,M(0xe4b436),.19,.012,0,betterGrip);gripEnd.position.set(.065,0,0);
  betterGrip.visible = false;
  for (const z of [-0.03, 0.03]) box(0.06, 0.008, 0.008, mat.steel, 0.03, 0.008, z, g);
  box(0.012, 0.006, 0.066, mat.steel, 0, 0.004, 0, g);
  g.scale.setScalar(1.3);
  p.add(g);
  s.tool = { kind: 'skal', g, grip, betterGrip, ph: 0, a: 0, rest: new THREE.Vector3(-.12,.919,1.37) };
  g.position.copy(s.tool.rest);
}

function buildSlice(s, p) {
  const T=buildSlicingBoard(p);
  s.tool={kind:'skiv',...T,rest:new THREE.Vector3(-.12,.931,1.395)};
  const {g}=T;
  g.position.copy(s.tool.rest); g.rotation.set(0,Math.PI/2,-Math.PI/2);
}

// Trådkorg av linjer: stänger på alla sidor, en botten och tre varv runt om.
function wireBasket(w, h, d) {
  const v = [], seg = (a, b) => v.push(...a, ...b), nx = 12, nz = 12;
  for (let i = 0; i <= nx; i++) {
    const x = -w / 2 + (i * w) / nx;
    seg([x, 0, -d / 2], [x, h, -d / 2]); seg([x, 0, d / 2], [x, h, d / 2]); seg([x, 0, -d / 2], [x, 0, d / 2]);
  }
  for (let i = 0; i <= nz; i++) {
    const z = -d / 2 + (i * d) / nz;
    seg([-w / 2, 0, z], [-w / 2, h, z]); seg([w / 2, 0, z], [w / 2, h, z]); seg([-w / 2, 0, z], [w / 2, 0, z]);
  }
  for (const y of [h/4,h/2,h*3/4]) {
    seg([-w / 2, y, -d / 2], [w / 2, y, -d / 2]); seg([-w / 2, y, d / 2], [w / 2, y, d / 2]);
    seg([-w / 2, y, -d / 2], [-w / 2, y, d / 2]); seg([w / 2, y, -d / 2], [w / 2, y, d / 2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xb9bfc5 }));
}

function buildFryer(p) {
  const dark = M(0x1c1e21, { roughness: 0.5 }), steel = mat.steel;
  const body = new THREE.Group(); p.add(body);
  // Höljet och oljebadet är kompakta. Korgarnas fästen ligger kvar i stationens koordinater.
  const enamel = M(0x61733f,{roughness:.43,metalness:.25});
  const hull=box(.68,.18,.48,enamel,0,1.03,FRY.z,body);
  for (const x of [-.322,.322]) box(.023,.17,.48,steel,x,1.03,FRY.z,body);
  box(.55,.012,.008,mat.yel,0,.998,FRY.z+.241,body);
  for (const sign of [-1,1]) {
    box(.045,.14,.48,steel,sign*.314,1.19,FRY.z,body);
    box(.583,.14,.052,steel,0,1.19,FRY.z+sign*.214,body);
  }
  for (const a of [-.29,.29]) for (const b of [-.19,.19]) cyl(.02,.02,.02,dark,a,.93,FRY.z+b,body,8);
  box(.68,.30,.03,steel,0,1.40,FRY.z-.23,body);
  box(.51,.025,.03,dark,0,1.54,FRY.z-.205,body);
  // Styrningarna löper bakom nätet och stannar ovanför oljebadets bakkant.
  for (const x of [-.205,.205]) {
    box(.019,.02,.067,dark,x,1.54,FRY.z-.172,body);
    box(.018,.263,.018,steel,x,1.414,FRY.z-.158,body);
  }
  box(.45,.024,.018,steel,0,1.54,FRY.z-.158,body);
  const oil = new THREE.Mesh(new THREE.PlaneGeometry(.58,.376), M(0xc07a18, { emissive: 0x7a3c06, emissiveIntensity: 0.45, roughness: 0.08, metalness: 0, transparent:true, opacity:.48, depthWrite:false }));
  oil.rotation.x = -Math.PI / 2; oil.position.set(FRY.x, FRY.oil, FRY.z); body.add(oil);
  for (const z of [-.204,.204]) box(.66,.03,.032,steel,0,FRY.oil+.01,FRY.z+z,body);
  for (const x of [-.313,.313]) box(.045,.03,.38,steel,x,FRY.oil+.01,FRY.z,body);
  // Den kortare framsidan samlar reglagen närmare mitten.
  const controls = new THREE.Group();body.add(controls);
  const panel = box(.62,.115,.02,dark,0,1.12,FRY.z+.243,controls);
  panel.rotation.x = -.12;
  for (const x of [-.201,-.084]) {
    const k = cyl(.024,.024,.027,M(0x111111),x,1.12,FRY.z+.26,controls,16); k.rotation.x = Math.PI / 2;
    box(.005,.017,.005,M(0xffffff),x,1.128,FRY.z+.275,controls);
  }
  const dial = cyl(.030,.030,.008,M(0xf3f1ea),.065,1.12,FRY.z+.257,controls,20); dial.rotation.x = Math.PI / 2;
  const needle = box(.004,.024,.004,M(0xc0392b),.065,1.124,FRY.z+.263,controls);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.014,10,8),new THREE.MeshBasicMaterial({ color:0x552200 }));
  lamp.position.set(.196,1.12,FRY.z+.26); controls.add(lamp);
  const progression=buildFryerProgression(body,hull,controls);
  // Handtagen är kortare utan att korgarnas volym eller fästen flyttas.
  const g = new THREE.Group();
  g.add(wireBasket(0.36, 0.15, 0.28));
  for (const z of [-0.14, 0.14]) box(0.37, 0.012, 0.012, steel, 0, 0.15, z, g);
  for (const x of [-0.18, 0.18]) box(0.012, 0.012, 0.29, steel, x, 0.15, 0, g);
  for (const x of [-.15,.15]) box(.028,.03,.021,dark,x,.14,-.146,g);
  const rod = box(0.018, 0.018, 0.238, steel, 0, 0.189, 0.235, g); rod.rotation.x = -0.35;
  const grip = box(0.049, 0.047, 0.12, mat.wood, 0, 0.241, 0.389, g);
  const betterGrip = new THREE.Group();g.add(betterGrip);dressFryerGrip(betterGrip);
  grip.rotation.x = -.35;
  betterGrip.visible = false;
  g.position.set(FRY.x, FRY.up, FRY.z); p.add(g);
  // Next 21: upp till tre smala korgar sida vid sida, var och en med eget handtag
  const small = [-0.17, 0, 0.17].map((x) => {
    const b = new THREE.Group();
    b.add(wireBasket(0.15, 0.13, 0.27));
    for (const z of [-0.135, 0.135]) box(0.16, 0.01, 0.01, steel, 0, 0.13, z, b);
    box(.035,.035,.025,dark,0,.135,-.145,b);
    const r = box(0.014, 0.014, 0.22, steel, 0, 0.169, 0.224, b); r.rotation.x = -0.35;
    dressFryerGrip(b,true);
    b.position.set(x, FRY.up, FRY.z); b.visible = false; p.add(b);
    return { g: b, x, y: FRY.up };
  });
  return { kind: 'fry', p, body, progression, g, grip, betterGrip, oil, lamp, needle, y: FRY.up, bub: 0, temp: 0, small };
}

function buildSeason(s, p, color) {
  const bw = bowl(0.27, 0.17, 0.13, 0xe6e2d8, -0.2, 0.985, 1.05, p);
  const g = new THREE.Group();
  // Emaljkanten följer skålens rörelse när spelaren blandar.
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.27,.009,8,40),M(0x45653c));
  rim.rotation.x=Math.PI/2; rim.position.y=.065; bw.add(rim);
  cyl(.056,.056,.055,M(0xffe6b2),0,-.013,0,g);
  s.shaker = cyl(0.055, 0.055, 0.2, M(color), 0, 0, 0, g); // färgen följer receptets krydda
  cyl(0.058, 0.058, 0.04, mat.steel, 0, 0.115, 0, g);
  cyl(0.04, 0.058, 0.02, mat.steel, 0, 0.145, 0, g);
  p.add(g);
  s.tool = { kind: 'krydd', g, bowl: bw, ph: 0, dust: 0, rest: new THREE.Vector3(0.42, 1.02, 1.15) };
  g.position.copy(s.tool.rest);
}

// Kryddan i det valda kryddkaret (Otto 2026-12-15). Tom trumma ger osaltat.
const drumFlavor = (s) => { const h = s.data.tubs && s.data.tubs[s.data.sel]; return h && h.n > 0 ? h.f : UNSALTED; };

// ---------- animera ----------

// Anropas varje bildruta. s.wt sätts av handarbetet i logic.js och betyder "spelaren håller E just nu".
export function animateTools(s, dt) {
  if (!s.mp.visible) return;
  if (s.k === 1 && s.busy && !s.data.tier) {
    const manual = !s.data.tool && !G.lines[s.line.i].belt;
    for (const it of [s.busy,...s.more]) {
      peelProgress(it, manual ? (s.peelMask ? 1 : Math.min(1,s.prog/PEEL.bulk)) : s.peelRescue ? .84 : s.prog);
      if (manual) {
        if (s.peelMask) peelRemainder(it,s.peelMask,s.peelPatch);
        const turn = s.peelMask ? (s.peelPatch - 1) * .28 : (s.peelTurn || 0)*Math.PI + (s.peelGrip === 1 ? s.prog*7 : s.peelGrip === 2 ? -s.prog*3 : 0);
        it.g.rotation.y += Math.atan2(Math.sin(stationYaw(s)+turn-it.g.rotation.y),Math.cos(stationYaw(s)+turn-it.g.rotation.y)) * Math.min(1,dt*12);
      }
    }
  }
  if (s.tool?.kind==='pase') animateBagHolder(s);
  const has = !!(s.data.tool && !s.data.tier && !s.bagRound); // köpt handverktyg på bänken
  const peelFocus = s.peelerModels && !G.lines[s.line.i].belt;
  const peeler = peelFocus && s.peelerModels[s.data.tool?.lv ? 1 : 0];
  if (s.peelerModels) {
    for (const m of s.peelerModels) m.g.visible = has && m === peeler;
    s.peelerBench.g.visible = peelFocus && !has;
    s.peelScrap.visible = !peelFocus || !has;
    const level=manualStationLevel(s);s.peelerBench.update(level,!!s.busy&&(s.prog>0||s.peelMask));s.peelBenchDetails?.update(level);
    if(s.peelScrap.peelScraps)s.peelScrap.peelScraps.visible=!!s.busy&&(s.prog>0||!!s.peelMask);
  }
  const seasonModern = aimedSeasoning(s);
  if (s.seasonWorkspace) animateSeasonWorkspace(s, seasonModern, dt);
  if (seasonModern) animateSeasonOutput(s, dt);
  if (s.leverModels) s.sliceBenchDetails?.update(manualStationLevel(s));
  const handTool = s.leverModels ? s.leverModels[s.data.tool?.lv ? 1 : 0] : s.ht;
  if (s.leverModels) for (const model of s.leverModels) model.g.visible = has && model === handTool;
  else if (handTool) handTool.g.visible = has && !peeler && !seasonModern;
  if (s.handG) for (const o of s.handG) o.visible = !has && !seasonModern;
  s.wt = Math.max(0, (s.wt || 0) - dt);
  if (s.insG) {
    animateInspect(s, dt);
  }
  if (seasonModern) return;
  if (has && peeler) { animateCrankPeeler(s, peeler, dt); return; }
  if (has && handTool) { animateHandTool(s, handTool, dt); return; }
  showStarterUpgrade(s, s.tool);
  const T = s.tool;
  if (!T) return;
  const on = s.wt > 0 && !!s.busy;
  if (T.kind === 'skal') peel(s, T, on, dt, peelFocus);
  else if (T.kind === 'skiv') {
    slice(s, T, on, dt);
    for (const it of s.ready ? [s.ready, ...s.rdy] : []) {
      const fx = it.boardSweep; if (!fx) continue;
      const t = Math.min(1, (fx.t += dt) / .20), e = 1 - (1 - t) ** 2;
      it.g.position.set(...fx.from.map((v, i) => v + (fx.to[i] - v) * e));
      it.g.position.y += Math.sin(Math.PI * t) * .035;
      if (t === 1) delete it.boardSweep;
    }
  }
  else if (T.kind === 'fry') {
    const precise = preciseFryer(s);
    T.p.position.x = precise ? FRY_SHIFT : 0;
    T.p.scale.x = precise ? FRY_SCALE_X : 1;
    // En korg behöver mindre hölje än tre; själva korgarna och arbetsytorna flyttas inte.
    T.body.scale.x = !s.data.tool ? .78 : s.data.tool.lv ? 1 : .89;
    if(precise)s.fryBenchDetails?.update(manualStationLevel(s));
    fry(s, T, dt, precise);
    T.progression.update(precise?manualStationLevel(s):1,s.data.oil||0,T.temp);
    if (precise) animateFryDrain(s, dt);
  }
  else if (T.kind === 'krydd') season(s, T, on, dt);
  else if (T.kind === 'pase') animateBagging(s, T);
}

function showStarterUpgrade(s, T) {
  const upgraded = starterToolActive(s);
  if (T?.betterGrip) { T.grip.visible = !upgraded; T.betterGrip.visible = upgraded; }
  if (T?.boardStyle) T.boardStyle(upgraded);
  if (T?.blade) { T.blade.scale.y = upgraded ? 1.36 : 1; T.blade.position.y = upgraded ? .0476 : .035; T.bolster.visible = upgraded; }
  if (T?.scoop) T.scoop.scale.set(upgraded ? 1.25 : 1, 1, 1);
}

const tgt = new THREE.Vector3();

function peel(s, T, on, dt, peelFocus) {
  if (on) {
    const u = s.peelMask ? (s.peelPart || 0) % 1 : s.prog*5 % 1, a = Math.PI*(u-.5);
    const y = peelFocus ? .947 : .92;
    const off = s.peelMask ? ((s.peelPatch || 0) - 1) * .055 : 0;
    const stroke = s.peelMask ? .023 : .079;
    tgt.set(off - stroke*Math.cos(u*Math.PI), y+.06+.063*Math.cos(a*.75), 1.05+.048*Math.sin(a));
    if (u<T.ph) {
      const w=world(s,tgt.x,tgt.y,tgt.z);
      emit(w.x,w.y,w.z,pm.peel,3,{s:.012,v:.43,vy:.6,g:9,life:.36,size:.024});
    }
    T.ph=u;
  } else tgt.copy(T.rest);
  T.g.position.lerp(tgt,ease(dt,22));
}

function slice(s,T) {
  const it = s.busy;
  if (!it || it.stage!==1) {
    T.g.position.copy(T.rest); T.g.rotation.set(0,Math.PI/2,-Math.PI/2);
    return;
  }
  const t = trayLayout(s,'out'), n=s.ready ? 1+s.rdy.length : 0;
  // Vid full bricka stannar sista satsen på brädan tills det finns en ledig plats.
  const [x,y,z] = n>=t.cap ? [.133,.975,1.05] : trayCell(t,n);
  const [bx,by] = BENCH_POS.skiv;
  T.g.rotation.set(0,0,0);
  cutProgress(it,s.prog,{x:x-bx,y:y-by,z:z-1.05},T.g);
  T.g.position.x+=bx; T.g.position.y+=by; T.g.position.z=1.05;
}

function fry(s, T, dt, precise) {
  // Otto: med flera korgar går alla ned och upp tillsammans, de är egentligen en större korg
  const multi = !!(s.data.tool && !s.data.tier), lv = multi ? s.data.tool.lv || 0 : 0;
  const nb = multi ? (lv ? TOOLS.fry.up[lv - 1].batch : TOOLS.fry.batch) : 0;
  T.g.visible = !multi;
  const loaded = [...s.hung, ...(s.busy ? [s.busy, ...(s.more || [])] : [])]; // lyfta färdiga korgar först, sedan de som väntar
  const its = multi ? (loaded.length ? loaded : precise ? [] : [s.ready, ...(s.rdy || [])].filter(Boolean)) : [];
  T.small.forEach((b, i) => {
    b.g.visible = multi && i < nb;
    if (!b.g.visible) return;
    const dn=(!!s.frying&&!s.fryCheck&&i<(s.fryImmersed||Infinity))||!!s.fryRedip&&i===0;
    b.y += ((dn ? FRY.down : FRY.up) - b.y) * ease(dt, dn ? 6 : 5);
    b.g.position.y = b.y;
    const shake=precise&&s.fryShake>0?Math.sin(s.fryShake*50)*.027:0;
    const x = b.g.position.x = (precise ? fryBasketX(i, nb) : b.x)+shake;
    const it = its[i];
    if (it) {
      it.g.visible = true; it.g.rotation.set(0, 0, 0);
      it.g.position.set(...stationPoint(s,precise ? FRY_SHIFT + x * FRY_SCALE_X : x,b.y+.005,FRY.z));
    }
  });
  const down = !!(s.frying && !s.fryCheck) || !!s.fryRedip, it = multi ? null : loaded[0] || (precise ? null : s.ready);
  const shift=precise&&s.fryShake>0?Math.sin(s.fryShake*50)*.027:0;
  if(precise)T.g.position.x=FRY_SHIFT+shift;
  T.y += ((!multi && down ? FRY.down : FRY.up) - T.y) * ease(dt, down ? 6 : 5);
  T.g.position.y = T.y;
  if (it) {
    it.g.position.set(...stationPoint(s,precise ? FRY_SHIFT+shift : FRY.x,T.y+.005,FRY.z));
  }
  T.temp += ((down ? 1 : 0) - T.temp) * ease(dt, 1.5);
  T.needle.rotation.z = 0.9 - T.temp * 1.8; // termometern sjunker när kall mat läggs i, stiger igen
  T.lamp.material.color.setHex(down ? 0xff7a1a : 0x552200);
  T.oil.material.emissiveIntensity = down ? 0.6 + Math.sin(performance.now() * 0.02) * 0.12 : 0.45;
  // Visuellt rytmskifte strax före det gröna fältet, och bara med Read the Bubbles.
  const alert=precise&&s.frying&&fryTechniqueView(s)?.bubbles;
  // bubblor i oljan medan korgen är nere
  if (down && (multi || T.y < FRY.oil)) {
    T.bub += dt;
    if (T.bub > (alert ? .10 : .05)) {
      T.bub = 0;
      const w = world(s, (precise ? FRY_SHIFT : FRY.x) + (Math.random() - 0.5) * 0.34, FRY.oil + 0.01, FRY.z + (Math.random() - 0.5) * 0.26);
      emit(w.x, w.y, w.z, pm.steam, 1, { s: 0.01, v: 0.05, vy: 0.25, life: 0.35, size: 0.035, grow: 1.5 });
    }
  }
}

function season(s, T, on, dt) {
  const [bx, by] = BENCH_POS.krydd;
  let rz = 0;
  if (on) {
    T.ph += dt;
    const sh = Math.sin(T.ph * 24);
    tgt.set(bx + 0.12 + sh * 0.02, 1.27 + Math.abs(sh) * 0.03, 1.02);
    rz = 2.35; // locket snett ned mot skålen
    T.dust += dt;
    if (T.dust > 0.08) {
      T.dust = 0;
      const w = world(s, bx + 0.03, 1.17, 1.03), fl = drumFlavor(s); // kornen har trummans färg
      emit(w.x, w.y, w.z, pm.dust[fl], 3, { s: 0.03, v: 0.12, vy: -0.7, life: 0.5, size: 0.025 });
    }
    // skålen vickas och varje chips hoppar och vänds för sig (Otto)
    T.bowl.rotation.z = Math.sin(T.ph * 5) * 0.08;
    s.busy.g.rotation.y += dt * 0.6;
    s.busy.g.children.forEach((c, i) => {
      const b = c.userData.base, r = c.userData.rot;
      if (!b) return;
      const ph = T.ph * 6.5 + i * 1.7, hop = Math.max(0, Math.sin(ph)), sw = T.ph * 2 + i;
      c.position.set(b.x + Math.cos(sw) * 0.025, b.y + hop * (0.05 + (i % 3) * 0.015), b.z + Math.sin(sw) * 0.025);
      c.rotation.set(r.x + Math.sin(ph) * 0.9, r.y + T.ph * (i % 2 ? 1.4 : -1.1), r.z + Math.cos(ph * 0.7) * 0.6);
    });
  } else {
    tgt.copy(T.rest);
    T.bowl.rotation.z *= 1 - ease(dt, 8);
    if (s.busy) s.busy.g.children.forEach((c) => { const b = c.userData.base; if (b) c.position.lerp(b, ease(dt, 8)); });
  }
  T.g.position.lerp(tgt, ease(dt, on ? 20 : 8));
  T.g.rotation.z += (rz - T.g.rotation.z) * ease(dt, 10);
}

// ---------- Next 21: animering av handverktygen ----------
const nowS = () => performance.now() / 1000;
function animateHandTool(s, H, dt) {
  const since = nowS() - (s.crT || -9), id = s.d.id;
  const items = s.busy ? [s.busy, ...(s.more || [])] : s.ready ? [s.ready, ...(s.rdy || [])] : [];
  if (H.kind === 'peelDrum' || H.kind === 'spiceDrum') {
    const target = (s.cr || 0) * Math.PI * 2; // ett varv per tryck
    H.ang += (target - H.ang) * ease(dt, 14);
    H.crank.rotation.x = -H.ang;
    const spin = s.busy ? H.ang * 0.35 : 0; // varorna tumlar runt i trumman
    items.forEach((it, i) => {
      const a = i * 2.1 + spin, bob = s.busy && since < 0.3 ? Math.abs(Math.sin(H.ang * 2 + i)) * 0.025 : 0;
      const r = drumR(id), lift = id === 'krydd' ? i * 0.03 : 0;
      it.g.position.set(...stationPoint(s,DRUM.x+Math.cos(a)*r,DRUM.floor+lift+bob,DRUM.z+Math.sin(a)*r));
      it.g.rotation.y = a;
    });
    if (s.busy && s.cr !== H.last) { // ett nytt varv: skal eller krydda yr
      H.last = s.cr;
      const w = world(s, DRUM.x, 1.1, DRUM.z);
      if (H.kind === 'peelDrum') emit(w.x, w.y, w.z, pm.peel, 2, { s: 0.05, v: 0.3, vy: 0.6, g: 9, life: 0.4, size: 0.03 });
      else emit(w.x, 1.22, w.z - 0.16, pm.dust[drumFlavor(s)], 4, { s: 0.04, v: 0.1, vy: -0.6, life: 0.5, size: 0.025 });
    }
  } else if (H.kind === 'lever') {
    // Slaget måste synas även på sista trycket, då satsen redan har blivit färdiga skivor.
    const down = since < (s.leverDown || 0.22), lv = s.data.tool?.lv || 0;
    H.a += ((down ? 0.19 : -0.55) - H.a) * ease(dt, down ? 31 : s.leverReturn || 12);
    H.arm.rotation.x = H.a;
    H.grid.position.y = PRESS_Y + .171 + (.19-H.a)/.74*.115;
    if (s.busy) items.forEach((it, i) => {
      const v = toolSlot(id, i, lv);
      it.g.position.set(...stationPoint(s, ...v));
      // Spaken matar skivorna genom gallret, en bana per potatis.
      cutProgress(it,s.prog,{x:0,y:PAN_Y-v[1],z:.11},null,true);
    });
    for (const it of s.ready ? [s.ready, ...s.rdy] : []) {
      const f = it.sliceFall; if (!f?.to) continue;
      f.t += dt;
      // Skjut ut satsen framför stativets ben innan den går åt höger.
      const u = Math.min(1,Math.max(0,(f.t-f.delay)/.54));
      const a = f.pan, b = f.to;
      const front=stationPoint(s,0,0,.285), origin=stationPoint(s,0,0,0);
      const slide=Math.min(1,u*3), fly=Math.max(0,(u-1/3)*1.5);
      const v=a.map((x,j)=>x+(front[j]-origin[j])*slide);
      it.g.position.set(...v.map((x,j)=>x+(b[j]-x)*fly));
      it.g.position.y+=Math.sin(Math.PI*fly)*.33;
      it.g.visible=true; it.g.rotation.set(0,stationYaw(s),0);
      if (u===1) delete it.sliceFall;
    }
  } else if (H.kind === 'sealer') {
    const down = since < 0.2;
    H.rows[1].visible = !!s.data.tool?.lv;
    H.a += ((down ? 0 : -0.6) - H.a) * ease(dt, down ? 30 : 8);
    for (const bar of H.bars) bar.rotation.x = H.a;
    H.disp.material.emissiveIntensity = s.busy ? 0.9 : 0.4;
    if (s.busy) items.forEach((it, i) => { const v = toolSlot(id, i); it.g.position.set(...stationPoint(s, ...v)); });
    if (down && s.cr !== H.last) { H.last = s.cr; const w = world(s, -0.4, 1.0, 1.05); emit(w.x, w.y, w.z, pm.steam, 2, { s: 0.05, v: 0.2, vy: 0.6, life: 0.5, size: 0.05 }); }
  }
}

// ---------- packbordet: kartongen viks, påsarna läggs i en i taget, flikarna stängs och tejpas ----------
const CW = 0.55, CH = 0.35, CD = 0.4; // kartongens mått
// Smakens färg och namn sitter på samma etikett på arbetsbord och i kartonglagret.
const cartonLabelMats = new Map();
export function cartonLabelMat(rid) {
  const f = recipeById(rid).flavor, flavor = FLAVORS[f];
  if (!cartonLabelMats.has(f)) {
    const tex = ctex(256,96,(ctx,w,h)=>{
      ctx.fillStyle='#fffae7'; ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#bd9d78';ctx.lineWidth=4;ctx.strokeRect(2,2,w-4,h-4);
      ctx.fillStyle=flavor.c; ctx.fillRect(4,4,w-8,20);
      ctx.fillStyle='#30251c';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold 14px sans-serif';ctx.fillText('POTATO CO.  /  CHIPS',w/2,40);
      ctx.font='bold 28px sans-serif';ctx.fillText(flavor.n,w/2,69,w-22);
    });
    cartonLabelMats.set(f,new THREE.MeshBasicMaterial({map:tex}));
  }
  return cartonLabelMats.get(f);
}
export function attachCartonLabel(parent, x, y, z, lid = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(lid ? .26 : .3, lid ? .091 : .112),cartonLabelMat('classic'));
  m.position.set(x,y,z);
  if(lid) m.rotation.x=-Math.PI/2;
  parent.add(m); return m;
}
export function buildPackTable(line, g, x, z, cardboard) {
  const flat = new THREE.Group(); flat.position.set(x, 0.88, z); g.add(flat);
  for (let i = 0; i < 4; i++) box(0.8, 0.012, 0.6, cardboard, rnd2(i) * 0.03, 0.006 + i * 0.013, rnd2(i + 7) * 0.03, flat).rotation.y = rnd2(i + 3) * 0.06;
  const bx = new THREE.Group(); bx.position.set(x, 0.88, z); g.add(bx);
  const walls = new THREE.Group(); bx.add(walls);
  box(CW, 0.01, CD, cardboard, 0, 0.005, 0, walls);
  for (const s of [-1, 1]) { box(CW, CH, 0.01, cardboard, 0, CH / 2, (s * CD) / 2, walls); box(0.01, CH, CD, cardboard, (s * CW) / 2, CH / 2, 0, walls); }
  const flap = (px, pz, w, d, ox, oz) => { const pv = new THREE.Group(); pv.position.set(px, CH, pz); walls.add(pv); box(w, 0.006, d, cardboard, ox, 0, oz, pv); return pv; };
  const fl = {
    f: flap(0, CD / 2, CW, CD / 2, 0, CD / 4), b: flap(0, -CD / 2, CW, CD / 2, 0, -CD / 4),
    r: flap(CW / 2, 0, CW / 2, 0.006, 0, 0), l: flap(-CW / 2, 0, CW / 2, 0.006, 0, 0),
  };
  // sidoflikarna: lika långa som kartongen är djup, halva bredden ut
  fl.r.children[0].scale.set(1, 1, CD / 0.006); fl.r.children[0].position.x = CW / 4;
  fl.l.children[0].scale.set(1, 1, CD / 0.006); fl.l.children[0].position.x = -CW / 4;
  const bagMat = M(0xd9a03a, { roughness: 0.5, metalness: 0, emissive: 0x111111 }), bags = [];
  for (let i = 0; i < CARTON.size; i++) {
    const c = i % 3, r = Math.floor(i / 3) % 2, layer = Math.floor(i / 6);
    const m = box(0.15, 0.16, 0.16, bagMat, (c - 1) * 0.17, 0.09 + layer * 0.165, (r - 0.5) * 0.18, walls);
    m.userData.y = m.position.y; m.userData.wait = 0; m.visible = false; bags.push(m);
  }
  const tape = box(CW + 0.12, 0.004, 0.06, M(0xc9b48a, { roughness: 0.3, transparent: true, opacity: 0.85 }), 0, CH + 0.012, 0, walls);
  tape.scale.x = 0.001;
  const gun = new THREE.Group(); walls.add(gun);
  const roll = cyl(0.05, 0.05, 0.05, M(0xc9b48a), 0, CH + 0.07, 0, gun, 16); roll.rotation.x = Math.PI / 2;
  box(0.03, 0.14, 0.03, M(0xb8322a), 0.05, CH + 0.12, 0, gun).rotation.z = -0.5;
  gun.visible = false;
  const frontLabel=attachCartonLabel(walls,0,.205,CD/2+.007);
  const lidLabel=attachCartonLabel(walls,.08,CH+.008,CD*.27,true);
  frontLabel.visible=lidLabel.visible=false;
  line.pv = { flat, bx, walls, fl, bags, bagMat, tape, gun, frontLabel, lidLabel, shownBags:0, labelRid:null, s: 0, a: { f: 0, b: 0, r: 0, l: 0 }, x, z, color: -1 };
}
const rnd2 = (i) => Math.sin(i * 12.9898) % 1;

// Flikarnas vinklar: platt utåt (0), öppna uppåt, stängda över öppningen. Sidorna stängs först.
const FL = { f: [-0.45, -Math.PI], b: [0.45, Math.PI], r: [0.45, Math.PI], l: [-0.45, -Math.PI] }; // öppna flikar lutar lite uppåt utåt så att man ser ned i kartongen
export function animatePack(line, dt) {
  const V = line.pv, pk = line.pk || { step: 0 };
  if (!V) return;
  const N = CARTON.size;
  if (pk.done > 0) pk.done = Math.max(0, pk.done - dt);
  const doneA = pk.done > 0, st = doneA ? N + 3 : pk.step || 0;
  V.flat.visible = st === 0;
  V.s += ((st > 0 ? 1 : 0) - V.s) * ease(dt, 14);
  V.bx.visible = V.s > 0.02;
  V.walls.scale.set(1, Math.max(0.02, V.s), 1);
  const rid = pk.rid || pk.lastRid;
  const col = rid ? FLAVORS[recipeById(rid).flavor].c : 0xd9a03a;
  if (col !== V.color) { V.color = col; V.bagMat.color.set(col); }
  const closed = st >= N + 2;
  for (const k of ['r', 'l', 'f', 'b']) {
    const side = k === 'r' || k === 'l', tgt = st === 0 ? 0 : closed ? FL[k][1] : FL[k][0];
    V.a[k] += (tgt - V.a[k]) * ease(dt, side ? 12 : 7);
    if (side) V.fl[k].rotation.z = V.a[k]; else V.fl[k].rotation.x = V.a[k];
  }
  const nb = Math.max(0, Math.min(N, st - 1));
  const inspected = raisedCartonBag(line);
  V.bags.forEach((m, i) => {
    if (i >= nb) { m.visible=false; m.userData.wait=0; m.position.y=m.userData.y+.35; return; }
    if (i >= V.shownBags) { m.userData.wait=(i-V.shownBags)*.075; m.position.y=m.userData.y+.35; }
    m.userData.wait-=dt;
    m.visible=m.userData.wait<=0;
    if(m.visible) m.position.y+=(m.userData.y+(i===inspected && !closed ? .072 : 0)-m.position.y)*ease(dt,16);
  });
  V.shownBags=nb;
  // tejpen och att kartongen glider bort till stapeln
  const tp = doneA ? Math.min(1, (0.9 - pk.done) / 0.4) : 0, slide = doneA ? Math.max(0, (0.5 - pk.done) / 0.5) : 0;
  V.tape.scale.x = Math.max(0.001, tp);
  V.tape.position.x = (-(CW + 0.12) / 2) * (1 - tp);
  V.gun.visible = doneA && tp < 1;
  V.gun.position.x = -CW / 2 + tp * CW;
  if (doneA && rid && rid !== V.labelRid) {
    V.labelRid=rid;
    V.frontLabel.material=V.lidLabel.material=cartonLabelMat(rid);
  }
  V.frontLabel.visible=V.lidLabel.visible=doneA && tp>.7;
  V.bx.position.x = V.x + slide * .66;
  if (!doneA && st === 0) V.bx.position.x = V.x;
}

// ---------- kontrollstationen: våg med display, bricka för kontrollerade, hink för kasserade ----------
function drawScale(tex, txt) {
  const c = tex.image, g = c.getContext('2d');
  g.fillStyle = '#0d1a10'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#43e07a'; g.font = `700 ${Math.round(c.height * .71)}px monospace`; g.textAlign = 'right'; g.textBaseline = 'middle';
  g.fillText(txt, c.width - 10, c.height / 2 + 2);
  tex.needsUpdate = true;
}
// Kvaliteten på vågen: siffran i sin färg och en skala från rött till grönt med en markör.
function drawQuality(tex, pct) {
  const c = tex.image, g = c.getContext('2d'), W = c.width, H = c.height, x0 = W * .06, w = W * .88;
  g.fillStyle = '#0d1a10'; g.fillRect(0, 0, W, H);
  g.fillStyle = pctColor(pct); g.font = `700 ${Math.round(H * .66)}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`${pct} %`, W / 2, H * .37);
  for (let i = 0; i <= 100; i++) { g.fillStyle = pctColor(i); g.fillRect(x0 + w * i / 101, H * .76, w / 101 + .6, H * .15); }
  g.fillStyle = '#ffffff'; g.fillRect(x0 + w * (pct + .5) / 101 - W * .012, H * .70, W * .024, H * .27);
  tex.needsUpdate = true;
}
function buildInspect(s,p) {
  const I=buildInspectionModels(p); I.update(manualStationLevel(s));drawScale(I.tex,'0 g');
  // Samma riktiga rejecthink, samma läge och samma kastmål.
  const g=I.g,bin=M(0xb8322a,{roughness:.6,side:THREE.DoubleSide});
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.20,.16,.40,20,1,true),bin);
  b.position.set(-1.34,.20,1.21);b.castShadow=true;g.add(b);
  const bot=new THREE.Mesh(new THREE.CircleGeometry(.16,20),bin);bot.rotation.x=-Math.PI/2;bot.position.set(-1.34,.01,1.21);g.add(bot);
  stationLabel(g,'rejects','REJECTS',-1.34,.29,1.402);
  // Second Look har kvar sin egen bricka för undanlagd potatis.
  box(.245,.023,.20,M(0xa6a7a0,{roughness:.65}),.39,1.032,.85,g);
  s.insG=I;
}
const scratchWash=new THREE.Vector3();
function animateInspect(s, dt) {
  const I = s.insG;
  const level=manualStationLevel(s);I.update(level);s.insBenchDetails?.update(level);
  if (s.pileG) s.pileG.visible = potStock(lineRecipe(s.line.i).variety) > 0;
  const it = s.cur;
  const w=it?.wash, partner=s.washPartner, rinsing=!!w&&!w.clumps&&(!w.checked||!!partner&&!partner.wash?.checked), brushing=!!w&&w.clumps>0&&s.wt>0;
  I.brush.position.set(brushing ? .038*Math.sin(performance.now()/43) : -.19,brushing ? 1.15: .998,brushing?1.12:1.015);
  I.stream.visible=rinsing&&s.wt>0;
  I.stream.scale.x=I.stream.scale.z=1+.22*Math.sin(performance.now()/45);
  // Färdigtvättad: kvalitet i procent. Medan man tvättar: vikten i gram.
  const pct = w?.checked ? washPct(s,it) : null;
  if (pct !== null && I.w !== `q${pct}`) { I.w = `q${pct}`; drawQuality(I.tex, pct); }
  if(I.needle)I.needle.rotation.z=2.1-(pct!==null?pct/100:it?Math.min(1,s.prog||0):0)*4.2;
  if (it) {
    it.g.visible = true;
    const signature=w&&[Math.ceil(w.clumps*9),Math.ceil(w.loose*19),Math.ceil(w.underside*22)].join();
    if(it.soilFx!==signature){it.soilFx=signature;setStage(it,0);}
    if(session.coopRole!=='guest'){
      const pos=rinsing?(partner?INSPECTION_PAIR[0]:[INSPECTION_RINSE.x,INSPECTION_RINSE.y,INSPECTION_RINSE.z]):[CHECK_SCALE.x,CHECK_SCALE.y,CHECK_SCALE.z];
      scratchWash.set(...stationPoint(s,...pos));
      it.g.position.lerp(scratchWash,Math.min(1,10*dt));
      it.g.rotation.y=stationYaw(s)+(w?.side?Math.PI*.77:0);
      it.g.rotation.x=w?.angle&&rinsing?-.45:0;
    }
    const shown = Math.round(it.w * Math.min(1, s.prog * 3)); // vågen räknar upp
    if (pct === null && shown !== I.w) { I.w = shown; drawScale(I.tex, `${shown} g`); }
  } else if (I.w !== 0) { I.w = 0; drawScale(I.tex, '0 g'); }
  if(partner){
    const pw=partner.wash,signature=pw&&[Math.ceil(pw.clumps*9),Math.ceil(pw.loose*19),Math.ceil(pw.underside*22)].join();
    if(pw&&partner.soilFx!==signature){partner.soilFx=signature;setStage(partner,0);}
    if(session.coopRole!=='guest'){
      partner.g.position.lerp(scratchWash.set(...stationPoint(s,...INSPECTION_PAIR[1])),Math.min(1,10*dt));
      partner.g.rotation.y=stationYaw(s);partner.g.rotation.x=pw?.angle&&rinsing?-.45:0;
    }
  }
  // kasserade potatisar flyger i en båge ned i hinken
  for (let i = s.toss.length - 1; i >= 0; i--) {
    const f = s.toss[i]; f.t += dt / 0.55;
    const k = Math.min(1, f.t);
    const travel = Math.min(1,k/.72), drop = Math.max(0,(k-.72)/.28);
    // Över brickan och dess ytterkant innan potatisen går ned i hinken.
    const y = .99 + Math.sin(travel*Math.PI)*.35 + travel*.15 - drop*drop*.99;
    f.it.g.position.set(...stationPoint(s,-1.34*travel,y,1.14+.07*travel));
    f.it.g.rotation.x += dt * 8;
    if (k >= 1) { scene.remove(f.it.g); s.toss.splice(i, 1); }
  }
}

// Katalogen använder exakt samma bänk och verktygsbyggare som den fysiska stationen.
// Inga spelare, varor eller G ändras; endast en separat 3D-grupp skapas.
export function manualStationPreview(id,level=2) {
  const k=STATIONS.findIndex(d=>d.id===id);
  if(k<0||k>5||!(['in','skal','skiv','fry'].includes(id)?[1,2,3,4]:[2,3,4]).includes(level))return null;
  const g=new THREE.Group(),has=level>=3,lv=has?level-3:0;
  const s={k,d:STATIONS[k],mp:g,data:{tier:0,starterTool:level>=2,tool:has?{lv,w:0}:null},line:{i:0},busy:null,ready:null,more:[],rdy:[],hung:[],toss:[],prog:0};
  buildTools(s,FLAVORS[0].c);
  if(s.handG)for(const o of s.handG)o.visible=!has;
  showStarterUpgrade(s,s.tool);
  if(s.ht)s.ht.g.visible=has;
  if(id==='in'){
    s.insG.update(level);
    s.insG.brush.position.set(-.19,.998,1.015);
    drawQuality(s.insG.tex,95);
    if(s.insG.needle)s.insG.needle.rotation.z=-1.85;
    populateInspectionPreview(s,g,level);
  }else if(id==='skal'){
    s.ht.g.visible=false;
    for(const [i,m] of s.peelerModels.entries())m.g.visible=has&&i===lv;
    s.peelerBench.g.visible=!has;s.peelerBench.update(level,true);
    s.peelScrap.visible=!has;if(s.peelScrap.peelScraps)s.peelScrap.peelScraps.visible=!has;
    if(has&&s.peelerModels[lv].scraps)s.peelerModels[lv].scraps.visible=true;
    populatePeelingPreview(s,g,level);
  }else if(id==='skiv'){
    for(const [i,m] of s.leverModels.entries()){
      m.g.visible=has&&i===lv;
      m.arm.rotation.x=-.55; m.grid.position.y=PRESS_Y+.286;
    }
    populateSlicingPreview(s,g,level,toolSlot);
  }else if(id==='fry'){
    const T=s.tool,nb=has?(lv?TOOLS.fry.up[lv-1].batch:TOOLS.fry.batch):1;
    T.p.position.x=FRY_SHIFT;T.p.scale.x=FRY_SCALE_X;
    if(T.body)T.body.scale.x=has?(lv?1:.89):.78;
    T.g.visible=!has;T.g.position.x=FRY_SHIFT;
    for(const [i,b] of T.small.entries()){b.g.visible=has&&i<nb;b.g.position.x=fryBasketX(i,nb);}
    T.progression.update(level,.15,.65);populateFryingPreview(s,g,level);
  }else if(id==='krydd'){
    s.tool.g.visible=s.tool.bowl.visible=false; s.ht.g.visible=false;
    const w=s.seasonWorkspace;
    w.g.visible=true; w.jar.visible=false;
    const bowlIndex=has?(lv?2:1):0,shakerIndex=lv?2:1;
    for(const [i,b] of w.bowls.entries())b.visible=i===bowlIndex;
    for(const [i,H] of w.shakers.entries()){
      H.g.visible=i===shakerIndex;
      H.bands.forEach((b,j)=>{
        b.visible=true;b.material.color.set(j===0?'#e5e6ee':j===1?'#e8b482':'#d7c890');
        b.scale.y=.8;b.position.y=.026+(H.h-.062)*b.scale.y/2;
      });
    }
  }else if(id==='pase'){
    s.tool.holder.visible=false;
    s.ht.rows[1].visible=has&&lv===1;
    for(const bar of s.ht.bars)bar.rotation.x=-.6;
  }
  workBench(s,g);
  // Box3 räknar annars även osynliga alternativ. De tas bort enbart från butikens instans.
  const prune=p=>{for(const c of [...p.children]){if(!c.visible)p.remove(c);else prune(c);}};
  prune(g);g.name=id+' catalog station level '+level;return g;
}
