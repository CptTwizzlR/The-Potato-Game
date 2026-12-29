const clamp = (x) => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));
export const startWash = () => ({ clumps: 1, loose: .38, underside: .32, turned: 0, side: 0 });
export function readWash(w) {
  if (!w || !Number.isFinite(w.clumps) || !Number.isFinite(w.loose) || !Number.isFinite(w.underside)) return null;
  return {clumps:clamp(w.clumps),loose:clamp(w.loose),underside:clamp(w.underside),turned:clamp(w.turned),side:w.side===1?1:0,
    angle:!!w.angle,checked:!!w.checked,second:!!w.second};
}
export function washRecord(w) {
  if (!w) return;
  return {...w, ...Object.fromEntries(['clumps','loose','underside','turned'].map(k=>[k,Math.ceil((w[k]||0)*1000)/1000]))};
}
export const soil = (w) => w ? .42*w.clumps + .38*w.loose + .20*w.underside : 0;
// Brush Turn och Rinse Angle läggs ihop (Otto 2026-12-29): det som borstades bort från undersidan (turned)
// räknas en gång till när Rinse Angle har sköljt undersidan ren. Var för sig ger de samma som förut.
const comboBonus = (w) => w?.angle && w.underside===0 ? .20*(w.turned||0) : 0;
export const washQuality = (w) => 1 - .22*(soil(w)-comboBonus(w));
// Kvalitetsskalan på vågen (Otto 2026-12-28): 0 % rött, orange, gult, 100 % grönt. Varje procent får en egen färg.
export const pctColor = (pct) => `hsl(${(Math.max(0,Math.min(100,pct))*1.2).toFixed(1)}, 85%, 52%)`;
export const washPhase = (w) => w?.checked ? 'check' : !w || w.clumps>0 ? 'brush' : 'rinse';
export function brush(w, amount, spot=false) {
  const removed = Math.min(w.clumps,amount*(spot?1.35:1));
  w.clumps = Math.max(0,w.clumps-removed);
  w.loose=clamp(w.loose + removed*(spot?.12:.35));
  if (w.side) {
    const under=Math.min(w.underside,removed*.20);
    w.underside-=under; w.turned=(w.turned||0)+under;
  }
}
export function rinse(w, amount, canAngle=false) {
  w.loose=Math.max(0,w.loose-amount);
  if(w.angle&&canAngle) w.underside=Math.max(0,w.underside-amount*.78);
  w.checked=w.loose===0 && (!(w.angle&&canAngle) || w.underside===0);
}

// Verktyget ändrar bara arbetstid; jord, skador och teknikernas kvalitetsbonus är oförändrade.
export const washEquipment = (level, improvedTime, rinseRates) => {
  const i = Math.max(0, Math.min(3, (Math.floor(level) || 1) - 1));
  return { time: i === 0 ? 1 : improvedTime, rinse: rinseRates[i] };
};
