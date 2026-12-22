import { initCoopMenu } from './coop-menu-ui.js';
import { lastCoopFactory } from './coop-config.js';
// Prototyp: två vänner och ett delat startskjul. Värdens tick avgör alla spelhandlingar.
import * as THREE from 'three';
import { scene, box, M, mat, cyl } from './engine.js';
import { PLACE, ROOM_LEFT, ROOM_RIGHT } from './config.js';
import { coopRole, coopAvailable, coopLink, coopHostLink, coopRoom, invitedHostKey, soloLink, randomHex, rememberCoopFactory } from './coop-config.js';
import { acquireHostFactory, deviceIdentity, existingCoopWorld, signPacket, verifyPacket, writeCoopWorld } from './coop-persistence.js';
import { connectRoom } from './coop-transport.js';
import { G, session, coopCheckpoint, mountedCoopCheckpoint } from './state.js';
import { P } from './player.js';
import { keys } from './input.js';
import { lines } from './world.js';
import { storeTargets } from './storage.js';
import { collide } from './collision.js';
import { act, loose, coopSnapshot, coopItemId, aimedWork, aimedBench, itemRec, itemFrom, clearCoopItem, aimedPeeling } from './logic.js';
import { toast, openPanel } from './ui.js';

const actorActions = new Set(['q', 'crank', 'work', 'step', 'service', 'stopShakerRefill', 'pack', 'packStep', 'unlockNode', 'peelWorkStart', 'peelTechnique', 'sliceRefine']);
const guestHeld = new Set(['work']);
const guestPress = new Set(['q', 'crank', 'step', 'packStep', 'unlockNode', 'peelWorkStart', 'peelTechnique', 'sliceRefine']);
const starterCoopActions = new Set(['buyPotatoes','pickParcels','buyCarry','buyPack','buySurf','buyStarterTool','buyTool','fixTool',
  'buySupply','buyPart','startResearch','startShedDeed','payShedDeed','plan','recipe','testRecipe','varieties',
  'farm','farmAuto','buyField','buySeeds','fieldVar','newsSub','crateMode']);
const hostWorld = new Set(['deliver', 'newDay', 'autoBuy', 'wholesale', 'exportTick', 'walkinTake', 'walkinReturn', 'news', 'researchDone', 'buyFloor']);
const finite = (n, lim) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= lim;
const closeTo = (p, s, d) => Math.hypot(p.x - s.sx, p.z - s.sz) <= d;
const parts = new Set(['in', 'out', 'queue', 'work', 'cutter', 'spiceDial', 'drain', 'rack', 'cooker', 'shaker', 'load', 'lid', 'stock', 'carton', 'storeReturn', 'overflow']);
function partOf(x) { return parts.has(x) ? x : null; }

let lobbyMenu, inviteHref;
let channel, player, peer = null, connected = false, begun = false, status, begin, identity, releaseFactory;
const room=coopRoom, claims=new Map();
let guestKey=mountedCoopCheckpoint?.guest||null, ownerClaim=null, restoreGuestPosition=false;
let checkpointAt=0, saveWarning=false;
const HEARTBEAT_MS = 1800, STALE_MS = 8500, GRACE_MS = 75000, HELD_MS = 575, QUEUED_MS = 300;
let seenAt = 0, snapshotAt = 0, sendAt = 0, poseAt = 0, revision = 0, rxRevision = 0, seq = 0;
let rxSeq = { pose: 0, input: 0, heartbeat: 0, leave: 0 };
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
function announce(text) {
  if (status && status.textContent !== text) status.textContent = text;
  if (!session.started && lobbyMenu) lobbyMenu.setLobby({
    status: text, inviteLink: inviteHref, busy: !connected, onEnter: coopRole==='host'&&connected ? beginGame : null,
    enterLabel: 'Enter factory',
  });
}
function beginGame(){
  if(!begun){begun=true;begin(); if(coopRole==='host') snapshot();}
  document.getElementById('coopLobby').hidden=false;
}
async function send(kind,props={}){
  if(!connected||!channel||!identity)return;
  // Serialize before awaiting signatures so later ticks cannot change an in-flight snapshot.
  const packet=await signPacket(identity,{v:2,room,kind,from:player,e:epoch,...props});
  if(connected)return channel.send(packet);
}
function checkpoint(){
  if(coopRole!=='host'||!identity||!releaseFactory)return false;
  const world=coopCheckpoint();
  if(!world)return false;
  const guest=world.players.p2;
  if(guest){
    guest.carry=guestCarry.map(itemRec);
    if(ghostPos)guest.at={...ghostPos,pitch:0,prem:world.premises};
  }
  checkpointAt=performance.now();
  const ok=writeCoopWorld(room,identity.fingerprint,guestKey,world);
  if(!ok&&!saveWarning)toast('Co-op save failed. Check this browser’s storage before leaving.');
  saveWarning=!ok;
  return ok;
}
function snapshot(kind = 'state') {
  if (!begun || !peer || left || !connected || document.hidden) return;
  sendAt = performance.now();
  send(kind, { to: peer, n: ++revision, p: pose(), snapshot: coopSnapshot(guestCarry) }).catch(()=>{});
}
function setHealth() {
  if (closing) return;
  if (left) return announce(coopRole === 'host' ? 'Your guest left. Their place is saved.' : 'The host left. Waiting for the factory to reopen.');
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
  if(closing||!connected)return;
  if(coopRole==='guest'&&(!peer||left||!receiving()))send('hello').catch(()=>{});
  if(peer&&!left)send('heartbeat',{to:peer,n:++seq,paused:document.hidden}).catch(()=>{});
  setHealth();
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
  if (p.x < ROOM_LEFT - 1.5 || p.x > ROOM_RIGHT + 1.5 ||
      p.z < -PLACE.d / 2 - 1.5 || p.z > PLACE.d / 2 + 16) return null;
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
  if(type==='unlockNode')return {type,id:a.id};
  return { type, ref: stationRef(a.s, a.line), part: partOf(a.slicePart ?? session.sliceAim),
    look: a.look ? coopItemId(a.look) : null, d: (a.step ?? a.d) === -1 ? -1 : 1 };
}
function asGuest(p, f) {
  const previous = { pid: session.pid, carry: session.carry, pose: pose() };
  const stamp = P.stamp;
  session.pid = 'p2'; session.carry = guestCarry; Object.assign(P, p); remoteAct = true;
  session.coopToast = (t) => {
    const now = performance.now();
    if (now - lastNotice >= 420) { lastNotice = now; send('notice', { to: peer, message: t.slice(0, 270) }).catch(()=>{}); }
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
  const type=a.type;
  if(type==='unlockNode'){
    if(typeof a.id!=='string'||!(/^[a-z0-9_]{1,48}$/i).test(a.id))return;
    const person=G.players.p2, prior=(person.nodes||[]).slice(), notices=[];
    asGuest(p,()=>{session.coopToast=t=>notices.push(t);act('unlockNode',{id:a.id});});
    if((person.nodes||[]).length>prior.length&&!checkpoint()){
      person.nodes=prior;
      send('notice',{to:peer,message:'Skill not purchased because this factory could not save.'}).catch(()=>{});
      return;
    }
    for(const notice of notices)send('notice',{to:peer,message:notice.slice(0,270)}).catch(()=>{});
    snapshot();
    return;
  }
  const s = resolve(a.ref);
  if (a.ref !== null && !canReach(p, s)) return;
  if (type === 'q') {
    // Samma potatis kan ha tagits av värden i ramen innan. Aldrig fall tillbaka till ett annat föremål.
    const look = a.look == null ? null : loose.find(it => coopItemId(it) === a.look);
    if (a.look != null && (!look || Math.hypot(p.x - look.g.position.x, p.z - look.g.position.z) > 2.6)) return;
    asGuest(p, () => act('q', { s, slicePart: partOf(a.part), look }));
  } else if (type === 'work' && s && !s.store && !s.pack && !s.bagShelf && (!aimedBench(s) || aimedWork(partOf(a.part)))) {
    if (hostClaim !== s) asGuest(p, () => act('work', { s, dt }));
  } else if ((type === 'peelWorkStart' || type === 'peelTechnique') &&
      aimedPeeling(s) && a.part === 'work' && hostClaim !== s) {
    asGuest(p, () => act(type, { s, step: a.d === -1 ? -1 : 1 }));
  } else if (type === 'crank' && s?.d && hostClaim !== s) {
    asGuest(p, () => act('crank', { s, now: now / 1000 }));
  } else if (type === 'sliceRefine' && s?.k === 2 && a.part === 'out' && hostClaim !== s) {
    asGuest(p, () => act('sliceRefine', { s, slicePart: 'out' }));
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
    if (starterCoopActions.has(type)) return true;
    toast('This upgrade is not available in two-player factories yet.');
    return false;
  }
  if (!guestActive()) return false;
  if (guestHeld.has(type)) wantsWork = toWire(type, a);
  else if (guestPress.has(type)) {
    if (a.look?.jar || a.s?.spiceRack) { toast('In this preview the host handles spice refills.'); return false; }
    send('input', { to: peer, n: ++seq, h: peerEpoch, p: pose(), a: toWire(type, a) }).catch(()=>{});
  }
  return false;
}
async function receivePacket(packet) {
  try{
    const verified=await verifyPacket(room,packet,coopRole==='guest'?invitedHostKey:null);
    if(verified)receive(verified.m,verified.fingerprint);
  }catch{/* malformed broadcast; ignore */}
}
function acceptGuest(m,fp,now){
  // Commit the first assigned identity before granting the seat.
  const previous=guestKey;
  guestKey=fp;
  if(!checkpoint()){guestKey=previous;send('storageUnavailable',{to:m.from}).catch(()=>{});return;}
  if(peer!==m.from||left){
    peer=m.from;peerEpoch=-1;rxSeq={pose:0,input:0,heartbeat:0,leave:0};
    left=false;peerPaused=false;resetStream();
  }
  if(!peerLifecycle(m))return;
  seenAt=now;
  send('accept',{to:peer,proof:m.proof,paused:document.hidden}).then(()=>snapshot()).catch(()=>{});
}
function receive(m,fp) {
  if(m.from===player||closing||!connected||!Number.isSafeInteger(m.e))return;
  const now=performance.now();
  if(coopRole==='host'){
    if(m.kind==='hello'){
      if(guestKey&&guestKey!==fp){send('full',{to:m.from}).catch(()=>{});return;}
      let entry=claims.get(m.from);
      if(!entry||entry.fp!==fp||entry.expires<now){
        if(claims.size>=12)claims.delete(claims.keys().next().value);
        entry={fp,proof:randomHex(24),expires:now+12000};claims.set(m.from,entry);
      }
      send('challenge',{to:m.from,proof:entry.proof}).catch(()=>{});
      return;
    }
    if(m.kind==='claim'){
      const claim=claims.get(m.from);
      if(m.to!==player||!claim||claim.fp!==fp||claim.expires<now||m.proof!==claim.proof||guestKey&&guestKey!==fp)return;
      claims.delete(m.from);
      acceptGuest(m,fp,now);
      return;
    }
    if(fp!==guestKey)return;
  }else if(m.to===player){
    if(m.kind==='challenge'){
      if(!/^[a-f0-9]{48}$/.test(m.proof||''))return;
      ownerClaim={id:m.from,proof:m.proof};
      send('claim',{to:m.from,proof:m.proof}).catch(()=>{});
      return;
    }
    if(m.kind==='full'&&!begun){announce('This room already has two players.');return;}
    if(m.kind==='storageUnavailable'&&!begun){announce('Host could not save this factory. Try again after checking browser storage.');return;}
    if(m.kind==='accept'){
      const expected=ownerClaim;
      if(!expected||expected.id!==m.from||expected.proof!==m.proof)return;
      ownerClaim=null;
      if(peer!==m.from||left){
        rxRevision=0;peerEpoch=-1;rxSeq={pose:0,input:0,heartbeat:0,leave:0};left=false;
        restoreGuestPosition=true;clearControls();
      }
      peer=m.from;seenAt=now;peerPaused=!!m.paused;peerLifecycle(m);setHealth();return;
    }
  }
  if(m.to!==player||!peer||m.from!==peer||left||!peerLifecycle(m))return;
  if(m.kind==='leave'){
    if(!Number.isSafeInteger(m.n)||m.n<=Math.max(rxSeq.leave,rxSeq.heartbeat))return;
    rxSeq.leave=m.n;left=true;clearControls();if(coopRole==='host')checkpoint();setHealth();return;
  }
  if(coopRole==='guest'&&m.kind==='notice'&&typeof m.message==='string'){toast(m.message.slice(0,270));return;}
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
    if (!begun) beginGame();
    act('coopSync', { snapshot: m.snapshot });
    if(restoreGuestPosition){
      restoreGuestPosition=false;
      const at=safePose(G.players.p2?.at);
      if(at)Object.assign(P,at,{pitch:G.players.p2.at.pitch||0});
    }
    setHealth();
  }
}

export function tickCoop(dt, now) {
  if (!coopRole) return;
  if(coopRole==='host'&&begun&&now-checkpointAt>=1000)checkpoint();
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
      poseAt = now; sentWork = s; send('pose', { to: peer, n: ++seq, h: peerEpoch, p: pose(), a: wantsWork }).catch(()=>{});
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
function navigateCoop(href) {
  const target = new URL(href), current = new URL(location.href);
  if (target.origin === current.origin && target.pathname === current.pathname && target.search === current.search) {
    history.replaceState(null, '', target.href); location.reload();
  } else location.assign(target.href);
}
export function initCoop(start){
  const saved=lastCoopFactory(), initialMode=new URL(location.href).searchParams.has('multiplayer') ? 'multiplayer' : 'singleplayer';
  lobbyMenu=initCoopMenu({
    role:coopRole, available:coopAvailable, savedFactory:!!saved, initialMode,
    onCreate:()=>location.assign(coopHostLink(randomHex(24))),
    onContinue:saved ? ()=>location.assign(coopHostLink(saved)) : null,
    onJoin:({room,host})=>{
      const target = new URL(coopLink(room,host));
      // Ett ändrat fragment laddar inte om spelet. Gå genom en egen gäst-URL också.
      target.searchParams.set('coop','guest');
      navigateCoop(target.href);
    },
    onSolo:()=>navigateCoop(soloLink()),
  });
  if(!coopRole)return;
  begin=start;
  act('coopEnter');
  if(coopRole==='guest'){session.pid='p2';P.x-=.85;}
  session.coopDispatch=dispatch;
  const gui=document.createElement('section');gui.id='coopLobby';gui.className='coop-lobby';gui.hidden=true;
  let inviteField;
  status=document.createElement('output');status.setAttribute('aria-live','polite');gui.append(status);
  gui.title='The host saves this factory in their browser. Guest progress belongs to this factory and browser.';
  if(coopRole==='host'){
    history.replaceState(null,'',coopHostLink(room));
    inviteField=document.createElement('input');inviteField.type='url';inviteField.readOnly=true;
    inviteField.setAttribute('aria-label','Co-op invite link');
    gui.append(inviteField,button('Copy invite link',async()=>{
      if(!inviteField.value)return;
      try{await navigator.clipboard.writeText(inviteField.value);}catch{inviteField.focus();inviteField.select();}
    }));
  }
  const skills=button('Skills',()=>{if(session.started)openPanel('coopSkills');});
  skills.disabled=true;gui.append(skills);
  if(import.meta.env.DEV)Object.defineProperty(window,'__coopTest',{value:{get peer(){return peer;},
    get ghostVisible(){return !!ghost?.visible;},get guestCarry(){return guestCarry;},get ghostItem(){return ghostItem;}}});
  gui.append(button('Exit Multiplayer',async()=>{
    if(closing)return;
    closing=true;clearControls();checkpoint();
    await Promise.race([send('leave',{to:peer,n:++seq}),new Promise(resolve=>setTimeout(resolve,300))]).catch(()=>{});
    navigateCoop(soloLink());
  }));
  document.body.append(gui);
  announce(coopAvailable?'Connecting to the co-op room…':'Multiplayer is not configured in this build.');
  if(!coopAvailable)return;

  (async()=>{
    if(coopRole==='host'){
      releaseFactory=await acquireHostFactory(room);
      if(!releaseFactory){announce('This factory is already open in another tab.');return;}
      if(!mountedCoopCheckpoint&&existingCoopWorld(room)){
        releaseFactory();releaseFactory=null;announce('This saved factory could not be read. Its save was not replaced.');return;
      }
    }
    identity=await deviceIdentity(room,coopRole,invitedHostKey);
    if(coopRole==='host'){
      if(mountedCoopCheckpoint?.owner && mountedCoopCheckpoint.owner!==identity.fingerprint){
        releaseFactory?.();releaseFactory=null;announce('This browser no longer has the host key for that factory.');return;
      }
      for(const saved of G.players.p2?.carry||[]){
        const item=itemFrom(saved);item.g.visible=false;guestCarry.push(item);
      }
      if(!checkpoint()){releaseFactory?.();releaseFactory=null;announce('Enable browser storage before starting a multiplayer factory.');return;}
      rememberCoopFactory(room);
      inviteHref=inviteField.value=coopLink(room,identity.fingerprint);
    }
    player=randomHex(16);
    const timer=setInterval(heartbeat,HEARTBEAT_MS);
    document.addEventListener('visibilitychange',()=>{
      resetStream();heartbeat();
      if(coopRole==='host'){checkpoint();if(!document.hidden)snapshot();}
    });
    addEventListener('pagehide',()=>{
      clearInterval(timer);checkpoint();channel?.close();releaseFactory?.();releaseFactory=null;
    },{once:true});
    addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
    channel=await connectRoom(room,receivePacket,up=>{
      if(up===connected&&hadConnection)return;
      connected=up;
      if(!up){
        if(hadConnection)resetStream();
        announce('Connection interrupted. Trying to reconnect…');return;
      }
      if(hadConnection){resetStream();if(coopRole==='guest')snapshotAt=-Infinity;}
      hadConnection=true;skills.disabled=false;
      if(coopRole==='host'){
        announce(peer?'Co-op · connected':'Co-op · waiting for your guest');
      }else if(!peer)announce('Connecting to host…');
      heartbeat();
    });
    heartbeat();
  })().catch(()=>{
    releaseFactory?.();releaseFactory=null;
    announce('Multiplayer could not connect or access this browser’s saved factory keys.');
  });
}
