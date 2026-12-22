// Gränser för manuella tekniker. Ingen effekt sker bara för att noden är köpt.
export const FRY_TECH = Object.freeze({
  bubbleLead: 0.48,
  peekSeconds: 0.72,
  shakeSeconds: 0.40,
  tiltExtraSeconds: 0.45,
  carrySeconds: 0.48,
  restSeconds: 0.75,
  dipLimit: 2,
  crumbLoad: 0.016,
  crumbUnshaken: 0.022,
  crumbsMax: 0.16,
  skimMax: 0.09,
  filterClarity: 0.06,
});

export function fryPressMode(part, step, state) {
  if (part === 'out') return step < 0 && state.canDip ? 'secondDip'
    : step > 0 && state.canSwap ? 'basketSwap' : null;
  if (part !== 'work') return null;
  if (state.frying) return step < 0 && state.canShake ? 'shake'
    : step > 0 && state.canPeek ? 'peek' : null;
  if (state.loaded) return step < 0 && state.canShake ? 'shake' : null;
  return step < 0 && state.canSkim ? 'skim' : null;
}

export function fryingOilGuide(wear, crumbs, perPortion, usableFilter) {
  const oil = Math.max(0, Math.min(1, (wear || 0) + (crumbs || 0)));
  const portions = perPortion > 0 ? Math.max(0, Math.floor((.8-oil)/perPortion)) : 0;
  const advice = oil >= .72 ? (usableFilter && oil < .92 ? 'filter before the next batch' : 'change before the next batch')
    : oil >= .45 && usableFilter ? 'filter soon' : 'keep using';
  return { oil, portions, advice };
}

export function restedFryTime(time, ideal, zone, selected) {
  if (!selected || time >= ideal-zone || time + FRY_TECH.carrySeconds < ideal-zone) return time;
  return Math.min(ideal, time + FRY_TECH.carrySeconds);
}

export function fryDipTime(first, redip, ideal) {
  return Math.min(ideal+FRY_TECH.dipLimit, first+Math.max(0,Math.min(redip,FRY_TECH.dipLimit)));
}
