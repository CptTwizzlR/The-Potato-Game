// Multiplayer room identity is separate from the factory name and the chosen play mode.
// Tidigare uppslagsämnen är reserverade och kan inte användas som spelrum.
export const roomCodeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const normalizeRoomCode = raw => {
  const x = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  return x.length === 6 && [...x].every(c => roomCodeAlphabet.includes(c)) ? x : null;
};
export const isLookupTopic = id => typeof id === 'string' && /^700000000000000000000000000000000000(?:[01][0-9a-f]){6}$/.test(id);
export const isGameplayRoom = id => roomPattern.test(id || '') && !isLookupTopic(id);
export const roomPattern = /^[a-f0-9]{48}$/;
export const ownerKeyPattern = /^[a-f0-9]{64}$/;
export const peerPattern = /^[a-f0-9]{32}$/;
export const randomHex = size => Array.from(crypto.getRandomValues(new Uint8Array(size)), n => n.toString(16).padStart(2, '0')).join('');
const url = new URL(location.href);
const fragment=new URLSearchParams(url.hash.slice(1));
const invite=fragment.get('join'), owner=fragment.get('host'), factory=fragment.get('factory');
export const coopRole=isGameplayRoom(invite)&&ownerKeyPattern.test(owner||'')?'guest':url.searchParams.get('coop')==='host'?'host':null;
export const invitedHostKey=coopRole==='guest'?owner:null;
export const coopRoom=coopRole==='guest'?invite:coopRole==='host'?(isGameplayRoom(factory)?factory:randomHex(24)):null;
export const inviteRoom=coopRole==='guest'?coopRoom:null;
export const localRelay=import.meta.env.DEV&&['localhost','127.0.0.1'].includes(url.hostname);
export const coopAvailable=localRelay||!!(import.meta.env.VITE_SUPABASE_URL&&import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
const lastKey='potato-coop-last-factory-v1';
export function lastCoopFactory(){
  try{const id=localStorage.getItem(lastKey);return isGameplayRoom(id)?id:null;}catch{return null;}
}
export function rememberCoopFactory(room){
  if(isGameplayRoom(room))try{localStorage.setItem(lastKey,room);}catch{/* storage can be disabled */}
}
export function coopLink(room,hostKey){
  const u=new URL(soloLink());u.searchParams.delete('save');u.hash=new URLSearchParams({join:room,host:hostKey}).toString();return u.href;
}
export function coopHostLink(room){
  const u=new URL(soloLink());u.searchParams.set('coop','host');u.hash='factory='+room;return u.href;
}
export function soloLink(){
  const u=new URL(location.href);u.searchParams.delete('coop');u.hash='';return u.href;
}
