// Kunder vid skjulet (Otto 2026-12-15): folk kommer in genom lastporten, köar bakom säljbordet och köper
// påsar direkt. Bättre kvalitet ger tätare kunder (walkinGap), och nattetid kommer färre (walkinRush). Kön är bara körtid (line.cust), inte sparad;
// själva köpet går via act('walkin') så att spelstatusen bara ändras i logic.js.
import * as THREE from 'three';
import { scene, M, box, mesh } from './engine.js';
import { G, session } from './state.js';
import { CRATE_X, PLACE, WALKIN, FLAVORS } from './config.js';
import { lineRecipe } from './recipes.js';
import { act, walkinGap, walkinOpen, walkinCanBuy, walkinRush } from './logic.js';

// Platser i förhållande till säljbordets mitt (CRATE_X, linjens z). Plats 0 står vid disken.
const SPOTS = [[-0.3, -1.45], [-1.4, -1.8], [-1.4, -2.7], [-1.4, -3.6], [-1.4, -4.5], [-1.4, -5.4]];
const SPAWN = [-1.4, -7.8], EXIT_X = -0.35;
// I skjulet går lastporten rakt bakom bordet. I andra lokaler dyker kunderna upp och försvinner i kön.
const viaBay = (line) => PLACE.loadingBay && line.i === 0;
function spotsOf(line) {
  const wall = -PLACE.d / 2 + 0.5;
  return SPOTS.filter(([, dz]) => viaBay(line) || line.z + dz > wall).slice(0, WALKIN.queue);
}

const SHIRTS = [0xc0392b, 0x2e86c1, 0x27ae60, 0x8e44ad, 0xd68910, 0x34495e, 0x16a085, 0xe8e2d0, 0x7b5b3a];
const PANTS = [0x2c3e50, 0x3b3b3b, 0x5d4a36, 0x1f3a5f, 0x6b6b6b];
const SKIN = [0xf1c9a5, 0xe2b48c, 0xc68e62, 0x8d5a3b, 0x5e3b25];
const HAIR = [0x2b1d14, 0x5a3a22, 0xc9a25a, 0x8a8a8a, 0x111111, 0x9c4a1e];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// En enkel figur i vardagskläder. Framsidan är -z, som spelarens gubbe.
function figure() {
  const g = new THREE.Group(), shirt = M(pick(SHIRTS)), pants = M(pick(PANTS)), skin = M(pick(SKIN));
  const leg = (x) => { const l = box(0.2, 0.8, 0.22, pants, x, 0.8, 0, g); l.geometry.translate(0, -0.4, 0); return l; };
  const arm = (x) => { const a = box(0.15, 0.66, 0.17, shirt, x, 1.45, 0, g); a.geometry.translate(0, -0.31, 0); return a; };
  const legs = [leg(-0.12), leg(0.12)];
  box(0.52, 0.66, 0.3, shirt, 0, 1.13, 0, g);
  const arms = [arm(-0.34), arm(0.34)];
  mesh(new THREE.SphereGeometry(0.19, 12, 9), skin, 0, 1.68, 0, g);
  for (const x of [-0.07, 0.07]) box(0.035, 0.035, 0.02, M(0x1a1a1a), x, 1.7, -0.18, g); // ögon
  mesh(new THREE.SphereGeometry(0.2, 12, 7, 0, 6.283, 0, 1.3), M(pick(HAIR), { roughness: 0.9 }), 0, 1.71, 0.02, g);
  // påsarna kunden bär ut (syns efter köpet)
  const bag = new THREE.Group(); bag.visible = false; g.add(bag);
  const bagMat = M(0xd9a03a, { roughness: 0.5, emissive: 0x111111 });
  box(0.2, 0.26, 0.08, bagMat, 0.36, 0.78, -0.1, bag);
  g.scale.setScalar(0.94 + Math.random() * 0.12);
  return { g, legs, arms, bag, bagMat, s: g.scale.x };
}

const state = (line) => line.cust || (line.cust = { list: [], next: 8 + Math.random() * 8 });
const world = (line, p) => ({ x: CRATE_X + p[0], z: line.z + p[1] });

function spawn(line) {
  const f = figure(), sp = world(line, viaBay(line) ? SPAWN : spotsOf(line).slice(-1)[0]);
  f.g.position.set(sp.x, 0, sp.z);
  if (!viaBay(line)) f.g.scale.setScalar(0.01);
  scene.add(f.g);
  const want = WALKIN.want[0] + Math.floor(Math.random() * (WALKIN.want[1] - WALKIN.want[0] + 1));
  state(line).list.push({ ...f, x: sp.x, z: sp.z, mode: 'in', want, wait: 0, t: 0, ph: Math.random() * 6, path: null });
}

// Gå mot (tx, tz). Ger true när kunden är framme.
function walk(c, tx, tz, dt) {
  const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz), step = WALKIN.walk * dt;
  if (d < 0.03) { c.moving = false; return true; }
  const k = Math.min(1, step / d);
  c.x += dx * k; c.z += dz * k; c.moving = true;
  const yaw = Math.atan2(-dx, -dz);
  let dy = yaw - c.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  c.g.rotation.y += dy * Math.min(1, dt * 10);
  return d <= step;
}
function face(c, yaw, dt) {
  let dy = yaw - c.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  c.g.rotation.y += dy * Math.min(1, dt * 6);
}
function leave(line, c, bought) {
  c.mode = 'out';
  if (bought) { c.bag.visible = true; const f = FLAVORS[lineRecipe(line.i).flavor]; if (f) c.bagMat.color.setHex(f.c); }
  const lane = world(line, [EXIT_X, 0]).x, end = world(line, SPAWN).z;
  c.path = viaBay(line) ? [[lane, c.z], [lane, end]] : [[c.x, c.z - 1]];
}

export function updateCustomers(line, dt) {
  const S = state(line);
  const spots = spotsOf(line);
  if (session.started && walkinOpen(line) && (line.crate.length || G.sold > 0)) {
    S.next -= dt * walkinRush(); // färre kunder på natten (nedräkningen går långsammare)
    const queued = S.list.filter((c) => c.mode !== 'out').length;
    if (S.next <= 0) {
      S.next = walkinGap(line) * (0.6 + Math.random() * 0.8);
      if (queued < spots.length) spawn(line);
    }
  }
  // kön: de som inte är på väg ut står i ankomstordning på platserna
  let k = 0;
  for (const c of S.list) {
    c.ph += dt * (c.moving ? 9 : 0);
    if (c.mode === 'out') {
      const [tx, tz] = c.path[0];
      if (walk(c, tx, tz, dt)) c.path.shift();
      if (!viaBay(line)) c.g.scale.setScalar(Math.max(0.01, c.s * (c.path.length ? 1 : 0)));
      if (!c.path.length) c.gone = true;
    } else {
      const sp = world(line, spots[Math.min(k, spots.length - 1)]);
      const there = walk(c, sp.x, sp.z, dt);
      if (!viaBay(line) && c.g.scale.x < c.s) c.g.scale.setScalar(Math.min(c.s, c.g.scale.x + dt * 2));
      if (there) face(c, Math.PI, dt); // mot disken
      c.wait += dt;
      if (k === 0 && there) {
        c.mode = 'front';
        if (walkinCanBuy(line)) {
          c.t += dt;
          if (c.t >= WALKIN.serve) { const before = line.crate.length; act('walkin', { line: line.i, n: c.want }); leave(line, c, line.crate.length < before); }
        } else c.t = 0;
      }
      if (c.mode !== 'out' && (c.wait > WALKIN.patience || !walkinOpen(line))) leave(line, c, false); // tröttnade på att vänta
      k++;
    }
    // gång: benen och armarna pendlar, vid disken lyfter kunden handen
    const sw = c.moving ? Math.sin(c.ph) * 0.5 : 0;
    c.legs[0].rotation.x = sw; c.legs[1].rotation.x = -sw;
    c.arms[0].rotation.x = -sw * 0.8;
    c.arms[1].rotation.x = c.mode === 'front' && c.t > 0 ? -1.1 : c.bag.visible ? 0 : sw * 0.8;
    c.g.position.set(c.x, c.moving ? Math.abs(Math.sin(c.ph)) * 0.04 : 0, c.z);
  }
  for (const c of S.list) if (c.gone) scene.remove(c.g);
  S.list = S.list.filter((c) => !c.gone);
}

// För prompten vid säljbordet.
export const customersWaiting = (line) => (line.cust ? line.cust.list.filter((c) => c.mode !== 'out').length : 0);
