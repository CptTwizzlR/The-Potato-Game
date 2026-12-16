// Next 25: världshändelser och Spud News. Allt räknas fram ur speldagen (som season.js), så alla spelare
// får samma händelser samma dag och inget behöver sparas utom abonnemanget och vilka nyheter man sett (G.news).
// En händelse = { key, type, start, len, f }: börjar vid start (dagnummer), varar len dagar, f = smak (viral trend).
import { G } from './state.js';
import { EVENTS, FLAVORS, DAY_LENGTH } from './config.js';
import { seasonOf } from './season.js';

const hash = (n, salt) => { let h = (n * 2654435761 + salt * 40503) >>> 0; h = (h ^ (h >>> 15)) >>> 0; h = Math.imul(h, 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return (h % 10000) / 10000; };
// Speldagen som decimaltal: 1.0 = dag 1 börjar, 1.5 = mitt på dag 1.
export const dayF = () => G.time / DAY_LENGTH + 1;
const dayNow = () => Math.floor(dayF());
export const typeOf = (e) => EVENTS.list.find((t) => t.id === e.type);
// Kryddans id (Next 22 ger varje smak ett id), Unsalted räknas inte som krydda.
const spiceIds = () => FLAVORS.filter((f) => !f.none && f.id).map((f) => f.id);
// Smaker en viral trend kan gälla: kryddor som finns, utom de dyraste lyxsmakerna.
const trendable = () => FLAVORS.map((f, i) => i).filter((i) => !FLAVORS[i].none && FLAVORS[i].id && !EVENTS.noTrend.includes(FLAVORS[i].id));

// Alla händelser t.o.m. en viss dag, i ordning. Byggs ut dag för dag och sparas i en cache.
const cache = [];
let cacheTo = 0;
function build(to) {
  for (let d = cacheTo + 1; d <= to; d++) {
    cacheTo = d;
    if (d < EVENTS.firstDay || hash(d, 101) >= EVENTS.chance) continue;
    const live = cache.filter((e) => e.start <= d && e.start + e.len > d);
    if (live.length >= EVENTS.max) continue;
    const s = seasonOf(d).id;
    const ok = EVENTS.list.filter((t) => (!t.seasons || t.seasons.includes(s)) && !cache.some((e) => e.type === t.id && d - e.start < EVENTS.cooldown) && (!t.needs || FLAVORS.some((f) => f.id === t.needs)));
    if (!ok.length) continue;
    let r = hash(d, 202) * ok.reduce((a, t) => a + (t.w || 1), 0), t = ok[0];
    for (const x of ok) { r -= x.w || 1; if (r < 0) { t = x; break; } }
    const tr = trendable(), f = t.trend && tr.length ? tr[Math.floor(hash(d, 303) * tr.length)] : null;
    if (t.trend && f === null) continue;
    cache.push({ key: `${t.id}:${d}`, type: t.id, start: d, len: t.len, f });
  }
}
export function eventsUpTo(day) { build(day); return cache.filter((e) => e.start <= day); }

// Hur stark händelsen är vid en tidpunkt (0–1): en början, en topp och ett slut.
export function strength(e, d) {
  const t = d - e.start, L = e.len;
  if (t <= 0 || t >= L) return 0;
  const up = L * EVENTS.rise, top = L * EVENTS.peak;
  return t < up ? t / up : t < top ? 1 : 1 - (t - top) / (L - top);
}
// Heltalsdag betyder "den dagen", räknat mitt på dagen.
const at = (d) => (d === undefined ? dayF() : Number.isInteger(d) ? d + 0.5 : d);
const active = (d) => eventsUpTo(Math.floor(d)).filter((e) => strength(e, d) > 0);

// Vad händelsen gör med ett index: key = 'potato' eller kryddans id. idx.spice gäller alla kryddor.
const idxOf = (t, key) => (t.idx ? (t.idx[key] !== undefined ? t.idx[key] : key !== 'potato' && t.idx.spice !== undefined ? t.idx.spice : 1) : 1);
// Multiplikator på råvaruindexet (Next 22), t.ex. 1.3 vid torka.
export function eventIndexMul(key, day) {
  const d = at(day);
  return active(d).reduce((m, e) => m * (1 + (idxOf(typeOf(e), key) - 1) * strength(e, d)), 1);
}
// Vad händelsen gör med efterfrågan på ett recept: dem.all gäller allt, dem.trend den virala smaken, annars smakens id.
function demOf(e, r) {
  if (r.product) return 1; // Next 26: chipsnyheterna gäller inte pommes frites och vodka
  const t = typeOf(e), dm = t.dem || {}, f = FLAVORS[r.flavor] || {};
  let m = dm.all || 1;
  if (dm.trend && e.f === r.flavor) m *= dm.trend;
  if (f.id && dm[f.id]) m *= dm[f.id];
  return m;
}
export function eventDemandMul(r, day) {
  if (!r) return 1;
  const d = at(day);
  return active(d).reduce((m, e) => m * (1 + (demOf(e, r) - 1) * strength(e, d)), 1);
}
// Förseningar i sekunder för leveranser som beställs nu: kind = 'potato' eller 'spice'.
export const eventDelay = (kind) => Math.round(active(dayF()).reduce((a, e) => a + (((typeOf(e).delay || {})[kind] || 0) * Math.min(1, strength(e, dayF()) * 2)), 0));

// ---------- nyheterna ----------
const sub = () => EVENTS.sub[(G.news && G.news.sub) || 0];
export const warnDays = () => sub().warn;
// Händelser man känner till: de som har börjat, plus de som börjar inom förvarningen.
export function knownEvents() {
  const now = dayNow(), d = dayF();
  return eventsUpTo(now + warnDays()).filter((e) => e.start <= now + warnDays() && (e.start + e.len > d - EVENTS.keepDays));
}
export const phaseOf = (e, d = dayF()) => {
  const t = d - e.start;
  if (t < 0) return 'soon';
  if (t >= e.len) return 'over';
  return t < e.len * EVENTS.rise ? 'rising' : t < e.len * EVENTS.peak ? 'peak' : 'fading';
};
const fname = (e) => (e.f !== null && FLAVORS[e.f] ? FLAVORS[e.f].n : '');
const fill = (s, e) => s.replace(/\{f\}/g, fname(e));
export const headline = (e) => fill(typeOf(e).n, e);
export const storyOf = (e) => fill(typeOf(e).t, e);
const flavorName = (id) => { const f = FLAVORS.find((x) => x.id === id); return f ? f.n : id; };
// Vad som påverkas, som korta rader: { what, up, pct } där pct = toppens förändring i procent.
export function effectsOf(e) {
  const t = typeOf(e), out = [];
  for (const [k, v] of Object.entries(t.idx || {})) out.push({ what: k === 'potato' ? 'Potato price' : k === 'spice' ? 'All seasoning prices' : `${flavorName(k)} seasoning price`, up: v > 1, pct: Math.round((v - 1) * 100) });
  for (const [k, v] of Object.entries(t.dem || {})) out.push({ what: k === 'all' ? 'Demand for all chips' : k === 'trend' ? `Demand for ${fname(e)} chips` : `Demand for ${flavorName(k)} chips`, up: v > 1, pct: Math.round((v - 1) * 100) });
  for (const [k, v] of Object.entries(t.delay || {})) out.push({ what: k === 'potato' ? 'Potato deliveries late' : 'Seasoning deliveries late', up: true, pct: null, secs: v });
  return out;
}
// Nyheter man inte har läst än (för notisen och märket på fliken).
export const unseen = () => knownEvents().filter((e) => !(G.news && G.news.seen.includes(e.key)));
