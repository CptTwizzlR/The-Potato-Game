// Enkel kollision: spelaren är en cirkel, hinder är axelparallella rektanglar i xz-planet.
import { clamp } from './engine.js';

export const COL = [];
export const addCollider = (x0, x1, z0, z1) => COL.push([x0, x1, z0, z1]);

export function collide(p, r) {
  for (const b of COL) {
    const cx = clamp(p.x, b[0], b[1]), cz = clamp(p.z, b[2], b[3]);
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-9) {
      const d = Math.sqrt(d2);
      p.x = cx + (dx / d) * r;
      p.z = cz + (dz / d) * r;
    } else {
      const o = [p.x - b[0], b[1] - p.x, p.z - b[2], b[3] - p.z], m = Math.min(...o);
      if (m === o[0]) p.x = b[0] - r;
      else if (m === o[1]) p.x = b[1] + r;
      else if (m === o[2]) p.z = b[2] - r;
      else p.z = b[3] + r;
    }
  }
}
