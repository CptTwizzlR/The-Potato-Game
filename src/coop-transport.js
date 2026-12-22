import { localRelay, isGameplayRoom, coopRole } from './coop-config.js';

const endpoint = '/__potato_coop';
const authStorageKey = import.meta.env.PROD ? 'potato-coop-auth-v1' : 'potato-local-coop-auth';
export async function connectRoom(room, receive, onConnection) {
  if (!isGameplayRoom(room)) throw new Error('Invalid room');
  return openTopic(room, receive, onConnection);
}
let authClient;
export function getAuthenticatedCoopClient() {
  if (!authClient) authClient = (async()=>{
    const { createClient } = await import('@supabase/supabase-js');
    const sb = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      {
        auth: { storageKey: authStorageKey, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
        // Installed Realtime embeds its heartbeat worker; no third-party script URL.
        realtime: { worker: coopRole==='host' && typeof Worker==='function' },
      });
    const previous = await sb.auth.getSession();
    const result = previous.data?.session ? previous : await sb.auth.signInAnonymously();
    if (result.error) throw result.error;
    await sb.realtime.setAuth(result.data.session.access_token);
    return sb;
  })().catch(error=>{authClient=null;throw error;});
  return authClient;
}
async function openTopic(room, receive, onConnection) {
  if (localRelay) {
    const url = endpoint + '/' + room;
    const source = new EventSource(url);
    source.onmessage = ({ data }) => { try { receive(JSON.parse(data)); } catch (e) { console.error(e); } };
    source.onopen = () => onConnection(true);
    source.onerror = () => onConnection(false);
    return {
      send: (msg) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(msg) }).catch(() => {}),
      close: () => source.close(),
    };
  }
  const sb = await getAuthenticatedCoopClient();
  const channel = sb.channel('potato-coop:' + room, { config: { private: true, broadcast: { self: false, ack: false } } });
  channel.on('broadcast', { event: 'coop' }, ({ payload }) => receive(payload))
    .subscribe((status) => onConnection(status === 'SUBSCRIBED'));
  return {
    send: (msg) => { if (channel.state === 'joined') return channel.send({ type: 'broadcast', event: 'coop', payload: msg }).catch(() => {}); },
    close: () => { sb.removeChannel(channel); },
  };
}
