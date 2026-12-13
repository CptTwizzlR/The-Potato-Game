// Recept och potatissorter (Next 6). Bara läsfunktioner; ändringar sker via act() i logic.js.
import { G } from './state.js';
import { RECIPES, VARIETIES, CUTS, FRIES, BAGS, FLAVORS, FRY_IDEAL } from './config.js';
import { recipeOpen, partOpen } from './skills.js';

export const allRecipes = () => RECIPES.concat(G.custom);
export const recipeById = (id) => allRecipes().find((r) => r.id === id) || RECIPES[0];
// Next 14: färdiga recept är ens egna när alla delar är upplåsta i trädet. Egna recept från testköket ligger i G.recipes.
export const owns = (id) => { const r = allRecipes().find((x) => x.id === id); return !!r && (r.own ? G.recipes.includes(id) : recipeOpen(r)); };
export const ownedRecipes = () => allRecipes().filter((r) => owns(r.id));
export const lineRecipe = (li) => recipeById(G.lines[li].recipe);

// Värdefaktor: hur mycket mer än en vanlig saltad påse receptet säljs för.
export const recipeMult = (r) => VARIETIES[r.variety].v * CUTS[r.cut].v * FRIES[r.fry].v * FLAVORS[r.flavor].v * BAGS[r.bag].v * (r.demand || 1);

// Tidsfaktor per station för en vara (skivning, fritering, påsning tar olika lång tid beroende på recept).
export function stepTime(k, r) {
  if (!r) return 1;
  if (k === 2) return CUTS[r.cut].t;
  if (k === 3) return FRIES[r.fry].t;
  if (k === 5) return BAGS[r.bag].t;
  return 1;
}
export const fryIdeal = (r) => FRY_IDEAL * (r ? FRIES[r.fry].t : 1);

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
  return Math.round(Math.min(1.3, Math.max(0.75, d)) * 100) / 100;
}
export const stars = (d) => '★★★★★'.slice(0, Math.round((d - 0.7) / 0.12) + 1).padEnd(5, '☆');
