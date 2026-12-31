import {validMachineId,findOwnedMachine} from './machine-ownership.js';
import {MACHINES as BULK_MACHINES} from './bulk-production.js';
import {validBulkCell} from './bulk-factory-rules.js';
const bulkTypes=new Set(['bulkBuild','bulkOperate','machineBuild']);
function bulkIntent(type,a){
  if(type==='machineBuild'){
    if(!validMachineId(a.id)||!['place','move','stow'].includes(a.command))return null;
    const p=a.position;if(a.command!=='stow'&&(!p||![p.x,p.z].every(n=>Number.isFinite(n)&&Math.abs(n)<100)||![0,1,2,3].includes(p.facing)))return null;
    return {type,id:a.id,command:a.command,position:p?{x:p.x,z:p.z,facing:p.facing}:null};
  }
  const id=v=>typeof v==='string'&&/^[MB][1-9]\d{0,6}$/.test(v);
  if(type==='bulkOperate')return id(a.id)&&['load','collect','run','toggle','service','flush'].includes(a.command)?{type,id:a.id,command:a.command}:null;
  if(!Number.isSafeInteger(a.version)||a.version<0)return null;
  const {command,version}=a;
  if(command==='place'&&Object.hasOwn(BULK_MACHINES,a.kind)&&(a.tier===undefined||[1,2,3,4].includes(a.tier))&&validBulkCell(a.cell))return {type,command,kind:a.kind,tier:a.tier??2,cell:a.cell,facing:[0,1,2,3].includes(a.facing)?a.facing:0,version};
  if(command==='move'&&id(a.id)&&validBulkCell(a.cell))return {type,command,id:a.id,cell:a.cell,facing:[0,1,2,3].includes(a.facing)?a.facing:0,version};
  if(command==='connect'&&id(a.from)&&id(a.to))return {type,command,from:a.from,to:a.to,version};
  if(['disconnect','stow'].includes(command)&&id(a.id))return {type,command,id:a.id,version};
  return null;
}
import {plots} from './farm.js';
import { bunkerContains } from './rumour-rules.js';
import { labTarget } from './seasoning-lab.js';
import { initCoopMenu } from './coop-menu-ui.js';
import { linkToSaveList } from './save-menu.js';
import { activeSaveFactory, multiplayerSaveProblem } from './save-store.js';
// Delad fabrik för värden och upp till fyra gäster. Värdens tick avgör alla spelhandlingar.
import * as THREE from 'three';
import { scene, box, M, mat, cyl } from './engine.js';
import { FACTORY_GRID, PLACE, PREMISES_ID, ROOM_LEFT, ROOM_RIGHT, VARIETIES, alignGuestPremises } from './config.js';
import { YARD, recoverYardPosition } from './yard.js';
import { yardContains } from './yard-layout.js';
import { mailboxLayout, mailboxReach } from './mailbox-rules.js';
import { trashAim, trashTarget } from './trash-world.js';
import { coopRole, coopAvailable, coopLink, coopHostLink, coopRoom, invitedHostKey, randomHex, rememberCoopFactory } from './coop-config.js';
import { acquireHostFactory, deviceIdentity, existingCoopWorld, signPacket, verifyPacket, writeCoopWorld } from './coop-persistence.js';
import { openRoomCode, savedJoinCode } from './coop-discovery.js';
import { connectRoom } from './coop-transport.js';
import { makeBackgroundHostClock } from './coop-host-clock.js';
import { G, session, coopCheckpoint, mountedCoopCheckpoint } from './state.js';
import { P } from './player.js';
import { keys } from './input.js';
import { lines, defaultFurniturePosition, furnitureMoveBlock, furnitureTargets } from './world.js';
import { buildCanReach } from './build-hover.js';
import { defaultStationPosition, stationMoveBlock } from './station-layout.js';
import { defaultStoragePosition, storageAimScore, storageMoveBlock, storeTargets } from './storage.js';
import { collide } from './collision.js';
import { act, loose, coopSnapshot, coopItemId, aimedWork, aimedBench, itemRec, itemFrom, clearCoopItem, aimedPeeling, spiceOf, stopShakerRefill, jarOf, timedSeasoning, abortSeasoningRound, fryingAreas, fryManualActorFree, releaseFryPlayer, aimedChecking, checkingAreas, washActorFree, bagRoundAt, bagActorFree, releaseBagPlayer, gridArms, isAuto, serviceKind } from './logic.js';
import { toast } from './ui.js';
import { rackTargets, jarSpots, updateSpiceRacks, spiceRackReach, inAnnex } from './storeroom.js';
import { aimedSeasoning, seasonControls } from './seasonfx.js';
import { coopOfficeActions, officeArgs, officeReach, officeVersion, validOfficeVersion, sellingOfficeAction, sellingOfficeVersion, labAction, labReach, labVersion } from './coop-office.js';
import { partOpen, researchById } from './skills.js';
import { validTile, meter, byBelt } from './grid-belts.js';
import {copyStationAddress,resolveStationAddress} from './machine-grid-address.js';
import { prototypeTarget } from './prototype-bench.js';
import { stateWire, makeStateAssembler } from './coop-state-wire.js';

const cellarMashActions=new Set(['cellarMash','mashSkill','mashResearch','mashOrder','mashInstall','cellarConvert','convertSkill','convertResearch','convertOrder','convertInstall','extraSkill','extraResearch','extraOrder','extraInstall','cellarExtraCorrect','cellarOrderAccept','cellarOrderStage']);
const seasoningActions=new Set(['seasoningDoseStart','seasoningDoseEnd','seasoningTap','seasoningMode','seasoningRescue']);
const actorActions = new Set([...bulkTypes,'farm','farmFinish','farmControl',...cellarMashActions,...seasoningActions,'repairAction','plan','q', 'crank', 'work', 'step', 'service', 'stopShakerRefill', 'pack', 'packStep', 'unlockNode', 'peelWorkStart', 'peelTechnique', 'sliceRefine','fryTechnique','washTechnique','bagTechnique','reserveBags','rumourRead','excavateBunker','bunkerReveal','cellarTransfer','cellarStart']);
const fixtureMoves=new Set(['moveStation','moveStorage','moveFurniture']);
const gridMoves=new Set(['buildGridBelt','moveGridBelt','moveGridArm','programGridArm','useGridBelt']);
const fixtureAction=type=>type==='coopPickFixture'||fixtureMoves.has(type)||gridMoves.has(type)||bulkTypes.has(type)||type==='coopPickHardware';
const guestHeld = new Set(['farm','work', 'service','pack']);
const guestPress = new Set(['plan','farmFinish','farmControl','repairAction','washTechnique',...cellarMashActions,...seasoningActions,'q', 'crank', 'step', 'packStep', 'unlockNode', 'peelWorkStart', 'peelTechnique', 'sliceRefine','fryTechnique','bagTechnique','reserveBags','rumourRead','excavateBunker','bunkerReveal','cellarTransfer','cellarStart']);
const starterCoopActions = new Set(['buyPotatoes','pickParcels','buyCarry','buyPack','buySurf','buyStarterTool','buyTool','fixTool',
  'buySupply','buyPart','startResearch','startShedDeed','payShedDeed','plan','recipe','testRecipe','varieties',
  'farm','farmAuto','buyField','expandField','buyFarmLand','buyFieldShelter','buyFarmMachine','buySeeds','fieldVar','newsSub','crateMode','seasoningLabTest','seasoningLabSave','acceptOffer','deliverDeal','counterOffer']);
const hostWorld = new Set(['deliver', 'newDay', 'autoBuy', 'wholesale', 'exportTick', 'walkinTake', 'walkinReturn', 'news', 'researchDone','rumourNote','bunkerExcavated','cellarFinish','mashResearchDone','convertResearchDone','extraResearchDone','cellarSalesTick', 'buyFloor', 'farmAuto', 'varieties']);
const finite = (n, lim) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= lim;
const closeTo = (p, s, d) => Math.hypot(p.x - s.sx, p.z - s.sz) <= d;
const SPICE_HELD_MS = 510;
const parts = new Set(['in', 'out', 'queue', 'work', 'cutter', 'spiceDial', 'spiceFill', 'drain', 'rack', 'cooker', 'shaker', 'load', 'lid', 'stock', 'carton', 'storeReturn', 'overflow']);
function partOf(x) { return parts.has(x) ? x : null; }

let lobbyMenu, pauseControls, inviteHref, roomCodeHandle, codeNextAttempt=0, codeOpening=false;
let channel, player, peer = null, connected = false, begun = false, status, begin, identity, releaseFactory;
const room=coopRoom, claims=new Map();
const MAX_PLAYERS=5;
const seats=new Map(Object.entries(mountedCoopCheckpoint?.seats || {}));
if (mountedCoopCheckpoint?.guest && !seats.has(mountedCoopCheckpoint.guest)) seats.set(mountedCoopCheckpoint.guest,'p2');
// Aktiva anslutningar hålls separata från sparade spelare.
const guests=new Map(), visuals=new Map();
let guestPid='p2', guestLease=null, ownerClaim=null, restoreGuestPosition=false, playerCount=1;
const occupied = g => !!g.id && performance.now()-g.seenAt < STALE_MS;
const activeGuests = () => [...guests.values()].filter(occupied);
let checkpointAt=0, saveWarning=false, committedMove=false;
const HEARTBEAT_MS = 1800, STALE_MS = 8500, GRACE_MS = 75000, HELD_MS = 750, QUEUED_MS = 300;
let seenAt = 0, snapshotAt = 0, sendAt = 0, poseAt = 0, revision = 0, rxRevision = 0, seq = 0;
let rxSeq = { pose: 0, input: 0, heartbeat: 0, leave: 0 };
let epoch = 0, peerEpoch = -1, peerPaused = false, left = false, closing = false, hadConnection = false;
let lastHealthAt = 0, lastGuestActive = false, heartbeatAt=0;
let backgroundHostClock, hostSuspended=false;
const receiving = () => performance.now() - seenAt < STALE_MS;
export const coopCanSimulate = () => !coopRole || (coopRole === 'host' && connected && !closing &&
  !hostSuspended && !committedMove && (!document.hidden || backgroundHostClock?.active));
function syncHostClock() {
  backgroundHostClock?.setActive(document.hidden && begun && connected && !closing &&
    !hostSuspended && !committedMove && activeGuests().length>0);
}
function clearHostControls() {
  clearControls();
  for (const l of lines) for (const s of l.st) if(s.svcPid==='p1') stopShakerRefill(s,'p1');
}
function clearIntent() {
  wantsWork = null; sentPose=null; sentWork = ''; hostClaim = null;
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
let hostPoseDuringGuest=null, fixtureSend=Promise.resolve(), officeSend=Promise.resolve(), officeRemote=null;
let wantsWork, sentPose=null, sentWork = '', remoteAct = false, hostClaim = null, seasoningSend=Promise.resolve(), baggingSend=Promise.resolve();
let ghostPos, ghostCarry=null;
const blankVisual = () => ({ghost:null, pos:null, carry:null, phase:0, arms:null, legs:null, item:null, sig:''});
function drawGhostItem(v,g) {
  const item = v.carry;
  const sig = item ? JSON.stringify([item.id, item.st, item.fl, item.rid, item.sh, item.seed, item.rgb, item.c]) : '';
  if (sig === v.sig) return;
  v.sig = sig;
  clearCoopItem(v.item);
  v.item = item ? itemFrom(item) : null;
  if (v.item) {
    g.add(v.item.g);
    v.item.g.position.set(0, 0.99, -0.40);
    v.item.g.rotation.set(0, 0, 0);
  }
}
// Gästens besked mitt i bild när fabriken står still. Statusraden i pausmenyn syns inte under spelet.
let holdBanner=null;
function showHold(text) {
  if (!holdBanner) {
    if (!text) return;
    holdBanner=document.createElement('div');holdBanner.id='coopHold';holdBanner.className='hud';holdBanner.setAttribute('role','status');
    holdBanner.append(document.createElement('b'),document.createElement('span'));
    document.body.append(holdBanner);
  }
  holdBanner.hidden=!text;
  if (!text || holdBanner.firstChild.textContent===text) return;
  holdBanner.firstChild.textContent=text;
  holdBanner.lastChild.textContent='You can’t do any work until the host is back. To leave, open the menu and choose Exit Multiplayer.';
}
function announce(text,hold=false) {
  if (coopRole==='guest') showHold(hold && begun ? text : '');
  if (status && status.textContent !== text) status.textContent = text;
  if (!session.started && lobbyMenu) lobbyMenu.setLobby({
    status: text, inviteLink: inviteHref, busy: !connected, onEnter: coopRole==='host'&&connected ? beginGame : null,
    enterLabel: 'Enter factory', factoryName: session.factoryName,
  });
}
function beginGame(){
  if(!begun){begun=true;begin(); if(coopRole==='host'){syncHostClock();snapshot();}}
  if(coopRole==='host'){
    pauseControls.insertBefore(lobbyMenu.roomCodeElement,pauseControls.lastElementChild);
    pauseControls.insertBefore(document.getElementById('coopLegacyShare'),pauseControls.lastElementChild);
  }
}
async function send(kind,props={}){
  if(!connected||!channel||!identity)return;
  // Serialize before awaiting signatures so later ticks cannot change an in-flight snapshot.
  const packet=await signPacket(identity,{v:4,room,kind,from:player,e:epoch,...(coopRole==='guest'&&guestLease?{lease:guestLease}:{}),...props});
  if(connected)return channel.send(packet);
}
function checkpoint(candidate=null){
  if(committedMove)return true;
  if(coopRole!=='host'||!identity||!releaseFactory)return false;
  const world=candidate||coopCheckpoint();
  if(!world)return false;
  for(const g of guests.values()){
    const guest=world.players[g.pid];
    guest.carry=g.carry.map(itemRec);
    if(g.pos)guest.at={...g.pos,pitch:0,prem:PREMISES_ID};
  }
  checkpointAt=performance.now();
  const ok=writeCoopWorld(room,identity.fingerprint,Object.fromEntries(seats),world);
  if(!ok&&!saveWarning)toast('Co-op save failed. Check this browser’s storage before leaving.');
  saveWarning=!ok;
  return ok;
}
function snapshot() {
  if (!begun || !connected || closing || hostSuspended || committedMove) return;
  const online=activeGuests();
  if(!online.length)return;
  sendAt=performance.now();
  const base=coopSnapshot();
  const roster=online.map(g=>({pid:g.pid,p:g.pos,c:g.carry[0]?itemRec(g.carry[0]):null}));
  for(const g of online){
    const {carry, ...personal}=G.players[g.pid];
    base.players[g.pid]=personal;
    base.carry[g.pid]=g.carry.map(itemRec);
  }
  // Ett broadcast per tick, inte en kopia per gäst: reläet skickar redan till hela rummet.
  const frame={n:++revision,p:pose(),roster,snapshot:base};
  if(!online.every(g=>g.expandedWire)){send('state',frame).catch(()=>{});return;}
  stateWire(frame).then(parts=>Promise.all(parts.map(part=>send(part.kind,part.body)))).catch(()=>{});
}
function setHealth() {
  if (closing || !connected) return;
  if (coopRole==='host') return announce(`Co-op · ${1+activeGuests().length}/${MAX_PLAYERS} players connected`);
  if (left) return announce('The host left. Waiting for the factory to reopen.',true);
  if (!peer) return;
  if (peerPaused && receiving()) return announce('The host’s browser paused this factory. Waiting for the host to return.',true);
  if (!receiving() || (begun && performance.now() - snapshotAt >= STALE_MS)) {
    const expired = performance.now() - seenAt >= GRACE_MS;
    return announce(expired ? 'Host not responding. This factory is paused.' : 'Waiting for the host to reconnect. Factory paused.',true);
  }
  announce(begun ? `Co-op · ${playerCount}/${MAX_PLAYERS} players connected` : 'Connected. Waiting for the host to enter the factory…');
}
function releaseGuest(g) {
  releaseFryPlayer(g.pid);
  g.id=null;g.lease=null;g.picked=null;g.hardware=null;g.posing=null;g.edge.length=0;g.paused=false;
}
function heartbeat() {
  if(closing||!connected)return;
  heartbeatAt=performance.now();
  if(coopRole==='host'){
    if(!hostSuspended)maintainRoomCode();
    let expired=false;
    for(const g of guests.values())if(g.id&&!occupied(g)){releaseGuest(g);expired=true;}
    if(expired)checkpoint();
    syncHostClock();
    if((!begun||hostSuspended)&&activeGuests().length)send('heartbeat',{n:++seq,paused:hostSuspended}).catch(()=>{});
  }else{
    if(!peer||left||!receiving())send('hello',{expandedWire:true}).catch(()=>{});
    if(peer&&!left&&performance.now()-poseAt>=HEARTBEAT_MS)send('heartbeat',{to:peer,n:++seq,paused:document.hidden}).catch(()=>{});
  }
  setHealth();
}
function peerLifecycle(m) {
  if (!Number.isSafeInteger(m.e) || m.e < peerEpoch) return false;
  if (m.e > peerEpoch) { peerEpoch = m.e; clearControls(); }
  return true;
}

function makeGhost(v,pid) {
  const tones=[0x506fa8,0x5ca785,0x8e659d,0xbc774e,0x3e9399];
  const g = new THREE.Group(), suit = M(tones[(Number(pid.slice(1))-1)%tones.length]), skin = M(0xd99e72);
  box(0.54, 0.63, 0.33, suit, 0, 1.15, 0, g);
  box(0.55, 0.11, 0.35, mat.yel, 0, 1.22, 0, g);
  cyl(0.18, 0.18, 0.32, skin, 0, 1.62, 0, g);
  cyl(0.23, 0.23, 0.14, mat.yel, 0, 1.83, 0, g);
  cyl(0.28, 0.28, 0.04, mat.yel, 0, 1.76, 0, g);
  v.legs = [-0.13, 0.13].map(x => { const p = box(0.2, 0.72, 0.23, mat.dark, x, 0.76, 0, g); p.geometry.translate(0, -0.36, 0); return p; });
  v.arms = [-0.35, 0.35].map(x => { const p = box(0.16, 0.65, 0.19, suit, x, 1.4, 0, g); p.geometry.translate(0, -0.28, 0); return p; });
  v.suit=suit;v.skin=skin;
  scene.add(g); g.visible = false; return g;
}
function drawGhost(dt,pid,v) {
  if(!v.pos){if(v.ghost)v.ghost.visible=false;return;}
  const g = v.ghost ??= makeGhost(v,pid), t = 1 - Math.exp(-dt * 15), pos=v.pos;
  const oldX = g.position.x, oldZ = g.position.z;
  if (!g.visible) g.position.set(pos.x, pos.jy, pos.z);
  g.position.x += (pos.x - g.position.x) * t;
  g.position.y += (pos.jy - g.position.y) * t;
  g.position.z += (pos.z - g.position.z) * t;
  g.rotation.y += Math.atan2(Math.sin(pos.yaw - g.rotation.y), Math.cos(pos.yaw - g.rotation.y)) * t;
  const stride = Math.hypot(g.position.x - oldX, g.position.z - oldZ);
  v.phase += stride * 10;
  const sw = Math.sin(v.phase) * Math.min(0.58, stride * 16);
  v.legs[0].rotation.x = sw; v.legs[1].rotation.x = -sw;
  v.arms[0].rotation.x = v.carry ? 0.9 : -sw;
  v.arms[1].rotation.x = v.carry ? 0.9 : sw;
  drawGhostItem(v,g); g.visible = true;
}
function visual(pid) {
  if(!visuals.has(pid))visuals.set(pid,blankVisual());
  return visuals.get(pid);
}
function removeVisual(pid) {
  const v=visuals.get(pid); if(!v)return;
  clearCoopItem(v.item);
  if(v.ghost){
    v.ghost.parent?.remove(v.ghost);
    v.ghost.traverse(m=>m.geometry?.dispose());
    v.suit.dispose();v.skin.dispose();
  }
  visuals.delete(pid);
}

function safePose(p,restoring=false) {
  if (!p || !finite(p.x, 100) || !finite(p.z, 100) || !finite(p.yaw, 100000) || !finite(p.jy, 3)) return null;
  if(YARD && restoring && !bunkerContains(G,p.x,p.z,-.2) && !inAnnex(p.x,p.z))p={...p,...recoverYardPosition(p,.45)};
  if(!bunkerContains(G,p.x,p.z,-.2) && !inAnnex(p.x,p.z) && (YARD ? !yardContains(YARD,p.x,p.z,.25) : (p.x<ROOM_LEFT-1.5 || p.x>ROOM_RIGHT+1.5 || p.z<-PLACE.d/2-1.5 || p.z>PLACE.d/2+16)))return null;
  const point = { x: p.x, z: p.z, yaw: p.yaw, jy: Math.max(0, Math.min(2, p.jy)) };
  collide(point, 0.4); return point;
}
function pose() { return { x: P.x, z: P.z, yaw: P.yaw, jy: P.jy }; }
function lineRef(i,part){
  if(!Number.isInteger(i)||lines[i]==null)return null;
  return i===0 ? part : 'line-'+i+'-'+part;
}
function stationRef(s, line) {
  if (s?.trash) return 'trash';
  if (s?.spiceRack) return 'spice-' + s.k;
  if (s?.store) return 'store-' + s.k;
  if (s?.pack || line?.pack) return lineRef((s?.line||line).i,'pack');
  if (s?.bagShelf) return lineRef(s.line.i,'shelf');
  if(validMachineId(s?.data?.machineId))return s.data.machineId;
  return Number.isInteger(s?.k) ? lineRef(s.line?.i,s.k) : null;
}
function resolve(ref) {
  if(validMachineId(ref)){const v=findOwnedMachine(G,ref);return v?lines[v.line]?.st[v.slot]:null;}
  if(typeof ref==='string'&&/^plot-[0-9]{1,2}$/.test(ref))return plots[Number(ref.slice(5))];
  if (Number.isInteger(ref)) return ref>=0&&ref<7 ? lines[0]?.st[ref] : null;
  if (ref === 'pack') return lines[0]?.pack;
  if (ref === 'shelf') return lines[0]?.bagShelf;
  const m=typeof ref==='string' && /^line-([12])-([0-6]|pack|shelf)$/.exec(ref);
  if(m){
    const l=lines[+m[1]];if(!l)return null;
    return m[2]==='pack'?l.pack:m[2]==='shelf'?l.bagShelf:l.st[+m[2]];
  }
  if (typeof ref === 'string' && /^spice-[0-9]{1,3}$/.test(ref)) return rackTargets().find(r => r.k === Number(ref.slice(6)));
  if (typeof ref === 'string' && /^store-[0-9]{1,3}$/.test(ref)) return fixtureTarget(ref);
}
function canReach(p, s) {
  if (!s) return false;
  if(s.plot)return closeTo(p,s,1.85);
  if (s.spiceRack) return spiceRackReach(s,p);
  if (s.store) return !!storageAimScore(s,p,-Math.sin(p.yaw),-Math.cos(p.yaw));
  // Definierade siktpunkter används i klienten; värden avvisar handlingar från andra sidan rummet.
  return closeTo(p, s, 2.45) || Math.hypot(p.x - s.x, p.z - s.z) < 2.45;
}
const frySettings=new Set(['fry_tilt_drain','fry_split_load','fry_pull_rest','fry_full_flush']);
const fryTechniqueParts={setting:['work','out','in'],armFilter:['work','out','in'],
  shake:['work'],peek:['work'],skim:['work'],basketSwap:['out'],secondDip:['out']};
function fryTechniqueIntent(type,a){
  const area=Object.hasOwn(fryTechniqueParts,a.name)&&fryTechniqueParts[a.name];
  if(!area)return null;
  const panel=a.name==='setting'||a.name==='armFilter';
  if(panel && typeof a.enabled!=='boolean')return null;
  if(a.name==='setting'&&!frySettings.has(a.setting))return null;
  return {type,ref:stationRef(a.s),part:panel?partOf(session.sliceAim)||'work':partOf(a.slicePart ?? session.sliceAim),
    name:a.name,...(panel?{enabled:a.enabled}:{}),...(a.name==='setting'?{setting:a.setting}:{})};
}
function guestFryTechnique(g,a,p,s){
  if(!s?.line||s!==s.line.st[3]||s===hostClaim||!fryManualActorFree(s,g.pid))return false;
  const name=a.name, parts=Object.hasOwn(fryTechniqueParts,name)&&fryTechniqueParts[name];
  if(!parts||!parts.includes(a.part))return false;
  const panel=name==='setting'||name==='armFilter';
  if(panel&&typeof a.enabled!=='boolean'||name==='setting'&&!frySettings.has(a.setting))return false;
  const reach=fryingAreas(s).find(area=>area.part===a.part);
  if(!reach)return false;
  const dx=reach.xyz[0]-p.x,dz=reach.xyz[2]-p.z,dist=Math.hypot(dx,dz);
  if(dist>2.65||(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)<dist*.15)return false;
  const previous={target:session.target,sliceAim:session.sliceAim,panel:session.panel};
  try{
    session.target=s;session.sliceAim=a.part;session.panel=panel?s:null;
    return asGuest(g,p,()=>act('fryTechnique',{s,name,setting:a.setting,enabled:a.enabled}));
  }finally{Object.assign(session,previous);}
}
const bagNames = new Set(['hold','release','one','two','swap']);
function baggingIntent(a) {
  if (!bagNames.has(a.name)) return null;
  return {type:'bagTechnique',ref:stationRef(a.s),part:a.name==='swap'?'work':partOf(a.part),name:a.name,
    ...(a.name==='swap'?{index:a.index,expected:a.expected}:{})};
}
function toWire(type, a) {
  if(bulkTypes.has(type))return bulkIntent(type,a);
  if(['farm','farmFinish','farmControl'].includes(type))return {type,ref:'plot-'+a.i,token:a.token,option:a.option,cancel:a.cancel===true};
  if(type==='repairAction')return {type,ref:stationRef(a.s),kind:a.kind,part:a.part,mode:a.mode,delta:a.delta,basis:a.basis};
  if(type==='bagTechnique')return baggingIntent(a);
  if(seasoningActions.has(type))return {type,ref:stationRef(a.s),part:partOf(a.slicePart??session.sliceAim),mode:a.mode};
  if(type==='cellarMash'||type==='cellarConvert')return {type,kind:a.kind,d:a.d};
  if(type==='mashSkill'||type==='convertSkill'||type==='extraSkill'||type==='cellarOrderAccept'||type==='cellarOrderStage')return {type,id:a.id,i:a.i};
  if(cellarMashActions.has(type))return {type,tier:a.tier,i:a.i};
  if(['cellarTransfer','cellarStart'].includes(type))return {type,i:a.i,part:a.part};
  if(['rumourRead','excavateBunker','bunkerReveal'].includes(type))return {type,ref:null};
  if(type==='unlockNode')return {type,id:a.id};
  if(type==='washTechnique')return {type,ref:stationRef(a.s),part:partOf(session.sliceAim),name:a.name,
    washId:a.s?.cur||a.s?.washAside ? coopItemId(a.s.cur||a.s.washAside) : null};
  if(type==='fryTechnique')return fryTechniqueIntent(type,a);
  if(type==='coopPickFixture')return {type,ref:fixtureRef(a.s)};
  if(fixtureMoves.has(type)){
    const ref=type==='moveFurniture'?fixtureRef(a.f):type==='moveStorage'?'store-'+a.index:fixtureRef(a.s);
    return {type,ref,position:a.position||a.pos,reset:a.reset===true};
  }
  if(type==='coopPickHardware')return {type,kind:a.kind,id:a.id,purpose:a.purpose};
  if(gridMoves.has(type)){
    if(type==='buildGridBelt')return {type,path:a.path};
    if(type==='moveGridBelt')return {type,id:a.id,start:a.start};
    if(type==='moveGridArm')return {type,id:a.id,base:a.base};
    if(type==='useGridBelt')return {type,id:a.id,side:a.side};
    return {type,id:a.id,pick:a.pick,source:a.source,drop:a.drop};
  }
  if(type==='plan')return {type,ref:lineRef(a.line,a.k==='cut'?2:3),args:officeArgs(type,a)};
  if (type === 'service') return {type, ref:stationRef(a.s), part:a.refillTub==null?null:'spiceFill', tub:a.refillTub};
  if (type === 'q' && (a.look?.jar || (a.s?.spiceRack && !a.look))) {
    const hand=jarOf(), prior=hand ? [hand.f,hand.n] : null;
    return a.look?.jar ? {type,ref:null,jar:{slot:a.look.i,flavor:a.look.f,rack:a.look.rack},prior}
      : {type,ref:stationRef(a.s),prior};
  }
  return { type, ref: stationRef(a.s, a.line), part: partOf(a.slicePart ?? session.sliceAim),
    look: a.look ? coopItemId(a.look) : null, saleRecipe:type==='q'&&typeof a.saleRecipe==='string'?a.saleRecipe:null, d: (a.step ?? a.d) === -1 ? -1 : 1 };
}
function asGuest(g, p, f) {
  const previous = { pid: session.pid, carry: session.carry, pose: pose() };
  hostPoseDuringGuest=previous.pose;
  const stamp = P.stamp;
  session.pid = g.pid; session.carry = g.carry; Object.assign(P, p); remoteAct = true;
  session.coopToast = (t) => {
    const now = performance.now();
    if (now - g.lastNotice >= 420) { g.lastNotice = now; send('notice', { to: g.id, lease:g.lease, message: t.slice(0, 270) }).catch(()=>{}); }
  };
  try { return f(); }
  finally {
    // Renderloopen placerar bara den lokala spelarens egna varor.
    // Låt aldrig gästens bärda scenobjekt ligga kvar synligt i sin förra position.
    for (const it of g.carry) it.g.visible = false;
    remoteAct = false; hostPoseDuringGuest=null; session.coopToast = null; session.pid = previous.pid; session.carry = previous.carry;
    Object.assign(P, previous.pose, { stamp });
  }
}
const fixtureRef=s=>s?.fixtureId?'fixture-'+s.fixtureId:s?.store?'store-'+s.k:stationRef(s);
function fixtureTarget(ref){
  if(typeof ref==='string'&&/^fixture-[a-z][a-z0-9-]{1,39}$/.test(ref))return furnitureTargets.find(t=>'fixture-'+t.fixtureId===ref);
  if(validMachineId(ref))return resolve(ref);
  if(Number.isInteger(ref)||typeof ref==='string'&&/^line-[12]-[0-5]$/.test(ref)){const s=resolve(ref);return s?.k<6?s:null;}
  if(typeof ref==='string' && /^store-[0-9]{1,3}$/.test(ref))return storeTargets().find(t=>t.k===Number(ref.slice(6)));
}
const fixtureSignature=s=>s.fixtureId?JSON.stringify(G.furniturePositions?.[s.fixtureId]||null):s.store?JSON.stringify([s.id,G.storagePositions?.[s.k]||null]):JSON.stringify(s.data.position||null);
const fixtureBusy=s=>s===session.heldStation || !!(s.fixtureId?furnitureMoveBlock(s):s.store?storageMoveBlock(s):stationMoveBlock(s));
function fixtureNotice(g,message){send('notice',{to:g.id,lease:g.lease,message}).catch(()=>{});}
function guestFixtureAction(g,a,p,now){
  const s=fixtureTarget(a.ref);
  if(!s)return;
  if(a.type==='coopPickFixture'){
    g.picked=null;
    const near=buildCanReach(s,p);
    if(near&&!fixtureBusy(s))g.picked={ref:a.ref,signature:fixtureSignature(s),until:now+180000};
    return;
  }
  if(a.type!==(s.fixtureId?'moveFurniture':s.store?'moveStorage':'moveStation'))return;
  const picked=g.picked;
  if(!picked||picked.ref!==a.ref||picked.until<now){
    fixtureNotice(g,'Pick up the fixture again before placing it.');return;
  }
  if(fixtureBusy(s)||picked.signature!==fixtureSignature(s)){
    g.picked=null;fixtureNotice(g,'This fixture has changed. Pick it up again.');return;
  }
  const pos=a.position, reset=a.reset===true;
  if(!pos||!finite(pos.x,50)||!finite(pos.z,50)||![0,1,2,3].includes(pos.facing))return;
  if(!reset&&[pos.x,pos.z].some(n=>Math.abs(n/FACTORY_GRID.cell-Math.round(n/FACTORY_GRID.cell))>.001))return;
  const dest=reset?(s.fixtureId?defaultFurniturePosition(s):s.store?defaultStoragePosition(s.k):defaultStationPosition(s)):pos;
  if(!dest)return;
  if(Math.hypot(p.x-dest.x,p.z-dest.z)>4.8){fixtureNotice(g,'Walk closer to the placement spot.');return;}
  if(asGuest(g,p,()=>act(a.type,{s,f:s,index:s.k,position:pos,pos,reset}))){
    g.picked=null;
    checkpoint();
    if(performance.now()-sendAt>=240)snapshot();
  }
}
function placementPlayers(){
  if(coopRole==='host')return [
    ...(hostPoseDuringGuest?[hostPoseDuringGuest]:[]),
    ...activeGuests().filter(g=>g.pid!==session.pid).map(g=>g.pos).filter(Boolean),
  ];
  return [...visuals.values()].map(v=>v.pos).filter(Boolean);
}
function validShakerHold(s, a, p) {
  if (!s?.d || !aimedSeasoning(s) || a.part !== 'spiceFill' || !Number.isInteger(a.tub) || a.tub !== s.data.sel ||
      s === session.heldStation || !canReach(p,s)) return false;
  const [x,,z] = seasonControls(s)[0].xyz;
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  return d <= 2.45 && (-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz) >= d*.3;
}
function guestOfficeAction(g,a,p){
  const type=a.type, args=officeArgs(type,a.args);
  const lab=labAction(type), experimental=type==='startResearch'&&researchById(args?.id)?.experimental;
  const atBench=experimental&&prototypeTarget&&Math.hypot(p.x-prototypeTarget.sx,p.z-prototypeTarget.sz)<=2.35;
  const post=type==='pickParcels'&&mailboxLayout(PLACE);
  if(!args||!(post?mailboxReach(PLACE,p):lab?labReach(p):experimental?atBench:officeReach(p)))return fixtureNotice(g,post?'Go to the mailbox to collect deliveries.':lab?'Use the Seasoning Lab to do that.':experimental?'Use the Prototype Bench to do that.':'Use the office computer to do that.');
  if(!(sellingOfficeAction(type)?a.basis===sellingOfficeVersion(G,args.id):validOfficeVersion(a.basis,lab?labVersion(G):officeVersion(G)))){
    fixtureNotice(g,'The factory account or deliveries changed. Review the current office screen and try again.');
    return;
  }
  if(type==='buyPotatoes' && !partOpen('variety',args.variety))return;
  if(type==='buySupply' && args.item==='spice' && !partOpen('flavor',args.f))return;
  if((type==='buySeeds'||type==='fieldVar') && !partOpen('variety',args.v))return;
  if(args.line!==undefined&&!lines[args.line])return;
  if(Number.isInteger(args.k)){
    if(args.machineId){const v=findOwnedMachine(G,args.machineId);args.s=v&&v.line===args.line?lines[v.line]?.st[v.slot]:null;}else args.s=lines[args.line]?.st[args.k];
    if(!args.s)return;
    delete args.k;
  }
  const prev=session.panel;
  try{
    session.panel=lab?labTarget:experimental?prototypeTarget:'office'; officeRemote=type;
    asGuest(g,p,()=>act(type,args));
  }finally{officeRemote=null;session.panel=prev;}
  checkpoint();
  if(performance.now()-sendAt>=240)snapshot();
}
const nearTile=(p,t,d)=>validTile(t)&&Math.hypot(p.x-meter(t[0]),p.z-meter(t[1]))<=d;
const gridId=id=>Number.isSafeInteger(id)&&id>0;
const hardwarePick=(kind,id)=>{
  if(!gridId(id))return null;
  if(kind==='arm'){
    const a=gridArms().find(x=>x.id===id);
    return a&&{anchors:[a.base],signature:JSON.stringify(a)};
  }
  if(kind==='belt'){
    const b=byBelt.get(id);
    return b&&{anchors:[b.rec.path[0],b.rec.path.at(-1)],signature:JSON.stringify(b.rec.path)};
  }
  return null;
};
function guestHardwareAction(g,a,p,now){
  const type=a.type;
  if(bulkTypes.has(type)){
    const intent=bulkIntent(type,a);if(!intent)return;
    const prev=session.panel;
    try{session.panel=null;asGuest(g,p,()=>act(type,{...intent,remote:true}));}
    finally{session.panel=prev;}
    checkpoint();snapshot();return;
  }
  if(type==='coopPickHardware'){
    g.hardware=null;
    const h=hardwarePick(a.kind,a.id);
    if(h?.anchors.some(t=>nearTile(p,t,2.85)))g.hardware={
      kind:a.kind,id:a.id,signature:h.signature,purpose:a.purpose==='program'?'program':'move',until:now+180000};
    return;
  }
  let args;
  if(type==='useGridBelt'){
    if(!gridId(a.id)||!['in','out'].includes(a.side))return;
    args={id:a.id,side:a.side};
  }else if(type==='buildGridBelt'){
    if(!Array.isArray(a.path)||a.path.length<FACTORY_GRID.minCells||a.path.length>FACTORY_GRID.maxCells||
      !a.path.every(validTile)||!a.path.some(t=>nearTile(p,t,5.65)))return;
    args={path:a.path};
  }else{
    const kind=type==='moveGridBelt'?'belt':'arm', h=hardwarePick(kind,a.id), held=g.hardware;
    const purpose=type==='programGridArm'?'program':'move';
    if(!held||held.id!==a.id||held.kind!==kind||held.purpose!==purpose||held.signature!==h?.signature||held.until<now)
      return fixtureNotice(g,'This equipment has changed. Select it again.');
    if(type==='moveGridBelt'){
      // An existing long belt can be grabbed by either end.
      const last=h.anchors[1], start=h.anchors[0];
      if(!validTile(a.start)||![a.start,[a.start[0]+last[0]-start[0],a.start[1]+last[1]-start[1]]].some(t=>nearTile(p,t,5.65)))return;
      args={id:a.id,start:a.start};
    }else if(type==='moveGridArm'){
      if(!nearTile(p,a.base,5.65))return;
      args={id:a.id,base:a.base};
    }else{
      const d=a.drop, src=a.source;
      const stationPoint=x=>!!resolveStationAddress(lines,x);
      if(!nearTile(p,h.anchors[0],8.5)||!validTile(a.pick)||(src!=null&&!stationPoint(src))||
        !(d?.kind==='station'&&stationPoint(d)||d?.kind==='belt'&&validTile(d.tile)&&gridId(d.id)))return;
      const drop=d.kind==='station'?{kind:d.kind,...copyStationAddress(d)}:{kind:d.kind,id:d.id,tile:d.tile};
      args={id:a.id,pick:a.pick,source:src?copyStationAddress(src):null,drop};
    }
  }
  if(asGuest(g,p,()=>act(type,args))){
    if(type!=='useGridBelt'&&type!=='buildGridBelt')g.hardware=null;
    checkpoint();
    if(performance.now()-sendAt>=110)snapshot();
  }
}
function guestAction(g, a, p, dt, now, office=false) {
  if(office)return guestOfficeAction(g,a,p);
  const type=a.type;
  if(type==='coopPickHardware'||gridMoves.has(type)||bulkTypes.has(type))return guestHardwareAction(g,a,p,now);
  if(type==='coopPickFixture'||fixtureMoves.has(type))return guestFixtureAction(g,a,p,now);
  if(cellarMashActions.has(type)){
    asGuest(g,p,()=>act(type,{kind:a.kind,d:a.d,id:a.id,tier:a.tier,i:a.i}));checkpoint();snapshot();return;
  }
  if(['cellarTransfer','cellarStart'].includes(type)){asGuest(g,p,()=>act(type,{i:a.i,part:a.part}));checkpoint();snapshot();return;}
  if(['rumourRead','excavateBunker','bunkerReveal'].includes(type)){asGuest(g,p,()=>act(type,{}));checkpoint();snapshot();return;}
  if(type==='q'&&a.ref==='trash'&&a.look==null){
    if(trashAim(p)){asGuest(g,p,()=>act('q',{s:trashTarget}));checkpoint();snapshot();}
    return;
  }
  if(type==='unlockNode'){
    if(typeof a.id!=='string'||!(/^[a-z0-9_]{1,48}$/i).test(a.id))return;
    const person=G.players[g.pid], prior=(person.nodes||[]).slice(), notices=[];
    asGuest(g,p,()=>{session.coopToast=t=>notices.push(t);act('unlockNode',{id:a.id});});
    if((person.nodes||[]).length>prior.length&&!checkpoint()){
      person.nodes=prior;
      send('notice',{to:g.id,lease:g.lease,message:'Skill not purchased because this factory could not save.'}).catch(()=>{});
      return;
    }
    for(const notice of notices)send('notice',{to:g.id,lease:g.lease,message:notice.slice(0,270)}).catch(()=>{});
    snapshot();
    return;
  }
  const s = resolve(a.ref);
  const useStockTable=type==='q'&&s?.k===6&&a.part==='in'&&s.line.stockTable;
  const reach=useStockTable
    ? buildCanReach(useStockTable,p) && session.heldStation!==useStockTable
    : canReach(p,s)&&s!==session.heldStation;
  if ((a.ref !== null || type!=='q') && !reach) return;
  if (s?.spiceRack && type !== 'q') return;
  if(['farm','farmFinish','farmControl'].includes(type)){
    if(!s?.plot)return;
    if(type==='farmFinish'&&g.posing?.a?.type==='farm'&&g.posing.a.token===a.token)g.posing.a=null;
    asGuest(g,p,()=>act(type,{i:s.i,dt,token:a.token,option:a.option,cancel:a.cancel}));
    if(type!=='farm'&&performance.now()-sendAt>=65){checkpoint();snapshot();}
  } else if(type==='repairAction'){
    if(!s?.data||!s.d||typeof a.basis!=='string'||a.basis.length>140)return;
    asGuest(g,p,()=>act(type,{s,kind:a.kind,part:a.part,mode:a.mode,delta:a.delta,basis:a.basis}));
    checkpoint();snapshot();
  } else if (type==='reserveBags') {
    if (s?.bagShelf) asGuest(g,p,()=>act(type,{s}));
  } else if (type === 'q') {
    if (a.jar != null || (s?.spiceRack && a.look == null)) {
      const current=G.players[g.pid]?.jar || null;
      // Two presses before the next snapshot must not turn a pickup into a return.
      if (Object.hasOwn(a,'prior') && (current
        ? !Array.isArray(a.prior) || a.prior[0]!==current.f || a.prior[1]!==current.n
        : a.prior!==null)) return;
      if (a.jar == null) {
        asGuest(g,p,()=>act('q',{s}));
      } else {
        const {slot,flavor,rack}=a.jar;
        if (!Number.isSafeInteger(slot) || !Number.isSafeInteger(flavor)) return;
        updateSpiceRacks();
        const slots=jarSpots();
        const exact=slots.find(j=>j.i===slot && j.f===flavor);
        // Older clients sent no shelf ID. New clients preserve which shelf was aimed at.
        const target=rackTargets().find(r=>r.k===(rack ?? exact?.rack));
        if (!spiceRackReach(target,p)) return;
        const possible=slots.filter(j=>j.rack===target.k && j.f===flavor &&
          Math.hypot(p.x-j.g.position.x,p.z-j.g.position.z)<=2.5);
        const look=possible.find(j=>j===exact) || possible[0];
        if (look && spiceOf(flavor)>0) asGuest(g,p,()=>act('q',{look}));
        else if (current?.f===flavor) asGuest(g,p,()=>act('q',{look:{jar:true,f:flavor}}));
        else fixtureNotice(g,'That seasoning just ran out. Try another jar or order more at the office.');
      }
      if(performance.now()-sendAt>=110)snapshot();
      return;
    }
    // Samma potatis kan ha tagits av värden i ramen innan. Aldrig fall tillbaka till ett annat föremål.
    const look = a.look == null ? null : loose.find(it => coopItemId(it) === a.look);
    if (a.look != null && (!look || Math.hypot(p.x - look.g.position.x, p.z - look.g.position.z) > 2.6)) return;
    asGuest(g,p, () => act('q', { s, slicePart: partOf(a.part), look, saleRecipe:typeof a.saleRecipe==='string'&&a.saleRecipe.length<=100?a.saleRecipe:null }));
  } else if(type==='washTechnique'){
    const it=s?.cur||s?.washAside;
    if(!aimedChecking(s)||a.part!=='work'||!it||a.washId!==coopItemId(it)||!washActorFree(s,g.pid))return;
    if(!['turn','angle','spot','batch','accept','reject','defer','recall'].includes(a.name))return;
    const {xyz:[x,,z]}=checkingAreas(s).find(area=>area.part==='work');
    const dx=x-p.x,dz=z-p.z,dist=Math.hypot(dx,dz);
    if(dist>2.65||(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)<dist*.15)return;
    if(asGuest(g,p,()=>act('washTechnique',{s,name:a.name}))&&performance.now()-sendAt>=65)snapshot();
  } else if(type==='bagTechnique'){
    const {name,part,index,expected}=a;
    if(!bagNames.has(name))return;
    if(name==='swap' ? s!==s?.line?.pack || !Number.isInteger(index) || index<0 || index>=12 ||
        typeof expected !== 'number' || !Number.isFinite(expected)
      : !bagRoundAt(s) || s!==s?.line?.st[5] ||
        !['work','out'].includes(part) || (part==='out' && !['one','two'].includes(name)))return;
    asGuest(g,p,()=>act('bagTechnique',{s,name,part,index,expected}));
    if(performance.now()-sendAt>=65)snapshot();
  } else if(type==='fryTechnique'){
    if(guestFryTechnique(g,a,p,s)&&performance.now()-sendAt>=110)snapshot();
  } else if (type === 'work' && s && !s.store && !s.pack && !s.bagShelf && (!aimedBench(s) || aimedWork(partOf(a.part)))) {
    if (hostClaim !== s && !s.svcPid && !timedSeasoning(s) && fryManualActorFree(s,g.pid) && bagActorFree(s,g.pid)) asGuest(g,p, () => act('work', { s, dt }));
  } else if(seasoningActions.has(type) && timedSeasoning(s) && hostClaim!==s){
    const part=partOf(a.part), mode=a.mode;
    if(type==='seasoningRescue' ? part!=='out'||!['taste','pinch','blend'].includes(mode)
      : !aimedWork(part) || type==='seasoningMode'&&!['passes','blend'].includes(mode))return;
    if(s.seasoningRound && s.seasoningRound.pid!==g.pid && type!=='seasoningRescue')return;
    if(s.svcPid && s.svcPid!==g.pid)return;
    asGuest(g,p,()=>act(type,{s,part,mode,remote:true}));
    if(performance.now()-sendAt>=65)snapshot();
  } else if ((type === 'peelWorkStart' || type === 'peelTechnique') &&
      aimedPeeling(s) && a.part === 'work' && hostClaim !== s) {
    asGuest(g,p, () => act(type, { s, step: a.d === -1 ? -1 : 1 }));
  } else if (type === 'crank' && s?.d && hostClaim !== s) {
    asGuest(g,p, () => act('crank', { s, now: now / 1000 }));
  } else if (type === 'sliceRefine' && s?.k === 2 && a.part === 'out' && hostClaim !== s) {
    asGuest(g,p, () => act('sliceRefine', { s, slicePart: 'out' }));
  } else if (type === 'repair' && s?.d && isAuto(s) && s.broken) {
    asGuest(g,p,()=>act(type,{s,dt}));
  } else if (type === 'service' && (a.tub==null || validShakerHold(s,a,p))) {
    asGuest(g,p,()=>{if(serviceKind(s,a.tub??null))act(type,{s,dt,refillTub:a.tub});});
  } else if (type === 'plan' && [2,3].includes(s?.k)) {
    const args=officeArgs(type,a.args);
    if(args&&args.line===s.line.i&&args.k===(s.k===2?'cut':'fry'))asGuest(g,p,()=>act(type,args));
  } else if (type === 'step' && s?.k === 4) {
    // Keep an in-progress pour on the selected compartment.
    if (s.svcPid) return;
    asGuest(g,p, () => act('step', { s, d: a.d === -1 ? -1 : 1, part:partOf(a.part), remote:true }));
  } else if ((type === 'packStep' || type === 'pack') && s?.pack) {
    asGuest(g,p, () => act(type, { line: s.line, dt }));
  }
}
function dispatch(type, a) {
  if(type==='coopRegisterGuest') return coopRole==='host' || (coopRole==='guest' && !begun && a.pid===guestPid && !a.remove);
  if (type === 'coopSync') return coopRole === 'guest';
  if (!begun) return false;
  if (!connected || closing || hostSuspended || committedMove) return false;
  if (remoteAct) return actorActions.has(type)||fixtureMoves.has(type)||gridMoves.has(type)||officeRemote===type;
  // A hidden host has no local controls; automatic world work and signed guest actions still run.
  if (document.hidden) return coopRole==='host' && coopCanSimulate() && (hostWorld.has(type) || type==='seasoningDoseEnd');
  if (coopRole === 'host') {
    if (guestHeld.has(type)) {
      if (a.s?.svcPid && a.s.svcPid !== session.pid || !fryManualActorFree(a.s)||!washActorFree(a.s)||!bagActorFree(a.s)) return false;
      if(a.s?.seasoningRound && a.s.seasoningRound.pid!==session.pid)return false;
      hostClaim = a.s || a.line?.pack || (type==='farm'?plots[a.i]:null);
    }
    if (type === 'step' && a.s?.svcPid) return false;
    if(fixtureMoves.has(type)){if(session.factoryEdit==='furniture')return true;return false;}
    if (actorActions.has(type) || hostWorld.has(type)) return true;
    if (starterCoopActions.has(type)||coopOfficeActions.has(type)||gridMoves.has(type)||type==='move') return true;
    toast('This upgrade is not available in multiplayer factories yet.');
    return false;
  }
  if (!guestActive()) return false;
  if(bulkTypes.has(type)){
    if((type==='bulkBuild'||type==='machineBuild')?!session.factoryEdit:!!session.factoryEdit||!!session.panel)return false;
    const intent=bulkIntent(type,a);if(!intent)return false;
    const packet={to:peer,n:++seq,h:peerEpoch,p:pose(),a:intent};
    fixtureSend=fixtureSend.catch(()=>{}).then(()=>send('fixture',packet));
    return true;
  }
  if(coopOfficeActions.has(type)&&!(type==='plan'&&session.panel!=='office')){
    const lab=labAction(type),atBench=type==='startResearch'&&session.panel?.prototypeBench;
    const post=type==='pickParcels'&&mailboxLayout(PLACE);
    const atOffice=type==='pickParcels'?(!session.panel&&session.target==='office'):session.panel==='office';
    const args=officeArgs(type,{...a,k:a.s?.k??a.k,line:a.s?.line?.i??a.line,machineId:a.s?.data?.machineId});
    if(!args||!(post?!session.panel&&session.target?.mailbox&&mailboxReach(PLACE,P):lab?session.panel===labTarget&&labReach(P):atBench||atOffice&&officeReach(P)))return false;
    const packet={to:peer,n:++seq,h:peerEpoch,p:pose(),a:{type,args,basis:lab?labVersion(G):sellingOfficeAction(type)?sellingOfficeVersion(G,args.id):type==='pickParcels'||atBench?officeVersion(G):session.coopOfficeVersion}};
    officeSend=officeSend.catch(()=>{}).then(()=>send('office',packet));
    return true;
  }
  if(fixtureAction(type)){
    const mode=session.factoryEdit;
    if(type==='coopPickHardware'){
      if(a.purpose==='program'?!!mode:mode!=='furniture'&&mode!=='arm-move')return false;
    }else if(gridMoves.has(type)){
      const modeByType={buildGridBelt:'belt',moveGridBelt:'belt-move',moveGridArm:'arm-move',programGridArm:'arm',useGridBelt:null};
      if((mode??null)!==modeByType[type])return false;
    }else if(mode!=='furniture')return false;
    const packet={to:peer,n:++seq,h:peerEpoch,p:pose(),a:toWire(type,a)};
    // Lyft och placering måste nå värden i den ordningen även om signeringen tar olika lång tid.
    fixtureSend=fixtureSend.catch(()=>{}).then(()=>send('fixture',packet));
    return true;
  }
  if(type==='repairAction'||type==='farmFinish'||type==='farmControl'){
    const packet={to:peer,n:++seq,h:peerEpoch,p:pose(),a:toWire(type,a)};
    baggingSend=baggingSend.catch(()=>{}).then(()=>send('input',packet));
    return false;
  }
  if(type==='bagTechnique'){
    const aWire=baggingIntent(a);
    if(!aWire)return false;
    const packet={to:peer,n:++seq,h:peerEpoch,p:pose(),a:aWire};
    baggingSend=baggingSend.catch(()=>{}).then(()=>send('input',packet));
    return false;
  }
  if(seasoningActions.has(type)||cellarMashActions.has(type)||['cellarTransfer','cellarStart'].includes(type)){
    const packet={to:peer,n:++seq,h:peerEpoch,p:pose(),a:toWire(type,a)};
    seasoningSend=seasoningSend.catch(()=>{}).then(()=>send('input',packet));
    return false;
  }
  if (guestHeld.has(type)) {
    if (type === 'service' && a.refillTub != null && (!aimedSeasoning(a.s) || session.sliceAim !== 'spiceFill')) return false;
    wantsWork = toWire(type, a);
  } else if (guestPress.has(type)) {
    const packet=toWire(type,a);
    if(!packet)return false;
    send('input', { to: peer, n: ++seq, h: peerEpoch, p: pose(), a: packet }).catch(()=>{});
  }
  return false;
}
async function receivePacket(packet) {
  try{
    const verified=await verifyPacket(room,packet,coopRole==='guest'?invitedHostKey:null);
    if(verified)receive(verified.m,verified.fingerprint);
  }catch{/* malformed broadcast; ignore */}
}
const freshRx=()=>({pose:0,input:0,fixture:0,office:0,heartbeat:0,leave:0});
function acceptGuest(m,fp,now,expandedWire){
  let g=guests.get(fp);
  if(g && occupied(g) && g.id!==m.from){
    send('duplicate',{to:m.from}).catch(()=>{});return;
  }
  if((!g||!occupied(g)) && activeGuests().length>=MAX_PLAYERS-1){
    send('full',{to:m.from}).catch(()=>{});return;
  }
  if(!g){
    const prior=seats.get(fp);
    const useFirst=!seats.size && !(G.players.p2?.carry?.length || G.players.p2?.nodes?.length || Object.keys(G.players.p2?.xp||{}).length);
    const pid=prior || (useFirst?'p2':'p'+(Math.max(1,...Object.keys(G.players).filter(k=>/^p[0-9]+$/.test(k)).map(k=>Number(k.slice(1))))+1));
    act('coopRegisterGuest',{pid});
    g={pid,id:null,seenAt:0,epoch:-1,paused:false,rx:freshRx(),pos:safePose(G.players[pid]?.at,true),
      carry:(G.players[pid]?.carry||[]).map(o=>{const it=itemFrom(o);it.g.visible=false;return it;}),
      edge:[],posing:null,lastInputAt:0,lastNotice:0};
    seats.set(fp,pid);guests.set(fp,g);
    if(!checkpoint()){
      guests.delete(fp);if(!prior){seats.delete(fp);act('coopRegisterGuest',{pid,remove:true});}
      for(const it of g.carry)clearCoopItem(it);
      send('storageUnavailable',{to:m.from}).catch(()=>{});return;
    }
  }
  if(g.id!==m.from || !occupied(g)){
    releaseGuest(g);g.id=m.from;g.epoch=-1;g.rx=freshRx();
  }
  if(m.e<g.epoch)return;
  g.epoch=m.e;g.seenAt=now;g.lease=m.proof;g.expandedWire=expandedWire;
  syncHostClock();
  send('accept',{to:g.id,pid:g.pid,proof:m.proof,paused:hostSuspended,factoryName:session.factoryName}).then(()=>{if(performance.now()-sendAt>=250)snapshot();}).catch(()=>{});
  setHealth();
}
function receiveGuest(m,fp,now){
  if(m.kind==='hello'){
    let entry=claims.get(m.from);
    if(!entry||entry.fp!==fp||entry.expires<now){
      if(claims.size>=24)claims.delete(claims.keys().next().value);
      entry={fp,proof:randomHex(24),expires:now+12000,expandedWire:m.expandedWire===true};claims.set(m.from,entry);
    }
    send('challenge',{to:m.from,proof:entry.proof,premises:PREMISES_ID}).catch(()=>{});return;
  }
  if(m.to!==player)return;
  if(m.kind==='claim'){
    const claim=claims.get(m.from);
    if(!claim||claim.fp!==fp||claim.expires<now||m.proof!==claim.proof)return;
    claims.delete(m.from);acceptGuest(m,fp,now,claim.expandedWire);return;
  }
  const g=guests.get(fp);
  if(!g || g.id!==m.from || !occupied(g) || m.lease!==g.lease || m.e<g.epoch)return;
  if(m.e>g.epoch){g.epoch=m.e;g.edge.length=0;g.posing=null;}
  const n=m.n;
  if(!Number.isSafeInteger(n)||!(n>0))return;
  if(m.kind==='leave'){
    if(n<=Math.max(g.rx.leave,g.rx.heartbeat))return;
    releaseGuest(g);syncHostClock();checkpoint();setHealth();return;
  }
  if(m.kind==='heartbeat'){
    if(n<=g.rx.heartbeat)return;
    g.rx.heartbeat=n;g.seenAt=now;g.paused=!!m.paused;
    if(g.paused){g.edge.length=0;g.posing=null;releaseFryPlayer(g.pid);}
    setHealth();return;
  }
  if(hostSuspended||g.paused||m.h!==epoch||!['pose','input','fixture','office'].includes(m.kind)||n<=g.rx[m.kind])return;
  const p=safePose(m.p);if(!p)return;
  g.rx[m.kind]=n;g.seenAt=now;
  if(m.kind==='pose'){
    g.pos=p;g.posing={p,a:guestHeld.has(m.a?.type)?m.a:null,at:now};
  }else if(m.kind==='office'){
    if(coopOfficeActions.has(m.a?.type)&&g.edge.length<8)g.edge.push({p,a:m.a,at:now,office:true});
  }else if(m.kind==='fixture'){
    if(fixtureAction(m.a?.type)&&g.edge.length<8)g.edge.push({p,a:m.a,at:now,fixture:true});
  }else if(guestPress.has(m.a?.type)&&(m.a.type==='seasoningDoseEnd'||m.a.type==='farmFinish'||(m.a.type==='bagTechnique'&&m.a.name==='release')||now-g.lastInputAt>30)&&g.edge.length<8){
    g.edge.push({p,a:m.a,at:now});g.lastInputAt=now;
  }
}
const assembleState=makeStateAssembler();
function receive(m,fp) {
  if(m.from===player||closing||!connected||!Number.isSafeInteger(m.e))return;
  const now=performance.now();
  if(coopRole==='host')return receiveGuest(m,fp,now);
  if(m.to===player){
    if(m.kind==='challenge'){
      if(!/^[a-f0-9]{48}$/.test(m.proof||''))return;
      if(alignGuestPremises(m.premises))return;
      ownerClaim={id:m.from,proof:m.proof};
      send('claim',{to:m.from,proof:m.proof}).catch(()=>{});
      return;
    }
    if(m.kind==='full'&&!begun){
      announce('This room is full (5 players). Waiting for a free place.');return;
    }
    if(m.kind==='duplicate'&&!begun){announce('You are already connected in another tab. Close it to join here.');return;}
    if(m.kind==='storageUnavailable'&&!begun){announce('Host could not save this factory. Try again after checking browser storage.');return;}
    if(m.kind==='accept'){
      const expected=ownerClaim;
      if(!expected||expected.id!==m.from||expected.proof!==m.proof||!/^p[2-9][0-9]*$|^p1[0-9]+$/.test(m.pid))return;
      guestPid=m.pid; guestLease=m.proof;session.pid=guestPid;
      if(typeof m.factoryName==='string')session.factoryName=m.factoryName.trim().slice(0,40);
      if(!begun)act('coopRegisterGuest',{pid:guestPid});
      ownerClaim=null;
      if(peer!==m.from||left){
        rxRevision=0;peerEpoch=-1;rxSeq={pose:0,input:0,heartbeat:0,leave:0};left=false;
        restoreGuestPosition=true;clearControls();
      }
      peer=m.from;seenAt=now;peerPaused=!!m.paused;peerLifecycle(m);setHealth();return;
    }
  }
  const broadcast=m.to==null&&['state','statePart','heartbeat'].includes(m.kind);
  if(!peer||m.from!==peer||left||(!broadcast&&(m.to!==player||m.lease!==guestLease))||!peerLifecycle(m))return;
  if(m.kind==='leave'){
    if(!Number.isSafeInteger(m.n)||m.n<=Math.max(rxSeq.leave,rxSeq.heartbeat))return;
    rxSeq.leave=m.n;left=true;clearControls();setHealth();return;
  }
  if(coopRole==='guest'&&m.kind==='notice'&&typeof m.message==='string'){toast(m.message.slice(0,270));return;}
  if (m.kind === 'heartbeat') {
    if (!Number.isSafeInteger(m.n) || m.n <= rxSeq.heartbeat) return;
    rxSeq.heartbeat = m.n; seenAt = now;
    if (peerPaused !== !!m.paused) { peerPaused = !!m.paused; clearControls(); }
    setHealth();
    return;
  }
  if(m.kind==='statePart'){
    if(m.n<=rxRevision)return;
    assembleState(m).then(frame=>{
      if(frame)receive({...frame,from:m.from,e:m.e,kind:'state'},fp);
    }).catch(()=>{});
    return;
  }
  if (m.kind === 'state' && m.snapshot?.players?.[guestPid] && Array.isArray(m.snapshot?.carry?.[guestPid]) && Number.isSafeInteger(m.n) && m.n > rxRevision) {
    if(alignGuestPremises(m.snapshot.premises))return;
    peerPaused = false;
    if (!begun) beginGame();
    act('coopSync', { snapshot:m.snapshot });
    rxRevision = m.n; seenAt = snapshotAt = now; ghostPos = safePose(m.p);
    ghostCarry = m.snapshot?.carry?.p1?.[0] || null;
    const peers=Array.isArray(m.roster) ? m.roster.slice(0,MAX_PLAYERS-1) : [];
    playerCount=1+peers.length;
    const visible=new Set(['p1']);
    Object.assign(visual('p1'),{pos:ghostPos,carry:ghostCarry});
    for(const other of peers){
      if(other.pid===guestPid || !/^p[0-9]+$/.test(other.pid))continue;
      visible.add(other.pid);Object.assign(visual(other.pid),{pos:safePose(other.p),carry:other.c});
    }
    for(const pid of visuals.keys())if(!visible.has(pid))removeVisual(pid);
    if(restoreGuestPosition){
      restoreGuestPosition=false;
      const current=G.players[guestPid]?.at;
      const at=(!current?.prem||current.prem===PREMISES_ID)?safePose(current,true):null;
      if(at)Object.assign(P,at,{pitch:G.players[guestPid].at.pitch||0});
    }
    setHealth();
  }
}

export function tickCoop(dt, now, visible=true) {
  if (!coopRole) return;
  if(coopRole==='host'&&begun&&now-checkpointAt>=1000)checkpoint();
  if(coopRole==='host'){
    if(!visible && now-heartbeatAt>=HEARTBEAT_MS) heartbeat();
    const online=activeGuests(), present=new Set();
    const stationClaims=new Map(hostClaim ? [[hostClaim,'p1']] : []);
    const liveShaker = (g,s) => g && !g.paused && G.players[g.pid]?.jar?.n > 0 && g.posing?.a?.type === 'service' &&
      now-g.posing.at<SPICE_HELD_MS && resolve(g.posing.a.ref)===s && validShakerHold(s,g.posing.a,g.posing.p);
    for(const l of lines)for(const s of l.st){
      const op=s.seasoningRound?.pid;
      if(!op||op==='p1')continue;
      const guest=online.find(g=>g.pid===op);
      if(!guest||guest.paused||!guest.pos||!canReach(guest.pos,s))abortSeasoningRound(s,op);
    }
    for(const l of lines){const bag=l.st[5], bagPid=bag.bagRound?.pid;
    if (bagPid==='p1' && !canReach(P,bag)) releaseBagPlayer(bag,bagPid);
    if(bagPid && bagPid!=='p1'){
      const player=online.find(g=>g.pid===bagPid);
      if(!player||player.paused||!player.pos||!canReach(player.pos,bag)) releaseBagPlayer(bag,bagPid);
    }
    }
    for(const l of lines)for(const s of l.st) if(s.svcPid && s.svcPid !== 'p1' &&
        (!coopCanSimulate() || !liveShaker(online.find(g=>g.pid===s.svcPid),s))) stopShakerRefill(s,s.svcPid);
    if(begun&&coopCanSimulate())for(const g of online){
      if(g.paused)continue;
      for(const {p,a,at,fixture,office} of g.edge.splice(0))if(now-at<(fixture||office?2200:QUEUED_MS))guestAction(g,a,p,dt,now,office);
      if(g.posing?.a && now-g.posing.at<HELD_MS){
        const a=g.posing.a, s=resolve(a.ref), claim=stationClaims.get(s);
        if(s && !claim && canReach(g.posing.p,s) && (!s.svcPid || s.svcPid===g.pid) && fryManualActorFree(s,g.pid) && washActorFree(s,g.pid) && bagActorFree(s,g.pid) &&
            (a.type !== 'service' || a.tub==null || liveShaker(g,s))){
          stationClaims.set(s,g.pid);guestAction(g,a,g.posing.p,dt,now);
        }
      }
    }
    if(visible){
      for(const g of online){
        present.add(g.pid);Object.assign(visual(g.pid),{pos:g.pos,carry:g.carry[0]?itemRec(g.carry[0]):null});
      }
      for(const pid of visuals.keys())if(!present.has(pid))removeVisual(pid);
    }
    const timingActive=G.field?.plots.some(d=>d.work)||lines.some(l=>l.st.some(s=>(s.seasoningRound && s.seasoningRound.pid!=='p1')||(s.k===0&&s.washPid&&!washActorFree(s,'__idle'))||!!s.bagRound));
    if(now-sendAt>=(timingActive?125:330)&&online.length)snapshot();
  }
  hostClaim = null;
  if (coopRole === 'guest') {
    const active = guestActive();
    if (!active && lastGuestActive) clearControls();
    lastGuestActive = active;
    const s = wantsWork ? JSON.stringify(wantsWork) : '';
    const p=pose(), moved=!sentPose||Math.hypot(p.x-sentPose.x,p.z-sentPose.z)>.035
      ||Math.abs(p.yaw-sentPose.yaw)>.035||Math.abs(p.jy-sentPose.jy)>.035;
    const interval=playerCount>2 && wantsWork?.ref!==3?420:115;
    if(active && (s!==sentWork || (moved||wantsWork) && now-poseAt>interval)){
      poseAt=now;sentPose=p;sentWork=s;
      send('pose',{to:peer,n:++seq,h:peerEpoch,p,a:wantsWork}).catch(()=>{});
    }
    wantsWork = null;
  }
  if (now - lastHealthAt > 600) { lastHealthAt = now; setHealth(); }
  if(coopRole==='guest'&&(!receiving()||left))for(const pid of visuals.keys())removeVisual(pid);
  if(visible)for(const [pid,v] of visuals)drawGhost(dt,pid,v);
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
function maintainRoomCode(){
  if(!connected||closing||codeOpening||Date.now()<codeNextAttempt)return;
  void publishRoomCode();
}
async function publishRoomCode(){
  if(!connected||closing||!identity||codeOpening)return;
  codeOpening=true;
  const before=roomCodeHandle;
  try{
    if(before){
      const renewed=await before.renew();
      if(renewed===false||renewed===null)throw Error('Room lease no longer active');
    }else{
      lobbyMenu.setRoomCode({status:'Preparing this factory’s join code…'});
      const handle=await openRoomCode({invitation:{room,host:identity.fingerprint},identity,preferredCode:savedJoinCode(room)});
      if(closing){void handle.close();return;}
      roomCodeHandle=handle;
    }
    codeNextAttempt=Date.now()+25000;
    lobbyMenu.setRoomCode({code:roomCodeHandle.code,status:'Your friends can reuse this code whenever you host this factory.'});
  }catch(error){
    roomCodeHandle=null;
    const full=error?.kind==='capacity';
    codeNextAttempt=full?Infinity:Date.now()+(error?.kind==='rate'?65000:12000);
    lobbyMenu.setRoomCode({code:savedJoinCode(room),
      status:full?'This browser already has too many factory codes. You can still invite with a link.':'Join code is temporarily offline. Retrying…'});
  }finally{codeOpening=false;}
}
export function initCoop(start, backgroundStep){
  if(coopRole==='host'&&backgroundStep)backgroundHostClock=makeBackgroundHostClock(backgroundStep);
  const knownFactory=coopRole==='host'?activeSaveFactory():null;
  lobbyMenu=initCoopMenu({
    role:coopRole,available:coopAvailable,saveLibrary:!coopRole,
    onJoin:({room,host})=>{
      const target=new URL(coopLink(room,host));
      target.searchParams.set('coop','guest');
      navigateCoop(target.href);
    },
    onSolo:()=>navigateCoop(linkToSaveList()),
  });
  if(!coopRole)return;
  begin=start;
  if(knownFactory && multiplayerSaveProblem(knownFactory)){
    announce(multiplayerSaveProblem(knownFactory));
    return;
  }
  act('coopEnter');
  if(coopRole==='guest'){session.pid=guestPid;P.x-=.85;}
  session.coopDispatch=dispatch;
  if(coopRole==='host')session.coopFryNotice=(pid,message)=>{
    const g=activeGuests().find(g=>g.pid===pid);
    if(!g||performance.now()-g.lastNotice<300)return;
    g.lastNotice=performance.now();
    fixtureNotice(g,message.slice(0,270));
  };
  session.coopPlacementPlayers=placementPlayers;
  if(coopRole==='guest'){
    session.coopPickFixture=s=>act('coopPickFixture',{s});
    session.coopPickHardware=(kind,id,purpose)=>dispatch('coopPickHardware',{kind,id,purpose});
  }else session.coopSavePremises=world=>{
    if(!checkpoint(world))return false;
    committedMove=true;syncHostClock();clearHostControls();
    // The existing beacon stays live while the same host reloads. New leases supersede old ones.
    return true;
  };
  const gui=document.createElement('section');gui.id='coopLobby';gui.className='coop-pause-controls';
  pauseControls=gui;
  session.mountCoopPause=body=>body.append(gui);
  status=document.createElement('output');status.setAttribute('aria-live','polite');gui.append(status);
  gui.title='The host saves this factory in their browser. Guest progress belongs to this factory and browser.';
  if(coopRole==='host'){
    history.replaceState(null,'',coopHostLink(room));

  }
  if(import.meta.env.DEV)Object.defineProperty(window,'__coopTest',{value:{
    get peer(){return coopRole==='host'?activeGuests()[0]?.id:peer;},
    get peers(){return coopRole==='host'?activeGuests().map(g=>g.pid):[...visuals.keys()];},
    get ghostVisible(){return [...visuals.values()].some(v=>v.ghost?.visible);},
    get guestCarry(){return activeGuests()[0]?.carry||[];},
    get ghostItem(){return [...visuals.values()][0]?.item;},
  }});
  gui.append(button('Exit Multiplayer',async()=>{
    if(closing)return;
    if(coopRole==='host'&&!checkpoint()){toast('Could not save this factory. It is still open.');return;}
    closing=true;syncHostClock();clearControls();const revoke=roomCodeHandle?.close();
    const targets=coopRole==='host'?activeGuests().map(g=>({to:g.id,lease:g.lease})):peer?[{to:peer}]:[];
    await Promise.race([Promise.all([revoke,...targets.map(target=>send('leave',{...target,n:++seq}))]),new Promise(resolve=>setTimeout(resolve,300))]).catch(()=>{});
    navigateCoop(linkToSaveList());
  }));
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
      if(!checkpoint()){releaseFactory?.();releaseFactory=null;announce('Enable browser storage before starting a multiplayer factory.');return;}
      rememberCoopFactory(room);
      inviteHref=coopLink(room,identity.fingerprint);
    }
    player=randomHex(16);
    const timer=setInterval(heartbeat,HEARTBEAT_MS);
    document.addEventListener('visibilitychange',()=>{
      if(coopRole==='host'){
        // Keep the host epoch unchanged: guests using a tool need not release it at a tab switch.
        clearHostControls();
        syncHostClock();checkpoint();snapshot();
      }else resetStream();
      heartbeat();
    });
    if(coopRole==='host'){
      document.addEventListener('freeze',()=>{
        hostSuspended=true;resetStream();clearHostControls();
        syncHostClock();checkpoint();heartbeat();
      });
      document.addEventListener('resume',()=>{
        hostSuspended=false;
        syncHostClock();heartbeat();snapshot();
      });
    }
    addEventListener('pagehide',()=>{
      hostSuspended=true;syncHostClock();
      clearInterval(timer);if(!committedMove)roomCodeHandle?.close();checkpoint();channel?.close();releaseFactory?.();releaseFactory=null;
    },{once:true});
    addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
    channel=await connectRoom(room,receivePacket,up=>{
      if(up===connected&&hadConnection)return;
      connected=up;syncHostClock();
      if(!up){
        if(hadConnection)resetStream();
        announce('Connection interrupted. Trying to reconnect…',true);return;
      }
      if(hadConnection){resetStream();if(coopRole==='guest')snapshotAt=-Infinity;}
      hadConnection=true;
      if(coopRole==='host'){
        codeNextAttempt=0;
        lobbyMenu.setRoomCode({onOpen:()=>{codeNextAttempt=0;return publishRoomCode();}});
        maintainRoomCode();
        setHealth();
      }else if(!peer)announce('Connecting to host…');
      heartbeat();
    });
    heartbeat();
  })().catch(()=>{
    releaseFactory?.();releaseFactory=null;
    announce('Multiplayer could not connect or access this browser’s saved factory keys.');
  });
}
