// Tangentbord och mus.
import { renderer } from './engine.js';
import { session } from './state.js';
import { openPanel, closePanel } from './ui.js';
import { P, orbit, jump } from './player.js';
import { act, crankTool, parcels, slicerCut } from './logic.js';
import { productOf } from './products.js';
import { knownParts } from './recipes.js';
import { showSpicePick } from './spicepick.js';
import { showCutPick } from './cutpick.js';
import { clamp } from './engine.js';

export const keys = {};
const $ = (id) => document.getElementById(id);

export function lockPointer() {
  try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* stöds inte */ }
}

export function setMode(m) {
  session.mode = m;
  $('camName').textContent = m === 'fp' ? 'first person' : 'third person';
}

export function initInput() {
  addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return; // skriver man i ett textfält ska tangenterna inte styra spelet
    if (!session.started) return;
    keys[e.code] = true;
    if (/Arrow|Space/.test(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyV' && session.mode !== 'tour') setMode(session.mode === 'fp' ? 'tp' : 'fp');
    if (e.code === 'KeyT') {
      if (session.mode === 'tour') { session.mode = session.prevMode; $('cap').style.display = 'none'; }
      else { closePanel(); session.prevMode = session.mode; session.mode = 'tour'; session.tour = { i: 0, t: 0 }; $('cap').style.display = 'block'; }
    }
    if (session.mode === 'tour') return;
    const t = session.target;
    if (e.code === 'KeyE') {
      if (session.panel) { closePanel(); return; }
      if (!t) return;
      if (t === 'office') openPanel('office');
      // vid stationerna håller man in E, det sköts i player.js
      else if (t.pack) act('packStep', { line: t.line }); // packbordet: ett steg per tryck
      else if (!t.pack && !t.plot && !t.store && !t.spiceRack && !t.bagShelf && crankTool(t)) act('crank', { s: t, now: performance.now() / 1000 }); // Next 21: veva i takt
    }
    const st = t && t !== 'office' && !t.pack && !t.plot ? t : null; // stationen man står vid, om någon
    // Q plockar upp och lägger ned. Handkontrollen (Otto): L2 (PadPick) sköter stationerna som förut,
    // L1 (PadDrop) plockar upp eller lägger ned exakt det man tittar på.
    const qk = e.code === 'KeyQ' ? '' : e.code === 'PadPick' ? 'station' : e.code === 'PadDrop' ? 'look' : null;
    // Otto 2026-12-15: vid kryddstationen väljer siffertangenterna kryddkar (1, 2, 3), d-paden ◀ ▶ stegar mellan dem.
    if (st && st.k === 4 && productOf(st.line.i) === 'chips' && !session.panel) {
      const dig = /^Digit([1-9])$/.exec(e.code), step = e.code === 'PadNext' ? 1 : e.code === 'PadPrev' ? -1 : 0;
      if (dig && +dig[1] <= st.data.tubs.length) act('pick', { s: st, i: +dig[1] - 1 });
      else if (step) act('step', { s: st, d: step });
      if (dig || step) showSpicePick(st);
    } else if (st && slicerCut(st)) {
      // Otto 2026-12-15: vid skärstationen väljer siffertangenterna snittet (1, 2, 3 …), d-paden ◀ ▶ stegar mellan dem.
      const cuts = knownParts().cut, i = cuts.indexOf(slicerCut(st));
      const dig = /^Digit([1-9])$/.exec(e.code), step = e.code === 'PadNext' ? 1 : e.code === 'PadPrev' ? -1 : 0;
      const v = dig ? cuts[+dig[1] - 1] : step && cuts.length > 1 ? cuts[(i + step + cuts.length) % cuts.length] : null;
      if (v && v !== cuts[i]) act('plan', { line: st.line.i, k: 'cut', v });
      if (v || step) showCutPick(cuts, slicerCut(st));
    }
    if (qk !== null && !session.panel) {
      if (qk !== 'look' && t === 'office' && parcels().length && (qk || !session.look)) act('pickParcels'); // paketen vid kontoret
      else act('q', { s: st, mode: qk || undefined, look: session.look, aim: session.aim });
    }
    if (e.code === 'Space' && !session.panel) jump(); // hoppa (□ på handkontrollen)
    if (e.code === 'PadX' && !session.panel && t) { if (t === 'office') openPanel('office'); else if (!t.pack && !t.plot && !t.store && !t.spiceRack && !t.bagShelf) openPanel(t); } // ✕: interagera
    if (e.code === 'KeyF') { if (session.panel) closePanel(); else if (t && !t.pack && !t.plot && !t.store && !t.spiceRack && !t.bagShelf) openPanel(t); }
    if (e.code === 'Escape') { if (session.panel) closePanel(); else if (session.started && !session.moving) openPanel('menu'); } // Esc: stäng eller öppna menyn
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  const cv = renderer.domElement;
  let drag = false, lx = 0, ly = 0;
  cv.addEventListener('click', () => { if (session.started && !session.panel && session.mode !== 'tour') lockPointer(); });
  document.addEventListener('pointerlockchange', () => {
    session.locked = document.pointerLockElement === cv;
    $('lockHint').textContent = session.locked ? 'Esc releases the mouse' : 'click the view to use the mouse';
  });
  cv.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; ly = e.clientY; });
  addEventListener('pointerup', () => { drag = false; });
  addEventListener('pointermove', (e) => {
    let dx, dy;
    if (session.locked) { dx = e.movementX; dy = e.movementY; }
    else if (drag) { dx = e.clientX - lx; dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; }
    else return;
    if (keys.KeyC && session.mode === 'tp') { // håll C och dra musen: kameran svänger runt figuren
      orbit.yaw -= dx * 0.0024; orbit.pitch = clamp(orbit.pitch - dy * 0.0024, -0.9, 0.8); return;
    }
    P.yaw -= dx * 0.0024;
    P.pitch = clamp(P.pitch - dy * 0.0024, -1.3, 1.2);
  });
}
