// Next 22: råvaruindex. Potatisen och varje krydda har ett eget index runt 100.
// Bara läsfunktioner ur speldagen (som season.js), så indexet behöver inte sparas och är lika för alla spelare.
// Nyckel: 'potato' eller kryddans id i FLAVORS (salt, paprika, cheese …). Unsalted har inget eget index.
import { G } from './state.js';
import { RAW_INDEX, FLAVORS, DAY_LENGTH } from './config.js';
import { potatoSeason, seasonOf } from './season.js';
import { eventIndexMul } from './events.js';

const dayNow = () => Math.floor(G.time / DAY_LENGTH) + 1;
const salt = (key) => { let h = 17; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h; };
// Slumptal −1 … 1 för en heltalspunkt och en nyckel.
const rnd = (n, s) => { let h = (n * 2654435761 + s * 40503) >>> 0; h = (h ^ (h >>> 15)) >>> 0; h = Math.imul(h, 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return ((h % 20001) / 10000) - 1; };
// Mjuk kurva: slumpvärden i knutpunkter var k:e dag, mjukt sammanvävda däremellan.
function smooth(day, k, s) {
  const t = day / k, i = Math.floor(t), f = t - i, e = f * f * (3 - 2 * f);
  return rnd(i, s) * (1 - e) + rnd(i + 1, s) * e;
}

// Inställningarna för en råvara (standard + egna värden).
export function indexCfg(key) {
  if (key === 'potato') return RAW_INDEX.potato;
  return { ...RAW_INDEX.spice, ...(RAW_INDEX.spices[key] || {}) };
}
// Råvarorna som har ett index: potatis + alla kryddor utom Unsalted.
export const INDEX_KEYS = ['potato'].concat(FLAVORS.filter((f) => !f.none).map((f) => f.id));
export const indexName = (key) => (key === 'potato' ? 'Potato' : (FLAVORS.find((f) => f.id === key) || {}).n || key);
export const flavorKey = (fi) => (FLAVORS[fi] && !FLAVORS[fi].none ? FLAVORS[fi].id : null);

// Indexet en viss dag (standard: i dag). Ett heltal, oftast 80–120.
export function rawIndex(key, day = dayNow()) {
  const c = indexCfg(key), s = salt(key);
  const wave = (1 - c.slow) * smooth(day, c.knot, s) + c.slow * smooth(day, c.knot * 3, s + 7);
  let v = c.start * (1 + c.swing * wave + c.jitter * rnd(day, s + 13));
  if (key === 'potato') v *= 1 + c.season * (potatoSeason(day) - 1); // säsong och dålig skörd
  else if (c.season) v *= c.season[seasonOf(day).id] || 1;
  v *= eventIndexMul(key, day); // Next 25: världshändelser (torka, fast lastskepp …) flyttar indexet
  return Math.round(Math.max(RAW_INDEX.min, Math.min(RAW_INDEX.max, v)));
}
// Ändring mot i går, i indexpunkter.
export const indexMove = (key, day = dayNow()) => rawIndex(key, day) - rawIndex(key, Math.max(1, day - 1)); // dag 1 har ingen dag före (säsongen saknas för dag 0)
// Historik för graferna: de senaste n dagarna fram till i dag.
export const indexHistory = (key, n = RAW_INDEX.history) => { const d = dayNow(); return Array.from({ length: n }, (_, i) => ({ d: d - n + 1 + i, v: rawIndex(key, Math.max(1, d - n + 1 + i)) })).filter((p) => p.d >= 1); };

// Faktor på inköpspriset (potatis eller krydda).
export const rawBuyMult = (key, day) => 1 + RAW_INDEX.buy * (rawIndex(key, day) / 100 - 1);
// Faktor på chipsens säljpris: potatisindexet för alla chips, kryddans index för chipsen med den kryddan.
export function rawSellMult(r, day) {
  let m = 1 + RAW_INDEX.sellPotato * (rawIndex('potato', day) / 100 - 1);
  const k = r && flavorKey(r.flavor);
  if (k) m *= 1 + RAW_INDEX.sellSpice * (rawIndex(k, day) / 100 - 1);
  return m;
}
// Pil för HUD och listor.
export const arrow = (mv) => (mv > 0 ? '▲' : mv < 0 ? '▼' : '▬');
