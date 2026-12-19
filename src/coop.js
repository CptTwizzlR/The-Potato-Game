// Prototyp: två vänner och ett delat startskjul. Värdens tick avgör alla spelhandlingar.
import * as THREE from 'three';
import { scene, box, M, mat, cyl } from './engine.js';
import { PLACE, ROOM_LEFT, ROOM_RIGHT } from './config.js';
import { coopRole, coopAvailable, coopLink, inviteRoom, soloLink } from './coop-config.js';
import { connectRoom } from './coop-transport.js';
import { G, session } from './state.js';
import { P } from './player.js';
import { keys } from './input.js';
import { lines } from './world.js';
import { storeTargets } from './storage.js';
import { collide } from './collision.js';
import { act, loose, coopSnapshot, coopItemId, aimedWork, aimedBench, itemRec, itemFrom, clearCoopItem } from './logic.js';
import { toast } from './ui.js';

const randomHex = (size) => Array.from(crypto.getRandomValues(new Uint8Array(size)), n => n.toString(16).padStart(2, '0')).join('');
const actorActions = new Set(['q', 'crank', 'work', 'step', 'service', 'stopShakerRefill', 'pack', 'packStep']);
const guestHeld = new Set(['work']);
const guestPress = new Set(['q', 'crank', 'step', 'packStep']);
const hostWorld = new Set(['deliver', 'newDay', 'autoBuy', 'wholesale', 'exportTick', 'walkinTake', 'walkinReturn', 'news', 'researchDone']);
const finite = (n, lim) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= lim;
const closeTo = (p, s, d) => Math.hypot(p.x - s.sx, p.z - s.sz) <= d;
const parts = new Set(['in', 'out', 'queue', 'work', 'cutter', 'spiceDial', 'drain', 'rack', 'cooker', 'shaker', 'load', 'lid', 'stock', 'carton']);
function partOf(x) { return parts.has(x) ? x : null; }

let channel, player, peer = null, connected = false, begun = false, room, status, begin;
const HEARTBEAT_MS = 1800, STALE_MS = 8500, GRACE_MS = 75000, HELD_MS = 575, QUEUED_MS = 300;
let seenAt = 0, snapshotAt = 0, sendAt = 0, poseAt = 0, revision = 0, rxRevision = 0, seq = 0;
let rxSeq = { pose: 0, input: 0, heartbeat: 0 };
let epoch = 0, peerEpoch = -1, peerPaused = false, left = false, closing = false, hadConnection = false;
let lastHealthAt = 0, lastGuestActive = false;
const receiving = () => performance.now() - seenAt < STALE_MS;
export const coopCanSimulate = () => !coopRole || (coopRole === 'host' && connected && !document.hidden && !closing);
function clearIntent() {
  posing = null; edge.length = 0;
  wantsWork = null; sentWork = ''; hostClaim = null;
}
function clearControls() {
  for (const k in keys) keys[k] = false;
  session.inventoryTransfer = null;
  clearIntent();
}
function resetStream() { epoch++; clearControls(); poseAt = 0; sendAt = 0; }
function guestActive() {
  return begun && connected && peer && !left && !peerPaused && !document.hidden && receiving()
    && performance.now() - snapshotAt < STALE_MS;
}
let lastInputAt = 0, posing, wantsWork, sentWork = '', remoteAct = false, hostClaim = null, lastNotice = 0;
const guestCarry = [], edge = [];
let ghost, ghostPos, ghostCarry = null, ghostPhase = 0, ghostArms, ghostLegs, ghostItem, ghostSig = '';
function drawGhostItem(g) {
  const item = ghostCarry;
  const sig = item ? JSON.stringify([item.id, item.st, item.fl, item.rid, item.sh, item.seed, item.rgb, item.c]) : '';
  if (sig === ghostSig) return;
  ghostSig = sig;
  clearCoopItem(ghostItem);
  ghostItem = item ? itemFrom(item) : null;
  if (ghostItem) {
    g.add(ghostItem.g);
    ghostItem.g.position.set(0, 0.99, -0.40);
    ghostItem.g.rotation.set(0, 0, 0);
  }
}
function announce(text) { if (status && status.textContent !== text) status.textContent = text; }
function send(kind, props = {}) {
  if (connected) return channel?.send({ v: 1, kind, from: player, e: epoch, ...props });
}
function snapshot(kind = 'state') {
  if (!peer || left || !connected || document.hidden) return;
  sendAt = performance.now();
  send(kind, { to: peer, n: ++revision, p: pose(), snapshot: coopSnapshot(guestCarry) });
}
function setHealth() {
  if (closing) return;
  if (left) return announce(coopRole === 'host' ? 'Your guest left. This room will not replace players.' : 'The host left. This factory is paused.');
  if (!connected) return;
  if (!peer) return;
  if (peerPaused && receiving()) return announce(coopRole === 'host' ? 'Co-op · guest tab paused' : 'The host tab is paused. Return to it to continue.');
  if (!receiving() || (coopRole === 'guest' && performance.now() - snapshotAt >= STALE_MS)) {
    const expired = performance.now() - seenAt >= GRACE_MS;
    if (coopRole === 'host') return announce(expired ? 'Co-op · guest not responding' : 'Co-op · waiting for your guest to reconnect');
    return announce(expired ? 'Host not responding. This factory is paused.' : 'Waiting for the host to reconnect. Factory paused.');
  }
  announce(coopRole === 'host' ? 'Co-op · 2/2 players connected' : 'Co-op · connected to host');
}
function heartbeat() {
  if (closing || !connected || left) return;
  if (!peer) {
    if (coopRole === 'guest') send('hello');
  } else {
    send('heartbeat', { to: peer, n: ++seq, paused: document.hidden });
    setHealth();
  }
}
function peerLifecycle(m) {
  if (!Number.isSafeInteger(m.e) || m.e < peerEpoch) return false;
  if (m.e > peerEpoch) { peerEpoch = m.e; clearControls(); }
  return true;
}

function makeGhost() {
  const g = new THREE.Group(), suit = M(coopRole === 'host' ? 0x5ca785 : 0x506fa8), skin = M(0xd99e72);
  box(0.54, 0.63, 0.33, suit, 0, 1.15, 0, g);
  box(0.55, 0.11, 0.35, mat.yel, 0, 1.22, 0, g);
  cyl(0.18, 0.18, 0.32, skin, 0, 1.62, 0, g);
  cyl(0.23, 0.23, 0.14, mat.yel, 0, 1.83, 0, g);
  cyl(0.28, 0.28, 0.04, mat.yel, 0, 1.76, 0, g);
  ghostLegs = [-0.13, 0.13].map(x => { const p = box(0.2, 0.72, 0.23, mat.dark, x, 0.76, 0, g); p.geometry.translate(0, -0.36, 0); return p; });
  ghostArms = [-0.35, 0.35].map(x => { const p = box(0.16, 0.65, 0.19, suit, x, 1.4, 0, g); p.geometry.translate(0, -0.28, 0); return p; });
  scene.add(g); g.visible = false; return g;
}
function drawGhost(dt) {
  if (!ghostPos || !peer || !receiving() || left) { if (ghost) ghost.visible = false; return; }
  ghost ??= makeGhost();
  const g = ghost, t = 1 - Math.exp(-dt * 15);
  const oldX = g.position.x, oldZ = g.position.z;
  if (!g.visible) g.position.set(ghostPos.x, ghostPos.jy, ghostPos.z);
  g.position.x += (ghostPos.x - g.position.x) * t;
  g.position.y += (ghostPos.jy - g.position.y) * t;
  g.position.z += (ghostPos.z - g.position.z) * t;
  g.rotation.y += Math.atan2(Math.sin(ghostPos.yaw - g.rotation.y), Math.cos(ghostPos.yaw - g.rotation.y)) * t;
  const stride = Math.hypot(g.position.x - oldX, g.position.z - oldZ);
  ghostPhase += stride * 10;
  const sw = Math.sin(ghostPhase) * Math.min(0.58, stride * 16);
  ghostLegs[0].rotation.x = sw; ghostLegs[1].rotation.x = -sw;
  ghostArms[0].rotation.x = ghostCarry ? 0.9 : -sw;
  ghostArms[1].rotation.x = ghostCarry ? 0.9 : sw;
  drawGhostItem(g); g.visible = true;
}

function safePose(p) {
  if (!p || !finite(p.x, 100) || !finite(p.z, 100) || !finite(p.yaw, 100000) || !finite(p.jy, 3)) return null;
  if (p.x < ROOM_LEFT - 0.5 || p.x > ROOM_RIGHT + 0.5 || Math.abs(p.z) > PLACE.d / 2 + 0.5) return null;
  const point = { x: p.x, z: p.z, yaw: p.yaw, jy: Math.max(0, Math.min(2, p.jy)) };
  collide(point, 0.4); return point;
}
function pose() { return { x: P.x, z: P.z, yaw: P.yaw, jy: P.jy }; }
function stationRef(s, line) {
  if (s?.store) return 'store-' + storeTargets().findIndex(x => x === s);
  if (s?.pack || line === lines[0]) return 'pack';
  if (s?.bagShelf) return 'shelf';
  return s?.line === lines[0] && Number.isInteger(s.k) ? s.k : null;
}
function resolve(ref) {
  if (Number.isInteger(ref)) return lines[0].st[ref];
  if (ref === 'pack') return lines[0].pack;
  if (ref === 'shelf') return lines[0].bagShelf;
  if (typeof ref === 'string' && /^store-[0-9]$/.test(ref)) return storeTargets()[+ref.at(-1)];
}
function canReach(p, s) {
  if (!s) return false;
  if (s.store) return Math.hypot(Math.max(0, Math.abs(p.x - s.x) - s.w / 2), p.z - s.sz) <= 1.45;
  // Definierade siktpunkter används i klienten; värden avvisar handlingar från andra sidan rummet.
  return closeTo(p, s, 2.45) || Math.hypot(p.x - s.x, p.z - s.z) < 2.45;
}
function toWire(type, a) {
  return { type, ref: stationRef(a.s, a.line), part: partOf(a.slicePart ?? session.sliceAim),
    look: a.look ? coopItemId(a.look) : null, d: a.d === -1 ? -1 : 1 };
}
function asGuest(p, f) {
  const previous = { pid: session.pid, carry: session.carry, pose: pose() };
  const stamp = P.stamp;
  session.pid = 'p2'; session.carry = guestCarry; Object.assign(P, p); remoteAct = true;
  session.coopToast = (t) => {
    const now = performance.now();
    if (now - lastNotice >= 420) { lastNotice = now; send('notice', { to: peer, message: t.slice(0, 270) }); }
  };
  try { return f(); }
  finally {
    // Renderloopen placerar bara den lokala spelarens egna varor.
    // Låt aldrig gästens bärda scenobjekt ligga kvar synligt i sin förra position.
    for (const it of guestCarry) it.g.visible = false;
    remoteAct = false; session.coopToast = null; session.pid = previous.pid; session.carry = previous.carry;
    Object.assign(P, previous.pose, { stamp });
  }
}
function guestAction(a, p, dt, now) {
  const s = resolve(a.ref), type = a.type;
  if (a.ref !== null && !canReach(p, s)) return;
  if (type === 'q') {
    // Samma potatis kan ha tagits av värden i ramen innan. Aldrig fall tillbaka till ett annat föremål.
    const look = a.look == null ? null : loose.find(it => coopItemId(it) === a.look);
    if (a.look != null && (!look || Math.hypot(p.x - look.g.position.x, p.z - look.g.position.z) > 2.6)) return;
    asGuest(p, () => act('q', { s, slicePart: partOf(a.part), look }));
  } else if (type === 'work' && s && !s.store && !s.pack && !s.bagShelf && (!aimedBench(s) || aimedWork(partOf(a.part)))) {
    if (hostClaim !== s) asGuest(p, () => act('work', { s, dt }));
  } else if (type === 'crank' && s?.d && hostClaim !== s) {
    asGuest(p, () => act('crank', { s, now: now / 1000 }));
  } else if (type === 'step' && s?.k === 4) {
    asGuest(p, () => act('step', { s, d: a.d === -1 ? -1 : 1 }));
  } else if (type === 'packStep' && s?.pack) {
    asGuest(p, () => act('packStep', { line: s.line }));
  }
}
function dispatch(type, a) {
  if (!begun) return false;
  if (type === 'coopSync') return coopRole === 'guest';
  if (document.hidden || !connected || closing) return false;
  if (remoteAct) return actorActions.has(type);
  if (coopRole === 'host') {
    if (type === 'work') hostClaim = a.s;
    if (actorActions.has(type) || hostWorld.has(type)) return true;
    if (type === 'buyPotatoes' || type === 'pickParcels') return true;
    return false;
  }
  if (!guestActive()) return false;
  if (guestHeld.has(type)) wantsWork = toWire(type, a);
  else if (guestPress.has(type)) {
    if (a.look?.jar || a.s?.spiceRack) { toast('In this preview the host handles spice refills.'); return false; }
    send('input', { to: peer, n: ++seq, h: peerEpoch, p: pose(), a: toWire(type, a) });
  }
  return false;
}
function receive(m) {
  if (!m || m.v !== 1 || typeof m.from !== 'string' || !/^[a-f0-9]{32}$/.test(m.from) || m.from === player || closing) return;
  const now = performance.now();
  if (coopRole === 'host' && m.kind === 'hello') {
    if (peer && (left || peer !== m.from)) { send('full', { to: m.from }); return; }
    if (!peer) { peer = m.from; rxSeq = { pose: 0, input: 0, heartbeat: 0 }; }
    if (!peerLifecycle(m)) return;
    seenAt = now;
    // En osynlig värd kan bekräfta rummet men varken spela vidare eller väcka gästen.
    send('accept', { to: peer, paused: document.hidden });
    snapshot();
    return;
  }
  if (m.to !== player || (peer && m.from !== peer)) return;
  if (!peer && coopRole === 'guest') {
    if (m.kind === 'full') { announce('This room already has two players.'); return; }
    if (m.kind !== 'accept' || !Number.isSafeInteger(m.e)) return;
    peer = m.from; seenAt = now;
    peerPaused = !!m.paused;
    peerLifecycle(m);
    setHealth();
    return;
  }
  if (!peer || left || !peerLifecycle(m)) return;
  if (m.kind === 'leave') {
    left = true; clearControls(); setHealth(); return;
  }
  if (m.kind === 'heartbeat') {
    if (!Number.isSafeInteger(m.n) || m.n <= rxSeq.heartbeat) return;
    rxSeq.heartbeat = m.n; seenAt = now;
    if (peerPaused !== !!m.paused) { peerPaused = !!m.paused; clearControls(); }
    setHealth();
    return;
  }
  if (coopRole === 'host') {
    if (document.hidden || peerPaused || m.h !== epoch || !['pose', 'input'].includes(m.kind)) return;
    if (!Number.isSafeInteger(m.n) || m.n <= rxSeq[m.kind]) return;
    const p = safePose(m.p);
    if (!p) return;
    rxSeq[m.kind] = m.n; seenAt = now;
    if (m.kind === 'pose') {
      ghostPos = p;
      posing = { p, a: guestHeld.has(m.a?.type) ? m.a : null, at: now };
    } else if (guestPress.has(m.a?.type) && now - lastInputAt > 30 && edge.length < 8) {
      edge.push({ p, a: m.a, at: now }); lastInputAt = now;
    }
  } else if (m.kind === 'state' && Number.isSafeInteger(m.n) && m.n > rxRevision) {
    peerPaused = false;
    rxRevision = m.n; seenAt = snapshotAt = now; ghostPos = safePose(m.p);
    ghostCarry = m.snapshot?.carry?.p1?.[0] || null;
    if (!begun) { begun = true; begin(); }
    act('coopSync', { snapshot: m.snapshot });
    setHealth();
  }
}

export function tickCoop(dt, now) {
  if (!coopRole) return;
  if (coopRole === 'host' && peer && begun && coopCanSimulate() && !left) {
    if (!peerPaused && receiving()) {
      for (const { p, a, at } of edge.splice(0)) if (now - at < QUEUED_MS) guestAction(a, p, dt, now);
      if (posing?.a && now - posing.at < HELD_MS) guestAction(posing.a, posing.p, dt, now);
    } else clearIntent();
    ghostCarry = guestCarry.length ? itemRec(guestCarry[0]) : null;
    if (now - sendAt >= 260 && receiving()) snapshot();
  }
  hostClaim = null;
  if (coopRole === 'guest') {
    const active = guestActive();
    if (!active && lastGuestActive) clearControls();
    lastGuestActive = active;
    const s = wantsWork ? JSON.stringify(wantsWork) : '';
    if (active && (now - poseAt > 115 || s !== sentWork)) {
      poseAt = now; sentWork = s; send('pose', { to: peer, n: ++seq, h: peerEpoch, p: pose(), a: wantsWork });
    }
    wantsWork = null;
  }
  if (now - lastHealthAt > 600) { lastHealthAt = now; setHealth(); }
  drawGhost(dt);
}

function button(label, fn) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
  b.addEventListener('click', fn); return b;
}
export function initCoop(start) {
  const menu = document.getElementById('goBtn');
  if (!coopRole) {
    if (!coopAvailable) return;
    const b = button('Host Co-op Preview', () => {
      const url = new URL(soloLink()); url.searchParams.set('coop', 'host'); location.assign(url);
    });
    b.className = 'wide'; menu.insertAdjacentElement('afterend', b);
    return;
  }
  begin = start;
  act('coopEnter'); // separata spelare och inga vanliga sparningar
  if (coopRole === 'guest') { session.pid = 'p2'; P.x -= 0.85; }
  session.coopDispatch = dispatch;
  const gui = document.createElement('section'); gui.id = 'coopLobby'; gui.className = 'coop-lobby';
  status = document.createElement('output'); status.setAttribute('aria-live', 'polite'); gui.append(status);
  gui.title = 'Make one bag together. This preview does not save progress.';
  if (coopRole === 'host') {
    room = randomHex(24);
    const field = document.createElement('input'); field.type = 'url'; field.readOnly = true; field.value = coopLink(room); field.setAttribute('aria-label', 'Co-op invite link');
    gui.append(field, button('Copy invite link', async () => {
      try { await navigator.clipboard.writeText(field.value); }
      catch (_) { field.focus(); field.select(); }
    }));
  } else room = inviteRoom;
  if (import.meta.env.DEV) Object.defineProperty(window, '__coopTest', { value: { get peer() { return peer; }, get ghostVisible() { return !!ghost?.visible; }, get guestCarry() { return guestCarry; }, get ghostItem() { return ghostItem; } } });
  gui.append(button('Exit Co-op', async () => {
    if (closing) return;
    closing = true; clearControls();
    await Promise.race([Promise.resolve(send('leave', { to: peer })), new Promise(resolve => setTimeout(resolve, 300))]).catch(() => {});
    location.assign(soloLink());
  }));
  document.body.append(gui);
  menu.disabled = true;
  menu.textContent = 'Co-op Preview';
  document.getElementById('start').style.display = 'none';
  announce(coopAvailable ? 'Connecting to the co-op room…' : 'Co-op is not configured in this build.');
  if (!coopAvailable) return;
  player = randomHex(16);
  const timer = setInterval(heartbeat, HEARTBEAT_MS);
  document.addEventListener('visibilitychange', () => {
    resetStream(); heartbeat();
    if (!document.hidden && coopRole === 'host') snapshot();
  });
  addEventListener('pagehide', () => {
    clearInterval(timer);
    if (!closing) send('leave', { to: peer });
    channel?.close();
  }, { once: true });
  connectRoom(room, receive, (up) => {
    if (up === connected && hadConnection) return;
    connected = up;
    if (!up) {
      if (hadConnection) resetStream();
      announce('Connection interrupted. Trying to reconnect…'); return;
    }
    if (hadConnection) {
      resetStream();
      if (coopRole === 'guest') snapshotAt = -Infinity;
    }
    hadConnection = true;
    if (coopRole === 'host') {
      announce(peer ? 'Co-op · connected' : 'Co-op · waiting for your guest');
      if (!begun) { begun = true; begin(); }
    } else if (!peer) announce('Connecting to host…');
    heartbeat();
  }).then(c => { channel = c; }).catch(() => { announce('Co-op could not connect. Check the preview configuration.'); });
}
