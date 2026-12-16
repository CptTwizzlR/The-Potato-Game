// Otto 2026-12-15: valen vid stationerna syns i spelet.
// Handverktyg: en liten whiteboard med tunn ram som står lutad mot en tyngd på bänken. Alternativen är
// handskrivna i svart tuschpenna och det valda har en röd ring som ritas om när man byter.
// Maskiner: en display i grön fosfor (som kontorsdatorn) med ◀ namn ▶ och en prick per alternativ.
// Bara utseende: inget här ändrar spelstatus G.
import * as THREE from 'three';
import { M, box, cyl, mat } from './engine.js';

export const HAND = '"Permanent Marker","Comic Sans MS",cursive';
const MONO = '"Courier New",monospace';
const INK = '#1d2026', RED = '#d4262b';
export const RING_MS = 380; // så lång tid tar det att sudda och rita en ny ring

// Typsnittet laddas från Google Fonts; tavlorna ritas om när det finns.
export let fontGen = 0;
if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
  document.fonts.load(`40px ${HAND.split(',')[0]}`).then(() => { fontGen++; }).catch(() => {});
}

function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  return { c, t };
}

// ---------- whiteboard ----------

// En liten whiteboard (w × h meter) med tunn aluminiumram. Gruppens origo är nederkanten, tavlan lutar bakåt.
// weight = true ställer en tyngd framför nederkanten som den lutar mot.
export function makeBoard(w, h, px, weight = true) {
  const g = new THREE.Group(), face = new THREE.Group(); g.add(face);
  const { c, t } = canvasTex(px, Math.round((px * h) / w));
  const fr = M(0xb9c0c7, { metalness: 0.7, roughness: 0.35 }), f = 0.008;
  box(w, h, 0.006, M(0xe9ecef, { roughness: 0.6 }), 0, h / 2, -0.004, face); // baksidan
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w - f * 2, h - f * 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0 }));
  scr.position.set(0, h / 2, 0); face.add(scr);
  box(w, f, 0.012, fr, 0, f / 2, 0, face); box(w, f, 0.012, fr, 0, h - f / 2, 0, face);
  box(f, h, 0.012, fr, -w / 2 + f / 2, h / 2, 0, face); box(f, h, 0.012, fr, w / 2 - f / 2, h / 2, 0, face);
  face.rotation.x = -0.32; // lutar bakåt
  if (weight) { // tyngden: en rund mässingsklump med filtad botten
    cyl(0.03, 0.034, 0.03, M(0xb08d3c, { metalness: 0.8, roughness: 0.3 }), 0, 0.017, 0.028, g, 16);
    cyl(0.012, 0.012, 0.012, M(0xb08d3c, { metalness: 0.8, roughness: 0.3 }), 0, 0.038, 0.028, g, 10);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { g, face, c, t, key: '', from: -1, sel: -1, t0: -1e9 };
}

// Lite fast slump per text så att handstilen inte står helt rakt.
const jit = (str, k) => { let h = 7; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) % 997; return (((h * (k + 3)) % 100) / 100 - 0.5); };

function wipe(x, c) {
  x.fillStyle = '#f7f8f6'; x.fillRect(0, 0, c.width, c.height);
  // gamla suddmärken
  x.fillStyle = 'rgba(150,160,170,0.07)';
  for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(c.width * (0.2 + i * 0.22), c.height * (0.3 + (i % 2) * 0.4), c.width * 0.12, c.height * 0.08, 0.3, 0, 7); x.fill(); }
}

// Fit en handskriven text i bredden w.
function hand(x, str, size, w) {
  let s = size; x.font = `${s}px ${HAND}`;
  while (x.measureText(str).width > w && s > 12) { s -= 2; x.font = `${s}px ${HAND}`; }
  return s;
}

// Handritad ring (lite ojämn, går en bit förbi början) runt rutan r. p = 0–1 hur mycket som är ritat.
function ring(x, r, p, alpha = 1) {
  if (p <= 0 || alpha <= 0) return;
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, a0 = -2.5, span = Math.PI * 2 * 1.08 * p;
  x.save(); x.globalAlpha = alpha; x.strokeStyle = RED; x.lineWidth = Math.max(4, r.h * 0.09); x.lineCap = 'round';
  x.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = a0 + (span * i) / 48, wob = 1 + Math.sin(a * 3 + 1) * 0.04 + (a - a0) * 0.012;
    const px = cx + Math.cos(a) * (r.w / 2 + 10) * wob, py = cy + Math.sin(a) * (r.h / 2 + 6) * wob;
    if (i) x.lineTo(px, py); else x.moveTo(px, py);
  }
  x.stroke(); x.restore();
}

// Ringens animering: den gamla suddas ut, sedan ritas den nya.
function ringPhase(b, now) {
  const k = Math.min(1, (now - b.t0) / RING_MS);
  return { old: b.from >= 0 && b.from !== b.sel ? 1 - Math.min(1, k * 2.5) : 0, now: Math.max(0, (k - 0.3) / 0.7), done: k >= 1 };
}

function track(b, sel, now) {
  if (sel !== b.sel) { b.from = b.sel; b.sel = sel; b.t0 = b.from < 0 ? -1e9 : now; }
}

// Tavlan med alternativen under varandra. names = ['Regular', 'Thin', …], sel = valt index.
export function drawListBoard(b, names, sel, now) {
  track(b, sel, now);
  const ph = ringPhase(b, now), key = `${names.join('|')}:${sel}:${fontGen}`;
  if (key === b.key && ph.done) return;
  b.key = ph.done ? key : '';
  const x = b.c.getContext('2d'), W = b.c.width, H = b.c.height;
  wipe(x, b.c);
  const n = Math.max(1, names.length), row = (H - 24) / n, size = Math.min(52, row * 0.72);
  const boxes = names.map((nm, i) => {
    x.save();
    const s = hand(x, nm, size, W * 0.74), y = 12 + row * i + row / 2;
    x.translate(W / 2 + jit(nm, 1) * 10, y); x.rotate(jit(nm, 2) * 0.08);
    x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nm, 0, 2);
    const tw = x.measureText(nm).width;
    x.restore();
    return { x: W / 2 + jit(nm, 1) * 10 - tw / 2, y: y - s / 2, w: tw, h: s };
  });
  if (boxes[b.from]) ring(x, boxes[b.from], 1, ph.old);
  if (boxes[sel]) ring(x, boxes[sel], ph.now);
  b.t.needsUpdate = true;
}

// Kryddkarets lapp: kryddans namn och ett streck per portion (i femgrupper). Ringen runt namnet om karet är valt.
export function drawTubNote(b, name, n, on, now) {
  const sel = on ? 0 : -1;
  track(b, sel, now);
  const k = Math.min(1, (now - b.t0) / RING_MS), p = on ? Math.max(0, (k - 0.3) / 0.7) : 0, gone = !on && b.from === 0 ? 1 - Math.min(1, k * 2.5) : 0;
  const key = `${name}:${n}:${on}:${fontGen}`;
  if (key === b.key && k >= 1) return;
  b.key = k >= 1 ? key : '';
  const x = b.c.getContext('2d'), W = b.c.width, H = b.c.height;
  wipe(x, b.c);
  x.save();
  const s = hand(x, name, 46, W * 0.8);
  x.fillStyle = n > 0 ? INK : '#6c727a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.translate(W / 2, H * 0.3); x.rotate(jit(name, 2) * 0.07); x.fillText(name, 0, 2);
  const tw = x.measureText(name).width;
  x.restore();
  // streck: |||| med ett snedstreck över för varje femma
  x.strokeStyle = INK; x.lineWidth = 4; x.lineCap = 'round';
  const gw = 34, y0 = H * 0.58, y1 = H * 0.88, groups = Math.ceil(n / 5), x0 = (W - Math.min(6, groups) * gw) / 2 + 4;
  for (let g = 0; g < groups; g++) {
    const m = Math.min(5, n - g * 5), gx = x0 + g * gw;
    x.beginPath();
    for (let i = 0; i < Math.min(4, m); i++) { const sx = gx + i * 6 + jit(name, g * 5 + i) * 2; x.moveTo(sx, y0 + 2); x.lineTo(sx + 1, y1); }
    if (m === 5) { x.moveTo(gx - 4, y1 - 4); x.lineTo(gx + 24, y0 + 6); }
    x.stroke();
  }
  const r = { x: (W - tw) / 2, y: H * 0.3 - s / 2, w: tw, h: s };
  ring(x, r, 1, gone);
  ring(x, r, p);
  b.t.needsUpdate = true;
}

// ---------- fosfordisplay ----------

// Svart låda med grön skärm. Gruppens origo är skärmens mitt.
export function makePhos(w, h) {
  const g = new THREE.Group();
  const { c, t } = canvasTex(320, Math.round((320 * h) / w));
  box(w + 0.03, h + 0.03, 0.04, M(0x1c1e21, { roughness: 0.5 }), 0, 0, -0.022, g);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  g.add(scr);
  return { g, scr, c, t, key: '', sel: -1, t0: -1e9 };
}

// Ett stativ som displayen sitter på (för maskiner som står på golvet). height = skärmens mitt över golvet.
export function phosStand(d, height) {
  box(0.04, height, 0.04, mat.steel, 0, -height / 2, -0.06, d.g);
  box(0.26, 0.03, 0.26, mat.dark, 0, -height + 0.015, -0.06, d.g);
}

// head = liten rubrik, name = valt alternativ, sub = text under (kan vara ''), sel/n = prickarna,
// bar = 0–1 för en mätare (eller null), icon(x, cx, cy, s) ritar en liten ikon till vänster om namnet.
export function drawPhos(d, { head, name, sub = '', sel, n, bar = null, icon = null, dim = false }, now) {
  if (sel !== d.sel) { if (d.sel >= 0) d.t0 = now; d.sel = sel; }
  const fl = now - d.t0 < 160, key = `${head}|${name}|${sub}|${sel}|${n}|${bar === null ? '' : Math.round(bar * 30)}|${dim}|${fl}`;
  if (key === d.key) return;
  d.key = key;
  const x = d.c.getContext('2d'), W = d.c.width, H = d.c.height;
  const G = fl ? '#c8ffd8' : dim ? '#2f9a55' : '#5dff8f', D = '#1d6a37';
  x.fillStyle = fl ? '#0d3a1c' : '#03160a'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'middle'; x.shadowColor = G; x.shadowBlur = 8;
  x.fillStyle = dim ? D : '#3fcf6e'; x.font = `700 18px ${MONO}`; x.textAlign = 'left'; x.fillText(head, 14, 18);
  // ◀ namn ▶
  x.fillStyle = G; x.font = `700 30px ${MONO}`;
  x.textAlign = 'left'; x.fillText('◀', 10, H * 0.48);
  x.textAlign = 'right'; x.fillText('▶', W - 10, H * 0.48);
  let size = 40; x.font = `700 ${size}px ${MONO}`;
  const room = W - 90 - (icon ? 46 : 0);
  while (x.measureText(name).width > room && size > 16) { size -= 2; x.font = `700 ${size}px ${MONO}`; }
  const tw = x.measureText(name).width, cx = W / 2 + (icon ? 22 : 0);
  x.textAlign = 'center'; x.fillText(name, cx, H * 0.48);
  if (icon) icon(x, cx - tw / 2 - 28, H * 0.48, G);
  if (sub) { x.font = `700 17px ${MONO}`; x.fillText(sub, W / 2, H * 0.72); }
  if (bar !== null) { x.shadowBlur = 0; x.fillStyle = D; x.fillRect(W / 2 - 70, H * 0.66, 140, 8); x.fillStyle = G; x.fillRect(W / 2 - 70, H * 0.66, Math.round(140 * bar), 8); x.shadowBlur = 8; }
  // prickarna
  for (let i = 0; i < n; i++) {
    const px = W / 2 + (i - (n - 1) / 2) * 22, py = H - 18;
    x.beginPath(); x.arc(px, py, 6, 0, 7);
    if (i === sel) { x.fillStyle = G; x.fill(); } else { x.strokeStyle = G; x.lineWidth = 2; x.stroke(); }
  }
  // svepande rader
  x.shadowBlur = 0; x.fillStyle = 'rgba(0,0,0,0.28)';
  for (let y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
  d.t.needsUpdate = true;
}

// Bladikonen på skärmaskinens display (rak, tunn eller räfflad egg).
export const bladeIcon = (cut) => (x, cx, cy, col) => {
  x.save(); x.strokeStyle = col; x.lineWidth = 3; x.lineCap = 'round';
  x.strokeRect(cx - 18, cy - 16, 36, 18);
  x.beginPath(); x.moveTo(cx - 18, cy + 6);
  if (cut === 'crinkle') for (let i = 1; i <= 6; i++) x.quadraticCurveTo(cx - 18 + (i - 0.5) * 6, cy + 6 + (i % 2 ? 5 : -5), cx - 18 + i * 6, cy + 6);
  else x.lineTo(cx + 18, cy + 6);
  x.stroke();
  x.lineWidth = cut === 'thin' ? 2 : 5; x.beginPath(); x.moveTo(cx - 16, cy + 16); x.lineTo(cx + 16, cy + 16); x.stroke();
  x.restore();
};
