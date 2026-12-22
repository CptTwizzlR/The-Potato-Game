import { isGameplayRoom, ownerKeyPattern, peerPattern, randomHex, roomCodeAlphabet, roomCodeTopic, normalizeRoomCode } from './coop-config.js';
import { connectLookup } from './coop-transport.js';
import { signPacket, verifyPacket } from './coop-persistence.js';

const shareFor = 5 * 60_000, requestFor = 100_000, resendEvery = 2750;
const encoder = new TextEncoder(), decoder = new TextDecoder();
const signing = { name:'ECDSA', namedCurve:'P-256' };
const wrapping = { name:'RSA-OAEP', modulusLength:2048, publicExponent:Uint8Array.of(1,0,1), hash:'SHA-256' };
const toHex = bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,'0')).join('');
const fromHex = s => Uint8Array.from(s.match(/../g), x => parseInt(x,16));
const randomCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(x => roomCodeAlphabet[x % roomCodeAlphabet.length]).join('');
const labelFor = (topic,id) => encoder.encode('potato-room-invitation:' + topic + ':' + id);
const localFuture = t => Number.isSafeInteger(t) && t > Date.now() - 60_000 && t <= Date.now() + requestFor + 60_000;
const toTag = data => [...new Uint8Array(data).slice(0,6)].map(x => roomCodeAlphabet[x % roomCodeAlphabet.length]).join('');
async function requestTag(key, id) {
  return toTag(await crypto.subtle.digest('SHA-256',encoder.encode('potato-room-request:'+key+':'+id)));
}
async function ephemeralSigner() {
  const key = await crypto.subtle.generateKey(signing,false,['sign','verify']);
  return { privateKey:key.privateKey, wireKey:toHex(await crypto.subtle.exportKey('spki',key.publicKey)) };
}

// Room codes route only consent requests. Never broadcast the factory ID or a usable invitation on this topic.
export async function openRoomCode({ invitation, identity, onRequest = ()=>{}, onStatus = ()=>{} }) {
  if (!isGameplayRoom(invitation?.room) || !ownerKeyPattern.test(invitation?.host||'') || identity?.fingerprint !== invitation.host) throw Error('Invalid host identity');
  const code=randomCode(), topic=roomCodeTopic(code), expiresAt=Date.now()+shareFor, handled=new Map();
  let active=true, channel=null, current=null, connected=false;
  function clearRequest() {
    current=null; onRequest(null);
  }
  function close() {
    if (!active) return;
    active=false; clearTimeout(timer); clearInterval(sweep); channel?.close(); clearRequest();
    window.removeEventListener('pagehide', close);
  }
  const timer=setTimeout(()=>{close();onStatus('Room code expired. Create a new code to invite someone.');},shareFor);
  const sweep=setInterval(()=>{if (current && current.expiresAt<=Date.now()) clearRequest();},1000);
  window.addEventListener('pagehide',close,{once:true});
  async function observe(wire) {
    if (!active || typeof wire?.json!=='string' || wire.json.length>1800) return;
    const verified=await verifyPacket(topic,wire);
    const m=verified?.m;
    if (!active || m?.kind!=='request'|| !peerPattern.test(m.id||'') || m.id!==m.from || !localFuture(m.expiresAt)
      || typeof m.encryption!=='string' || !/^[a-f0-9]{588}$/.test(m.encryption)) return;
    const previous=handled.get(m.id);
    if (previous) {
      if (previous.fingerprint===verified.fingerprint && previous.encryption===m.encryption && previous.response && connected) await channel?.send(previous.response);
      return;
    }
    if (current || handled.size>=10) return;
    const entry={id:m.id,expiresAt:Math.min(Date.now()+requestFor,m.expiresAt+60_000),fingerprint:verified.fingerprint,encryption:m.encryption,response:null};
    const tag=await requestTag(wire.key,m.id);
    if (current || !active) return;
    current=entry;handled.set(m.id,entry);
    const reject=()=>{if(current===entry)clearRequest();};
    const approve=async()=>{
      if (!active || !connected || current!==entry || entry.expiresAt <= Date.now()) throw Error('Request expired');
      const publicKey=await crypto.subtle.importKey('spki',fromHex(m.encryption),wrapping,false,['encrypt']);
      const approvalTag=randomCode();
      const sealed=await crypto.subtle.encrypt({name:'RSA-OAEP',label:labelFor(topic,m.id)}, publicKey,
        encoder.encode(invitation.room+invitation.host+approvalTag));
      const response=await signPacket(identity,{v:2,room:topic,kind:'approved',from:randomHex(16),id:m.id,sealed:toHex(sealed)});
      if (!active || !connected || current!==entry || entry.expiresAt<=Date.now()) throw Error('Request expired');
      entry.response=response; await channel.send(response); clearRequest(); return approvalTag;
    };
    onRequest({tag,approve,reject});
  }
  try {
    channel = await connectLookup(topic,wire=>{observe(wire).catch(()=>{});}, up=>{
      if(!active)return;
      connected=up;onStatus(up?'Room code ready. Keep this screen open.':'Connecting room code…');
    });
    if(!active)channel.close();
    return {code,expiresAt,close};
  } catch (e) { close();throw e; }
}

// The guest must also compare a private approval tag from the actual host before accepting an invitation.
export async function requestRoomCode(raw,{signal,onStatus=()=>{},onRequestTag=()=>{},onApproval=()=>{}}={}) {
  const code=normalizeRoomCode(raw), topic=roomCodeTopic(code), id=randomHex(16), expiresAt=Date.now()+requestFor;
  const [signer,rsa]=await Promise.all([ephemeralSigner(),crypto.subtle.generateKey(wrapping,false,['encrypt','decrypt'])]);
  if(signal?.aborted)throw new DOMException('Request canceled','AbortError');
  const encryption=toHex(await crypto.subtle.exportKey('spki',rsa.publicKey));
  const packet=await signPacket(signer,{v:2,room:topic,kind:'request',id,from:id,encryption,expiresAt});
  onRequestTag(await requestTag(signer.wireKey,id));
  return new Promise((resolve,reject)=>{
    let channel,connected=false,done=false,nextSend=0;
    const candidates=new Map();
    const finish=(error,result)=>{
      if(done)return;
      done=true;clearTimeout(timer);clearInterval(replay);channel?.close();signal?.removeEventListener('abort',cancel);
      if(error)reject(error);else resolve(result);
    };
    const cancel=()=>finish(new DOMException('Request canceled','AbortError'));
    const timer=setTimeout(()=>finish(new Error('No matching approval. Check the room code and try again.')),Math.max(0,expiresAt-Date.now()));
    function repeat(){
      if(connected && channel && Date.now()>=nextSend && !done) { nextSend=Date.now()+resendEvery; channel.send(packet); }
    }
    const replay=setInterval(repeat,300);
    async function observe(wire) {
      if(done || typeof wire?.json!=='string'||wire.json.length>1300) return;
      const verified=await verifyPacket(topic,wire), m=verified?.m;
      if(done||m?.kind!=='approved'||m.id!==id||typeof m.sealed!=='string'||!(/^[a-f0-9]{512}$/).test(m.sealed))return;
      const original=decoder.decode(await crypto.subtle.decrypt({name:'RSA-OAEP',label:labelFor(topic,id)},rsa.privateKey,fromHex(m.sealed)));
      const room=original.slice(0,48),host=original.slice(48,112),tag=normalizeRoomCode(original.slice(112));
      if(done||!tag||!isGameplayRoom(room)||host!==verified.fingerprint)return;
      if(candidates.size>=12||candidates.has(tag))return;
      candidates.set(tag,{room,host});
      onStatus('Approval received. Ask the host for their verification code.');
      onApproval((text)=>{
        const invitation=candidates.get(normalizeRoomCode(text));
        if(!invitation||done)return false;
        finish(null,invitation);return true;
      },[...candidates.keys()]);
    }
    if(signal?.aborted){cancel();return;}
    signal?.addEventListener('abort',cancel,{once:true});
    connectLookup(topic,wire=>{observe(wire).catch(()=>{});},up=>{
      if(done)return;
      connected=up;
      if(!candidates.size)onStatus(up?'Waiting for the host to approve your request…':'Searching for the room…');
      repeat();
    }).then(c=>{channel=c;if(done)c.close();else repeat();}).catch(error=>finish(error));
  });
}
