// Next 18: säsonger och väder. Allt räknas fram ur speldagen, så alla spelare har samma väder samma dag.
import { G } from './state.js';
import { SEASON, DAY_LENGTH } from './config.js';

const dayNow = () => Math.floor(G.time / DAY_LENGTH) + 1;
const yearLen = () => SEASON.days * SEASON.list.length;
const hash = (n, salt) => { let h = (n * 2654435761 + salt * 40503) >>> 0; h = (h ^ (h >>> 15)) >>> 0; h = Math.imul(h, 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return (h % 10000) / 10000; };

export const seasonOf = (day = dayNow()) => SEASON.list[Math.floor((day - 1) / SEASON.days) % SEASON.list.length];
export const yearOf = (day = dayNow()) => Math.floor((day - 1) / yearLen()) + 1;
export const dayInSeason = (day = dayNow()) => ((day - 1) % SEASON.days) + 1;
export const isWeekend = (day = dayNow()) => ((day - 1) % 7) >= 5;
export function weatherOf(day = dayNow()) {
  const w = seasonOf(day).w, r = hash(day, 7);
  let acc = 0;
  for (const [id, p] of Object.entries(w)) { acc += p; if (r < acc) return id; }
  return Object.keys(w)[0];
}
export const weather = (day) => SEASON.weather[weatherOf(day)];
// Dålig skörd: avgörs per år och gäller från höstens första dag ett år framåt.
export function badHarvest(day = dayNow()) {
  const autumn = SEASON.days * 2; // dagar före hösten varje år
  const y = Math.floor((day - 1 - autumn) / yearLen());
  return y >= 0 && hash(y + 1, 13) < SEASON.badHarvest;
}
export const potatoSeason = (day) => seasonOf(day).potato * (badHarvest(day) ? SEASON.badHarvestPrice : 1);
export const demandSeason = (day) => seasonOf(day).demand * (isWeekend(day) ? SEASON.weekend : 1);
export const growSeason = (day) => seasonOf(day).grow * weather(day).grow;
export const canPlant = (day) => seasonOf(day).plant;
// Prognos för de närmaste dagarna (inklusive i dag).
export const forecastDays = (n = 4) => Array.from({ length: n }, (_, i) => { const d = dayNow() + i; return { d, s: seasonOf(d), w: weather(d), wid: weatherOf(d), weekend: isWeekend(d) }; });
