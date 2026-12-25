// Kunder kommer in vid butiken, plockar påsar ur chipshyllan och betalar vid disken.
// Bättre kvalitet ger tätare kunder (walkinGap), och nattetid kommer färre (walkinRush). Kön är bara körtid (line.cust), inte sparad;
// köp och betalning går via act('walkinTake'/'walkinReturn') och kassan (act('work')) så att spelstatusen bara ändras i logic.js.
import { Group } from 'three';
import { scene } from './engine.js';
import { buildCustomer, validCustomerAppearance, STRANGER_APPEARANCE } from './customerfx.js';
import { rumourCandidate, rumourEligible, strangerWait } from './rumour-rules.js';
import { G, session } from './state.js';
import { CRATE_X, PLACE, WALKIN, SHOP } from './config.js';
import { shopPoint, shopYaw } from './shop-space.js';
import { act, walkinGap, walkinOpen, walkinCanBuy, walkinRush } from './logic.js';
import { updateRegister, showSale } from './shop.js';
import { setStage } from './items.js';
import { recipeById } from './recipes.js';
import { toast } from './ui.js';
import { furnitureCustomPosition } from './furniture.js';
import { customerPath, customerSegmentClear, displayCustomerPoint, shopThreshold } from './shop-customer-path.js';
import { YARD } from './yard.js';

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
const entrance = (line) => PLACE.salesWall ? { x: doorLane(), z: YARD?.customerZ ?? (PLACE.d / 2 + (PLACE.salesWall.pathDepth ?? 5.85) - 0.45) } : world(line, SPAWN);
// En båge in till hyllan och en egen väg ut. Håll hörnet vid dörrposten fritt.
const threshold=shopThreshold;
function follow(c, dt) {
  const [x, z] = c.path[0];
  if (walk(c, x, z, dt)) c.path.shift();
  return !c.path.length;
}

function walkCustomerRoute(c,to,dt){
  const key=to.x+':'+to.z;
  if(c.routeKey!==key){c.route=null;c.routeKey=key;c.routeDelay=0;}
  if(c.route?.length) {
    const [x,z]=c.route[0];
    if(!customerSegmentClear(c,{x,z}))c.route=null;
  }
  if(!c.route) {
    c.routeDelay=(c.routeDelay||0)-dt;
    if(c.routeDelay>0){c.moving=false;return false;}
    c.route=customerPath(c,to); c.routeDelay=.40;
    if(!c.route){c.moving=false;return false;}
  }
  if(c.route.length){
    const [x,z]=c.route[0];
    if(walk(c,x,z,dt))c.route.shift();
  }
  return !c.route.length;
}

const visualEpoch=Date.now().toString(36);
let nextCustomerId=0;
function spawn(line) {
  const sp = streetEntry(line) ? entrance(line) : spotsOf(line).at(-1);
  if (PLACE.salesWall && state(line).list.some(c => Math.hypot(c.x - sp.x, c.z - sp.z) < 0.98)) return;
  const mystery=rumourEligible(G)&&rumourCandidate(G,Math.random());
  const f = buildCustomer(mystery?STRANGER_APPEARANCE:undefined);
  f.g.position.set(sp.x, 0, sp.z);
  if (!streetEntry(line)) f.g.scale.setScalar(0.01);
  scene.add(f.g);
  const want = WALKIN.want[0] + Math.floor(Math.random() * (WALKIN.want[1] - WALKIN.want[0] + 1));
  state(line).list.push({ ...f, mystery, id:visualEpoch+'-'+(++nextCustomerId), x: sp.x, z: sp.z, mode: 'in', want, bags: [], wait: 0, t: 0, idle: 0, pw: 0, reach: 0, ph: Math.random() * 6, path: null });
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
  if (line.payer === c) { line.payer = null; line.st[6].prog=0; }
  c.mode = 'out'; c.ready = false;
  c.customExit=!!(PLACE.salesWall&&c.customShelf&&!bought&&c.z<PLACE.d/2-.3);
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
    if (c.mode === 'out' && c.customExit) {
      if(walkCustomerRoute(c,threshold(),dt)){
        c.customExit=false;c.path=[[exitLane(),PLACE.d/2+.65],[exitLane(),entrance(line).z]];
      }
    } else if (c.mode === 'out') {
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
      const custom=!!furnitureCustomPosition(line.shopDisplay);
      if(!c.done)c.customShelf=custom;
      const sp=custom?displayCustomerPoint(line.shopDisplay):salePosition(line,SHELF_AT);
      const door=PLACE.salesWall&&!c.entered?threshold():null;
      if (door) {
        c.path ??= [...(YARD&&c.z>PLACE.d/2+1.65?[[doorLane(),PLACE.d/2+1.65]]:[]),[door.x, PLACE.d / 2 + 0.88], [door.x, door.z]];
        c.entered = follow(c, dt);
      } else {
        const reached=!line.shopDisplay.carried && (custom?walkCustomerRoute(c,sp,dt):walk(c,sp.x,sp.z+(PLACE.salesWall ? .21 : 0),dt));
        if(!reached && custom && !c.done){
          c.wait+=dt;
          if(c.wait>WALKIN.patience||!walkinOpen(line))leave(line,c,false);
        }
        if(reached&&!c.done){
          face(c,Math.PI+line.shopDisplay.yaw,dt);
          if (c.bags.length < c.want && walkinCanBuy(line)) {
            c.t += dt; c.idle = 0; c.reach = Math.min(1, c.t / WALKIN.take * 2);
            if (c.t >= WALKIN.take) { c.t = 0; const b = act('walkinTake', { line: line.i }); if (b) { c.bags.push(b); hold(c, b.m); } }
          } else c.idle += dt;
          if (c.bags.length >= c.want || (c.bags.length && c.idle > 3)) c.done = true;
          c.wait += dt;
          if (!c.bags.length && (c.wait > WALKIN.patience || !walkinOpen(line))) leave(line, c, false);
        }
      }
    } else if (c.mode === 'pay') { // väntar vid disken på att spelaren slår in köpet
      const sp = salePosition(line, PAY_AT);
      if (PLACE.salesWall) sp.x += 0.24; // lämna plats för nästa kund vid svängen
      const z=sp.z+(PLACE.salesWall ? .30 : 0);
      if (PLACE.salesWall && !c.customShelf && !c.payLane) c.payLane = walk(c, sp.x, threshold().z-.1,dt);
      else if (c.customShelf?walkCustomerRoute(c,{x:sp.x,z},dt):walk(c,sp.x,z,dt)) {
        face(c, Math.PI + shopYaw(), dt);
        if (!c.ready) {
          c.ready = true; line.payer = c; line.st[6].prog=0;
          if (session.target !== line.st[6]) toast(`A customer is waiting at the register with ${c.bags.length} bag${c.bags.length > 1 ? 's' : ''}`);
        }
        c.pw += dt;
        if (c.paid) { if(!strangerWait(G,c))leave(line,c,true); }
        else if (c.pw > WALKIN.payPatience) { leave(line, c, false); toast('A customer got tired of waiting at the register, put the bags back and left'); }
      } else if(c.customShelf && (c.pw+=dt)>WALKIN.payPatience)leave(line,c,false);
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
export const customersWaiting = (line) => (line.cust?.list || [...(line.customerReplicas?.values() || [])]).filter(c=>c.mode!=='out').length;

// Replikera enbart utseende och kassan. Gästens kopior äger inga varor och kan inte sälja.
const rounded = n => Math.round(n*1000)/1000;
const joints = c => [c.legs[0],c.legs[1],c.arms[0],c.arms[1],c.arms[0].hand,c.arms[1].hand,c.head];
export function snapshotShopCustomers(line, quote) {
  return {
    list:(line.cust?.list || []).map(c=>({
      id:c.id, look:c.appearance, mode:c.mode,
      pose:[...c.g.position.toArray(),c.g.rotation.y,c.g.scale.x,...joints(c).map(j=>j.rotation.x)].map(rounded),
      bags:c.bags.map(({c:b})=>{
        const rid=typeof b.rid==='string'?b.rid:'classic';
        return [rid,Number.isInteger(b.fl)?b.fl:(recipeById(rid)?.flavor ?? 0)];
      }),
    })),
    register: {
      progress:line.payer?.ready&&!line.payer?.paid ? rounded(line.st[6].prog||0) : 0,
      time:Math.min(3,rounded(line.reg?.t ?? 3)),
      amount:line.reg?.saleValue ?? null, sale:line.reg?.saleId || 0, quote,
    },
  };
}

const modes = new Set(['in','pick','pay','out']);
const validVisual = a => typeof a?.id==='string' && /^[a-z0-9]{1,14}-[0-9]{1,12}$/.test(a.id)
  && validCustomerAppearance(a.look) && modes.has(a.mode) && Array.isArray(a.pose) && a.pose.length===12
  && a.pose.every(v=>Number.isFinite(v)&&Math.abs(v)<1000) && a.pose[4]>0 && a.pose[4]<1.2
  && Array.isArray(a.bags) && a.bags.length<=WALKIN.want[1] && a.bags.every(b=>Array.isArray(b)&&b.length===2
    && typeof b[0]==='string'&&b[0].length<=120&&Number.isInteger(b[1])&&b[1]>=0&&b[1]<64);
const visualLimit=WALKIN.queue+12;
function updateReplicaPose(c,k) {
  const [x,y,z,yaw,scale,...limbs]=c.target;
  const {g}=c;
  g.position.set(g.position.x+(x-g.position.x)*k,g.position.y+(y-g.position.y)*k,g.position.z+(z-g.position.z)*k);
  const a=yaw-g.rotation.y;g.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*k;
  g.scale.setScalar(g.scale.x+(scale-g.scale.x)*k);
  c.joints.forEach((j,i)=>{j.rotation.x+=(limbs[i]-j.rotation.x)*k;});
}
function replicaBags(c, records) {
  const signature=JSON.stringify(records);
  if(signature===c.bagSig)return;
  c.bagSig=signature;
  for (const {m} of c.bags) m.parent?.remove(m);
  c.bags=[];
  for(const [rid,flavor] of records) {
    const it={g:new Group(),r:recipeById(rid),fl:flavor};
    setStage(it,5);c.bags.push({m:it.g}); hold(c,it.g);
  }
}
export function applyShopCustomerSnapshot(line, packet) {
  const replicas=line.customerReplicas ||= new Map();
  const ids=new Set();
  for(const a of Array.isArray(packet?.list) ? packet.list.slice(0,visualLimit) : []) {
    if(!validVisual(a)||ids.has(a.id))continue;
    ids.add(a.id);
    let c=replicas.get(a.id);
    const look=JSON.stringify(a.look);
    if(c&&c.look!==look) {scene.remove(c.g);replicas.delete(a.id);c=null;}
    if(!c) {
      c={...buildCustomer(a.look),look,bags:[],target:a.pose};
      c.joints=joints(c);
      c.g.userData.customerId=a.id;
      replicas.set(a.id,c);scene.add(c.g);updateReplicaPose(c,1);
    }
    c.target=a.pose;c.mode=a.mode;
    replicaBags(c,a.bags);
  }
  for(const [id,c] of replicas)if(!ids.has(id)){scene.remove(c.g);replicas.delete(id);}
  const r=packet?.register;
  if(line.payer&&Number.isSafeInteger(r?.quote)&&r.quote>=0)line.payer.coopQuote=r.quote;
  const progress=Number.isFinite(r?.progress) ? Math.min(1,Math.max(0,r.progress)) : 0;
  line.customerRegisterProgress=progress;
  if (!progress) line.st[6].prog=0;
  if (line.reg&&Number.isFinite(r?.time)&&r.time>=0&&r.time<=3) {
    const newSale=Number.isSafeInteger(r.sale)&&r.sale>=0&&r.sale!==line.reg.saleId;
    if (newSale) line.reg.saleId=r.sale;
    if(newSale||r.time<line.reg.t)line.reg.t=r.time;
    line.customerRegisterTime=r.time;
    if(Number.isFinite(r.amount)&&r.amount>=0&&(newSale||r.amount!==line.reg.saleValue)){
      line.reg.saleValue=r.amount;showSale(line,r.amount);
    }
  }
}
export function renderShopCustomerReplicas(line,dt) {
  const ease=1-Math.exp(-dt*17);
  for(const c of line.customerReplicas?.values()||[])updateReplicaPose(c,ease);
  const target=line.customerRegisterProgress||0,s=line.st[6];
  if(s)s.prog=target?Math.min(target,s.prog+(target-s.prog)*ease):0;
  if(line.reg&&Number.isFinite(line.customerRegisterTime)) {
    // Kom bara ikapp värdens senaste bild; animera inte vidare om värdens klocka stannar.
    const delta=Math.max(0,line.customerRegisterTime-line.reg.t);
    updateRegister(line,Math.min(delta,dt*2));
  }
}
