import { benchLayout, stationBounds } from './station-space.js';
// Enkel kollision: spelaren är en cirkel, hinder är axelparallella rektanglar i xz-planet.
import { clamp } from './engine.js';

export const COL = [];
export function addCollider(x0, x1, z0, z1, height = 5) {
  const b = [x0, x1, z0, z1];
  b.height = height;
  COL.push(b);
}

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
  if (s.binCol && COL.includes(s.binCol)) COL.splice(COL.indexOf(s.binCol),1);
  if (s.k < 6 && !s.data.tier) {
    const {x,z,w,d} = benchLayout(s);
    s.col = stationBounds(s,x,z,w,d);
    s.col.height = [1.32,1.35,1.82,1.78,1.48,1.38][s.k];
    COL.push(s.col);
    if (!s.k) {
      s.binCol = stationBounds(s,-1.34,1.21,.40,.40);
      s.binCol.height=.4; COL.push(s.binCol);
    }
    return;
  }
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
  s.col.height = s.data.tier ? 4.5 : Math.max(1.45, b.max.y);
  COL.push(s.col);
}

// Lös kroppen och lastens framkant tillsammans. En lång låda ska inte göra
// spelaren lika bred i sidled som den är lång framåt.
const probe = { x: 0, z: 0 };
function pushOffset(p, x, z, radius) {
  // Vid en tvär vändning kan lådans hörn redan ligga på andra sidan
  // en tunn skärm. Lös kontakten från den sida som spelaren står på.
  const t = clearFraction(p.x, p.z, x, z, 0.002);
  probe.x = p.x + x * t; probe.z = p.z + z * t;
  collide(probe, radius);
  p.x = probe.x - x; p.z = probe.z - z;
}

export function moveWithLoad(p, dx, dz, level, pack, jar) {
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.14));
  for (let j = 0; j < steps; j++) {
    p.x += dx / steps; p.z += dz / steps;
    for (let i = 0; i < 4; i++) {
      const x = p.x, z = p.z;
      if (level >= 0) {
        const reach = level === 2 ? .695 : level === 1 ? .602 : .53;
        for (const side of [-.18, 0, .18]) {
          pushOffset(p, fx * reach - fz * side, fz * reach + fx * side, level>0 ? .22 : .2);
        }
      }
      if (pack) pushOffset(p, -fx * 0.26, -fz * 0.26, 0.27);
      if (jar) pushOffset(p, fx * 0.30 - fz * 0.37, fz * 0.30 + fx * 0.37, 0.13);
      collide(p, 0.45);
      if (Math.abs(x - p.x) + Math.abs(z - p.z) < 1e-6) break;
    }
  }
}

// Klipp ett linjesegment mot utvidgade hinder. Kameran kan se över låga bord.
// Golvplacering använder samma test så att en vara inte kan läggas bakom en vägg.
export function clearFraction(x, z, dx, dz, margin, y = 0, dy = 0) {
  let stop = 1;
  for (const b of COL) {
    const x0 = b[0] - margin, x1 = b[1] + margin, z0 = b[2] - margin, z1 = b[3] + margin;
    if ((!dx && (x < x0 || x > x1)) || (!dz && (z < z0 || z > z1))) continue;
    let enter = Math.max(0, dx ? ((dx > 0 ? x0 : x1) - x) / dx : 0, dz ? ((dz > 0 ? z0 : z1) - z) / dz : 0);
    let exit = Math.min(stop, dx ? ((dx > 0 ? x1 : x0) - x) / dx : 1, dz ? ((dz > 0 ? z1 : z0) - z) / dz : 1);
    const top = (b.height ?? 5) + margin;
    if (dy < 0) enter = Math.max(enter, (top - y) / dy);
    else if (dy > 0) exit = Math.min(exit, (top - y) / dy);
    else if (y > top) continue;
    if (enter <= exit) stop = enter;
  }
  return stop;
}
