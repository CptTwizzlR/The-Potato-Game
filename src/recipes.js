// Recept och potatissorter (Next 6). Bara läsfunktioner; ändringar sker via act() i logic.js.
import { G } from './state.js';
import { RECIPES, VARIETIES, CUTS, FRIES, BAGS, FLAVORS, FRY_IDEAL, DEMAND, DISCOVERY, PRODUCTS, MARKET } from './config.js';
import { PRODUCT_RECIPES, productOf } from './products.js';
import { partOpen } from './skills.js';

// Otto 2026-12-14: recept upptäcks. Varje linje har en plan (potatis, snitt, fritering, krydda, påse),
// men smaken bestäms av det som faktiskt ligger i kryddtrumman. Varje kombination är ett recept:
// de namngivna i RECIPES har sitt namn, övriga får ett namn av delarna och id 'x:<delar>'.
export const PARTS = ['variety', 'cut', 'fry', 'flavor', 'bag'];
export const partsOf = (r) => ({ variety: r.variety, cut: r.cut, fry: r.fry, flavor: r.flavor, bag: r.bag });
const keyOf = (p) => PARTS.map((k) => p[k]).join('|');
const same = (a, b) => PARTS.every((k) => a[k] === b[k]);
const CUT_N = { thin: 'Thin Cut', crinkle: 'Crinkle Cut' };
export function comboName(p) {
  const w = [];
  if (p.bag === 'maxi') w.push('Maxi');
  if (p.variety !== 'russet') w.push(VARIETIES[p.variety].n);
  if (CUT_N[p.cut]) w.push(CUT_N[p.cut]);
  if (p.fry === 'kettle') w.push('Deep Fried');
  w.push(FLAVORS[p.flavor].n);
  return w.join(' ');
}
const virt = {};
// Receptet för en kombination av delar (namngivet, eget från testköket eller ett nytt med genererat namn).
export function recipeFor(p) {
  const named = RECIPES.find((r) => same(r, p)) || G.custom.find((r) => same(r, p));
  if (named) return named;
  const id = 'x:' + keyOf(p);
  if (!virt[id]) virt[id] = { id, n: comboName(p), ...partsOf(p), found: true };
  return virt[id];
}
function parseId(id) {
  const [variety, cut, fry, fl, bag] = id.slice(2).split('|');
  const p = { variety, cut, fry, flavor: +fl, bag };
  return VARIETIES[variety] && CUTS[cut] && FRIES[fry] && FLAVORS[p.flavor] && BAGS[bag] ? recipeFor(p) : null;
}
export const allRecipes = () => RECIPES.concat(G.custom);
export const recipeById = (id) => PRODUCT_RECIPES[id] || (id && id.startsWith('x:') ? parseId(id) : allRecipes().find((r) => r.id === id)) || RECIPES[0];
// Upptäckta recept (G.found). Classic Salted har man från början.
export const owns = (id) => id === 'classic' || !!PRODUCT_RECIPES[id] || (G.found || []).includes(id);
export const ownedRecipes = () => ['classic'].concat((G.found || []).filter((id) => id !== 'classic')).map(recipeById);
// Linjens plan: vad den är inställd på att göra.
export const planOf = (li) => G.lines[li].plan || partsOf(recipeById(G.lines[li].recipe));
export const lineRecipe = (li) => PRODUCT_RECIPES[productOf(li)] || recipeFor(planOf(li)); // Next 26: pommes frites och vodka
// Sålda påsar per recept (demand-grafen visas först när man sålt en påse, Otto).
export const soldOf = (rid) => (G.soldR && G.soldR[rid]) || 0;

// Andel av grundefterfrågan som vill ha receptet (DEMAND i config). 1 = lika många som Classic Salted.
export function demandFactor(r) {
  if (r.product) return PRODUCTS[r.product].demand / MARKET.demand; // Next 26: egen marknad per produkt
  const d = DEMAND, own = r.own ? 0.8 : 1; // gamla husrecept från testköket
  const famous = RECIPES.some((x) => x.id === r.id && x.price) ? d.famous : 1;
  const cross = matchPairs(r).reduce((a, p) => a * p.x, 1);
  return (d.flavor[r.flavor] ?? 0.3) * d.cut[r.cut] * d.fry[r.fry] * d.variety[r.variety] * d.bag[r.bag] * famous * own * cross;
}
// Korsningarna i DEMAND.pairs som gäller för receptet.
export const matchPairs = (r) => r.product ? [] : DEMAND.pairs.filter((p) => PARTS.every((k) => p[k] === undefined || p[k] === r[k]));
// Värdefaktor: hur mycket mer än en vanlig saltad påse receptet säljs för.
// Next 23: vissa upptäckter säljs för mer (DISCOVERY.bonus[id].price).
export const recipeMult = (r) => r.product ? PRODUCTS[r.product].v : VARIETIES[r.variety].v * CUTS[r.cut].v * FRIES[r.fry].v * FLAVORS[r.flavor].v * BAGS[r.bag].v * (r.demand || 1) * ((DISCOVERY.bonus[r.id] || {}).price || 1);

// Tidsfaktor per station för en vara (skivning, fritering, påsning tar olika lång tid beroende på recept).
export function stepTime(k, r) {
  if (!r) return 1;
  if (r.product) return PRODUCTS[r.product].t[k] || 1;
  if (k === 2) return CUTS[r.cut].t;
  if (k === 3) return FRIES[r.fry].t;
  if (k === 5) return BAGS[r.bag].t;
  return 1;
}
export const fryIdeal = (r) => (r && r.product ? PRODUCTS[r.product].fryIdeal || FRY_IDEAL : FRY_IDEAL * (r ? FRIES[r.fry].t : 1));

// Potatis i lagret per sort. Russet ligger kvar i G.stock.potatoes för att äldre kod och sparningar ska fungera.
export const potStock = (v) => (v === 'russet' ? G.stock.potatoes : G.stock.pv[v] || 0);
export const potTotal = () => Object.keys(VARIETIES).reduce((a, v) => a + potStock(v), 0);

// Delar man kan kombinera i testköket: allt som är upplåst i trädet.
export function knownParts() {
  const open = (key, list) => list.filter((v) => partOpen(key, v));
  return { variety: open('variety', Object.keys(VARIETIES)), cut: open('cut', Object.keys(CUTS)), fry: open('fry', Object.keys(FRIES)), flavor: open('flavor', FLAVORS.map((f, i) => i)), bag: open('bag', Object.keys(BAGS)) };
}

// Marknadens omdöme om ett eget recept: samma kombination ger alltid samma svar (0,75–1,3).
export function marketDemand(r) {
  const key = [r.variety, r.cut, r.fry, r.flavor, r.bag].join('|');
  let h = 7;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 100003;
  let d = 0.75 + (h % 56) / 100;
  if (r.fry === 'kettle' && r.cut === 'thin') d += 0.05; // marknaden gillar tunna kettlechips
  if (r.variety === 'sweet' && r.flavor === 0) d -= 0.1; // söt potatis med bara salt säljer sämre
  if (FLAVORS[r.flavor].none) d = 0.75; // osaltade chips vill få ha (Otto: går alltid att sälja, men billigt)
  return Math.round(Math.min(1.3, Math.max(0.75, d)) * 100) / 100;
}
export const stars = (d) => '★★★★★'.slice(0, Math.round((d - 0.7) / 0.12) + 1).padEnd(5, '☆');
