import { CELLAR_MATERIALS } from './cellar-rules.js';
import { oldVodkaBusiness } from './rumour-rules.js';
// Next 26: fler produkter av potatisen (pommes frites, potatisvodka). Bara läsfunktioner;
// G ändras via act() i logic.js. Varje linje gör en produkt, G.lines[i].product (saknas = chips).
import { G } from './state.js';
import { PRODUCTS, STATIONS, BASE_PARTS, UNSALTED } from './config.js';
import { hasEff } from './skills.js';

const CHIP_STAGES = ['potato', 'peeled potato', 'slices', 'fried chips', 'seasoned chips', 'bag of chips'];
const CHIP_PLURAL = ['potatoes', 'peeled potatoes', 'slices', 'fried chips', 'seasoned chips', 'bags of chips'];

// Ett "recept" per produkt, så att marknaden, kvaliteten och lådan kan räkna med dem som med chipsrecept.
// Delarna är chipsens grunddelar så att kod som läser r.variety, r.bag osv. fungerar.
export const PRODUCT_RECIPES = Object.fromEntries(Object.entries(PRODUCTS).filter(([k]) => k !== 'chips')
  .map(([k, p]) => [k, { id: k, n: p.n, product: k, ...BASE_PARTS, flavor: UNSALTED }]));
export const isProduct = (rid) => !!PRODUCT_RECIPES[rid];
export const itemProduct = (it) => (it && it.r && it.r.product) || 'chips';

export const productOf = (li) => (G.lines[li] && G.lines[li].product) || 'chips';
export const hasLicense = (p) => !PRODUCTS[p].license || (G.licenses || []).includes(p);
// Är produkten upplåst? Pommes frites: Research. Vodka: Research och licens.
export const productVisible = p=>p!=='vodka'||oldVodkaBusiness(G);
export const productOpen = (p) => p === 'chips' || (productVisible(p) && (hasEff(PRODUCTS[p].node) && hasLicense(p)));
// Varför produkten inte går att välja (null = går).
export function productBlock(p) {
  if (p === 'chips') return null;
  if(!productVisible(p))return 'Unavailable';
  if (!hasEff(PRODUCTS[p].node)) return 'Research it first (office computer, Research)';
  if (!hasLicense(p)) return 'Needs a licence';
  return null;
}

// Stationens namn, verb och info för linjens produkt.
export function stationDef(li, k) {
  const o = PRODUCTS[productOf(li)].stations;
  return o && o[k] ? { ...STATIONS[k], ...o[k] } : STATIONS[k];
}
// Varans namn i ett steg (stage 0–5).
export const stageNameOf = (p, st, many) => {
  const P = PRODUCTS[p];
  return (many ? (P && P.plural) || CHIP_PLURAL : (P && P.stages) || CHIP_STAGES)[st];
};
export const stageName = (it, many) => it?.cellarStep ? CELLAR_MATERIALS[it.cellarStep]+(many?'s':'') : stageNameOf(itemProduct(it), it.stage, many);
export const unitOf = (rid, many = true) => { const p = PRODUCTS[(PRODUCT_RECIPES[rid] || {}).product || 'chips']; return many ? p.units : p.unit; };
// Jäskaret på vodkalinjen: { q: [kvalitet per mos], at: G.time när det förseglades }
export const fermentTime = () => PRODUCTS.vodka.ferment;
