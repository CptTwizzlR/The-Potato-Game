// Gränser för det manuella skalsteget. Makulerar inte tidigare kvalitet eller XP.
export const PEEL = Object.freeze({
  bulk: .8, cleanupSeconds: .38, shortCycle: .83, crankZone: .13,
  spotTime: .52, tipTime: .65, eyeTime: .4, bruiseTime: .47,
  spiralRate: 1.22, reverseRate: 1.28, bruiseYield: .98,
  rescueAccuracy: .72, allPatches: 7,
});
export const PEEL_PATCHES = ['left tip', 'potato eye', 'right tip'];
export const PEEL_GRIPS = ['Straight stroke', 'Spiral Peel', 'Reverse Stroke'];
export function peelPatch(mask, current = 0, step = 0) {
  for (let i=0; i<3; i++) {
    const j = (current + step + i + 3) % 3;
    if (mask & 1 << j) return j;
  }
  return 0;
}
