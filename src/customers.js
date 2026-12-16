// Kunder vid skjulet (Otto 2026-12-15, lanthandel 2026-12-16): folk kommer in genom lastporten, plockar påsar ur chipshyllan och betalar vid disken.
// påsar direkt. Bättre kvalitet ger tätare kunder (walkinGap), och nattetid kommer färre (walkinRush). Kön är bara körtid (line.cust), inte sparad;
// köp och betalning går via act('walkinTake'/'walkinReturn') och kassan (act('work')) så att spelstatusen bara ändras i logic.js.
import * as THREE from 'three';
import { scene, M, box, mesh } from './engine.js';
import { G, session } from './state.js';
import { CRATE_X, PLACE, WALKIN, SHOP } from './config.js';
import { act, walkinGap, walkinOpen, walkinCanBuy, walkinRush } from './logic.js';
import { updateRegister } from './shop.js';
import { toast } from './ui.js';

// Platser i förhållande till (CRATE_X, linjens z). Otto 2026-12-16: kunden går först till chipshyllan och plockar
// påsar, sedan till disken där spelaren tar betalt vid kassaapparaten. Kön står i gången från lastporten.
const SHELF_AT = [SHOP.shelf.dx, SHOP.shelf.dz - SHOP.shelf.d / 2 - 0.3];
const PAY_AT = [SHOP.counter.dx + 0.15, SHOP.counter.dz - SHOP.counter.d / 2 - 0.3];
const SPOTS = [[-0.3, -0.75], [-0.35, -1.55], [-0.35, -2.35], [-0.35, -3.15], [-0.35, -3.95], [-0.35, -4.75]];
const SPAWN = [-0.35, -7.8], EXIT_X = -1.0;
// I skjulet går lastporten rakt bakom disken. I andra lokaler dyker kunderna upp och försvinner i kön.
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
  // armen har axeln i origo och handen längst ned, där påsarna hänger (hand)
  const arm = (x) => { const a = box(0.15, 0.66, 0.17, shirt, x, 1.45, 0, g); a.geometry.translate(0, -0.31, 0); a.hand = new THREE.Group(); a.hand.position.y = -0.66; a.add(a.hand); box(0.12, 0.1, 0.12, skin, 0, -0.02, 0, a.hand); return a; };
  const legs = [leg(-0.12), leg(0.12)];
  box(0.52, 0.66, 0.3, shirt, 0, 1.13, 0, g);
  const arms = [arm(-0.34), arm(0.34)];
  mesh(new THREE.SphereGeometry(0.19, 12, 9), skin, 0, 1.68, 0, g);
  for (const x of [-0.07, 0.07]) box(0.035, 0.035, 0.02, M(0x1a1a1a), x, 1.7, -0.18, g); // ögon
  mesh(new THREE.SphereGeometry(0.2, 12, 7, 0, 6.283, 0, 1.3), M(pick(HAIR), { roughness: 0.9 }), 0, 1.71, 0.02, g);
  g.scale.setScalar(0.94 + Math.random() * 0.12);
  return { g, legs, arms, s: g.scale.x };
}

const state = (line) => line.cust || (line.cust = { list: [], next: 8 + Math.random() * 8 });
const world = (line, p) => ({ x: CRATE_X + p[0], z: line.z + p[1] });

function spawn(line) {
  const f = figure(), sp = world(line, viaBay(line) ? SPAWN : spotsOf(line).slice(-1)[0]);
  f.g.position.set(sp.x, 0, sp.z);
  if (!viaBay(line)) f.g.scale.setScalar(0.01);
  scene.add(f.g);
  const want = WALKIN.want[0] + Math.floor(Math.random() * (WALKIN.want[1] - WALKIN.want[0] + 1));
  state(line).list.push({ ...f, x: sp.x, z: sp.z, mode: 'in', want, bags: [], wait: 0, t: 0, idle: 0, pw: 0, reach: 0, ph: Math.random() * 6, path: null });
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
// Påsen kunden tog hänger i handen: 1:a och 3:e i höger hand, 2:a i vänster.
function hold(c, m) {
  const n = c.bags.length - 1, hand = c.arms[n % 2 ? 0 : 1].hand;
  m.position.set((n > 1 ? 0.05 : 0) * (n % 2 ? -1 : 1), -0.43, -0.07 - (n > 1 ? 0.06 : 0));
  m.rotation.set(0, n % 2 ? 0.3 : -0.3, 0);
  hand.add(m);
}
function leave(line, c, bought) {
  if (!bought && c.bags.length) { act('walkinReturn', { line: line.i, bags: c.bags }); c.bags = []; } // ställer tillbaka påsarna
  if (line.payer === c) line.payer = null;
  c.mode = 'out'; c.ready = false;
  const lane = world(line, [EXIT_X, 0]).x, end = world(line, SPAWN).z;
  c.path = viaBay(line) ? [[lane, Math.max(c.z, world(line, [0, 0.1]).z)], [lane, end]] : [[c.x, c.z - 1]];
}

export function updateCustomers(line, dt) {
  updateRegister(line, dt);
  const S = state(line);
  const spots = spotsOf(line), queued = S.list.filter((c) => c.mode === 'in').length;
  if (session.started && walkinOpen(line) && (line.crate.length || G.sold > 0)) {
    S.next -= dt * walkinRush(); // färre kunder på natten (nedräkningen går långsammare)
    if (S.next <= 0) {
      S.next = walkinGap(line) * (0.6 + Math.random() * 0.8);
      if (queued < spots.length) spawn(line);
    }
  }
  // en i taget vid hyllan och en i taget vid disken: den som plockat klart går till disken när den är ledig
  let picker = S.list.find((c) => c.mode === 'pick');
  if (picker && picker.done && !S.list.some((c) => c.mode === 'pay')) { picker.mode = 'pay'; picker.pw = 0; picker = null; }
  if (!picker) { const h = S.list.find((c) => c.mode === 'in'); if (h && walkinOpen(line)) { h.mode = 'pick'; h.t = 0; h.idle = 0; } }

  let k = 0;
  for (const c of S.list) {
    c.ph += dt * (c.moving ? 9 : 0);
    if (!viaBay(line) && c.mode !== 'out' && c.g.scale.x < c.s) c.g.scale.setScalar(Math.min(c.s, c.g.scale.x + dt * 2));
    c.reach = Math.max(0, c.reach - dt * 2.5);
    if (c.mode === 'out') {
      const [tx, tz] = c.path[0];
      if (walk(c, tx, tz, dt)) c.path.shift();
      if (!viaBay(line)) c.g.scale.setScalar(Math.max(0.01, c.s * (c.path.length ? 1 : 0)));
      if (!c.path.length) c.gone = true;
    } else if (c.mode === 'in') {
      const sp = world(line, spots[Math.min(k, spots.length - 1)]);
      if (walk(c, sp.x, sp.z, dt)) face(c, Math.PI, dt); // mot disken
      c.wait += dt;
      if (c.wait > WALKIN.patience || !walkinOpen(line)) leave(line, c, false); // tröttnade på att vänta
      k++;
    } else if (c.mode === 'pick') { // plockar påsar ur chipshyllan
      const sp = world(line, SHELF_AT);
      if (walk(c, sp.x, sp.z, dt) && !c.done) {
        face(c, Math.PI, dt);
        if (c.bags.length < c.want && walkinCanBuy(line)) {
          c.t += dt; c.idle = 0; c.reach = Math.min(1, c.t / WALKIN.take * 2);
          if (c.t >= WALKIN.take) { c.t = 0; const b = act('walkinTake', { line: line.i }); if (b) { c.bags.push(b); hold(c, b.m); } }
        } else c.idle += dt;
        if (c.bags.length >= c.want || (c.bags.length && c.idle > 3)) c.done = true;
        c.wait += dt;
        if (!c.bags.length && (c.wait > WALKIN.patience || !walkinOpen(line))) leave(line, c, false);
      }
    } else if (c.mode === 'pay') { // väntar vid disken på att spelaren slår in köpet
      const sp = world(line, PAY_AT), there = walk(c, sp.x, sp.z, dt);
      if (there) {
        face(c, Math.PI, dt);
        if (!c.ready) {
          c.ready = true; line.payer = c;
          if (session.target !== line.st[6]) toast(`A customer is waiting at the register with ${c.bags.length} bag${c.bags.length > 1 ? 's' : ''}`);
        }
        c.pw += dt;
        if (c.paid) leave(line, c, true);
        else if (c.pw > WALKIN.payPatience) { leave(line, c, false); toast('A customer got tired of waiting at the register, put the bags back and left'); }
      }
    }
    // gång: benen och armarna pendlar. Vid hyllan sträcker kunden fram handen, vid disken håller den fram påsarna.
    const sw = c.moving ? Math.sin(c.ph) * 0.5 : 0, carry = c.bags.length > 0;
    c.legs[0].rotation.x = sw; c.legs[1].rotation.x = -sw;
    const out = c.ready ? 0.75 : carry ? 0.25 : 0; // positiv vinkel = armen framåt
    c.arms[0].rotation.x = Math.max(out * (c.bags.length > 1 ? 1 : 0.3), carry ? 0.15 : sw * 0.8);
    c.arms[1].rotation.x = c.mode === 'pick' && c.reach > 0 ? 0.2 + Math.sin(Math.min(1, c.reach) * Math.PI) * 1.2 : carry ? out || 0.15 : -sw * 0.8;
    c.g.position.set(c.x, c.moving ? Math.abs(Math.sin(c.ph)) * 0.04 : 0, c.z);
  }
  for (const c of S.list) if (c.gone) scene.remove(c.g);
  S.list = S.list.filter((c) => !c.gone);
}

// För prompten vid säljdisken.
export const customersWaiting = (line) => (line.cust ? line.cust.list.filter((c) => c.mode !== 'out').length : 0);
