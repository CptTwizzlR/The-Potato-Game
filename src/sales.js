// Next 17: köpare och säljavtal. Läsfunktioner; G.sales ändras bara via logic.js.
// G.sales = { to: köpare, rep: { id: 0–100 }, today: { id: påsar }, contracts: [{ id, b, perDay, end, excl, got }], agent }
import { G } from './state.js';
import { BUYERS, SALES } from './config.js';
import { gradeOf, recentPct } from './quality.js';
import { owns } from './recipes.js';
import { sk } from './skills.js';
import { PRODUCT_RECIPES } from './products.js';
import { PRODUCTS } from './config.js';

export const repOf = (b) => Math.floor((G.sales.rep[b] || 0));
export const boughtToday = (b) => G.sales.today[b] || 0;
export const takes = (b, rid, g) => { const B = BUYERS[b]; return g >= B.minG && (!B.likes || B.likes.includes(rid)); };
export const exclusive = () => G.sales.contracts.find((c) => c.excl);
export const contractOf = (b) => G.sales.contracts.find((c) => c.b === b);
// Köpare man kan sälja till med sin nuvarande kvalitet.
export const canReach = (b) => gradeOf(recentPct() || 10) >= BUYERS[b].minG;
// Avtal som köparen erbjuder just nu (null = inget). Kräver rykte, kvalitet och ett recept de tar.
export function contractOffer(b) {
  const B = BUYERS[b];
  if (contractOf(b) || G.sales.contracts.length >= SALES.maxContracts || repOf(b) < SALES.contractRep || !canReach(b)) return null;
  if (B.likes && !B.likes.some((rid) => owns(rid))) return null;
  return { b, perDay: Math.round((B.vol * SALES.contractShare * (1 + repOf(b) / 100)) / 10) * 10, days: SALES.contractDays };
}
// Fördela lådans påsar på köpare. Ger en lista med { b, f } per påse: f = prisfaktor utöver påsens eget pris
// (köparens pris, eller avtalspriset utan marknadens prisfall: mk = false).
export function routeCrate(crate) {
  const used = {}, ex = exclusive(), out = [];
  const left = (b) => BUYERS[b].vol - boughtToday(b) - (used[b] || 0);
  const offer = (b) => { const c = contractOf(b); return c ? { f: BUYERS[b].pay * (1 + SALES.contractBonus + (sk('smoothtalker') || 0) + (c.excl ? SALES.exclusiveBonus : 0)), mk: false } : { f: BUYERS[b].pay, mk: true }; };
  for (const bag of crate) {
    const pr = PRODUCT_RECIPES[bag.rid]; // Next 26: pommes frites och vodka har egna köpare och egen marknad
    if (pr) { out.push({ b: null, prod: pr.product, f: PRODUCTS[pr.product].pay || 1, mk: true }); continue; }
    const g = gradeOf(bag.g || 10);
    let cands;
    if (ex) cands = [ex.b];
    else if (G.sales.agent) cands = Object.keys(BUYERS).sort((a, b) => offer(b).f - offer(a).f);
    else cands = [G.sales.to];
    let pick = cands.find((b) => takes(b, bag.rid, g) && left(b) > 0);
    if (!pick) pick = SALES.fallback; // hörnbutiken tar resten
    used[pick] = (used[pick] || 0) + 1;
    out.push({ b: pick, ...offer(pick) });
  }
  return out;
}
