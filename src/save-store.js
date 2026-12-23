import { coopRole, coopRoom, isGameplayRoom, ownerKeyPattern, randomHex } from './coop-config.js';

// The world, host identity and mapped player seats share ONE atomic storage item.
// Historical keys are untouched backups. Once edited, both modes use the same canonical record.
const META = 'potato-factory-catalog-v1:';
const DELETED = META + 'deleted:';
const NEW = 'potato-factory-world-v1:';
const CANON = 'potato-factory-canonical-v1:';
const OLD_COOP = 'potato-coop-world-v1:';
const LEGACY_MAX = 6;
const MAX_AUTOSAVES = 3;
const legacyId = slot => 'solo-' + slot;
const legacyKey = slot => slot === 1 ? 'potatogame-v4' : 'potatogame-v4-s' + slot;
const url = new URL(location.href);
const held = new Map();
let mountedUnreadable = false;
export function markMountedFactoryUnreadable() { mountedUnreadable = true; }
const present = value => value !== null;
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const parse = raw => { try { return JSON.parse(raw); } catch { return null; } };
const legacySlot = id => Number(/^solo-([1-6])$/.exec(id || '')?.[1] || 0);
const encodedRoom = id => /^(?:coop|save)-([a-f0-9]{48})$/.exec(id || '')?.[1] || null;
const defaultSlot = () => legacySlot('solo-' + (localStorage.getItem('potatogame-slot') ?? '1')) || 1;

function cleanName(value) {
  return typeof value === 'string' ? [...value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().replace(/\s+/gu, ' ')].slice(0, 60).join('') : '';
}
function keys(id) {
  const slot = legacySlot(id), room = encodedRoom(id);
  if (slot) return { slot, key: CANON + id, legacy: legacyKey(slot), room: null };
  if (!isGameplayRoom(room)) return null;
  if (id.startsWith('coop-')) return { slot: null, key: CANON + id, legacy: OLD_COOP + room, room };
  return { slot: null, key: NEW + room, room };
}
const readRaw = entry => localStorage.getItem(entry.key) ?? (entry.legacy ? localStorage.getItem(entry.legacy) : null);
const readAuto = entry => localStorage.getItem(entry.key + '-auto') ?? (entry.legacy ? localStorage.getItem(entry.legacy + '-auto') : null);
// En liten spärr hindrar gamla flikar och bokmärken från att återuppliva en raderad fabrik.
const deleted = id => present(localStorage.getItem(DELETED + id));
function roomDeleted(room) {
  return ['save-'+room,'coop-'+room,...Array.from({length:LEGACY_MAX},(_,i)=>legacyId(i+1))]
    .some(id=>parse(localStorage.getItem(DELETED+id))?.room===room);
}
function info(id, { allowBlank = false } = {}) {
  const k = keys(id);
  if (!k || deleted(id)) return null;
  const raw = readRaw(k);
  const meta = parse(localStorage.getItem(META + id));
  const auto = present(readAuto(k));
  if (!allowBlank && !present(raw) && !auto && !record(meta)) return null;
  const r = k.room || localStorage.getItem(META + 'room:' + id);
  return { id, ...k, room: isGameplayRoom(r) ? r : null, raw, auto, meta };
}
function basics(w) {
  return record(w) && w.v === 4 && Array.isArray(w.lines) && w.lines.length > 0 &&
    w.lines.every(l => record(l) && Array.isArray(l.st) && l.st.length >= 7 && l.st.slice(0, 7).every(record)) &&
    record(w.stock) && Array.isArray(w.qs) && Number.isFinite(w.money) && Number.isFinite(w.time) &&
    (w.players == null || record(w.players));
}
function unpack(raw) {
  const c = parse(raw);
  if (basics(c)) return { owner: null, guest: null, seats: {}, world: c };
  if (!record(c) || c.version !== 1 || !basics(c.world)) return null;
  if (c.owner == null) {
    if (c.guest != null || (c.seats != null && (!record(c.seats) || Object.keys(c.seats).length))) return null;
    return { ...c, owner: null, guest: null, seats: {} };
  }
  if (!ownerKeyPattern.test(c.owner) || !record(c.world.players?.p1) || (c.guest && !ownerKeyPattern.test(c.guest))) return null;
  if (c.seats != null && !record(c.seats)) return null;
  const seats = { ...(c.seats || {}) };
  if (c.guest && !Object.hasOwn(seats, c.guest)) seats[c.guest] = 'p2';
  if (!validSeats(seats, c.world)) return null;
  return { ...c, seats };
}
function validSeats(seats, world) {
  if (!record(seats) || !Object.entries(seats).every(([fp,pid]) =>
    ownerKeyPattern.test(fp) && /^p[0-9]+$/.test(pid) && Number(pid.slice(1)) >= 2 && Object.hasOwn(world.players || {}, pid))) return false;
  return new Set(Object.values(seats)).size === Object.keys(seats).length;
}
function findRoom(room) {
  if (!isGameplayRoom(room) || roomDeleted(room)) return null;
  const named = info('save-' + room);
  if (named) return named;
  for (let n = 1; n <= LEGACY_MAX; n++) if (localStorage.getItem(META + 'room:' + legacyId(n)) === room)
    return info(legacyId(n), { allowBlank: true });
  return info('coop-' + room, { allowBlank: true });
}
function selected() {
  try {
    if (coopRole === 'guest') return null;
    const asked = url.searchParams.get('save');
    if (coopRole === 'host') {
      if (!asked) return findRoom(coopRoom);
      const entry = info(asked);
      return entry && entry.room === coopRoom && findRoom(coopRoom)?.id === asked ? entry : null;
    }
    return asked == null ? info(legacyId(defaultSlot()), { allowBlank: true }) : info(asked);
  } catch { return null; }
}
// Captured before world construction. A second tab can acquire ownership after the
// first leaves, but never checkpoint a world read before that tab's final save.
const mounted = selected();

function shape(entry) {
  if (!entry) return null;
  const save = unpack(entry.raw), w = save?.world, p1 = w?.players?.p1;
  const problem = (mountedUnreadable && mounted?.id === entry.id || present(entry.raw) && !save) ? 'This save could not be read. Its data has not been replaced.' : '';
  const fallback = entry.slot ? 'Save slot ' + entry.slot :
    entry.id.startsWith('coop-') ? 'Multiplayer factory ' + entry.room.slice(-6).toUpperCase() : 'Unnamed factory';
  return {
    id: entry.id, name: cleanName(entry.meta?.name) || fallback, room: entry.room, slot: entry.slot,
    mode: save?.mode === 'multiplayer' || save?.mode !== 'solo' && save?.owner ? 'multiplayer' : 'solo',
    hasSave: !!w, updatedAt: Number.isFinite(save?.at) ? save.at : Number.isFinite(entry.meta?.at) ? entry.meta.at : 0,
    day: w ? Math.max(1, Math.floor(w.time / 600) + 1) : null,
    money: w?.money ?? null, sold: w?.sold ?? 0, premises: w?.premises ?? 'starter',
    cls: typeof p1?.cls === 'string' ? p1.cls : null, bankrupt: !!w?.bankrupt,
    hasAutosaves: entry.auto, problem,
    multiplayerProblem: problem || multiplayerSaveProblem(w),
  };
}
export function listSaveFactories() {
  try {
    const ids = new Set(Array.from({ length: LEGACY_MAX }, (_, i) => legacyId(i + 1)));
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';
      if (k.startsWith(META)) ids.add(k.slice(META.length));
      else if (k.startsWith(CANON)) ids.add(k.slice(CANON.length).replace(/-auto$/, ''));
      else if (k.startsWith(NEW)) ids.add('save-' + k.slice(NEW.length).replace(/-auto$/, ''));
      else if (k.startsWith(OLD_COOP)) ids.add('coop-' + k.slice(OLD_COOP.length).replace(/-auto$/, ''));
    }
    return [...ids].map(id => keys(id) && shape(info(id))).filter(Boolean)
      .sort((a,b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name, undefined, { numeric: true }));
  } catch { return []; }
}
export function activeSaveFactory() {
  try { return shape(mounted && info(mounted.id, { allowBlank: true })); } catch { return null; }
}
export function createSaveFactory(name) {
  name = cleanName(name);
  if (!name) return null;
  try {
    // Entropic IDs, not user-entered names, are storage keys and room identifiers.
    for (let i = 0; i < 4; i++) {
      const room = randomHex(24), id = 'save-' + room;
      if (!isGameplayRoom(room) || deleted(id) || roomDeleted(room) || info(id) || (present(info('coop-' + room, { allowBlank:true })?.raw ?? null))) continue;
      localStorage.setItem(META + id, JSON.stringify({ name, at: Date.now(), mode: 'solo' }));
      return shape(info(id));
    }
  } catch { /* No game or legacy data is touched on failure. */ }
  return null;
}
export function renameSaveFactory(id, name) {
  name = cleanName(name);
  if (!name) return null;
  try {
    const e = info(id);
    if (!e) return null;
    localStorage.setItem(META + id, JSON.stringify({ ...(e.meta || {}), name }));
    return shape(info(id));
  } catch { return null; }
}
function checkpointEntry(e) {
  return e ? unpack(e.raw) : null;
}
export function currentSoloWorld() {
  return coopRole ? null : checkpointEntry(mounted)?.world ?? null;
}
export function mountedHostSave(room) {
  try {
    return coopRole === 'host' ? mounted?.room === room ? checkpointEntry(mounted) : null : checkpointEntry(findRoom(room));
  } catch { return null; }
}
export function hostSaveExists(room) {
  if (mountedUnreadable) return true;
  try {
    const e = coopRole === 'host' ? mounted && info(mounted.id, { allowBlank: true }) : findRoom(room);
    return !e || e.room !== room || present(e.raw);
  } catch { return true; }
}
function multiplayerWorldProblem(w) {
  if (!w) return '';
  if (w.bankrupt) return 'This factory went bankrupt.';
  if ((w.premises ?? 'shed') !== 'starter' || w.lines.length !== 1)
    return 'Multiplayer currently supports the starter shed with one production line. This save can still be played in Singleplayer.';
  if (w.lines[0].product && w.lines[0].product !== 'chips')
    return 'This save makes products that aren’t yet supported in Multiplayer. It can still be played in Singleplayer.';
  if (w.lines[0].belt || w.lines[0].st.some(s => s.tier > 0) || w.gridBelts?.length || w.gridArms?.length ||
      (w.orders || []).some(o => ['machine','belt','gridArm','gridBeltPack'].includes(o?.kind)))
    return 'This save uses machines, transport belts, or robot arms that aren’t yet supported in Multiplayer. It can still be played in Singleplayer.';
  if (w.annex || (w.orders || []).some(o => o?.kind === 'annex'))
    return 'This factory has a stockroom that isn’t yet supported in Multiplayer. It can still be played in Singleplayer.';
  return '';
}
export function multiplayerSaveProblem(saveOrEntry) {
  if (basics(saveOrEntry)) return multiplayerWorldProblem(saveOrEntry);
  try {
    const id = typeof saveOrEntry === 'string' ? saveOrEntry : saveOrEntry?.id;
    const e = id ? info(id, { allowBlank: mounted?.id === id }) : null;
    if (e) {
      if (mountedUnreadable && mounted?.id === id) return 'This save could not be read. Its data has not been replaced.';
      const checkpoint = checkpointEntry(e);
      return !checkpoint && present(e.raw) ? 'This save could not be read. Its data has not been replaced.'
        : multiplayerWorldProblem(checkpoint?.world);
    }
    if (id) return 'This factory could not be found in this browser.';
    return '';
  } catch { return 'This factory could not be read in this browser.'; }
}

// The same Web Lock is held for all tabs, regardless of multiplayer/singleplayer.
// Existing host-room locks are retained as a second lock for backwards safety.
function lockNow(name) {
  if (!globalThis.navigator?.locks?.request) throw Error('This browser does not support safe factory saving.');
  return new Promise((resolve,reject) => {
    navigator.locks.request(name, { ifAvailable: true }, lock => {
      if (!lock) { resolve(null); return; }
      return new Promise(release => resolve(release));
    }).catch(reject);
  });
}
async function acquire(id, prior = undefined) {
  const release = await lockNow('potato-factory-writer-v1:' + id);
  if (!release) return null;
  try {
    const e = info(id, { allowBlank: true });
    if (!e || prior !== undefined && prior !== e.raw) throw Error('This factory changed in another tab. Reopen it from the save menu.');
    if (present(e.raw) && !unpack(e.raw)) throw Error('This save could not be read. Its data has not been replaced.');
    const off = () => { if (held.get(id) === off) held.delete(id); release(); };
    held.set(id, off);
    return off;
  } catch (e) { release(); throw e; }
}
// Radera endast den valda fabrikens egna nycklar, också äldre säkerhetskopior.
// Samma skrivlås som vid spel förhindrar att en pågående fabrik skrivs tillbaka.
export async function deleteSaveFactory(entry) {
  const id=entry?.id;
  let off,roomOff;
  if(coopRole || !keys(id) || held.has(id))return 'unavailable';
  try {
    off=await lockNow('potato-factory-writer-v1:'+id);
    if(!off)return 'busy';
    let e=info(id);
    if(!e)return 'unavailable';
    if(e.room){
      roomOff=await lockNow('potato-coop-host-v1:'+e.room);
      if(!roomOff)return 'busy';
      e=info(id);
      if(!e)return 'unavailable';
    }
    const current=shape(e);
    if(current.name!==entry.name || current.updatedAt!==entry.updatedAt || current.room!==entry.room || current.hasSave!==entry.hasSave || current.hasAutosaves!==entry.hasAutosaves)
      return 'changed';
    // Andra gamla sparposter kan i sällsynta fall dela ett rums-ID. Rör aldrig deras kod.
    const exclusiveRoom=e.room&&!listSaveFactories().some(other=>other.id!==id&&other.room===e.room);
    const remove=new Set([e.key,e.key+'-auto',META+id,META+'room:'+id]);
    if(e.legacy){remove.add(e.legacy);remove.add(e.legacy+'-auto');}
    if(exclusiveRoom){
      remove.add('potato-coop-saved-code-v1:'+e.room);
      if(localStorage.getItem('potato-coop-last-factory-v1')===e.room)remove.add('potato-coop-last-factory-v1');
    }
    // Registrera borttagningen innan någon sparfil tas bort. Om lagringen inte
    // tillåter det avbryts hela operationen utan att skriva över sparningar.
    localStorage.setItem(DELETED+id,JSON.stringify({room:exclusiveRoom?e.room:null}));
    let cleaned=true;
    for(const k of remove){
      try{localStorage.removeItem(k);if(present(localStorage.getItem(k)))cleaned=false;}
      catch{cleaned=false;}
    }
    return cleaned?'deleted':'cleanup_failed';
  }catch{return 'unavailable';}
  finally{roomOff?.();off?.();}
}

export async function acquireSoloFactory() {
  if (mountedUnreadable || coopRole || !mounted) throw Error('This factory could not be opened safely.');
  if (mounted.raw && checkpointEntry(mounted)?.world.bankrupt) throw Error('This factory went bankrupt.');
  return acquire(mounted.id, mounted.raw);
}
export async function acquireNamedHostFactory(room) {
  if (mountedUnreadable || !isGameplayRoom(room) || !mounted || mounted.room !== room) throw Error('This factory could not be opened safely.');
  const off = await acquire(mounted.id, mounted.raw);
  if (!off) return null;
  let roomOff;
  try {
    const reason = multiplayerWorldProblem(checkpointEntry(mounted)?.world);
    if (reason) throw Error(reason);
    roomOff = await lockNow('potato-coop-host-v1:' + room);
    if (!roomOff) { off(); return null; }
    return () => { roomOff(); off(); };
  } catch (err) { roomOff?.(); off(); throw err; }
}

export async function factoryHref(entryOrId, mode) {
  if (mode !== 'solo' && mode !== 'multiplayer') return null;
  try {
    const id = typeof entryOrId === 'string' ? entryOrId : entryOrId?.id;
    let e = info(id, { allowBlank: mounted?.id === id });
    if (!e || mountedUnreadable && mounted?.id === e.id || present(e.raw) && !unpack(e.raw) || unpack(e.raw)?.world.bankrupt) return null;
    const u = new URL(location.href);
    u.searchParams.delete('coop');
    u.searchParams.set('save', e.id);
    u.hash = '';
    if (mode === 'multiplayer') {
      if (multiplayerSaveProblem(e)) return null;
      if (!e.room) {
        const release = held.has(e.id) ? null : await acquire(e.id, e.raw);
        if (!release && !held.has(e.id)) return null;
        try {
          e = info(e.id, { allowBlank: true });
          if (!e.room) {
            let room;
            do { room = randomHex(24); } while (!isGameplayRoom(room) || roomDeleted(room) || deleted('save-'+room) || info('save-' + room) || present(info('coop-' + room,{allowBlank:true})?.raw ?? null));
            localStorage.setItem(META + 'room:' + e.id, room);
            e = info(e.id, { allowBlank: true });
          }
        } finally { release?.(); }
      }
      u.searchParams.set('coop','host');
      u.hash = 'factory=' + e.room;
    }
    return u.href;
  } catch { return null; }
}

function write(e, world, owner, seats, mode) {
  if (!e || !held.has(e.id) || !basics(world) || !validSeats(seats, world)) return false;
  try {
    const prev = unpack(readRaw(e));
    if (prev?.owner && prev.owner !== owner) return false;
    const guest = Object.keys(seats).find(fp => seats[fp] === 'p2') || null;
    localStorage.setItem(e.key, JSON.stringify({ version:1, at:Date.now(), mode, owner, guest, seats, world }));
    return true;
  } catch { return false; }
}
export function writeSoloWorld(world) {
  if (coopRole || !mounted || !held.has(mounted.id)) return false;
  try {
    const e = info(mounted.id, { allowBlank: true }), prev = unpack(e.raw);
    if (present(e.raw) && !prev) return false;
    return write(e, world, prev?.owner ?? null, prev?.seats ?? {}, 'solo');
  } catch { return false; }
}
export function writeNamedHostWorld(room, owner, seats, world) {
  if (coopRole !== 'host' || !mounted || mounted.room !== room || !ownerKeyPattern.test(owner || '')) return false;
  try {
    const e = info(mounted.id, { allowBlank: true }), prev = unpack(e.raw);
    if (present(e.raw) && !prev) return false;
    return write(e, world, owner, seats, 'multiplayer');
  } catch { return false; }
}
function rawAutosaves(e) {
  const a = e && parse(readAuto(e));
  return Array.isArray(a) ? a.filter(s => Number.isSafeInteger(s?.day) && basics(s.s)) : [];
}
export function saveFactoryAutosaves(entryOrId) {
  try {
    const id = typeof entryOrId === 'string' ? entryOrId : entryOrId?.id;
    return rawAutosaves(id && info(id)).map(({ day, money, at }) => ({ day, money, at }));
  } catch { return []; }
}
export function writeFactoryAutosave(world, day) {
  if (coopRole === 'guest' || !mounted || !held.has(mounted.id) || !basics(world)) return false;
  try {
    const list = [{ day, money:world.money, at:Date.now(), s:world }, ...rawAutosaves(mounted).filter(a => a.day < day)].slice(0, MAX_AUTOSAVES);
    while (list.length) {
      try { localStorage.setItem(mounted.key + '-auto', JSON.stringify(list)); return true; }
      catch { list.pop(); }
    }
  } catch { /* Prior autosaves remain intact. */ }
  return false;
}
export async function restoreFactoryAutosave(entryOrId, day) {
  let off;
  if (coopRole === 'guest') return false;
  try {
    const id = typeof entryOrId === 'string' ? entryOrId : entryOrId?.id;
    if (!keys(id) || held.has(id)) return false; // navigate out of a running factory before restoring
    off = await acquire(id);
    if (!off) return false;
    const e = info(id), snap = rawAutosaves(e).find(a => a.day === day), prev = checkpointEntry(e);
    if (!snap || snap.s.bankrupt) return false;
    const world = snap.s;
    // Restoring the factory does not roll back invited players' own skills, XP or seats.
    if (prev?.owner) {
      world.players ??= {};
      for (const [pid, profile] of Object.entries(prev.world.players)) if (pid !== 'p1') world.players[pid] = profile;
    }
    return write(e, world, prev?.owner ?? null, prev?.seats ?? {}, prev?.mode === 'multiplayer' ? 'multiplayer' : 'solo');
  } catch { return false; }
  finally { off?.(); }
}
