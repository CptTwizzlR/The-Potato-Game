import { isGameplayRoom, localRelay, normalizeRoomCode, ownerKeyPattern } from './coop-config.js';
import { getAuthenticatedCoopClient } from './coop-transport.js';

// A hosted save keeps its code. An expiring server lease only describes who's online.
const endpoints = {
  'open-saved': ['potato_open_saved_room_code', (d) => ({p_room:d.room,p_host:d.host,p_preferred:d.preferred})],
  'find-saved': ['potato_find_saved_room_code', (d) => ({p_code:d.code})],
  'touch-saved': ['potato_touch_saved_room_code', (d) => ({p_room:d.room,p_code:d.code,p_lease:d.lease})],
  'close-saved': ['potato_close_saved_room_code', (d) => ({p_room:d.room,p_code:d.code,p_lease:d.lease})],
};
export const ROOM_CODE_RENEW_MS = 30_000;
const savedCodeKey = room=>'potato-coop-saved-code-v1:'+room;
export function savedJoinCode(room) {
  if(!isGameplayRoom(room))return null;
  try{return normalizeRoomCode(localStorage.getItem(savedCodeKey(room)));}catch{return null;}
}
const leasePattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const expiryOf = d => typeof d?.expires_at==='number'?d.expires_at:Date.parse(d?.expires_at);
const timeout = 15_000;
class RoomCodeError extends Error {
  constructor(kind) { super('Room code request failed'); this.kind=kind; }
}
const validInvite = d => isGameplayRoom(d?.room) && ownerKeyPattern.test(d?.host||'');
const checkRate = (status, error) => {
  if (error?.code==='PT409') throw new RoomCodeError('capacity');
  if (status===429 || error?.code==='PT429' || error?.code==='429') throw new RoomCodeError('rate');
};
async function call(action, input, parentSignal, keepalive=false) {
  const request = new AbortController();
  const cancel = () => request.abort();
  if (parentSignal?.aborted) cancel();
  parentSignal?.addEventListener('abort',cancel,{once:true});
  const timer = setTimeout(cancel,timeout);
  try {
    if(request.signal.aborted)throw new DOMException('Aborted','AbortError');
    if (localRelay) {
      const r=await fetch('/__potato_room_code/'+action,{method:'POST',
        headers:{'Content-Type':'application/json'}, body:JSON.stringify(input), signal:request.signal, keepalive});
      checkRate(r.status);
      if (action==='find-saved'&&(r.status===404||r.status===410)) return null;
      if (!r.ok) throw new RoomCodeError('service');
      return r.status===204?null:r.json();
    }
    const sb=await getAuthenticatedCoopClient();
    if(request.signal.aborted)throw new DOMException('Aborted','AbortError');
    const [method,params]=endpoints[action];
    const { data,error,status }=await sb.rpc(method,params(input)).abortSignal(request.signal);
    checkRate(status,error);
    if(error)throw new RoomCodeError('service');
    return data;
  } finally {
    clearTimeout(timer);
    parentSignal?.removeEventListener('abort',cancel);
  }
}
export async function openRoomCode({invitation, identity, preferredCode, onStatus=()=>{}}) {
  if (!validInvite(invitation) || invitation.host!==identity?.fingerprint) throw new RoomCodeError('invalid');
  const data=await call('open-saved',{...invitation,preferred:normalizeRoomCode(preferredCode) ?? savedJoinCode(invitation.room)});
  const code=normalizeRoomCode(data?.code);
  let expiresAt=expiryOf(data);
  if (!code||!leasePattern.test(data?.lease||'')||!Number.isFinite(expiresAt)||expiresAt<=Date.now()) throw new RoomCodeError('service');
  try{localStorage.setItem(savedCodeKey(invitation.room),code);}catch{/* Server reservation stays valid. */}
  const session={room:invitation.room,code,lease:data.lease};
  let closing, touching;
  const close=()=>closing ??= call('close-saved',session,undefined,true).catch(()=>false);
  const renew=()=>{
    if(closing)return Promise.resolve(false);
    return touching ??= call('touch-saved',session).then(result=>{
      if(closing || !result)return false;
      const next=expiryOf(result);
      if(!Number.isFinite(next)||next<=Date.now())throw new RoomCodeError('service');
      expiresAt=next; return expiresAt;
    }).finally(()=>{touching=null;});
  };
  onStatus('This code stays with this factory. Friends can use it whenever the host is online.');
  return {code,get expiresAt(){return expiresAt;},renew,close};
}
export async function requestRoomCode(raw,{signal,onStatus=()=>{}}={}) {
  const code=normalizeRoomCode(raw);
  if (!code) throw new RoomCodeError('invalid');
  onStatus('Joining the factory…');
  const data=await call('find-saved',{code},signal);
  if (data?.offline===true) throw new RoomCodeError('offline');
  if (data===null) throw new RoomCodeError('not-found');
  if (!validInvite(data)) throw new RoomCodeError('service');
  return {room:data.room,host:data.host};
}
