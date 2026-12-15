// Otto 2026-12-15: kryddstationen ska visa tydligt vilken krydda som används.
// Flera kryddkar står framme på bänken, var och en med en hög i kryddans färg som krymper när den används.
// Det valda karet lyfts upp och får en gul ring, och skylten ovanför visar det ("TUB 2 · PAPRIKA 14/30",
// grått "EMPTY" när det är tomt). När spelaren håller E med en burk tippas burken över karet den hälls i.
// Maskinens band, strösslaren och handtrummans behållare får det valda karets färg.
// Bara utseende: inget här ändrar spelstatus G.
import * as THREE from 'three';
import { M, box, cyl, mat } from './engine.js';
import { FLAVORS, CONSUME } from './config.js';
import { emit, pm } from './particles.js';

const FONT = '"Barlow Condensed",sans-serif';
const W = 256, H = 128, EMPTY_C = 0x8a8f96, GAP = 0.18;
const hex = (c) => '#' + new THREE.Color(c).getHexString();

function numTex(n) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#16181a'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill();
  x.fillStyle = '#f5c518'; x.font = `700 44px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 32, 35);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}

function makeTub(i, g) {
  const t = new THREE.Group(); g.add(t);
  const wm = M(0xd8dde2, { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide });
  for (const [w, d, x, z] of [[0.17, 0.01, 0, -0.065], [0.17, 0.01, 0, 0.065], [0.01, 0.13, -0.085, 0], [0.01, 0.13, 0.085, 0]]) box(w, 0.075, d, wm, x, 0.038, z, t);
  box(0.17, 0.01, 0.13, wm, 0, 0.005, 0, t);
  const heapM = M(EMPTY_C, { roughness: 0.95 });
  const heap = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.13, 20), heapM);
  heap.scale.set(1.05, 1, 0.75); t.add(heap);
  // siffran framför karet (1, 2, 3) så att man ser vilken tangent som väljer det
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), new THREE.MeshBasicMaterial({ map: numTex(i + 1), transparent: true, toneMapped: false }));
  num.position.set(0, 0.04, 0.071); t.add(num);
  // gul ring runt det valda karet (samma gula som markeringen av potatisar)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 32), new THREE.MeshBasicMaterial({ color: 0xf5c518, toneMapped: false }));
  ring.rotation.x = Math.PI / 2; ring.scale.set(1, 0.8, 1); ring.position.y = 0.002; t.add(ring);
  t.position.x = i * GAP;
  return { g: t, heap, heapM, ring, key: '', lift: 0 };
}

export function buildSpiceDisplay(s) {
  const g = new THREE.Group();
  const n = s.data.tubs.length;
  // skylten på en stolpe till höger om karen
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
  const sign = new THREE.Group(); g.add(sign);
  box(0.4, 0.22, 0.03, M(0x1c1e21, { roughness: 0.5 }), 0, 0, -0.02, sign);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.37, 0.185), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  sign.add(scr);
  const mid = ((n - 1) * GAP) / 2;
  sign.position.set(mid, 0.42, -0.06);
  box(0.025, 0.34, 0.025, mat.steel, mid, 0.17, -0.1, g);
  const tubs = s.data.tubs.map((x, i) => makeTub(i, g));
  // burken som häller (syns bara medan man fyller på)
  const jar = new THREE.Group();
  const lid = M(EMPTY_C);
  cyl(0.035, 0.035, 0.09, M(0xf2efe6, { roughness: 0.4 }), 0, 0, 0, jar, 14);
  cyl(0.037, 0.037, 0.025, lid, 0, 0.057, 0, jar, 14);
  jar.visible = false; g.add(jar);
  s.g.add(g);
  s.spiceDisp = { g, sign, c, tex, tubs, jar, lid, key: '', auto: null, ph: 0, dust: 0 };
  return s.spiceDisp;
}

function draw(d, i, f, n) {
  const x = d.c.getContext('2d'), empty = n <= 0, col = empty ? '#9aa0a6' : hex(FLAVORS[f].c);
  x.fillStyle = '#0c0d0e'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'top'; x.textAlign = 'left';
  x.fillStyle = '#f5c518'; x.font = `600 22px ${FONT}`;
  x.fillText(`SEASONING · TUB ${i + 1}`, 12, 8);
  if (empty) {
    x.fillStyle = '#c9ced4'; x.font = `700 54px ${FONT}`; x.fillText('EMPTY', 12, 32);
    x.fillStyle = '#e0a33a'; x.font = `600 24px ${FONT}`; x.fillText('chips come out unsalted', 12, 94);
  } else {
    const name = FLAVORS[f].n.toUpperCase();
    x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 8;
    let size = 54; x.font = `700 ${size}px ${FONT}`;
    while (x.measureText(name).width > W - 24 && size > 24) { size -= 2; x.font = `700 ${size}px ${FONT}`; }
    x.fillText(name, 12, 32 + (54 - size) / 2);
    x.shadowBlur = 0;
    x.fillStyle = '#e8eaed'; x.font = `600 24px ${FONT}`; x.textAlign = 'right';
    x.fillText(`${n}/${CONSUME.hopper}`, W - 12, 94);
    x.fillStyle = '#26292d'; x.fillRect(12, 100, 160, 14);
    x.fillStyle = col; x.fillRect(12, 100, Math.round(160 * n / CONSUME.hopper), 14);
  }
  d.tex.needsUpdate = true;
}

// Färgen på trummans delar: maskinens band, strösslaren och handtrummans behållare.
function tint(s, c) {
  for (const o of [s.band, s.shaker, s.ht && s.ht.spiceBox]) if (o) o.material.color.set(c);
}

// Varje bildruta. pour = 0–1 medan spelaren håller E och häller en burk av smaken pf i karet pi (annars null).
export function updateSpiceDisplay(s, auto, show, pour, pf, pi, now, dt) {
  const d = s.spiceDisp; if (!d) return;
  d.g.visible = show; if (!show) return;
  const T = s.data.tubs, sel = s.data.sel || 0;
  d.tubs.forEach((t, i) => {
    const x = T[i] || { n: 0 }, n = Math.max(0, x.n || 0), key = `${x.f}:${n}`;
    if (key !== t.key) { t.key = key; t.heapM.color.set(n > 0 ? FLAVORS[x.f].c : EMPTY_C); }
    const r = n / CONSUME.hopper;
    t.heap.visible = r > 0;
    t.heap.scale.y = Math.max(0.08, r);
    t.heap.position.y = 0.01 + 0.065 * t.heap.scale.y;
    // det valda karet lyfts lite och får ringen
    t.lift += ((i === sel ? 0.06 : 0) - t.lift) * Math.min(1, dt * 12);
    t.g.position.y = t.lift;
    t.ring.visible = i === sel;
  });
  const cur = T[sel] || { n: 0 }, key = `${sel}:${cur.f}:${cur.n}`;
  if (key !== d.key) { d.key = key; draw(d, sel, cur.f, cur.n); tint(s, cur.n > 0 ? FLAVORS[cur.f].c : EMPTY_C); }
  if (auto !== d.auto) {
    d.auto = auto;
    // handbänken: bakre högra delen. Maskinen: på golvet framför, till höger.
    if (auto) { d.g.position.set(1.45, 0, 1.7); d.g.scale.setScalar(1.8); }
    else { d.g.position.set(0.3, 0.93, 0.8); d.g.scale.setScalar(1); }
  }
  d.sign.children[1].material.color.setScalar(cur.n <= 0 && Math.sin(now * 0.006) < 0 ? 0.55 : 1);
  // burken tippas över karet och kryddan rinner ned
  d.jar.visible = pour !== null;
  if (pour !== null) {
    const tp = d.tubs[pi] ? d.tubs[pi].g.position : d.tubs[0].g.position;
    d.lid.color.set(FLAVORS[pf].c);
    d.ph += dt;
    const tilt = Math.min(1, pour * 6) * 2.1 + Math.sin(d.ph * 18) * 0.06;
    d.jar.position.set(tp.x + 0.07, 0.2, tp.z);
    d.jar.rotation.set(0, 0, tilt);
    d.dust += dt;
    if (d.dust > 0.05 && pour * 6 > 0.8) {
      d.dust = 0;
      const w = new THREE.Vector3(tp.x + 0.02, 0.16, tp.z).applyMatrix4(d.g.matrixWorld);
      emit(w.x, w.y, w.z, pm.dust[pf], 3, { s: 0.015 * d.g.scale.x, v: 0.05, vy: -0.8, life: 0.35, size: 0.022 * d.g.scale.x });
    }
  }
}
