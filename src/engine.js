// Renderare, scen, kamera, ljus och små hjälpfunktioner för geometri.
import * as THREE from 'three';

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); // högre upplösning kostar mycket på stora skärmar
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // billigare än PCFSoft
renderer.shadowMap.autoUpdate = false; // skuggorna ritas om varannan bildruta (main.js)
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

export const scene = new THREE.Scene();

// Miljöljus (reflexer och mjukt fyllnadsljus) från ett litet påhittat rum: mörkt trä, varma
// glödlampor i taket och ett blått fönster. Det gör att metall och lack på Blender-modellerna
// får glans, och skuggsidor blir varma i stället för grå. Bakas en gång med PMREM.
function warmEnvironment() {
  const s = new THREE.Scene(), basic = (r, g, b, side) => { const m = new THREE.MeshBasicMaterial({ side: side || THREE.FrontSide }); m.color.setRGB(r, g, b); return m; };
  const room = new THREE.Mesh(new THREE.BoxGeometry(24, 7, 10), basic(0.09, 0.05, 0.03, THREE.BackSide));
  room.position.y = 3.5; s.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), basic(0.14, 0.08, 0.04));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02; s.add(floor);
  for (let x = -9; x <= 9; x += 4.5) { // glödlampor
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), basic(4, 2.4, 1));
    l.rotation.x = Math.PI / 2; l.position.set(x, 6.9, 0); s.add(l);
  }
  for (const x of [-6, 2, 9]) { // fönster med dagsljus
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.2), basic(1.6, 2.1, 2.8));
    w.position.set(x, 3, -4.95); s.add(w);
  }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), basic(1.2, 1.4, 1.5));
  door.rotation.y = Math.PI; door.position.set(-7, 1.5, 4.95); s.add(door);
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(s, 0.035).texture; pm.dispose();
  return t;
}
scene.environment = warmEnvironment();
scene.background = new THREE.Color(0x23272c);
scene.fog = new THREE.Fog(0x23272c, 40, 90);

export const cam = new THREE.PerspectiveCamera(70, 1, 0.05, 200);
cam.rotation.order = 'YXZ';

export function resize() {
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}

const hemi = new THREE.HemisphereLight(0xfff4dc, 0x3a4048, 0.8);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff8ec, 0.85);
sun.position.set(-10, 30, 16);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 1, far: 80 });
sun.shadow.bias = -0.0006;
scene.add(sun);
// Ljusnivåer inne och ute. Träskjulet är mörkare och varmare, och glödlamporna gör jobbet.
// lights.set(inne, ute) anropas när lokalen byggs. lights.blend(k) tonar mot utomhusljus (k = 0 inne, 1 ute).
export const lights = {
  hemi, sun, inside: { hemi: 0.8, sun: 0.85, exp: 1.1 }, outside: { hemi: 0.9, sun: 1.1, exp: 1.05 }, k: 0,
  set(inside) { this.inside = inside; this.blend(this.k, true); },
  blend(k, force) {
    if (!force && Math.abs(k - this.k) < 0.001) return;
    this.k = k;
    const a = this.inside, b = this.outside, l = (x, y) => x + (y - x) * k;
    hemi.intensity = l(a.hemi, b.hemi); sun.intensity = l(a.sun, b.sun); renderer.toneMappingExposure = l(a.exp, b.exp);
  },
};

export const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.15 }, o || {}));
export const mat = {
  steel: M(0xcacbc1, { metalness: 0.63, roughness: 0.41 }),
  dark: M(0x384135, { roughness: 0.61 }),
  yel: M(0xf6c418),
  blk: M(0x1c1e21),
  wall: M(0xcfd2cd, { roughness: 0.9 }),
  wallLow: M(0x4a5056, { roughness: 0.8 }),
  wood: M(0xb97e42, { roughness: 0.78, metalness: 0 }),
  potato: M(0x8b5a2b, { roughness: 0.95 }),
};

export function mesh(g, m, x, y, z, p) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  (p || scene).add(o);
  return o;
}
export const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
export const cyl = (a, b, h, m, x, y, z, p, s) => mesh(new THREE.CylinderGeometry(a, b, h, s || 24), m, x, y, z, p);

export function ctex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}

export const rnd = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
