import { CRATE_X, PLACE } from './config.js';

// Samma koordinater för disken, hyllan, siktet, påsarna och kundernas väg.
export const shopYaw = () => PLACE.salesWall ? Math.PI : 0;
export function shopPoint(line, x, y, z) {
  const wall = PLACE.salesWall;
  return wall ? [wall.x - x, y, wall.z - z] : [CRATE_X + x, y, line.z + z];
}
export function shopBounds(line, x0, x1, z0, z1) {
  const [a, , b] = shopPoint(line, x0, 0, z0), [c, , d] = shopPoint(line, x1, 0, z1);
  return [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)];
}
