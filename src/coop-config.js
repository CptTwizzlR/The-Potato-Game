// Förhandsvisningen har ett eget, temporärt spel. Ingen sparplats används.
export const roomPattern = /^[a-f0-9]{48}$/;
const url = new URL(location.href);
const invite = url.hash.match(/^#join=([a-f0-9]{48})$/)?.[1];
export const coopRole = invite ? 'guest' : url.searchParams.get('coop') === 'host' ? 'host' : null;
export const inviteRoom = invite || null;
export const localRelay = import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(url.hostname);
export const coopAvailable = localRelay || !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
export function coopLink(room) {
  const u = new URL(location.href); u.searchParams.delete('coop'); u.hash = 'join=' + room; return u.href;
}
export function soloLink() {
  const u = new URL(location.href); u.searchParams.delete('coop'); u.hash = ''; return u.href;
}
