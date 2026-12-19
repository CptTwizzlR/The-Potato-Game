import { stationPoint, stationYaw } from './station-space.js';
import { CHECK_IN, CHECK_OUT, BAG_OUT, BAG_SLOT_X, BAG_SLOT_Z, bagInputSlot } from './handstations.js';
// Handarbetsbänkarnas verktyg: skalare, kniv, frityrkorg och kryddströare som syns röra sig när spelaren arbetar.
// Bara utseende: inget här ändrar spelstatus G. Allt ligger i stationens s.mp-grupp och döljs när en maskin köps.
import * as THREE from 'three';
import { M, mat, box, cyl, ctex, scene } from './engine.js';
import { emit, pm } from './particles.js';
import { FLAVORS, CARTON, TOOLS, UNSALTED } from './config.js';
import { recipeById, potStock, lineRecipe } from './recipes.js';
import { G } from './state.js';
import { aimedSeasoning, buildSeasonWorkspace, animateSeasonWorkspace, animateSeasonOutput } from './seasonfx.js';
import { buildPeelingBoard, buildCrankPeelers, animateCrankPeeler } from './peelerfx.js';
import { FRY_WELL as FRY, FRY_SHIFT, FRY_SCALE_X, preciseFryer, fryBasketX, buildFryDrain, animateFryDrain } from './fryerfx.js';

const R = 0.1; // ungefärlig potatisradie
const BOARD_TOP = 0.975; // skärbrädans ovansida

// Var varan ligger på bänken [x, y] (lokalt, z = 1.05). Fritösen: varan ligger i korgen.
export const BENCH_POS = { skal: [0, 0.92], skiv: [-0.12, 0.975], fry: [FRY.x, FRY.up + 0.005], krydd: [-0.2, 0.93], pase: [-0.42, 0.93] };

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
    buildSlice(s, p); s.handG.push(s.tool.g, s.tool.slices);
    s.leverModels = [TOOLS.skiv.batch, ...TOOLS.skiv.up.map((u) => u.batch)].map((n) => leverSlicer(p, n));
  }
  if (id === 'fry') {
    const v = new THREE.Group(); p.add(v);
    s.tool = buildFryer(v);
    s.fryDrainTray = buildFryDrain(p);
  }
  if (id === 'krydd') { buildSeason(s, p, flavorColor); s.handG.push(s.tool.g, s.tool.bowl); s.ht = crankDrum(p, 0xe6e2d8, true); buildSeasonWorkspace(s); }
  if (id === 'pase') {
    buildBagging(s, p, flavorColor);
    s.handG.push(s.tool.g);
    s.ht = scaleSealer(p);
    s.baggingOut = benchTray(p, BAG_OUT, 0x315e4c, 'SEALED');
  }
  if (id === 'in') { s.ht = washTub(p); buildInspect(s, p); }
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
const PRESS_Z = 1.05, PRESS_Y = 1.235, PAN_Y = 0.946, LANE_GAP = 0.235;
export const leverLaneX = (i, n) => (i - (n - 1) / 2) * LANE_GAP;
export const leverExit = (s, i) => stationPoint(s, leverLaneX(i, leverLanes(s.data.tool?.lv)), PRESS_Y - 0.08, PRESS_Z);
export const leverPan = (s, i) => {
  const n = leverLanes(s.data.tool?.lv);
  return stationPoint(s, leverLaneX(i % n, n), PAN_Y + Math.floor(i / n) * 0.045, PRESS_Z + 0.03);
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
    for (const dx of [-0.085, -0.042, 0, 0.042, 0.085]) box(0.01, 0.018, 0.28, mat.steel, x + dx, PRESS_Y, PRESS_Z, g);
    if (i < n - 1) box(0.022, 0.09, 0.30, metal, x + LANE_GAP / 2, PRESS_Y + 0.025, PRESS_Z, g);
  }
  box(w - 0.04, 0.016, 0.48, metal, 0, PAN_Y - 0.015, PRESS_Z + 0.03, g);
  for (const z of [PRESS_Z - 0.20, PRESS_Z + 0.26]) box(w - 0.04, 0.045, 0.021, metal, 0, PAN_Y + 0.008, z, g);
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) box(0.02, 0.045, 0.48, metal, x, PAN_Y + 0.008, PRESS_Z + 0.03, g);
  const grid = new THREE.Group(); grid.position.set(0, PRESS_Y + 0.29, PRESS_Z - 0.008); g.add(grid);
  box(w - 0.05, 0.055, 0.27, metal, 0, 0.03, 0, grid);
  for (let i = 0; i < n; i++) box(0.175, 0.042, 0.22, grip, leverLaneX(i, n), -0.014, 0, grid);
  const arm = new THREE.Group(); arm.position.set(w / 2 - 0.05, PRESS_Y + 0.39, PRESS_Z - 0.15); g.add(arm);
  box(0.034, 0.034, 0.46, metal, 0, 0, 0.23, arm);
  box(0.054, 0.052, 0.15, grip, 0, 0, 0.44, arm);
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
    box(0.61, 0.055, 0.205, blue, -0.425, 0.949, z, row);
    for (const x of BAG_SLOT_X) {
      box(0.234, 0.01, 0.166, pale, x, 0.963, z, row);
      box(0.19, 0.005, 0.12, mat.steel, x, 0.969, z, row);
    }
    const bar = new THREE.Group(); bar.position.set(-0.425, 0.99, z - 0.083); row.add(bar);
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

// Tvättbalja med galler på golvet bredvid säcken.
function washTub(p) {
  const g = new THREE.Group();
  const tub = bowlOpen(0.3, 0.24, 0.3, 0x8a99a8, 0.85, 0.15, 1.15, g);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), M(0x5d8fb5, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.8 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0.85, 0.24, 1.15); g.add(water);
  for (let i = -2; i <= 2; i++) box(0.5, 0.01, 0.012, mat.steel, 0.85, 0.28, 1.15 + i * 0.08, g); // gallret
  p.add(g);
  return { kind: 'tub', g, tub };
}

function buildPeel(s, p) {
  s.peelScrap = bowl(0.17, 0.13, 0.12, 0x6a8fb0, -0.45, 0.98, 1.0, p); // skålen för skalen
  // Y-skalare: handtag längs x, en gaffel och ett tvärställt blad i spetsen. Origo = bladet.
  const g = new THREE.Group();
  box(0.12, 0.024, 0.032, M(0x2b6cb0, { roughness: 0.4 }), 0.115, 0.012, 0, g);
  for (const z of [-0.03, 0.03]) box(0.06, 0.008, 0.008, mat.steel, 0.03, 0.008, z, g);
  box(0.012, 0.006, 0.066, mat.steel, 0, 0.004, 0, g);
  g.scale.setScalar(1.3);
  p.add(g);
  s.tool = { kind: 'skal', g, ph: 0, a: 0, rest: new THREE.Vector3(0.42, 0.935, 1.18) };
  g.position.copy(s.tool.rest);
}

function buildSlice(s, p) {
  box(0.7, 0.05, 0.45, M(0xe2c290), -0.1, 0.95, 1.05, p); // skärbräda
  // kokkniv: bladet står i y–z-planet, handtaget pekar mot spelaren. Origo = eggens mitt.
  const g = new THREE.Group();
  box(0.005, 0.07, 0.26, mat.steel, 0, 0.035, -0.05, g);
  box(0.022, 0.034, 0.13, M(0x3a2a1e), 0, 0.045, 0.13, g);
  p.add(g);
  // skivor som läggs upp bredvid potatisen medan man skär
  const sm = M(0xf1d27a, { roughness: 0.6 }), slices = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const d = cyl(0.062, 0.062, 0.008, sm, 0.13 + i * 0.014, BOARD_TOP + 0.05, 1.05, slices, 16);
    d.rotation.z = Math.PI / 2 - 0.55; d.visible = false;
  }
  p.add(slices);
  s.tool = { kind: 'skiv', g, slices, ph: 0, n: 0, rest: new THREE.Vector3(0.38, BOARD_TOP + 0.003, 1.22), restRot: -Math.PI / 2 };
  g.position.copy(s.tool.rest); g.rotation.z = s.tool.restRot;
}

// Trådkorg av linjer: stänger på alla sidor, en botten och tre varv runt om.
function wireBasket(w, h, d) {
  const v = [], seg = (a, b) => v.push(...a, ...b), nx = 9, nz = 7;
  for (let i = 0; i <= nx; i++) {
    const x = -w / 2 + (i * w) / nx;
    seg([x, 0, -d / 2], [x, h, -d / 2]); seg([x, 0, d / 2], [x, h, d / 2]); seg([x, 0, -d / 2], [x, 0, d / 2]);
  }
  for (let i = 0; i <= nz; i++) {
    const z = -d / 2 + (i * d) / nz;
    seg([-w / 2, 0, z], [-w / 2, h, z]); seg([w / 2, 0, z], [w / 2, h, z]); seg([-w / 2, 0, z], [w / 2, 0, z]);
  }
  for (const y of [h / 2]) {
    seg([-w / 2, y, -d / 2], [w / 2, y, -d / 2]); seg([-w / 2, y, d / 2], [w / 2, y, d / 2]);
    seg([-w / 2, y, -d / 2], [-w / 2, y, d / 2]); seg([w / 2, y, -d / 2], [w / 2, y, d / 2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xb9bfc5 }));
}

function buildFryer(p) {
  const dark = M(0x1c1e21, { roughness: 0.5 }), steel = mat.steel;
  // stålhus med fötter, bakstänkskydd och krokskena
  box(0.8, 0.32, 0.56, steel, 0, 1.1, FRY.z, p);
  for (const a of [-0.36, 0.36]) for (const b of [-0.24, 0.24]) cyl(0.02, 0.02, 0.02, dark, a, 0.93, FRY.z + b, p, 8);
  box(0.8, 0.34, 0.03, steel, 0, 1.43, FRY.z - 0.27, p);
  box(0.62, 0.025, 0.03, dark, 0, 1.56, FRY.z - 0.245, p);
  for (const a of [-0.2, 0.2]) box(0.015, 0.06, 0.015, dark, a, 1.53, FRY.z - 0.23, p);
  // oljebrunnen med kant
  const oil = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), M(0xc07a18, { emissive: 0x7a3c06, emissiveIntensity: 0.45, roughness: 0.08, metalness: 0 }));
  oil.rotation.x = -Math.PI / 2; oil.position.set(FRY.x, FRY.oil, FRY.z); p.add(oil);
  for (const z of [-0.2, 0.2]) box(0.56, 0.03, 0.03, steel, 0, FRY.oil + 0.01, FRY.z + z, p);
  for (const x of [-0.265, 0.265]) box(0.03, 0.03, 0.4, steel, x, FRY.oil + 0.01, FRY.z, p);
  // kontrollpanel på framsidan: två rattar, termometer och en lampa som lyser när korgen är nere
  const panel = box(0.72, 0.13, 0.02, dark, 0, 1.12, FRY.z + 0.285, p);
  panel.rotation.x = -0.15;
  for (const x of [-0.24, -0.1]) {
    const k = cyl(0.028, 0.028, 0.03, M(0x111111), x, 1.12, FRY.z + 0.305, p, 16); k.rotation.x = Math.PI / 2;
    box(0.006, 0.02, 0.005, M(0xffffff), x, 1.13, FRY.z + 0.322, p);
  }
  const dial = cyl(0.035, 0.035, 0.008, M(0xf3f1ea), 0.08, 1.12, FRY.z + 0.3, p, 20); dial.rotation.x = Math.PI / 2;
  const needle = box(0.004, 0.028, 0.004, M(0xc0392b), 0.08, 1.125, FRY.z + 0.306, p);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: 0x552200 }));
  lamp.position.set(0.24, 1.12, FRY.z + 0.302); p.add(lamp);
  // korgen med långt handtag mot spelaren
  const g = new THREE.Group();
  g.add(wireBasket(0.36, 0.15, 0.28));
  for (const z of [-0.14, 0.14]) box(0.37, 0.012, 0.012, steel, 0, 0.15, z, g);
  for (const x of [-0.18, 0.18]) box(0.012, 0.012, 0.29, steel, x, 0.15, 0, g);
  const rod = box(0.018, 0.018, 0.34, steel, 0, 0.21, 0.29, g); rod.rotation.x = -0.35;
  box(0.035, 0.035, 0.13, dark, 0, 0.285, 0.5, g).rotation.x = -0.35;
  g.position.set(FRY.x, FRY.up, FRY.z); p.add(g);
  // Next 21: upp till tre smala korgar sida vid sida, var och en med eget handtag
  const small = [-0.17, 0, 0.17].map((x) => {
    const b = new THREE.Group();
    b.add(wireBasket(0.15, 0.13, 0.27));
    for (const z of [-0.135, 0.135]) box(0.16, 0.01, 0.01, steel, 0, 0.13, z, b);
    const r = box(0.014, 0.014, 0.3, steel, 0, 0.19, 0.27, b); r.rotation.x = -0.35;
    box(0.03, 0.03, 0.1, M(0x2b2b2b), 0, 0.255, 0.45, b).rotation.x = -0.35;
    b.position.set(x, FRY.up, FRY.z); b.visible = false; p.add(b);
    return { g: b, x, y: FRY.up };
  });
  return { kind: 'fry', p, g, oil, lamp, needle, y: FRY.up, bub: 0, temp: 0, small };
}

function buildSeason(s, p, color) {
  const bw = bowl(0.27, 0.17, 0.13, 0xe6e2d8, -0.2, 0.985, 1.05, p);
  const g = new THREE.Group();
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
  const has = !!(s.data.tool && !s.data.tier); // köpt handverktyg på bänken
  const peelFocus = s.peelerModels && !G.lines[s.line.i].belt;
  const peeler = peelFocus && s.peelerModels[s.data.tool?.lv ? 1 : 0];
  if (s.peelerModels) {
    for (const m of s.peelerModels) m.g.visible = has && m === peeler;
    s.peelerBench.g.visible = peelFocus && !has;
    s.peelerBench.catcher.visible = !s.data.sout;
    s.peelScrap.visible = !peelFocus || !has;
  }
  const seasonModern = aimedSeasoning(s);
  if (s.seasonWorkspace) animateSeasonWorkspace(s, seasonModern, dt);
  if (seasonModern) animateSeasonOutput(s, dt);
  const handTool = s.leverModels ? s.leverModels[s.data.tool?.lv ? 1 : 0] : s.ht;
  if (s.leverModels) for (const model of s.leverModels) model.g.visible = has && model === handTool;
  else if (handTool) handTool.g.visible = has && !peeler && !seasonModern;
  if (s.handG) for (const o of s.handG) o.visible = !has && !seasonModern;
  s.wt = Math.max(0, (s.wt || 0) - dt);
  if (s.insG) {
    s.insG.input.visible = !G.lines[s.line.i].belt;
    animateInspect(s, dt);
  }
  if (s.baggingOut) s.baggingOut.visible = !G.lines[s.line.i].belt && !s.data.sout;
  if (seasonModern) return;
  if (has && peeler) { animateCrankPeeler(s, peeler, dt); return; }
  if (has && handTool) { animateHandTool(s, handTool, dt); return; }
  const T = s.tool;
  if (!T) return;
  const on = s.wt > 0 && !!s.busy;
  if (T.kind === 'skal') peel(s, T, on, dt, peelFocus);
  else if (T.kind === 'skiv') slice(s, T, on, dt);
  else if (T.kind === 'fry') {
    const precise = preciseFryer(s);
    T.p.position.x = precise ? FRY_SHIFT : 0;
    T.p.scale.x = precise ? FRY_SCALE_X : 1;
    s.fryDrainTray.visible = precise && !s.data.sout;
    fry(s, T, dt, precise);
    if (precise) animateFryDrain(s, dt);
  }
  else if (T.kind === 'krydd') season(s, T, on, dt);
  else if (T.kind === 'pase') bagging(s, T, on, dt);
}

const tgt = new THREE.Vector3();

function peel(s, T, on, dt, peelFocus) {
  const [bx, by] = BENCH_POS.skal, cy = by + (peelFocus ? 0.117 : 0.09), cz = 1.05;
  let rot = 0;
  if (on) {
    const before = T.ph;
    T.ph += dt * 1.5; // drag per sekund
    const u = T.ph % 1, a = 0.75; // a = vinkel från toppen mot spelaren
    const stroke = u < 0.7 ? u / 0.7 : 1 - (u - 0.7) / 0.3;
    const lift = u < 0.7 ? 0 : 0.04 * Math.sin(((u - 0.7) / 0.3) * Math.PI);
    tgt.set(bx - 0.1 + 0.18 * stroke, cy + (R + lift) * Math.cos(a), cz + (R + lift) * Math.sin(a));
    rot = a;
    // ett drag är klart: ett skal flyger iväg och potatisen vrids ett snäpp
    if ((before % 1) < 0.7 && u >= 0.7) {
      const w = world(s, tgt.x, tgt.y, tgt.z);
      emit(w.x, w.y, w.z, pm.peel, 3, { s: 0.03, v: 0.5, vy: 0.9, g: 9, life: 0.45, size: 0.035 });
      T.turn = (T.turn || 0) + 0.85;
    }
  } else if (peelFocus) tgt.set(0.14, 0.949, 1.285);
  else tgt.copy(T.rest);
  // potatisen vrids mjukt mot nästa läge
  const m = s.busy && s.busy.g.children[0];
  if (m && T.turn) { const d = Math.min(T.turn, dt * 4); m.rotation.x += d; T.turn -= d; }
  if (!s.busy) T.turn = 0;
  T.g.position.lerp(tgt, ease(dt, on ? 25 : 8));
  T.a += (rot - T.a) * ease(dt, 12);
  T.g.rotation.x = T.a;
}

function slice(s, T, on, dt) {
  const [bx] = BENCH_POS.skiv, it = s.busy, prog = it ? s.prog : 0;
  let rz = T.restRot;
  if (on) {
    const before = T.ph;
    T.ph += dt * 3.2; // hugg per sekund
    const h = 0.5 - 0.5 * Math.cos(T.ph * Math.PI * 2); // 0 = eggen mot brädan
    tgt.set(bx + 0.09 - 0.18 * prog, BOARD_TOP + h * 0.22, 1.05);
    rz = 0;
    if (Math.floor(before) !== Math.floor(T.ph)) { // hugget når brädan
      const w = world(s, tgt.x, BOARD_TOP + 0.02, 1.05);
      emit(w.x, w.y, w.z, pm.chip, 2, { s: 0.03, v: 0.4, vy: 0.6, g: 9, life: 0.35, size: 0.03 });
    }
  } else tgt.copy(T.rest);
  T.g.position.lerp(tgt, ease(dt, on ? 30 : 8));
  T.g.rotation.z += (rz - T.g.rotation.z) * ease(dt, 12);
  T.g.rotation.y += ((on ? -0.6 : 0) - T.g.rotation.y) * ease(dt, 12); // vriden så att bladet syns från spelaren
  // skivorna läggs upp i takt med arbetet, potatisen krymper
  const n = it && !s.ready ? Math.floor(prog * 8) : 0;
  if (n !== T.n) { T.n = n; T.slices.children.forEach((d, i) => { d.visible = i < n; }); }
  const m = it && it.stage < 2 && it.g.children[0];
  if (m) { if (m.userData.s0 === undefined) m.userData.s0 = m.scale.x; m.scale.setScalar(m.userData.s0 * (1 - 0.55 * prog)); }
}

function fry(s, T, dt, precise) {
  // Otto: med flera korgar går alla ned och upp tillsammans, de är egentligen en större korg
  const multi = !!(s.data.tool && !s.data.tier), lv = multi ? s.data.tool.lv || 0 : 0;
  const nb = multi ? (lv ? TOOLS.fry.up[lv - 1].batch : TOOLS.fry.batch) : 0;
  T.g.visible = !multi;
  const its = multi ? (s.busy ? [s.busy, ...(s.more || [])] : precise ? [] : [s.ready, ...(s.rdy || [])].filter(Boolean)) : [];
  T.small.forEach((b, i) => {
    b.g.visible = multi && i < nb;
    if (!b.g.visible) return;
    const dn = !!s.frying;
    b.y += ((dn ? FRY.down : FRY.up) - b.y) * ease(dt, dn ? 6 : 5);
    b.g.position.y = b.y;
    const x = b.g.position.x = precise ? fryBasketX(i, nb) : b.x;
    const it = its[i];
    if (it) {
      it.g.visible = true; it.g.rotation.set(0, 0, 0);
      it.g.position.set(s.x + (precise ? FRY_SHIFT + x * FRY_SCALE_X : x), b.y + 0.005, s.z + FRY.z);
      it.g.scale.setScalar(precise ? 0.5 : 1);
    }
  });
  const down = !!s.frying, it = multi ? null : s.busy || (precise ? null : s.ready);
  T.y += ((!multi && down ? FRY.down : FRY.up) - T.y) * ease(dt, down ? 6 : 5);
  T.g.position.y = T.y;
  if (it) {
    it.g.position.set(s.x + (precise ? FRY_SHIFT : FRY.x), T.y + 0.005, s.z + FRY.z);
    it.g.scale.setScalar(precise ? 0.74 : 1);
  }
  T.temp += ((down ? 1 : 0) - T.temp) * ease(dt, 1.5);
  T.needle.rotation.z = 0.9 - T.temp * 1.8; // termometern sjunker när kall mat läggs i, stiger igen
  T.lamp.material.color.setHex(down ? 0xff7a1a : 0x552200);
  T.oil.material.emissiveIntensity = down ? 0.6 + Math.sin(performance.now() * 0.02) * 0.12 : 0.45;
  // bubblor i oljan medan korgen är nere
  if (down && (multi || T.y < FRY.oil)) {
    T.bub += dt;
    if (T.bub > 0.05) {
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
      it.g.position.set(s.x + DRUM.x + Math.cos(a) * r, DRUM.floor + lift + bob, s.z + DRUM.z + Math.sin(a) * r);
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
    const down = since < 0.22, lv = s.data.tool?.lv || 0;
    H.a += ((down ? 0.19 : -0.55) - H.a) * ease(dt, down ? 31 : 12);
    H.arm.rotation.x = H.a;
    H.grid.position.y = PRESS_Y + 0.05 + (0.19 - H.a) / 0.74 * 0.24;
    if (s.busy) items.forEach((it, i) => {
      const v = toolSlot(id, i, lv);
      it.g.position.set(...stationPoint(s, ...v));
    });
    for (const it of s.ready ? [s.ready, ...s.rdy] : []) {
      const f = it.sliceFall; if (!f?.to) continue;
      f.t += dt;
      const t = Math.max(0, f.t - 0.09);
      const u = Math.min(1, t / 0.33), pan = f.pan, a = f.from, dest = f.to;
      const v = Math.min(1, Math.max(0, (t - 0.33) / 0.23));
      const pos = u < 1 ? [a[0] + (pan[0] - a[0]) * u, a[1] + (pan[1] - a[1]) * u * u, a[2] + (pan[2] - a[2]) * u]
        : [pan[0] + (dest[0] - pan[0]) * v, pan[1] + (dest[1] - pan[1]) * v, pan[2] + (dest[2] - pan[2]) * v];
      it.g.position.set(...pos); it.g.visible = f.t >= 0.09;
      it.g.rotation.set(u < 1 ? Math.sin(u * Math.PI) * 0.65 : 0, stationYaw(s) + Math.PI / 2, 0);
      if (v === 1 || (u === 1 && pan.every((p, i) => Math.abs(p - dest[i]) < 0.001))) delete it.sliceFall;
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
  V.bags.forEach((m, i) => {
    if (i >= nb) { m.visible=false; m.userData.wait=0; m.position.y=m.userData.y+.35; return; }
    if (i >= V.shownBags) { m.userData.wait=(i-V.shownBags)*.075; m.position.y=m.userData.y+.35; }
    m.userData.wait-=dt;
    m.visible=m.userData.wait<=0;
    if(m.visible) m.position.y+=(m.userData.y-m.position.y)*ease(dt,16);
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
  g.fillStyle = '#43e07a'; g.font = '700 34px monospace'; g.textAlign = 'right'; g.textBaseline = 'middle';
  g.fillText(txt, c.width - 10, c.height / 2 + 2);
  tex.needsUpdate = true;
}
// Färg och text skiljer råvarans kö från det som kan tas vidare.
function benchTray(p, t, color, label) {
  const g = new THREE.Group(); g.position.set(t.x, 0, t.z); p.add(g);
  const base = M(color, { roughness: 0.78 }), rim = M(color, { roughness: 0.52, metalness: 0.14 });
  const y = t.y - 0.012;
  box(t.w, 0.022, t.d, base, 0, y, 0, g);
  for (const z of [-t.d / 2, t.d / 2]) box(t.w, 0.036, 0.015, rim, 0, y + 0.023, z, g);
  for (const x of [-t.w / 2, t.w / 2]) box(0.015, 0.036, t.d, rim, x, y + 0.023, 0, g);
  const tex = ctex(256, 64, (c, w, h) => {
    c.fillStyle = '#172328'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#eaf2ee'; c.font = 'bold 42px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(label, w / 2, h / 2 + 3);
  });
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(t.w - 0.04, 0.29), 0.065), new THREE.MeshBasicMaterial({ map: tex }));
  tag.rotation.x = -0.55; tag.position.set(0, 0.912, t.d / 2 + 0.016); g.add(tag);
  return g;
}
function buildInspect(s, p) {
  const g = new THREE.Group(); p.add(g);
  // vågen mitt på bordet
  box(0.3, 0.04, 0.26, M(0xe8e4da), 0, 0.94, 1.05, g);
  box(0.24, 0.01, 0.2, mat.steel, 0, 0.965, 1.05, g);
  const tex = ctex(128, 48, (c, w, h) => { c.fillStyle = '#0d1a10'; c.fillRect(0, 0, w, h); });
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.05), new THREE.MeshBasicMaterial({ map: tex }));
  disp.position.set(0, 0.945, 1.185); disp.rotation.x = -0.5; g.add(disp);
  drawScale(tex, '0 g');
  benchTray(g, CHECK_OUT, 0x315e4c, 'CHECKED');
  const input = benchTray(g, CHECK_IN, 0x3c576a, 'UNCHECKED');
  // hinken för kasserade potatisar på golvet
  const bin = M(0xb8322a, { roughness: 0.6, side: THREE.DoubleSide });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.4, 20, 1, true), bin);
  b.position.set(-1.05, 0.2, 1.65); b.castShadow = true; g.add(b);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), bin); bot.rotation.x = -Math.PI / 2; bot.position.set(-1.05, 0.01, 1.65); g.add(bot);
  const lbl = ctex(128, 40, (c, w, h) => { c.fillStyle = '#f3f1ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#b8322a'; c.font = '700 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('REJECTS', w / 2, h / 2 + 2); });
  const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06), new THREE.MeshBasicMaterial({ map: lbl }));
  lm.position.set(-1.05, 0.3, 1.852); g.add(lm);
  s.insG = { g, tex, w: -1, input };
}
function animateInspect(s, dt) {
  const I = s.insG;
  if (s.pileG) s.pileG.visible = potStock(lineRecipe(s.line.i).variety) > 0;
  const it = s.cur;
  if (it) {
    it.g.visible = true;
    if (s.wt > 0) it.g.rotation.y += dt * 2.5; // vänds och granskas
    const shown = Math.round(it.w * Math.min(1, s.prog * 3)); // vågen räknar upp
    if (shown !== I.w) { I.w = shown; drawScale(I.tex, `${shown} g`); }
  } else if (I.w !== 0) { I.w = 0; drawScale(I.tex, '0 g'); }
  // kasserade potatisar flyger i en båge ned i hinken
  for (let i = s.toss.length - 1; i >= 0; i--) {
    const f = s.toss[i]; f.t += dt / 0.55;
    const k = Math.min(1, f.t), [x0, , z0] = stationPoint(s, 0, 0, 1.05), [x1, , z1] = stationPoint(s, -1.05, 0, 1.65);
    f.it.g.position.set(x0 + (x1 - x0) * k, 0.975 + Math.sin(k * Math.PI) * 0.45 - k * 0.8, z0 + (z1 - z0) * k);
    f.it.g.rotation.x += dt * 8;
    if (k >= 1) { scene.remove(f.it.g); s.toss.splice(i, 1); }
  }
}

// ---------- påsbordet för hand: öppna påsen, skopa i chipsen, väg, vik och svetsa ----------
// Stegen följer s.prog, så att allt står still där man släpper E.
export const PASE_STEPS = [[0.2, 'open a bag'], [0.65, 'scoop in the chips'], [0.8, 'weigh the bag'], [1, 'fold and seal the bag']];
export const paseStep = (p) => PASE_STEPS.findIndex(([e]) => p < e || e === 1);
const BAG = { x: 0.08, y: 0.97, z: 1.05, stackX: 0.13, stackZ: 0.79, h: 0.3 };
function buildBagging(s, p, color) {
  const g = new THREE.Group(); p.add(g);
  const bagM = M(color, { roughness: 0.35, metalness: 0.25 });
  // hög med platta påsar till höger
  for (let i = 0; i < 6; i++) box(0.2, 0.008, 0.3, bagM, BAG.stackX + rnd2(i) * 0.01, 0.925 + i * 0.009, BAG.stackZ, g).rotation.y = rnd2(i + 4) * 0.08;
  // köksvåg i mitten med siffror
  box(0.26, 0.04, 0.24, M(0xe8e4da), BAG.x, 0.94, BAG.z, g);
  box(0.22, 0.008, 0.2, mat.steel, BAG.x, 0.964, BAG.z, g);
  const tex = ctex(128, 48, (c, w, h) => { c.fillStyle = '#0d1a10'; c.fillRect(0, 0, w, h); });
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.045), new THREE.MeshBasicMaterial({ map: tex }));
  disp.position.set(BAG.x, 0.945, BAG.z + 0.123); disp.rotation.x = -0.5; g.add(disp);
  drawScale(tex, '0 g');
  // påsen som fylls: kropp med origo i botten, mörk öppning, chipshög som växer och en flik som viks
  const bag = new THREE.Group(); g.add(bag);
  const body = new THREE.Group(); bag.add(body);
  box(0.2, BAG.h, 0.08, bagM, 0, BAG.h / 2, 0, body);
  box(0.12, 0.08, 0.002, M(0xf3f1ea), 0, BAG.h * 0.55, 0.041, body); // etiketten
  const mouth = box(0.18, 0.004, 0.06, M(0x1a1a1a), 0, BAG.h + 0.002, 0, body);
  // chipsen som syns i påsens öppning: små böjda skivor som läggs dit en i taget
  const heap = new THREE.Group(); heap.position.y = BAG.h - 0.005; body.add(heap);
  const chipM = M(0xe2b65a, { roughness: 0.55, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), chipM);
    c.position.set(-0.06 + (i % 3) * 0.055, 0.004 + Math.floor(i / 3) * 0.008, -0.012 + Math.floor(i / 3) * 0.02);
    c.rotation.set(-Math.PI / 2 + (i % 2 ? 0.5 : -0.4), (i * 1.3) % 3, 0.3 * ((i % 3) - 1)); c.visible = false; heap.add(c);
  }
  const flap = new THREE.Group(); flap.position.set(0, BAG.h, 0.04); body.add(flap);
  box(0.2, 0.07, 0.006, bagM, 0, 0.035, -0.04, flap);
  const seam = box(0.2, 0.012, 0.012, M(0xc0c4c8, { metalness: 0.7, roughness: 0.3 }), 0, BAG.h - 0.01, 0.045, body); seam.visible = false;
  // handsvets (tång med värmebackar) som hänger på en krok tills påsen ska förslutas
  const sealer = new THREE.Group(); g.add(sealer);
  box(0.24, 0.025, 0.03, mat.dark, 0, 0, 0, sealer);
  box(0.22, 0.006, 0.02, M(0xc0392b, { emissive: 0x5a0a00, emissiveIntensity: 0.5 }), 0, -0.015, 0, sealer);
  box(0.03, 0.03, 0.12, M(0x2b6cb0), 0.1, 0.01, 0.07, sealer);
  // skopan: skål och handtag, origo i skålen
  const scoop = new THREE.Group(); g.add(scoop);
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xc8ccd0, { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }));
  scoop.add(cup);
  box(0.016, 0.016, 0.14, mat.steel, 0, 0.01, 0.1, scoop);
  const load = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), heap.material);
  load.scale.y = 0.5; load.visible = false; scoop.add(load);
  s.tool = {
    kind: 'pase', g, bag, body, mouth, heap, flap, seam, sealer, scoop, load, tex, w: -1, n: -1, puff: false,
    scoopRest: new THREE.Vector3(-0.12, 0.94, 1.3), sealRest: new THREE.Vector3(0.45, 1.06, 0.86),
  };
  scoop.position.copy(s.tool.scoopRest); sealer.position.copy(s.tool.sealRest);
}
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
function bagging(s, T, on, dt) {
  const it = s.busy, p = it ? s.prog : 0, [cx, cy] = BENCH_POS.pase;
  const open = seg(p, 0, 0.2), fill = seg(p, 0.2, 0.65), weigh = seg(p, 0.65, 0.8), seal = seg(p, 0.8, 1);
  T.bag.visible = !!it;
  if (it) {
    // 1. påsen tas från högen och vecklas ut på vågen
    const lift = Math.min(1, open * 1.6);
    T.bag.position.set(BAG.stackX + (BAG.x - BAG.stackX) * lift, BAG.y + Math.sin(lift * Math.PI) * 0.12, BAG.stackZ + (BAG.z - BAG.stackZ) * lift);
    T.body.scale.set(1, 0.06 + 0.94 * open, 0.25 + 0.75 * open);
    T.mouth.visible = open > 0.6 && seal < 0.3;
    // 2. chipsen minskar på bänken och växer i påsen
    T.heap.children.forEach((c, i) => { c.visible = fill > (i + 0.5) / 7; });
    T.heap.visible = seal < 0.3;
    if (T.chipC !== it) { T.chipC = it; if (it.mat) { T.heap.children[0].material.color.copy(it.mat.map ? new THREE.Color(0xffffff) : it.mat.color); T.heap.children[0].material.map = it.mat.map || null; T.heap.children[0].material.needsUpdate = true; } }
    // chipsen på bänken tas ett i taget i stället för att krympa (Otto: de såg mosade ut)
    if (it.stage < 5) { const ch = it.g.children, left = Math.ceil(ch.length * (1 - fill)); ch.forEach((c, i) => { c.visible = i < left; }); }
    // 4. fliken viks ned och svetsen kläms över den
    T.flap.rotation.x = -seal * 2.6;
    T.seam.visible = seal > 0.75;
  }
  // skopan går tre varv mellan chipsen och påsen
  let st = T.scoopRest, tilt = 0, loaded = false;
  if (on && fill > 0 && fill < 1) {
    const c = (fill * 3) % 1;
    const at = [cx, cy + 0.06, 1.05], top = [BAG.x - 0.02, BAG.y + BAG.h + 0.1, BAG.z];
    const k = c < 0.35 ? 0 : c < 0.6 ? (c - 0.35) / 0.25 : c < 0.8 ? 1 : 1 - (c - 0.8) / 0.2;
    tgt.set(at[0] + (top[0] - at[0]) * k, at[1] + (top[1] - at[1]) * k + Math.sin(k * Math.PI) * 0.08, 1.05);
    st = tgt; loaded = c > 0.25 && c < 0.7; tilt = c >= 0.6 && c < 0.8 ? 1.9 : c < 0.35 ? 0.5 : 0;
    if (c >= 0.6 && c < 0.8 && !T.dumped) {
      T.dumped = true;
      const w = world(s, BAG.x, BAG.y + BAG.h + 0.05, BAG.z);
      emit(w.x, w.y, w.z, pm.chip, 3, { s: 0.03, v: 0.2, vy: 0.2, g: 9, life: 0.3, size: 0.025 });
    }
    if (c < 0.6) T.dumped = false;
  }
  T.scoop.position.lerp(st, ease(dt, on ? 18 : 8));
  T.scoop.rotation.z += (tilt - T.scoop.rotation.z) * ease(dt, 14);
  T.load.visible = loaded;
  // svetstången hämtas och kläms ihop över påsens topp
  let sp = T.sealRest;
  if (it && seal > 0) {
    const down = seal > 0.45 && seal < 0.9 ? 0 : 0.06;
    tgt.set(BAG.x, BAG.y + BAG.h + 0.02 + down, BAG.z + 0.03); sp = tgt;
    if (seal > 0.5 && !T.puff) { T.puff = true; const w = world(s, BAG.x, BAG.y + BAG.h + 0.02, BAG.z); emit(w.x, w.y, w.z, pm.steam, 3, { s: 0.05, v: 0.2, vy: 0.6, life: 0.5, size: 0.05 }); }
  }
  if (seal < 0.5) T.puff = false;
  T.sealer.position.lerp(sp, ease(dt, 10));
  // 3. vågen räknar upp till påsens vikt
  const grams = it ? Math.round((it.r && it.r.bag === 'maxi' ? 300 : 150) * (weigh > 0 ? Math.min(1, 0.6 + weigh) : fill * 0.6)) : 0;
  if (grams !== T.w) { T.w = grams; drawScale(T.tex, `${grams} g`); }
}
