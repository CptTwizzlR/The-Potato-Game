import {bulkPlayKey} from './factory-grid-editor.js';
import { NEIGHBORHOOD } from './yard.js';
import { bunkerBuilt, bunkerContains } from './rumour-rules.js';
import { useBunkerLadder } from './bunker-world.js';
import { G, save } from './state.js';
import { aimedGridPort, aimedGridArm, beginBuildMode, beginGridArm, editorKey, endGridEditor } from './factory-grid-editor.js';
// Tangentbord och mus.
import { renderer } from './engine.js';
import { session } from './state.js';
import { openPanel, closePanel, advanceRumour, toast } from './ui.js';
import { P, orbit, jump, updateCamera } from './player.js';
import { mailboxTarget } from './mailbox-world.js';
import { act, aimedPeeling, crankTool, parcels, slicerCut, fryerFry, inventoryTransferAt, carried, timedSeasoning, aimedWork, fryShortcut, aimedChecking, washNext, bagRoundAt, cartonSkillControl, restockChoice, stepRestock } from './logic.js';
import { productOf } from './products.js';
import { knownParts } from './recipes.js';
import { stationCarryKey } from './station-move-view.js';
import { clamp } from './engine.js';

export const keys = {};
const pressedAt = {}; let pressN = 0; // i vilken ordning tangenterna trycktes ned
// Motsatta tangenter: den som trycktes ned senast vinner. Annars står spelaren still på A eller S
// så länge D eller W är nere, även när webbläsaren har tappat ett keyup.
export const axis = (neg, pos) => {
  const last = (codes) => Math.max(0, ...codes.map((c) => (keys[c] ? pressedAt[c] || 0 : 0)));
  return Math.sign(last(pos) - last(neg));
};
const $ = (id) => document.getElementById(id);

export function lockPointer() {
  try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* stöds inte */ }
}

export function setMode(m) {
  session.mode = m;
  $('camName').textContent = m === 'fp' ? 'first person' : 'third person';
}

const BUILD_HOLD_SECONDS=.65;
let buildHold = null;

export function updateBuildHold(dt) {
  if(buildHold!==null){
    if(P.exploring||!keys.KeyB||!session.started||session.panel||session.mode==='tour'||session.heldStation||document.hidden)buildHold=null;
    else if((buildHold+=dt)>=BUILD_HOLD_SECONDS){buildHold=null;beginBuildMode();}
  }
  const meter=$('layoutHold');
  meter.hidden=buildHold===null;
  if(buildHold!==null){
    meter.querySelector('span').textContent='Entering Build Mode…';
    meter.querySelector('i').style.width=`${buildHold/BUILD_HOLD_SECONDS*100}%`;
  }
}

let seasoningPress=null, bagPress=null;
export function syncSeasoningHold(s) {
  if(!seasoningPress || seasoningPress===s)return;
  const previous=seasoningPress;seasoningPress=null;
  act('seasoningDoseEnd',{s:previous,slicePart:'work'});
}
export function initInput() {
  addEventListener('keydown', (e) => {
    if (e.target?.tagName === 'INPUT' && !(e.code === 'Escape' && (e.target.readOnly || e.target.id === 'blendRatio'))) return; // skrivfält styr inte spelet; Esc stänger en meny med kopieringsfält
    if (!session.started) return;
    if (e.metaKey && !/^Meta/.test(e.code)) return; // Cmd-genvägar är webbläsarens, och macOS skickar inget keyup för dem
    const fresh = !keys[e.code];
    if (fresh) pressedAt[e.code] = ++pressN;
    keys[e.code] = true;
    if (/Arrow|Space/.test(e.code)) e.preventDefault();
    if(P.exploring&&!session.panel&&!session.factoryEdit&&session.mode!=='tour'){
      if(!e.repeat&&(e.code==='KeyE'||e.code==='PadX')){
        if(NEIGHBORHOOD?.ovenTarget(P))act('homeOvenToggle');
        else NEIGHBORHOOD?.toggle(P);
      }
      if(!e.repeat&&(e.code==='KeyQ'||e.code==='PadPick')){if(NEIGHBORHOOD?.ovenTarget(P))act('homeOvenTransfer');else NEIGHBORHOOD?.cycleLift?.(P);}
      if(!e.repeat&&e.code==='KeyV')setMode(session.mode==='fp'?'tp':'fp');
      if(!e.repeat&&e.code==='Escape')openPanel('menu');
      if(e.code==='Space'&&!NEIGHBORHOOD?.inside(P))jump();
      return;
    }
    if(!session.panel&&!session.heldStation&&session.mode!=='tour'){
      if(e.code==='KeyB'){
        if(!e.repeat){if(session.factoryEdit==='furniture')endGridEditor();else if(!session.factoryEdit)buildHold=0;}
        return;
      }
      if(e.code==='PadBelt'){if(!e.repeat){if(session.factoryEdit==='furniture')endGridEditor();else if(!session.factoryEdit)beginBuildMode();}return;}
    }
    if(session.heldStation){
      if(!e.repeat)stationCarryKey(e.code);
      if(e.code==='Escape')e.preventDefault();
      return;
    }
    if(session.factoryEdit){
      if(!e.repeat){editorKey(e.code,true);if(e.code==='Backspace'||e.code==='Escape')e.preventDefault();}
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyV' && session.mode !== 'tour') setMode(session.mode === 'fp' ? 'tp' : 'fp');
    if (e.code === 'KeyT') {
      if (session.mode === 'tour') { session.mode = session.prevMode; $('cap').style.display = 'none'; }
      else { closePanel(); session.prevMode = session.mode; session.mode = 'tour'; session.tour = { i: 0, t: 0 }; $('cap').style.display = 'block'; }
    }
    if (session.mode === 'tour') return;
    if(bulkPlayKey(e.code))return;
    const t = session.target;
    if(!session.panel&&t?.mailbox){
      if(e.code==='KeyE'||e.code==='PadX'||((e.code==='KeyQ'||e.code==='PadPick')&&!session.look&&(parcels().length||!carried()))){if(parcels().length)act('pickParcels');else toast('No deliveries waiting at the mailbox.');return;}
      if(e.code==='KeyF')return;
    }
    if(!session.panel&&t?.trash&&(e.code==='KeyE'||e.code==='PadX'||e.code==='KeyF'))return; // soptunnan: bara Q
    if(!session.panel&&t?.backroom){
      if(e.code==='KeyE'||e.code==='PadX'||e.code==='KeyF'){openPanel(t);return;}
      if(e.code==='KeyQ'||e.code==='PadPick')return;
    }
    if(!session.panel&&t?.cellar){
      if(t.i>=2&&t.part==='work'&&(e.code==='Digit3'||e.code==='PadRotateBench')){act('cellarExtraCorrect',{i:t.i});return;}
      if((t.i===0||t.i===1)&&t.part==='work'){
        const kind=t.i===0?'cellarMash':'cellarConvert';
        if(e.code==='Digit1'||e.code==='PadPrev'){act(kind,{kind:'select',d:-1});return;}
        if(e.code==='Digit2'||e.code==='PadNext'){act(kind,{kind:'select',d:1});return;}
        if(e.code==='Digit3'||e.code==='PadRotateBench'){act(kind,{kind:'correct'});return;}
      }
      if(e.code==='KeyE'||e.code==='PadX'){if(t.part==='work')act('cellarStart',{i:t.i});return;}
      if(e.code==='KeyQ'||e.code==='PadPick'){
        if(!session.look){
          if(t.part!=='work')act('cellarTransfer',{i:t.i,part:t.part});
          return;
        }
      }
      if(e.code==='KeyF')return;
    }
    if(!session.panel&&t?.bunker&&(e.code==='KeyE'||e.code==='PadX')){
      if(bunkerBuilt(G)){
        const wasInside=bunkerContains(G,P.x,P.z);
        if(useBunkerLadder(t,P)){
          updateCamera(1);
          if(!wasInside)act('bunkerReveal');
          save();
        }
      }else if(!t.exit&&G.rumour?.excavateAt==null)act('excavateBunker');
      return;
    }
    if((e.code==='KeyE'||e.code==='PadX')&&!session.panel){
      const arm=aimedGridArm();
      if(arm){beginGridArm(arm.id);return;}
    }
    if (e.code === 'KeyE') {
      if(session.panel==='rumour'){advanceRumour();return;}
      if (session.panel) { closePanel(); return; }
      if (!t) return;
      if (t === 'office') openPanel('office');
      else if(t.prototypeBench || t.seasoningLab)openPanel(t);
      // vid stationerna håller man in E, det sköts i player.js
      else if (t.store && !session.look) {
        const part = 'storeReturn', { count: total } = inventoryTransferAt(t, part);
        const before = carried();
        act('q', { s: t, slicePart: part });
        session.inventoryTransfer = total > 1 && carried() === before - 1
          ? { s: t, part, taking: false, code: e.code, total, n: 1, elapsed: 0 } : null;
      }
      else if (aimedChecking(t) && session.sliceAim==='work') {
        const name=washNext(t,'e');
        if(name&&!e.repeat)act('washTechnique',{s:t,name});
      }
      else if (aimedPeeling(t) && !crankTool(t) && session.sliceAim === 'work') act('peelWorkStart', { s: t });
      else if (session.sliceAim === 'spiceDial') act('step', { s: t, d: 1 });
      else if(timedSeasoning(t) && session.sliceAim==='out')act('seasoningRescue',{s:t,mode:'taste'});
      else if(timedSeasoning(t) && aimedWork(session.sliceAim)){
        if(!fresh)return;
        if(t.seasoningRound?.phase==='sweep')act('seasoningTap',{s:t});
        else {
          seasoningPress=t;act('seasoningDoseStart',{s:t});
        }
      }
      else if (t.k === 2 && session.sliceAim === 'out') act('sliceRefine', { s: t, slicePart: 'out' });
      else if (bagRoundAt(t) && t.bagRound && session.sliceAim === 'work') {
        bagPress=t; act('bagTechnique',{s:t,part:'work',name:'hold'});
      }
      else if (t.pack) act('packStep', { line: t.line }); // packbordet: ett steg per tryck
      else if (!t.pack && !t.plot && !t.store && !t.spiceRack && !t.bagShelf && crankTool(t) && (!session.sliceAim || session.sliceAim === 'cutter' || session.sliceAim === 'work')) act('crank', { s: t, now: performance.now() / 1000 }); // Next 21: veva i takt
    }
    const st = t && t !== 'office' && !t.pack && !t.plot && !t.prototypeBench && !t.seasoningLab && !t.bunker && !t.cellar && !t.backroom && !t.mailbox && !t.trash ? t : null; // stationen man står vid, om någon
    // Q plockar upp och lägger ned. Handkontrollen (Otto 2026-12-16): L2 (PadPick) gör samma sak som Q, L1 används inte längre.
    const qk = e.code === 'KeyQ' || e.code === 'PadPick' ? '' : null;
    // Otto 2026-12-15: vid skärstationen och kryddstationen stegar 1 bakåt och 2 framåt mellan valen
    // (snitt eller kryddkar), d-paden ◀ ▶ gör samma sak.
    const step = e.code === 'Digit2' || e.code === 'PadNext' ? 1 : e.code === 'Digit1' || e.code === 'PadPrev' ? -1 : 0;
    if(!session.panel&&!session.factoryEdit&&t?.plot&&!e.repeat){
      if(step)act('farmControl',{i:t.i,option:step<0?'selection':'two'});
      if(e.code==='Digit3'||e.code==='PadRotateBench')act('farmControl',{i:t.i,option:'clean'});
    }
    if (!session.panel && t?.pack) {
      if (step) cartonSkillControl(t.line, step < 0 ? 'inspect' : 'swap');
      if (e.code === 'Digit3' || e.code === 'PadRotateBench') cartonSkillControl(t.line,'order');
    }
    if (!session.panel && !session.factoryEdit && step && !e.repeat) {
      if (t?.bagShelf && step>0) act('reserveBags',{s:t});
      if (st?.k===6 && session.sliceAim==='in') stepRestock(step);
    }
    if (step && st?.d && !session.panel) {
      if(aimedChecking(st)&&session.sliceAim==='work'){
        const name=washNext(st,step<0?'1':'2');
        if(name&&!e.repeat)act('washTechnique',{s:st,name});
      } else if (bagRoundAt(st) && ['work','out'].includes(session.sliceAim)) {
        act('bagTechnique',{s:st,part:session.sliceAim,name:step<0?'one':'two'});
      } else if (aimedPeeling(st) && session.sliceAim === 'work') {
        act('peelTechnique', { s: st, step });
      } else if(timedSeasoning(st) && session.sliceAim==='out'){
        act('seasoningRescue',{s:st,mode:step<0?'pinch':'blend'});
      } else if(timedSeasoning(st) && aimedWork(session.sliceAim)){
        act('seasoningMode',{s:st,mode:step<0?'passes':'blend'});
      } else if (st.k === 4 && productOf(st.line.i) === 'chips') {
        act('step', { s: st, d: step });
      } else if (slicerCut(st)) {
        const cuts = knownParts().cut, i = cuts.indexOf(slicerCut(st));
        if (cuts.length > 1) act('plan', { line: st.line.i, k: 'cut', v: cuts[(i + step + cuts.length) % cuts.length] });
      } else if (fryerFry(st)) {
        const name=fryShortcut(st,session.sliceAim,step);
        if(name)act('fryTechnique',{s:st,name});
        else if(!st.frying&&!st.fryRedip){
          const frs=knownParts().fry,i=frs.indexOf(fryerFry(st));
          if(frs.length>1)act('plan',{line:st.line.i,k:'fry',v:frs[(i+step+frs.length)%frs.length]});
        }
      }
    }
    if (qk !== null && !session.panel && !t?.prototypeBench && !t?.seasoningLab) {
      const port=aimedGridPort();
      if(port&&!session.look){act('useGridBelt',{id:port.id,side:port.side});return;}
      const part = session.sliceAim, transfer = !session.look && inventoryTransferAt(t, part);
      if (transfer) {
        const before = carried();
        act('q', { s: t, slicePart: part });
        const { count: total, taking } = transfer;
        session.inventoryTransfer = total > 1 && (carried() - before) * (taking ? 1 : -1) === 1
          ? { s: t, part, taking, code: e.code, total, n: 1, elapsed: 0 } : null;
      } else if (qk !== 'look' && t === 'office' && !mailboxTarget && parcels().length && (qk || !session.look)) act('pickParcels'); // paketen vid kontoret
      else act('q', { s: st || (t && t.pack ? t : null), mode: qk || undefined, look: session.look, aim: session.aim, slicePart: session.sliceAim, saleRecipe:st?.k===6&&session.sliceAim==='in'?restockChoice():null });
    }
    if (e.code === 'Space' && !session.panel) jump(); // hoppa (□ på handkontrollen)
    if (e.code === 'PadX' && !session.panel && t) { if (t === 'office') openPanel('office'); else if (!t.pack && !t.plot && !t.store && !t.spiceRack && !t.bagShelf && !t.bunker) openPanel(t); } // ✕: interagera
    if (e.code === 'KeyF') { if (session.panel) closePanel(); else if (t && !t.pack && !t.plot && !t.store && !t.spiceRack && !t.bagShelf && !t.bunker) openPanel(t); }
    if (e.code === 'Escape') { if (session.panel) closePanel(); else if (session.started && !session.moving) openPanel('menu'); } // Esc: stäng eller öppna menyn
  });
  addEventListener('keyup', (e) => {
    if (/^Meta/.test(e.code)) { releaseHeld(); return; } // tangenter som släpptes medan Cmd var nere har inte fått keyup
    keys[e.code] = false;
    if (e.code==='KeyE' && bagPress) {
      const s=bagPress; bagPress=null; act('bagTechnique',{s,part:'work',name:'release'});
    }
    if(e.code==='KeyE')syncSeasoningHold(null);
    if(session.factoryEdit&&!session.panel)editorKey(e.code,false);
    if (e.code==='KeyB') buildHold=null;
    if (session.inventoryTransfer?.code === e.code) session.inventoryTransfer = null;
  });
  const releaseHeld = () => {
    if (bagPress) {
      const s=bagPress; bagPress=null; act('bagTechnique',{s,part:'work',name:'release'});
    }
    syncSeasoningHold(null);
    buildHold=null;
    for (const k in keys) keys[k] = false;
    session.inventoryTransfer = null;
  };
  addEventListener('blur', releaseHeld);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseHeld(); }); // flikbyte utan blur

  const cv = renderer.domElement;
  let drag = false, lx = 0, ly = 0;
  cv.addEventListener('click', () => { if (session.started && !session.panel && session.mode !== 'tour') lockPointer(); });
  document.addEventListener('pointerlockchange', () => {
    const wasLocked=session.locked;
    session.locked = document.pointerLockElement === cv;
    if(wasLocked && !session.locked && session.factoryEdit && !session.panel)endGridEditor();
    if(wasLocked && !session.locked && session.heldStation) stationCarryKey('Escape');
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
