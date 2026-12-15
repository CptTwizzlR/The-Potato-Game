// Otto 2026-12-15: när man byter snitt vid skärstationen (1, 2, 3 eller d-paden) visas bladen stort på skärmen,
// och det valda bladet är störst, så att det syns vad man väljer.
import { CUTS } from './config.js';
import { showPick } from './pick.js';

// Bladets egg och skivan det ger: rak och tjock, rak och tunn, eller räfflad.
function wave(y, amp, n) {
  let d = `M 10 ${y}`;
  for (let i = 1; i <= n; i++) d += ` Q ${10 + (i - 0.5) * (80 / n)} ${y + (i % 2 ? amp : -amp)} ${10 + i * (80 / n)} ${y}`;
  return d;
}
function bladeSvg(cut) {
  const crinkle = cut === 'crinkle', th = cut === 'thin' ? 3 : 7;
  const edge = crinkle ? wave(40, 5, 6) : 'M 10 40 L 90 40';
  const slice = crinkle ? `<path d="${wave(58, 5, 6)}" stroke="#f2c35a" stroke-width="${th}" fill="none" stroke-linecap="round"/>`
    : `<rect x="12" y="${58 - th / 2}" width="76" height="${th}" rx="${th / 2}" fill="#f2c35a"/>`;
  return `<svg viewBox="0 0 100 74" aria-hidden="true">` +
    `<path d="M 14 10 L 86 10 L 90 32 L 10 32 Z" fill="#8d96a3"/><path d="M 10 32 L 90 32 L 90 40 L 10 40 Z" fill="#c9d1da"/>` +
    `<path d="${edge}" stroke="#eef3f8" stroke-width="2.5" fill="none"/>` +
    `<circle cx="28" cy="20" r="3.5" fill="#5b636e"/><circle cx="72" cy="20" r="3.5" fill="#5b636e"/>${slice}</svg>`;
}
export const showCutPick = (cuts, sel, s) => showPick(cuts.map((c) => ({ icon: bladeSvg(c), n: CUTS[c].n })), cuts.indexOf(sel), s);
