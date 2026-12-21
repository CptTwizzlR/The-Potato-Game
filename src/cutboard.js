// Otto 2026-12-15: skärstationen visar vilket snitt som är valt.
// Handverktyg: en whiteboard lutad mot en tyngd bak till vänster på bänken, med de upplåsta snitten
// handskrivna och en röd ring runt det valda. Maskin: en grön fosfordisplay på ett stativ framför maskinen.
import { CUTS } from './config.js';
import { knownParts } from './recipes.js';
import { slicerCut } from './logic.js';
import { makeBoard, drawListBoard, makePhos, phosStand, drawPhos, bladeIcon } from './pickboard.js';

export function buildCutBoard(s) {
  const b = makeBoard(0.26, 0.19, 256);
  b.g.position.set(-.305, .92, .715); b.g.rotation.y = .18;
  s.mp.add(b.g); // följer bänken: döljs när en maskin köps
  const d = makePhos(0.42, 0.24);
  d.g.position.set(1.45, 1.35, 1.75); d.g.rotation.y = -0.35;
  phosStand(d, 1.35);
  s.g.add(d.g);
  s.cutBoard = { b, d };
}

export function updateCutBoard(s, auto, now) {
  const cb = s.cutBoard; if (!cb) return;
  const cut = slicerCut(s);
  cb.b.g.visible = !!cut && !auto;
  cb.d.g.visible = !!cut && auto;
  if (!cut) return;
  const cuts = knownParts().cut, sel = cuts.indexOf(cut);
  if (auto) drawPhos(cb.d, { head: 'SLICER · CUT', name: CUTS[cut].n.toUpperCase(), sel, n: cuts.length, icon: bladeIcon(cut) }, now);
  else drawListBoard(cb.b, cuts.map((c) => CUTS[c].n), sel, now);
}
