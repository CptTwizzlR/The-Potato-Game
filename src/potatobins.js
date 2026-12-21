// Varje lagerplats äger sina potatisar. Fält utan q är ännu inte individuellt bedömda.
import { STORAGE_UNITS, VARIETIES } from './config.js';

export const binItems = (g, k) => g.potatoBins[k] || [];
export const binCapacity = (g, k) => STORAGE_UNITS[g.storage[k]]?.cap || 0;
export const binRoom = (g, k) => Math.max(0, binCapacity(g, k) - binItems(g, k).length);

// Fördela nytillkomna råvaror i platsordning utan att flytta något som redan ligger i lager.
// Äldre sparningar kan redan ha ett överfullt lager. Behåll även de potatisarna.
export function distributePotatoes(g, entries) {
  let i = 0;
  for (let k = 0; k < g.storage.length && i < entries.length; k++) {
    const n = Math.min(entries.length - i, binRoom(g, k));
    g.potatoBins[k].push(...entries.slice(i, i + n));
    i += n;
  }
  if (i < entries.length) {
    const last = g.potatoBins.at(-1);
    for (; i < entries.length; i++) last.push(entries[i]);
  }
}

// Sammanställning för gamla sparfiler och system som bara behöver totalen.
export function syncPotatoTotals(g) {
  const counts = {};
  for (const bin of g.potatoBins) for (const { v } of bin) counts[v] = (counts[v] || 0) + 1;
  g.stock.potatoes = counts.russet || 0;
  delete counts.russet;
  g.stock.pv = counts;
}

export function initPotatoBins(g) {
  if (Array.isArray(g.potatoBins) && g.potatoBins.length === g.storage.length && g.potatoBins.every(Array.isArray)) {
    syncPotatoTotals(g);
    return g;
  }
  if (!g.storage.length) g.storage.push('sack');
  g.potatoBins = g.storage.map(() => []);
  const entries = [];
  for (const v of Object.keys(VARIETIES)) {
    const n = v === 'russet' ? g.stock.potatoes : g.stock.pv?.[v];
    for (let i = 0; i < (n || 0); i++) entries.push({ v, base: g.pq?.[v] || 1 });
  }
  distributePotatoes(g, entries);
  syncPotatoTotals(g);
  return g;
}
