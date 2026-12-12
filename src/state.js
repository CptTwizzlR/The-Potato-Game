// Spelstatus G: allt som ska sparas (och i framtiden synkas mellan spelare i multiplayer).
// G får bara ändras via act() i logic.js.
import { STATIONS, SAVE_KEY, START } from './config.js';

export const newLine = () => ({ st: STATIONS.map(() => ({ tier: 0, lvl: 0 })) });
export const newLedger = (day) => ({ day, income: 0, out: {} }); // dagens intäkter och utgifter per kategori
export const fresh = () => ({
  v: 4, money: START.money, sold: 0, flavor: 0, qs: [], lines: [newLine()],
  time: 0, // spelade sekunder, ger dag och klocka
  stock: { potatoes: START.potatoes, parts: {} }, // parts: reservdelar i lagret, { gear: 2, ... }
  today: newLedger(1), days: [], // days = sammanfattning av tidigare dagar
  earned: 0, bankrupt: false,
  orders: [], // beställningar på väg: { kind: 'potatoes' | 'machine', ..., eta }
  players: { p1: { cls: null } }, // spelare och deras klass (worker, manager, farmer)
});

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.v === 4 && s.lines && s.lines.length && !s.bankrupt) {
      s.orders = s.orders || []; // sparningar från Next 2 saknar beställningar
      s.players = s.players || { p1: { cls: null } }; // sparningar från Next 3 saknar klass
      s.stock.parts = s.stock.parts || {}; // sparningar från före Next 4 saknar reservdelar
      return s;
    }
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
  pid: 'p1', // vilken spelare i G.players som spelar på den här datorn
};
