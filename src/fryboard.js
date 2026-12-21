// Otto 2026-12-16: fritösen visar vilken fritering som är vald (regular eller deep fried), som skärstationen.
// Handfritös: en whiteboard på bänken till vänster om fritösen. Maskin: en grön fosfordisplay på stativ.
import { FRIES, FRY_IDEAL } from './config.js';
import { knownParts } from './recipes.js';
import { fryerFry } from './logic.js';
import { makeBoard, drawListBoard, makePhos, phosStand, drawPhos } from './pickboard.js';

export function buildFryBoard(s) {
  const b = makeBoard(0.26, 0.19, 256);
  b.g.position.set(-.458,1.26,.885); b.g.rotation.y = .14; b.g.scale.setScalar(.62);
  s.mp.add(b.g); // följer bänken: döljs när en maskin köps
  const d = makePhos(0.42, 0.24);
  d.g.position.set(-1.45, 1.35, 1.75); d.g.rotation.y = 0.35;
  phosStand(d, 1.35);
  s.g.add(d.g);
  s.fryBoard = { b, d };
}

// liten frityrkorg som ikon på displayen
const basketIcon = (x, cx, cy, col) => {
  x.save(); x.strokeStyle = col; x.lineWidth = 3; x.lineCap = 'round';
  x.strokeRect(cx - 16, cy - 10, 32, 20);
  x.beginPath(); x.moveTo(cx + 16, cy - 8); x.lineTo(cx + 24, cy - 18); x.stroke();
  for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(cx + i * 8, cy - 10); x.lineTo(cx + i * 8, cy + 10); x.stroke(); }
  x.restore();
};

export function updateFryBoard(s, auto, now) {
  const fb = s.fryBoard; if (!fb) return;
  const fr = fryerFry(s), frs = knownParts().fry, show = !!fr && frs.length > 1;
  fb.b.g.visible = show && !auto;
  fb.d.g.visible = show && auto;
  if (!show) return;
  const sel = frs.indexOf(fr);
  if (auto) drawPhos(fb.d, { head: 'FRYER · FRYING', name: FRIES[fr].n.toUpperCase(), sel, n: frs.length, icon: basketIcon }, now);
  else drawListBoard(fb.b, frs.map((f) => `${FRIES[f].n} ${+(FRY_IDEAL * FRIES[f].t).toFixed(1)}s`), sel, now);
}
