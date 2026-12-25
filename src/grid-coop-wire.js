// Compact full images: no topology/cargo history is needed to join a running factory.
const deltas = [[1,0],[-1,0],[0,1],[0,-1]];
const tile = p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isSafeInteger(v) && Math.abs(v) <= 4096);
export function beltPathWire(path) {
  let turns = '';
  for (let i=1;i<path.length;i++) {
    const [x,z]=path[i], [a,b]=path[i-1];
    const d=deltas.findIndex(([dx,dz])=>dx===x-a && dz===z-b);
    if(d<0)return null;
    turns+=d;
  }
  return [...path[0],turns];
}
export function beltPathFromWire(x,z,turns,minCells,maxCells) {
  if(!tile([x,z]) || typeof turns!=='string' || turns.length<minCells-1 || turns.length>=maxCells || /[^0-3]/.test(turns))return null;
  const path=[[x,z]], seen=new Set([x+','+z]);
  for(const key of turns) {
    const [dx,dz]=deltas[key];x+=dx;z+=dz;
    const k=x+','+z;
    if(!tile([x,z]) || seen.has(k))return null;
    seen.add(k);path.push([x,z]);
  }
  return path;
}
export function cargoWire(d,item,airborne) {
  const {id,st,q,...rest}=item;
  // A normal raw potato carries no per-item overrides.
  const rec=[+d.toFixed(3),id,st,q];
  const attrs=Object.fromEntries(Object.entries(rest).filter(([,v])=>v!==undefined));
  if(Object.keys(attrs).length||airborne)rec.push(attrs);
  if(airborne)rec.push(1);
  return rec;
}
export function cargoFromWire(r,len) {
  if(!Array.isArray(r)||r.length<4||r.length>6)return null;
  const [d,id,st,q,attrs,airborne]=r;
  if(!Number.isFinite(d)||d<0||d>len+.001||!Number.isSafeInteger(id)||id<1||
      !Number.isInteger(st)||st<0||st>5||!Number.isFinite(q)||
      (attrs!=null&&(typeof attrs!=='object'||Array.isArray(attrs))))return null;
  return {d:Math.min(d,len),item:{...attrs,id,st,q},airborne:airborne===1};
}
