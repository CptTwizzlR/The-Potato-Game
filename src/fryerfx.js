import { FRY_TECH } from './frying-techniques.js';
import { MathUtils } from 'three';
import { trayLayout, traySpot, stationArea, stationPoint } from './station-space.js';
// Handfritösens korgar och dräneringsbricka. Här finns bara mått, modeller och animation.
import { G } from './state.js';
import { TOOLS } from './config.js';
import { resetChips, spillChips } from './chipfx.js';

export const FRY_WELL = { x: 0, z: 1.0, up: 1.42, down: 1.155, oil: 1.262 };
export const FRY_SHIFT = 0, FRY_SCALE_X = 1.40, FRY_BASKET_GAP = 0.158;
export const preciseFryer = (s) => !!s && s.k === 3 && s.d.id === 'fry' &&
  !s.data.tier && !G.lines[s.line.i].belt && G.lines[s.line.i].product !== 'vodka';
const fryerCount = (s) => s.data.tool ? s.data.tool.lv ? TOOLS.fry.up[0].batch : TOOLS.fry.batch : 1;
export const fryBasketX = (i, n) => (i - (n - 1) / 2) * FRY_BASKET_GAP;

export const fryWorkArea = (s) => stationArea(s,'work',{
  // Samma siktplan oavsett korgens höjd; sikte på både upplyft korg och oljebad fungerar.
  x:FRY_SHIFT, y:1.34, z:FRY_WELL.z,
  w: 0.70, d: 0.89,
});
export const fryDrainArea = s => stationArea(s,'out',trayLayout(s,'out'));
export const fryDrainSlot = (s,i) => traySpot(s,'out',i);
export function fryBasketSpot(s, i) {
  const x = FRY_SHIFT + fryBasketX(i, fryerCount(s)) * FRY_SCALE_X;
  return stationPoint(s,x,FRY_WELL.up + .005,FRY_WELL.z);
}

export function startFryDrain(s, it, index, to, tilt = false) {
  const rig = s.tool, from = fryBasketSpot(s, index);
  from[1] = (fryerCount(s) > 1 ? rig?.small[index]?.y : rig?.y) ?? FRY_WELL.up;
  it.fryDrain = { t: 0, delay: index * 0.04, from, to, extra: tilt?FRY_TECH.tiltExtraSeconds:0 };
  spillChips(it, 0);
  it.g.visible = true; it.g.position.set(...from);
  it.g.rotation.set(0, 0, 0);
}

export const setFryDrainPose = (it, p, i, s) => {
  it.g.visible = true; it.g.position.set(...p);
  it.g.rotation.set(0,0,0);
  resetChips(it);
};

export function animateFryDrain(s, dt) {
  const items = s.ready ? [s.ready, ...s.rdy] : [];
  items.forEach((it, i) => {
    const f = it.fryDrain; if (!f) return;
    f.t += dt;
    const raw = Math.max(0, f.t - f.delay), extra=f.extra||0;
    if(extra && raw>.18 && raw<.18+extra){
      const tilt=(raw-.18)/extra;
      it.g.position.set(f.from[0],FRY_WELL.up+.045,f.from[2]);
      it.g.rotation.z=-Math.sin(tilt*Math.PI)*.34;
      return;
    }
    const t=raw>.18?Math.max(.18,raw-extra):raw;
    if (t >= 0.50) { setFryDrainPose(it, f.to, i, s); delete it.fryDrain; return; }
    const lift = Math.min(1, t / 0.18), tip = Math.max(0, (t - 0.18) / 0.32);
    const y = f.from[1] + (FRY_WELL.up - f.from[1]) * lift;
    // Lyft över korgens kant först, sänk lodrätt på gallret sist.
    const across=MathUtils.smoothstep(tip,.22,.85);
    it.g.position.set(f.from[0] + (f.to[0] - f.from[0]) * across,
      y + (f.to[1] - y) * MathUtils.smoothstep(tip,.65,1) + Math.sin(tip * Math.PI) * 0.33,
      f.from[2] + (f.to[2] - f.from[2]) * across);
    it.g.rotation.z = -Math.sin(tip * Math.PI) * 0.48;
    spillChips(it, tip);
  });
}
