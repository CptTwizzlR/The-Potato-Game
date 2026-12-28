const clamp = (x) => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));
export const startWash = () => ({ clumps: 1, loose: .38, underside: .32, side: 0 });
export function readWash(w) {
  if (!w || !Number.isFinite(w.clumps) || !Number.isFinite(w.loose) || !Number.isFinite(w.underside)) return null;
  return {clumps:clamp(w.clumps),loose:clamp(w.loose),underside:clamp(w.underside),side:w.side===1?1:0,
    angle:!!w.angle,checked:!!w.checked,second:!!w.second};
}
export function washRecord(w) {
  if (!w) return;
  return {...w, ...Object.fromEntries(['clumps','loose','underside'].map(k=>[k,Math.ceil(w[k]*1000)/1000]))};
}
export const soil = (w) => w ? .42*w.clumps + .38*w.loose + .20*w.underside : 0;
export const washQuality = (w) => 1 - .22*soil(w);
// Kvalitetsskalan på vågen (Otto 2026-12-28): 0 % rött, orange, gult, 100 % grönt. Varje procent får en egen färg.
export const pctColor = (pct) => `hsl(${(Math.max(0,Math.min(100,pct))*1.2).toFixed(1)}, 85%, 52%)`;
export const washPhase = (w) => w?.checked ? 'check' : !w || w.clumps>0 ? 'brush' : 'rinse';
export function brush(w, amount, spot=false) {
  const removed = Math.min(w.clumps,amount*(spot?1.35:1));
  w.clumps = Math.max(0,w.clumps-removed);
  w.loose=clamp(w.loose + removed*(spot?.12:.35));
  if (w.side) w.underside=Math.max(0,w.underside-removed*.20);
}
export function rinse(w, amount, canAngle=false) {
  w.loose=Math.max(0,w.loose-amount);
  if(w.angle&&canAngle) w.underside=Math.max(0,w.underside-amount*.78);
  w.checked=w.loose===0 && (!(w.angle&&canAngle) || w.underside===0);
}
