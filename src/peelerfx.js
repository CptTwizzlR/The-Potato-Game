import { stationPoint as xyz, stationArea, stationYaw } from './station-space.js';
// Modeller och animationer för manuell skalning. Måtten delas med siktet och varornas placering.
import * as THREE from 'three';
import { M, mat, box, cyl } from './engine.js';
import { emit, pm } from './particles.js';
import { TOOLS } from './config.js';

const DRUM = { x: -0.075, z: 0.99, y: 1.035, rim: 1.175 };
const CATCH = { x: 0.54, y: 0.946, z: DRUM.z };
const BOARD = { x: 0, y: 0.947, z: 1.05, w: 0.55, d: 0.41 };
const HAND_CATCH = { x: 0.515, y: 0.945, z: 1.04, w: 0.47, d: 0.48 };
const HAND_RESULTS = [[0, 0.115], [-0.112, -0.112], [0.112, -0.112]];
const SMALL = { n: TOOLS.skal.batch, r: 0.29, orbit: 0.14, w: 0.28, d: 0.68, cols: 1 };
const LARGE = { n: TOOLS.skal.up[0].batch, r: 0.375, orbit: 0.244, w: 0.46, d: 0.68, cols: 2 };
const spec = (s) => s.data.tool?.lv ? LARGE : SMALL;
const area = (s, part, p, w = p.w, d = p.d) => stationArea(s, part, { ...p, w, d });

export function peelerWorkArea(s) {
  const d = spec(s).r * 1.82;
  return s.data.tool ? area(s, 'work', { ...DRUM, y: DRUM.rim }, d, d) : area(s, 'work', BOARD);
}
export function peelerCatchArea(s) {
  const { w, d } = spec(s);
  return s.data.tool ? area(s, 'out', CATCH, w, d) : area(s, 'out', HAND_CATCH);
}
export const peelerBoard = (s) => xyz(s, BOARD.x, BOARD.y, BOARD.z);
export function peelerCatch(s, i) {
  if (!s.data.tool) {
    const [x, z] = HAND_RESULTS[i % HAND_RESULTS.length];
    return xyz(s, HAND_CATCH.x + x, HAND_CATCH.y, HAND_CATCH.z + z);
  }
  const { cols } = spec(s);
  return xyz(s, CATCH.x + (i % cols - (cols - 1) / 2) * 0.222, CATCH.y, CATCH.z + (Math.floor(i / cols) - 1) * 0.225);
}

function slot(s, i, spin = 0, bob = 0) {
  const { n, orbit } = spec(s), a = Math.PI * 2 * (i % n) / n + spin + Math.PI / 12;
  return xyz(s, DRUM.x + Math.cos(a) * orbit, DRUM.y + bob, DRUM.z + Math.sin(a) * orbit);
}
export const peelerInputSlot = (s, i) => slot(s, i);

const metal = M(0x9caab5, { side: THREE.DoubleSide, metalness: 0.5, roughness: 0.35 });
const frame = M(0x38596b, { metalness: 0.33, roughness: 0.4 });
const abrasive = M(0x62615b, { roughness: 0.98 });
const amber = M(0xd29446, { roughness: 0.4 });
const trayMetal = M(0xa6bac2, { metalness: 0.36, roughness: 0.53 });
const outGreen = M(0x3fbf6a);
const boardWood = M(0xcd9f6b, { metalness: 0, roughness: 0.88 });

function catchModel(p, a, w, d, wall = 0.055, inletZ = null) {
  const g = new THREE.Group();
  box(w, 0.036, d, trayMetal, a.x, a.y - 0.018, a.z, g);
  box(0.026, wall, d, metal, a.x + w / 2, a.y + wall / 2, a.z, g);
  if (inletZ === null) box(0.026, wall, d, metal, a.x - w / 2, a.y + wall / 2, a.z, g);
  else {
    // Lämna öppet där rännan mynnar i tråget.
    for (const [lo, hi] of [[a.z - d / 2, inletZ - 0.158], [inletZ + 0.158, a.z + d / 2]]) {
      if (hi > lo) box(0.026, wall, hi - lo, metal, a.x - w / 2, a.y + wall / 2, (lo + hi) / 2, g);
    }
    box(w, wall, 0.026, metal, a.x, a.y + wall / 2, a.z - d / 2, g);
  }
  box(w, wall, 0.026, metal, a.x, a.y + wall / 2, a.z + d / 2, g);
  // Den gröna kanten känner man igen från de köpta OUT-brickorna.
  box(w * 0.83, 0.017, 0.011, outGreen, a.x, a.y + 0.008, a.z + d / 2 + 0.018, g);
  p.add(g);
  return g;
}

export function buildPeelingBoard(p) {
  const g = new THREE.Group();
  box(BOARD.w, 0.027, BOARD.d, boardWood, BOARD.x, BOARD.y - 0.0135, BOARD.z, g);
  box(BOARD.w - 0.06, 0.007, 0.007, mat.wood, BOARD.x, BOARD.y + 0.001, BOARD.z - BOARD.d / 2 + 0.035, g);
  const catcher = catchModel(g, HAND_CATCH, HAND_CATCH.w, HAND_CATCH.d, 0.04);
  p.add(g);
  return { g, catcher };
}

const OPEN = 0.49, EXIT = Math.PI / 2;
const aroundDrum = (r, y, theta = EXIT) => [DRUM.x + Math.sin(theta) * r, y, DRUM.z + Math.cos(theta) * r];
const channel = ({ r, w }) => ({
  gate: aroundDrum(r - 0.016, DRUM.y + 0.014),
  pan: [CATCH.x - w / 2 + 0.10, CATCH.y + 0.014, CATCH.z],
  tray: [0.825, 0.949, CATCH.z],
});
function chute(p, a, b, w) {
  const run = b[0] - a[0], drop = a[1] - b[1], length = Math.hypot(run, drop);
  // Rakt åt höger i plan. En egen lutningsaxel håller båda sidokanterna på samma höjd.
  const g = new THREE.Group(), slope = new THREE.Group();
  g.position.set(...a); g.rotation.y = EXIT; g.add(slope);
  slope.rotation.x = Math.atan2(drop, run);
  box(w, 0.028, length + 0.03, trayMetal, 0, -0.014, length / 2, slope);
  for (const x of [-w / 2, w / 2]) box(0.022, 0.07, length, metal, x, 0.023, length / 2, slope);
  p.add(g);
  return g;
}

function buildCrankPeeler(p, spec) {
  const g = new THREE.Group();
  const { x, z, y, rim } = DRUM, { r, w, d } = spec;
  box(2 * r + 0.09, 0.047, 0.59, frame, x, 0.947, z, g);
  for (const xx of [-r * 0.78, r * 0.78]) for (const zz of [-0.23, 0.23]) {
    box(0.065, 0.095, 0.067, frame, x + xx, 0.969, z + zz, g);
    box(0.10, 0.018, 0.09, mat.dark, x + xx, 0.93, z + zz, g);
  }
  cyl(r - 0.02, r - 0.045, 0.042, metal, x, y - 0.021, z, g);
  const disk = cyl(r - 0.022, r - 0.022, 0.015, abrasive, x, y - 0.007, z, g);
  for (let i = 0; i < 10; i++) {
    const t = i * Math.PI / 5;
    const rib = box(0.07, 0.008, 0.008, metal, Math.cos(t) * r * 0.72, 0.01, Math.sin(t) * r * 0.72, disk);
    rib.rotation.y = -t;
  }
  // Den öppna överdelen visar satsen. Urtaget på höger sida leder till rännan.
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r - 0.025, rim - y, 42, 1, true, EXIT + OPEN, Math.PI * 2 - OPEN * 2), metal);
  shell.position.set(x, (y + rim) / 2, z); shell.castShadow = shell.receiveShadow = true; g.add(shell);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(r, 0.013, 8, 40, Math.PI * 2 - OPEN * 2), frame);
  lip.rotation.set(-Math.PI / 2, 0, EXIT + OPEN - Math.PI / 2);
  lip.position.set(x, rim, z); g.add(lip);
  for (const sign of [-1, 1]) {
    const [postX, postY, postZ] = aroundDrum(r, (rim + y) / 2, EXIT + sign * OPEN);
    box(0.026, 0.14, 0.032, frame, postX, postY, postZ, g);
  }
  const route = channel(spec), hinge = new THREE.Group(), flap = new THREE.Group();
  hinge.position.set(...route.gate); hinge.rotation.y = EXIT; g.add(hinge); hinge.add(flap);
  box(2 * Math.sin(OPEN) * r - 0.014, 0.096, 0.019, frame, 0, 0.048, 0, flap);
  box(0.10, 0.016, 0.024, amber, 0, 0.078, 0.018, flap);
  // Vevänden sitter mittemot utmatningen så att den inte skymmer potatisarna.
  const axleX = x - r - 0.06;
  box(0.105, 0.113, 0.13, frame, axleX + 0.02, 1.089, z, g);
  const axle = cyl(0.034, 0.034, 0.11, metal, axleX - 0.035, 1.089, z, g, 16);
  axle.rotation.z = Math.PI / 2;
  const crank = new THREE.Group(); crank.position.set(axleX - 0.074, 1.089, z); g.add(crank);
  box(0.022, 0.164, 0.026, metal, 0, 0.073, 0, crank);
  const handle = cyl(0.025, 0.024, 0.103, amber, -0.04, 0.15, 0, crank, 12); handle.rotation.z = Math.PI / 2;

  const chuteWidth = Math.min(0.29, 1.7 * Math.sin(OPEN) * r);
  const catcher = catchModel(g, CATCH, w, d, 0.055, route.pan[2]);
  for (const xx of [-w * 0.33, w * 0.33]) box(0.042, 0.046, 0.50, frame, CATCH.x + xx, CATCH.y - 0.047, CATCH.z, catcher);
  chute(catcher, route.gate, route.pan, chuteWidth);
  const transfer = chute(g, route.gate, route.tray, chuteWidth);
  p.add(g);
  return { g, crank, disk, flap, catcher, transfer, ang: 0, last: 0 };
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
    pan: xyz(s, ...route.pan),
    tray: xyz(s, ...route.tray),
    delay: 0.075 * index,
    t: 0,
    to,
  };
  it.g.position.set(...it.peelRoll.from);
  it.g.rotation.set(0, 0, 0);
  it.g.visible = true;
}

const rollAxis = new THREE.Vector3();
function roll(s, it, dt) {
  const f = it.peelRoll;
  if (!f) return;
  f.t += dt;
  const t = f.t - f.delay;
  if (t <= 0) return;
  const useTray = !!s.data.sout, mouth = useTray ? f.tray : f.pan;
  const enter = 0.17, exit = useTray ? 0.59 : 0.40, end = useTray ? 0.86 : 0.66;
  const path = t < enter ? mix(f.from, f.gate, t / enter)
    : t < exit ? mix(f.gate, mouth, (t - enter) / (exit - enter))
    : mix(mouth, f.to, Math.min(1, (t - exit) / (end - exit)));
  // Rulla runt potatisens mitt, i riktningen den faktiskt förflyttar sig.
  const dx = path[0] - it.g.position.x, dz = path[2] - it.g.position.z;
  const travel = Math.hypot(dx, dz), m = it.g.children[0];
  if (m && travel > 0.0001) m.rotateOnWorldAxis(rollAxis.set(dz, 0, -dx).normalize(), travel / 0.09);
  it.g.position.set(...path);
  if (t >= end) delete it.peelRoll;
}

export function animateCrankPeeler(s, h, dt) {
  const turn = s.cr || 0;
  h.ang += (turn * Math.PI * 2 - h.ang) * ease(dt, 13);
  h.crank.rotation.x = -h.ang;
  h.disk.rotation.y = -h.ang * 0.7;
  const stepping = performance.now() / 1000 - (s.crT ?? -9) < 0.42;
  // Alla potatisar har samma grundvinkel så att avståndet mellan dem är konstant under vevningen.
  if (s.busy) [s.busy, ...s.more].forEach((it, i) => {
    const a = h.ang * 0.36;
    const bob = stepping ? Math.abs(Math.sin(h.ang * 1.5 + i * 0.8)) * 0.054 : 0;
    it.g.position.set(...slot(s, i, a, bob));
    it.g.rotation.y = stationYaw(s) + a + i;
    const m = it.g.children[0];
    if (m && stepping) { m.rotation.x += dt * 6; m.rotation.z += dt * (i % 2 ? 3 : -3); }
  });
  const result = s.ready ? [s.ready, ...s.rdy] : [];
  const unloading = result.some((it) => it.peelRoll);
  h.flap.rotation.x += ((unloading ? Math.PI / 2 : 0) - h.flap.rotation.x) * ease(dt, 18);
  h.transfer.visible = !!s.data.sout;
  h.catcher.visible = !s.data.sout;
  for (const it of result) roll(s, it, dt);
  if (turn !== h.last && stepping) emit(...xyz(s, DRUM.x, DRUM.rim, DRUM.z), pm.peel, 2, {
    s: 0.05, v: 0.3, vy: 0.6, g: 9, life: 0.4, size: 0.03,
  });
  h.last = turn;
}
