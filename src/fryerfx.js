// Handfritösens korgar och dräneringsbricka. Här finns bara mått, modeller och animation.
import * as THREE from 'three';
import { M, box, ctex } from './engine.js';
import { G } from './state.js';
import { PLACE, TOOLS } from './config.js';

export const FRY_WELL = { x: 0, z: 1.0, up: 1.42, down: 1.13, oil: 1.262 };
export const FRY_SHIFT = -0.17, FRY_SCALE_X = 1.40, FRY_BASKET_GAP = 0.17;
const TRAY = { x: 0.515, y: 0.948, z: 1.04, w: 0.46, d: 0.66 };

export const preciseFryer = (s) => !!s && s.k === 3 && s.d.id === 'fry' &&
  !s.data.tier && !G.lines[s.line.i].belt && G.lines[s.line.i].product !== 'vodka';
const fryerCount = (s) => s.data.tool ? s.data.tool.lv ? TOOLS.fry.up[0].batch : TOOLS.fry.batch : 1;
export const fryBasketX = (i, n) => (i - (n - 1) / 2) * FRY_BASKET_GAP;

export const fryWorkArea = (s) => ({
  // Samma siktplan oavsett korgens höjd; sikte på både upplyft korg och oljebad fungerar.
  part: 'work', xyz: [s.x + FRY_SHIFT, 1.34, s.z + FRY_WELL.z],
  w: 0.70, d: 0.89,
});
export const fryDrainArea = (s) => ({
  part: 'out', xyz: [s.x + TRAY.x, TRAY.y, s.z + TRAY.z], w: TRAY.w, d: TRAY.d,
});
export const fryDrainSlot = (s, i) => [s.x + TRAY.x, TRAY.y, s.z + TRAY.z + (i % 3 - 1) * 0.22];
export function fryBasketSpot(s, i) {
  const x = FRY_SHIFT + fryBasketX(i, fryerCount(s)) * FRY_SCALE_X;
  return [s.x + x, FRY_WELL.up + 0.005, s.z + FRY_WELL.z];
}

const sheet = M(0x9caab5, { metalness: 0.53, roughness: 0.4 });
const rim = M(0x38596b, { metalness: 0.35, roughness: 0.45 });
const green = M(0x3fbf6a);
let labelMat;
export function buildFryDrain(p) {
  const g = new THREE.Group(), { x, y, z, w, d } = TRAY;
  box(w, 0.028, d, sheet, x, y - 0.014, z, g);
  for (const i of [-1, 1]) box(0.022, 0.034, d, rim, x + i * w / 2, y + 0.017, z, g);
  box(w, 0.038, 0.022, rim, x, y + 0.019, z + d / 2, g);
  for (const i of [-1, 1]) {
    box(w - 0.04, 0.008, 0.016, rim, x, y + 0.004, z + i * 0.11, g);
    box(w - 0.04, 0.02, 0.10, rim, x, y - 0.025, z + i * 0.25, g);
  }
  box(w * 0.86, 0.015, 0.011, green, x, y + 0.009, z + d / 2 + 0.018, g);
  if (!labelMat) labelMat = new THREE.MeshBasicMaterial({ map: ctex(128, 40, (c, a, b) => {
    c.fillStyle = '#224337'; c.fillRect(0, 0, a, b);
    c.fillStyle = '#b7f4ce'; c.font = 'bold 25px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('OUT', a / 2, b / 2);
  }) });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.044), labelMat);
  sign.position.set(x, y + 0.016, z + d / 2 + 0.023); g.add(sign); p.add(g);
  return g;
}

export function startFryDrain(s, it, index, to) {
  const rig = s.tool, from = fryBasketSpot(s, index);
  from[1] = (fryerCount(s) > 1 ? rig?.small[index]?.y : rig?.y) ?? FRY_WELL.up;
  it.fryDrain = { t: 0, delay: index * 0.04, from, to };
  it.g.visible = true; it.g.position.set(...from);
  it.g.scale.setScalar(0.52); it.g.rotation.set(0, 0, 0);
}

export const setFryDrainPose = (it, p, i, s) => {
  it.g.visible = true; it.g.position.set(...p);
  it.g.scale.setScalar(PLACE.shopDivider && s?.data.sout ? Math.min(0.68, 0.142 / it.g.userData.portion.x) : 0.68); it.g.rotation.set(0, i * 0.65, 0);
};

export function animateFryDrain(s, dt) {
  const items = s.ready ? [s.ready, ...s.rdy] : [];
  items.forEach((it, i) => {
    const f = it.fryDrain; if (!f) return;
    f.t += dt;
    const t = Math.max(0, f.t - f.delay);
    if (t >= 0.50) { setFryDrainPose(it, f.to, i, s); delete it.fryDrain; return; }
    const lift = Math.min(1, t / 0.18), tip = Math.max(0, (t - 0.18) / 0.32);
    const y = f.from[1] + (FRY_WELL.up - f.from[1]) * lift;
    it.g.position.set(f.from[0] + (f.to[0] - f.from[0]) * tip,
      y + (f.to[1] - y) * tip * tip + Math.sin(tip * Math.PI) * 0.05,
      f.from[2] + (f.to[2] - f.from[2]) * tip);
    it.g.rotation.z = -Math.sin(tip * Math.PI) * 0.48;
    it.g.scale.setScalar(0.52 + tip * 0.16);
  });
}
