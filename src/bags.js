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

// Lanthandelns påsar: samma gräddfärgade tryck, men varje smak har sin egen färg.
const PALETTE = {
  salt: '#305f8c', sourcream: '#466c50', paprika: '#a44130', dill: '#69517e',
  bbq: '#794936', vinegar: '#27666b', chili: '#657638', truffle: '#3b362e',
  unsalted: '#6c655a', cheese: '#9a551b',
};
const PAPER = '#faebc8', INK = '#41291e';
const cache = new Map();

function label(c, text, y, size, color, max = 204, font = FONT) {
  c.fillStyle = color; c.font = `700 ${size}px ${font}`;
  c.fillText(text, 128, y, max);
}

// Handritad chipsillustration; räfflorna följer formen i stället för att gå utanför.
function chip(c, x, y, r, angle, cut, light) {
  c.save();
  c.translate(x, y); c.rotate(angle); c.scale(1.25, cut === 'thin' ? 0.63 : 0.8);
  c.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = i / 60 * Math.PI * 2;
    const d = r * (1 + 0.07 * Math.cos(a * 3) + 0.055 * Math.sin(a * (cut === 'crinkle' ? 12 : 5)));
    c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  }
  c.closePath();
  const gold = c.createLinearGradient(-r, -r, r, r);
  gold.addColorStop(0, light ? '#ffe4a0' : '#f2be5b'); gold.addColorStop(1, light ? '#d4912e' : '#b56b24');
  c.fillStyle = gold; c.fill();
  c.strokeStyle = '#9b571e'; c.lineWidth = 2; c.stroke();
  c.clip();
  if (cut === 'crinkle') {
    c.strokeStyle = '#9b571e70'; c.lineWidth = 2;
    for (let i = -4; i <= 4; i++) {
      const o = i * r * 0.2;
      c.beginPath(); c.moveTo(o - 5, -r); c.quadraticCurveTo(o + 4, 0, o - 2, r); c.stroke();
    }
  }
  for (let i = 0; i < 36; i++) {
    const ax = Math.sin(i * 19.33) * r, ay = Math.cos(i * 7.59) * r;
    c.fillStyle = i % 2 ? '#914e1e44' : '#fff3bf99';
    c.fillRect(ax, ay, 1 + i % 3, 1 + i % 2);
  }
  c.restore();
}

function ornaments(c, w, h, color) {
  c.fillStyle = color;
  for (const y of [0, h - 34]) {
    c.fillRect(0, y, w, 34);
    for (let x = 1; x < w; x += 5) {
      c.fillStyle = '#ffffff22'; c.fillRect(x, y + 3, 2, 24);
      c.fillStyle = '#210e172d'; c.fillRect(x + 2, y + 3, 1, 24);
    }
    c.fillStyle = '#ffedca99'; c.fillRect(0, y === 0 ? 33 : y, w, 1);
    c.fillStyle = color;
  }
}

// Materialen delas av alla påsar med samma tryck; datorns Sales använder samma framsida.
export function bagMat(r) {
  const f = FLAVORS[r.flavor] || FLAVORS[0], key = [r.variety, r.cut, r.fry, f.id, r.bag].join('|');
  if (cache.has(key)) return cache.get(key);
  const color = PALETTE[f.id] || PALETTE.salt;
  const cut = r.cut === 'crinkle' ? 'CRINKLE CUT' : r.cut === 'thin' ? 'THIN CUT' : 'CLASSIC CUT';
  const flavor = f.n.toUpperCase(), serif = 'Georgia,serif';
  const specs = [r.fry === 'kettle' && 'DEEP FRIED', r.variety !== 'russet' && VARIETIES[r.variety]?.n.toUpperCase(), r.bag === 'maxi' && 'MAXI BAG'].filter(Boolean).join('  ·  ');
  const draw = (back) => (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    c.fillStyle = PAPER;
    c.beginPath(); c.roundRect(15, 52, 226, 273, [72, 72, 21, 21]); c.fill();
    c.strokeStyle = color; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(23, 60, 210, 257, [63, 63, 14, 14]); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    label(c, 'THE POTATO SHED', 91, 16, color, 173);
    label(c, back ? 'FROM THE SHED' : 'POTATO', 128, back ? 24 : 38, INK, 183, serif);
    label(c, back ? cut : 'CHIPS', 164, back ? 19 : 38, INK, 180, serif);
    if (back) {
      label(c, 'Made in small batches', 205, 18, INK);
      label(c, f.none ? 'Potatoes & oil' : 'Potatoes, oil & seasoning', 231, 15, INK);
    } else {
      chip(c, 97, 219, 28, -.28, r.cut, false);
      chip(c, 151, 218, 29, .39, r.cut, false);
      chip(c, 130, 232, 33, -.16, r.cut, true);
    }
    c.fillStyle = color;
    c.beginPath(); c.roundRect(25, 262, 206, 43, 7); c.fill();
    label(c, flavor, 285, flavor.length > 16 ? 21 : 29, PAPER, 189);
    label(c, back ? (specs || 'SHOP BATCH') : cut, 340, 16, PAPER, 218);
    if (!back && specs) {
      c.fillStyle = color; c.fillRect(26, 34, 204, 18);
      label(c, specs, 44, 13, PAPER, 200);
    }
    ornaments(c, w, h, color);
    // Diskret pappersfiber, deterministiskt över alla klienter.
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = i & 1 ? '#fff9e414' : '#42231612';
      c.fillRect((i * 109 + (i >> 2) * 91) % w, (i * 137 + (i % 19) * 89) % h, 1 + i % 2, 1);
    }
  };
  const mk = (back) => M(0xffffff, { map: ctex(256, 384, draw(back)), roughness: 0.68, metalness: 0.035, side: THREE.FrontSide });
  const result = [mk(false), mk(true)];
  cache.set(key, result);
  return result;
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
