// Next 16: utbud och efterfrågan. Läsfunktioner här; G.market ändras bara via logic.js (act-vägar).
// G.market = { sat: { nyckel: { s, t } }, today: { rid: { n, v } }, hist: { rid: [{ d, n, f }] } }
// today: sålda påsar och summan av prisfaktorerna, så att historiken visar snittpriset man fick.
// Nyckel = recept-id för hemmamarknaden, 'm:<marknad>:<recept-id>' för export.
// stk = köparnas lager (styr priset). Mättnaden s (bara försäljningstakten i grafen) avtar exponentiellt med tiden (minne MARKET.memory dagar), så den räknas ut vid behov
// i stället för att ändras varje bildruta.
import { G } from './state.js';
import { MARKET, DAY_LENGTH } from './config.js';
import { recipeById, demandFactor } from './recipes.js';
import { demandSeason } from './season.js';
import { eventDemandMul } from './events.js';

const tau = () => MARKET.memory * DAY_LENGTH;
const day = () => Math.floor(G.time / DAY_LENGTH) + 1;

// Efterfrågan i påsar per dag. Exportmarknader tål en andel av hemmamarknaden.
// Next 18: säsong och helg ändrar efterfrågan (gäller hemmamarknaden och export).
export const demandOf = (rid, m, day) => Math.max(1, Math.round(MARKET.demand * demandFactor(recipeById(rid)) * (m ? MARKET.exportShare : 1) * demandSeason(day) * eventDemandMul(recipeById(rid), day)));
export const marketKey = (rid, m) => (m ? `m:${m}:${rid}` : rid);

// Hur mycket marknaden "har kvar" av det man sålt, i påsar.
export function satOf(key) {
  const e = G.market && G.market.sat[key];
  return e ? e.s * Math.exp(-(G.time - e.t) / tau()) : 0;
}

// Köparnas eget lager (Otto 2026-12-13): det man säljer hamnar på hyllorna och säljs av i takt med
// efterfrågan, D påsar per dag. Det som är kvar trycker ned priset tills det är sålt, även flera dagar senare.
export function stockOf(key, D) {
  const e = G.market && G.market.stk && G.market.stk[key];
  return e ? Math.max(0, e.s - (D * (G.time - e.t)) / DAY_LENGTH) : 0;
}
export const stockKey = (rid, m) => stockOf(marketKey(rid, m), demandOf(rid, m));
// Dagar tills hyllorna är tomma igen.
export const clearDays = (rid, m) => stockKey(rid, m) / demandOf(rid, m);

// Dagligt brus: samma för alla spelare samma dag.
function noise(rid) {
  let h = day() * 131;
  for (const ch of rid) h = (h * 17 + ch.charCodeAt(0)) % 10007;
  return 1 + MARKET.noise * ((h % 2001) / 1000 - 1);
}

// Prisfaktor utan brus, för en given mättnad: 1 tills man säljer mer än efterfrågan, sedan faller den mot golvet.
export function curve(stk, D) {
  const r = stk / (D * MARKET.shelf);
  return r <= 1 ? 1 : Math.max(MARKET.floor, 1 / (1 + MARKET.slope * (r - 1)));
}

// Prisfaktor just nu för ett recept på hemmamarknaden (m = undefined) eller en exportmarknad.
export const marketMult = (rid, m) => curve(stockKey(rid, m), demandOf(rid, m)) * noise(m ? m + rid : rid);

// Försäljningstakt per dag (utjämnad), det grafen jämför med efterfrågan.
export const rateOf = (rid, m) => Math.round(satOf(marketKey(rid, m)) / MARKET.memory);
export const soldToday = (rid) => (G.market && G.market.today[rid] ? G.market.today[rid].n : 0);
export const historyOf = (rid) => (G.market && G.market.hist[rid]) || [];
