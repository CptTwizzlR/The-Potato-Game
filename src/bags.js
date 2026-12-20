// Chipspåsarna (Otto 2026-12-14): en riktig kuddpåse med svetsade kanter i stället för en låda, och ett
// eget tryck per recept. Smaken ger färgen, snittet ger mönstret, och påsen säger vad den innehåller,
// t.ex. "PAPRIKA" + "CRINKLE CUT". Kettle, sort och maxi syns som märken på påsen.
import * as THREE from 'three';
import { ctex, M } from './engine.js';
import { FLAVORS, VARIETIES } from './config.js';

const FONT = '"Barlow Condensed",sans-serif';
const W = 0.28, H = 0.4, SEAL = 0.035;

// En sida av påsen: ett rutnät som buktar ut på mitten och är platt vid svetsarna upptill och nedtill.
function side(sign) {
  const g = new THREE.PlaneGeometry(W, H, 14, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    // Float32-hörnen kan ligga precis utanför intervallet och ge NaN i potensen.
    const u = Math.min(1, Math.max(0, x / W + 0.5)), v = y / H + 0.5;
    const edge = Math.min(v, 1 - v) * H; // avstånd till närmaste svets
    const s = Math.min(1, Math.max(0, (edge - SEAL) / 0.09));
    const bulge = 0.05 * Math.pow(Math.sin(Math.PI * u), 0.6) * s * (2 - s);
    p.setZ(i, bulge);
    p.setX(i, x * (1 - 0.06 * s * (1 - Math.abs(2 * v - 1)))); // sidorna dras in lite när påsen är full
  }
  if (sign < 0) { g.rotateY(Math.PI); } // baksidan vänd utåt
  g.computeVertexNormals();
  return g;
}
const FRONT = side(1), BACK = side(-1);

// Mönster per snitt. Ritas över smakens färg.
function pattern(c, w, h, cut) {
  c.save();
  c.globalAlpha = 0.18; c.strokeStyle = '#fff'; c.lineWidth = 6;
  if (cut === 'thin') { // tunna diagonala ränder
    for (let x = -h; x < w + h; x += 26) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke(); }
  } else if (cut === 'crinkle') { // sicksack som de räfflade chipsen
    c.lineWidth = 7;
    for (let y = 30; y < h; y += 34) { c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + ((x / 16) % 2 ? 9 : -9)); c.stroke(); }
  } else { // vanligt snitt: små prickar
    c.fillStyle = '#fff';
    for (let y = 18; y < h; y += 28) for (let x = (y / 28) % 2 ? 14 : 0; x < w; x += 28) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
  }
  c.restore();
}

// Ett chips på påsen, vågigt om snittet är crinkle.
function chip(c, x, y, r, cut, col) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2, rr = r * (1 + (cut === 'crinkle' ? 0.07 * Math.sin(a * 12) : 0.03 * Math.sin(a * 5)));
    c.lineTo(x + Math.cos(a) * rr * 1.25, y + Math.sin(a) * rr * 0.85);
  }
  c.fill();
  if (cut === 'crinkle') { c.strokeStyle = 'rgba(150,90,20,.45)'; c.lineWidth = 2; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x - r, y + k * r * 0.3); c.lineTo(x + r, y + k * r * 0.3); c.stroke(); } }
}

function words(r) {
  const f = FLAVORS[r.flavor];
  const cut = r.cut === 'crinkle' ? 'CRINKLE CUT' : r.cut === 'thin' ? 'THIN CUT' : 'CLASSIC CUT';
  return { flavor: f.n.toUpperCase(), cut };
}

const cache = {};
// Materialen för ett recept: [framsida, baksida]. Samma recept delar material.
export function bagMat(r) {
  const key = [r.variety, r.cut, r.fry, r.flavor, r.bag].join('|');
  if (cache[key]) return cache[key];
  const f = FLAVORS[r.flavor] || FLAVORS[0], wd = words(r);
  const draw = (back) => (c, w, h) => {
    c.fillStyle = f.c; c.fillRect(0, 0, w, h);
    pattern(c, w, h, r.cut);
    // svetsade kanter upptill och nedtill (räfflade, lite ljusare)
    const sh = Math.round((SEAL / H) * h) + 4;
    for (const y0 of [0, h - sh]) {
      c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, y0, w, sh);
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2;
      for (let x = 2; x < w; x += 6) { c.beginPath(); c.moveTo(x, y0 + 2); c.lineTo(x, y0 + sh - 2); c.stroke(); }
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (back) { // baksidan: namnet och lite text
      c.fillStyle = '#fff'; c.font = `700 34px ${FONT}`; c.fillText(wd.flavor, w / 2, h * 0.3, w - 60);
      c.font = `600 24px ${FONT}`; c.fillText(wd.cut, w / 2, h * 0.4, w - 30);
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(30, h * 0.52, w - 60, h * 0.28);
      c.fillStyle = '#333'; c.font = `600 17px ${FONT}`;
      ['Potatoes, oil,', `${f.none ? 'no salt' : f.n.toLowerCase() + ' seasoning'}.`, 'Made in a shed', 'with love.'].forEach((l, i) => c.fillText(l, w / 2, h * 0.56 + i * 22));
      return;
    }
    // framsidan: märket, chips, smaken och snittet
    c.fillStyle = '#f6c418'; c.beginPath(); c.ellipse(w / 2, h * 0.17, w * 0.38, 34, 0, 0, 7); c.fill();
    c.fillStyle = '#7a1d12'; c.font = `700 40px ${FONT}`; c.fillText('POTATO', w / 2, h * 0.17 + 2);
    chip(c, w * 0.42, h * 0.5, 46, r.cut, '#f2c35a'); chip(c, w * 0.6, h * 0.54, 40, r.cut, '#e8a93c');
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, h * 0.68, w, h * 0.2);
    c.fillStyle = '#fff'; c.font = `700 ${wd.flavor.length > 12 ? 30 : wd.flavor.length > 8 ? 38 : 46}px ${FONT}`; c.fillText(wd.flavor, w / 2, h * 0.74, w - 56);
    c.font = `700 28px ${FONT}`; c.fillStyle = '#f6c418'; c.fillText(wd.cut, w / 2, h * 0.835, w - 56);
    // märken: kettle, sort och maxi
    const badge = (txt, x, y, bg) => { c.fillStyle = bg; c.beginPath(); c.arc(x, y, 27, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `700 15px ${FONT}`; txt.split(' ').forEach((t, i, a) => c.fillText(t, x, y + (i - (a.length - 1) / 2) * 15)); };
    if (r.fry === 'kettle') badge('DEEP FRIED', w - 58, h * 0.36, '#3b2412');
    if (r.variety !== 'russet') badge(VARIETIES[r.variety].n.toUpperCase(), 58, h * 0.36, '#2b6a3a');
    if (r.bag === 'maxi') badge('MAXI BAG', w - 58, h * 0.6, '#c0391b');
  };
  const mk = (back) => M(0xffffff, { map: ctex(256, 384, draw(back)), roughness: 0.3, metalness: 0.35, side: THREE.FrontSide });
  cache[key] = [mk(false), mk(true)];
  return cache[key];
}

// En påse som grupp (fram- och baksida). Maxipåsen är större.
export function bagMesh(r) {
  const [fm, bm] = bagMat(r), g = new THREE.Group();
  const a = new THREE.Mesh(FRONT, fm), b = new THREE.Mesh(BACK, bm);
  a.castShadow = b.castShadow = true;
  g.add(a, b);
  // Fasta förpackningsmått från svetsen till försäljningen.
  g.scale.setScalar(r.bag === 'maxi' ? .85 : .74);
  return g;
}
