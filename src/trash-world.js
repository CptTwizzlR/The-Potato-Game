// Soptunnan utanför huset: modell, lock som öppnas och varor som faller ned. Spelstatus ändras i logic.js.
import * as THREE from 'three';
import { scene, M, box, cyl, ctex, mat } from './engine.js';
import { addCollider } from './collision.js';
import { PLACE } from './config.js';
import { trashLayout, trashReach, TRASH_SIZE } from './trash-rules.js';
export let trashTarget = null;
let lid = null;
const falling = []; // { it, from, t, done }
const RIM = 1.12;

export function buildTrash(door = null) {
  if (trashTarget) return;
  const p = trashLayout(PLACE, door); if (!p) return;
  trashTarget = { ...p, trash: true };
  const { w, d } = TRASH_SIZE;
  const g = new THREE.Group(); g.name = 'Dumpster'; g.position.set(p.x, 0, p.z); scene.add(g);
  const body = M(0x58683f, { metalness: 0.22, roughness: 0.78 }), trim = M(0x46533b, { metalness: 0.22, roughness: 0.78 });
  const inner = M(0x262c22, { roughness: 1, metalness: 0 });
  // Öppen låda, så att det man slänger syns falla ned.
  box(w, 0.06, d, inner, 0, 0.2, 0, g);
  for (const s of [-1, 1]) {
    box(w, 0.9, 0.05, body, 0, 0.65, s * (d / 2 - 0.025), g);
    box(0.05, 0.9, d - 0.1, body, s * (w / 2 - 0.025), 0.65, 0, g);
    box(w + 0.08, 0.07, 0.08, trim, 0, 1.08, s * d / 2, g);
    box(0.08, 0.07, d, trim, s * w / 2, 1.08, 0, g);
    box(0.09, 0.09, 0.5, trim, s * (w / 2 + 0.04), 0.78, 0, g); // lyfthandtag
    for (const x of [-0.6, 0.6]) box(0.06, 0.84, 0.03, trim, x, 0.62, s * (d / 2 + 0.01), g);
    for (const x of [-0.58, 0.58]) { const wheel = cyl(0.09, 0.09, 0.06, mat.dark, x, 0.09, s * 0.32, g, 14); wheel.rotation.z = Math.PI / 2; }
  }
  const tex = ctex(512, 160, (c, W, H) => {
    c.fillStyle = '#efe4c9'; c.fillRect(0, 0, W, H); c.strokeStyle = '#46533b'; c.lineWidth = 8; c.strokeRect(8, 8, W - 16, H - 16);
    c.fillStyle = '#46533b'; c.font = '700 92px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TRASH', W / 2, H / 2 + 4);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.25), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(0, 0.72, d / 2 + 0.03); g.add(sign);
  // Locket har gångjärnen mot husväggen.
  lid = new THREE.Group(); lid.position.set(0, RIM, -d / 2); g.add(lid);
  box(w + 0.06, 0.05, d + 0.08, trim, 0, 0.025, d / 2, lid);
  for (const x of [-0.4, 0, 0.4]) box(0.05, 0.03, d - 0.1, body, x, 0.06, d / 2, lid);
  box(0.34, 0.05, 0.06, mat.dark, 0, 0.03, d + 0.05, lid);
  g.traverse((o) => { if (o.isMesh && o !== sign) o.castShadow = o.receiveShadow = true; });
  addCollider(p.x - w / 2 - 0.05, p.x + w / 2 + 0.05, p.z - d / 2 - 0.05, p.z + d / 2 + 0.05, 1.2);
}

export const trashAim = (p) => trashTarget && trashReach(trashTarget, p) ? trashTarget : null;

// Varan flyger i en båge från spelarens händer. done städar bort den.
export function dropInTrash(it, p, done) {
  const from = new THREE.Vector3(p.x - Math.sin(p.yaw) * 0.4, 1.15, p.z - Math.cos(p.yaw) * 0.4);
  it.g.position.copy(from); it.g.visible = true;
  falling.push({ it, from, t: 0, x: trashTarget.x + (Math.random() - 0.5) * 0.7, done });
}

export function updateTrash(dt, open) {
  if (!lid) return;
  const want = open || falling.length ? -1.25 : 0;
  lid.rotation.x += (want - lid.rotation.x) * Math.min(1, dt * 11);
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i], k = Math.min(1, f.t += dt / 0.55);
    f.it.g.position.set(f.from.x + (f.x - f.from.x) * k, f.from.y + (0.3 - f.from.y) * k + Math.sin(k * Math.PI) * 0.75, f.from.z + (trashTarget.z - f.from.z) * k);
    f.it.g.rotation.x += dt * 6;
    if (k >= 1) { falling.splice(i, 1); f.done(f.it); }
  }
}
