// Otto 2026-12-16: korten i väljaren vid fritösen (pick.js): en frityrkorg med chips, ljusa för regular
// och mörkare för deep fried, och tiden i oljan.
import { FRIES, FRY_IDEAL } from './config.js';

const secs = (f) => +(FRY_IDEAL * FRIES[f].t).toFixed(1);
function basketSvg(f) {
  const deep = f !== 'regular', chip = deep ? '#b87525' : '#f2c35a', oil = deep ? 6 : 14;
  const chips = [[28, 30], [42, 24], [56, 29], [70, 25], [35, 38], [62, 37]].map(([x, y], i) =>
    `<ellipse cx="${x}" cy="${y + oil}" rx="9" ry="5" transform="rotate(${(i * 37) % 50 - 25} ${x} ${y + oil})" fill="${chip}"/>`).join('');
  return `<svg viewBox="0 0 100 74" aria-hidden="true">` +
    `<rect x="10" y="${30 + oil}" width="80" height="${40 - oil}" rx="4" fill="#d9a72b" opacity="0.55"/>` + chips +
    `<path d="M 18 ${22 + oil} L 82 ${22 + oil} L 78 ${54} L 22 ${54} Z" fill="none" stroke="#c9d1da" stroke-width="3"/>` +
    `<path d="M 82 ${24 + oil} L 96 ${12 + oil}" stroke="#3b4048" stroke-width="5" stroke-linecap="round"/>` +
    `<text x="50" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#3b4048">${secs(f)} s</text></svg>`;
}
export const fryItems = (frs) => frs.map((f) => ({ icon: basketSvg(f), n: FRIES[f].n }));
