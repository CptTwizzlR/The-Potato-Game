// Otto 2026-12-15: korten i väljaren vid kryddstationen (pick.js): karen med sin hög, det valda är störst.
import { FLAVORS, CONSUME } from './config.js';

// Ett kar sett snett framifrån med en hög krydda som är lika stor som det som är kvar.
function tubSvg(t) {
  const full = t.n > 0, c = full ? FLAVORS[t.f].c : '#6b7076', r = full ? Math.max(0.15, t.n / CONSUME.hopper) : 0;
  const ctrl = 46 - 2 * (38 * r + 4); // högens topp hamnar mitt emellan kanten och kontrollpunkten
  const heap = full ? `<path d="M 16 46 Q 50 ${ctrl} 84 46 Z" fill="${c}"/>` : '';
  return `<svg viewBox="0 0 100 74" aria-hidden="true">${heap}` +
    `<path d="M 12 44 L 88 44 L 82 68 L 18 68 Z" fill="#c9d1da"/><path d="M 12 44 L 88 44 L 86 50 L 14 50 Z" fill="#eef3f8"/>` +
    `<text x="50" y="64" text-anchor="middle" font-size="12" font-weight="700" fill="#3b4048">${full ? `${t.n}/${CONSUME.hopper}` : 'empty'}</text></svg>`;
}
export const tubItems = (s) => s.data.tubs.map((t) => ({ icon: tubSvg(t), n: t.n > 0 ? FLAVORS[t.f].n : 'Unsalted' }));
