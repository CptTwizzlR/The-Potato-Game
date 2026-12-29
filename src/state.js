import {normalizeMachineOwnership} from './machine-ownership.js';
import {newFactoryBulk,normalizeFactoryBulk} from './bulk-factory-rules.js';
import {freshHomeOven,normalizeHomeOven} from './home-oven-rules.js';
import {emptyCellarSales,normalizeCellarSales} from './cellar-sales.js';
import {extraDefaults,normalizeExtraFactories,normalizeExtraPlayer,emptyCellarPacking,normalizeCellarPacking} from './cellar-extra-rules.js';
import {convertDefault,normalizeConvertFactory,CONVERT_NODES} from './convert-rules.js';
import {mashDefault,normalizeMashFactory,MASH_NODES} from './mash-rules.js';
import {emptyCellar,normalizeCellar} from './cellar-rules.js';
import { normalizeRumour } from './rumour-rules.js';
import { savedSeasoningBlend, SEASONING_BLEND, stashSeasoning } from './seasoning-rules.js';
import { floorLevel, PREMISES_ID } from './config.js';
import { legacyPointOffset } from './skill-progression.js';
import { coopRole, coopRoom } from './coop-config.js';
import { loadCoopWorld } from './coop-persistence.js';
import { currentSoloWorld, markMountedFactoryUnreadable, restoreFactoryAutosave, saveFactoryAutosaves, writeFactoryAutosave, writeSoloWorld } from './save-store.js';
// Spelstatus G: allt som ska sparas (och i framtiden synkas mellan spelare i multiplayer).
// G får bara ändras via act() i logic.js.
import { SHED_EXPANSION, FARM_SITE, WHOLESALE, PRODUCTS, STATIONS, DAY_LENGTH, START, START_STORAGE, RESEARCH, SKILL_NODES, RECIPES, CONSUME, START_SPICE_RACKS, SPICE_RACKS, SPICE_JAR, SPICE_TUBS, SHED_DEED, STARTER_SHAKER_CAPACITY } from './config.js';
import { initPotatoBins } from './potatobins.js';

// crateMode: shop = den egna butiken, pack = påsarna sparas till kartonger.
export const newLine = () => consumables({ belt: false, recipe: 'classic', packer: false, crateMode: 'shop', st: STATIONS.map(({id}) => id === 'krydd' ? { tier: 0, lvl: 0, sel: 0, tubs: [{f: 0, n: STARTER_SHAKER_CAPACITY}] } : { tier: 0, lvl: 0 }) });
// Next 15: kryddbehållaren (hop) i kryddtrumman och oljans slitage (oil 0–1) i fritösen
const consumables = (l) => {
  const k = l.st[4], f = l.st[3];
  // Otto 2026-12-15: flera kryddkar (tubs), sel = det valda. Gamla sparningar: trummans innehåll blir kar 1.
  if (!k.tubs) { k.tubs = [k.hop || { f: 0, n: CONSUME.hopper }]; k.sel = 0; delete k.hop; }
  while (k.tubs.length < SPICE_TUBS) k.tubs.push({ f: null, n: 0 });
  if (!(k.sel >= 0 && k.sel < k.tubs.length)) k.sel = 0;
  if (f.oil === undefined) { f.oil = 0; f.filters = 0; }
  return l;
}; // belt: har linjen transportband
export const newLedger = (day) => ({ day, income: 0, out: {}, used: 0 }); // used = potatis som gått in i produktionen // dagens intäkter och utgifter per kategori
export const emptyShopSales = () => ({ n: 0, cash: 0, recipes: {} });
export const fresh = () => ({
  v: 4, premises: SHED_EXPANSION.from, money: START.money, sold: 0, flavor: 0, qs: [], lines: [newLine()],
  cellar: emptyCellar(), mashFactory:mashDefault(),convertFactory:convertDefault(),cellarExtras:extraDefaults(),cellarPacking:emptyCellarPacking(),cellarSales:emptyCellarSales(),
  bulk:newFactoryBulk(), machineStock:[], nextMachineId:1,
  homeOven:freshHomeOven(),
  rumour: null, // hemligt uppdrag låses upp av en betalande kund
  time: 0, // spelade sekunder, ger dag och klocka
  intro: { firstPotatoTaken: false, firstBagMade: false, russetOrdered: false, basketOrdered: false }, // äldre sparningar behåller sina mål
  stock: { potatoes: START.potatoes, pv: {}, parts: {}, spice: { 0: CONSUME.startSpice }, oil: CONSUME.startOil, filters: 0 }, // potatoes = russet, pv = övriga sorter // parts: reservdelar i lagret, { gear: 2, ... }
  today: newLedger(1), days: [], // days = sammanfattning av tidigare dagar
  earned: 0, bankrupt: false,
  shedDeed: { total: SHED_DEED.total, remaining: SHED_DEED.total }, chipPotatoes: 0,
  orders: [], // beställningar på väg: { kind: 'potatoes' | 'machine', ..., eta }
  equip: { carry: 0 },
  flooring: 0,
  recipes: ['classic'], custom: [], found: ['classic'], soldR: {}, checked: 0, varieties: [], // upptäckta recept och sålda påsar per recept (Otto 2026-12-14)
  cartons: {}, // kartonger i lagret per recept: { classic: { n, q } }
  offers: [], deals: [], rep: WHOLESALE.repStart, orderRepPeak: WHOLESALE.repStart, nextOffer: 60, // grossisternas erbjudanden, accepterade ordrar och rykte // ägda recept och egna recept från testköket // bärredskap, index i CARRY
  players: { p1: { cls: null, mainPointOffset: 0 } }, // spelare och deras klass (worker, manager, farmer)
  ...supplyChain(), ...farm(), export: null,
  storage: [...START_STORAGE], // köpt förvaring i platsordning (Next 7d)
  spiceRacks: [...START_SPICE_RACKS], annex: false, // kryddhyllor i platsordning och förrådsrummet (Next 24)
  research: { done: [], seen: [], active: null }, // Next 29: företagets Research (klara projekt, väckta idéer, pågående projekt)
  market: { sat: {}, stk: {}, today: {}, hist: {} }, // utbud och efterfrågan (Next 16), se market.js
  shopSales: emptyShopSales(), shopBagsSold: 0, // dagens köp över den egna disken; separata från marknadsstatistiken
  news: { sub: 0, seen: [] }, // Next 25: nyhetsabonnemang och lästa nyheter, se events.js
});
// Next 9: kontorsnivå, vald leverantör, automatiska inköpsregler, kontrakt och potatisens kvalitet per sort i lagret
const supplyChain = () => ({ office: 0, supplier: 'local', rules: [], contracts: [], pq: {}, nextAuto: 0 });
// Next 8: fältet (null tills det köps) och sättpotatis per sort i lagret
const farm = () => ({ field: null, seeds: {} });
// Gamla sparningar får förvaring som motsvarar lokalens gamla lager (100, 400 eller 1 500 potatisar).
const oldStorage = (p) => (p === 'hall' ? Array(10).fill('shelf') : p === 'workshop' ? ['shelf', 'shelf', 'pallet', 'pallet'] : ['pallet', 'sack', 'sack']);
// Next 12: export (null tills exportavtalet köps): { trucks, trips: [{ id, m, load, pay, arrive, back, paid }] }

// Gamla sparningar får de delar som motsvarar recepten man redan äger.
function oldTree(s) {
  const own = RECIPES.filter((r) => s.recipes.includes(r.id)).concat(s.custom || []);
  return RESEARCH.filter((n) => n.part && own.some((r) => r[n.part[0]] === n.part[1])).map((n) => n.id);
}
// Next 29: det gamla trädet (s.tree) delas upp. Receptdelar och produkter blir klar Research för företaget,
// trick-noderna (Clean peel, Haggler …) blir Skills-noder hos varje spelare. Inget man låst upp försvinner.
function splitTree(s) {
  const t = s.tree || [];
  s.research = { done: RESEARCH.filter((r) => t.includes(r.id)).map((r) => r.id), seen: [], active: null };
  const nodes = SKILL_NODES.filter((n) => t.includes(n.id)).map((n) => n.id);
  for (const p of Object.values(s.players)) { p.nodes = [...new Set([...(p.nodes || []), ...nodes])]; delete p.spent; }
  delete s.tree;
}

function load(s) {
  try {
    if (s && s.v === 4 && s.lines && s.lines.length) {
      s.rumour = normalizeRumour(s.rumour);
      s.bulk=normalizeFactoryBulk(s.bulk);
      s.homeOven=normalizeHomeOven(s.homeOven);
      s.cellar=normalizeCellar(s);
      s.orders = s.orders || [];for(const o of s.orders)if(o.kind==='bulkModule'&&o.tier==null)o.tier=2;normalizeMachineOwnership(s); // sparningar från Next 2 saknar beställningar
      s.players = s.players || { p1: { cls: null } };
      for(const p of Object.values(s.players)){
        normalizeExtraPlayer(p);
        if(p.mashNodes)p.mashNodes=[...new Set((Array.isArray(p.mashNodes)?p.mashNodes:[]).filter(id=>MASH_NODES.some(n=>n.id===id)))];
        if(p.xp&&(!Number.isFinite(p.xp.mash)||p.xp.mash<0))delete p.xp.mash;
        if(p.convertNodes)p.convertNodes=[...new Set((Array.isArray(p.convertNodes)?p.convertNodes:[]).filter(id=>CONVERT_NODES.some(n=>n.id===id)))];
        if(p.xp&&(!Number.isFinite(p.xp.convert)||p.xp.convert<0))delete p.xp.convert;
      }
      s.mashFactory=normalizeMashFactory(s);s.convertFactory=normalizeConvertFactory(s);s.cellarExtras=normalizeExtraFactories(s);s.cellarPacking=normalizeCellarPacking(s.cellarPacking);s.cellarSales=normalizeCellarSales(s.cellarSales,s.cellarPacking); // sparningar från Next 3 saknar klass
      s.premises = s.premises || 'shed';
      s.stock.pv = s.stock.pv || {};
      const savedBlend=savedSeasoningBlend(s);
      if(savedBlend) s.seasoningBlueprints={[SEASONING_BLEND.id]:savedBlend};
      else delete s.seasoningBlueprints;
      for (const l of s.lines) { l.crateMode = l.crateMode || 'shop'; l.packer = !!l.packer; }
      if (!s.cartons) Object.assign(s, { cartons: {}, offers: [], deals: [], rep: 50, nextOffer: s.time + 60 });
      if (!s.recipes) { // före Next 6 fanns bara en smak per fabrik
        s.recipes = ['classic']; s.custom = [];
        for (const l of s.lines) l.recipe = 'classic';
      }
      s.equip = s.equip || { carry: 0 };
      // Uttjänta linjeband återställs inte. Varorna hämtas från Factory när spelaren har plats.
      for (const l of s.lines) l.belt = false;
      for(const saved of s.benches||[]){
        const recover=arr=>{if(arr?.length)(s.retiredBeltCargo ||= []).push(...arr);};
        recover(saved.belt);saved.belt=[];
        saved.st?.forEach((rec,k)=>{
          if(rec?.out?.length&&!s.lines[saved.i]?.st[k]?.tier){recover(rec.out);rec.out=[];}
        });
      }
      s.orders=s.orders.filter(o=>o.kind!=='belt');
      if (s.field === undefined) Object.assign(s, farm());
      if (s.export === undefined) s.export = null;
      if (!s.storage) s.storage = oldStorage(s.premises); // före Next 7d hade lokalen ett fast lager
      if (s.office === undefined) Object.assign(s, supplyChain(), { nextAuto: s.time });
      s.stock.parts = s.stock.parts || {}; // sparningar från före Next 4 saknar reservdelar
      if (!s.tree && !s.research) s.tree = oldTree(s); // före Next 14 köptes recept för pengar
      if (!s.stock.spice) Object.assign(s.stock, { spice: { 0: CONSUME.startSpice }, oil: CONSUME.startOil, filters: 0 }); // före Next 15
      if (!s.found) { // före upptäckta recept: det man har gjort eller sålt räknas som upptäckt
        const hist = (s.market && s.market.hist) || {};
        s.found = [...new Set(['classic', ...s.lines.map((l) => l.recipe), ...(s.custom || []).map((r) => r.id), ...Object.keys(hist).filter((k) => !k.startsWith('m:'))])];
        s.soldR = {};
        for (const [rid, h] of Object.entries(hist)) s.soldR[rid] = h.reduce((a, e) => a + (e.n || 0), 0);
      }
      if (s.checked === undefined) { // före VARIETY_UNLOCK: sorter från trädet behålls, kontrollerade räknas grovt från sålda
        s.checked = s.sold || 0;
        s.varieties = ['yukon', 'sweet'].filter((v) => (s.tree || []).includes(v));
      }
      if (!s.research) splitTree(s); // före Next 29
      for (const p of Object.values(s.players)) if (!Number.isSafeInteger(p.mainPointOffset)) p.mainPointOffset = legacyPointOffset(p, s.bonusPts);
      // Redan köpta tomtuppgraderingar behålls när Research-kraven införs.
      for (const [owned, id] of [[s.field?.land, FARM_SITE.landResearch], [s.field?.shelter, FARM_SITE.shedResearch]]) {
        if (owned && !s.research.done.includes(id)) s.research.done.push(id);
      }
      if (s.qs.some((q) => q <= 2)) s.qs = []; // före Next 19 var kvaliteten en faktor runt 1
      for (const c of Object.values(s.cartons)) if (!c.gs) c.gs = { 1: c.n }; // före Next 19 hade kartonger ingen nivå
      // Godkända kartongordrar behålls. Gamla skåpbilsavtal ligger kvar historiskt men debiteras inte.
      if (s.orderRepPeak === undefined) s.orderRepPeak = s.rep ?? WHOLESALE.repStart;
      if (!s.shopSales) s.shopSales = emptyShopSales();
      // Befintliga fabriker får välja att testa avbetalningen. Tidigare produktion uppskattas inte.
      s.shedDeed ??= null;
      // Behåll inbetalda dollar när testlånet byter storlek, även om den lilla piloten var slutbetald.
      const deed = s.shedDeed;
      if (deed && deed.total < SHED_DEED.total) {
        const paid = Math.max(0, Math.min(deed.total, deed.total - deed.remaining));
        s.shedDeed = { total: SHED_DEED.total, remaining: SHED_DEED.total - paid };
      }
      s.chipPotatoes = Number.isSafeInteger(s.chipPotatoes) && s.chipPotatoes >= 0 ? s.chipPotatoes : 0;
      // Före livstidsräknaren känner vi bara dagens säkra butiksköp.
      if (s.shopBagsSold === undefined) s.shopBagsSold = Object.entries(s.shopSales.recipes || {})
        .reduce((n, [id, count]) => n + (PRODUCTS[id] && id !== 'chips' ? 0 : count), 0);
      if (!s.market) s.market = { sat: {}, today: {}, hist: {} }; // före Next 16
      if (!s.news) s.news = { sub: 0, seen: [] }; // före Next 25
      if (!s.market.stk) s.market.stk = {}; // köparnas lager (Potatozon, 2026-12-13)
      if (!s.spiceRacks) { // före Next 24: kryddan låg osynligt i lagret. Ge så många hyllor att den får plats.
        const have = Object.values(s.stock.spice || {}).reduce((a, n) => a + n, 0);
        s.spiceRacks = [...START_SPICE_RACKS]; s.annex = false;
        while (s.spiceRacks.length < 2 && s.spiceRacks.reduce((a, id) => a + SPICE_RACKS[id].jars * SPICE_JAR, 0) < have) s.spiceRacks.push('rack');
      }
      return s;
    }
  } catch (e) { markMountedFactoryUnreadable(); }
  return fresh();
}

export const mountedCoopCheckpoint = coopRole === 'host' ? loadCoopWorld(coopRoom) : null;
export const G = initPotatoBins(load(coopRole ? mountedCoopCheckpoint?.world : currentSoloWorld()));
if (coopRole === 'guest') G.premises = PREMISES_ID;
G.flooring = floorLevel(G.flooring);
// Migrera även värdens multiplayerfil; gästens tidigare intjänade poäng och köp ska inte försvinna.
if (mountedCoopCheckpoint) for (const p of Object.values(G.players)) {
  if (!Number.isSafeInteger(p.mainPointOffset)) p.mainPointOffset = legacyPointOffset(p, G.bonusPts);
}
for (const l of G.lines) {
  consumables(l);
  const k = l.st[4];
  if (!l.belt && !k.tier && !k.tool?.lv && (!l.product || l.product === 'chips')) {
    // Behåll det aktiva facket; tidigare sidokar går tillbaka till lagret utan förlust.
    [k.tubs[0], k.tubs[k.sel]] = [k.tubs[k.sel], k.tubs[0]];
    k.sel = 0;
    for (const t of k.tubs.slice(1)) {
      if (t.n > 0) stashSeasoning(G.stock,t.f,t.n,t.ratio);
      t.n = 0; t.f = null; delete t.ratio;
    }
  }
}
export const withConsumables = consumables;

// Körs precis före varje sparning: lägger in sådant som bara finns i scenen (position, golvet, det man bär) i G.
export const beforeSave = [];
const snap = () => { for (const f of beforeSave) try { f(); } catch (e) { /* sparningen ska aldrig stoppas */ } };
export function coopCheckpoint() {
  if(coopRole!=='host'||session.pid!=='p1')return null;
  snap(); return G;
}
export function save() {
  if (coopRole) return false;
  snap();
  return writeSoloWorld(G);
}

// Resetting the interface no longer erases a factory. Start another named save.
export function clearSave() { return false; }

// Daily copies are kept per factory, including after switching modes.
const autosaveFactoryId = id => Number.isInteger(id) ? `solo-${id}` : id;
export const autosaves = id => saveFactoryAutosaves(autosaveFactoryId(id));
export function autosave() {
  if (coopRole === 'guest') return false;
  const day = Math.floor(G.time / DAY_LENGTH) + 1;
  snap();
  return writeFactoryAutosave(G, day);
}
export const restoreAutosave = (id, day) => restoreFactoryAutosave(autosaveFactoryId(id), day);

// Lokal sessionsstatus som inte sparas (kamera, öppen panel, vald station).
export const session = {
  started: false,
  coopRole,
  coopDispatch: null,
  mode: 'fp', // 'fp' förstaperson, 'tp' tredjeperson, 'tour' dokumentärläge
  prevMode: 'fp',
  panel: null, // null, 'office' eller en station
  target: null, // närmaste station eller 'office'
  tour: { i: 0, t: 0 },
  locked: false,
  inventoryTransfer: null, // hållen Q/L2 för att flytta varor en i taget
  carry: [], // varor som spelaren bär just nu
  pid: 'p1', // vilken spelare i G.players som spelar på den här datorn
};


// Flush solo progression before releasing the browser-owned factory lock on navigation.
if (!coopRole) {
  addEventListener('pagehide', () => { if (session.started) save(); });
  addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
}
