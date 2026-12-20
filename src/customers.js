// Kunder kommer in vid butiken, plockar påsar ur chipshyllan och betalar vid disken.
// Bättre kvalitet ger tätare kunder (walkinGap), och nattetid kommer färre (walkinRush). Kön är bara körtid (line.cust), inte sparad;
// köp och betalning går via act('walkinTake'/'walkinReturn') och kassan (act('work')) så att spelstatusen bara ändras i logic.js.
import { scene } from './engine.js';
import { buildCustomer } from './customerfx.js';
import { G, session } from './state.js';
import { CRATE_X, PLACE, WALKIN, SHOP } from './config.js';
import { shopPoint, shopYaw } from './shop-space.js';
import { act, walkinGap, walkinOpen, walkinCanBuy, walkinRush } from './logic.js';
import { updateRegister } from './shop.js';
import { toast } from './ui.js';

// Platser i förhållande till (CRATE_X, linjens z). Otto 2026-12-16: kunden går först till chipshyllan och plockar
// påsar, sedan till disken där spelaren tar betalt vid kassaapparaten. De äldre lokalerna använder lastporten.
const SHELF_AT = [SHOP.shelf.dx, SHOP.shelf.dz - SHOP.shelf.d / 2 - 0.3];
const PAY_AT = [SHOP.counter.dx + 0.15, SHOP.counter.dz - SHOP.counter.d / 2 - 0.3];
const SPOTS = [[-0.3, -0.75], [-0.35, -1.55], [-0.35, -2.35], [-0.35, -3.15], [-0.35, -3.95], [-0.35, -4.75]];
const SPAWN = [-0.35, -7.8], EXIT_X = -1.0;
// Framväggens kunddörr är frikopplad från lastporten. I större lokaler kan kön sakna ytterdörr.
const doorLane = () => PLACE.salesWall.laneX ?? PLACE.salesWall.doorX;
const exitLane = () => PLACE.salesWall.exitX ?? doorLane();
const streetEntry = (line) => line.i === 0 && !!(PLACE.salesWall || PLACE.loadingBay);
function spotsOf(line) {
  if (PLACE.salesWall) {
    return Array.from({ length: WALKIN.queue }, (_, n) => ({
      x: doorLane(), z: PLACE.d / 2 + 1.35 + 1.04 * n,
    }));
  }
  const wall = -PLACE.d / 2 + 0.5;
  return SPOTS.filter(([, dz]) => streetEntry(line) || line.z + dz > wall).slice(0, WALKIN.queue).map(p => world(line, p));
}
const state = (line) => line.cust || (line.cust = { list: [], next: 8 + Math.random() * 8 });
const world = (line, p) => ({ x: CRATE_X + p[0], z: line.z + p[1] });

const salePosition = (line, [dx, dz]) => {
  const [x, , z] = shopPoint(line, dx, 0, dz);
  return { x, z };
};
const entrance = (line) => PLACE.salesWall ? { x: doorLane(), z: PLACE.d / 2 + (PLACE.salesWall.pathDepth ?? 5.85) - 0.45 } : world(line, SPAWN);
// En båge in till hyllan och en egen väg ut. Håll hörnet vid dörrposten fritt.
const threshold = () => ({ x: PLACE.salesWall.doorX - PLACE.salesWall.doorHalf + 0.64, z: PLACE.d / 2 - 0.46 });
function follow(c, dt) {
  const [x, z] = c.path[0];
  if (walk(c, x, z, dt)) c.path.shift();
  return !c.path.length;
}

function spawn(line) {
  const sp = streetEntry(line) ? entrance(line) : spotsOf(line).at(-1);
  if (PLACE.salesWall && state(line).list.some(c => Math.hypot(c.x - sp.x, c.z - sp.z) < 0.98)) return;
  const f = buildCustomer();
  f.g.position.set(sp.x, 0, sp.z);
  if (!streetEntry(line)) f.g.scale.setScalar(0.01);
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
  if (PLACE.salesWall) {
    // Låt påsarna hänga lodrätt även när kunden sträcker fram armen.
    m.position.set(0, -0.32, -0.07 - (n > 1 ? 0.14 : 0));
    m.rotation.set(0, 0, 0);
    m.scale.setScalar(0.74);
  } else {
    m.position.set((n > 1 ? 0.05 : 0) * (n % 2 ? -1 : 1), -0.09, -0.13 - (n > 1 ? 0.08 : 0));
    m.rotation.set(0, n % 2 ? 0.3 : -0.3, 0);
  }
  hand.add(m);
}
function leave(line, c, bought) {
  if (!bought && c.bags.length) { act('walkinReturn', { line: line.i, bags: c.bags }); c.bags = []; } // ställer tillbaka påsarna
  if (line.payer === c) line.payer = null;
  c.mode = 'out'; c.ready = false;
  const end = entrance(line);
  if (PLACE.salesWall) {
    const x = exitLane(), hd = PLACE.d / 2;
    c.path = c.z < hd ? [[c.x, hd - 0.43], [x, hd + 0.65]] : [[x, c.z]];
    if (c.x < threshold().x) c.path = [[threshold().x, hd - 0.43], [PLACE.salesWall.x, hd + 0.64], [x, hd + 0.64]];
    c.path.push([x, end.z]);
  } else {
    const lane = world(line, [EXIT_X, 0]).x;
    c.path = streetEntry(line) ? [[lane, Math.max(c.z, world(line, [0, 0.1]).z)], [lane, end.z]] : [[c.x, c.z - 1]];
  }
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
  // Släpp nästa kund när föregående kund har lämnat hyllan.
  const crossing = PLACE.salesWall && S.list.some(c => (c.mode === 'pay' || c.mode === 'out') && c.x < threshold().x + 0.5);
  if (!picker && !crossing) { const h = S.list.find((c) => c.mode === 'in'); if (h && walkinOpen(line)) { h.mode = 'pick'; h.t = 0; h.idle = 0; } }

  let k = 0;
  for (const c of S.list) {
    c.ph += dt * (c.moving ? 9 : 0);
    if (!streetEntry(line) && c.mode !== 'out' && c.g.scale.x < c.s) c.g.scale.setScalar(Math.min(c.s, c.g.scale.x + dt * 2));
    c.reach = Math.max(0, c.reach - dt * 2.5);
    if (c.mode === 'out') {
      // Väj för den som just har lämnat kön, även när butiken stänger.
      const blocked = PLACE.salesWall && S.list.some(o => o !== c && o.mode === 'out' && o.z > c.z && o.z - c.z < 0.95 && Math.abs(o.x - c.x) < 0.9);
      if (blocked) c.moving = false;
      else follow(c, dt);
      if (!streetEntry(line)) c.g.scale.setScalar(Math.max(0.01, c.s * (c.path.length ? 1 : 0)));
      if (!c.path.length) c.gone = true;
    } else if (c.mode === 'in') {
      const sp = spots[Math.min(k, spots.length - 1)];
      const ahead = PLACE.salesWall && S.list.some(o => o !== c && o.z < c.z && Math.hypot(o.x - c.x, o.z - c.z) < 1.01 && o.mode !== 'out');
      if (ahead) c.moving = false;
      else if (walk(c, sp.x, sp.z, dt)) face(c, PLACE.salesWall ? 0 : Math.PI, dt); // kön vänd mot ingången
      c.wait += dt;
      if (c.wait > WALKIN.patience || !walkinOpen(line)) leave(line, c, false); // tröttnade på att vänta
      k++;
    } else if (c.mode === 'pick') { // plockar påsar ur chipshyllan
      const sp = salePosition(line, SHELF_AT), door = PLACE.salesWall && !c.entered ? threshold() : null;
      if (door) {
        c.path ??= [[door.x, PLACE.d / 2 + 0.88], [door.x, door.z]];
        c.entered = follow(c, dt);
      } else if (walk(c, sp.x, sp.z + (PLACE.salesWall ? 0.21 : 0), dt) && !c.done) {
        face(c, Math.PI + shopYaw(), dt);
        if (c.bags.length < c.want && walkinCanBuy(line)) {
          c.t += dt; c.idle = 0; c.reach = Math.min(1, c.t / WALKIN.take * 2);
          if (c.t >= WALKIN.take) { c.t = 0; const b = act('walkinTake', { line: line.i }); if (b) { c.bags.push(b); hold(c, b.m); } }
        } else c.idle += dt;
        if (c.bags.length >= c.want || (c.bags.length && c.idle > 3)) c.done = true;
        c.wait += dt;
        if (!c.bags.length && (c.wait > WALKIN.patience || !walkinOpen(line))) leave(line, c, false);
      }
    } else if (c.mode === 'pay') { // väntar vid disken på att spelaren slår in köpet
      const sp = salePosition(line, PAY_AT);
      if (PLACE.salesWall) sp.x += 0.24; // lämna plats för nästa kund vid svängen
      if (PLACE.salesWall && !c.payLane) c.payLane = walk(c, sp.x, threshold().z - 0.1, dt);
      else if (walk(c, sp.x, sp.z + (PLACE.salesWall ? 0.30 : 0), dt)) {
        face(c, Math.PI + shopYaw(), dt);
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
    const out = c.ready ? (PLACE.salesWall ? 0.44 : 0.75) : carry ? 0.25 : 0; // positiv vinkel = armen framåt
    c.arms[0].rotation.x = Math.max(out * (c.bags.length > 1 ? 1 : 0.3), carry ? 0.15 : sw * 0.8);
    c.arms[1].rotation.x = c.mode === 'pick' && c.reach > 0 ? 0.2 + Math.sin(Math.min(1, c.reach) * Math.PI) * (PLACE.salesWall && carry ? 0.19 : 1.2) : carry ? out || 0.15 : -sw * 0.8;
    if (PLACE.salesWall) for (const arm of c.arms) arm.hand.rotation.x = -arm.rotation.x;
    const tilt = c.mode === 'pick' && !c.moving ? -.15 : c.ready ? -.07 : sw*.09;
    c.head.rotation.x += (tilt-c.head.rotation.x) * Math.min(1,dt*9);
    c.g.position.set(c.x, c.moving ? Math.abs(Math.sin(c.ph)) * 0.04 : 0, c.z);
  }
  for (const c of S.list) if (c.gone) scene.remove(c.g);
  S.list = S.list.filter((c) => !c.gone);
}

// För prompten vid säljdisken.
export const customersWaiting = (line) => (line.cust ? line.cust.list.filter((c) => c.mode !== 'out').length : 0);
