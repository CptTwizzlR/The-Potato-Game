import { isGameplayRoom, localRelay, normalizeRoomCode, ownerKeyPattern } from './coop-config.js';
import { getAuthenticatedCoopClient } from './coop-transport.js';

// Rumskoden är en tillfällig, uttrycklig inbjudan från värden.
// Servern begränsar uppslag och giltighet; koden är aldrig ett spelämne eller spelar-ID.
const endpoints = {
  open: ['potato_open_room_code', (d) => ({p_room:d.room,p_host:d.host})],
  find: ['potato_find_room_code', (d) => ({p_code:d.code})],
  close: ['potato_close_room_code', (d) => ({p_room:d.room,p_code:d.code})],
};
const timeout = 15_000;
class RoomCodeError extends Error {
  constructor(kind) { super('Room code request failed'); this.kind=kind; }
}
const validInvite = d => isGameplayRoom(d?.room) && ownerKeyPattern.test(d?.host||'');
const checkRate = (status, error) => {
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
      if (action==='find'&&(r.status===404||r.status===410)) return null;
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
export async function openRoomCode({invitation, identity, onStatus=()=>{}}) {
  if (!validInvite(invitation) || invitation.host!==identity?.fingerprint) throw new RoomCodeError('invalid');
  const data=await call('open',invitation);
  const code=normalizeRoomCode(data?.code);
  const expiresAt=typeof data?.expires_at==='number'?data.expires_at:Date.parse(data?.expires_at);
  if (!code||!Number.isFinite(expiresAt)||expiresAt<=Date.now()) throw new RoomCodeError('service');
  let closed;
  const close=()=>closed ??= call('close',{room:invitation.room,code},undefined,true).catch(()=>false);
  onStatus('Share this code with your friends. Anyone you share it with can join while it’s valid.');
  return {code,expiresAt,close};
}
export async function requestRoomCode(raw,{signal,onStatus=()=>{}}={}) {
  const code=normalizeRoomCode(raw);
  if (!code) throw new RoomCodeError('invalid');
  onStatus('Joining the factory…');
  const data=await call('find',{code},signal);
  if (data===null) throw new RoomCodeError('not-found');
  if (!validInvite(data)) throw new RoomCodeError('service');
  return {room:data.room,host:data.host};
}
