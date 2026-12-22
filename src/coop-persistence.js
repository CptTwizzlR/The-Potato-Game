import { ownerKeyPattern, peerPattern, roomPattern, isLookupTopic } from './coop-config.js';

// Different namespace from single-player. Only the host writes room progression.
const storageKey=room=>'potato-coop-world-v1:'+room;
export function loadCoopWorld(room){
  if(!roomPattern.test(room||''))return null;
  try{
    const c=JSON.parse(localStorage.getItem(storageKey(room)));
    if(c?.version!==1||!ownerKeyPattern.test(c.owner)||c.guest&&!ownerKeyPattern.test(c.guest)||!c.world?.players?.p1||!Array.isArray(c.world?.lines)||!c.world.lines.length)return null;
    if(c.seats!=null&&(!c.seats||typeof c.seats!=='object'||Array.isArray(c.seats)
      ||Object.entries(c.seats).some(([fp,pid])=>!ownerKeyPattern.test(fp)||!/^p[0-9]+$/.test(pid)||Number(pid.slice(1))<2||!Object.hasOwn(c.world.players,pid))
      ||new Set(Object.values(c.seats)).size!==Object.keys(c.seats).length))return null;
    return c;
  }catch{return null;}
}
export function existingCoopWorld(room){
  if(!roomPattern.test(room||''))return false;
  try{return localStorage.getItem(storageKey(room))!==null;}catch{return true;}
}
export function writeCoopWorld(room,owner,seats,world){
  if(!roomPattern.test(room)||!ownerKeyPattern.test(owner))return false;
  const guest=Object.keys(seats).find(fp=>seats[fp]==='p2')||null;
  try{localStorage.setItem(storageKey(room),JSON.stringify({version:1,owner,guest,seats,world}));return true;}catch{return false;}
}

// Each role and factory has its own non-exportable signing key in IndexedDB.
// The invite is not a player identity or a way to inherit another player's seat.
const alg={name:'ECDSA',namedCurve:'P-256'}, digest={name:'ECDSA',hash:'SHA-256'};
const encoder=new TextEncoder();
const toHex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const fromHex=h=>Uint8Array.from(h.match(/../g)||[],s=>parseInt(s,16));
async function finger(bytes){return toHex(await crypto.subtle.digest('SHA-256',bytes));}
function runStore(db,mode,fn){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('keys',mode), r=fn(tx.objectStore('keys'));
    tx.oncomplete=()=>resolve(r.result);
    tx.onabort=tx.onerror=()=>reject(tx.error||new Error('Unable to access the factory key'));
  });
}
async function keyDatabase(){
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open('potato-coop-browser-keys-v1',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('keys');
    r.onerror=()=>reject(r.error);
    r.onsuccess=()=>resolve(r.result);
  });
}
export async function deviceIdentity(room,role,expectedHost=null){
  if(!roomPattern.test(room)||!['guest','host'].includes(role)||role==='guest'&&!ownerKeyPattern.test(expectedHost||''))throw Error('Invalid room');
  const label=role+':'+room+(expectedHost?':'+expectedHost:'');
  const db=await keyDatabase();
  try{
    let key=await runStore(db,'readonly',s=>s.get(label));
    if(!key){
      const generated=await crypto.subtle.generateKey(alg,false,['sign','verify']);
      try{await runStore(db,'readwrite',s=>s.add(generated,label));key=generated;}
      catch{key=await runStore(db,'readonly',s=>s.get(label));if(!key)throw Error('Cannot save a player key in this browser');}
    }
    const pub=await crypto.subtle.exportKey('spki',key.publicKey);
    return {privateKey:key.privateKey,publicKey:key.publicKey,wireKey:toHex(pub),fingerprint:await finger(pub)};
  }finally{db.close();}
}
export async function signPacket(identity,payload){
  const json=JSON.stringify(payload);
  const proof=await crypto.subtle.sign(digest,identity.privateKey,encoder.encode(json));
  return {json,proof:toHex(proof),key:identity.wireKey};
}
const keyCache=new Map();
async function peerKey(wire){
  // Size and key type are fixed by the standard P-256 SPKI representation.
  if(typeof wire!=='string'||!/^([a-f0-9]{182})$/.test(wire))return null;
  let p=keyCache.get(wire);
  if(!p){
    const raw=fromHex(wire);
    p=Promise.all([crypto.subtle.importKey('spki',raw,alg,true,['verify']),finger(raw)]).then(([key,fingerprint])=>({key,fingerprint})).catch(()=>null);
    if(keyCache.size>=24)keyCache.delete(keyCache.keys().next().value);
    keyCache.set(wire,p);
  }
  return p;
}
export async function verifyPacket(room,wire,expected=null){
  if(typeof wire?.json!=='string'||wire.json.length>92000||typeof wire.proof!=='string'||!(/^[a-f0-9]{128}$/).test(wire.proof))return null;
  let m;
  try{m=JSON.parse(wire.json);}catch{return null;}
  if(m?.v!==(isLookupTopic(room)?2:4)||m.room!==room||!peerPattern.test(m.from||''))return null;
  const peer=await peerKey(wire.key);
  if(!peer||expected&&peer.fingerprint!==expected||!await crypto.subtle.verify(digest,peer.key,fromHex(wire.proof),encoder.encode(wire.json)))return null;
  return {m,fingerprint:peer.fingerprint};
}

// Release on navigation; an existing host tab cannot race or replace a factory save.
export async function acquireHostFactory(room){
  if(!navigator.locks?.request)throw Error('This browser does not support safe factory saving');
  return new Promise((resolve,reject)=>{
    navigator.locks.request('potato-coop-host-v1:'+room,{ifAvailable:true},lock=>{
      if(!lock){resolve(null);return;}
      return new Promise(release=>resolve(release));
    }).catch(reject);
  });
}
