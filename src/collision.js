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

// Otto 2026-12-15: stationens hinder följer det som faktiskt står där (bänk, maskin, IN/OUT-ytor),
// inte en fast ruta. Annars blev det en osynlig vägg bakom handarbetsbänken. Bara delar under 1,8 m räknas,
// så att skyltar, lampor och rör i taket inte gör hindret större. Anropas när nivån byts och när modellen har laddats.
export function fitStationCol(s) {
  const i = s.col ? COL.indexOf(s.col) : -1;
  if (i >= 0) COL.splice(i, 1);
  s.col = null;
  if (s.d.id === 'salj') return; // säljbordet och skåpbilen har egna hinder
  // uppdatera från roten: linjens grupp har inte fått sin matris än när stationen byggs (innan första bildrutan)
  let root = s.g; while (root.parent) root = root.parent;
  root.updateMatrixWorld(true);
  let b = null;
  s.g.traverse((o) => {
    if (!o.isMesh || o === s.surfG) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    for (let q = o; q && q !== s.g; q = q.parent) if (q === s.surfG) return; // IN/OUT-ytorna har egna hinder
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if (bb.min.y > 1.8 || bb.max.y < 0.05) return;
    if (!b) b = bb; else b.union(bb);
  });
  if (!b) return;
  s.col = [b.min.x, b.max.x, b.min.z, b.max.z];
  COL.push(s.col);
}
