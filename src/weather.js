// Next 18: synligt väder utomhus (regn och snö) och dagsljuset genom fönstren.
// Partiklarna ligger bara utanför lokalen, så de syns genom fönstren och på fältet.
import * as THREE from 'three';
import { scene, lights } from './engine.js';
import { PLACE, ROOM_LEFT, ROOM_RIGHT } from './config.js';
import { weatherOf, weather } from './season.js';

const N = 2600, H = 14;
let pts = null, kind = null, base = null;
const vel = new Float32Array(N);

function build() {
  const cx = (ROOM_LEFT + ROOM_RIGHT) / 2, hd = PLACE.d / 2 + 0.6, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    let x, z;
    do { x = cx + (Math.random() - 0.5) * (PLACE.w + 34); z = -hd - 8 + Math.random() * (PLACE.d + 30); } while (x > ROOM_LEFT - 0.6 && x < ROOM_RIGHT + 0.6 && Math.abs(z) < hd);
    pos[i * 3] = x; pos[i * 3 + 1] = Math.random() * H; pos[i * 3 + 2] = z;
    vel[i] = 0.7 + Math.random() * 0.6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.6, depthWrite: false }));
  pts.frustumCulled = false;
  scene.add(pts);
}

// Anropas varje bildruta.
export function updateWeather(dt) {
  if (!base) base = { ...lights.outside };
  const id = weatherOf();
  if (id !== kind) {
    kind = id;
    const w = weather();
    lights.outside.sun = base.sun * w.light; lights.outside.hemi = base.hemi * (0.6 + 0.4 * w.light);
    lights.blend(lights.k, true);
    scene.traverse((o) => { if (o.isLight && o.userData.window) { if (o.userData.i0 === undefined) o.userData.i0 = o.intensity; o.intensity = o.userData.i0 * Math.min(1.1, w.light); } }); // fönsterljuset
    if (!pts) build();
    const snow = id === 'snow', rain = id === 'rain';
    pts.visible = snow || rain;
    pts.material.size = snow ? 0.12 : 0.05;
    pts.material.color.setHex(snow ? 0xffffff : 0xaec4d8);
    pts.material.opacity = snow ? 0.85 : 0.55;
  }
  if (!pts || !pts.visible) return;
  const a = pts.geometry.attributes.position, p = a.array, fall = kind === 'snow' ? 1.2 : 11, t = performance.now() * 0.001;
  for (let i = 0; i < N; i++) {
    p[i * 3 + 1] -= fall * vel[i] * dt;
    if (kind === 'snow') p[i * 3] += Math.sin(t + i) * 0.3 * dt;
    if (p[i * 3 + 1] < 0) p[i * 3 + 1] += H;
  }
  a.needsUpdate = true;
}
