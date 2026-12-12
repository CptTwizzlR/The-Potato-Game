// Fabrikshallen, produktionslinjerna och stationerna (handarbetsbänkar, skyltar, lampor).
import * as THREE from 'three';
import { scene, M, mat, mesh, box, cyl, ctex, rnd } from './engine.js';
import { addCollider } from './collision.js';
import { G } from './state.js';
import { FLAVORS, STATIONS, TIERS, STATION_X, LINE_Z, BELT_Y, BELT_START, BELT_END, OFFICE } from './config.js';
import { setTier } from './machines.js';

export const lines = []; // körtidsobjekt per byggd linje
const slots = []; // markeringar för ännu inte byggda linjer
export let beltTex = null;
export let bagMats = [];

const FONT = '"Barlow Condensed",sans-serif';

export function buildHall() {
  const ft = ctex(256, 256, (g, w, h) => {
    g.fillStyle = '#8d9397'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? '#a1a7ab' : '#979da1';
      g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
    }
  });
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
  ft.repeat.set(34, 15);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(68, 30), M(0xffffff, { map: ft, roughness: 0.8 }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);

  // väggar
  box(68, 10, 0.4, mat.wall, 0, 5, -15.2); box(68, 10, 0.4, mat.wall, 0, 5, 15.2);
  box(0.4, 10, 30, mat.wall, -34.2, 5, 0); box(0.4, 10, 30, mat.wall, 34.2, 5, 0);
  box(68, 1.4, 0.1, mat.wallLow, 0, 0.7, -14.95); box(68, 1.4, 0.1, mat.wallLow, 0, 0.7, 14.95);
  box(0.1, 1.4, 30, mat.wallLow, -33.95, 0.7, 0); box(0.1, 1.4, 30, mat.wallLow, 33.95, 0.7, 0);
  addCollider(-40, -34, -20, 20); addCollider(34, 40, -20, 20); addCollider(-40, 40, -20, -15); addCollider(-40, 40, 15, 20);

  // tak, lampor, fönster
  const lamp = M(0xffffff, { emissive: 0xfff2d0, emissiveIntensity: 1.4 });
  for (let x = -30; x <= 30; x += 7.5) {
    box(0.5, 0.6, 30.4, mat.dark, x, 10, 0);
    for (const z of [-9, 0, 9]) {
      const l = box(3, 0.15, 0.6, lamp, x, 8.6, z + 4.5); l.castShadow = false;
      box(0.04, 1.4, 0.04, mat.dark, x, 9.3, z + 4.5);
    }
  }
  const glass = M(0x9ec8e8, { emissive: 0x6a9cc4, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.2 });
  for (let x = -28; x <= 28; x += 9.3) box(6.5, 2.2, 0.1, glass, x, 7, -14.95).castShadow = false;

  const sg = ctex(1024, 160, (g, w, h) => {
    g.fillStyle = '#1c1e21'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6c418'; g.font = `700 116px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('THE POTATO GAME', w / 2, h / 2 + 6);
  });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.5), new THREE.MeshBasicMaterial({ map: sg }));
  sm.position.set(0, 4.4, -14.9); scene.add(sm);

  // kontor
  box(2.4, 0.95, 0.9, mat.wood, OFFICE.x, 0.48, 5.8);
  const mon = box(0.9, 0.6, 0.06, M(0x111111, { emissive: 0x29c4b0, emissiveIntensity: 0.8 }), OFFICE.x, 1.35, 5.6); mon.rotation.x = -0.15;
  box(0.08, 0.4, 0.08, mat.dark, OFFICE.x, 1.05, 5.75);
  const ot = ctex(256, 64, (g, w, h) => {
    g.fillStyle = '#f6c418'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#14161a'; g.font = `700 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('KONTOR', w / 2, h / 2 + 3);
  });
  const os = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), new THREE.MeshBasicMaterial({ map: ot, side: THREE.DoubleSide }));
  os.position.set(OFFICE.x, 2.4, 6.2); os.rotation.y = Math.PI; scene.add(os);
  scene.add(ring(OFFICE.x, OFFICE.z, 0.6));
  addCollider(-32.8, -30.2, 5.3, 6.3);

  // potatissäckar vid ingången
  const sack = M(0xa88a5c, { roughness: 1 });
  for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.55, 10, 8), sack, -32 + (i % 3) * 1.1, 0.4, -3 + Math.floor(i / 3) * 1.1).scale.set(1, 0.7, 0.8);
  addCollider(-33, -29.5, -3.7, -1.3);

  beltTex = ctex(128, 64, (g, w, h) => {
    g.fillStyle = '#2a2d30'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3c4044'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 7, h);
  });
  beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping;
  beltTex.repeat.set((BELT_END + 0.5 - BELT_START) / 1.4, 1);

  bagMats = FLAVORS.map((f) => {
    const t = ctex(128, 176, (g, w, h) => {
      g.fillStyle = f.c; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f6c418'; g.beginPath(); g.ellipse(w / 2, h * 0.6, 46, 34, 0, 0, 7); g.fill();
      g.fillStyle = '#e8a93c'; g.beginPath(); g.ellipse(w / 2, h * 0.62, 30, 20, -0.3, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 44px ${FONT}`; g.fillText('CHIPS', w / 2, 52);
      g.font = '600 15px Barlow,sans-serif'; g.fillText(f.n.toUpperCase(), w / 2, h - 14);
    });
    const side = M(f.c, { roughness: 0.35, metalness: 0.3 }), face = M(0xffffff, { map: t, roughness: 0.35, metalness: 0.2 });
    return [side, side, side, side, face, face];
  });

  // golvmarkeringar för linjer som inte är byggda än
  for (let i = 1; i < LINE_Z.length; i++) {
    const g = new THREE.Group(); g.position.z = LINE_Z[i]; scene.add(g);
    for (const z of [-1.5, 1.5]) box(BELT_END + 3 - BELT_START, 0.02, 0.15, mat.yel, (BELT_START + BELT_END + 3) / 2, 0.015, z, g);
    for (const x of [BELT_START, BELT_END + 3]) box(0.15, 0.02, 3, mat.yel, x, 0.015, 0, g);
    const t = ctex(512, 64, (c, w, h) => {
      c.fillStyle = '#f6c418'; c.font = `700 44px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('LINJE ' + (i + 1) + ' · KÖP VID KONTORET', w / 2, h / 2);
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.5), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    p.rotation.x = -Math.PI / 2; p.position.set(0, 0.03, 0); g.add(p);
    slots[i] = g;
  }
}

function ring(x, z, opacity) {
  const r = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 40), new THREE.MeshBasicMaterial({ color: 0xf6c418, transparent: true, opacity }));
  r.rotation.x = -Math.PI / 2; r.position.set(x, 0.02, z);
  return r;
}

export function buildLine(i) {
  if (slots[i]) { scene.remove(slots[i]); slots[i] = null; }
  const z = LINE_Z[i], g = new THREE.Group();
  g.position.z = z; scene.add(g);
  const line = { i, z, g, items: [], crate: [], pile: [], st: [] };
  const len = BELT_END + 0.5 - BELT_START, cx = (BELT_START + BELT_END + 0.5) / 2;

  const bt = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.3), M(0xffffff, { map: beltTex, roughness: 0.9 }));
  bt.rotation.x = -Math.PI / 2; bt.position.set(cx, BELT_Y + 0.061, 0); bt.receiveShadow = true; g.add(bt);
  box(len, 0.12, 1.3, mat.dark, cx, BELT_Y, 0, g);
  for (const zz of [-0.72, 0.72]) box(len, 0.22, 0.12, mat.steel, cx, BELT_Y + 0.08, zz, g);
  for (let x = BELT_START + 0.5; x < BELT_END; x += 3) for (const zz of [-0.6, 0.6]) box(0.1, BELT_Y, 0.1, mat.steel, x, BELT_Y / 2, zz, g);

  // försäljningslåda vid bandets slut
  box(2.4, 0.3, 2.2, mat.wood, 26, 0.15, 0, g);
  const cb = M(0xc49a63, { roughness: 0.95 });
  box(2.2, 1, 0.08, cb, 26, 0.8, 1.05, g); box(2.2, 1, 0.08, cb, 26, 0.8, -1.05, g);
  box(0.08, 1, 2.1, cb, 27.1, 0.8, 0, g); box(0.08, 0.7, 2.1, cb, 24.9, 0.65, 0, g);
  addCollider(BELT_START - 0.2, 27.4, z - 1.45, z + 1.45);

  lines[i] = line;
  STATIONS.forEach((d, k) => line.st.push(makeStation(line, k)));
  return line;
}

export function drawSign(s) {
  const d = s.d, t = s.data.tier;
  const tx = ctex(512, 160, (c, w, h) => {
    c.fillStyle = '#1c1e21'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f6c418'; c.fillRect(0, 0, 110, h);
    c.fillStyle = '#1c1e21'; c.font = `700 100px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(s.k + 1, 55, h / 2 + 4);
    c.textAlign = 'left'; c.fillStyle = '#f3f1ea'; c.font = `700 64px ${FONT}`; c.fillText(d.name.toUpperCase(), 130, 58);
    c.fillStyle = t ? '#43d17a' : '#b9b6ac'; c.font = '600 34px Barlow,sans-serif';
    c.fillText(t ? TIERS[t].n + ' · nivå ' + (s.data.lvl + 1) : 'Handarbete', 132, 122);
  });
  if (s.sign.material.map) s.sign.material.map.dispose();
  s.sign.material.map = tx;
  s.sign.material.needsUpdate = true;
}

function makeStation(line, k) {
  const d = STATIONS[k], x = STATION_X[k];
  const g = new THREE.Group(); g.position.x = x; line.g.add(g);
  const s = {
    d, k, x, z: line.z, line, g,
    data: G.lines[line.i].st[k], // sparad del (nivå, uppgradering)
    busy: null, t: 0, prog: 0, frying: false, broken: false, repair: 0, done: 0, sp: [], mg: null,
    sx: x, sz: line.z + 2.45, // platsen där spelaren står för att arbeta
  };
  s.sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  s.sign.position.set(0, 7.4, 0); g.add(s.sign);
  for (const xx of [-1.7, 1.7]) box(0.03, 1.3, 0.03, mat.dark, xx, 8.6, 0, g);
  box(0.08, 2.4, 0.08, mat.dark, 1.4, 4.2, -1.25, g);
  s.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0x555555 }));
  s.lamp.position.set(1.4, 5.5, -1.25); g.add(s.lamp);
  g.add(ring(0, 2.45, 0.55));
  s.mp = new THREE.Group(); g.add(s.mp);
  buildBench(s);
  setTier(s, s.data.tier);
  return s;
}

function table(p) {
  box(1.5, 0.08, 0.7, mat.wood, 0, 0.88, 1.05, p);
  for (const a of [-0.65, 0.65]) for (const b of [0.78, 1.32]) box(0.07, 0.86, 0.07, mat.wood, a, 0.43, b, p);
}

// Handarbetsbänk som syns tills en maskin köps.
function buildBench(s) {
  const p = s.mp, id = s.d.id;
  if (id !== 'salj') table(p);
  if (id === 'in') for (let i = 0; i < 7; i++) mesh(new THREE.SphereGeometry(0.2, 8, 6), mat.potato, rnd(-0.5, 0.5), 1.02 + (i > 4 ? 0.15 : 0), 1.05 + rnd(-0.2, 0.2), p).scale.set(1, 0.8, 0.85);
  if (id === 'skal') { box(0.3, 0.04, 0.06, mat.dark, 0.4, 0.94, 1.1, p); box(0.18, 0.02, 0.05, mat.steel, 0.62, 0.94, 1.1, p); cyl(0.28, 0.22, 0.18, M(0x6a8fb0), -0.4, 1.01, 1.05, p); }
  if (id === 'skiv') { box(0.7, 0.05, 0.45, M(0xe2c290), -0.1, 0.95, 1.05, p); box(0.5, 0.02, 0.05, mat.steel, 0.45, 0.96, 1.25, p); box(0.2, 0.05, 0.06, mat.dark, 0.75, 0.96, 1.25, p); }
  if (id === 'fry') {
    cyl(0.3, 0.3, 0.08, mat.dark, 0, 0.96, 1.05, p); cyl(0.36, 0.3, 0.38, mat.steel, 0, 1.19, 1.05, p);
    const o = new THREE.Mesh(new THREE.CircleGeometry(0.33, 20), M(0xd99a2b, { emissive: 0x8a4a08, emissiveIntensity: 0.5, roughness: 0.1 }));
    o.rotation.x = -Math.PI / 2; o.position.set(0, 1.33, 1.05); p.add(o);
  }
  if (id === 'krydd') { cyl(0.35, 0.25, 0.2, M(0xe6e2d8), -0.2, 1.02, 1.05, p); s.shaker = cyl(0.07, 0.07, 0.25, M(FLAVORS[G.flavor].c), 0.45, 1.05, 1.15, p); }
  if (id === 'pase') for (let i = 0; i < 5; i++) box(0.5, 0.03, 0.7, M(FLAVORS[i % 4].c), 0.2, 0.94 + i * 0.03, 1.05, p).rotation.y = rnd(-0.1, 0.1);
  if (id === 'salj') box(0.6, 0.35, 0.4, M(0x333a40), 0, 1.45, 1.3, p);
}
