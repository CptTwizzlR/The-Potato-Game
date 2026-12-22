// Next 19: kvalitet i procent och nivåer (en nivå per 10 %). Bara läsfunktioner.
import { G } from './state.js';
import { QUALITY, BAGS, STANDARD_MACHINE_TIER } from './config.js';
import { recipeMult } from './recipes.js';
import { level } from './skills.js';

const clamp = (x) => Math.max(0, Math.min(1, x));
const CRAFT = ['wash', 'peel', 'slice', 'fry', 'season', 'bag'];

// Delarna som bygger kvaliteten för en linje, 0–1 var. q = varans kvalitetsfaktor (it.q).
export function qualityParts(li, r, q) {
  const st = G.lines[li] ? G.lines[li].st.slice(0, 6) : [];
  return {
    proc: clamp((q - QUALITY.procLo) / (QUALITY.procHi - QUALITY.procLo)),
    equip: st.length ? st.reduce((a, s) => a + Math.min(s.tier, STANDARD_MACHINE_TIER) / STANDARD_MACHINE_TIER, 0) / st.length : 0,
    craft: clamp(CRAFT.reduce((a, sk) => a + level(sk), 0) / CRAFT.length / QUALITY.craftLevel),
    recipe: r ? clamp((recipeMult(r) / BAGS[r.bag].v - 1) / QUALITY.recipeTop) : 0,
  };
}
// Kvalitet i procent, 1–100.
export function qualityPct(li, r, q) {
  const p = qualityParts(li, r, q), w = QUALITY.w;
  return Math.max(1, Math.min(100, Math.round(100 * (p.proc * w.proc + p.equip * w.equip + p.craft * w.craft + p.recipe * w.recipe))));
}
export const gradeOf = (pct) => Math.max(1, Math.min(10, Math.ceil(pct / 10)));
export const gradePrice = (pct) => QUALITY.priceLo + ((QUALITY.priceHi - QUALITY.priceLo) * pct) / 100;
// Nivån som streck, t.ex. ▮▮▮▯▯▯▯▯▯▯
export const gradeBar = (g) => '▮'.repeat(g) + '▯'.repeat(10 - g);
// Snittkvaliteten på de senast sålda påsarna (för HUD och köparnas krav).
export const recentPct = () => (G.qs.length ? Math.round(G.qs.reduce((a, b) => a + b, 0) / G.qs.length) : 0);
