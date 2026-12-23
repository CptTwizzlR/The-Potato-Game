// Samma chipportion räknas hela vägen; brickan skapar inte en extra portion.
export const BAG_TECH = {
  pourSeconds: 1.65, stopMin: .91, stopMax: 1.07, travelMax: 1.32,
  spillFactor: .93, weakFactor: .88, fillMin: .75, sealSeconds: .48,
};
const { stopMin, stopMax, travelMax, spillFactor, weakFactor, fillMin } = BAG_TECH;
export function pourResult(travel) {
  const x = Math.max(0, Math.min(travelMax, travel));
  const spill = Math.max(0, x - stopMax) * spillFactor;
  return { amount: Math.min(1, x / stopMin) - spill, spill };
}
export const fillFactor = amount => fillMin + (1 - fillMin) * amount;
export const sealFactor = weak => weak ? weakFactor : 1;
export const bagPercent = bag => bag.g || 10; // samma reservvärde som äldre kartonger
export function cartonPercent(bags) {
  if (!bags.length) return null;
  return Math.floor(bags.reduce((total, b) => total + bagPercent(b), 0) / bags.length);
}
export function weakestBag(bags) {
  return bags.reduce((worst, bag, i) => worst === -1 || bagPercent(bag) < bagPercent(bags[worst]) ? i : worst, -1);
}
export function savedSeal(o) {
  return o && ['weak', 'short', 'checked', 'redone'].every(k => typeof o[k] === 'boolean')
    ? { weak:o.weak, short:o.short, checked:o.checked, redone:o.redone } : null;
}
