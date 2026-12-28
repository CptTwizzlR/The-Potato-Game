// Soptunnan utanför huset (Otto 2026-12-28): plats, räckvidd och vad som får slängas.
import { yardLayout } from './yard-layout.js';
export const TRASH_SIZE = { w: 1.5, d: 0.9 };
// Gårdsplanen har alltid en tunna till höger om kundernas gång. Äldre lokaler går bara att lämna
// när fältet är köpt, så där står den vid ytterdörren mot fältet (door).
export function trashLayout(place, door = null) {
  const y = yardLayout(place);
  if (!y && !door) return null;
  const x = y ? y.pathX + y.pathWidth / 2 + 1.55 : door.x + 8.5, z = (y ? y.hd : door.z) + 0.9;
  return { x, z, sx: x, sz: z + 1.05 };
}
// p måste stå framför tunnan och titta mot den.
export function trashReach(m, p, reach = 1.9) {
  if (!m || !p || ![p.x, p.z, p.yaw].every(Number.isFinite) || p.z < m.z + 0.2) return false;
  const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz);
  return d <= reach && -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz > d * 0.5;
}
// Allt som är skalat eller längre i kedjan. Hela potatisar läggs tillbaka i lagret, källarens varor slängs inte.
export const trashable = (it) => it.stage >= 1 && !it.cellarStep;
// Index för den sämsta varan man bär, -1 om inget får slängas.
export function worstTrash(carry) {
  let i = -1;
  carry.forEach((it, k) => { if (trashable(it) && (i < 0 || it.q < carry[i].q)) i = k; });
  return i;
}
