// Spelarfiguren, rörelse och kameralägen (förstaperson, tredjeperson, dokumentär).
import * as THREE from 'three';
import { scene, cam, M, mat, mesh, box, cyl, clamp } from './engine.js';
import { collide } from './collision.js';
import { session } from './state.js';
import { OFFICE, PLACE } from './config.js';
import { lines } from './world.js';
import { keys } from './input.js';
import { isAuto, act, myClass } from './logic.js';
import { loadModel, prepare } from './models.js';
import { plots, outdoorBounds } from './farm.js';
import { closePanel } from './ui.js';
import { pad } from './gamepad.js';

export const P = { x: PLACE.start.x, z: PLACE.start.z, yaw: PLACE.start.yaw, pitch: -0.15, walk: 0, stamp: 0 };

const body = new THREE.Group();
scene.add(body);
const suit = M(0x2f5f9e), skin = M(0xe2b48c), pants = M(0x24324a);
let legL = box(0.22, 0.8, 0.24, pants, -0.13, 0.8, 0, body), legR = box(0.22, 0.8, 0.24, pants, 0.13, 0.8, 0, body);
legL.geometry.translate(0, -0.4, 0); legR.geometry.translate(0, -0.4, 0);
box(0.56, 0.7, 0.32, suit, 0, 1.15, 0, body);
box(0.58, 0.12, 0.34, M(0xf6c418, { emissive: 0x6a5000 }), 0, 1.25, 0, body);
let armL = box(0.16, 0.7, 0.18, suit, -0.37, 1.47, 0, body), armR = box(0.16, 0.7, 0.18, suit, 0.37, 1.47, 0, body);
armL.geometry.translate(0, -0.33, 0); armR.geometry.translate(0, -0.33, 0);
mesh(new THREE.SphereGeometry(0.2, 14, 10), skin, 0, 1.72, 0, body);
mesh(new THREE.SphereGeometry(0.23, 14, 8, 0, 6.283, 0, 1.57), mat.yel, 0, 1.8, 0, body);
cyl(0.3, 0.3, 0.03, mat.yel, 0, 1.8, -0.03, body);

// Next 7f: klassfigurerna från Blender (players.glb: Worker, Manager, Farmer med LegL/R, ArmL/R, Head).
// Den procedurella gubben syns tills modellen har laddats och klassen är vald.
const procParts = body.children.slice();
let playersGltf = null, skinCls = null, skin3d = null;
loadModel('players').then((g) => { playersGltf = g; }).catch((e) => console.warn('players.glb kunde inte laddas, behåller den enkla gubben', e));
function applySkin(cls) {
  const name = cls.charAt(0).toUpperCase() + cls.slice(1), src = playersGltf.scene.getObjectByName(name);
  skinCls = cls;
  if (!src) return;
  const fig = prepare(src.clone(true)); fig.position.set(0, 0, 0); fig.rotation.set(0, 0, 0);
  // Blender lägger till .001, .002 på dubblettnamn (ArmL001 osv.), så leden letas upp bland figurens egna barn
  // lederna har userData.joint (LegL, ArmR …); namnen har suffix (ArmL001) eftersom Blender kräver unika namn
  const n = (k) => fig.children.find((c) => c.userData.joint === k) || fig.children.find((c) => new RegExp(`^${k}(\\d{3})?$`).test(c.name));
  if (!n('LegL') || !n('LegR') || !n('ArmL') || !n('ArmR')) return;
  if (skin3d) body.remove(skin3d);
  for (const c of procParts) c.visible = false;
  body.add(fig); skin3d = fig;
  legL = n('LegL'); legR = n('LegR'); armL = n('ArmL'); armR = n('ArmR');
}

const officeDist = () => Math.hypot(P.x - OFFICE.x, P.z - OFFICE.z);

export function updatePlayer(dt) {
  let mx = 0, mz = 0;
  const can = !session.panel && session.mode !== 'tour';
  if (can) {
    if (keys.KeyW || keys.ArrowUp) mz++;
    if (keys.KeyS || keys.ArrowDown) mz--;
    if (keys.KeyA) mx--;
    if (keys.KeyD) mx++;
    if (keys.ArrowLeft) P.yaw += 1.8 * dt;
    if (keys.ArrowRight) P.yaw -= 1.8 * dt;
  }
  let analog = false;
  if (can && !mx && !mz && (pad.mx || pad.mz)) { mx = pad.mx; mz = pad.mz; analog = true; } // vänster spak
  const sp = keys.ShiftLeft || keys.ShiftRight || pad.run ? 7 : 4.2;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  const l = analog ? Math.max(1, Math.hypot(mx, mz)) : Math.hypot(mx, mz) || 1, moving = mx || mz; // spaken ger mjuk fart
  P.x += ((fx * mz + rx * mx) / l) * sp * dt;
  P.z += ((fz * mz + rz * mx) / l) * sp * dt;
  collide(P, 0.4);

  const cls = myClass();
  if (playersGltf && cls && cls !== skinCls) applySkin(cls);

  // animation: gång och "stamp" när man arbetar
  P.walk += moving ? dt * sp * 2.2 : 0;
  const sw = moving ? Math.sin(P.walk) * 0.6 : 0;
  P.stamp = Math.max(0, P.stamp - dt);
  const st = P.stamp > 0 ? 1.4 * Math.sin((P.stamp / 0.25) * Math.PI) : 0;
  legL.rotation.x = sw; legR.rotation.x = -sw; armL.rotation.x = -sw + st; armR.rotation.x = sw + st;
  body.position.set(P.x, 0, P.z); body.rotation.y = P.yaw;
  // det man bär hålls framför spelaren, staplat
  const c = session.carry;
  if (c.length) { armL.rotation.x = armR.rotation.x = 1.1; } // armarna framåt (kroppens framsida är -z)
  const fx2 = -Math.sin(P.yaw), fz2 = -Math.cos(P.yaw), rx2 = Math.cos(P.yaw), rz2 = -Math.sin(P.yaw);
  c.forEach((it, i) => {
    const col = (i % 3) - 1, row = Math.floor(i / 3);
    it.g.visible = true; it.g.rotation.set(0, P.yaw, 0);
    it.g.position.set(P.x + fx2 * 0.5 + rx2 * col * 0.2, 1.0 + row * 0.12, P.z + fz2 * 0.5 + rz2 * col * 0.2);
  });

  // närmaste station eller kontoret
  let target = null, bd = 2;
  if (officeDist() < bd) { bd = officeDist(); target = 'office'; }
  for (const ln of lines) if (ln) for (const s of ln.st.concat([ln.pack])) { const d = Math.hypot(P.x - s.sx, P.z - s.sz); if (d < bd) { bd = d; target = s; } }
  for (const p of plots) { const d = Math.hypot(P.x - p.sx, P.z - p.sz); if (d < Math.min(bd, 1.6)) { bd = d; target = p; } } // rutor på fältet
  session.target = target;

  // håll in E: laga en trasig maskin eller gör handarbete
  if (target && target.plot && keys.KeyE && can) act('farm', { i: target.i, dt });
  else if (target && target.pack && keys.KeyE && can) { if (!P.stamp) P.stamp = 0.25; act('pack', { line: target.line, dt }); }
  else if (target && target !== 'office' && keys.KeyE && can) {
    if (isAuto(target)) { if (target.broken) { if (!P.stamp) P.stamp = 0.25; act('repair', { s: target, dt }); } else act('service', { s: target, dt }); }
    else act('work', { s: target, dt });
  }
  const pnl = session.panel;
  if (pnl && pnl !== 'office' && Math.hypot(P.x - pnl.sx, P.z - pnl.sz) > 4) closePanel();
  if (pnl === 'office' && officeDist() > 4) closePanel();
}

const tmp = new THREE.Vector3();
const shots = [[-3, 2.2, 4, 2.5, 1.8, 5.2], [3, 4, 4.5, -2, 3, 5.4], [-3.5, 1.4, 3.2, 3.5, 1.6, 3.6]];

export function updateCamera(dt) {
  const mode = session.mode;
  body.visible = mode !== 'fp';
  document.getElementById('cross').style.display = mode === 'fp' && session.started && !session.panel ? 'block' : 'none';
  const sh = P.stamp > 0 ? Math.sin(P.stamp * 60) * 0.015 : 0;
  if (mode === 'fp') {
    cam.position.set(P.x, 1.68 + Math.abs(Math.sin(P.walk)) * 0.04 + sh, P.z);
    cam.rotation.set(P.pitch - sh, P.yaw, 0);
  } else if (mode === 'tp') {
    const p = clamp(P.pitch, -1.1, 0.5), d = 5.5;
    const dx = -Math.sin(P.yaw) * Math.cos(p), dy = Math.sin(p), dz = -Math.cos(P.yaw) * Math.cos(p);
    tmp.set(P.x - dx * d, 2.4 - dy * d, P.z - dz * d);
    const ob = outdoorBounds(), out = ob && P.z > PLACE.d / 2; // ute på fältet gäller fältets gränser och ingen takhöjd
    if (out) { tmp.x = clamp(tmp.x, ob.x0 + 0.4, ob.x1 - 0.4); tmp.z = clamp(tmp.z, PLACE.d / 2 + 0.5, ob.z1 - 0.4); tmp.y = clamp(tmp.y, 0.4, 6); }
    else { tmp.x = clamp(tmp.x, -PLACE.w / 2 + 0.4, PLACE.w / 2 - 0.4); tmp.z = clamp(tmp.z, -PLACE.d / 2 + 0.4, PLACE.d / 2 - 0.4); tmp.y = clamp(tmp.y, 0.4, PLACE.wallH - 0.2); }
    cam.position.lerp(tmp, 1 - Math.pow(0.0005, dt));
    cam.lookAt(P.x + dx * 2, 1.6 + dy * 2, P.z + dz * 2);
  } else {
    const tour = session.tour;
    tour.t += dt;
    if (tour.t > 8) { tour.t = 0; tour.i = (tour.i + 1) % 7; }
    const s = lines[0].st[tour.i], k = tour.t / 8, c = shots[tour.i % 3];
    cam.position.set(s.x + c[0] + (c[3] - c[0]) * k, c[1] + (c[4] - c[1]) * k, s.z + c[2] + (c[5] - c[2]) * k);
    cam.lookAt(s.x, 1.8, s.z);
    document.getElementById('capH').textContent = `${tour.i + 1}. ${s.d.name}`;
    document.getElementById('capP').textContent = s.d.info;
  }
}
