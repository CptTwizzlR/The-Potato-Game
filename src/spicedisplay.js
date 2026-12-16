// Otto 2026-12-15: kryddstationen ska visa tydligt vilken krydda som används.
// Flera kryddkar står framme på bänken, var och en med en hög i kryddans färg som krymper när den används.
// Handverktyg: mot varje kar lutar en liten whiteboardlapp med kryddans namn och ett streck per portion,
// och det valda karet har en röd ring runt namnet. Maskin: karen lyfts när de väljs och en grön
// fosfordisplay visar ◀ krydda ▶ med en prick per kar. När spelaren håller E med en burk tippas burken över karet den hälls i.
// Maskinens band, strösslaren och handtrummans behållare får det valda karets färg.
// Bara utseende: inget här ändrar spelstatus G.
import * as THREE from 'three';
import { M, box, cyl, mat } from './engine.js';
import { FLAVORS, CONSUME } from './config.js';
import { aimedSeasoning, SEASON_TUBS, TUB_GAP } from './seasonfx.js';
import { emit, pm } from './particles.js';
import { makeBoard, drawTubNote, makePhos, phosStand, drawPhos } from './pickboard.js';

const EMPTY_C = 0x8a8f96;

function makeTub(i, g) {
  const t = new THREE.Group(); g.add(t);
  const wm = M(0xd8dde2, { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide });
  for (const [w, d, x, z] of [[0.17, 0.01, 0, -0.065], [0.17, 0.01, 0, 0.065], [0.01, 0.13, -0.085, 0], [0.01, 0.13, 0.085, 0]]) box(w, 0.075, d, wm, x, 0.038, z, t);
  box(0.17, 0.01, 0.13, wm, 0, 0.005, 0, t);
  const heapM = M(EMPTY_C, { roughness: 0.95 });
  const heap = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.13, 20), heapM);
  heap.scale.set(1.05, 1, 0.75); t.add(heap);
  // whiteboardlappen lutar mot karets framsida
  const note = makeBoard(0.16, 0.1, 224, false);
  note.g.position.set(0, 0, 0.1); note.face.rotation.x = -0.36; t.add(note.g);
  t.position.x = i * TUB_GAP;
  return { g: t, heap, heapM, note, key: '', lift: 0 };
}

export function buildSpiceDisplay(s) {
  const g = new THREE.Group();
  const n = s.data.tubs.length;
  // maskinens display på en stolpe till höger om karen (bara när en maskin är köpt)
  const mid = ((n - 1) * TUB_GAP) / 2;
  const sign = makePhos(0.4, 0.22);
  sign.g.position.set(mid, 0.46, -0.06); phosStand(sign, 0.46); g.add(sign.g);
  const tubs = s.data.tubs.map((x, i) => makeTub(i, g));
  // burken som häller (syns bara medan man fyller på)
  const jar = new THREE.Group();
  const lid = M(EMPTY_C);
  cyl(0.035, 0.035, 0.09, M(0xf2efe6, { roughness: 0.4 }), 0, 0, 0, jar, 14);
  cyl(0.037, 0.037, 0.025, lid, 0, 0.057, 0, jar, 14);
  jar.visible = false; g.add(jar);
  s.g.add(g);
  s.spiceDisp = { g, sign, tubs, jar, lid, key: '', auto: null, ph: 0, dust: 0 };
  return s.spiceDisp;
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
    // maskinen lyfter det valda karet, på handbänken ringar lappen in det
    t.lift += ((auto && i === sel ? 0.06 : 0) - t.lift) * Math.min(1, dt * 12);
    t.g.position.y = t.lift;
    t.note.g.visible = !auto;
    if (!auto) drawTubNote(t.note, n > 0 ? FLAVORS[x.f].n : 'empty', n, i === sel, now);
  });
  const cur = T[sel] || { n: 0 }, key = `${sel}:${cur.f}:${cur.n}`;
  if (key !== d.key) { d.key = key; tint(s, cur.n > 0 ? FLAVORS[cur.f].c : EMPTY_C); }
  d.sign.g.visible = auto;
  if (auto) {
    const blinkOff = cur.n <= 0 && Math.sin(now * 0.006) < 0;
    drawPhos(d.sign, { head: `SEASONING · TUB ${sel + 1}`, name: cur.n > 0 ? FLAVORS[cur.f].n.toUpperCase() : 'EMPTY', sel, n: T.length, bar: cur.n > 0 ? cur.n / CONSUME.hopper : null, sub: cur.n > 0 ? '' : 'UNSALTED', dim: blinkOff }, now);
  }
  const manual = aimedSeasoning(s);
  if (auto !== d.auto || manual !== d.manual) {
    d.auto = auto; d.manual = manual;
    // handbänken: bakre högra delen. Maskinen: på golvet framför, till höger.
    if (auto) { d.g.position.set(1.45, 0, 1.7); d.g.scale.setScalar(1.8); }
    else if (manual) {
      d.g.position.set(SEASON_TUBS.x, SEASON_TUBS.y, SEASON_TUBS.z);
      d.g.scale.set(SEASON_TUBS.sx, SEASON_TUBS.sy, SEASON_TUBS.sz);
      // Burken behåller normal storlek ovanför de större karen.
      d.jar.scale.set(1/SEASON_TUBS.sx,1/SEASON_TUBS.sy,1/SEASON_TUBS.sz);
    } else { d.g.position.set(0.3, 0.93, 0.8); d.g.scale.setScalar(1); }
    if (!manual) d.jar.scale.setScalar(1);
  }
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
