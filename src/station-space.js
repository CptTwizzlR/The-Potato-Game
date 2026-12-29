// Omvandla stationens lokala mått till världen. I startskjulet vrids västbänkarna
// ett kvarts varv så att deras framsida (+z) pekar ut i mittgången.
const facingOf = (s) => s.facing ?? (s.turn ? 1 : 0);
export const stationYaw = (s) => facingOf(s) * Math.PI / 2;
export const stationPoint = (s, x, y, z) => {
  switch (facingOf(s)) {
    case 1: return [s.x + z, y, s.z - x];
    case 2: return [s.x - x, y, s.z - z];
    case 3: return [s.x - z, y, s.z + x];
    default: return [s.x + x, y, s.z + z];
  }
};
export const stationArea = (s, part, { x, y, z, w, d }) => ({
  part, xyz: stationPoint(s, x, y, z), w: facingOf(s)%2 ? d : w, d: facingOf(s)%2 ? w : d,
});
export const stationBounds = (s, x, z, w, d) => {
  const { xyz: [wx, , wz], w: ww, d: wd } = stationArea(s, null, { x, y: 0, z, w, d });
  return [wx - ww / 2, wx + ww / 2, wz - wd / 2, wz + wd / 2];
};

import { SURFACES, INSPECT, TOOLS } from './config.js';

// Arbetsmått i meter. Bänkens bakkant går fri från väggen också med XL.
export const TOP = .92, EDGE = .046, RIM = .022, GAP = .065;
const zone = [
  [.19,.19], [.68,.395], [.56,.56], [.56,.56], [.92,.37], [.73,.245],
];
const sizes = [
  ['Small', .432, .52], ['Medium', .47, .57],
  ['Large', .61, .65], ['Extra Large', .78, .93],
];
export function trayLayout(s, side) {
  const input = side === 'in', lv = s.data[input ? 'sin' : 'sout'] || 0;
  let cap = SURFACES[side][lv].cap, size = lv;
  const bag = s.k === 5 && !input, drain = s.k === 3 && !input;
  if (s.k === 0) {
    cap = Math.max(input ? INSPECT.bench : INSPECT.tray, cap);
    size = Math.max(2, s.data.sin || 0, s.data.sout || 0);
  }
  if (!input && s.k && s.data.tool) {
    const tool=TOOLS[s.d.id], level=s.data.tool.lv;
    cap=Math.max(cap, tool?.up?.[level-1]?.batch ?? tool?.batch ?? 1);
  }
  const [name, w, d] = sizes[size];
  const cols = bag ? [1,1,2,3][size] : [2,2,3,4][size];
  const rows = bag ? [4,6,6,8][size] : [3,3,4,6][size];
  const cutter = s.k===2 && !s.data.tool && !input;
  const inner = (cutter ? .25 : zone[s.k][input ? 0 : 1]) + GAP;
  return { name, side, cap, cols, rows, w, d, drain, bag,
    x:(input ? -1 : 1)*(inner+w/2), z:1.09, y:TOP+.018+(drain ? .008 : 0) };
}
// Första varan hamnar nära mitten. Fyll sedan utåt utan att flytta tidigare varor.
const orders = new Map();
export function trayCell(t,i) {
  const { x,y,z,w,d,cols,rows } = t;
  const key=cols+'/'+rows, layer=Math.floor(i/(cols*rows)); // fler varor än platser: nästa lager ovanpå
  i %= cols*rows;
  if (!orders.has(key)) {
    const dist = j => Math.hypot(j%cols-(cols-1)/2,Math.floor(j/cols)-(rows-1)/2);
    orders.set(key,Array.from({length:cols*rows},(_,j)=>j).sort((a,b)=>dist(a)-dist(b)));
  }
  i = orders.get(key)[i] ?? i;
  return [x + (i%cols-(cols-1)/2)*(w-2*RIM)/cols, y+layer*.06,
    z + (Math.floor(i/cols)-(rows-1)/2)*(d-2*RIM)/rows];
}
export const traySpot = (s,side,i) => stationPoint(s,...trayCell(trayLayout(s,side),i));
export function benchLayout(s) {
  const trays = [trayLayout(s,'out'), trayLayout(s,'in')];
  const left = Math.min(-zone[s.k][0],...trays.map(t=>t.x-t.w/2))-EDGE;
  const right = Math.max(...trays.map(t=>t.x+t.w/2))+EDGE;
  const d = Math.max(.91,...trays.map(t=>t.d+2*EDGE));
  return { trays, x:(left+right)/2, z:1.09, w:right-left, d, front:1.09+d/2 };
}
