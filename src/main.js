// Startpunkt: bygger världen, kopplar in input och kör spelloopen.
import './style.css';
import { renderer, scene, cam, resize, rnd, lights } from './engine.js';
import { G, save, session } from './state.js';
import { BELT_SPEED, PLACE } from './config.js';
import { buildPremises, buildLine, lines, beltTex, showCartons } from './world.js';
import { updateLine, works, isAuto, act, updateClock, breakPart, growth } from './logic.js';
import { buildFarm, updateFarmVisuals } from './farm.js';
import { buildStorage, updateStorage } from './storage.js';
import { emit, updateParticles, pm } from './particles.js';
import { animateHatch } from './machines.js';
import { updatePlayer, updateCamera, P } from './player.js';
import { initInput, lockPointer, setMode } from './input.js';
import { pollGamepad } from './gamepad.js';
import { updateWeather } from './weather.js';
import * as THREE from 'three';
const OIL_DARK = new THREE.Color(0x2a1606);
import { openPanel, initUI, updateHUD, toast, renderClassPicker, renderSlotPicker } from './ui.js';

const $ = (id) => document.getElementById(id);
document.getElementById('c').appendChild(renderer.domElement);
addEventListener('resize', resize);
resize();

let last = performance.now(), flash = 0, emitT = 0, saveT = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); // rAF-tiden kan ligga före last
  last = now; flash += dt; emitT += dt; saveT += dt;
  if (session.started) { updateClock(dt); for (const l of lines) if (l) updateLine(l, dt); if (G.field) act('farmAuto', { dt }); }
  updateFarmVisuals(growth);
  updateWeather(dt); // Next 18
  updateStorage();
  // ute på fältet tonar ljuset över till dagsljus
  if (G.field) lights.blend(Math.max(0, Math.min(1, (P.z - PLACE.d / 2 + 0.5) / 2.5)));
  beltTex.offset.x -= (BELT_SPEED * dt) / 1.4;

  const blink = Math.sin(flash * 10) > 0;
  for (const l of lines) if (l) for (const s of l.st) {
    const r = works(s) ? (s.busy || s.k === 0 || s.k === 6 ? 1 : 0.35) : 0;
    for (const p of s.sp) p[0].rotation[p[1]] += p[2] * r * dt;
    if (s.mixer) s.mixer.update(r * dt); // Blender-modellens Run-klipp går i maskinens takt
    s.lamp.material.color.setHex(s.broken ? (blink ? 0xff2a1a : 0x400000) : isAuto(s) ? 0x43d17a : 0x555555);
    animateHatch(s, dt, blink);
    if (s.k === 0) showCartons(l, l.i === 0 ? Object.values(G.cartons).reduce((a, c) => a + c.n, 0) : 0);
    if (s.oil) { // oljan mörknar när den slits (Next 15)
      const m = s.oil.material, w = s.data.oil || 0;
      if (m.userData.c0 === undefined) m.userData.c0 = m.color.getHex();
      m.color.setHex(m.userData.c0).lerp(OIL_DARK, w * 0.85);
      m.emissiveIntensity = (0.45 + Math.sin(now * 0.004) * 0.1) * (1 - w * 0.7);
    }
  }

  if (emitT > 0.08) {
    emitT = 0;
    for (const l of lines) {
      if (!l) continue;
      const f = l.st[3], sk = l.st[1], kr = l.st[4];
      if (works(f)) emit(f.x + rnd(-1.5, 1.5), 2, f.z + rnd(-0.8, 0.8), pm.steam, 1, { s: 0.2, v: 0.2, vy: 1.2, life: 2.2, size: 0.25, grow: 3 });
      if (f.frying) emit(f.x, 1.4, f.z + 1.05, pm.steam, 1, { s: 0.15, v: 0.15, vy: 1, life: 1.4, size: 0.12, grow: 2 });
      if (sk.busy && works(sk)) emit(sk.x + 1.4, 2, sk.z, pm.peel, 2, { s: 0.3, v: 1.2, vy: 1.5, g: 9, life: 0.9, size: 0.07 });
      if (kr.busy && works(kr)) emit(kr.x + rnd(-1, 1), 3.6, kr.z + rnd(-0.6, 0.6), pm.dust[kr.busy.r ? kr.busy.r.flavor : 0], 2, { s: 0.4, v: 0.4, vy: -0.6, life: 1, size: 0.05 });
      for (const s of l.st) if (s.broken && Math.random() < 0.3) emit(s.x + rnd(-1, 1), 3, s.z, pm.steam, 1, { s: 0.3, v: 0.3, vy: 0.8, life: 1.5, size: 0.2, grow: 2 });
    }
  }

  updateParticles(dt);
  pollGamepad(dt);
  updatePlayer(dt);
  updateCamera(dt);
  if (session.started) updateHUD(dt);
  if (saveT > 5) { saveT = 0; if (session.started) save(); }
  renderer.render(scene, cam);
}

function init() {
  buildPremises();
  buildStorage();
  buildFarm();
  G.lines.forEach((_, i) => buildLine(i));
  initInput();
  initUI();
  const b1 = $('go1'), b3 = $('go3');
  b1.textContent = 'First person';
  // kamera-knapparna låses upp först när klassen är vald
  renderSlotPicker();
  renderClassPicker(() => { b1.disabled = b3.disabled = false; });
  const go = (m) => {
    setMode(m); session.prevMode = m;
    $('start').style.display = 'none';
    session.started = true;
    last = performance.now();
    lockPointer();
    if (G.sold === 0) toast(`You have ${G.stock.potatoes} potatoes. Go to station 1 and hold E`);
  };
  b1.onclick = () => go('fp');
  b3.onclick = () => go('tp');
  requestAnimationFrame(tick);
  if (import.meta.env.DEV) window.__game = { G, lines, session, act, P, breakPart, openPanel }; // hjälp vid felsökning
}

// Vänta på typsnitten så att skyltarna ritas med rätt font.
Promise.race([
  Promise.all([document.fonts.load('700 40px "Barlow Condensed"'), document.fonts.load('600 15px Barlow')]),
  new Promise((r) => setTimeout(r, 2000)),
]).catch(() => {}).then(init);
