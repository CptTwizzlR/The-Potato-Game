// Spelstatus G: allt som ska sparas (och i framtiden synkas mellan spelare i multiplayer).
// G får bara ändras via act() i logic.js.
import { STATIONS, SAVE_KEY } from './config.js';

export const newLine = () => ({ st: STATIONS.map(() => ({ tier: 0, lvl: 0 })) });
export const fresh = () => ({ v: 2, money: 0, sold: 0, flavor: 0, qs: [], lines: [newLine()] });

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.v === 2 && s.lines && s.lines.length) return s;
  } catch (e) { /* ingen sparning */ }
  return fresh();
}

export const G = load();

export function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) { /* lagring saknas */ }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* lagring saknas */ }
}

// Lokal sessionsstatus som inte sparas (kamera, öppen panel, vald station).
export const session = {
  started: false,
  mode: 'fp', // 'fp' förstaperson, 'tp' tredjeperson, 'tour' dokumentärläge
  prevMode: 'fp',
  panel: null, // null, 'office' eller en station
  target: null, // närmaste station eller 'office'
  tour: { i: 0, t: 0 },
  locked: false,
};
