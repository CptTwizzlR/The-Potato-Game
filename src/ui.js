import {MACHINES as BULK_MACHINES,STOCK as BULK_SUPPLIES,CASE as BULK_CASE,statusOf as bulkStatus,BULK_TIERS,bulkSpec,bulkTier,bulkMaterialQty,bulkCrateHint} from './bulk-production.js';
import {bulkTierRequirement} from './bulk-tier-research.js';
import {bulkKnown,bulkUnlocked,BULK_BELT_PACK,BULK_STOCK,bulkInventoryCount} from './bulk-factory-rules.js';
import {ovenPrompt,freshHomeOven} from './home-oven-rules.js';
import { audioMenuHTML, effectsVolume, setEffectsVolume, toggleEffects } from './game-audio.js';
import {FARM_GEAR} from './farming-rules.js';
import { mailboxLayout } from './mailbox-rules.js';
import { worstTrash } from './trash-rules.js';
import {farmView} from './logic.js';
import {wearLevel,conditionName} from './repair-rules.js';
import {repairView,repairPartName,repairBasis} from './logic.js';
import {emptyCellarSales,cellarCartonQuality,eligibleCellarCartons,stageRemaining,pickupPhase} from './cellar-sales.js';
import {EXTRA_CONFIG,extraDef,extraFactory,extraLevel,extraOwn,extraSkillVisible,extraSkillBlock,extraResearchBlock,extraOrderBlock,extraCapacity,extraHas,fermentationProgress,cueView,nextCue,extraPenalty,CELLAR_CARTON_SIZE} from './cellar-extra-rules.js';
import {CONVERT_BRANCHES,CONVERT_NODES,CONVERT_TIERS,CONVERT_MARKS,convertFactory,convertLevel,convertSkillVisible,convertSkillBlock,convertResearchBlock,convertOrderBlock,convertComplete,convertPenalty,convertHas} from './convert-rules.js';
import {MASH_BRANCHES,MASH_NODES,MASH_TIERS,MASH_TARGET,mashFactory,mashLevel,mashSkillVisible,mashSkillBlock,mashResearchBlock,mashOrderBlock,mashComplete,mashPenalty,mashHas} from './mash-rules.js';
import {skillProgress,skillWallet} from './skill-progression.js';
import {cellarAdminVisible,adminTabs,adminGroups} from './cellar-admin.js';
import {CELLAR_STATIONS,CELLAR_MATERIALS,cellarRec,cellarAccepts} from './cellar-rules.js';
import { BUNKER, bunkerBuilt, dialogueAvailable, surveyVisible } from './rumour-rules.js';
import { counterTerms } from './selling-techniques.js';
import { BAG_TECH, pourResult } from './bagging-techniques.js';
import { bagRoundAt, bagActorFree, cartonSkillView, creasedBag, restockChoice, restockOptions, offerStockCheck } from './logic.js';
import { SEASONING, SEASONING_BLEND, seasoningAmount, savedSeasoningBlend } from './seasoning-rules.js';
import { linkToSaveList } from './save-menu.js';
import { officeVersion, validOfficeVersion } from './coop-office.js';
import { FLOORING, floorLevel } from './config.js';
import { peelingHint } from './logic.js';
import { aimedGridPort } from './factory-grid-editor.js';
import { storedArms, freeBelts, gridArms, gridDropLabel, gridGroupsOpen, gridBeltBlock, gridArmOrderBlock, BELT_PACK_SIZES, beltPackPrice, availableBeltTiles } from './logic.js';
import { TRANSFER_ARMS } from './config.js';
// HUD, uppmaningar, toast-meddelanden och köp-/kontorspaneler.
import { TRAY_CAP, CRATE_SIZE } from './config.js';
import { calendarDate, calendarShort, calendarLong, calendarClock, calendarISO, calendarMonth } from './calendar.js';
import { starterShopStep, starterResupply, machineSpaceBlock, extensionBlock, aimedPeeling, aimedFrying, aimedSlicing, aimedChecking, washingHint, aimedBagging, aimedShop, peeledReady, seasonedReady, timedSeasoning, seasoningOut, seasoningChoice, seasoningDialHop } from './logic.js';
import { aimedSeasoning, seasonCompartments, seasonCapacity, isSeasonRefill } from './seasonfx.js';
import { G, session } from './state.js';
import { SHED_EXPANSION, STATIONS, TIERS, FLAVORS, LINE_Z, LINE_COST, MAX_LEVEL, buyCost, upgradeCost, money, POTATO_PACKS, PLACE, DAY_LENGTH, DELIVERY, CLASSES, PARTS, CARRY, BELT_COST, PREMISES, VARIETIES, CUTS, FRIES, BAGS, RECIPES, TEST_KITCHEN, bagPrice, CARTON, WHOLESALE, SLOTS, SLOT, SLOT_SELECTION_KEY, slotKey, SUPPLIERS, OFFICE_LEVELS, CONTRACT, AUTO_BUY, FARM, FARM_SITE, EXPORT, STORAGE_UNITS, CONSUME, FRY_ZONE, SURFACES, UNSALTED, BAG_SHELF, RAW_INDEX, LOOSE_CARTON, autoKey, FRY_IDEAL } from './config.js';
import { save, autosaves, restoreAutosave } from './state.js';
import { productOf, productOpen, productVisible, productBlock, stageName, stageNameOf, itemProduct, hasLicense, PRODUCT_RECIPES } from './products.js';
import { ownedRecipes, allRecipes, recipeById, owns, lineRecipe, recipeMult, potStock, potTotal, knownParts, marketDemand, stars, fryIdeal, planOf, soldOf, matchPairs } from './recipes.js';
import { lines } from './world.js';
import { binItems } from './potatobins.js';
import { fryOutFull, inventoryTransferAt, jarOf, wantedSpice, spiceTotal, spiceCap, spiceRoom, incomingSpice, storeSlots, rackSlots, pendingRack, annexPending, annexBlock, annexLocation, canBuySpiceRack, spiceOf, spiceOk, refillFlavor, varietyProgress, supplierOpen, serviceKind, oilQ, act, ptime, isAuto, canWork, dailyBills, canGoBankrupt, payerBags, payerSum, gameDay, incomingPotatoes, pendingMachine, price, salePrice, myClass, partsInStock, incomingParts, partPrice, machinePartUsers, hasBelt, carryCap, packable, cartonsOf, cartonTotal, loose, STAGE_NAMES, packCost, spicePackCost, contractCost, forecast, potatoQ, incomingOf, growth, growLeft, seedsOf, seedCost, hotRecipe, exportPrice, freeTrucks, planLoad, storageCap, canBuyStorage, pendingStorage, toolOf, crankTool, fryTool, toolBatch, fryBaskets, toolDef, nextTool, surfLv, inCap, outCap, outCount, surfPending, toolFixCost, toolPending, packSteps, boxCount, boxRecipe, parcels, orderName, handCap, rhythmPos, crankZone, sliceRefineAction, itemPct, isTank, tankLeft, lineBusy, looseLeft, loosePrice, carried, reseason, fitsStation, tubOf, pourTub, oilZone, fryZone, slicerCut, fryerFry, fryIdealAt, fryTechniqueView, fryObservedTime, machineInCap, machineOutCount } from './logic.js';
import { plots } from './farm.js';
import { P } from './player.js';
import { fryColor } from './items.js';
import { pad, glyphs, padLabel, padGlyph } from './gamepad.js';
import { placePick, syncPick, showPrompt } from './pick.js';
import { cutItems } from './cutpick.js';
import { tubItems } from './spicepick.js';
import { fryItems } from './frypick.js';
import { bagMat } from './bags.js';
import { thumb, makeThumbs, thumbsReady } from './thumbs.js';
import { PASE_STEPS, paseStep } from './benchfx.js';
import { skillsHTML, skillsSig, skillClick, skillStep, skillGo, researchHTML, updateResearchProgress, researchReady, researchClick, researchGo, researchStep, keepResearchGroupVisible, researchCloseDetails, researchSig, initTree } from './tree.js';
import { toolResearchRequirement, machineResearchRequirement, packerResearchRequirement } from './skills.js';
import { SKILL_OF_STATION, pointsLeft, me, partOpen, hasEff, hasResearch, sk, researchById, research } from './skills.js';
import { SKILLS, SKILL, MARKET, DEMAND, VARIETY_UNLOCK } from './config.js';
import { demandOf, marketMult, rateOf, soldToday, historyOf, stockKey, clearDays } from './market.js';
import { qualityParts, qualityPct, gradeOf, gradeBar, recentPct } from './quality.js';
import { customersWaiting } from './customers.js';
import { QUALITY, BUYERS, SEASON, BACKPACKS, TOOLS, CRANK, INSPECT, SPICE_JAR, SPICE_RACKS, ANNEX, PRODUCTS } from './config.js';
import { seasonOf, weather, canPlant, forecastDays, potatoSeason, demandSeason, badHarvest, yearOf } from './season.js';
import { rawIndex, indexMove, indexHistory, indexName, flavorKey, rawSellMult, arrow, INDEX_KEYS } from './rawindex.js';
import { EVENTS, SHED_DEED, loanMoney } from './config.js';
import { knownEvents, phaseOf, headline, storyOf, effectsOf, strength, dayF, warnDays, unseen } from './events.js';
import { orderBuyerOpen, wholesaleOpen } from './sales.js';
import { STARTER_TOOLS, manualStationLevel } from './config.js';
import { stationUpgradeOffer, handToolOffer, showsEquipmentImage, equipmentCatalogueTabs, machineCatalogueCounts, equipmentStationTabs, bulkModuleForStation } from './ordering-ui-rules.js';
import { starterToolPending } from './logic.js';

const $ = (id) => document.getElementById(id);

let toastTimer = 0;
export function toast(t) {
  if (session.coopToast) return session.coopToast(t);
  const e = $('toast');
  e.textContent = t;
  e.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { e.style.opacity = 0; }, Math.max(2600, t.length * 55)); // långa besked står kvar längre
}

let progressTimer=0;
export function showSkillProgress(skillName, detail, note) {
  if (session.coopToast) return toast([skillName+' level up!', detail, note].filter(Boolean).join(' '));
  const e=$('levelToast');
  e.querySelector('b').textContent=skillName+' level up!';
  e.querySelector('span').textContent=detail;
  e.querySelector('small').textContent=note;
  e.style.opacity=1;
  clearTimeout(progressTimer);
  progressTimer=setTimeout(()=>{e.style.opacity=0;},note?4200:3100);
}

// Otto 2026-12-15: vad håll E gör med en kryddburk i handen: vilket kar den hälls i och vad som går tillbaka.
function refillTxt(s) {
  const j = jarOf(), i = pourTub(s, j.f), h = s.data.tubs[i], fn = FLAVORS[j.f].n;
  const act = h.f === j.f && h.n > 0 ? `top up tub ${i + 1} with ${fn}` : `pour ${fn} into tub ${i + 1}`;
  const back = h.n > 0 && h.f !== j.f ? ` <span class="bad">the ${h.n} ${FLAVORS[h.f].n} in it goes back to the shelf</span>` : '';
  return `<b>Hold E</b> ${act} <span class="dim">(${h.f === j.f ? h.n : 0}/${CONSUME.hopper})</span>${back}`;
}

// ---------- paneler ----------
let sig = '', confirmReset = false;

export function openPanel(t) {
  if(t?.backroom&&!cellarAdminVisible(G,P))return;
  session.panel = t; sig = ''; confirmReset = false;
  $('panel').classList.toggle('pc', t === 'office' || !!t?.prototypeBench || !!t?.seasoningLab || !!t?.backroom);
  $('panel').classList.toggle('pcBackroom',!!t?.backroom);
  if(t?.backroom)$('panel').classList.remove('pcResearch');
  $('panel').classList.toggle('pcPrototype', !!t?.prototypeBench);
  if(t?.prototypeBench){$('panel').classList.add('pcResearch');researchCloseDetails();}
  $('panel').classList.toggle('menu', t === 'menu');
  $('panel').classList.toggle('rumour', t === 'rumour');
  if(t==='rumour')rumourPage=0;
  if (session.locked && document.exitPointerLock) document.exitPointerLock();
  $('panel').style.display = 'block';
  renderPanel();
  if (t === 'office' && !thumbsReady()) setTimeout(() => makeThumbs(() => { sig = ''; renderPanel(); }), 50); // produktbilder till shoppen
}
export function closePanel() {
  if(session.panel==='rumour'&&dialogueAvailable(G,session.pid))act('rumourRead');
  $('panel').classList.remove('rumour','pcBackroom');
  session.panel = null;
  $('panel').style.display = 'none';
}

const CAT = { shedDeed: 'Bank loan repayment', export: 'Export', wages: 'Wages', potatoes: 'Potatoes', machines: 'Machines', building: 'Building', rent: 'Rent', electricity: 'Electricity', water: 'Water', upkeep: 'Machine upkeep', recipes: 'Recipes', research: 'Research', supplies: 'Seasoning and oil', parts: 'Spare parts', equipment: 'Equipment', fines: 'Contract penalties', licences: 'Licences' };
const sumOut = (t) => Object.values(t.out).reduce((a, b) => a + b, 0);

// Kontorsdatorn: all management sker här, flik för flik.
// Potatozon.com (Otto 2026-12-13): flikarna efter genomgången. Köp av allt ligger under Ordering.
const TABS = [['order', 'Ordering'], ['sales', 'Sales'], ['inv', 'Inventory'], ['factory', 'Factory'], ['prod', 'Production'], ['rnd', 'Skills'], ['research', 'Research'], ['sc', 'Supply chain'], ['farm', 'Farm'], ['news', 'News'], ['fin', 'Finances'], ['calendar', 'Calendar']];
const coopOfficeButtons=new Set(['tab','sub','calmonth','caltoday','chipresearch',
  'orderresearch','var','node','tnode','skstep','skgo','rsstep','rsclose','rsgroup','rsnode','research',
  'pot','supply','part','carry','bpack','starterTool','tool','surf','fixtool','floor','field','fexpand','fland','fshelter','fmach','seeds','fvar','newssub',
  'startdeed','paydeed','plan','recipe','cmode','scvar','scsup','scsize','rpack',
  'buy','up','line','move','annex','office','packer','stor','srack','buyGridBeltPack','buyGridArm','buyBulkModule','buyBulkBeltPack','buyBulkSupply','delGridBelt','delGridArm','placeArm','gridSensor','recoverLegacyBeltItem','checkoffer','draftcounter','confirmcounter','accept','deliverdeal']);
const coopOfficeCommitButtons=new Set(['research','pot','supply','part','carry','bpack','starterTool','tool','surf',
  'fixtool','floor','field','fexpand','fland','fshelter','fmach','seeds','fvar','newssub','startdeed','paydeed','plan','recipe','cmode','buy','up','line','move','annex','office','packer','stor','srack','buyGridBeltPack','buyGridArm','buyBulkModule','buyBulkBeltPack','buyBulkSupply','delGridBelt','delGridArm','placeArm','gridSensor','recoverLegacyBeltItem']);
function lockUnavailableCoopOfficeControls(el){
  if(!session.coopRole)return;
  for(const button of el.querySelectorAll('button[data-a]')){
    if(button.disabled||(coopOfficeButtons.has(button.dataset.a)&&!(button.dataset.a==='move'&&session.coopRole==='guest')))continue;
    button.disabled=true;
    button.title=button.dataset.a==='move'?'Only the host can move the entire factory.':'Not available in multiplayer factories.';
  }
  for(const field of el.querySelectorAll('#ruleBelow')){
    field.disabled=true;
    field.title='Not available in multiplayer factories.';
  }
}
let pcTab = 'order', calendarOffset = 0;
const sub = { workshop: 'upgrades', machine: 'in', order: 'use', sales: 'daily' }; // underflikar
const subTabs = (tab, list) => `<div class="seg tabs sub">${list.map(([id, n]) => `<button data-a="sub" data-k="${tab}" data-t="${id}" class="${sub[tab] === id ? 'on' : ''}" aria-pressed="${sub[tab] === id}">${n}</button>`).join('')}</div>`;
const intro = (t) => `<p class="intro">${t}</p>`;
const eta = (o) => { if (o.arrived) return mailboxLayout(PLACE)?'ready at the mailbox':'waiting at the office'; const t = Math.max(0, Math.ceil(o.eta - G.time)); return t >= 60 ? `${Math.floor(t / 60)} min ${t % 60} s` : `${t} s`; };

let buyVar = 'russet'; // vald potatissort i inköpsfliken (lokalt)
// Sorter man har nytta av: de som ingår i ägda recept.
const usefulVarieties = () => Object.keys(VARIETIES).filter((v) => partOpen('variety', v));
// Webbshop (Otto 2026-12-13): produktkort med bild, namn, pris och köpknapp.
const owned = () => '<span class="ok">✓ Owned</span>';
const card = (img, name, desc, foot, tag = '', note = '', cls = '') => `<div class="pcard ${cls}${img===null?' pcLockedEquipment':''}">${tag ? `<em class="tag">${tag}</em>` : ''}<div class="pimg">${img===null?'<span class="equipmentMystery" aria-hidden="true"><i class="pcLock"></i><small>NOT UNLOCKED</small></span>':thumb(img)}</div><div class="pinfo"><b>${name}</b><small>${desc}</small>${note ? `<small class="note">${note}</small>` : ''}<div class="pfoot">${foot}</div></div></div>`;
const art = (img, cls = '') => `<div class="pcArt ${cls}">${thumb(img)}</div>`;
const countTag = (value) => `<span class="pcCount">${value}</span>`;
const shop = (cards) => `<div class="shop">${cards.join('')}</div>`;
// Next 22: råvaruindex. Text som "index 104 ▲3", gul uppåt och blå nedåt.
const idxTag = (k) => { const v = rawIndex(k), mv = indexMove(k); return `<span class="idx ${mv > 0 ? 'up' : mv < 0 ? 'dn' : ''}">index ${v} ${arrow(mv)}${mv ? Math.abs(mv) : ''}</span>`; };
// Råvaror som spelaren har nytta av: potatisen och de upplåsta kryddorna.
const usedIndex = () => INDEX_KEYS.filter((k) => k === 'potato' || partOpen('flavor', FLAVORS.findIndex((f) => f.id === k)));
const indexStrip = () => `<div class="pcIndex"><b>Index</b>${usedIndex().map((k) => { const v = rawIndex(k), mv = indexMove(k); return `<span class="${mv > 0 ? 'up' : mv < 0 ? 'dn' : ''}" title="${indexName(k)} index ${v}, ${mv >= 0 ? '+' : ''}${mv} since yesterday">${indexName(k)} ${v}${arrow(mv)}</span>`; }).join('')}</div>`;
// Graf över ett index de senaste dagarna (100 = normalt).
function indexChart(k) {
  const hist = indexHistory(k);
  if (hist.length < 2) return '';
  const W = 520, H = 64, L = 46, T = 8, B = 14, vs = hist.map((p) => p.v), lo = Math.min(80, ...vs) - 2, hi = Math.max(120, ...vs) + 2;
  const x = (i) => L + 6 + (i * (W - L - 18)) / (hist.length - 1), y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  let g = `<line x1="${L}" x2="${W - 4}" y1="${y(100)}" y2="${y(100)}" class="ax"/><text x="${L - 6}" y="${y(100) + 4}" class="tk" text-anchor="end">100</text>` +
    `<polyline points="${hist.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')}" class="pl"/>`;
  hist.forEach((p, i) => { const now = i === hist.length - 1; g += `<g class="hit"><circle cx="${x(i)}" cy="${y(p.v)}" r="9" fill="transparent"/><circle cx="${x(i)}" cy="${y(p.v)}" r="${now ? 4 : 3}" class="${now ? 'pt now' : 'pt'}"/><title>${now ? 'Today' : `Day ${p.d}`}: index ${p.v}</title></g>`; });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${indexName(k)} index per day">${g}</svg>`;
}
function tabIndex() {
  const fi = (k) => FLAVORS.findIndex((f) => f.id === k);
  let h = `<h3>Raw material index</h3><p class="dim">Potatoes and every seasoning have their own price index around 100 that moves from day to day, with the seasons and a bit of luck. You pay index/100 of the normal price when you buy. The chips follow their raw materials: the potato index moves the price of all chips, a seasoning's index the chips with that seasoning (unsalted chips follow only the potato). Buy when an index is low, store it, and sell the chips when it is high.</p>`;
  for (const k of usedIndex()) {
    const v = rawIndex(k), mv = indexMove(k);
    const eff = k === 'potato' ? 'all chips' : `${FLAVORS[fi(k)].n} chips`;
    h += `<h4>${indexName(k)} <span class="idx ${mv > 0 ? 'up' : mv < 0 ? 'dn' : ''}">${v} ${arrow(mv)}${mv ? Math.abs(mv) : ''}</span> <small class="dim">buying ${v >= 100 ? '+' : '−'}${Math.abs(v - 100)} % · ${eff} ${v >= 100 ? '+' : '−'}${Math.abs(Math.round((v - 100) * (k === 'potato' ? RAW_INDEX.sellPotato : RAW_INDEX.sellSpice)))} %</small></h4>` + indexChart(k);
  }
  return h;
}
function potatoSection(starter = false) {
  const free = storageCap() - potTotal() - incomingPotatoes(), vs = starter ? ['russet'] : usefulVarieties();
  if (!vs.includes(buyVar)) buyVar = 'russet';
  const sup = SUPPLIERS[G.supplier], variety = starter ? 'russet' : buyVar;
  const prices = POTATO_PACKS.slice(0, starter ? 1 : undefined).map((p, i) => {
    const c = packCost(p.price, variety, G.supplier), each = c / p.n, base = packCost(POTATO_PACKS[0].price, variety, G.supplier) / POTATO_PACKS[0].n;
    const save = Math.round((1 - each / base) * 100), block = p.n > free ? 'No room in storage' : G.money < c ? 'Not enough money' : '';
    return `<div class="pcPack"><div><b>${p.n} potatoes</b><small>${money(each.toFixed(2))} each${save > 0 ? ` · Save ${save} %` : ''}${block ? ` · ${block}` : ''}</small></div><button class="pcAction" data-a="pot" data-v="${i}" ${block ? 'disabled' : ''}>Order · ${money(c)}</button></div>`;
  }).join('');
  const varieties = Object.entries(VARIETIES).map(([v, def]) => {
    const open = vs.includes(v), selected = variety === v;
    return `<button class="pcPick${selected ? ' pcSelected' : ''}" data-a="var" data-t="${v}" aria-pressed="${selected}" ${open ? '' : 'disabled'}>
      ${art('sack:' + v)}<span class="pcPickCopy"><b>${def.n}</b><small>${open ? `${fmt(potStock(v))} in storage` : starter ? 'Locked during starter goals' : 'Locked · See Varieties'}</small></span>${selected ? '<span aria-hidden="true">✓</span>' : !open ? '<span class="pcLock" aria-hidden="true"></span>' : ''}</button>`;
  }).join('');
  return `<div class="pcSplit pcPotatoes"><section class="pcWell"><h3>Potatoes</h3>${varieties}<p class="pcLine"><b>Free storage</b>${countTag(`${free} / ${storageCap()}`)}</p></section>
    <section class="pcWell pcOrderDetail">${art('sack:' + variety,'pcArtHero')}<h3>${VARIETIES[variety].n}</h3><p class="dim">${VARIETIES[variety].d} · ${sup.n}</p><div class="pcPacks">${prices}</div>
    <small>Delivery about ${sup.eta} s · ${idxTag('potato')}</small></section></div>`;
}

// Sorter låses upp av verksamhetens mål, inte av färdighetsnivåer i Research.
function potatoVarieties() {
  const keys = { sold: 'Bags sold', rep: 'Reputation', checked: 'Potatoes checked at the scale' };
  let h = '<h3>Potato varieties</h3><p class="dim">Meet all three goals to unlock a variety. Then you can order it under Supplies.</p>';
  for (const v of Object.keys(VARIETY_UNLOCK)) {
    const done = partOpen('variety', v);
    h += `<h4>${VARIETIES[v].n} ${done ? '<span class="ok">✓ Unlocked</span>' : ''}</h4><p class="dim">${VARIETIES[v].d}</p>`;
    if (!done) h += '<table class="fin">' + varietyProgress(v).map((r) =>
      `<tr><td>${r.main ? '<b>' + keys[r.k] + '</b> <small class="dim">main goal</small>' : keys[r.k]}</td><td>${fmt(Math.min(r.have, r.need))} / ${fmt(r.need)}<div class="pb"><i style="width:${Math.round(Math.min(1, r.have / r.need) * 100)}%"></i></div></td></tr>`).join('') + '</table>';
  }
  return h;
}

const bulkOrderButton=(action,id,c,label)=>`<button data-a="${action}" data-t="${id}" ${!bulkUnlocked(G)||G.money<c?'disabled':''}>${label} · ${money(c)}</button>`;
const bulkRequirement='Requires Factory hall, Industrial Line Design and Bulk Production Lines research.';
function catalogueStationNav(catalogue,opts){
  const stationTabs=equipmentStationTabs(catalogue,opts);
  if(!stationTabs.some(([id])=>id===sub.machine))sub.machine=stationTabs[0][0];
  return subTabs('machine',stationTabs);
}
function bulkOrderShop(){
  if(!bulkKnown(G))return '';
  const unlock=bulkUnlocked(G),s=G.bulk;
  let h='<h3>Machines Tier 2</h3><p class="dim">'+(unlock?'Full batches travel in 12-portion transport crates. Flush remaining material at an Intake. Collect orders at the delivery point, then approach the bulk equipment crate in Build Mode. Aim at modules to place and connect them on the factory floor.':bulkRequirement)+'</p>'+catalogueStationNav('bulkMachines');
  const k=bulkModuleForStation(sub.machine);
  if(BULK_MACHINES[k])h+=shop(Object.keys(BULK_TIERS).map(Number).map(tier=>{
    const d=bulkSpec(k,tier),label=BULK_TIERS[tier].label,requirement=bulkTierRequirement(G,tier);
    const installed=(s?.nodes||[]).filter(n=>n.kind===k&&bulkTier(n.tier)===tier).length;
    const unpacked=bulkInventoryCount(s||{},k,tier),pending=(G.orders||[]).filter(o=>o.kind==='bulkModule'&&o.module===k&&bulkTier(o.tier)===tier).length;
    const known=!requirement||installed||unpacked||pending;
    const cost=price(d.price),cartons=['carton','dispatch'].includes(k),
      amount=cartons?d.batch/BULK_CASE:d.batch,
      buffer=cartons?d.buffer/BULK_CASE:d.buffer,
      unit=cartons?'cartons':k==='pack'?'bags':['intake','wash','peel','slice'].includes(k)?'potatoes':'portions';
    return card(known?'bulk:'+k+':'+tier:null,known?label+' · '+BULK_MACHINES[k].label:label+' technology',
      known?`Full batch: ${amount} ${unit} · ${Number(d.seconds.toFixed(2))}s cycle · ${buffer} ${unit} buffer · ${installed} installed · ${unpacked} unpacked · ${pending} on order`:requirement,
      requirement?researchRequired():`<button data-a="buyBulkModule" data-t="${k}" data-v="${tier}" ${!unlock||G.money<cost?'disabled':''}>Order · ${money(cost)}</button>`,
      '',known&&requirement?requirement:'');
  }));
  return h;
}
function bulkConveyorShop(){
  if(!bulkKnown(G))return '';
  const s=G.bulk;
  return '<h3>Tier 2 conveyors</h3>'+(!bulkUnlocked(G)?`<p class="dim">${bulkRequirement}</p>`:'')+shop([card('bulk:belt','Bulk conveyor pack',`${BULK_BELT_PACK.n} segments · ${s?.beltStock||0} unpacked. Connect matching OUT and IN in Build Mode.`,bulkOrderButton('buyBulkBeltPack','pack',price(BULK_BELT_PACK.price),'Order'))]);
}
function bulkSuppliesShop(){
  if(!bulkKnown(G))return '';
  const s=G.bulk;
  return '<h3>Tier 2 supplies</h3>'+(!bulkUnlocked(G)?`<p class="dim">${bulkRequirement}</p>`:'')+shop(BULK_STOCK.map(k=>{const d=BULK_SUPPLIES[k];return card(k==='spice'?'spice':'carton',d.label,`${Math.floor(s?.stock?.[k]||0)} ${d.unit} in stock · pack of ${d.lot}`,bulkOrderButton('buyBulkSupply',k,price(d.price),'Order'));}));
}
function bulkFactoryInfo(){
  if(!bulkKnown(G))return '';
  const s=G.bulk;
  if(!s?.nodes.length)return '<h3>Industrial bulk production</h3><p class="dim">No bulk modules installed yet. Use Ordering → Equipment → Machines Tier 2, then Build Mode on the floor.</p>';
  return `<h3>Industrial bulk production · ${s.running?'running':'paused'} · ${s.flush?'flush remaining material':'full batches'}</h3><p class="dim">${s.loaded} Russet potatoes loaded · ${s.collected} cartons collected into normal stock. No separate test funds.</p><table class="fin">${s.nodes.map(n=>`<tr><td>${BULK_TIERS[bulkTier(n.tier)].label} · ${BULK_MACHINES[n.kind].label}</td><td>${bulkStatus(s,n)} · IN ${bulkMaterialQty(n.input,Math.max(0,BULK_MACHINES[n.kind].stage-1))} / OUT ${bulkMaterialQty(n.output,BULK_MACHINES[n.kind].stage)}${bulkCrateHint(s,n)}</td></tr>`).join('')}</table>`;
}
function tabOrder() {
  const nDel = G.orders.length;
  const tabs = [['use', 'Supplies'], ['seasoning', 'Seasoning'], ['keep', 'Equipment'],
    ['del', `Deliveries${nDel ? ` (${nDel})` : ''}`], ['varieties', 'Varieties']];
  const equipment=sub.order==='keep';
  let h = intro(equipment?(mailboxLayout(PLACE)?'Equipment delivery: collect parcels at the mailbox with Q. Place unpacked machines in Build Mode.':'Equipment delivery: collect parcels at the office with Q. Place unpacked machines in Build Mode.'):(mailboxLayout(PLACE)?'Collect your deliveries at the mailbox near the gate with Q. Supplies go to storage and equipment is installed when collected.':'Potatoes go straight to storage. Pick up equipment parcels at the office with Q.'));
  const starter = starterShopStep();
  if (starter) {
    const resupply = starterResupply(starter);
    const unlocked = new Set(['del', starter === 'basket' ? 'keep' : 'use']);
    if (resupply) unlocked.add('use');
    if (!unlocked.has(sub.order)) sub.order = starter === 'basket' ? 'keep' : 'use';
    h += '<div class="seg tabs sub">' + tabs.map(([id,n]) =>
      `<button data-a="sub" data-k="order" data-t="${id}" class="${sub.order === id ? 'on' : ''}" aria-pressed="${sub.order === id}" ${unlocked.has(id) ? '' : 'disabled'}>${n}${unlocked.has(id) ? '' : ' · Locked'}</button>`).join('') + '</div>';
    h += '<p class="dim">Other purchases unlock after the starter goals.</p>';
    if (sub.order === 'del') return h + '<h3>Deliveries</h3>' + orderList();
    if (sub.order === 'keep') return h + '<div class="pcEquipment">' + equipTable(true) + '</div>';
    if (starter === 'potatoes' || resupply) return h + potatoSection(true);
    return h + '<h3>Sell your first bag of chips</h3><p class="dim">Start at the potato sacks and follow the station hints. You can order more potatoes once the customer has paid.</p>';
  }
  h += subTabs('order', tabs);
  if (sub.order === 'seasoning') return h + seasoningTable();
  if (sub.order === 'varieties') return h + potatoVarieties();
  if (sub.order === 'del') return h + '<h3>Deliveries</h3>' + orderList();
  if (sub.order === 'use') return h + potatoSection() + suppliesTable() + partsTable() + seedBuy() + bulkSuppliesShop();
  // Filtren påverkar bara vyn. Startuppdraget använder sin egen begränsade butik ovan.
  h += '<div class="pcEquipment pcCatalogue" aria-label="Equipment catalogue">';
  const catalogue=equipmentCatalogueTabs(bulkKnown(G));
  if(!catalogue.some(([key])=>key===sub.workshop))sub.workshop='upgrades';
  h += subTabs('workshop',catalogue);
  const show=group=>sub.workshop===group;
  if(show('gear'))h+=equipTable()+storageUnits();
  if(show('upgrades'))h+=stationUpgradeShop()+surfShop();
  if(show('handtools'))h+=handToolShop();
  if(show('machines'))h+=lineShop();
  if(show('bulkMachines'))h+=bulkOrderShop();
  if(show('automation'))h+=armOrderShop()+beltOrderShop()+bulkConveyorShop();
  if (!show('site')) return h + '</div>';
  const lv = G.office, nx = OFFICE_LEVELS[lv + 1];
  const big = [];
  if (G.lines.length < LINE_Z.length) { const c = price(LINE_COST[G.lines.length]); big.push(card('line', `Line ${G.lines.length + 1}`, 'A new production line with its own stations', `<button data-a="line" ${G.money < c ? 'disabled' : ''}>🛒 Build · ${money(c)}</button>`)); }
  big.push(card('office:' + Math.min(lv + 1, 3), nx ? nx.n : OFFICE_LEVELS[lv].n, nx ? `${nx.d}${nx.wage ? ` Wage ${money(nx.wage)} a day.` : ''}` : OFFICE_LEVELS[lv].d,
    nx ? `<button data-a="office" ${G.money < price(nx.price) ? 'disabled' : ''}>🛒 Upgrade · ${money(price(nx.price))}</button>` : owned(), 'Office', nx ? `Now: ${OFFICE_LEVELS[lv].n}` : '', nx ? '' : 'own'));
  if (G.export && G.export.trucks < EXPORT.maxTrucks) big.push(card('truck', 'Export truck', `Carries ${EXPORT.truckCap} cartons abroad`, `<button data-a="truck" ${G.money < price(EXPORT.truckPrice) ? 'disabled' : ''}>🛒 ${money(price(EXPORT.truckPrice))}</button>`, '', `You have ${G.export.trucks}`));
  const ns = EVENTS.sub[G.news.sub + 1], nc = EVENTS.sub[G.news.sub];
  big.push(card('news', ns ? ns.n : nc.n, ns ? `${ns.d}${ns.wage ? ` Costs ${money(ns.wage)} a day.` : ''}` : nc.d,
    ns ? `<button data-a="newssub" ${G.money < price(ns.price) ? 'disabled' : ''}>🛒 ${money(price(ns.price))}</button>` : owned(), 'News', ns ? `Now: ${nc.n}` : '', ns ? '' : 'own'));
  h += floorShop() + '<h3>Factory and office</h3>' + shop(big);
  h += '<h3>Farm</h3>' + farmBuy();
  return h + premisesBox() + '</div>';
}
function armOrderShop() {
  const block = gridArmOrderBlock(), c = price(TRANSFER_ARMS.price);
  const queued = G.orders.filter((o) => o.kind === 'gridArm');
  const arrived = queued.filter((o) => o.arrived).length;
  const note = [arrived ? `${arrived} ready to unpack at the ${mailboxLayout(PLACE)?'mailbox':'office'}` : '', queued.length > arrived ? `${queued.length - arrived} on the way` : ''].filter(Boolean).join(' · ');
  const discovered=hasResearch('robotic_handling');
  const action = discovered?`<button data-a="buyGridArm" ${block || G.money < c ? 'disabled' : ''}>Order robot arm · ${money(c)}</button>`:researchRequired();
  return '<h3>Robot arms</h3>' + shop([card(discovered?'grid-arm':null, discovered?'Robot arm':'Robot arm technology',
    mailboxLayout(PLACE)?'Collect the parcel at the mailbox. The arm is unpacked inside the factory; place it in Build Mode and program it afterwards.':'Unpack it by the office, place it in Build Mode and program it.',
    action, '', [block, note].filter(Boolean).join(' · '))]);
}
function beltOrderShop() {
  const block = gridBeltBlock();
  const queued = G.orders.filter((o) => o.kind === 'gridBeltPack');
  const pending = queued.reduce((sum, o) => sum + (o.arrived ? 0 : o.n), 0);
  const ready = queued.reduce((sum, o) => sum + (o.arrived ? o.n : 0), 0);
  const status = [`${availableBeltTiles()} tiles in stock`, pending ? `${pending} on the way` : '', ready ? `${ready} ready to unpack at the ${mailboxLayout(PLACE)?'mailbox':'office'}` : ''].filter(Boolean).join(' · ');
  if(!hasResearch('conveyor_belts'))return '<h3>Conveyor belts</h3>'+shop([card(null,'Conveyor belt technology',block,researchRequired(),'','')]);
  return `<h3>Conveyor belts</h3><p class="dim">${status}${block ? ' · ' + block : ''}</p>` + shop(BELT_PACK_SIZES.map((n) => {
    const c = beltPackPrice(n);
    return card('grid-belt', `${n} conveyor tiles`, mailboxLayout(PLACE)?'Collect the parcel at the mailbox before building.':'Unpack the parcel at the office before building.',
      `<button data-a="buyGridBeltPack" data-v="${n}" ${block || G.money < c ? 'disabled' : ''}>Order ${n} tiles · ${money(c)}</button>`);
  }));
}
function floorShop() {
  const current=floorLevel(G.flooring);
  return '<h3>Flooring</h3><p class="dim">Move faster inside the main building. The finish carries over when you extend or move. Outdoor areas and machine speeds stay the same.</p>'
    + shop(FLOORING.map((f,lv)=>{
      const cost=price(f.price);
      const note=lv?`+${Math.round((f.speed-1)*100)}% movement speed indoors`:'Normal movement speed';
      const action=lv===current?'<span class="ok">✓ Installed</span>'
        : lv<current?'<small class="dim">Replaced</small>'
        : lv!==current+1?`<small class="dim">Install ${FLOORING[lv-1].n} first</small>`
        : `<button data-a="floor" data-v="${lv}" ${G.money<cost?'disabled':''}>Install · ${money(cost)}</button>`;
      return card('floor:'+lv,f.n,f.d,action,'',note,lv===current?'own':'');
    }));
}
function equipTable(starter = false) {
  // Varje nivå har ett eget kort: ägd, på väg, väntar vid kontoret eller köpknapp (Otto: nästa nivå ska alltid gå att köpa)
  const one = (kind, list, cur, i, label) => {
    const c = list[i], o = G.orders.find((x) => x.kind === kind && x.lv === i), p = price(c.price);
    const st = i <= cur ? owned() : o ? (o.arrived ? '<span class="ok">At the office, pick it up</span>' : `<span class="dim">On its way · ${eta(o)}</span>`)
      : `<button data-a="${kind === 'carry' ? 'carry' : 'bpack'}" data-v="${i}" ${G.money < p ? 'disabled' : ''}>🛒 ${money(p)}</button>`;
    return card(`${kind}:${i}`, c.n, label(c), st, '', '', i <= cur ? 'own' : '');
  };
  const cur = G.equip.carry, bp = G.equip.pack || 0;
  const cards = [];
  for (let i = 1; i < (starter ? 2 : CARRY.length); i++) cards.push(one('carry', CARRY, cur, i, (c) => `In your hands: carry ${c.cap}`));
  if (!starter) for (let i = 1; i < BACKPACKS.length; i++) cards.push(one('pack', BACKPACKS, bp, i, (c) => `On your back: +${c.cap}, works with a basket or crate`));
  return `<h3>Carrying</h3><p class="dim">Without a conveyor belt you carry everything between the stations. Now: ${CARRY[cur].n.toLowerCase()}${bp ? ` and ${BACKPACKS[bp].n.toLowerCase()}` : ''}, ${carryCap()} at a time.</p>` + shop(cards);
}

// Vilka delar väntar trasiga maskiner på just nu?
function partsNeeded() {
  const need = {};
  for (const l of lines) if (l) for (const s of l.st) if (s.broken && s.part) need[s.part] = (need[s.part] || 0) + 1;
  return need;
}

// Samma beställningsåtgärd för kryddor, olja och filter, men separata hyllor i butiken.
function supplyCard(img, name, sub, have, it, f, c) {
  const incoming = G.orders.filter((o) => o.kind === 'supply' && o.item === it && (it !== 'spice' || o.f === f)).reduce((a, o) => a + o.n, 0);
  const full = it === 'spice' && spiceRoom() < CONSUME.spicePack;
  return card(img, name, sub, `<button data-a="supply" data-t="${it}" data-v="${f}" ${G.money < c || full ? 'disabled' : ''}>🛒 ${money(c)}</button>`, '', `${have} in storage${incoming ? ` · ${incoming} on the way` : ''}${full ? ' · no room on the shelves' : ''}`);
}

function seasoningTable() {
  const b = savedSeasoningBlend(G);
  const lab = hasResearch('seasoning_lab'), fi = SEASONING_BLEND.flavor;
  const flavors = FLAVORS.flatMap((f, i) => !f.none && partOpen('flavor', i) && !(lab && i===fi && (b || !G.seasoningLegacyBlend)) ? [i] : []);
  return `<h3>Seasoning</h3><p class="dim">Take a jar from the spice shelf with Q, then hold E at the shaker or the machine to pour it in. Room on the shelves: ${Math.max(0, spiceRoom())} of ${spiceCap()} servings free.</p>`
    + shop(flavors.map((f) => supplyCard('spice', `${FLAVORS[f].n} seasoning`, `${CONSUME.spicePack} servings · ${idxTag(FLAVORS[f].id)}`, spiceOf(f), 'spice', f, spicePackCost(f))))
    + (!lab ? '' : '<h3>My Recipes</h3>' + (b
      ? shop([supplyCard('spice',SEASONING_BLEND.name,`${b.ratio}% Sour Cream · ${100-b.ratio}% Onion · Taste ${b.score}%`,spiceOf(fi),'spice',fi,spicePackCost(fi))])
      : '<p class="dim">Save a blend at the Seasoning Lab to order it here.</p>'));
}

function suppliesTable() {
  return `<h3>Frying oil</h3><p class="dim">Frying oil wears out batch by batch. When you fry by hand, old oil makes the green zone smaller and harder to hit; a fryer machine makes worse chips instead. Hold E at the fryer to change the oil, or filter it: cheaper, takes away ${Math.round(CONSUME.filterCut * 100)} % of the wear, but only ${CONSUME.maxFilters} times per oil change.</p>`
    + shop([supplyCard('oil', 'Frying oil', 'One can, a full oil change', G.stock.oil, 'oil', 0, price(CONSUME.oilPrice)),
      supplyCard('filter', 'Oil filter', `Removes ${Math.round(CONSUME.filterCut * 100)} % of the wear`, G.stock.filters, 'filter', 0, price(CONSUME.filterPrice))]);
}

function partsTable() {
  const need = partsNeeded();
  const compatible = Object.keys(PARTS).map((id) => [id, machinePartUsers(id)]).filter(([, u]) => u.length)
    .sort(([a], [b]) => (need[b] || 0) - (need[a] || 0));
  if (!compatible.length) return '';
  return `<h3>Spare parts</h3><p class="dim">For machines you have installed. Order ahead so a breakdown doesn't stop the line. Delivery in about ${DELIVERY.parts} seconds.</p>` + shop(compatible.map(([id, u]) => {
    const p = PARTS[id], c = partPrice(id);
    return card('part:' + id, p.n, 'Fits ' + u.join(', '), `<button data-a="part" data-p="${id}" ${G.money < c ? 'disabled' : ''}>🛒 ${money(c)}</button>`,
      need[id] ? `Needed by ${need[id]}` : '', `${partsInStock(id)} in storage${incomingParts(id) ? ` · ${incomingParts(id)} on the way` : ''}`, need[id] ? 'hot' : '');
  }));
}

function orderList() {
  if (!G.orders.length) return '<p class="dim">No deliveries on the way.</p>';
  return '<table class="fin">' + G.orders.map((o) => o.kind === 'potatoes'
    ? `<tr><td>${o.n} ${VARIETIES[o.variety || 'russet'].n} potatoes <span class="dim">· ${SUPPLIERS[o.sup || 'local'].n}</span></td><td>${eta(o)}</td></tr>`
    : o.kind === 'carry' ? `<tr><td>${CARRY[o.lv].n}</td><td>${eta(o)}</td></tr>`
    : o.kind === 'pack' ? `<tr><td>${BACKPACKS[o.lv].n}</td><td>${eta(o)}</td></tr>`
    : o.kind === 'storage' ? `<tr><td>${STORAGE_UNITS[o.id].n}</td><td>${eta(o)}</td></tr>`
    : o.kind === 'srack' ? `<tr><td>${SPICE_RACKS[o.id].n}</td><td>${eta(o)}</td></tr>`
    : o.kind === 'annex' ? `<tr><td>${ANNEX.n} (builders)</td><td>${eta(o)}</td></tr>`
    : ['supply', 'gridArm', 'gridBeltPack', 'bulkModule','bulkBeltPack','bulkSupply', 'starterTool', 'tool', 'surf', 'farmGear'].includes(o.kind) ? `<tr><td>${orderName(o)}</td><td>${eta(o)}</td></tr>`
    : o.kind === 'seeds' ? `<tr><td>${o.n} ${VARIETIES[o.v].n} seed potatoes</td><td>${eta(o)}</td></tr>`
    : o.kind === 'belt' ? `<tr><td>Conveyor belt, line ${o.line + 1}</td><td>${eta(o)}</td></tr>`
    : o.kind === 'part' ? `<tr><td>${o.n} × ${PARTS[o.part].n.toLowerCase()}</td><td>${eta(o)}</td></tr>`
    : `<tr><td>${TIERS[o.tier].n} ${STATIONS[o.k].name.toLowerCase()} machine, line ${o.line + 1}</td><td>${eta(o)}</td></tr>`).join('') + '</table>';
}

// Förvaring (Next 7d): säckar, pallar och hyllor ställs automatiskt längs bakväggen.
function storageUnits() {
  // köps under Ordering, syns under Inventory
  const cnt = (id) => G.storage.filter((x) => x === id).length, pend = pendingStorage()[0], full = G.storage.length >= storeSlots();
  let h = `<h3>Storage: ${G.storage.length} of ${storeSlots()} places</h3><p class="dim">New units are placed along the wall${G.annex ? ', and in the store room when the factory is full' : ''}. ${full ? 'All places are taken, so a new unit replaces your smallest one.' : ''}</p>`;
  if (pend) h += `<p class="ok">${STORAGE_UNITS[pend.id].n} on its way · ${eta(pend)}</p>`;
  h += shop(Object.entries(STORAGE_UNITS).map(([id, u]) => card('stor:' + id, u.n, `${u.d} Holds ${u.cap}.`, `<button data-a="stor" data-t="${id}" ${canBuyStorage(id) ? '' : 'disabled'}>🛒 ${money(price(u.price))}</button>`, '', `You have ${cnt(id)}`)));
  // Next 24: kryddhyllor och förrådsrummet
  const rc = (id) => G.spiceRacks.filter((x) => x === id).length, rp = pendingRack()[0], rfull = G.spiceRacks.length >= rackSlots();
  h += `<h3>Spice shelves: ${G.spiceRacks.length} of ${rackSlots()} places</h3><p class="dim">Seasoning is kept in jars of ${SPICE_JAR} servings. Now ${spiceTotal()} of ${spiceCap()} servings. ${rfull ? 'All places are taken, so a new rack replaces your smallest shelf.' : ''}</p>`;
  if (rp) h += `<p class="ok">${SPICE_RACKS[rp.id].n} on its way · ${eta(rp)}</p>`;
  h += shop(Object.entries(SPICE_RACKS).map(([id, r]) => card('srack:' + id, r.n, `${r.d} ${r.jars} jars, ${r.jars * SPICE_JAR} servings.`, `<button data-a="srack" data-t="${id}" ${canBuySpiceRack(id) ? '' : 'disabled'}>🛒 ${money(price(r.price))}</button>`, '', `You have ${rc(id)}`)));
  const ap = annexPending(), ac = price(ANNEX.price);
  h += `<h3>${ANNEX.n}</h3>` + shop([card('annex', ANNEX.n, `An extra room behind the door ${annexLocation()}.${PLACE.annexWall === 'west' ? ' Build it before or after the machinery extension.' : ''} Room for ${ANNEX.slots} more storage units and ${ANNEX.spiceSlots} spice racks. Rent ${money(ANNEX.rent)} a day.`,
    G.annex ? owned() : ap ? `<span class="dim">Being built · ${eta(ap)}</span>` : annexBlock() ? `<small class="dim">${annexBlock()}</small>` : `<button data-a="annex" ${G.money < ac ? 'disabled' : ''}>🛒 Build · ${money(ac)}</button>`, 'Room', '', G.annex ? 'own' : '')]);
  return h;
}

// Visa innehållet per fysisk behållare, även när två är av samma typ.
function binVarieties(items) {
  const counts = {};
  for (const { v } of items) counts[v] = (counts[v] || 0) + 1;
  return Object.entries(counts).map(([v, n]) => `${n} ${VARIETIES[v].n}`).join(', ');
}
function whereTable() {
  const place = (k) => (k < PLACE.slots ? PLACE.name : ANNEX.n);
  const rows = G.storage.map((id, k) => {
    const items = binItems(G, k);
    return `<tr><td>${STORAGE_UNITS[id].n} ${k + 1} <span class="dim">· ${place(k)}</span></td><td>${items.length} / ${STORAGE_UNITS[id].cap}${items.length ? ` <span class="dim">(${binVarieties(items)})</span>` : ''}</td></tr>`;
  });
  let jl = 0; const fl = FLAVORS.map((f, i) => i).filter((i) => !FLAVORS[i].none);
  const jarsAll = fl.flatMap((f) => Array(Math.ceil(spiceOf(f) / SPICE_JAR)).fill(f));
  G.spiceRacks.forEach((id, k) => {
    const r = SPICE_RACKS[id], mine = jarsAll.slice(jl, jl + r.jars); jl += r.jars;
    const by = {}; for (const f of mine) by[f] = (by[f] || 0) + 1;
    rows.push(`<tr><td>${r.n} <span class="dim">· ${k < PLACE.spice.slots ? PLACE.name : ANNEX.n}</span></td><td>${mine.length} / ${r.jars} jars${mine.length ? ` <span class="dim">(${Object.entries(by).map(([f, n]) => `${n} ${FLAVORS[f].n}`).join(', ')})</span>` : ''}</td></tr>`);
  });
  return `<h3>Where things are</h3><table class="fin">${rows.join('')}</table><p class="dim">${G.annex ? `${ANNEX.n}: behind the door ${annexLocation()}.` : `Need more room? Build a ${ANNEX.n.toLowerCase()} under Ordering → Equipment.`}</p>`;
}

function tabInv() {
  const inc = incomingPotatoes(), pct = Math.round((potTotal() / storageCap()) * 100);
  const row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  const count = carried(), cap = carryCap(), pack = G.equip.pack || 0, carry = G.equip.carry;
  const over = cap ? Math.min(100, 100 * count / cap) : 0;
  const tile = (key, label, value) => `<div class="pcTile">${art(key)}<b>${label}</b>${countTag(value)}</div>`;
  let h = `<div class="pcSplit"><section class="pcWell"><h3>In storage</h3><div class="pcTiles">${tile('sack:russet','Potatoes',potTotal())}${tile('spice','Seasoning',spiceTotal())}${tile('carton','Cartons',cartonTotal())}${tile('oil','Frying oil',G.stock.oil)}${tile('filter','Oil filters',G.stock.filters)}${tile('seeds','Seed potatoes',Object.values(G.seeds).reduce((a,b) => a + b, 0))}</div></section>
    <section class="pcWell pcCarry"><h3>Carrying</h3>${carry || pack ? art(carry ? 'carry:' + carry : 'pack:' + pack, 'pcArtHero') : '<div class="pcEmptyHands">No basket or crate equipped</div>'}<b>${CARRY[carry].n}${pack ? ' + ' + BACKPACKS[pack].n : ''}</b>
    <p>${countTag(`${count} / ${cap}`)} items</p><div class="pb" role="progressbar" aria-label="Carrying capacity" aria-valuenow="${Math.round(over)}"><i style="width:${over}%"></i></div></section></div>`;
  h += `<h3>Potatoes</h3><table class="fin">${row('In storage', `${potTotal()} of ${storageCap()}`)}` +
    Object.keys(VARIETIES).filter((v) => potStock(v) > 0).map((v) => row(`<span class="dim">· ${VARIETIES[v].n}</span>`, potStock(v))).join('') +
    row('On the way', inc) + (G.stock.rejects ? row('Sorted out (rejects bin)', G.stock.rejects) : '') + `</table><div class="pb"><i style="width:${pct}%"></i></div>` +
    whereTable();
  h += '<h3>Cartons</h3>' + (cartonTotal()
    ? '<table class="fin">' + Object.entries(G.cartons).filter(([, c]) => c.n).map(([rid, c]) => row(recipeById(rid).n, `${c.n} <span class="dim">(${Object.entries(c.gs || {}).sort((a, b) => b[0] - a[0]).map(([g, n]) => `${n} × grade ${g}`).join(', ')})</span>`)).join('') + '</table><p class="dim">Sell them under Sales: Orders or Export.</p>'
    : '<p class="dim">No packed cartons.</p>');
  const fl = FLAVORS.map((f, i) => i).filter((i) => spiceOf(i) > 0);
  const j = jarOf();
  h += `<h3>Seasoning and frying oil</h3><table class="fin">${row('On the spice shelves', `${spiceTotal()} of ${spiceCap()} servings`)}${fl.map((f) => row(`<span class="dim">· ${FLAVORS[f].n}</span>`, `${spiceOf(f)} servings (${Math.ceil(spiceOf(f) / SPICE_JAR)} jars)`)).join('')}${j ? row('In your hands', `A jar of ${FLAVORS[j.f].n} (${j.n})`) : ''}${incomingSpice() ? row('On the way', `${incomingSpice()} servings`) : ''}${row('Frying oil', `${G.stock.oil} cans`)}${row('Oil filters', G.stock.filters)}</table>`;
  const parts = Object.entries(G.stock.parts).filter(([, n]) => n > 0);
  h += '<h3>Spare parts</h3>' + (parts.length ? '<table class="fin">' + parts.map(([id, n]) => row(PARTS[id].n, n)).join('') + '</table>' : '<p class="dim">No spare parts.</p>');
  const seeds = Object.entries(G.seeds).filter(([, n]) => n > 0);
  if (G.field || seeds.length) h += '<h3>Seed potatoes</h3>' + (seeds.length ? '<table class="fin">' + seeds.map(([v, n]) => row(VARIETIES[v].n, n)).join('') + '</table>' : '<p class="dim">None.</p>');
  h += `<h3>Your gear</h3><table class="fin">${row('In your hands', CARRY[G.equip.carry].n)}${row('On your back', BACKPACKS[G.equip.pack || 0].n)}${row('You can carry', carryCap())}</table>`;
  return h;
}

function dayBars() {
  const ds = G.days.slice(-8);
  if (!ds.length) return '';
  const W = 520, H = 110, mid = 55, top = Math.max(1, ...ds.map((d) => Math.abs(d.income - d.expenses))), bw = Math.min(46, (W - 20) / ds.length - 8);
  let g = `<line x1="0" x2="${W}" y1="${mid}" y2="${mid}" class="ax"/>`;
  ds.forEach((d, i) => {
    const r = d.income - d.expenses, h = Math.max(1.5, (Math.abs(r) / top) * (mid - 14)), x = 10 + i * (bw + 8);
    g += `<g class="hit"><rect x="${x}" y="${r >= 0 ? mid - h : mid}" width="${bw}" height="${h}" rx="2" class="${r >= 0 ? 'bar' : 'bar neg'}"/>` +
      `<text x="${x + bw / 2}" y="${H - 2}" class="tk" text-anchor="middle">${d.day}</text><title>Day ${d.day}: in ${money(d.income)}, out ${money(d.expenses)}, result ${money(r)}</title></g>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Result per day">${g}</svg>`;
}
// Next 25: Spud News, nyhetssidan om världshändelser som flyttar priser och efterfrågan.
const newsLive = () => knownEvents().filter((e) => phaseOf(e) !== 'over').length;
const PHASE = { soon: 'Coming soon', rising: 'Building up', peak: 'At its peak', fading: 'Fading', over: 'Over' };
function tabNews() {
  const S = EVENTS.sub[G.news.sub], nx = EVENTS.sub[G.news.sub + 1], d = dayF();
  let h = intro('Things happen in the world that move prices and what people want. Read about them here and buy, stock up or switch recipes in time.');
  h += `<div class="news"><div class="mast"><b>SPUD NEWS</b><span>Day ${gameDay()} · ${S.n}${S.warn ? ` · warnings ${S.warn} day${S.warn > 1 ? 's' : ''} ahead` : ''}</span></div>`;
  const ev = knownEvents().sort((a, b) => (phaseOf(a) === 'over') - (phaseOf(b) === 'over') || b.start - a.start);
  if (!ev.length) h += '<p class="dim">A quiet day. Nothing in the news moves the markets right now.</p>';
  for (const e of ev) {
    const ph = phaseOf(e), when = ph === 'soon' ? `Day ${e.start}, in ${e.start - gameDay()} day${e.start - gameDay() > 1 ? 's' : ''}` : ph === 'over' ? `Ended day ${e.start + e.len - 1}` : `Day ${e.start}–${e.start + e.len - 1}`;
    const s = Math.round(strength(e, d) * 100);
    const fx = effectsOf(e).map((x) => `<i class="nt ${x.pct === null ? 'warn' : x.up ? 'up' : 'down'}">${x.pct === null ? '⏱' : x.up ? '▲' : '▼'} ${x.what}${S.exact ? (x.pct === null ? ` +${x.secs} s` : ` ${x.pct > 0 ? '+' : ''}${x.pct} % at peak`) : ''}</i>`).join('');
    h += `<article class="${ph}"><small>${when} · ${PHASE[ph]}${ph !== 'soon' && ph !== 'over' ? ` · ${s} %` : ''}</small><h4>${headline(e)}</h4><p>${storyOf(e)}</p><div class="fx">${fx}</div></article>`;
  }
  h += '</div>';
  h += nx ? `<p class="dim">${nx.n}: ${nx.d} <button data-a="newssub" ${G.money < price(nx.price) ? 'disabled' : ''}>🛒 ${money(price(nx.price))}${nx.wage ? ` + ${money(nx.wage)} a day` : ''}</button></p>` : '<p class="dim">Your market analyst warns you three days ahead and tells you how much prices will move.</p>';
  return h;
}

const nextChipMilestone = () => SHED_DEED.milestones.find(n => n > G.chipPotatoes);
function shedGoalsHTML() {
  const d = G.shedDeed, next = nextChipMilestone();
  const blocked = !!starterShopStep(), paid = d ? d.total - d.remaining : 0;
  const installments = SHED_DEED.payments.filter((n, i) => n < (d?.remaining ?? 0) && (i < 2 || n <= G.money));
  const payment = (n, full = false) => `<button data-a="paydeed" data-v="${n}" data-t="${full ? 'full' : 'part'}"
    ${blocked || G.money < n ? 'disabled' : ''}>${full ? 'Pay balance' : 'Pay'} ${loanMoney(n)}</button>`;
  return `<div class="pcSplit"><section class="pcWell"><small class="dim">MAIN GOAL</small><h3>Pay off the inherited bank loan</h3><p class="dim">A distant relative left you the shed. With the keys came an old loan statement from Bramble County Bank.</p>${!d
    ? `<p>This save predates the loan. If you want to try it, start with a ${loanMoney(SHED_DEED.total)} balance. No interest or due date.</p><button data-a="startdeed">Start the main goal</button>`
    : `<p class="pcLine"><b>${d.remaining ? 'Remaining balance' : 'Paid in full'}</b>${countTag(loanMoney(d.remaining))}</p>
      <progress style="width:100%;accent-color:#65723e" aria-label="Shed balance paid" value="${paid}" max="${d.total}"></progress>
      <p class="dim">${d.remaining ? `${loanMoney(paid)} of ${loanMoney(d.total)} paid · No interest or due date.` : 'The bank has closed the loan. Keep building at your own pace.'}</p>
      ${d.remaining ? (blocked ? '<p class="dim">Finish the starter goals before making a payment.</p>'
        : installments.map(n => payment(n)).join(' ') + ' ' + payment(d.remaining, true)) : ''}`}
    </section><section class="pcWell"><h3>Potato milestones</h3>
      <p class="pcLine"><b>Potatoes turned into chips</b>${countTag(fmt(G.chipPotatoes))}</p>
      ${next ? `<progress style="width:100%;accent-color:#65723e" aria-label="Potato milestone progress" value="${G.chipPotatoes}" max="${next}"></progress><p>Next milestone: ${fmt(next)} potatoes</p>`
        : '<p class="ok">All potato milestones reached.</p>'}
      <p class="dim">Each potato counts once when it comes out of the fryer, by hand or machine. Milestones are separate from the debt.</p>
      <p>${G.chipPotatoes >= SHED_DEED.milestones[0] ? 'The first milestone makes Deep frying available to research.' : `The first ${SHED_DEED.milestones[0]} potatoes can reveal a Frying research project.`}</p>
      <button data-a="chipresearch">View Frying research</button>
    </section></div>`;
}

function tabFin() {
  const bills = dailyBills(), billSum = Object.values(bills).reduce((a, b) => a + b, 0);
  const t = G.today, res = t.income - sumOut(t);
  let h = shedGoalsHTML() + intro('Money in and out. Bills are paid automatically when the day ends.');
  h += `<div class="kpis"><div><small>Money now</small><b>${money(G.money)}</b></div><div><small>Tonight's bills</small><b class="neg">−${money(billSum)}</b></div><div><small>After the bills</small><b class="${G.money - billSum < 0 ? 'neg' : 'ok'}">${money(G.money - billSum)}</b></div><div><small>Today so far</small><b class="${res - billSum < 0 ? 'neg' : 'ok'}">${money(res - billSum)}</b></div></div>`;
  if (G.days.length) h += `<h3>Result per day</h3>${dayBars()}`;
  h += `<h3>Today (day ${t.day})</h3><table class="fin"><tr><td>Income</td><td>${money(t.income)}</td></tr>` +
    Object.entries(t.out).map(([k, v]) => `<tr><td>${CAT[k] || k}</td><td class="neg">−${money(v)}</td></tr>`).join('') +
    `<tr><td><b>Result so far</b></td><td class="${res < 0 ? 'neg' : ''}">${money(res)}</td></tr></table>`;
  h += `<h3>Bills at the end of the day</h3><table class="fin">` +
    Object.entries(bills).filter(([, v]) => v).map(([k, v]) => `<tr><td>${CAT[k]}</td><td>${money(v)}</td></tr>`).join('') +
    `<tr><td><b>Total</b></td><td>${money(billSum)}</td></tr></table>`;
  if (canGoBankrupt()) h += `<h3 class="neg">Out of money</h3><p>You can't afford more potatoes and have nothing left to sell. You can keep going if money comes in, or declare bankruptcy and end the game.</p><button class="wide" data-a="bankrupt">Declare bankruptcy</button>`;
  return h + '<p class="dim">Saving and starting over are in the menu (Esc, or Menu / Options on the controller).</p>';
}

// Nivå 2 är en vanlig stationsuppgradering; specialverktyg säljs i en separat kategori.
const researchRequired=(label='')=>`<span class="lock">${label ? label + ': ' : ''}Research required</span>`;
function stationUpgradeShop(){
  let h='<h3>Station upgrades · Level 2</h3><p class="dim">Improve the six basic workstations. These upgrades do not require research.</p>';
  for(const l of lines){
    if(!l)continue;
    if(G.lines.length>1)h+=`<h4>Line ${l.i+1}</h4>`;
    h+=shop(l.st.slice(0,6).filter(s=>STARTER_TOOLS[s.d.id]).map(s=>{
      const level=manualStationLevel(s),T=STARTER_TOOLS[s.d.id],pend=starterToolPending(s)|| (level===1?toolPending(s):null);
      const state=stationUpgradeOffer({level,pending:!!pend}),c=price(T.price);
      const foot=state==='owned'?'<span class="ok">✓ Level 2 completed</span>':state==='pending'?`<span class="dim">On its way · ${eta(pend)}</span>`:`<button data-a="starterTool" data-l="${l.i}" data-k="${s.k}" ${G.money<c?'disabled':''}>Order · ${money(c)}</button>`;
      return card('starter:'+s.d.id,T.n+' · Lv. 2',T.d,foot,s.d.name,s.data.tier?'Machine installed':level>=2?'Basic upgrade completed':'Level 1: starter equipment',level>=2?'own':'');
    }));
  }
  return h;
}
function handToolShop(){
  let h='<h3>Hand Tools · Levels 3 &amp; 4</h3><p class="dim">Specialised manual equipment. Upgrade your workstation to Level 2 and complete the matching research to reveal a tool. Hand tools are not required to buy machines.</p>'+catalogueStationNav('handtools');
  for(const l of lines){
    if(!l)continue;
    if(G.lines.length>1)h+=`<h4>Line ${l.i+1}</h4>`;
    h+=shop(l.st.slice(0,6).filter(s=>s.d.id===sub.machine&&TOOLS[s.d.id]).map(s=>{
      const level=manualStationLevel(s),tl=s.data.tool,current=tl?toolDef(s):null,next=nextTool(s);
      const starterPending=starterToolPending(s),pending=toolPending(s),unlock=next?toolResearchRequirement(s):null;
      const state=handToolOffer({level,starterPending:!!starterPending,toolPending:!!pending,next:!!next,researchBlocked:!!unlock});
      const targetLevel=next?Math.max(3,level+1):level;
      const fix=tl&&tl.w>=.05&&(state==='owned'||state==='research-required')
        ?`<button data-a="fixtool" data-l="${l.i}" data-k="${s.k}" ${G.money<toolFixCost(s)?'disabled':''}>New parts ${money(toolFixCost(s))}</button>`:'';
      const note=s.data.tier?'Machine installed · manual equipment stored':current?`Current: ${current.n} · Lv. ${level} · ${Math.round(tl.w*100)}% worn`:`Station level ${level}`;
      if(!showsEquipmentImage(state)){
        const upgrade=state==='upgrade-required'||state==='waiting-upgrade';
        const desc=upgrade?'Complete the Level 2 station upgrade first.':`Level ${targetLevel} hand tool. Discover the technology in Research.`;
        const foot=state==='waiting-upgrade'?`<span class="dim">Level 2 on its way · ${eta(starterPending)}</span>`:upgrade?'<span class="lock">Level 2 required</span>':researchRequired();
        return card(null,s.d.name+' hand tools',desc,foot+fix,s.d.name,note);
      }
      const T=state==='owned'?current:next||current;if(!T)return '';
      const imageLv=state==='owned'?(tl?.lv||0):Math.max(0,targetLevel-3);
      const c=price(T.price);
      const foot=state==='owned'?owned():state==='pending'?`<span class="dim">On its way · ${eta(pending)}</span>`:`<button data-a="tool" data-l="${l.i}" data-k="${s.k}" ${G.money<c?'disabled':''}>Order · ${money(c)}</button>`;
      return card('tool:'+s.d.id+':'+imageLv,`${T.n} · Lv. ${targetLevel}`,T.d,foot+fix,s.d.name,note,state==='owned'?'own':'');
    }));
  }
  return h;
}
// IN- och OUT-ytor vid stationerna (Otto): IN till vänster, OUT till höger
function surfShop() {
  let h = '<h3>Work tables</h3><p class="dim">An <b>IN table</b> on the left lets you queue more before you start. The finished ones land on the <b>OUT table</b> on the right, so you can keep working and take them all at once.</p>';
  for (const l of lines) {
    if (!l) continue;
    if (G.lines.length > 1) h += `<h4>Line ${l.i + 1}</h4>`;
    h += shop(l.st.slice(0,6).filter((s) => s.k < 6).map((s) => {
      const btn = (side) => {
        const lv = surfLv(s, side), nx = SURFACES[side][lv + 1], pend = surfPending(s, side), lab = side === 'in' ? 'IN' : 'OUT';
        if (pend) return `<span class="dim">${lab} on its way · ${eta(pend)}</span>`;
        if (!nx) return `<span class="ok">✓ ${lab} max</span>`;
        const c = price(nx.price);
        return `<button data-a="surf" data-l="${l.i}" data-k="${s.k}" data-t="${side}" title="${nx.n}: holds ${nx.cap}" ${G.money < c ? 'disabled' : ''}>🛒 ${lab} ${nx.cap} · ${money(c)}</button>`;
      };
      return card('surf', `${s.k + 1}. ${s.d.name}`, `IN: ${SURFACES.in[surfLv(s, 'in')].n} (${inCap(s)}) · OUT: ${SURFACES.out[surfLv(s, 'out')].n} (${outCap(s)})`, btn('in') + btn('out'));
    }));
  }
  return h;
}
function ordinaryMachineStock(){
  const stock=G.machineStock||[];
  if(!stock.length)return '';
  const groups=new Map();
  for(const d of stock){
    if(!TIERS[d.tier]||!STATIONS[d.k])continue;
    const label=TIERS[d.tier].n+' '+STATIONS[d.k].name.toLowerCase()+' machine · Line '+(d.line+1);
    groups.set(label,(groups.get(label)||0)+1);
  }
  return '<h3>Unpacked machines</h3><p class="dim">These are yours and ready to place in Build Mode. The machines you already have stay in the factory.</p><table class="fin">'+[...groups].map(([label,n])=>`<tr><td>${label}</td><td>${n} ready to place</td></tr>`).join('')+'</table>';
}
function lineShop() {
  if(G.premises===SHED_EXPANSION.from)return '<h3>Machines</h3><p class="dim">There is no room for machinery yet. Research and build the shed extension to make space for a used slicer.</p>'+ordinaryMachineStock();
  let h='<h3>Machines</h3><p class="dim">Each purchase is a separate machine. Collect it at the delivery point, then place it in Build Mode. Your existing hand tools and machines stay in the factory.</p>'+ordinaryMachineStock()+catalogueStationNav('machines',{opening:!!PLACE.opening,specialSales:lines.some(l=>l&&productOf(l.i)!=='chips')});
  for(const l of lines){
    if(!l)continue;
    if(G.lines.length>1)h+=`<h4>Line ${l.i+1}</h4>`;
    if(sub.machine==='dispatch'||sub.machine==='carton'){
      const tier=l.st[5].data.tier,lp=G.lines[l.i].packer,pc=price(CARTON.packerCost),packerProject=packerResearchRequirement();
      if(sub.machine==='dispatch'){
        h+=productOf(l.i)==='chips'?shop([card('m:salj:'+(tier||1),'Dispatch loader',tier?`${TIERS[tier].n} · matches the Bagging machine`:'Included with an automatic Bagging machine','<small class="dim">Loads outbound cartons. Counter sales and shipping from the office work as before.</small>')]):'<p class="dim">Dispatch for this product is managed under Sales.</p>';
      }else h+=shop([card(!lp&&packerProject?null:'packer',lp||!packerProject?'Carton packer':'Carton packing equipment',lp||!packerProject?'Packs a carton when 12 bags of one recipe are on the chips shelf':'Discover this equipment through Research.',lp?owned():packerProject?researchRequired():`<button data-a="packer" data-l="${l.i}" ${G.money<pc?'disabled':''}>Order · ${money(pc)}</button>`,'','',lp?'own':'')]);
      continue;
    }
    const s=l.st.slice(0,7).find(s=>s.d.id===sub.machine);
    if(!s)continue;
    const cards=[];
    const isLegacyDispatch=s.k===6;
    if(isLegacyDispatch){
      // Kassamaskinen för specialprodukter behåller sin äldre fasta plats.
      const t=s.data.tier,lv=s.data.lvl,pend=pendingMachine(l.i,s.k);
      if(t){
        const fix=!pend&&lv<MAX_LEVEL?`<button data-a="up" data-l="${l.i}" data-k="${s.k}" ${G.money<price(upgradeCost(s.k,t,lv))?'disabled':''}>Speed ${lv+2} · ${money(price(upgradeCost(s.k,t,lv)))}</button>`:'';
        cards.push(card('m:'+s.d.id+':'+t,TIERS[t].n+' · Installed',`Speed ${lv+1}${s.broken?' · Broken':''}`,owned()+fix,s.d.name,'','own'));
      }
      if(pend)cards.push(card('m:'+s.d.id+':'+pend.tier,TIERS[pend.tier].n+' machine',TIERS[pend.tier].d,`<span class="dim">On its way · ${eta(pend)}</span>`,s.d.name));
      else for(let tier=t+1;tier<TIERS.length;tier++){
        const c=price(buyCost(s.k,tier)),block=machineSpaceBlock(s.k,tier),unlock=machineResearchRequirement(s.k,tier);
        if(block)continue;
        if(unlock){if(tier!==4)cards.push(card(null,TIERS[tier].n+' machine','Research the equipment before ordering.',researchRequired(),s.d.name));continue;}
        if(tier===4&&t<3){cards.push(card(null,TIERS[tier].n+' machine','Install the Industrial machine at this station first.','<span class="lock">Industrial required</span>',s.d.name));continue;}
        cards.push(card('m:'+s.d.id+':'+tier,TIERS[tier].n+' machine',TIERS[tier].d,`<button data-a="buy" data-l="${l.i}" data-k="${s.k}" data-v="${tier}" ${G.money<c?'disabled':''}>Order · ${money(c)}</button>`,s.d.name));
      }
    }else{
      const installed=l.st.filter(unit=>unit?.k===s.k&&unit.data.tier);
      installed.forEach((unit,i)=>{
        const tier=unit.data.tier,lv=unit.data.lvl||0,slot=unit.slot??l.st.indexOf(unit);
        const fix=lv<MAX_LEVEL?`<button data-a="up" data-l="${l.i}" data-k="${slot}" ${G.money<price(upgradeCost(s.k,tier,lv))?'disabled':''}>Speed ${lv+2} · ${money(price(upgradeCost(s.k,tier,lv)))}</button>`:'';
        cards.push(card('m:'+s.d.id+':'+tier,TIERS[tier].n+' · Installed '+(i+1),`Speed ${lv+1}${unit.broken?' · Broken':''}`,owned()+fix,s.d.name,'','own'));
      });
      const industrial=machineCatalogueCounts(G,l.i,s.k,3), robotics=machineCatalogueCounts(G,l.i,s.k,4);
      for(let tier=1;tier<TIERS.length;tier++){
        const c=price(buyCost(s.k,tier)),block=machineSpaceBlock(s.k,tier),unlock=machineResearchRequirement(s.k,tier);
        if(block){if(tier===1&&s.k===2)cards.push(card(null,TIERS[tier].n+' machine',block,'<span class="lock">Space required</span>',s.d.name));continue;}
        if(unlock){if(tier!==4)cards.push(card(null,TIERS[tier].n+' machine','Research the equipment before ordering.',researchRequired(),s.d.name));continue;}
        if(tier===4&&!industrial.installed&&!industrial.unpacked&&!robotics.installed&&!robotics.unpacked){cards.push(card(null,TIERS[tier].n+' machine','Own an Industrial machine of this type first.','<span class="lock">Industrial required</span>',s.d.name));continue;}
        const counts=machineCatalogueCounts(G,l.i,s.k,tier);
        const note=`${counts.installed} installed · ${counts.unpacked} unpacked · ${counts.pending} on order`;
        cards.push(card('m:'+s.d.id+':'+tier,TIERS[tier].n+' machine',TIERS[tier].d,`<button data-a="buy" data-l="${l.i}" data-k="${s.k}" data-v="${tier}" title="Breaks about 1 in ${Math.round(1/TIERS[tier].brk)} potatoes" ${G.money<c?'disabled':''}>Order · ${money(c)}</button>`,s.d.name,note));
      }
    }
    h+=cards.length?shop(cards):'<p class="dim">No machines available for this station yet.</p>';
  }
  if(PLACE.opening)h+='<p class="dim">Load the slicer by hand. Other machines need a Workshop.</p>';
  return h;
}
function gridLogistics(){
  if(!gridGroupsOpen())return '';
  const belts=freeBelts(), arms=gridArms(), canArm=hasResearch('robotic_handling');
  return `<h3>Grid logistics</h3><p class="dim">Build straight stretches and corners on the floor. Load the IN end by hand. To program a robot arm, approach it and use the interaction prompt outside Build Mode.</p>
    ${canArm?'':'<p class="dim">Grid arms unlock with Robotic Handling at the Prototype Bench.</p>'}
    ${belts.length?'<h4>Free belts</h4>':''}${belts.map(b=>`<p>Belt ${b.id} · ${((b.path.length-1)*.25).toFixed(2)} m <button data-a="delGridBelt" data-v="${b.id}">Dismantle</button></p>`).join('')}
    ${arms.length?'<h4>Grid arms</h4>':''}${arms.map(r=>`<div class="mrow"><div><b>Grid arm ${r.id}</b><small>${r.pick&&r.drop?`Tile ${r.pick.join(', ')} → ${gridDropLabel(r.drop)}`:'Not programmed'}</small></div>
      ${r.sensor?`<label>Pick variety <select data-grid-filter="${r.id}"><option value="">All varieties</option>${Object.entries(VARIETIES).map(([v,d])=>`<option value="${v}" ${v===r.variety?'selected':''}>${d.n}</option>`).join('')}</select></label>`:hasResearch('variety_sorting')?`<button data-a="gridSensor" data-v="${r.id}">Install sorting sensor · ${money(price(TRANSFER_ARMS.sensorPrice))}</button>`:''}
      <button data-a="delGridArm" data-v="${r.id}">Store</button></div>`).join('')}
    ${storedArms(false)||storedArms(true)?'<h4>Robot arms in storage</h4>':''}${[false,true].filter(storedArms).map(sensor=>`<div class="mrow"><div><b>${storedArms(sensor)} × robot arm${sensor?' with sorting sensor':''}</b><small>Placed near the office. Move and program it afterwards.</small></div>
      <button data-a="placeArm" data-v="${sensor?1:0}" ${canArm?'':'disabled'}>Place</button></div>`).join('')}`;
}

// Factory: se och sköta fabriken. Köp sker under Ordering.
function tabFactory() {
  let h = intro('Your lines, machines and premises. Buy new equipment under Ordering.');
  const recovery=G.retiredBeltCargo?.length||0;
  if(recovery)h+=`<h3>Recovered conveyor cargo</h3><p class="dim">${recovery} item${recovery===1?'':'s'} saved from old fixed conveyors.</p><button data-a="recoverLegacyBeltItem">Recover next item</button>`;
  h += '<p class="dim">Hold B or press D-pad ↑ to enter Build Mode. Aim at an object and use Q or A / ✕ to move it. Collect unpacked conveyor tiles from the office crate.</p>' + ordinaryMachineStock() + gridLogistics() + bulkFactoryInfo();
  for (const l of lines) {
    if (!l) continue;
    const gl = G.lines[l.i];
    h += `<h3>Line ${l.i + 1}</h3><p class="dim">${hasBelt(l) ? 'Conveyor belt' : 'No belt, you carry by hand'} · ${gl.packer ? 'carton packer' : 'packing by hand'} · makes ${lineRecipe(l.i).n}</p><table class="fin parts">`;
    h += l.st.map((s) => {
      const t = s.data.tier, pend = s.k===6?pendingMachine(l.i,s.k):null, tl = s.data.tool, T = TOOLS[s.d.id];
      const m = t ? `${TIERS[t].n}, level ${s.data.lvl + 1}${s.broken ? ` · <span class="bad">broken ${PARTS[s.part].n.toLowerCase()}</span>` : ' · <span class="ok">running</span>'}` : 'Hand work';
      const tool = tl && T ? `<small class="${tl.w >= 0.8 ? 'bad' : 'dim'}">${toolDef(s).n} · ${Math.round(tl.w * 100)} % worn${t ? ' · stored while the machine runs' : ''}</small>` : '';
      const fix = tl && tl.w >= 0.05 ? `<button data-a="fixtool" data-l="${l.i}" data-k="${s.k}" ${G.money < toolFixCost(s) ? 'disabled' : ''}>New parts ${money(toolFixCost(s))}</button>` : '';
      return `<tr><td><b>${s.data.machineId?'Machine':(s.k+1)+'.'} ${s.d.name}</b> <span class="dim">${m}</span>${pend ? `<small class="ok">${TIERS[pend.tier].n} machine on its way · ${eta(pend)}</small>` : ''}${tool}</td><td>${fix}</td></tr>`;
    }).join('') + '</table>';
  }
  return h + `<h3>Premises</h3><p>${PLACE.name}: room for ${LINE_Z.length} line${LINE_Z.length > 1 ? 's' : ''} and ${PLACE.slots} storage units. Rent ${money(PLACE.rent)} per day.</p><p class="dim">Order a bigger place under Ordering.</p>`;
}

// Lokalen och nästa steg: skjul → verkstad → fabrikshall.
function premisesBox() {
  const nx = PREMISES[PLACE.next], idx = Object.keys(PREMISES);
  let h = `<h3>Premises</h3><p class="dim">Now: ${PLACE.name}, room for ${LINE_Z.length} line${LINE_Z.length > 1 ? 's' : ''} and ${PLACE.slots} storage units. Rent ${money(PLACE.rent)} a day.</p>`;
  if (!nx) return h + '<p class="dim">This is the biggest factory you can have for now.</p>';
  if (G.premises === SHED_EXPANSION.from) {
    const c = price(nx.price), block = extensionBlock();
    const action = block
      ? researchRequired()
      : `<button data-a="move" ${G.money < c ? 'disabled' : ''}>Extend shed · ${money(c)}</button>`;
    return h + shop([card('prem:1', 'Extend the shed', nx.d1, action, 'In-place expansion', block)]);
  }
  const c = price(nx.price);
  return h + shop([card('prem:' + idx.indexOf(PLACE.next), nx.name, `${nx.d1} Your machines, lines and finished bags come with you. Other goods in production turn back into potatoes.`, `<button data-a="move" ${G.money < c ? 'disabled' : ''}>🛒 Move · ${money(c)}</button>`, 'Bigger')]);
}

// Recept: vad linjerna tillverkar, receptbutik och testkök.
const recipeLine = (r) => `${VARIETIES[r.variety].n} · ${CUTS[r.cut].n.toLowerCase()} cut · ${FRIES[r.fry].n.toLowerCase()} · ${FLAVORS[r.flavor].n} · ${BAGS[r.bag].n.toLowerCase()}`;
const topPrice = (r) => money(bagPrice(1, recipeMult(r) * QUALITY.priceHi * rawSellMult(r))); // högsta kvalitet (Next 19), dagens råvaruindex (Next 22)

// Next 19: vad kvaliteten består av på varje linje, och vad som höjer den.
function estimateQ(li) {
  const st = G.lines[li].st, r = lineRecipe(li);
  let q = potatoQ(r.variety);
  for (let k = 0; k < 6; k++) q *= st[k].tier ? TIERS[st[k].tier].q : 0.97;
  return st[3].tier ? q * oilQ(st[3].oil || 0) : q; // för hand krymper gammal olja det gröna fältet i stället
}
function qualitySection() {
  const w = QUALITY.w, NAMES = { proc: ['Handling', 'potato quality, frying, oil'], equip: ['Machines', 'better machines on the line'], craft: ['Skills', 'your levels in the factory skills'], recipe: ['Recipe', 'finer potatoes, cuts and frying'] };
  let h = `<h3>Quality</h3><p class="dim">Every bag gets a quality from 1 to 100 %, one grade for every 10 %. Higher grades sell for more (${Math.round(QUALITY.priceLo * 100)}–${Math.round(QUALITY.priceHi * 100)} % of the base price) and finer buyers want them.</p>`;
  for (const l of lines) if (l) {
    const r = lineRecipe(l.i), q = estimateQ(l.i), p = qualityParts(l.i, r, q), pct = qualityPct(l.i, r, q);
    h += `<p><b>Line ${l.i + 1}:</b> about ${pct} % · grade ${gradeOf(pct)} <span class="grade">${gradeBar(gradeOf(pct))}</span></p><table class="fin">` +
      Object.keys(NAMES).map((k) => `<tr><td>${NAMES[k][0]} <small class="dim">${NAMES[k][1]}</small></td><td>${Math.round(p[k] * w[k] * 100)} of ${Math.round(w[k] * 100)}</td></tr>`).join('') + '</table>';
  }
  return h;
}

function tabProd() {
  // Otto 2026-12-14: man ställer in delarna själv och upptäcker recepten. Smaken kommer från kryddtrumman.
  let h = intro('Set up what each line makes. Try new combinations to discover new recipes. New parts come from Research.') +
    '<h3>What each line makes</h3><p class="dim">The flavour comes from what is in the seasoning drum. An empty drum gives unsalted chips: they still sell, just for less. Thin, crinkle, kettle and maxi take longer at their station but sell for more.</p>';
  const kp = knownParts();
  const NAMES = { variety: 'Potato', cut: 'Cut', fry: 'Frying', flavor: 'Seasoning', bag: 'Bag' };
  const LBL = { variety: (v) => VARIETIES[v].n, cut: (v) => CUTS[v].n, fry: (v) => FRIES[v].n, flavor: (v) => FLAVORS[v].n, bag: (v) => BAGS[v].n };
  for (const l of lines) if (l) {
    const pr = productOf(l.i);
    h += productSeg(l);
    if (pr !== 'chips') { // Next 26: pommes frites och vodka har inga receptdelar
      const r = PRODUCT_RECIPES[pr], P = PRODUCTS[pr];
      h += `<h4>Line ${l.i + 1}: ${P.n} <span class="dim">(up to ${topPrice(r)} a ${P.unit})</span></h4><p class="dim">${P.d} ${P.buyer} want about <b>${fmt(demandOf(r.id))} ${P.units} a day</b>. Stations: ${l.st.map((s) => s.d.name).join(' → ')}.</p>`;
      continue;
    }
    const cur = lineRecipe(l.i), plan = planOf(l.i), tubs = l.st[4].data.tubs || [], sel = l.st[4].data.sel || 0;
    h += `<h4>Line ${l.i + 1}: ${cur.n} ${owns(cur.id) ? `<span class="dim">(up to ${topPrice(cur)} a bag)</span>` : '<span class="ok">new, make a bag to discover it</span>'}</h4><p class="dim">People want about <b>${fmt(demandOf(cur.id))} bags a day</b> of this. Finer recipes pay more per bag but sell fewer.${matchPairs(cur).map((x) => ` <span class="${x.x > 1 ? 'ok' : 'bad'}">${x.n}.</span>`).join('')}</p>`;
    h += `<p class="dim">Spice tubs at the seasoning station (the chosen one seasons the chips): ${tubs.map((x, i) => `${i === sel ? '<b>' : ''}${i + 1}: ${x.n > 0 ? `${FLAVORS[x.f].n} ${x.n}/${CONSUME.hopper}` : 'empty'}${i === sel ? '</b>' : ''}`).join(' · ')}</p>`;
    h += `<div class="seg"><span class="dim">Cut:</span> <b>${CUTS[plan.cut].n}</b> <small class="dim">(set it at the slicer, station 3: step with 1 and 2 there, or F)</small></div>`;
    h += `<div class="seg"><span class="dim">Frying:</span> <b>${FRIES[plan.fry].n}</b> <small class="dim">(set it at the fryer, station 4: step with 1 and 2 there, or F)</small></div>`;
    for (const k of ['variety', 'flavor', 'bag']) {
      const list = k === 'flavor' ? kp.flavor.concat([UNSALTED]) : kp[k];
      h += `<div class="seg"><span class="dim">${NAMES[k]}:</span>` + list.map((v) => `<button data-a="plan" data-l="${l.i}" data-k="${k}" data-t="${v}" class="${plan[k] === v ? 'on' : ''}">${LBL[k](v)}${k === 'flavor' && !FLAVORS[v].none ? ` <small>(${spiceOf(v)})</small>` : ''}</button>`).join('') + '</div>';
    }
    const m = G.lines[l.i].crateMode;
    h += `<div class="seg"><span class="dim">The sales counter:</span><button data-a="cmode" data-l="${l.i}" data-t="shop" class="${m === 'shop' ? 'on' : ''}">Sell over the counter</button><button data-a="cmode" data-l="${l.i}" data-t="pack" class="${m === 'pack' ? 'on' : ''}">Keep for cartons</button></div>`;
  }
  const found = ownedRecipes();
  if (found.length > 1) h += '<h4>Your recipes</h4><p class="dim">Set line 1 up for one you already know:</p><div class="seg">' + found.map((r) => `<button data-a="recipe" data-l="0" data-t="${r.id}" class="${lineRecipe(0).id === r.id ? 'on' : ''}">${r.n}</button>`).join('') + '</div>';
  h += '<p class="dim">Sell bags: customers queue at the sales counter and buy bags themselves, better quality brings more of them. Keep for cartons: the shop closes on that line so the carton packer can use the shelf. By hand you put bags straight into a carton at the packing table with Q, whichever you choose.</p>';
  h += productsSection();
  h += qualitySection();
  return h + recipesSection(); // Next 29: receptboken ligger här, inte under Skills
}
// Next 26: vad linjen gör (chips, pommes frites, vodka). Låsta produkter visar vad som saknas.
function productSeg(l) {
  return `<div class="seg"><span class="dim">Line ${l.i + 1} makes:</span>` + Object.entries(PRODUCTS).filter(([id])=>productVisible(id)).map(([id, P]) => {
    const on = productOf(l.i) === id, block = productBlock(id);
    return `<button data-a="product" data-l="${l.i}" data-t="${id}" class="${on ? 'on' : ''}" ${block && !on ? 'disabled' : ''} title="${block || P.d}">${P.n}${block && !on ? ' 🔒' : ''}</button>`;
  }).join('') + (lineBusy(l) ? ' <small class="dim">(empty the line to switch)</small>' : '') + '</div>';
}
function productsSection() {
  let h = '<h3>Products</h3><p class="dim">A potato can become more than chips. Each product has its own steps, its own buyers and its own market. Switch a line above when it is empty. The stations stay where they are, they just do a different job.</p><table class="fin parts">';
  for (const [id, P] of Object.entries(PRODUCTS)) {
    if (id === 'chips'||!productVisible(id)) continue;
    const node = researchById(P.node), rnd = hasEff(P.node), lic = hasLicense(id), c = P.license ? price(P.license) : 0;
    const st = !rnd ? `<small class="lock">${research().seen.includes(node.id) || research().active ? `Research “${node.n}” first (office computer, Research)` : 'Nobody here knows how yet. Maybe one day…'}</small>`
      : !lic ? `<button data-a="license" data-t="${id}" ${G.money < c ? 'disabled' : ''}>Buy a distilling licence · ${money(c)}</button>` : '<span class="ok">✓ Ready to make</span>';
    h += `<tr><td><b>${P.n}</b><small class="dim">${P.d} Sold to ${P.buyer.toLowerCase()}, about ${fmt(demandOf(id))} ${P.units} a day, up to ${topPrice(PRODUCT_RECIPES[id])} a ${P.unit}.${P.ferment ? ` Ferments ${P.ferment} days, ${P.tank} buckets per tank.` : ''}</small></td><td>${st}</td></tr>`;
  }
  return h + '</table>';
}
function recipesSection() {
  // Otto 2026-12-14: receptboken. Upptäckta recept syns, de namngivna man inte hittat än visas som ???.
  const found = ownedRecipes();
  let h = `<h3>Recipe book (${found.length} discovered)</h3><p class="dim">Every combination of potato, cut, frying, seasoning and bag is a recipe. Set a line up under Production and make a bag to discover it. Sell one bag to see its demand under Sales.</p><table class="fin parts">` +
    found.map((r) => `<tr><td><b>${r.n}</b><small class="dim">${recipeLine(r)}</small></td><td>about ${fmt(demandOf(r.id))} bags a day · up to ${topPrice(r)}${matchPairs(r).map((x) => ` <small class="${x.x > 1 ? 'ok' : 'bad'}">${x.n}</small>`).join('')}${soldOf(r.id) ? '' : ' <span class="dim">· not sold yet</span>'}</td></tr>`).join('') + '</table>';
  // Otto: en tydlig tabell över vad folk vill ha. Finare delar ger mer betalt men färre köpare.
  const pctD = (x) => `${Math.round(x * 100)} %`, pctV = (v) => (v > 1 ? `+${Math.round((v - 1) * 100)} %` : v < 1 ? `${Math.round((v - 1) * 100)} %` : '±0');
  const row = (n, d, v) => `<tr><td>${n}</td><td>${pctD(d)} of buyers</td><td>${pctV(v)} price</td></tr>`;
  h += `<h4>What people want</h4><p class="dim">A plain salted bag sells to everyone, about ${fmt(MARKET.demand)} bags a day. Each finer part pays more per bag but fewer people buy it. Famous recipes get ${Math.round((DEMAND.famous - 1) * 100)} % more buyers because people know them, and some parts go especially well (or badly) together.</p><table class="fin">` +
    FLAVORS.map((f, i) => row(f.n, DEMAND.flavor[i], f.v)).join('') +
    Object.entries(CUTS).filter(([k]) => k !== 'regular').map(([k, c]) => row(`${c.n} cut`, DEMAND.cut[k], c.v)).join('') +
    Object.entries(FRIES).filter(([k]) => k !== 'regular').map(([k, c]) => row(c.n, DEMAND.fry[k], c.v)).join('') +
    Object.entries(VARIETIES).filter(([k]) => k !== 'russet').map(([k, c]) => row(c.n, DEMAND.variety[k], c.v)).join('') +
    Object.entries(BAGS).filter(([k]) => k !== 'regular').map(([k, c]) => row(c.n, DEMAND.bag[k], c.v)).join('') + '</table>';
  const hidden = RECIPES.filter((r) => !owns(r.id));
  if (hidden.length) h += '<h4>Famous recipes still to find</h4><table class="fin parts">' + hidden.map((r) => `<tr><td><b>???</b><small class="dim">Something with ${FLAVORS[r.flavor].n.toLowerCase()}${r.bag === 'maxi' ? ' in a big bag' : ''}</small></td><td class="dim">${['variety', 'cut', 'fry', 'flavor', 'bag'].every((k) => partOpen(k, r[k])) ? 'You have all the parts' : 'Needs more parts from Research'}</td></tr>`).join('') + '</table>';
  return h;
}

// Grossister: kartonger, erbjudanden och ordrar.
// Tid kvar till slutet av leveransdagen.
const dueLeft = (d) => d.due * DAY_LENGTH - G.time;
const timeLeft = (t) => { t = Math.max(0, Math.ceil(t)); return t >= 60 ? `${Math.floor(t / 60)} min` : `${t} s`; };
let checkedOffer=null, draftCounter=null;
function offersCard(o) {
  const inspected=checkedOffer===o.id && sk('order_check') ? offerStockCheck(o):null;
  const terms=sk('counteroffer')?counterTerms(o):null;
  const info=inspected? `<small class="dim">Stock check: ${inspected.ready} of ${o.n} ready after existing orders · ${inspected.missing ? `${inspected.missing} more needed` : 'enough to deliver'} · ${timeLeft(dueLeft(o))} to deliver</small>`:'';
  const counter=terms?(draftCounter===o.id
    ? `<small class="dim">Proposed: day ${terms.due} · ${money(terms.ppc)} per carton</small><button data-a="confirmcounter" data-t="${o.id}">Send counteroffer</button> <button data-a="draftcounter" data-t="${o.id}">Cancel</button>`
    : `<button data-a="draftcounter" data-t="${o.id}">Counteroffer</button>`):'';
  return `<tr><td><b>${o.buyer}</b> wants ${o.n} carton${o.n>1?'s':''} of ${bagHTML(recipeById(o.rid).n)}<small class="dim">Grade ${o.minG||1}+ · ${money(o.ppc)} base per carton · deliver by day ${o.due}${o.countered?' · Revised offer':''}</small>${info}</td>`+
    `<td><button data-a="accept" data-t="${o.id}" ${G.deals.length>=WHOLESALE.maxAccepted?'disabled':''}>Accept</button> ${sk('order_check')?`<button data-a="checkoffer" data-t="${o.id}">${inspected?'Hide check':'Check stock'}</button> `:''}${counter}</td></tr>`;
}
function ordersSection() {
  const open = wholesaleOpen(), unlocked = G.shopBagsSold >= WHOLESALE.shopBags;
  const n = Math.min(G.shopBagsSold, WHOLESALE.shopBags);
  const started = research().active?.id === 'wholesaleorders';
  let h = open ? `<h3>Reputation ${G.rep} / 100</h3><div class="pb"><i style="width:${G.rep}%"></i></div><p class="dim">Deliver orders on time to earn ${WHOLESALE.repWin} reputation and open up new buyers. A missed delivery costs ${WHOLESALE.repLoss} reputation.</p>`
    : `<h3>Wholesale Orders locked</h3><p class="dim">Sell ${WHOLESALE.shopBags} bags over your own shop counter, then complete Wholesale Orders in Research → Selling. Sales count across days.</p>
         <p>${n} / ${WHOLESALE.shopBags} bags sold in your shop</p><div class="pb"><i style="width:${n / WHOLESALE.shopBags * 100}%"></i></div>
         ${unlocked ? `<p><button data-a="orderresearch">${started ? 'View research progress' : 'Go to research'}</button></p>` : ''}`;
  if (!open && !G.deals.length) return h;
  h += '<h3>Cartons in storage</h3>' + (cartonTotal()
    ? '<table class="fin">' + Object.entries(G.cartons).map(([rid, c]) => `<tr><td>${recipeById(rid).n}</td><td>${c.n} <span class="dim">(${Object.entries(c.gs || {}).sort((a, b) => b[0] - a[0]).map(([g, n]) => `${n} × grade ${g}`).join(', ')})</span></td></tr>`).join('') + '</table>'
    : `<p class="dim">No cartons yet. Carry finished bags to the packing table next to the sales counter and press Q to put them straight in a carton. A carton holds ${CARTON.size} bags of the same recipe; hold E to close and tape it.</p>`);
  // Otto 2026-12-15: kartonger utan order kan säljas till bensinmackar och restauranger, billigare än en order.
  if (open && cartonTotal()) {
    const left = looseLeft();
    h += `<h3>Sell surplus cartons</h3><p class="dim">Local outlets buy surplus cartons at a lower price. These sales do not earn order reputation. They take ${LOOSE_CARTON.perDay} cartons a day (${left} left today). Your worst cartons go first.</p><table class="fin parts">` +
      Object.entries(G.cartons).filter(([, c]) => c.n).map(([rid, c]) => `<tr><td><b>${recipeById(rid).n}</b><small class="dim">${c.n} in storage · about ${money(loosePrice(rid))} per carton</small></td>` +
        `<td><button data-a="sellloose" data-t="${rid}" data-n="1" ${left ? '' : 'disabled'}>Sell 1</button> <button data-a="sellloose" data-t="${rid}" data-n="${Math.min(c.n, left)}" ${left > 1 && c.n > 1 ? '' : 'disabled'}>Sell ${Math.max(2, Math.min(c.n, left))}</button></td></tr>`).join('') + '</table>';
  }
  // Otto: ordrarna ska vara tydliga så man inte missar. Varje order är ett kort med X av Y och tid kvar.
  h += `<h3>Your orders (${G.deals.length} of ${WHOLESALE.maxAccepted})</h3>` + (G.deals.length ? G.deals.slice().sort((a, b) => a.due - b.due).map((d) => {
    const minG = d.minG || 1, have = Math.min(cartonsOf(d.rid, minG), d.n), left = dueLeft(d), ready = have >= d.n && left > 0, warn = !ready && left < DAY_LENGTH / 3;
    return `<div class="order${ready ? ' ready' : warn ? ' warn' : ''}"><div><b>${d.buyer}</b> · ${d.n} carton${d.n > 1 ? 's' : ''} of ${recipeById(d.rid).n}` +
      `<small>${ready ? 'Ready to deliver!' : `You have <b>${have} of ${d.n}</b> eligible cartons`} · grade ${minG}+ · ${warn ? '⚠ ' : ''}${timeLeft(left)} left (end of day ${d.due}) · ${money(d.ppc)} base per carton</small>` +
      `<div class="pb"><i style="width:${Math.round((have / d.n) * 100)}%"></i></div></div>` +
      `<button data-a="deliverdeal" data-t="${d.id}" class="${ready ? 'go' : ''}" ${ready ? '' : 'disabled'}>Deliver</button></div>`;
  }).join('') : '<p class="dim">No accepted orders. Accept an offer below.</p>');
  if (!open) return h; // accepterade ordrar går att leverera även i äldre sparningar
  h += '<h3>Offers</h3>' + (G.offers.length ? '<table class="fin parts">' + G.offers.map(offersCard).join('') + '</table>' : '<p class="dim">No offers right now. New ones arrive every few minutes.</p>');
  return h + '<p class="dim">Carry 12 bags of one recipe to the packing table next to the sales counter and put them straight in a carton with <b>Q</b>, then hold <b>E</b> to close and tape it.</p>';
}

// ---------- Supply chain (Next 9) ----------
let scVar = 'russet', scSup = 'local', scSize = CONTRACT.sizes[1], ruleBelow = 50, rulePack = 1;
const pctTxt = (f) => (f === 1 ? 'normal' : f < 1 ? `${Math.round((1 - f) * 100)} % cheaper` : `${Math.round((f - 1) * 100)} % dearer`);
const days = (d) => (d === Infinity ? '–' : d >= 10 ? '10+ days' : `${d.toFixed(1)} days`);
// Potatisfältet (Next 8): köp, utbyggnad, maskiner och sättpotatis.
function farmBuy() {
  const f = G.field;
  if (!f) return shop([card('field', 'Potato field', `Grow your own outside the front door. ${FARM.plots} plots and ${FARM.seedPack} seed potatoes included. Each seed gives ${FARM.yield} potatoes after ${Math.round(FARM.grow / 60)} minutes.`, `<button data-a="field" ${G.money < price(FARM.price) ? 'disabled' : ''}>🛒 ${money(price(FARM.price))}</button>`)]);
  const cards = [];
  if (f.plots.length < FARM.plots + FARM.expandPlots) cards.push(card('fexpand', 'Bigger field', `${FARM.expandPlots} more plots`, `<button data-a="fexpand" ${G.money < price(FARM.expandPrice) ? 'disabled' : ''}>🛒 ${money(price(FARM.expandPrice))}</button>`));
  if (PLACE.shopDivider) {
    const land = price(FARM_SITE.landPrice), shed = price(FARM_SITE.shedPrice);
    cards.push(card('farmLand', 'Grass extension', 'Add fenced grass to the left of the field. No additional growing plots.', f.land ? owned() :
      !hasResearch(FARM_SITE.landResearch) ? researchRequired() :
      `<button data-a="fland" ${G.money < land ? 'disabled' : ''}>Buy land · ${money(land)}</button>`, 'Farming', '', f.land ? 'own' : ''));
    cards.push(card('farmShelter', 'Field shed', 'A small, empty shelter on the new grass. No storage or production upgrades.', f.shelter ? owned() :
      !f.land ? '<span class="lock">Requires grass extension</span>' :
      !hasResearch(FARM_SITE.shedResearch) ? researchRequired() :
        `<button data-a="fshelter" ${G.money < shed ? 'disabled' : ''}>Build shed · ${money(shed)}</button>`, 'Farming', '', f.shelter ? 'own' : ''));
  }
  for(const [m,g] of Object.entries(FARM_GEAR)){
    const c=price(g.price),icon=m==='planter'||m==='harvester'?m:'field',pending=G.orders.find(o=>o.kind==='farmGear'&&o.m===m);
    cards.push(card(icon,g.n,g.d,f[m]?owned():pending?`<span class="lock">${eta(pending)}</span>`:!hasResearch(g.research)?researchRequired():
      `<button data-a="fmach" data-t="${m}" ${G.money<c?'disabled':''}>Order · ${money(c)}</button>`,'Farming','',f[m]?'own':''));
  }
  return cards.length ? shop(cards) : '<p class="dim">You have everything for the farm.</p>';
}
function seedBuy() {
  if (!G.field) return '';
  return '<h3>Seed potatoes</h3>' + shop(usefulVarieties().map((v) => card('seeds', `${FARM.seedPack} ${VARIETIES[v].n} seeds`, 'For your field', `<button data-a="seeds" data-t="${v}" ${G.money < seedCost(v) ? 'disabled' : ''}>🛒 ${money(seedCost(v))}</button>`, '', `${seedsOf(v)} in storage`)));
}
function tabFarm() {
  const f = G.field;
  let h = intro('Grow your own potatoes outside the front door. Buy the field, seeds and machines under Ordering.');
  if (!f) return h + '<p class="dim">You have no field yet. Buy one under Ordering → Equipment.</p>';
  const ready = f.plots.filter((d) => d.v && growth(d) >= 1).length, grow = f.plots.filter((d) => d.v && growth(d) < 1).length;
  const s = seasonOf();
  h += `<table class="fin"><tr><td>Plots</td><td>${f.plots.length} · ${grow} growing · ${ready} ready · ${f.plots.length - grow - ready} empty</td></tr><tr><td>Grown so far</td><td>${G.grown || 0} potatoes</td></tr><tr><td>Season</td><td>${s.n}${s.plant ? '' : ' · <span class="bad">nothing grows now</span>'}</td></tr>` +
    `<tr><td>Machines</td><td>${[f.irrigation&&'irrigation', f.planter && 'planter', f.harvester && (f.droneJob?'Harvest Drone · harvesting':'Harvest Drone · standing by')].filter(Boolean).join(', ') || 'none, you plant and harvest by hand'}</td></tr></table>`;
  h += '<h3>What to plant</h3><table class="fin parts">' + usefulVarieties().map((v) =>
    `<tr><td><b>${VARIETIES[v].n}</b><small class="dim">${seedsOf(v)} seed potatoes in storage</small></td><td>${f.v === v ? '<span class="ok">Planting this</span>' : `<button data-a="fvar" data-t="${v}">Plant this</button>`}</td></tr>`).join('') + '</table>';
  return h;
}

// Next 18: säsong, väder och prognos.
const pctDiff = (f) => (Math.abs(f - 1) < 0.005 ? 'normal' : f > 1 ? `+${Math.round((f - 1) * 100)} %` : `−${Math.round((1 - f) * 100)} %`);
function seasonLine() {
  const f = forecastDays(1)[0];
  return `${f.s.n}, year ${yearOf()} · ${f.w.n} · potatoes ${pctDiff(potatoSeason(f.d))} · demand ${pctDiff(demandSeason(f.d))}`;
}
function seasonSection() {
  const s = seasonOf();
  let h = `<h3>${s.n}, year ${yearOf()}</h3><p class="dim">Each season lasts ${SEASON.days} days. Potatoes are cheapest after the autumn harvest and dearest in spring. People buy the most chips in summer and at weekends. ${s.plant ? 'Rain and sun make the field grow faster, heat and frost slow it down.' : 'The ground is frozen, so nothing can be planted until spring.'}${badHarvest() ? ' <span class="bad">Poor harvest this year: potatoes cost more.</span>' : ''}</p>`;
  h += '<table class="fin"><tr><td><b>Forecast</b></td><td><span class="dim">potato price · chip demand · field growth</span></td></tr>' + forecastDays(4).map((f, i) =>
    `<tr><td>${i ? `Day ${f.d}` : 'Today'} · ${f.s.n} · ${f.w.n}${f.weekend ? ' · weekend' : ''}</td><td>${pctDiff(potatoSeason(f.d))} · ${pctDiff(demandSeason(f.d))} · ${f.s.plant ? pctDiff(f.s.grow * f.w.grow) : 'frozen'}</td></tr>`).join('') + '</table>';
  return h;
}

function tabSupply() {
  const lv = G.office, cur = OFFICE_LEVELS[lv], nx = OFFICE_LEVELS[lv + 1], vs = usefulVarieties();
  if (!vs.includes(scVar)) scVar = 'russet';
  let h = intro('Keep potatoes coming in. Pick a supplier, sign daily deliveries or let a clerk buy for you.') + `<h3>Office: ${cur.n}</h3><p class="dim">${cur.d}${nx ? ` Upgrade to a ${nx.n.toLowerCase()} under Ordering → Equipment.` : ''}</p>` + seasonSection();
  h += '<h3>Suppliers</h3><p class="dim">Your orders and the clerk\'s orders go to the selected supplier. Better potatoes give better bags.</p><table class="fin parts">' +
    Object.entries(SUPPLIERS).map(([id, p]) => `<tr><td><b>${p.n}</b><small class="dim">${p.d} Price ${pctTxt(p.price)} · quality ${Math.round(p.q * 100)} % · delivery ${p.eta} s</small></td>` +
      `<td>${G.supplier === id ? '<span class="ok">Selected</span>' : supplierOpen(id) ? `<button data-a="sup" data-t="${id}">Use</button>` : `<small class="lock">Needs ${fmt(p.need.sold)} bags sold (${fmt(Math.min(G.sold, p.need.sold))}) and reputation ${p.need.rep} (${G.rep})</small>`}</td></tr>`).join('') + '</table>';
  const segVar = (a) => vs.length > 1 ? `<div class="seg">${vs.map((v) => `<button data-a="${a}" data-t="${v}" class="${scVar === v ? 'on' : ''}">${VARIETIES[v].n}</button>`).join('')}</div>` : '';
  if (lv < 1) return h + `<h3>Forecast and contracts</h3><p class="dim">Upgrade to a ${OFFICE_LEVELS[1].n.toLowerCase()} to see forecasts and sign supplier contracts (Ordering → Equipment).</p>`;
  const f = forecast();
  h += `<h3>Forecast</h3><table class="fin"><tr><td>Potatoes used per day</td><td>about ${f.perDay}</td></tr>` +
    `<tr><td>Arriving every morning by contract</td><td>${f.daily}</td></tr>` +
    `<tr><td>Storage and deliveries last</td><td class="${f.daysLeft < 1 ? 'neg' : ''}">${days(f.daysLeft)}</td></tr>` +
    (f.past.length ? `<tr><td class="dim">Earlier days</td><td class="dim">${f.past.join(', ')}</td></tr>` : '') + '</table>' +
    '<table class="fin">' + vs.map((v) => `<tr><td class="dim">· ${VARIETIES[v].n}</td><td>${potStock(v)} in storage, ${incomingOf(v)} on the way · quality ${Math.round(potatoQ(v) * 100)} %</td></tr>`).join('') + '</table>';
  h += `<h3>Contracts</h3><p class="dim">A contract delivers potatoes every morning at ${Math.round(CONTRACT.discount * 100)} % off. You pay when the truck is sent. Cancel any time.</p>`;
  if (G.contracts.length) h += '<table class="fin parts">' + G.contracts.map((c, i) => `<tr><td><b>${c.n} ${VARIETIES[c.v].n}</b> a day<small class="dim">${SUPPLIERS[c.sup].n} · ${money(contractCost(c))} a delivery</small></td><td><button data-a="cancelc" data-v="${i}">Cancel</button></td></tr>`).join('') + '</table>';
  if (G.contracts.length < CONTRACT.max) {
    const c = { sup: scSup, v: scVar, n: scSize };
    h += '<p>New contract:</p>' + segVar('scvar') +
      `<div class="seg">${Object.entries(SUPPLIERS).filter(([id]) => supplierOpen(id)).map(([id, p]) => `<button data-a="scsup" data-t="${id}" class="${scSup === id ? 'on' : ''}">${p.n}</button>`).join('')}</div>` +
      `<div class="seg">${CONTRACT.sizes.map((n) => `<button data-a="scsize" data-v="${n}" class="${scSize === n ? 'on' : ''}">${n} a day</button>`).join('')}</div>` +
      `<button class="wide" data-a="sign">Sign: ${scSize} ${VARIETIES[scVar].n} a day for ${money(contractCost(c))} a delivery</button>`;
  }
  if (lv < 2) return h + `<h3>Automatic buying</h3><p class="dim">Hire a ${OFFICE_LEVELS[2].n.toLowerCase()} to buy potatoes automatically when storage runs low (Ordering → Equipment).</p>`;
  h += `<h3>Automatic buying</h3><p class="dim">The clerk checks storage every ${AUTO_BUY.every} seconds and orders from ${SUPPLIERS[G.supplier].n} when storage plus deliveries are below the limit.</p>`;
  if (G.rules.length) h += '<table class="fin parts">' + G.rules.map((r, i) => `<tr><td><b>Buy ${POTATO_PACKS[r.i].n} ${VARIETIES[r.v].n}</b> when below ${r.below}<small class="dim">${money(packCost(POTATO_PACKS[r.i].price, r.v, G.supplier))} an order</small></td><td><button data-a="delrule" data-v="${i}">Remove</button></td></tr>`).join('') + '</table>';
  else h += '<p class="dim">No rules yet.</p>';
  if (G.rules.length < AUTO_BUY.maxRules) h += '<p>New rule:</p>' + segVar('scvar') +
    `<div class="seg">${POTATO_PACKS.map((p, i) => `<button data-a="rpack" data-v="${i}" class="${rulePack === i ? 'on' : ''}">Buy ${p.n}</button>`).join('')}</div>` +
    `<p>when below <input id="ruleBelow" type="number" min="1" max="${storageCap()}" value="${ruleBelow}" style="width:5em"> potatoes</p>` +
    `<button class="wide" data-a="addrule">Add rule</button>`;
  return h;
}

// ---------- Export (Next 12) ----------
const secs = (t) => { t = Math.max(0, Math.ceil(t)); return t >= 60 ? `${Math.floor(t / 60)} min${t % 60 ? ` ${t % 60} s` : ''}` : `${t} s`; };
// Next 29: Skills (personliga, ett träd per färdighet) och Research (företagets projekt), se tree.js.
function tabRnd() {
  return intro('Get better by doing the work. Every five skill levels earn one player level and one skill point. Browse the skill maps with ◀ ▶, A and D or the arrow keys.') + skillsHTML();
}
function tabResearch() {
  return researchHTML();
}

// ---------- Next 16: marknaden ----------
const pct = (f) => `${Math.round(f * 100)} %`;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const priceClass = (f) => (f < 0.97 ? 'neg' : f > 1.03 ? 'ok' : '');
// Stapeldiagram: sålda påsar per dag mot efterfrågan (samma enhet, en axel).
function soldChart(rid, D, hist) {
  const days = hist.concat([{ d: gameDay(), n: soldToday(rid), today: true }]);
  const W = 520, H = 120, L = 46, B = 18, T = 8, top = Math.max(D * 1.25, ...days.map((x) => x.n)) || 1;
  const bw = (W - L - 8) / MARKET.history - 2, y = (v) => T + (H - T - B) * (1 - v / top), x0 = W - 8 - days.length * (bw + 2);
  let g = `<line x1="${L}" x2="${W - 4}" y1="${y(0)}" y2="${y(0)}" class="ax"/>` +
    `<text x="${L - 6}" y="${y(0) + 4}" class="tk" text-anchor="end">0</text><text x="${L - 6}" y="${y(top) + 4}" class="tk" text-anchor="end">${fmt(top)}</text>`;
  days.forEach((dd, i) => {
    const bx = x0 + i * (bw + 2), by = y(dd.n), h = Math.max(dd.n ? 1.5 : 0, y(0) - by);
    g += `<g class="hit"><rect x="${bx - 1}" y="${T}" width="${bw + 2}" height="${H - T - B}" fill="transparent"/>` +
      `<rect x="${bx}" y="${y(0) - h}" width="${bw}" height="${h}" rx="2" class="${dd.today ? 'bar now' : 'bar'}"/>` +
      `<text x="${bx + bw / 2}" y="${H - 4}" class="tk" text-anchor="middle">${dd.today ? 'today' : dd.d}</text>` +
      `<title>Day ${dd.d}${dd.today ? ' (so far)' : ''}: ${fmt(dd.n)} bags sold · demand ${fmt(D)} a day</title></g>`;
  });
  g += `<line x1="${L}" x2="${W - 4}" y1="${y(D)}" y2="${y(D)}" class="dem"><title>Demand: ${fmt(D)} bags a day</title></line>` +
    `<text x="${L + 4}" y="${y(D) - 4}" class="lb">Demand ${fmt(D)} a day</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bags sold per day compared with demand">${g}</svg>`;
}
// Linjediagram: priset man fick, i procent av grundpriset.
// Sista punkten är priset just nu, så linjen rör sig i realtid (Otto 2026-12-13).
function priceChart(past, now) {
  const hist = past.concat([{ d: gameDay(), f: now, now: true }]);
  if (hist.length < 2) return '';
  const W = 520, H = 70, L = 46, T = 8, B = 14, lo = MARKET.floor, hi = 1 + MARKET.noise + 0.02;
  const x = (i) => L + 6 + (i * (W - L - 18)) / (hist.length - 1), y = (f) => T + (H - T - B) * (1 - (Math.max(lo, Math.min(hi, f)) - lo) / (hi - lo));
  let g = `<line x1="${L}" x2="${W - 4}" y1="${y(1)}" y2="${y(1)}" class="ax"/><text x="${L - 6}" y="${y(1) + 4}" class="tk" text-anchor="end">100 %</text>` +
    `<text x="${L - 6}" y="${y(lo) + 4}" class="tk" text-anchor="end">${pct(lo)}</text>` +
    `<polyline points="${hist.map((p, i) => `${x(i)},${y(p.f)}`).join(' ')}" class="pl"/>`;
  hist.forEach((p, i) => { g += `<g class="hit"><circle cx="${x(i)}" cy="${y(p.f)}" r="9" fill="transparent"/><circle cx="${x(i)}" cy="${y(p.f)}" r="4" class="${p.now ? 'pt now' : 'pt'}"/><title>${p.now ? 'Now' : `Day ${p.d}`}: price ${pct(p.f)} of base</title></g>`; });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Price per day in percent of the base price">${g}</svg>`;
}
function tabMarket() {
  let h = `<h3>Market prices</h3><p class="dim">How much people want of each recipe. Sell more than that and the shops fill up their own stock, so the price drops. They sell it off over the next few days and the price comes back. Fancier recipes sell for more per bag but fewer people buy them.</p>`;
  const unsold = ownedRecipes().filter((r) => !soldOf(r.id));
  if (unsold.length) h += `<p class="intro">Sell a bag to see the demand for: <b>${unsold.map((r) => r.n).join(', ')}</b></p>`;
  for (const r of ownedRecipes().concat(Object.values(PRODUCT_RECIPES)).filter((x) => soldOf(x.id))) { // Next 26: pommes frites och vodka har egen marknad
    const D = demandOf(r.id), f = marketMult(r.id), hist = historyOf(r.id), stk = stockKey(r.id), base = bagPrice(1, recipeMult(r) * QUALITY.priceHi * rawSellMult(r));
    h += `<h4>${r.n}</h4><table class="fin"><tr><td>Price now <small class="dim">top-quality bag, before sales bonuses</small></td><td><span class="${priceClass(f)}">${pct(f)}</span> · ${money(Math.round(base * f))} a bag</td></tr>` +
      `<tr><td>Demand</td><td>${fmt(D)} bags a day</td></tr><tr><td>You sell <small class="dim">rolling rate</small></td><td>${fmt(rateOf(r.id))} a day · ${fmt(soldToday(r.id))} today</td></tr>` +
      `<tr><td>On the shops' shelves <small class="dim">your bags they still have to sell</small></td><td>${fmt(Math.round(stk))}${stk > D * MARKET.shelf ? ` · <span class="bad">too many, price is down</span>` : ''}${stk >= 1 ? ` · gone in ${clearDays(r.id).toFixed(1)} days` : ''}</td></tr></table>` +
      soldChart(r.id, D, hist) + priceChart(hist, f);
  }
  const used = Object.entries(EXPORT.markets).filter(([, mk]) => mk.likes.some((rid) => owns(rid)));
  if (G.export && used.length) {
    h += `<h3>Export markets</h3><p class="dim">Each country has its own demand, ${Math.round(MARKET.exportShare * 100)} % of the home market's.</p><table class="fin">`;
    for (const [m, mk] of used) for (const rid of mk.likes.filter((x) => owns(x))) {
      const fm = marketMult(rid, m);
      h += `<tr><td>${mk.n} · ${recipeById(rid).n} <small class="dim">demand ${fmt(demandOf(rid, m))} bags a day</small></td><td class="${priceClass(fm)}">${pct(fm)}</td></tr>`;
    }
    h += '</table>';
  }
  return h;
}

// Samma påstryck som på chipspåsen i 3D. Dela bilddata mellan omritningar.
const bagPrints = new WeakMap();
function bagPrint(recipe) {
  const { image } = bagMat(recipe)[0].map;
  if (!bagPrints.has(image)) bagPrints.set(image, image.toDataURL('image/png'));
  return bagPrints.get(image);
}

// Kassan och externa kartongordrar visas var för sig.
function tabShopSales() {
  const { n, cash, recipes } = G.shopSales;
  const waiting = lines.reduce((acc, l) => acc + (l ? customersWaiting(l) : 0), 0);
  const stock = Object.create(null);
  for (const line of lines.filter(Boolean)) for (const bag of line.crate || []) {
    if (G.lines[line.i].crateMode !== 'pack') stock[bag.rid] = (stock[bag.rid] || 0) + 1;
  }
  const total = Object.values(stock).reduce((a,b) => a+b, 0);
  const packArt = (rid) => {
    const r = recipeById(rid);
    return !r.product || r.product === 'chips' ? `<img alt="" src="${bagPrint(r)}">` : '';
  };
  const display = Object.keys(stock).slice(0,3);
  const hero = (display.length ? display : ['classic']).map(packArt).join('') || art('carton');
  const list = (entries, unit) => entries.map(([rid, count]) => `<div class="pcSold">${packArt(rid)}<b>${recipeById(rid).n}</b><span>${fmt(count)} ${unit}</span></div>`).join('');
  return `<div class="pcSplit"><section class="pcWell pcShopHero"><h3>Shop counter</h3><div class="pcBagFan">${hero}</div><b>${total ? 'Ready for customers' : 'Shelf empty'}</b><p>${countTag(`${total} ready`)}</p><p class="dim">Stock the chips shelf and ring up each customer at the register.</p></section>
    <section class="pcWell"><h3>On the shelf</h3>${total ? list(Object.entries(stock),'in stock') : '<p class="dim">No bags stocked for the shop.</p>'}
    <h3>Today’s sales</h3><p class="pcLine"><b>Shop revenue</b>${countTag(money(cash))}</p><p class="pcLine"><b>Bags sold</b>${countTag(fmt(n))}</p><p class="pcLine"><b>Customers in the shop</b>${countTag(fmt(waiting))}</p>
    ${n ? '<h4>Sold over the counter</h4>' + list(Object.entries(recipes).sort((a,b) => b[1] - a[1]),'sold') : '<p class="dim">No counter sales yet today.</p>'}</section></div>`;
}
function orderBuyers() {
  const rows = Object.entries(BUYERS).map(([id, b]) => {
    const open = orderBuyerOpen(id), flavours = b.likes ? b.likes.map(rid => recipeById(rid).n).join(', ') : 'Any recipe';
    return `<tr><td><b>${b.n}</b> <span class="dim">· ${b.kind}</span><small>${b.cartons === 1 ? '1 carton' : `Up to ${b.cartons} cartons`} · grade ${b.minG}+ · ${flavours}</small></td>
      <td>${open ? '<span class="ok">Unlocked</span>' : `<span class="dim">Locked · ${b.rep} reputation</span>`}</td></tr>`;
  }).join('');
  return '<h3>Order buyers</h3><p class="dim">Deliver the right recipe and grade on time to earn reputation and unlock larger orders. Once unlocked, a buyer stays available.</p><table class="fin parts">' + rows + '</table>';
}
function tabSales() {
  const nd = G.deals.length;
  let h = intro('Daily Sales tracks your own shop. Orders are carton requests from outside buyers, and Export sends cartons abroad.');
  h += subTabs('sales', [['daily', 'Daily Sales'], ['orders', `Orders${nd ? ` (${nd})` : ''}${wholesaleOpen() && G.offers.length ? ' ●' : ''}`], ['export', 'Export'], ['index', 'Market & Index']]);
  if (sub.sales === 'index') return h + tabIndex() + tabMarket();
  if (sub.sales === 'orders') return h + ordersSection() + (wholesaleOpen() ? orderBuyers() : '');
  if (sub.sales === 'export') return h + tabExport();
  return h + tabShopSales();
}
function tabExport() {
  const e = G.export;
  if (!e) return `<h3>Export</h3><p class="dim">Send trucks full of cartons to other countries. Each market wants its own recipes and pays much more than the shops, but the trip takes time and costs money. A truck carries ${EXPORT.truckCap} cartons.</p><button class="wide" data-a="exp" ${G.money < price(EXPORT.price) ? 'disabled' : ''}>Sign an export deal · ${money(price(EXPORT.price))} (first truck included)</button>`;
  let h = `<h3>Trucks: ${freeTrucks()} of ${e.trucks} at the factory</h3>`;
  if (e.trucks < EXPORT.maxTrucks) h += '<p class="dim">More trucks under Ordering → Equipment.</p>';
  if (e.trips.length) h += '<table class="fin">' + e.trips.map((t) => `<tr><td>${EXPORT.markets[t.m].n}: ${t.load.map((l) => `${l.n} × ${recipeById(l.rid).n}`).join(', ')}</td><td>${t.paid ? `back in ${secs(t.back - G.time)}` : `arrives in ${secs(t.arrive - G.time)} · ${money(t.pay)}`}</td></tr>`).join('') + '</table>';
  h += `<h3>Markets</h3><p class="dim">Each market has a favourite of the day that pays ${Math.round(EXPORT.hotBonus * 100)} % extra. Loading is automatic: the best cartons the market wants. Pack cartons at the packing table (set the sales counter to Keep for cartons under Production).</p>`;
  h += '<table class="fin parts">';
  for (const [id, mk] of Object.entries(EXPORT.markets)) {
    const hot = hotRecipe(id), pl = planLoad(id), fee = price(mk.fee);
    h += `<tr><td><b>${mk.n}</b> <span class="dim">· ${secs(mk.trip)} each way · transport ${money(fee)}</span>` +
      mk.likes.map((rid) => `<small>${rid === hot ? '<span class="ok">★ ' : ''}${recipeById(rid).n}${rid === hot ? '</span>' : ''} <span class="dim">· ${money(exportPrice(id, rid, 1))} a carton at your grade · you have ${cartonsOf(rid)}</span></small>`).join('') + '</td>' +
      `<td><button data-a="send" data-t="${id}" ${!pl.n || !freeTrucks() || G.money < fee ? 'disabled' : ''}>${pl.n ? `Send ${pl.n} · ${money(pl.pay - fee)} net` : 'No cartons'}</button></td></tr>`;
  }
  return h + '</table>';
}

function tabCalendar() {
  const today = calendarDate(G.time), iso = calendarISO(today);
  const { title, days } = calendarMonth(today, calendarOffset);
  const heads = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<th scope="col">${d}</th>`).join('');
  let rows = '';
  for (let i = 0; i < days.length; i += 7) {
    rows += '<tr>' + days.slice(i, i + 7).map((d) => {
      if (!d) return '<td></td>';
      const id = calendarISO(d), now = id === iso;
      return `<td><time datetime="${id}"${now ? ' aria-current="date"' : ''}>${d.getUTCDate()}</time></td>`;
    }).join('') + '</tr>';
  }
  return `<div class="pcCalendar"><h3>Calendar</h3><p class="dim">Today: ${calendarLong(today)}</p>
    <div class="calNav"><button data-a="calmonth" data-v="-1" aria-label="Previous month">‹</button><b aria-live="polite">${title}</b><button data-a="calmonth" data-v="1" aria-label="Next month">›</button></div>
    <table aria-label="${title}"><thead><tr>${heads}</tr></thead><tbody>${rows}</tbody></table>
    <button data-a="caltoday">Back to today</button></div>`;
}

// Senaste skrollningen i panelen (ms), omritning väntar tills den varit stilla en stund.
let lastScroll = -1e9;
const SCROLL_QUIET = 350;
function renderOffice() {
  const ticking = (pcTab === 'order' || pcTab === 'factory' || pcTab === 'sales') ? Math.floor(G.time) : 0;
  const active = pcTab === 'research' ? research().active : null;
  const ns = JSON.stringify(['o', pad.active, pad.family, pcTab, G.rumour, G.seasoningBlueprints, G.flooring, ['factory','order'].includes(pcTab)?[G.retiredBeltCargo?.length,G.machineStock,G.inventor?.bulkBlueprint,G.bulk&&[G.bulk.version,G.bulk.inventory,G.bulk.beltStock,G.bulk.stock,G.bulk.running,G.bulk.flush,G.bulk.loaded,G.bulk.collected],freeBelts().map(b=>[b.id,b.path.length]),gridArms(),G.armStock,availableBeltTiles(),G.orders.map(o=>[o.kind,o.machineId,o.line,o.k,o.module,o.tier,!!o.arrived])]:null, pcTab === 'fin' ? [G.shedDeed, G.chipPotatoes] : 0, pcTab === 'calendar' ? [calendarISO(calendarDate(G.time)), calendarOffset] : null, G.research, me().nodes, pcTab === 'rnd' ? skillsSig() : 0, G.stock.spice, G.spiceRacks, G.annex, jarOf(), G.stock.oil, G.stock.filters, pcTab === 'rnd' || pcTab === 'prod' ? me().xp : 0, G.lines.length, G.money, G.stock.potatoes, G.orders.length, G.today, G.stock.pv, G.recipes.length, G.cartons, G.loose, G.offers.length, G.deals.length, G.rep, G.lines.map((l) => [l.crateMode, l.packer]), G.lines.map((l) => [l.recipe, l.plan, l.product, l.st[4] && [l.st[4].hop, l.st[4].tubs, l.st[4].sel]]), G.licenses, G.found, G.soldR, G.varieties, pcTab === 'research' ? [researchSig(),session.coopResearchSummary] : 0, pcTab === 'order' && sub.order === 'varieties' ? [G.checked, G.sold] : 0, buyVar, G.sold >= TEST_KITCHEN.unlockSold, G.stock.parts, G.equip, G.lines.map((l) => l.belt), confirmReset, canGoBankrupt(), ticking, G.office, G.supplier, G.rules, G.contracts, G.field && G.field.plots.map((d) => (d.v ? (growth(d) >= 1 ? 2 : 1) : 0)), G.field && [G.field.v,G.field.land,G.field.shelter,...Object.keys(FARM_GEAR).map(k=>G.field[k])], G.seeds, G.storage, G.export && [G.export.trucks, G.export.trips.length, G.export.trips.map((t) => t.paid)], pcTab === 'sales' ? [G.shopSales, G.shopBagsSold, G.orderRepPeak, G.offers, G.deals, recentPct(), G.market.today, sub.sales, checkedOffer, draftCounter, checkedOffer===null?null:Math.floor(G.time/5), lines.map(l => (l?.crate || []).map(x => x.rid)),lines.map(l=>l?customersWaiting(l):0)] : 0, pcTab === 'inv' ? [carried(), G.potatoBins.map((items) => items.map((it) => it.v))] : 0, sub.order, sub.workshop, sub.machine, gameDay(), scVar, scSup, scSize, rulePack, pcTab === 'sc' ? Math.floor(G.time / 5) : 0, gameDay(), G.news, knownEvents().map((e) => e.key + phaseOf(e)), pcTab === 'news' ? Math.floor(G.time / 5) : 0,
    lines.map((l) => l && l.st.map((s) => [s.data.machineId,s.data.tier, s.data.lvl, s.broken, s.part, s.data.starterTool, s.data.tool && [Math.round(s.data.tool.w * 20), s.data.tool.n]]))]);
  // Laggig skroll (Otto): vänta med omritning, men håll Research-mätaren levande.
  if (ns === sig || performance.now() - lastScroll < SCROLL_QUIET) {
    if (pcTab === 'research') updateResearchProgress($('pBody').querySelector('.rsScreen'), active);
    return;
  }
  sig = ns;
  const body0 = { order: tabOrder, inv: tabInv, factory: tabFactory, prod: tabProd, rnd: tabRnd, research: tabResearch, sales: tabSales, sc: tabSupply, farm: tabFarm, news: tabNews, fin: tabFin, calendar: tabCalendar }[pcTab]();
  const body=(pcTab==='research'&&surveyVisible(G)?rumourLetter():'')+body0;
  const pts = pointsLeft(me());
  // Fast skärmstorlek (Otto): bara innehållet scrollar. Skrollrutan behålls mellan omritningar
  // (byts den ut tappar webbläsaren pågående mjukskroll och skrollen "fastnar").
  const key = pcTab + (sub[pcTab] || '') + (pcTab === 'order' && sub.order === 'keep' ? sub.workshop + (['handtools','machines','bulkMachines'].includes(sub.workshop)?sub.machine:'') : '');
  $('panel').classList.toggle('pcResearch', pcTab === 'research');
  const title = TABS.find(([id]) => id === pcTab)[1];
  const top = `<header class="pcHead"><div class="pcIdentity"><small>${session.coopRole?'Shared factory computer':'The Potato Game · Potatozon.com'}</small><h2>${title}</h2><p>${PLACE.name} · Day ${gameDay()}</p></div><div class="pcWallet"><i aria-hidden="true">$</i><div><small>Balance</small><strong>${money(G.money)}</strong></div></div></header><div class="pcSeason">${seasonLine()}</div>${indexStrip()}` +
    `<nav class="tabs top" aria-label="Office tabs">${TABS.map(([id, n]) => `<button data-a="tab" data-t="${id}" class="${pcTab === id ? 'on' : ''}"${pcTab === id ? ' aria-current="page"' : ''}>${n}${id === 'rnd' && pts ? ` <i class="badge">${pts}</i>` : ''}${id === 'research' && researchReady() ? ' <i class="badge">!</i>' : ''}${id === 'sales' && wholesaleOpen() && G.offers.length ? ' <i class="badge">!</i>' : ''}${id === 'news' && newsLive() ? ` <i class="badge">${newsLive()}</i>` : ''}</button>`).join('')}</nav>`;
  const foot = `${pad.active ? padGlyph('circle') : 'E or Esc'} closes the computer`;
  let el = $('pBody').querySelector('.pcBody');
  if (!el || !$('pBody').querySelector('.pcTop') || !$('pBody').querySelector('.pcFoot')) {
    $('pBody').innerHTML = '<div class="pcTop"></div><div class="pcBody"></div><p class="dim pcFoot"></p>';
    el = $('pBody').querySelector('.pcBody');
  }
  const set = (n, h) => { if (n._h !== h) { n.innerHTML = h; n._h = h; } };
  set($('pBody').querySelector('.pcTop'), top);
  set($('pBody').querySelector('.pcFoot'), foot);
  const previousTree = el.querySelector('.rsViewport'), previousStrip = el.querySelector('.rsGroups');
  const previousSkill = previousTree?.dataset.skill, previousScroll = previousTree?.scrollTop;
  const previousStripScroll = previousStrip?.scrollLeft || 0;
  const focused = document.activeElement, a = focused?.dataset.a, t = focused?.dataset.t, v = focused?.dataset.v;
  const workshopFocus = el.contains(focused) && focused.dataset.k === 'workshop';
  const keepVarFocus = pcTab === 'order' && el.contains(focused) && a === 'var';
  const keepResearchFocus = pcTab === 'research' && el.contains(focused)
    && ['rsstep', 'rsgroup', 'rsnode', 'rsclose', 'research'].includes(a);
  if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = body; el._h = body; el.scrollTop = 0; }
  else set(el, body);
  lockUnavailableCoopOfficeControls(el);
  if(session.coopRole)session.coopOfficeVersion=officeVersion(G);
  if (workshopFocus && !focused.isConnected) el.querySelector('.pcEquipment [aria-pressed="true"]')?.focus({ preventScroll: true });
  if (keepVarFocus && !focused.isConnected) el.querySelector(`[data-a="var"][data-t="${t}"]`)?.focus({ preventScroll: true });
  const nextTree = el.querySelector('.rsViewport'), nextStrip = el.querySelector('.rsGroups');
  // Börja vid roten i ett nytt träd; en tickande timer ska inte flytta kameran i trädet.
  if (nextTree && nextTree !== previousTree) {
    nextTree.scrollTop = previousSkill === nextTree.dataset.skill ? previousScroll : nextTree.scrollHeight;
  }
  if (nextStrip && nextStrip !== previousStrip) {
    nextStrip.scrollLeft = previousStripScroll;
    keepResearchGroupVisible(nextStrip);
  }
  if (keepResearchFocus && !focused.isConnected) {
    const selector = `[data-a="${a}"]` + (t ? `[data-t="${t}"]` : v ? `[data-v="${v}"]` : '');
    const replacement = el.querySelector(`${selector}:not(:disabled):not([hidden] *)`)
      || (t && el.querySelector(`[data-a="rsnode"][data-t="${t}"]`))
      || el.querySelector('.rsGroups .on');
    replacement?.focus({ preventScroll: true });
  }
  if (pcTab === 'research') updateResearchProgress(el.querySelector('.rsScreen'), active);
  if (pcTab === 'calendar' && !focused?.isConnected && ['calmonth', 'caltoday'].includes(a)) {
    el.querySelector(`[data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`)?.focus({ preventScroll: true });
  }
}

// Stationspanelen visar bara information, köp sker på kontorsdatorn.
function renderStation(s) {
  const t = s.data.tier, l = s.data.lvl, pend = s.k===6?pendingMachine(s.line.i,s.k):null;
  const fryTech=s.k===3?fryTechniqueView(s):null;
  const ns = JSON.stringify([repairView(s),s.data.wear,s.data.tool?.w,s.data.repairTuned,pad.active, pad.family, s.line.i, s.k, s.data.machineId, t, l, fryTech?.settings, fryTech?.filter, s.fryFilter, fryTech?.available, s.broken, s.open, !!pend, G.stock.parts, s.data.tubs, s.data.sel, Math.round((s.data.oil || 0) * 100), s.data.filters, slicerCut(s), knownParts().cut, fryerFry(s), knownParts().fry]);
  if (ns === sig) return; sig = ns;
  let h = `<small class="dim">Line ${s.line.i + 1} · station ${s.data.machineId?'machine '+s.data.machineId:(s.k+1)+' of 7'}</small><h2>${s.d.name}</h2><p>${s.d.info}</p>`;
  h += s.broken
    ? `<p class="bad">Broken ${PARTS[s.part].n.toLowerCase()}. Use the service hatch below to fit a replacement.</p>`
    : `<p class="${t ? 'ok' : 'dim'}">${t ? `${TIERS[t].n} machine, level ${l + 1} · ${Math.round(60 / ptime(s))} per min` : 'Manual work. Hold E to do the job yourself.'}</p>`;
  if (pend) h += `<p class="ok">A ${TIERS[pend.tier].n.toLowerCase()} machine is on its way.</p>`;
  if (aimedSeasoning(s)) h += `<p><b>Hand shaker:</b> ${s.data.tubs.slice(0,seasonCompartments(s)).map((x,i) => `${i===s.data.sel ? '▶ ' : ''}${i+1}: ${x.n > 0 ? FLAVORS[x.f].n : 'Empty'} ${x.n}/${seasonCapacity(s)}`).join(' · ')}. Fill the shaker with a jar from the spice shelf.${seasonCompartments(s)>1 ? ' Aim at the dial and press E to switch compartments.' : ''}</p>`;
  else if (s.k === 4) h += `<p><b>Spice tubs:</b> ${s.data.tubs.map((x, i) => `${i === s.data.sel ? '▶ ' : ''}${i + 1}: ${x.n > 0 ? `${FLAVORS[x.f].n} ${x.n}/${CONSUME.hopper}` : 'empty'}`).join(' · ')}. The chosen tub seasons the chips, one serving per bag. Step between the tubs with 1 and 2 or ◀ ▶ on the D-pad.</p>`;
  if (slicerCut(s)) { // Otto 2026-12-15: snittet väljs här, på skärstationen
    const cut = slicerCut(s);
    h += `<h3>Cut</h3><p class="dim">The next potatoes you slice get this cut. At the slicer you can also step with 1 and 2 (or ◀ ▶ on the d-pad). Thin and crinkle take longer but sell for more. Unlock more cuts under R&amp;D.</p><div class="seg">` +
      knownParts().cut.map((v) => `<button data-a="plan" data-l="${s.line.i}" data-k="cut" data-t="${v}" class="${cut === v ? 'on' : ''}">${CUTS[v].n}</button>`).join('') + '</div>';
  }
  if (fryerFry(s)) { // Otto 2026-12-16: friteringen väljs här, på fritösen
    const fr = fryerFry(s);
    h += `<h3>Frying</h3><p class="dim">The next slices you fry get this. At the fryer you can also step with 1 and 2 (or ◀ ▶ on the d-pad). Deep fried takes longer in the oil but sells for more.${knownParts().fry.length < 2 ? ' Unlock deep frying under R&amp;D.' : ''}</p><div class="seg">` +
      knownParts().fry.map((v) => `<button data-a="plan" data-l="${s.line.i}" data-k="fry" data-t="${v}" class="${fr === v ? 'on' : ''}">${FRIES[v].n} <small>(${+(FRY_IDEAL * FRIES[v].t).toFixed(1)} s)</small></button>`).join('') + '</div>';
  }
  if (s.k === 3) h += `<p><b>Oil:</b> ${Math.round((s.data.oil || 0) * 100)} % worn, ${s.data.tier ? `chips at ${Math.round(oilQ(s.data.oil || 0) * 100)} % quality` : `green zone at ${Math.round(oilZone(s.data.oil || 0) * 100)} % of its size`}. Filtered ${s.data.filters || 0} of ${CONSUME.maxFilters} times.</p>`;
  if(fryTech?.settings.length || fryTech?.filter || s.fryFilter){
    h+='<h3>Fryer Techniques</h3><div class="seg">'+(fryTech?.settings||[]).map(({id,label,on})=>
      `<button data-a="frySetting" data-t="${id}" class="${on?'on':''}" aria-pressed="${on}" ${s.frying||s.fryRedip||!fryTech.available?'disabled':''}>${label}</button>`).join('')
      +(fryTech?.available&&(fryTech.filter||s.fryFilter)?`<button data-a="fryFilter" class="${s.fryFilter?'on':''}">${s.fryFilter?'Cancel controlled filter':'Prepare controlled filter'}</button>`:'')
      +'</div>';
  }
  h += repairHTML(s);
  h += '<p class="dim">Buy and upgrade machines on the office computer (Ordering → Equipment).</p><p class="dim">' + (pad.active ? `${padGlyph('triangle')} or ${padGlyph('circle')}` : 'F or Esc') + ' closes</p>';
  $('pBody').innerHTML = h;
}

// A compact maintenance screen attached to the existing physical station.
function repairHTML(s){
  const v=repairView(s), j=v.j;
  if(!v.ids.length)return '';
  const d=s.data;
  const btn=(kind,label,attrs='',disabled=false)=>`<button data-a="repairAction" data-kind="${kind}" ${attrs} ${disabled?'disabled':''}>${label}</button>`;
  let h='<h3>Service hatch</h3><p class="dim">Service worn equipment before failure. A successful service or replacement earns Repairing XP.</p>';
  if(j){
    const target=j.targets[j.step], error=Math.abs(j.dial-target), own=j.pid===session.pid;
    const hint=j.tested||v.meter?`Target: ${target+1} · acceptable range ±${v.tolerance}`:error===0?'Aligned':error<=v.tolerance?'Within range':j.dial<target?'Turn right':'Turn left';
    const bar=Array.from({length:9},(_,i)=>`<span style="display:inline-block;width:10%;height:28px;line-height:28px;text-align:center;border:1px solid #52695b;border-radius:4px;background:${i===j.dial?'#dca95e':(v.meter||j.tested)&&Math.abs(i-target)<=v.tolerance?'#537c50':'#263a32'};color:${i===j.dial?'#162b20':'#dce4cb'}">${i+1}</span>`).join('');
    h+=`<div class="card"><b>${repairPartName(s,j.part)} · ${j.stages[j.step]} (${j.step+1}/${j.stages.length})</b><p>${hint}</p><div style="display:flex;gap:3px">${bar}</div><p class="dim">${own?'Adjust the dial and confirm the alignment.':'Another player is working on this equipment.'}</p><div class="seg">${btn('dial','◀ Turn left','data-delta="-1"',!own||j.dial===0)}${btn('dial','Turn right ▶','data-delta="1"',!own||j.dial===8)}${btn('tap','Confirm alignment','',!own)}${v.test?btn('test','Test Run','',!own||j.tested):''}${btn('cancel','Cancel service')}</div></div>`;
    return h;
  }
  for(const id of v.ids){
    const w=wearLevel(d,id), stock=id==='tool'?toolFixCost(s):partsInStock(id), failed=w>=1;
    const attrs=`data-part="${id}"`, spare=id==='tool'?G.money>=stock:stock>0;
    h+=`<div class="card"><b>${repairPartName(s,id)}</b> <span class="${w>=.8?'bad':w>=.5?'dim':'ok'}">${conditionName(w)}${v.exact?' · '+Math.round((1-w)*100)+'% condition':''}</span>${v.fault===id&&w>=.18?' <small>• Most worn</small>':''}${d.repairTuned?.[id]?' <span class="ok">• Fine tuned</span>':''}<p class="dim">${id==='tool'?'Replacement: '+money(stock):stock+' spares in storage'}</p><div class="seg">${btn('start','Service',attrs+' data-mode="service"',failed||w<.18)}${v.recover?btn('start','Recover part',attrs+' data-mode="recover"',failed||w<.35):''}${btn('start','Replace',attrs+' data-mode="replace"',w<.18||!spare)}</div></div>`;
  }
  return h;
}

// Esc/Options-menyn: sparning och omstart (flyttat från Finances, Otto 2026-12-13).
function renderMenu() {
  if(session.coopRole){
    const ns='coopPause:'+effectsVolume();if(sig===ns)return;sig=ns;
    const body=$('pBody');
    body.innerHTML='<h2>Multiplayer</h2><p class="dim">The factory keeps running while this menu is open.</p>'
      +'<button class="wide" data-a="resume">Resume</button>'+audioMenuHTML();
    body.querySelector('h2').textContent=session.factoryName||'Multiplayer';
    session.mountCoopPause?.(body);
    return;
  }
  const ns = JSON.stringify(['m', confirmReset, SLOT, effectsVolume()]);
  if (ns === sig) return; sig = ns;
  const body=$('pBody');
  body.innerHTML='<h2>Factory menu</h2><p class="dim">Progress autosaves in this browser.</p>'
    +'<button class="wide" data-a="resume">Resume</button><button class="wide" data-a="savenow">Save</button><button class="wide" data-a="slots">Save and exit to factories</button>'+audioMenuHTML();
  body.querySelector('h2').textContent=session.factoryName||'Factory menu';
}
const backroomTab={bench:'skills',computer:'market'};
const backroomGroup={skills:0,research:0,market:0};
function mashSkillsHTML(){
  const p=me(),pr=skillProgress('mash',p);
  return `<div class="mashSummary"><b>Cook &amp; Mash · Level ${pr.lvl}</b><span>${pr.next?Math.floor(pr.into)+' / '+pr.next+' XP':'Max level'}</span><span>${skillWallet(p)} skill points</span></div>
  <div class="mashTree">${MASH_BRANCHES.map((name,i)=>`<section class="mashBranch"><h3>${name}</h3>${MASH_NODES.filter(n=>n.branch===i).map(n=>{
    const visible=mashSkillVisible(n,p,G),known=mashLevel(p)>=n.lvl||mashHas(p,n.id);
    if(!visible)return '<div class="mashHidden" aria-label="Hidden skill">◇</div>';
    const block=mashSkillBlock(n,p,G),owned=mashHas(p,n.id);
    return `<article class="mashNode ${owned?'owned':''}"><small>LEVEL ${n.lvl} · 1 SP</small><h4>${known?n.name:'???'}</h4><p>${known?n.desc:'Level up to reveal this technique.'}</p><button data-a="mashSkill" data-id="${n.id}" ${block?'disabled':''}>${block||'Learn skill'}</button></article>`;
  }).join('')}</section>`).join('')}</div>`;
}
function mashResearchHTML(){
  const f=mashFactory(G);
  return `<div class="mashSummary"><b>Equipment research</b><span>Factory mastery · Level ${f.bestLevel}</span><span>Installed · Level ${f.tier}</span></div><div class="mashEquipment">${MASH_TIERS.slice(1).map((d,i)=>{
    const tier=i+2,visible=tier<=f.tier+1||f.done.includes(tier);
    if(!visible)return '<article class="mashNode mashHidden"><b>Undiscovered project</b></article>';
    const block=mashResearchBlock(G,tier),active=f.research?.tier===tier;
    return `<article class="mashNode ${f.done.includes(tier)?'owned':''}"><small>LEVEL ${tier} EQUIPMENT</small><h4>${d.research}</h4><p>Unlocks ${d.name}. ${d.desc}</p><p>Requires skill level ${d.lvl}${d.need?' · '+MASH_NODES.find(n=>n.id===d.need).name:''}</p>
      <button data-a="mashResearch" data-v="${tier}" ${block?'disabled':''}>${active?'Researching · '+Math.max(0,Math.ceil(f.research.until-G.time))+'s':block||'Research · '+money(d.researchPrice)}</button></article>`;
  }).join('')}</div>`;
}
function mashMarketHTML(){
  const f=mashFactory(G);
  return `<div class="mashSummary"><b>Cook &amp; Mash equipment</b><span>Installed · ${MASH_TIERS[f.tier-1].name}</span></div><div class="mashEquipment">${MASH_TIERS.map((d,i)=>{
    const tier=i+1,visible=tier<=f.tier+1||f.done.includes(tier);
    if(!visible)return '<article class="mashNode mashHidden"><b>Undiscovered equipment</b></article>';
    const block=mashOrderBlock(G,tier),ordered=f.order?.tier===tier,arrived=ordered&&G.time>=f.order.until;
    return `<article class="mashNode ${tier===f.tier?'owned':''}"><small>LEVEL ${tier}</small><h4>${d.name}</h4><p>${d.desc}</p><button data-a="${arrived?'mashInstall':'mashOrder'}" data-v="${tier}" ${arrived?(cellarRec(G,0)?'disabled':''):(tier===1||block?'disabled':'')}>${arrived?(cellarRec(G,0)?'Clear work station first':'Collect & install'):ordered?'Delivery · '+Math.max(0,Math.ceil(f.order.until-G.time))+'s':tier<=f.tier?'Installed':block||'Order · '+money(d.price)}</button></article>`;
  }).join('')}</div>`;
}
function convertSkillsHTML(){
  const p=me(),pr=skillProgress('convert',p);
  return `<div class="mashSummary"><b>Conversion Tank · Level ${pr.lvl}</b><span>${pr.next?Math.floor(pr.into)+' / '+pr.next+' XP':'Max level'}</span><span>${skillWallet(p)} skill points</span></div>
  <div class="mashTree">${CONVERT_BRANCHES.map((name,i)=>`<section class="mashBranch"><h3>${name}</h3>${CONVERT_NODES.filter(n=>n.branch===i).map(n=>{
    const visible=convertSkillVisible(n,p,G),known=convertLevel(p)>=n.lvl||convertHas(p,n.id);
    if(!visible)return '<div class="mashHidden" aria-label="Hidden skill">◇</div>';
    const block=convertSkillBlock(n,p,G),owned=convertHas(p,n.id);
    return `<article class="mashNode ${owned?'owned':''}"><small>LEVEL ${n.lvl} · 1 SP</small><h4>${known?n.name:'???'}</h4><p>${known?n.desc:'Level up to reveal this technique.'}</p><button data-a="convertSkill" data-id="${n.id}" ${block?'disabled':''}>${block||'Learn skill'}</button></article>`;
  }).join('')}</section>`).join('')}</div>`;
}
function convertResearchHTML(){
  const f=convertFactory(G);
  return `<div class="mashSummary"><b>Equipment research</b><span>Factory mastery · Level ${f.bestLevel}</span><span>Installed · Level ${f.tier}</span></div><div class="mashEquipment">${CONVERT_TIERS.slice(1).map((d,i)=>{
    const tier=i+2,visible=tier<=f.tier+1||f.done.includes(tier);
    if(!visible)return '<article class="mashNode mashHidden"><b>Undiscovered project</b></article>';
    const block=convertResearchBlock(G,tier),active=f.research?.tier===tier;
    return `<article class="mashNode ${f.done.includes(tier)?'owned':''}"><small>LEVEL ${tier} EQUIPMENT</small><h4>${d.research}</h4><p>Unlocks ${d.name}. ${d.desc}</p><p>Requires skill level ${d.lvl}${d.need?' · '+CONVERT_NODES.find(n=>n.id===d.need).name:''}</p>
      <button data-a="convertResearch" data-v="${tier}" ${block?'disabled':''}>${active?'Researching · '+Math.max(0,Math.ceil(f.research.until-G.time))+'s':block||'Research · '+money(d.researchPrice)}</button></article>`;
  }).join('')}</div>`;
}
function convertMarketHTML(){
  const f=convertFactory(G);
  return `<div class="mashSummary"><b>Conversion Tank equipment</b><span>Installed · ${CONVERT_TIERS[f.tier-1].name}</span></div><div class="mashEquipment">${CONVERT_TIERS.map((d,i)=>{
    const tier=i+1,visible=tier<=f.tier+1||f.done.includes(tier);
    if(!visible)return '<article class="mashNode mashHidden"><b>Undiscovered equipment</b></article>';
    const block=convertOrderBlock(G,tier),ordered=f.order?.tier===tier,arrived=ordered&&G.time>=f.order.until;
    return `<article class="mashNode ${tier===f.tier?'owned':''}"><small>LEVEL ${tier}</small><h4>${d.name}</h4><p>${d.desc}</p><button data-a="${arrived?'convertInstall':'convertOrder'}" data-v="${tier}" ${arrived?(cellarRec(G,1)?'disabled':''):(tier===1||block?'disabled':'')}>${arrived?(cellarRec(G,1)?'Clear work station first':'Collect & install'):ordered?'Delivery · '+Math.max(0,Math.ceil(f.order.until-G.time))+'s':tier<=f.tier?'Installed':block||'Order · '+money(d.price)}</button></article>`;
  }).join('')}</div>`;
}
function extraSkillsHTML(d){
  const p=me(),pr=skillProgress(d.key,p),f=extraFactory(G,d);
  return `<div class="mashSummary"><b>${d.name} · Level ${pr.lvl}</b><span>${pr.next?Math.floor(pr.into)+' / '+pr.next+' XP':'Max level'}</span><span>${skillWallet(p)} skill points</span></div>
  <div class="mashTree">${d.branches.map((name,i)=>`<section class="mashBranch"><h3>${name}</h3>${d.nodes.filter(n=>n.branch===i).map(n=>{
    if(!extraSkillVisible(d,n,p,G))return '<div class="mashHidden" aria-label="Hidden skill">◇</div>';
    const known=extraLevel(d,p)>=n.lvl||extraOwn(d,p,n.id),block=extraSkillBlock(d,n,p,G),owned=extraOwn(d,p,n.id);
    return `<article class="mashNode ${owned?'owned':''}"><small>LEVEL ${n.lvl} · 1 SP</small><h4>${known?n.name:'???'}</h4><p>${known?n.desc:'Level up to reveal this technique.'}</p><button data-a="extraSkill" data-i="${d.idx}" data-id="${n.id}" ${block?'disabled':''}>${block||'Learn skill'}</button></article>`;
  }).join('')}</section>`).join('')}</div>`;
}
function extraResearchHTML(d){
 const f=extraFactory(G,d);
 return `<div class="mashSummary"><b>Equipment research · ${d.name}</b><span>Factory mastery · Level ${f.bestLevel}</span><span>Installed · Level ${f.tier}</span></div><div class="mashEquipment">${d.tiers.slice(1).map((t,i)=>{
  const tier=i+2,visible=tier<=f.tier+1||f.done.includes(tier);
  if(!visible)return '<article class="mashNode mashHidden"><b>Undiscovered project</b></article>';
  const block=extraResearchBlock(G,d,tier),active=f.research?.tier===tier;
  return `<article class="mashNode ${f.done.includes(tier)?'owned':''}"><small>LEVEL ${tier} EQUIPMENT</small><h4>${t.research}</h4><p>Unlocks ${t.name}. ${t.desc}</p><p>Requires skill level ${t.lvl}${t.need?' · '+d.nodes.find(n=>n.id===t.need).name:''}</p><button data-a="extraResearch" data-i="${d.idx}" data-v="${tier}" ${block?'disabled':''}>${active?'Researching · '+Math.max(0,Math.ceil(f.research.until-G.time))+'s':block||'Research · '+money(t.researchPrice)}</button></article>`;
 }).join('')}</div>`;
}
function extraMarketHTML(d){
 const f=extraFactory(G,d);
 return `<div class="mashSummary"><b>${d.name} equipment</b><span>Installed · ${d.tiers[f.tier-1].name}</span></div><div class="mashEquipment">${d.tiers.map((t,i)=>{
  const tier=i+1,visible=tier<=f.tier+1||f.done.includes(tier);
  if(!visible)return '<article class="mashNode mashHidden"><b>Undiscovered equipment</b></article>';
  const block=extraOrderBlock(G,d,tier),ordered=f.order?.tier===tier,arrived=ordered&&G.time>=f.order.until;
  return `<article class="mashNode ${tier===f.tier?'owned':''}"><small>LEVEL ${tier} · CAPACITY ${t.capacity}</small><h4>${t.name}</h4><p>${t.desc}</p><button data-a="${arrived?'extraInstall':'extraOrder'}" data-i="${d.idx}" data-v="${tier}" ${arrived?(cellarRec(G,d.idx)?'disabled':''):(tier===1||block?'disabled':'')}>${arrived?(cellarRec(G,d.idx)?'Clear work station first':'Collect & install'):ordered?'Delivery · '+Math.max(0,Math.ceil(f.order.until-G.time))+'s':tier<=f.tier?'Installed':block||'Order · '+money(t.price)}</button></article>`;
 }).join('')}</div>`;
}
function backroomOrdersHTML(){
  const s=G.cellarSales||emptyCellarSales(),o=s.active,v=s.visit,pack=G.cellarPacking||{partial:[],cartons:[]};
  const date=v?calendarDate(v.arrive):null,phase=pickupPhase(v,G.time),when=date?calendarShort(date)+' · '+calendarClock(date):'Not scheduled';
  const qualified=o?eligibleCellarCartons(pack,o).length:0,need=o?stageRemaining(o):0;
  let order='';
  if(o){
    const status={offered:'New request',accepted:'Preparing order',staged:'Ready for collection'}[o.phase];
    order=`<article class="backroomOrder"><div class="backroomOrderHead"><div><small>MESSAGE · UNKNOWN CLIENT</small><h3>Order #${String(o.id).padStart(3,'0')}</h3></div><b class="backroomOrderStatus ${o.phase}">${status}</b></div>
      <p>“I have a new request for your factory. Let me know when the order is ready.”</p>
      <div class="backroomOrderStats"><div><small>REQUEST</small><b>${o.n} carton${o.n===1?'':'s'}</b><span>Special Flavor</span></div><div><small>MINIMUM QUALITY</small><b>${o.quality}%</b><span>Each carton</span></div><div><small>PAYMENT</small><b>${money(o.pay)}</b><span>On collection</span></div></div>
      <div class="backroomOrderProgress"><b>${o.staged.length}/${o.n} staged</b><div><i style="width:${o.staged.length/o.n*100}%"></i></div><span>${qualified} qualifying carton${qualified===1?'':'s'} in cellar stock</span></div>
      <div class="backroomOrderActions">${o.phase==='offered'?'<button data-a="cellarOrderAccept" data-v="'+o.id+'">Accept order</button>':o.phase==='accepted'?'<button data-a="cellarOrderStage" data-v="'+o.id+'" '+(qualified<need?'disabled':'')+'>Stage order</button>':'<b class="backroomReady">✓ Order staged at pickup area</b>'}<span>${o.phase==='offered'?'Collection is arranged after acceptance.':v?.handled?'Collection visit finished. The next one will be arranged.':'Next visit: '+when+(phase==='arriving'?' · Arriving':'')}</span></div>
      ${o.phase==='accepted'&&qualified<need?'<p class="dim">Produce '+(need-qualified)+' more qualifying carton'+(need-qualified===1?'':'s')+'. The order will remain open.</p>':''}</article>`;
  }else{
    order=`<article class="backroomOrder"><div class="backroomOrderHead"><div><small>INBOX</small><h3>${v?.collected?'Order collected':'Waiting for another message'}</h3></div>${v?.collected?'<b class="backroomOrderStatus staged">Paid</b>':''}</div><p>${v?.collected?'The completed order has been paid into the factory account.':'The next request will appear here.'}</p></article>`;
  }
  const history=s.history.slice(-5).reverse().map(h=>`<div class="backroomHistoryRow"><b>Order #${String(h.id).padStart(3,'0')}</b><span>${h.n} carton${h.n===1?'':'s'} · ${calendarShort(calendarDate(h.at))}, ${calendarClock(calendarDate(h.at))}</span><b>${money(h.pay)}</b></div>`).join('');
  return `<div class="mashSummary"><b>Private order inbox</b><span>${pack.cartons.length} packed · ${pack.partial.length}/4 bottles in next carton</span><span>${s.totalCartons} cartons collected · ${money(s.totalCash)} received</span></div>${order}<h3>Completed orders</h3>${history||'<p class="dim">No completed orders yet.</p>'}`;
}
function renderBackroom(t){
  if(!cellarAdminVisible(G,P)){closePanel();return;}
  const tabs=adminTabs(t.backroom), tab=backroomTab[t.backroom],groups=adminGroups();
  if(!tabs.some(([id])=>id===tab)){closePanel();return;}
  const selected=backroomGroup[tab]||0,ns=JSON.stringify(['backroom',t.backroom,tab,selected,pad.active,pad.family,G.money,session.pid,G.mashFactory,me().xp?.mash,me().mashNodes,skillWallet(me()),!!cellarRec(G,0),G.convertFactory,me().xp?.convert,me().convertNodes,!!cellarRec(G,1),G.mashFactory?.research||G.mashFactory?.order||G.convertFactory?.research||G.convertFactory?.order||Object.values(G.cellarExtras||{}).some(f=>f.research||f.order)?Math.floor(G.time):null,G.cellarExtras,Object.values(EXTRA_CONFIG).map(d=>[me().xp?.[d.key],me()[d.key+'Nodes'],!!cellarRec(G,d.idx)]),G.cellarSales,G.cellarPacking,pickupPhase(G.cellarSales?.visit,G.time)]);
  if(ns===sig)return;sig=ns;
  const lastScroll=$('pBody').querySelector('.pcBody')?.scrollTop||0;
  const btn=(a,id,label,on)=>`<button data-a="${a}" data-t="${id}" class="${on?'on':''}" aria-pressed="${on}">${label}</button>`;
  const groupTabs=tab==='orders'?'':`<div class="seg tabs sub">${groups.map((name,i)=>btn('backroomGroup',i,name,selected===i)).join('')}</div>`;
  const content={
    skills:['Personal technique','Your own station skills will appear here as you learn the craft.','No skills available for this station yet.'],
    research:['Workshop knowledge','Research belongs to the whole factory and unlocks equipment for this workspace.','No research projects available for this station yet.'],
    market:['Equipment catalogue','Tools and machines appear here after the matching Backroom Bench research is unlocked.','No equipment available to order yet.'],
    orders:['Incoming orders','Requests for the cellar will appear here.','No active orders.']
  }[tab];
  $('pBody').innerHTML=`<header class="pcHead"><div class="pcIdentity"><small>PRIVATE WORKSPACE · ADMIN STATION</small><h2>${t.name}</h2><p>${t.backroom==='bench'?'Skills and research':'Equipment and orders'}</p></div><div class="pcWallet"><div><small>FACTORY ACCOUNT</small><strong>${money(G.money)}</strong></div></div></header>
  <div class="seg tabs top">${tabs.map(([id,n])=>btn('backroomTab',id,n,tab===id)).join('')}</div><div class="pcBody"><p class="intro">${content[1]}</p>${groupTabs}
  ${tab==='orders'?backroomOrdersHTML():selected===0&&tab==='skills'?mashSkillsHTML():selected===0&&tab==='research'?mashResearchHTML():selected===0&&tab==='market'?mashMarketHTML():selected===1&&tab==='skills'?convertSkillsHTML():selected===1&&tab==='research'?convertResearchHTML():selected===1&&tab==='market'?convertMarketHTML():extraDef(selected)&&tab==='skills'?extraSkillsHTML(extraDef(selected)):extraDef(selected)&&tab==='research'?extraResearchHTML(extraDef(selected)):extraDef(selected)&&tab==='market'?extraMarketHTML(extraDef(selected)):`<section class="backroomEmpty"><small>${content[0]}</small><h3>${tab==='orders'?'Order inbox':groups[selected]}</h3><div class="backroomMark" aria-hidden="true">${tab==='orders'?'✉':tab==='market'?'▣':tab==='research'?'◇':'✦'}</div><b>${content[2]}</b><p>${tab==='orders'?'Check back when the next request arrives.':'This workspace is ready for future upgrades.'}</p></section>`}
  </div><p class="dim pcFoot">${pad.active?padGlyph('circle'):'E or Esc'} closes · PRIVATE WORKSPACE</p>`;
  $('pBody').querySelector('.pcBody').scrollTop=lastScroll;
}
function renderPrototype(){
  const active=research().active;
  const a=JSON.stringify(['prototype',pad.active,pad.family,researchSig(),research().done,active?.id,G.money]);
  const body=$('pBody');
  if(sig!==a){
    sig=a;const y=body.querySelector('.pcBody')?.scrollTop||0;
    body.innerHTML=`<div class="pcTop"><h2>Prototype Bench</h2></div><div class="pcBody">${researchHTML(true)}</div><p class="dim pcFoot">${pad.active?padGlyph('circle'):'E or Esc'} closes the bench</p>`;
    body.querySelector('.pcBody').scrollTop=y;
  }
  updateResearchProgress(body.querySelector('.rsScreen'),active);
}
let seasoningRatio=50;
function renderSeasoningLab() {
  const test = session.seasoningTests?.[session.pid], b = savedSeasoningBlend(G);
  const unlocked = hasResearch('seasoning_ingredients') && hasResearch('f1');
  const ready=FLAVORS.flatMap((f,i)=>f.ingredient?[i]:[]).every(i=>spiceOf(i)>=SEASONING.sampleServings);
  const ns = JSON.stringify(['seasoningLab',test,b,unlocked,ready]);
  if(sig===ns)return;
  sig=ns;
  const lock='Complete Base Ingredients and Sour Cream &amp; Onion under Research → Seasoning.';
  $('pBody').innerHTML = `<header class="pcHead"><div class="pcIdentity"><small>THE POTATO GAME · RESEARCH</small><h2>Seasoning Lab</h2></div></header>
    <div class="pcBody"><h3>Sour Cream &amp; Onion</h3>${!unlocked?`<p class="dim">${lock}</p>`:`
    <p>Choose the ratio and test a small sample. The ingredients always add up to 100%.</p>
    <label for="blendRatio">Sour Cream / Onion</label>
    <input id="blendRatio" type="range" min="1" max="99" value="${seasoningRatio}">
    <output id="blendMix" for="blendRatio">${seasoningRatio}% / ${100-seasoningRatio}%</output>
    <p><button data-a="seasonLabTest" ${ready?'':'disabled'}>Test Blend</button>
    <button data-a="seasonLabSave" ${test?.a===seasoningRatio?'':'disabled'}>Save as Recipe</button></p>
    ${ready?'': '<p class="dim">Order Sour Cream and Onion under Seasoning first. Each test uses one serving of each.</p>'}
    ${test?`<p><b>Taste Score: ${test.score}%</b> · ${test.hint}</p>`:''}
    ${b?`<p class="dim">Saved: ${b.ratio}% sour cream / ${100-b.ratio}% onion · Ordering → Seasoning → My Recipes.</p>`:''}`}</div>`;
  $('blendRatio')?.addEventListener('input',e=>{
    seasoningRatio=Number(e.target.value);
    $('blendMix').textContent=`${seasoningRatio}% / ${100-seasoningRatio}%`;
    $('pBody').querySelector('[data-a="seasonLabSave"]').disabled=test?.a!==seasoningRatio;
  });
}
// Mötet är en riktig, flerstegs dialog i spelets befintliga panel.
// Den betalda kunden står kvar en kort stund; uppdraget sparas även om spelaren stänger dialogen.
let rumourPage=0, rumourShown=false, rumourNoteNotified=false;
function rumourLines() {
  const debt=G.shedDeed?.remaining;
  const debtLine=debt===0?"I know about the ten million you used to owe the bank.":debt===undefined||debt===null
    ?"I know about the ten-million-dollar debt attached to this factory."
    : debt===G.shedDeed?.total?"I know about your ten-million-dollar debt to the bank.":`I know about the bank loan. Still ${money(debt)} to go, isn't it?`;
  return [
    {s:'Stranger',line:'Have you heard any rumors around here…?',button:'What rumors?'},
    {s:'Stranger',line:debtLine+' Fancy making a little extra money?',button:'Yes.'},
    {s:'Stranger',line:"Good. Keep this between us. I'll be in touch with more instructions. Would be a shame if the factory burned down.",button:'… All right.'}
  ];
}
function renderRumour(){
  const rows=rumourLines(),p=rows[Math.min(rumourPage,rows.length-1)];
  const key='rumour:'+rumourPage;
  if(sig===key)return;sig=key;
  $('pBody').innerHTML=`<article class="rumourDialog"><div class="rumourKicker">A strange customer</div><h2>${p.s}</h2><p class="rumourSpeech">“${p.line}”</p><div class="rumourBottom"><small>${rumourPage+1} / ${rows.length}</small><button data-a="rumourNext">${p.button}</button></div></article>`;
  $('pBody').querySelector('[data-a="rumourNext"]')?.focus({preventScroll:true});
}
export function advanceRumour(){
  if(session.panel!=='rumour')return;
  if(rumourPage+1>=rumourLines().length){closePanel();return;}
  rumourPage++;sig='';renderRumour();
}
function rumourLetter(){
  if(bunkerBuilt(G))return '<aside class="rumourLetter"><b>Private plans</b><p>The storage room beneath the field shed is ready. Go inside.</p></aside>';
  return G.rumour?.stage==='surveyed' ? '<aside class="rumourLetter"><b>Private plans</b><p>The survey is complete. The little field shed is ready for excavation.</p></aside>'
    : '<aside class="rumourLetter"><b>Unmarked envelope</b><p>“That little shed on your land will do. Prepare a storage space beneath it. Keep the entrance out of sight. I will tell you what comes next once the place is ready.”</p><small>New private project in Research → Premises: Underground Storage.</small></aside>';
}
function updateRumourUI(){
  if(!rumourShown&&dialogueAvailable(G,session.pid)&&!session.panel&&!session.heldStation&&!session.factoryEdit&&session.mode!=='tour'){
    rumourShown=true;openPanel('rumour');
  }
  if(!rumourNoteNotified&&G.rumour?.stage==='note'){
    rumourNoteNotified=true;
    toast('An unmarked envelope has been left at the office. Check Research.');
  }
}
function renderPanel() {
  if (!session.panel) return;
  if (session.panel === 'rumour') renderRumour(); else if (session.panel === 'office') renderOffice(); else if(session.panel.backroom) renderBackroom(session.panel); else if(session.panel.prototypeBench) renderPrototype(); else if(session.panel.seasoningLab) renderSeasoningLab(); else if (session.panel === 'menu') renderMenu(); else renderStation(session.panel);
}

export function initUI() {
  $('x').onclick = closePanel;
  initTree();
  // scroll bubblar inte, fånga den på vägen ned. Passiv så att webbläsaren kan skrolla utan att vänta på spelet.
  $('pBody').addEventListener('scroll', (e) => { if (!e.target.classList?.contains('rsGroups')) lastScroll = performance.now(); }, { capture: true, passive: true });
  $('pBody').addEventListener('input', (e) => { if (e.target.id === 'ruleBelow') ruleBelow = +e.target.value || 1; });
  $('pBody').addEventListener('change', (e)=>{
    const id=e.target.dataset.gridFilter;
    if(id){act('gridArmFilter',{id:+id,variety:e.target.value});sig='';renderPanel();}
  });
  $('pBody').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    const s = session.panel;
    if (!b || !s) return;
    if(s==='rumour'){if(b.dataset.a==='rumourNext')advanceRumour();return;}
    const a = b.dataset.a, v = +b.dataset.v;
    if(s==='menu'&&(a==='effectsVolume'||a==='effectsMute')){
      if(a==='effectsMute')toggleEffects();else setEffectsVolume(effectsVolume()+v);
      sig='';renderMenu();const focus=$('pBody').querySelector(`[data-a="${a}"]${a==='effectsVolume'?`[data-v="${v}"]`:''}:not(:disabled)`)||$('pBody').querySelector('[data-a=effectsMute]');focus?.focus({preventScroll:true});return;
    }
    if(s.backroom){
      if(a==='cellarOrderAccept'&&s.backroom==='computer')act('cellarOrderAccept',{id:v});
      else if(a==='cellarOrderStage'&&s.backroom==='computer')act('cellarOrderStage',{id:v});
      else if(a==='extraSkill'&&s.backroom==='bench')act('extraSkill',{i:+b.dataset.i,id:b.dataset.id});
      else if(a==='extraResearch'&&s.backroom==='bench')act('extraResearch',{i:+b.dataset.i,tier:v});
      else if(a==='extraOrder'&&s.backroom==='computer')act('extraOrder',{i:+b.dataset.i,tier:v});
      else if(a==='extraInstall'&&s.backroom==='computer')act('extraInstall',{i:+b.dataset.i,tier:v});
      else if(a==='convertSkill'&&s.backroom==='bench')act('convertSkill',{id:b.dataset.id});
      else if(a==='convertResearch'&&s.backroom==='bench')act('convertResearch',{tier:v});
      else if(a==='convertOrder'&&s.backroom==='computer')act('convertOrder',{tier:v});
      else if(a==='convertInstall'&&s.backroom==='computer')act('convertInstall',{tier:v});
      else if(a==='mashSkill'&&s.backroom==='bench')act('mashSkill',{id:b.dataset.id});
      else if(a==='mashResearch'&&s.backroom==='bench')act('mashResearch',{tier:v});
      else if(a==='mashOrder'&&s.backroom==='computer')act('mashOrder',{tier:v});
      else if(a==='mashInstall'&&s.backroom==='computer')act('mashInstall',{tier:v});
      else if(a==='backroomTab'&&adminTabs(s.backroom).some(([id])=>id===b.dataset.t))backroomTab[s.backroom]=b.dataset.t;
      else if(a==='backroomGroup'&&Number.isInteger(+b.dataset.t)&&+b.dataset.t>=0&&+b.dataset.t<adminGroups().length)backroomGroup[backroomTab[s.backroom]]=+b.dataset.t;
      sig='';renderBackroom(s);return;
    }
    if(session.coopRole&&s==='office'&&(!coopOfficeButtons.has(a)||b.disabled))return;
    if(session.coopRole==='host'&&s==='office'&&coopOfficeCommitButtons.has(a)&&
        !validOfficeVersion(session.coopOfficeVersion,officeVersion(G))){
      toast('The factory account or deliveries changed. Review the current office screen and try again.');
      sig='';renderPanel();return;
    }
    const target = b.dataset.l !== undefined ? lines[+b.dataset.l].st[+b.dataset.k] : s;
    if(a==='delGridBelt')act('removeGridBelt',{id:v});
    if(a==='delGridArm')act('removeGridArm',{id:v});
    if(a==='placeArm')act('placeStoredArm',{sensor:+v===1});
    if(a==='gridSensor')act('gridArmSensor',{id:v});
    if (a === 'tab') { pcTab = b.dataset.t; confirmReset = false; if (pcTab === 'calendar') calendarOffset = 0; }
    if (a === 'calmonth') calendarOffset += v;
    if (a === 'caltoday') calendarOffset = 0;
    if (a === 'sub') {
      sub[b.dataset.k] = b.dataset.t;
      if (b.dataset.k === 'order') sub.workshop = 'upgrades';
    }
    if (a === 'startdeed') act('startShedDeed');
    if (a === 'paydeed') act('payShedDeed', { amount: v, full: b.dataset.t === 'full' });
    if (a === 'chipresearch') { pcTab = 'research'; researchGo('fry'); researchCloseDetails(); researchClick('kettle'); }
    if (a === 'orderresearch') { pcTab = 'research'; researchGo('sell'); researchCloseDetails(); researchClick('wholesaleorders'); }
    if (a === 'resume') { closePanel(); return; }
    if (a === 'line') act('line');
    if (a === 'buyGridArm') act('buyGridArm');
    if (a === 'buyGridBeltPack') act('buyGridBeltPack',{ n:v });
    if(a==='buyBulkModule')act('buyBulkModule',{module:b.dataset.t,tier:v});
    if(a==='buyBulkBeltPack')act('buyBulkBeltPack');
    if(a==='buyBulkSupply')act('buyBulkSupply',{item:b.dataset.t});
    if (a === 'pot') act('buyPotatoes', { i: v, variety: starterShopStep() ? 'russet' : buyVar });
    if (a === 'var') buyVar = b.dataset.t;
    if (a === 'savenow') { toast(save() ? 'Factory saved.' : 'Could not save. Check browser storage.'); }
    if (a === 'slots') { if(save()) location.assign(linkToSaveList()); else toast('Could not save. Your factory is still open.'); return; }
    if (a === 'checkoffer') checkedOffer=checkedOffer===+b.dataset.t?null:+b.dataset.t;
    if (a === 'draftcounter') draftCounter=draftCounter===+b.dataset.t?null:+b.dataset.t;
    if (a === 'confirmcounter') { act('counterOffer',{id:+b.dataset.t}); draftCounter=null; }
    if (a === 'accept') act('acceptOffer', { id: +b.dataset.t });
    if (a === 'deliverdeal') act('deliverDeal', { id: +b.dataset.t });
    if (a === 'sellloose') act('sellLoose', { rid: b.dataset.t, n: +b.dataset.n });
    if (a === 'cmode') act('crateMode', { line: +b.dataset.l, mode: b.dataset.t });
    if (a === 'packer') act('buyPacker', { line: +b.dataset.l });
    if (a === 'recipe') act('recipe', { line: +b.dataset.l, id: b.dataset.t });
    if (a === 'plan') act('plan', { line: +b.dataset.l, k: b.dataset.k, v: b.dataset.t });
    if (a === 'node') act('unlockNode', { id: b.dataset.t });
    if (a === 'tnode') skillClick(b.dataset.t);
    if (a === 'skstep') skillStep(v);
    if (a === 'skgo') skillGo(v);
    if (a === 'rsstep') researchStep(v);
    if (a === 'rsclose') researchCloseDetails();
    if (a === 'rsgroup') researchGo(b.dataset.t);
    if (a === 'rsnode') researchClick(b.dataset.t);
    if (a === 'research') act('startResearch', { id: b.dataset.t });
    if (a === 'product') act('product', { line: +b.dataset.l, t: b.dataset.t });
    if (a === 'license') act('license', { t: b.dataset.t });
    if(a==='seasonLabTest')act('seasoningLabTest',{ratio:seasoningRatio});
    if(a==='seasonLabSave')act('seasoningLabSave',{ratio:seasoningRatio});
    if(a==='repairAction')act('repairAction',{s,kind:b.dataset.kind,part:b.dataset.part,mode:b.dataset.mode,delta:+b.dataset.delta,basis:repairBasis(s)});
    if(a==='frySetting')act('fryTechnique',{s,name:'setting',setting:b.dataset.t,enabled:b.getAttribute('aria-pressed')!=='true'});
    if(a==='fryFilter')act('fryTechnique',{s,name:'armFilter',enabled:!s.fryFilter});
    if (a === 'supply') act('buySupply', { item: b.dataset.t, f: +b.dataset.v });
    if (a === 'part') act('buyPart', { part: b.dataset.p });
    if (a === 'carry') act('buyCarry', { lv: v });
    if (a === 'bpack') act('buyPack', { lv: v });
    if (a === 'starterTool') act('buyStarterTool', { s: target });
    if (a === 'tool') act('buyTool', { s: target });
    if (a === 'surf') act('buySurf', { s: target, side: b.dataset.t });
    if (a === 'fixtool') act('fixTool', { s: target });
    if (a === 'move') { act('move'); if (session.moving) { closePanel(); toast(G.premises === SHED_EXPANSION.to ? 'Extending the shed…' : `Moving to the ${session.moving.toLowerCase()}…`); } }
    if(a==='recoverLegacyBeltItem')act('recoverLegacyBeltItem');
    if (a === 'bankrupt') { act('bankrupt'); showGameOver(); }
    if (a === 'reset') { if (confirmReset) act('reset'); else confirmReset = true; }
    if (a === 'office') act('upgradeOffice');
    if (a === 'floor') act('buyFloor', { lv: v });
    if (a === 'newssub') act('newsSub');
    if (a === 'stor') act('buyStorage', { id: b.dataset.t });
    if (a === 'srack') act('buySpiceRack', { id: b.dataset.t });
    if (a === 'annex') act('buyAnnex');
    if (a === 'exp') act('buyExport');
    if (a === 'truck') act('buyTruck');
    if (a === 'send') act('sendTruck', { m: b.dataset.t });
    if (a === 'field') act('buyField');
    if (a === 'fexpand') act('expandField');
    if (a === 'fland') act('buyFarmLand');
    if (a === 'fshelter') act('buyFieldShelter');
    if (a === 'fmach') act('buyFarmMachine', { m: b.dataset.t });
    if (a === 'seeds') act('buySeeds', { v: b.dataset.t });
    if (a === 'fvar') act('fieldVar', { v: b.dataset.t });
    if (a === 'sup') act('supplier', { sup: b.dataset.t });
    if (a === 'scvar') scVar = b.dataset.t;
    if (a === 'scsup') scSup = b.dataset.t;
    if (a === 'scsize') scSize = v;
    if (a === 'sign') act('addContract', { sup: scSup, v: scVar, n: scSize });
    if (a === 'cancelc') act('cancelContract', { i: v });
    if (a === 'rpack') rulePack = v;
    if (a === 'addrule') act('addRule', { v: scVar, below: ruleBelow, i: rulePack });
    if (a === 'delrule') act('delRule', { i: v });
    if (a === 'buy') act('buy', { s: target, t: v });
    if (a === 'up') act('upgrade', { s: target });
    sig = ''; renderPanel();
  });
}

// ---------- HUD ----------
// Visa bara nästa praktiska moment. Läs från varorna och bänkarna, så guiden
// följer spelet även om spelaren tappar en vara eller tar ut en ny potatis.
function firstBagHint(l, q, e) {
  if (payerBags(l)) return `7. Register: aim at the register and hold ${e} to take payment.`;
  if (l.payer || l.crate.length) return '7. Selling: wait at the counter for a customer to bring their bag to the register.';
  const carry = session.carry.filter((it) => itemProduct(it) === 'chips');
  const held = (n) => carry.some((it) => it.stage === n);
  if (held(5)) return `7. Selling: aim at the Stock Bags table and press ${q} to stock the chips shelf.`;
  if (G.lines[l.i].shelf?.length) return `Take a finished bag from the Bag Shelf with ${q}, then bring it to the Stock Bags table.`;
  if (hasBelt(l)) return `Start at station 1 and hold ${e} to put a potato on the belt. Follow it through the stations, then stock the chips shelf and ring up the customer.`;
  const name = ['Checking', 'Peeling', 'Slicing', 'Frying', 'Seasoning', 'Bagging'];
  const load = [
    null, 'put the checked potato on the peeling board', 'put the peeled potato on the cutting board',
    'put the slices in the fryer basket', 'put the fried chips in the seasoning bowl', 'load the seasoned chips on the bagging bench',
  ];
  const collected = [
    null, 'the peeled potato', 'the slices', 'the fried chips', 'the seasoned chips', 'the sealed bag',
  ];
  const hold = [null, 'peel the potato', 'slice the potato', 'lower the basket', 'season the chips', 'fill and seal the bag'];
  for (let k = 5; k >= 1; k--) {
    const s = l.st[k], title = `${k+1}. ${name[k]}:`;
    if (outCount(s) || s.out.length) return `${title} aim at OUT and press ${q} to collect ${collected[k]}.`;
    if (s.hung.length) return `${title} the raised basket empties automatically when OUT has room.`;
    if (s.busy || s.pin?.length || s.inQ.length) {
      if (isAuto(s)) return `${title} let the machine finish, then collect from OUT.`;
      if (k === 1 && s.peelMask) return `${title} release and hold ${e} again to clean the remaining skin.`;
      if (k === 3 && s.frying) return `${title} release ${e} when the marker reaches the green band.`;
      if (k === 4 && !spiceOk(s)) return `${title} take a jar from the spice shelf with ${q}, then hold ${e} at the shaker to refill it.`;
      if (crankTool(s)) return `${title} tap ${e} when the marker is in the green band.`;
      return `${title} aim at the work area and hold ${e} to ${hold[k]}.`;
    }
    const inputInHand = k === 1 ? carry.some((it) => it.stage === 0 && it.ok) : held(k - 1);
    if (inputInHand) return `${title} aim at the ${isAuto(s) ? 'IN tray' : 'work area'} and press ${q} to ${load[k]}.`;
    const onFloor = loose.find((it) => it.stage === k && itemProduct(it) === 'chips');
    if (onFloor) return `Pick up ${collected[k]} from the floor with ${q}.`;
  }
  const check = l.st[0];
  if (check.insp.length) return `1. Checking: aim at the OUT tray and press ${q} to collect the checked potato.`;
  if (check.cur?.wash?.checked) return `1. Checking: read the quality on the scale, then accept the potato or throw it away.`;
  if (check.cur || check.back.length) return `1. Washing: aim at the scale and hold ${e} to brush and rinse the potato.`;
  if (held(0)) return `1. Checking: aim at the scale and press ${q} to put down the potato.`;
  if (loose.some((it) => it.stage === 0)) return `Pick up the potato from the floor with ${q}.`;
  return potTotal() > 0
    ? `1. Checking: use ${q} at the potato storage by the wall to take a Russet to the scale.`
    : parcels().some(o=>o.kind==='potatoes')&&mailboxLayout(PLACE) ? 'Your potatoes have arrived. Collect them at the mailbox by the gate.' : starterResupply('sell')
      ? 'No potatoes left. Order a replacement pack of 10 Russet potatoes under Ordering → Supplies.'
      : 'Wait for the Russet delivery, then take a potato from storage by the wall.';
}
function goal() {
  if (canGoBankrupt()) return ['Out of money', 'Go to the office computer. You can declare bankruptcy under Finances if you want to end the game.'];
  const step = starterShopStep();
  const q = pad.active ? padLabel('l2') : 'Q', e = pad.active ? padLabel('r2') : 'E';
  if (!G.sold && lines[0]) return ['Sell your first bag of chips', firstBagHint(lines[0],q,e)];
  if (step === 'potatoes') return ['Order more potatoes',
    `Open the office computer with ${pad.active?padLabel('cross'):e}. In Ordering → Supplies, buy the pack of 10 Russet potatoes.`];
  if (step === 'basket') {
    const cost=price(CARRY[1].price), left=Math.max(0,cost-G.money);
    return ['Order a basket', (left ? `Earn ${money(left)} more by selling chips. Then order the basket` : `Order the basket for ${money(cost)}`)
      + ' on the office computer under Ordering → Equipment.'];
  }
  // Startmålen är klara efter beställningen. Paket och forskning finns kvar på datorn.
  if (G.shedDeed?.remaining > 0) return ['Pay off the inherited bank loan',
    'Keep making and selling chips. Pay down the loan under Finances on the office computer.'];
  return ['Run your potato factory', 'Keep making chips and growing your business at your own pace.'];
}

// Lösa föremål på golvet inom räckhåll (Next 7c)
const nearLoose = () => loose.filter((it) => Math.hypot(it.g.position.x - P.x, it.g.position.z - P.z) < 1.8).length;

// Next 21: slitage på handverktyget och taktmätaren. Markören går från vänster sedan förra trycket;
// tryck när den är i det gröna fältet.
function toolWear(s) {
  const t = toolOf(s);
  if (!t || t.w < 0.05) return '';
  return ` <span class="${t.w >= 0.8 ? 'bad' : 'dim'}">· tool ${Math.round(t.w * 100)} % worn</span>`;
}
// Strecket pendlar fram och tillbaka. Tryck E när det är i det gröna fältet.
function rhythmBar(s) {
  const x = rhythmPos(s, performance.now() / 1000).x * 100, zone = crankZone(s), lo = ((1 - zone) / 2) * 100, hi = ((1 + zone) / 2) * 100;
  return `<div class="rhy"><b style="left:${lo}%;width:${hi - lo}%"></b><i style="left:${x.toFixed(1)}%"></i></div>`;
}
// Fritösens mätare: från rått (vänster) till bränt (höger), det gröna fältet är perfekt gyllene.
function fryBar(t, ideal, z = FRY_ZONE) {
  const w = ideal * 2, x = Math.min(1, t / w) * 100, lo = ((ideal - z) / w) * 100, hi = ((ideal + z) / w) * 100;
  return `<div class="rhy fryb"><b style="left:${lo}%;width:${hi - lo}%"></b><i style="left:${x.toFixed(1)}%"></i></div>`;
}
function fryPrompt(s, fit, room, sep, svc, tail) {
  const bk = fryBaskets(s), id = (b) => fryIdealAt(s, b.it.r);
  const parts = bk.map((b, i) => !b.it ? `${i + 1}: empty` : b.down ? `${i + 1}: <span style="color:#${fryColor(b.t, id(b)).getHexString()}">${b.t.toFixed(1)} s</span>` : `${i + 1}: <span class="ok">done</span>`).join(' · ');
  let q;
  if (bk.some((b) => b.it && b.down && b.t >= id(b) * 0.8)) q = '<b>Q</b> lift the basket';
  else if (bk.some((b) => !b.it) && fit) q = '<b>Q</b> drop slices into a basket';
  else if (bk.some((b) => b.it && !b.down)) q = room ? '<b>Q</b> take the fried chips' : 'The chips are done. Your hands are full.';
  else if (bk.some((b) => b.it && b.down)) q = '<b>Q</b> lift a basket early';
  else q = 'Bring slices and press Q';
  const bars = bk.filter((b) => b.it && b.down).map((b) => fryBar(b.t, id(b), fryZone(s))).join('');
  return `${q}${sep}<span class="dim">Baskets</span> ${parts} <span class="dim">(lift when the line is in the green)</span>${toolWear(s)}${svc}${tail}${bars}`;
}

export function fryingAimPrompt(s, part) {
  const fit = session.carry.some((it) => fitsStation(it, s));
  const n = s.busy ? 1 + s.more.length : 0, cap = toolBatch(s), v=fryTechniqueView(s);
  const title = stageNameOf(productOf(s.line.i), 2), left=pad.active?'<b>D-pad ←</b>':'<b>1</b>', right=pad.active?'<b>D-pad →</b>':'<b>2</b>';
  if (part === 'in') {
    const count = s.pin.length, max = inCap(s);
    if (!max) return 'No IN tray installed. Aim at the station instead.';
    const verb = count >= max ? 'IN tray is full' : fit ? '<b>Q</b> queue portions on the IN tray' : `Bring a ${title} to the IN tray`;
    return `${verb} <span class="dim">(${count}/${max})</span>`;
  }
  if (part === 'out') {
    const out = outCount(s);
    if(v?.redip && !v.available)return 'Another player is working on the second dip.';
    if(v?.redip){
      const r=v.redip.it.fryResult;
      return `<b>Q</b> or ${left} lift the second dip in green${fryBar(r.t+v.redip.t,r.ideal,fryZone(s))}`;
    }
    const base=!out?'OUT tray: no fried portions yet':s.ready?.fryRest>0
      ? '<span class="ok">Pull and Rest: finishing on the warm tray…</span>' : (s.ready?.fryDrain?.extra>0 || s.coopFryTilting)
      ? '<span class="ok">Tilt Drain: the basket is draining…</span>' : carried()<carryCap()
      ? `<b>Q</b> collect from the OUT tray <span class="dim">(${out} ready)</span>` : 'Your hands are full';
    return base+(v?.canDip?` · ${left} Second Dip`:'')+(v?.canSwap?` · ${right} Basket Swap`:'');
  }
  const basket = n === 1 ? 'the basket' : 'the baskets';
  if (s.frying && s.busy) {
    const ideal = fryIdealAt(s, s.busy.r), time=fryObservedTime(s);
    if(v&&!v.available)return `Another player is working this fryer.${fryBar(time,ideal,fryZone(s))}`;
    const bubble = v?.bubbles ? ' <span class="ok">Bubbles are changing. Green is close.</span>' : '';
    const actions = (v?.canShake?` · ${left} shake`:'')+(v?.canPeek?` · ${right} check a chip`:'');
    const label=v?.checking?'Basket raised to check · <b>keep holding E</b> to lower again'
      : `<b>Release E</b> or <b>Q</b> to lift ${basket} in the green`;
    const split=v&&v.immersed<n?` · ${v.immersed}/${n} in the oil`:'';
    return `${label} <span style="color:#${fryColor(time, ideal).getHexString()}">${time.toFixed(1)} s</span>${split}${bubble}${actions}${fryBar(time, ideal, fryZone(s))}`;
  }
  if (s.hung.length) {
    const pct = ` <span class="dim">(${s.hung.map(it => `${itemPct(it)} %`).join(', ')})</span>`;
    return fryOutFull(s) ? `The chips are safe above the oil. Collect from OUT; the basket empties automatically${pct}` : `Automatically emptying the basket onto OUT${pct}`;
  }
  if(v?.redip)return 'A portion is in its second dip. Aim at OUT to lift it.';
  const worn = Math.round((s.data.oil || 0) * 100);
  const kind = serviceKind(s);
  const oil = kind==='filterControl' ? ` · <b>Hold E</b> to filter, release at clear: ${v?.clear||0}%<div class="pb"><i style="width:${v?.clear||0}%"></i></div>`
    : kind ? ` · <b>Hold E</b> ${kind === 'oil' ? 'change' : 'filter'} the oil <span class="dim">(${worn}% worn)</span>${s.svc ? `<div class="pb"><i style="width:${Math.round(s.svc * 100)}%"></i></div>` : ''}`
    : worn >= Math.round(CONSUME.oilBad * 100) ? ' · <span class="dim">Worn oil: order more on the computer</span>' : '';
  const guidance=v?.oil?` · Oil Check: ~${v.oil.portions} portions, ${v.oil.advice}`:'';
  const skim=v?.canSkim?` · ${left} Quick Skim`:'';
  const mode=v?.settings.some(x=>x.on)?' · '+v.settings.filter(x=>x.on).map(x=>x.label).join(' · '):'';
  const count = ` <span class="dim">(${n}/${cap} loaded)</span>`;
  const load = fit && n < cap ? '<b>Q</b> fill one basket' : !n ? `Bring a ${title} and press Q to fill a basket` : '';
  if (!n) return load + count + oil + guidance + skim;
  return `${load ? load + ' · ' : ''}<b>Hold E</b> to lower ${basket}${count}${toolWear(s)}${v?.canShake?` · ${left} shake`:''}${mode}`;
}

function slicingPrompt(s, part) {
  const auto = isAuto(s), fit = session.carry.filter((it) => fitsStation(it, s)).length;
  const n = s.busy ? 1 + s.more.length : 0, cap = toolBatch(s);
  const out = auto ? machineOutCount(s) : outCount(s);
  if (part === 'in') {
    const count = (auto ? s.inQ : s.pin).length, max = auto ? machineInCap(s) : inCap(s);
    if (!max) return 'No IN tray installed. Aim at the station instead.';
    const load = auto && s.data.tier >= 2 ? '<b>Q</b> fill the batch hopper' : '<b>Q</b> put one potato on the IN tray';
    const verb = count >= max ? 'Input is full' : fit ? load : 'Bring peeled potatoes to the IN tray';
    return `${verb} <span class="dim">(${count}/${max})</span>`;
  }
  if (part === 'out') {
    if (!out) return 'OUT tray: no slices yet';
    const refine = sliceRefineAction(s), cut = s.ready?.trimmed ? ' · trimmed portion' : '';
    const pick = carried() < carryCap() ? `<b>Q</b> take slices from the OUT tray <span class="dim">(${out} ready${cut})</span>` : 'Your hands are full';
    return pick + (refine ? ` · <b>Tap E</b> ${refine}` : '');
  }
  if (auto) return s.broken ? stationPrompt(s) : 'Automatic slicer · aim at the IN tray to load potatoes';
  const loaded = ` <span class="dim">(${n}/${cap} loaded)</span>`;
  const add = !s.prog && n < cap && fit ? '<b>Q</b> load one potato' + loaded : '';
  if (!n) return add || 'Aim here with a peeled potato and press Q';
  if (out >= outCap(s)) return 'OUT tray is full. Aim at it and press Q to take slices.';
  const hint = crankTool(s) ? '<b>Tap E</b> in the green to slice' : '<b>Hold E</b> to slice';
  const meter = crankTool(s) ? rhythmBar(s) : '';
  const pb = `<div class="pb"><i style="width:${Math.round(s.prog * 100)}%"></i></div>`;
  return (add ? add + ' · ' + hint : hint + loaded) + meter + pb;
}

function peelingPrompt(s, part) {
  const fit = session.carry.some((it) => fitsStation(it, s));
  const n = s.busy ? 1 + s.more.length : 0, cap = toolBatch(s);
  const out = outCount(s), ready = peeledReady(s);
  if (part === 'in') {
    const count = s.pin.length, max = inCap(s);
    if (!max) return 'No IN tray installed. Aim at the station instead.';
    const verb = count >= max ? 'IN tray is full' : fit ? '<b>Q</b> put potatoes on the IN tray' : 'Bring potatoes to the IN tray';
    return `${verb} <span class="dim">(${count}/${max})</span>`;
  }
  if (part === 'out') {
    if (!ready) return out ? 'Peeled potatoes are rolling out…' : 'OUT: no peeled potatoes yet';
    return carried() < carryCap() ? `<b>Q</b> take peeled potatoes <span class="dim">(${ready} ready)</span>` : 'Your hands are full';
  }
  const crank = crankTool(s);
  const loaded = ` <span class="dim">(${n}/${cap} loaded)</span>`;
  const add = !s.prog && n < cap && fit ? '<b>Q</b> load one potato' + loaded : '';
  if (out >= outCap(s)) return ready ? 'OUT is full. Aim at it and press Q to take peeled potatoes.' : 'Wait for the peeled potatoes to land.';
  if (!n) return add || 'Aim here with a potato and press Q';
  const options = peelingHint(s);
  const primary = s.peelRescue || (!crank && s.peelMask) ? options : (crank ? '<b>Tap E</b> in the green to peel' : '<b>Hold E</b> to peel') + options;
  const queued = crank && s.pin.length ? ` <span class="dim">(${s.pin.length} queued)</span>` : '';
  const feed = crank && s.prog > 0 && sk('peelqueue') && fit && s.pin.length < inCap(s) ? ' · <b>Q</b> queue next' : '';
  const meter = crank && !s.peelRescue ? rhythmBar(s) : '';
  const pb = `<div class="pb"><i style="width:${Math.round(s.prog * 100)}%"></i></div>`;
  const prompt = (add ? add + ' · ' + primary : primary + loaded) + queued + feed;
  return (pad.active ? prompt.replaceAll('<b>1</b>', '<b>D-pad ←</b>').replaceAll('<b>2</b>', '<b>D-pad →</b>').replaceAll('<b>Hold E</b>', `<b>Hold ${padLabel('r2')}</b>`).replaceAll('<b>hold E</b>', `<b>hold ${padLabel('r2')}</b>`).replaceAll('<b>Tap E</b>', `<b>Tap ${padLabel('r2')}</b>`).replaceAll('<b>Q</b>', `<b>${padLabel('l2')}</b>`) : prompt) + meter + pb;
}

const infoForSeason=(status)=>'<br>'+status;
function seasoningAimPrompt(s, part) {
  const jar = jarOf(), tub = tubOf(s), cap = seasonCapacity(s), multi = seasonCompartments(s) > 1;
  const flavorName = (f) => f === 0 ? 'Salt' : FLAVORS[f]?.n;
  const name = flavorName(tub.f) || 'Empty';
  const fit = session.carry.some((it) => fitsStation(it, s) && (spiceOk(s) || !reseason(it, s)));
  const n = s.busy ? 1 + s.more.length : 0, batch = toolBatch(s);
  const ready = seasonedReady(s), out = outCount(s);
  const status = `<span class="dim">${multi ? `Compartment ${s.data.sel+1}/3` : 'Shaker'} · ${name} · ${tub.n}/${cap} servings</span>`;
  const use = pad.active ? padLabel('r2') : 'E', grab = pad.active ? padLabel('l2') : 'Q';
  if (part === 'spiceDial') {
    const next = s.data.tubs[(s.data.sel+seasoningDialHop(s))%3];
    return status + '<br>' + (s.prog ? 'Finish seasoning this batch first.'
      : `<b>Press ${use}</b> to turn the dial · Next: ${flavorName(next.f) || 'Empty'} (${next.n}/${cap})`);
  }
  if (isSeasonRefill(part)) {
    const header = status + '<br>';
    if (!jar) return header + (spiceTotal() > 0
      ? `Aim at a jar on the spice shelf and press <b>${grab}</b>. Then <b>hold ${use}</b> here to refill.`
      : 'The spice shelf is empty. Buy salt under Ordering → Seasoning.');
    if (s.prog > 0) return header + 'Finish seasoning this batch before refilling.';
    if (refillFlavor(s) === null) return header + (multi ? 'This compartment is full. Use the dial to select another.' : 'The shaker is full.');
    const pct = s.svcTub === s.data.sel && s.svcFlavor === jar.f ? Math.round((s.svc || 0) * 100) : 0;
    const bar = `<div class="pb"><i style="width:${pct}%"></i></div>`;
    const refill = tub.n > 0 && tub.f !== jar.f ? `<br><span class="dim">The remaining ${name} goes back to the shelf.</span>` : '';
    return header + `<b>Hold ${use}</b> to refill with ${flavorName(jar.f)} <span class="dim">(${jar.n} in jar)</span>` + refill + bar;
  }
  if (part === 'in') return `<span class="dim">IN · ${s.pin.length}/${inCap(s)}</span> · ${s.pin.length >= inCap(s) ? 'Tray full' : fit ? `<b>${grab}</b> unload fried chips onto the tray` : 'Bring fried chips to queue the next batch'}`;
  if (part === 'out') {
    if(!ready)return out ? 'OUT · Portions are moving to the tray…' : 'OUT · Nothing to collect yet';
    const rec=seasoningOut(s)?.seasoningRec, taste=rec && timedSeasoning(s) && sk('taste_test');
    const left=pad.active?'D-pad ←':'1', right=pad.active?'D-pad →':'2';
    const extra=taste?` · <b>${use}</b> Taste${!rec.fixed&&sk('pinch_finish')&&seasoningAmount(rec.dose).label!=='high'?` · <b>${left}</b> Pinch Finish`:''}${!rec.fixed&&sk('blend_back')&&seasoningAmount(rec.dose).label==='high'?` · <b>${right}</b> Blend Back`:''}`:'';
    return `<span class="dim">OUT · ${ready} ready</span> · ${carried() < carryCap() ? `<b>${grab}</b> collect portions` : 'Your hands are full'}${extra}`;
  }
  if(timedSeasoning(s) && n && outCap(s)-out>=n && tub.n>=n){
    const r=s.seasoningRound, choice=seasoningChoice(s);
    const left=pad.active?'D-pad ←':'1',right=pad.active?'D-pad →':'2';
    const option=!r?`${choice.two?` · <b>${left}</b> ${s.seasonTwoPass?'Two passes selected':'Switch to two passes'}`:''}${choice.partner>=0?` · <b>${right}</b> ${choice.blend?'Double Season selected':'Double Season'}`:''}`:'';
    const pct=v=>Math.max(0,Math.min(100,v*100));
    const marker=v=>`<i class="seasonMarker" style="left:${pct(v)}%"></i>`;
    if(r && r.pid!==session.pid)return 'Another player is seasoning this batch.'+infoForSeason(status);
    const since=session.coopRole==='guest'&&r?.receivedAt?Math.min(.20,Math.max(0,(performance.now()-r.receivedAt)/1000)):0;
    if(r?.phase==='sweep'){
      const zones=r.points.map((x,i)=>`<span class="seasonBand${r.hits.includes(i)?' hit':''}" style="left:${pct(x-r.width)}%;width:${r.width*200}%"></span>`).join('');
      return `<b>Tap ${use}</b> at each green point · ${r.hits.length}/${r.points.length}${infoForSeason(status)}<div class="seasonTiming" aria-hidden="true">${zones}${marker((r.elapsed+since)/r.duration)}</div>`;
    }
    const label=r?.doses.length?'the second seasoning':name;
    const load=!r && n<batch && fit?` · <b>${grab}</b> load one portion`:'';
    if(!r) return `<span class="ok">Ready to season</span> · <b>Hold ${use}</b> to start (release first if held) · ${n} loaded${load}${option}${infoForSeason(status)}`;
    if(r.phase==='dose2') return `<span class="ok">Ready for the second seasoning</span> · <b>Hold ${use}</b> to continue${infoForSeason(status)}`;
    return `<b>Hold ${use}</b> and release in green · ${label}${option}${infoForSeason(status)}<div class="seasonTiming" aria-hidden="true"><span class="seasonBand" style="left:${pct(SEASONING.doseCenter-SEASONING.doseGreen)}%;width:${SEASONING.doseGreen*200}%"></span>${marker(s.prog+(r?.held?since*r.rate:0))}</div>`;
  }
  const add = !s.prog && n < batch && fit ? `<b>${grab}</b> load one portion` : '';
  const count = `<span class="dim">(${n}/${batch} loaded)</span>`;
  const info = '<br>' + status + (multi ? ' · Aim at the dial to switch' : '');
  if (!n) return (add ? add + ' ' + count : `Bring fried chips and press <b>${grab}</b> to load`) + info;
  const work = outCap(s) - out < n ? `Collect chips from OUT with <b>${grab}</b> to make room for the batch.`
    : tub.n < n ? `<span class="bad">${tub.n ? 'Not enough seasoning.' : 'Shaker is empty.'} Refill the shaker${multi ? ' or select a filled compartment' : ''}.</span>`
      : `<b>Hold ${use}</b> to season with ${name}`;
  return (add ? add + ' · ' : '') + work + ' ' + count + info
    + `<div class="pb"><i style="width:${Math.round(s.prog * 100)}%"></i></div>`;
}

export function checkingAimPrompt(s, part) {
  const cap = outCap(s), out = s.insp.length, inN = s.back.length, inMax = inCap(s);
  const c = session.carry, room = carried() < carryCap(), raw = c.filter((it) => it.stage === 0 && !it.ok).length;
  const pb = s.cur && !s.cur.wash?.checked ? `<div class="pb"><i style="width:${Math.round(s.prog * 100)}%"></i></div>` : '';
  if (part === 'out' || part === 'overflow') return out
    ? room ? `<b>Q</b> collect checked potatoes <span class="dim">(OUT ${out}/${cap})</span>`
      : `Hands full <span class="dim">(OUT ${out}/${cap})</span>`
    : 'OUT · Checked potatoes go here';
  if (part === 'in' || part === 'queue') {
    const n = part === 'queue' ? Math.min(raw, inMax - inN) : 1;
    if (!inMax) return 'No IN tray installed. Aim at the scale instead.';
    const hint = inN >= inMax ? 'IN tray is full. Check potatoes at the scale.' : raw
      ? `<b>Q</b> load ${n} unchecked ${n === 1 ? 'potato' : 'potatoes'}` : 'IN · Bring unchecked potatoes from storage';
    return `${hint} <span class="dim">(${inN}/${inMax})</span>`;
  }
  if (out >= cap) return 'OUT is full. Aim at it and press <b>Q</b> to collect checked potatoes.';
  if(s.cur || inN || s.washAside) {
    const hint=washingHint(s);
    return (pad.active?hint.replaceAll('<b>1</b>','<b>D-pad ←</b>').replaceAll('<b>2</b>','<b>D-pad →</b>').replaceAll('<b>E</b>',`<b>${padLabel('r2')}</b>`).replaceAll('<b>Hold E</b>',`<b>Hold ${padLabel('r2')}</b>`).replaceAll('<b>Q</b>',`<b>${padLabel('l2')}</b>`):hint)+toolWear(s)+pb;
  }
  if (raw) return pad.active?`<b>${padLabel('l2')}</b> load one potato, then <b>hold ${padLabel('r2')}</b> to brush and rinse`:'<b>Q</b> load one potato, then <b>hold E</b> to brush and rinse';
  return `Scale · Bring unchecked potatoes from storage <span class="dim">(${potTotal()} available)</span>`;
}
const bagHTML = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function bagTechniquePrompt(s) {
  if (!bagRoundAt(s)) return '';
  const b = s.bagRound, n = s.busy && !s.more.length && s.prog <= .2;
  const one = pad.active ? '◀' : '1', two = pad.active ? '▶' : '2';
  if (!b) return n ? (sk('steady_pour') ? ` · <b>${one}</b> Steady Pour` : '') +
    (sk('flat_fold') ? ` · <b>${two}</b> prepare seam` : '') : '';
  if (!bagActorFree(s)) return 'Bagging · another player is working here';
  const queued = b.queued ? ' · Next pouch ready' : sk('next_bag') && hasResearch('bag_holder') ? ` · <b>${two}</b> queue next pouch` : '';
  if (b.phase === 'fill') {
    if (!b.pid && !sk('steady_pour')) return `<b>${one}</b> return the chips to the tray and use normal bagging`;
    const { stopMin, stopMax, travelMax } = BAG_TECH, fill = pourResult(b.travel);
    const good = b.travel >= stopMin && b.travel <= stopMax, grams = s.busy?.r?.bag === 'maxi' ? 300 : 150;
    return `<b>Hold E</b> to pour, release in the green <span class="dim">(${Math.round(fill.amount*grams)}/${grams} g)</span> · <b>${one}</b> angle: ${b.angle}${queued}` +
      `<div class="bagTiming" aria-label="Pour toward the green target">
        <span style="left:${100*stopMin/travelMax}%;width:${100*(stopMax-stopMin)/travelMax}%"></span>
        <i style="left:${100*b.travel/travelMax}%;background:${good?'#80e1a1':b.travel>stopMax?'#f48366':'#f8e394'}"></i>
      </div>`;
  }
  if (b.phase === 'preparing') return `<b>Hold E</b> to fill and expose the seam${queued}`;
  if (!b.armed) return `Release <b>E</b> to inspect the seam before sealing`;
  const crease = !b.flat && (creasedBag(s.busy) || b.travel > BAG_TECH.stopMax);
  return `<b>Hold E</b> to seal · ${!crease ? '<span class="ok">flat seam</span>' : '<span class="dim">crease in seam</span>'}` +
    (b.spill > 0 ? ` · ${sk('tray_recovery') && s.prog <= .74 ? `<b>${one}</b> recover` : 'Spill:'} ${Math.round(b.spill*(s.busy?.r?.bag==='maxi'?300:150))} g on tray` : '') +
    (sk('flat_fold') && crease && s.prog <= .74 ? ` · <b>${two}</b> straighten fold` : '');
}
export function baggingAimPrompt(s, part) {
  const out = outCount(s), cap = outCap(s), c = session.carry;
  const match = c.filter((it) => fitsStation(it, s)), fit = match.length;
  if (part === 'out') {
    if (!out) return 'OUT · Sealed bags go here';
    const seal=s.ready?.seal, one=pad.active?'◀':'1', two=pad.active?'▶':'2';
    const check = bagRoundAt(s) && sk('seal_check') ?
      (seal?.checked ? (seal.weak ? ' · <span class="bad">weak seal</span>' : ' · <span class="ok">seal intact</span>') : ` · <b>${one}</b> check first bag`) +
      (seal?.checked && seal.weak && sk('reseal') ? ` · <b>${two}</b> ${seal.short?'rebag and reseal':'reseal'}` : '') : '';
    return (carried() < carryCap() ? `<b>Q</b> collect sealed bags` : 'Hands full') +
      ` <span class="dim">(OUT ${out}/${cap})</span>` + check;
  }
  if (part === 'in') {
    const n = s.pin.length, max = inCap(s);
    if (!max) return 'No IN tray installed. Aim at the packing station instead.';
    const hint = n >= max ? 'The IN tray is full' : fit ? `<b>Q</b> queue ${Math.min(fit, max - n)} ${Math.min(fit, max - n) === 1 ? 'portion' : 'portions'}` : 'IN · Bring seasoned chips';
    return `${hint} <span class="dim">(${n}/${max})</span>`;
  }
  const b = toolBatch(s), n = s.busy ? 1 + s.more.length : 0;
  if (out >= cap) return 'OUT is full. Aim at it and press <b>Q</b> to collect sealed bags.';
  const size = s.busy ? (s.busy.r?.bag === 'maxi' ? 'Maxi' : 'Regular') : '';
  const pb = `<div class="pb"><i style="width:${Math.round(s.prog * 100)}%"></i></div>`;
  const tech = bagTechniquePrompt(s);
  if (s.bagRound && tech) return tech + pb;
  const plus = fit && !s.prog && n < b ? ' <span class="dim">·</span> <b>Q</b> add one portion' : '';
  if (crankTool(s) && n) {
    const idle = performance.now() / 1000 - (s.lastCrank || -9) > 1.5, r = s.rhy;
    const timing = idle || !r ? '' : r.hit ? ' <span class="ok">hit!</span>' : r.early ? ' <span class="bad">too early</span>' : ' <span class="bad">too late</span>';
    return `<b>Tap E</b> in the green to seal <span class="dim">(${n}/${b} loaded)</span>${timing}${plus}${tech}${toolWear(s)}${rhythmBar(s)}${pb}`;
  }
  if (n) {
    const i = paseStep(s.prog);
    return `<b>Hold E</b> ${PASE_STEPS[i][1]} <span class="dim">(${size} · step ${i + 1}/${PASE_STEPS.length})</span>${tech}${pb}`;
  }
  return (fit ? '<b>Q</b> load one portion of seasoned chips' : 'Bagging · Bring seasoned chips and load a portion with <b>Q</b>') + (s.bagPrimed ? ' · Open pouch ready' : '');
}
export function shopAimPrompt(s, part) {
  const n = s.line.crate.length, nb = payerBags(s.line);
  if (part === 'in') {
    const rid=restockChoice(), options=restockOptions();
    const count = Math.min(CRATE_SIZE - n, session.carry.filter((it) => it.stage === 5 && (!rid||it.r?.id===rid)).length);
    const filter=sk('targeted_restock')&&options.length?`<br><b>${pad.active?'◀ / ▶':'1 / 2'}</b> restock: ${rid?bagHTML(recipeById(rid).n):'all carried flavours'}`:'';
    return (n >= CRATE_SIZE ? 'The chips shelf is full' : count
      ? `<b>${pad.active?padLabel('l2'):'Q'}</b> stock ${count} sealed ${count === 1 ? 'bag' : 'bags'} <span class="dim">(${n}/${CRATE_SIZE})</span>`
      : `Chips shelf · Bring sealed bags <span class="dim">(${n}/${CRATE_SIZE})</span>`)+filter;
  }
  return nb ? `<b>Hold E</b> ring up ${nb} ${nb === 1 ? 'bag' : 'bags'} for ${money(payerSum(s.line))}<div class="pb"><i style="width:${Math.round(s.prog * 100)}%"></i></div>`
    : 'Register · No customer waiting to pay';
}

function promptText() {
  const s = session.target;
  if (session.panel || session.mode === 'tour') return '';
  if(s?.homeOven)return ovenPrompt(G.homeOven||freshHomeOven(),G.time,session.carry.some(it=>it.stage===2&&!it.cellarStep&&!it.r?.product));
  if(s?.homeDoor)return s.prompt||'<b>E</b> '+(s.open?'close':'open')+' '+(s.name||'front door');
  if(P.exploring)return '';
  if(s?.mailbox&&!session.look){const n=parcels().length;return n?`<b>Q</b> collect ${n} deliver${n===1?'y':'ies'}`:'No deliveries waiting';}
  if(s?.backroom)return '<b>E</b> open '+s.name;
  if(s?.cellar&&!session.look){
    const r=cellarRec(G,s.i),part=s.part,d=extraDef(s.i);
    if(part==='in'){
      if(d&&r?.phase==='in'){
        const n=1+(r.extra?.length||0),cap=extraCapacity(G,d);
        return session.carry.some(it=>cellarAccepts(s.i,it))&&n<cap?`IN · <b>Q</b> load another batch (${n}/${cap})`:`<b>Q</b> take back loaded batch (${n}/${cap})`;
      }
      return r?.phase==='in'?'<b>Q</b> take back the loaded batch':r?'IN tray occupied · clear the OUT tray first':'IN · <b>Q</b> load '+CELLAR_MATERIALS[s.i];
    }
    if(part==='out')return r?.phase==='out'?'<b>Q</b> collect '+CELLAR_MATERIALS[s.i+1]+(d?' · '+(1+(r.extra?.length||0))+' ready':''):'OUT · nothing ready';
    if(s.i===4&&!r&&session.carry.some(it=>it.cellarStep===5&&it.stage===5))return '<b>E</b> pack bottle · '+(G.cellarPacking?.partial?.length||0)+'/'+CELLAR_CARTON_SIZE+' · '+(G.cellarPacking?.cartons?.length||0)+' cartons ready';
    if(d&&r?.phase==='work'&&r.extraRound){
      const m=r.extraRound,p=me(),count=1+(r.extra?.length||0),recover=extraHas(p,d,d.idx===2?'revisit':'retry');
      const dots=m.entries.map((v,i)=>`<span class="extraCue ${v===1?'done':v===0?'miss':''}">${d.labels[i]}${v===1?' ✓':v===0&&(extraHas(p,d,'sense')||extraHas(p,d,'read'))?' !':''}</span>`).join('');
      if(d.idx===2){
        const pct=Math.round(fermentationProgress(m,G.time)*100);
        return `<div class="mashPrompt"><b>${d.name} · ${count} batch${count===1?'':'es'}</b><div class="extraCues">${dots}</div><div class="extraMeter"><i style="width:${pct}%"></i>${[25,50,75].map(x=>`<em style="left:${x}%"></em>`).join('')}</div><b>E</b> ${pct>=100?'finish batch':'inspect checkpoint'}${extraHas(p,d,'read')?' · '+Math.max(0,Math.ceil(m.duration-(G.time-m.start)))+'s':''}${recover?' · '+(pad.active?padGlyph('l1'):'<b>3</b>')+' revisit':''}</div>`;
      }
      const v=cueView(d,m,p,G.time),complete=v.cue<0;
      const pct=Math.round(v.marker*100),left=Math.max(0,(v.center-v.width)*100),w=Math.min(100-left,v.width*200);
      return `<div class="mashPrompt"><b>${d.name} · ${count} batch${count===1?'':'es'}</b><div class="extraCues">${dots}</div>${complete?'':`<div class="extraMeter cueMeter"><em style="left:${left}%;width:${w}%"></em><span style="left:${pct}%"></span></div>`}<b>E</b> ${complete?'finish batch':'match '+d.labels[v.cue]}${extraHas(p,d,'read')&&!complete?' · '+pct+' / '+Math.round(v.center*100):''}${recover?' · '+(pad.active?padGlyph('l1'):'<b>3</b>')+' retry':''}</div>`;
    }
    if(s.i===0&&r?.phase==='work'&&r.mash){
      const m=r.mash,p=me(),known=mashHas(p,'mash_read'),complete=mashComplete(m);
      const bars=m.fill.map((n,i)=>`<span class="mashZone ${i===m.zone?'current':''} ${m.excess[i]?'excess':''}"><i style="width:${n/MASH_TARGET*100}%"></i><b>${i+1}${known?' · '+n+'/'+MASH_TARGET:''}</b></span>`).join('');
      return `<div class="mashPrompt"><b>${MASH_TIERS[m.tier-1].name}</b><div class="mashZones">${bars}</div><b>${pad.active?'◀ / ▶':'1 / 2'}</b> select zone · <b>E</b> ${complete?'finish batch':'press'}${mashHas(p,'mash_fold')?' · '+(pad.active?padGlyph('l1'):'<b>3</b>')+' correct':''}${known?' · excess penalty '+Math.round(mashPenalty(m)*100)+'%':''}</div>`;
    }
    if(s.i===1&&r?.phase==='work'&&r.convert){
      const m=r.convert,p=me(),known=convertHas(p,'convert_read'),complete=convertComplete(m);
      const bars=m.dials.map((n,i)=>`<div class="convertDial ${i===m.zone?'current':''}"><b>${i+1}${known?' · '+n+'→'+m.targets[i]:''}</b><span>${Array.from({length:CONVERT_MARKS},(_,j)=>`<i class="${j===m.targets[i]?'goal ':''}${j===n?'marker ':''}">${j===n?'●':'·'}</i>`).join('')}</span>${m.faults[i]?'<em>!</em>':''}</div>`).join('');
      return `<div class="mashPrompt"><b>${CONVERT_TIERS[m.tier-1].name}</b><div class="convertDials">${bars}</div><b>${pad.active?'◀ / ▶':'1 / 2'}</b> select dial · <b>E</b> ${complete?'finish batch':'adjust'}${convertHas(p,'convert_back')?' · '+(pad.active?padGlyph('l1'):'<b>3</b>')+' correct':''}${known?' · fault penalty '+Math.round(convertPenalty(m)*100)+'%':''}</div>`;
    }
    if(r?.phase==='work'){
      const pct=Math.max(0,Math.min(100,Math.round((1-(r.until-G.time)/CELLAR_STATIONS[s.i].seconds)*100)));
      return 'Processing batch… <div class="pb"><i style="width:'+pct+'%"></i></div>';
    }
    return r?.phase==='in'?'<b>E</b> start batch':r?.phase==='out'?'Batch ready · collect from OUT':'Load the IN tray first.';
  }
  if(s?.bunker){
    if(s.exit)return '<b>E</b> climb up to the field shed';
    if(bunkerBuilt(G))return '<b>E</b> climb down';
    if(Number.isFinite(G.rumour?.excavateAt))return `Excavation underway · ${Math.max(0,Math.ceil(G.rumour.excavateAt-G.time))} s`;
    const c=price(BUNKER.price);return G.money<c?`Excavation · need ${money(c)}`:`<b>E</b> excavate · ${money(c)}`;
  }
  if(s?.seasoningLab)return '<b>E</b> open Seasoning Lab';
  if(s?.prototypeBench)return '<b>E</b> open Prototype Bench';
  const lk = session.look;
  const jt = lk && lk.jar ? jarLookTxt(lk) : null;
  const lkTxt = !lk ? '' : jt !== null ? jt : carried() < carryCap() ? `<b>Q</b> pick up the ${stageName(lk)} <span class="dim">(${itemPct(lk)} %)</span>` : `Your hands are full <span class="dim">(${stageName(lk)}, ${itemPct(lk)} %)</span>`;
  if (lk) return lkTxt; // Q och L2 tar det man tittar på först
  const transfer = inventoryTransferAt(s, session.sliceAim), running = session.inventoryTransfer;
  if (running && running.s === s) {
    const pct = Math.round((running.progress ?? running.n / running.total) * 100);
    const title = s.trash ? 'Throwing away' : s.store ? (running.taking ? 'Picking up potatoes' : 'Putting back potatoes') : running.taking ? 'Unloading the OUT tray' : 'Loading the IN tray';
    return `<b>Hold ${running.part === 'storeReturn' ? 'E' : 'Q'}</b> · ${title} <span class="dim">(${running.n}/${running.total})</span><div class="pb" role="progressbar" aria-label="${title}" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`;
  }
  if (s?.trash) {
    const it = session.carry[worstTrash(session.carry)];
    return it ? `<b>Q</b> throw away the ${stageName(it)} <span class="dim">(${itemPct(it)} %)</span>${transfer.count > 1 ? ` · <b>Hold Q</b> throw away all ${transfer.count}` : ''}` : 'Bring a bad batch here to throw it away';
  }
  if (transfer?.count && !s.store) {
    const verb = transfer.taking ? 'take' : 'load', label = transfer.taking ? 'OUT' : 'IN';
    return `${label} · <b>Q</b> ${verb} one${transfer.count > 1 ? ` · <b>Hold Q</b> ${verb} ${transfer.count}` : ''}`;
  }
  if (s && session.sliceAim && aimedChecking(s)) return checkingAimPrompt(s, session.sliceAim);
  if (s && session.sliceAim && aimedBagging(s)) return baggingAimPrompt(s, session.sliceAim);
  if (s && session.sliceAim && aimedShop(s)) return shopAimPrompt(s, session.sliceAim);
  if (!s && aimedChecking(session.lookAway)) return 'Move closer. Aim at the IN tray, scale or OUT tray.';
  if (!s && aimedBagging(session.lookAway)) return 'Move closer. Aim at the bagging station or a tray.';
  if (!s && aimedShop(session.lookAway)) return 'Move closer. Aim at the chip shelf to stock it or at the register to ring up.';
  if (s && session.sliceAim && aimedFrying(s)) return fryingAimPrompt(s, session.sliceAim);
  if (!s && aimedFrying(session.lookAway)) return 'Move closer. Aim at a fryer basket or tray.';
  if (s && session.sliceAim && aimedSeasoning(s)) return seasoningAimPrompt(s, session.sliceAim);
  if (!s && aimedSeasoning(session.lookAway)) return 'Move closer. Aim at the bowl, the shaker or a tray.';
  if (s && session.sliceAim && aimedPeeling(s)) return peelingPrompt(s, session.sliceAim);
  if (!s && aimedPeeling(session.lookAway)) return 'Move closer and aim at the peeler or one of its trays';
  if (s && session.sliceAim && aimedSlicing(s)) return slicingPrompt(s, session.sliceAim);
  if (!s && aimedSlicing(session.lookAway)) return 'Move closer and aim at the slicer, IN tray or OUT tray';
  if (!s && session.lookAway?.pack) return 'Move closer. Aim directly at the carton.';
  if (!s && session.lookAway) return `Look at the ${session.lookAway.bagShelf ? 'shelf' : 'table'} to work here`; // Otto: man måste titta mot bordet
  return stationPrompt(s);
}
// Otto 2026-12-15: burken man tittar på (gul ring). Ingen kvalitet, bara smak och portioner.
function jarLookTxt(lk) {
  const j = jarOf(), nm = FLAVORS[lk.f].n, sv = Math.min(SPICE_JAR, spiceOf(lk.f)), grab = pad.active ? padLabel('l2') : 'Q';
  if (j && j.f === lk.f) return `<b>${grab}</b> put the ${nm} jar back`;
  if (j) return `<b>${grab}</b> swap your ${FLAVORS[j.f].n} jar for ${nm} <span class="dim">(${sv} servings)</span>`;
  return carried() < carryCap() ? `<b>${grab}</b> take the jar of ${nm} <span class="dim">(${sv} servings)</span>` : 'Put down what you are carrying to free one slot for the seasoning jar.';
}
// Otto 2026-12-15: väljaren (pick.js) vid skärstationen och kryddstationen, eller null.
function pickData(s) {
  if (!s || s === 'office' || session.panel || !s.line) return null;
  if (slicerCut(s)) {
    const cuts = knownParts().cut, cut = slicerCut(s);
    if (cuts.length < 2) return null;
    return { key: `cut:${s.line.i}:${cuts}:${cut}`, at: `cut${s.line.i}:${cut}`, items: cutItems(cuts), sel: cuts.indexOf(cut), label: `${CUTS[cut].n} cut` };
  }
  if (fryerFry(s)) { // Otto 2026-12-16
    const frs = knownParts().fry, fr = fryerFry(s);
    if (frs.length < 2) return null;
    return { key: `fry:${s.line.i}:${frs}:${fr}`, at: `fry${s.line.i}:${fr}`, items: fryItems(frs), sel: frs.indexOf(fr), label: `${FRIES[fr].n} <span class="dim">${+(FRY_IDEAL * FRIES[fr].t).toFixed(1)} s</span>` };
  }
  if (s.k === 4 && !aimedSeasoning(s) && productOf(s.line.i) === 'chips') {
    const t = tubOf(s), ok = spiceOk(s);
    return { key: `tub:${s.line.i}:${JSON.stringify(s.data.tubs)}:${s.data.sel}`, at: `tub${s.line.i}:${s.data.sel}`, items: tubItems(s), sel: s.data.sel,
      label: `Tub ${s.data.sel + 1}: ${ok ? `${FLAVORS[t.f].n} <span class="dim">${t.n}/${CONSUME.hopper}</span>` : 'empty'}` };
  }
  return null;
}
function stationPrompt(s) {
  if (!s) {
    const n = nearLoose(), c = session.carry;
    const worst = c.length ? c.reduce((a, b) => (b.q < a.q ? b : a)) : null;
    const drop = worst ? `<b>Q</b> put the ${stageName(worst)} on the floor <span class="dim">(${itemPct(worst)} %, the worst first)</span>` : '';
    return n && !drop ? '<span class="dim">Look at something on the floor to pick it up</span>' : drop;
  }
  if (s === 'office') { const n = mailboxLayout(PLACE)?0:parcels().length; return n ? `<b>Q</b> pick up ${n} deliver${n > 1 ? 'ies' : 'y'} · <b>E</b> use the office computer` : '<b>E</b> use the office computer'; }
  if (s.store) {
    const u = STORAGE_UNITS[s.id], items = binItems(G, s.k), n = items.length, put = inventoryTransferAt(s, 'storeReturn').count, take = inventoryTransferAt(s, null).count;
    const stock = `<span class="dim">${n} / ${u.cap}${n ? ` · ${binVarieties(items)}` : ' · Empty'}</span>`;
    const actions = [take ? '<b>Q</b> take' + (take > 1 ? ' · <b>Hold Q</b> take more' : '') : '',
      put ? '<b>E</b> put back' + (put > 1 ? ' · <b>Hold E</b> put back more' : '') : ''].filter(Boolean).join(' · ');
    return actions ? `${stock} · ${actions}` : stock;
  }
  if (s.spiceRack) { // Next 24: kryddburkar på hyllan
    const j = jarOf(), f = wantedSpice(0), n = spiceTotal(), grab = pad.active ? padLabel('l2') : 'Q';
    if (j) return `Carrying a jar of ${FLAVORS[j.f].n} (${j.n}) · <b>${grab}</b> ${FLAVORS.some((x, k) => k > j.f && !x.none && spiceOf(k) > 0) ? 'swap for the next flavour' : 'put it back'} <span class="dim">· or look at a jar</span>`;
    if (f === null) return `${SPICE_RACKS[s.id].n}: no seasoning. Order it at the office computer (Ordering → Seasoning).`;
    if (carried() >= carryCap()) return 'Put down what you are carrying to free one slot for the seasoning jar.';
    return `<b>${grab}</b> take a jar of ${FLAVORS[f].n} <span class="dim">(${spiceOf(f)} servings · ${n} of ${spiceCap()} on the shelves)</span> · Aim at a jar to pick a different flavour`;
  }
  if(s.plot){
    const d=G.field.plots[s.i],v=farmView(s.i);if(!d||!v)return '';
    const action={plant:'set seed potato',water:'water the plot',harvest:'lift potatoes',recover:'recover missed potatoes'}[v.kind];
    const key=pad.active?padLabel('r2'):'E', left=pad.active?'◀':'1',right=pad.active?'▶':'2',third=pad.active?padLabel('l1'):'3';
    if(v.droneBusy)return 'Harvest Drone is collecting this plot.';
    if(v.work&&v.work.pid!==session.pid)return 'Another player is working on this plot.';
    if(v.kind==='plant'&&!canPlant())return 'The ground is frozen. Plant again in spring.';
    if(v.kind==='plant'&&!v.v)return 'No seed potatoes. Order them at the office computer.';
    const crop=d.v?`${VARIETIES[d.v].n} · ${growth(d)>=1?'Ready to harvest':Math.round(growth(d)*100)+'% grown'} · ${v.soil}${v.exact?' ('+Math.round(v.moisture*100)+'% moisture · '+Math.round(v.stress*100)+'% stress)':''}`:v.kind==='recover'?`${v.leftovers} missed potatoes`:`${VARIETIES[v.v].n} · ${seedsOf(v.v)} seeds`;
    const w=v.work||{p:0,...v.timing},p=Math.min(100,w.p/1.35*100),lo=(w.target-w.width)/1.35*100,hi=(w.target+w.width)/1.35*100;
    const bar=`<div style="height:12px;position:relative;background:#322f27;border:1px solid #806c4c;border-radius:4px;margin-top:5px"><span style="position:absolute;background:#5a9a54;left:${lo}%;width:${hi-lo}%;height:100%"></span><span style="position:absolute;background:#ffe06a;height:100%;width:4px;left:${p}%"></span></div>`;
    const opt=[v.options.selection?`<b>${left}</b> select seed`:'',v.options.twin?`<b>${right}</b> twin planting: ${v.twin?'ON':'OFF'}`:'',v.options.seed?`<b>${right}</b> save seed: ${v.seed?'ON':'OFF'}`:'',v.options.clean?`<b>${third}</b> clean harvest: ${v.clean?'ON':'OFF'}`:''].filter(Boolean).join(' · ');
    const waterOkay=v.kind==='water'&&v.moisture>.82&&v.stress<.15;
    return `${crop}<br>${waterOkay?'Watering not needed now.':`<b>Hold ${key}</b> to ${action}, release in the green zone.${bar}`}${opt?'<br>'+opt:''}`;
  }
  if (s.bagShelf) { // lasthyllan (Otto)
    const shelf=G.lines[s.line.i].shelf||[], n=shelf.length, reserved=shelf.filter(b=>b.reserved).length;
    const bags=session.carry.filter(it=>it.stage===5), chips=bags.some(it=>it.r&&!PRODUCT_RECIPES[it.r.id]), q=pad.active?padLabel('l2'):'Q';
    const extra=(reserved?`<br><span class="dim">${reserved} set aside for cartons (gold tags)</span>`:'')+
      (sk('reserve_stock')&&(chips&&n<BAG_SHELF.cap||reserved&&!bags.length)?`<br><b>${pad.active?'▶':'2'}</b> ${bags.length?'set chip bags aside for cartons':'collect the set-aside bags'}`:'');
    if (bags.length) return (n>=BAG_SHELF.cap?`The bag shelf is full <span class="dim">(${n}/${BAG_SHELF.cap})</span>`:`<b>${q}</b> put ${Math.min(bags.length,BAG_SHELF.cap-n)} on the shelf <span class="dim">(${n}/${BAG_SHELF.cap})</span>`)+extra;
    return (n>reserved?`<b>${q}</b> take regular bags <span class="dim">(${n-reserved} here)</span>`:`Bag shelf · <b>${q}</b> store finished bags here`)+extra;
  }
  if (s.pack) { // Otto 2026-12-16: påsarna läggs med Q direkt i kartongen
    const N = CARTON.size, n = boxCount(s.line), rid = boxRecipe(s.line), pk = s.line.pk || { step: 0 }, st = pk.step || 0;
    const bags = session.carry.filter((it) => it.stage === 5).length;
    const check = cartonSkillView(s.line), one = pad.active ? '◀' : '1', two = pad.active ? '▶' : '2', three = pad.active ? padLabel('l1') : '3';
    const extra = check ? (check.check ? `<br><b>${one}</b> ${check.selected?'next bag':'inspect weakest bag'}` : '') +
      (check.selected ? ` · Selected #${check.selected[0]+1}: ${check.selected[1]}% · Weakest #${check.weakest[0]+1}: ${check.weakest[1]}% · Grade ${check.grade}` : '') +
      (check.selected && check.swap && bags ? ` · <b>${two}</b> swap bag` : '') +
      (check.orders ? `<br><b>${three}</b> ${check.match?'next order':'check wholesale order'}` : '') +
      (check.match ? ` · ${bagHTML(check.match.buyer)} · ${bagHTML(recipeById(check.match.rid).n)} · min. grade ${check.match.target} · ${!check.match.recipe?'wrong recipe':n < N?`${n}/${N}, estimated grade ${check.grade}`:check.match.ready?'matches':`grade ${check.grade} too low`}` : '') : '';
    const sellNote = `<br><span class="dim">Packed cartons: ${cartonTotal()} in storage · sell them on the office computer (Sales → Orders or Export)</span>`;
    const pb = `<div class="pb"><i style="width:${Math.round((st / packSteps()) * 100)}%"></i></div>`;
    if (pk.done > .45 && pk.lastRid) return `<b>Ready to ship</b> · ${recipeById(pk.lastRid).n}${sellNote}`;
    if (n >= N) return `<b>Hold E</b> to ${st <= N + 1 ? 'close and tape the carton' : 'finish taping'} <span class="dim">(${recipeById(rid).n} · ${N}/${N} bags)</span>${extra}${sellNote}${pb}`;
    if (n) return `${bags ? '<b>Q</b> put bags in the carton' : '<b>Q</b> take the bags back out'} <span class="dim">(${recipeById(rid).n}, ${n}/${N} bags · one recipe per carton)</span>${extra}${sellNote}${pb}`;
    if (bags) return `<b>Q</b> put bags straight in a carton <span class="dim">(${N} bags of one recipe)</span>${sellNote}`;
    return (st ? 'Packing table: the carton is folded. ' : '<b>Hold or tap E</b> fold a carton · ') + `Carry finished bags here and press <b>Q</b> to put them in <span class="dim">(${N} bags of one recipe)</span>${sellNote}`;
  }
  const c = session.carry, room = carried() < carryCap(), belt = hasBelt(s.line);
  const fit = c.filter((it) => fitsStation(it, s)).length;
  const sep = ' <span class="dim">·</span> ';
  const nm = (k) => stageNameOf(productOf(s.line.i), k);
  let tail = ' <span class="dim">· F info</span>';
  // Otto 2026-12-15: vid skärstationen och kryddstationen visar HUD:n hur man stegar mellan valen: 1 ◀ val ▶ 2
  // Otto 2026-12-15: vid kryddstationen står det alltid vad som ligger i trumman
  const unsalted = s.k === 4 ? c.filter((it) => reseason(it, s)).length : 0;
  if (s.broken && isAuto(s)) {
    const pn = PARTS[s.part].n.toLowerCase();
    return `<b>Stopped:</b> worn-out ${pn} · <b>F</b> station info → Service hatch${partsInStock(s.part)?'': ' · no spare in storage'}`;
  }
  if(s.data.repairJob)return '<b>Service in progress</b> · open station info to continue or cancel.';
  // Next 15: krydda och olja
  const need = serviceKind(s), sbar = `<div class="pb"><i style="width:${Math.round((s.svc || 0) * 100)}%"></i></div>`;
  if (s.k === 4 && !spiceOk(s) && (!s.busy || isAuto(s))) { // tom trumma: chipsen blir osaltade, men linjen går
    const f = refillFlavor(s);
    const re = unsalted ? `, then put the ${unsalted} unsalted back in to season them` : '';
    const other = s.data.tubs.findIndex((x) => x.n > 0);
    return f !== null ? `${refillTxt(s)} <span class="dim">(${jarOf().n} servings in the jar${re})</span>${sbar}${tail}`
      : other >= 0 ? `Tub ${s.data.sel + 1} is empty, so the chips come out unsalted. Step with <b>1</b> and <b>2</b> to the ${FLAVORS[s.data.tubs[other].f].n} tub, or fill this one from a jar.${tail}`
      : spiceTotal() ? `The spice tubs are empty, so the chips come out unsalted. Get a seasoning jar from the spice shelf with <b>Q</b>${re}.${tail}`
      : `The spice tubs are empty, so the chips come out unsalted. Buy seasoning under Ordering → Seasoning.${tail}`;
  }
  const wear = s.k === 3 ? s.data.oil || 0 : 0;
  const oilTxt = s.k === 3 ? ` <span class="${wear > CONSUME.oilBad ? 'bad' : 'dim'}">· oil ${Math.round(wear * 100)} % worn</span>` : '';
  const svc = need === 'oil' ? `${sep}<b>Hold E</b> change the oil${oilTxt}${s.svc ? sbar : ''}` : need === 'filter' ? `${sep}<b>Hold E</b> filter the oil${oilTxt}${s.svc ? sbar : ''}`
    : need === 'refill' ? `${sep}${refillTxt(s)}${s.svc ? sbar : ''}` : s.k === 3 && wear > CONSUME.oilBad ? `${sep}Worn oil, buy more at the office${oilTxt}` : '';
  if (isAuto(s)) { // maskin: IN- och OUT-bord utan band
    let q = '';
    if (!belt && s.out.length && room) q = `${sep}<b>Q</b> take from the <span style="color:#6fdc8f">OUT table</span> <span class="dim">(${s.out.length})</span>`;
    else if (!belt && fit && s.k > 0 && s.k < 6) q = `${sep}<b>Q</b> put ${fit} on the <span style="color:#6fb0ff">IN table</span>`;
    if (s.k === 6 && payerBags(s.line)) return shopPrompt(s, fit, sep, tail);
    else if (s.k === 6 && fit) q = `${sep}<b>Q</b> put ${fit} on the chips shelf`;
    return `${s.d.name}: ${TIERS[s.data.tier].n} machine, level ${s.data.lvl + 1}${s.k === 6 ? ` · ${s.line.crate.length} bags on the chips shelf` : ''}${q}${svc}${tail}`;
  }
  const bar = `<div class="pb"><i style="width:${Math.round(s.prog * 100)}%"></i></div>`;
  if (isTank(s)) { // Next 26: jäskaret på vodkalinjen
    const n = s.busy ? 1 + s.more.length : 0, cap = toolBatch(s), T = s.data.tank, out = [];
    if (s.ready) out.push(room ? `<b>Q</b> take the buckets of fermented mash <span class="dim">(${outCount(s)})</span>` : 'The fermented mash is ready. Your hands are full.');
    if (T) { const left = tankLeft(s), tot = PRODUCTS.vodka.ferment * DAY_LENGTH; out.push(`Fermenting ${T.q.length} bucket${T.q.length > 1 ? 's' : ''} of mash · ready in ${Math.ceil(left / 60)} min <div class="pb"><i style="width:${Math.round((1 - left / tot) * 100)}%"></i></div>`); }
    if (fit && n < cap && !belt) out.push(`<b>Q</b> put mash in the tank <span class="dim">(${n}/${cap})</span>`);
    if (n && !T) out.push(`<b>Hold E</b> seal the tank and start fermenting <span class="dim">(${n}/${cap} buckets, ${PRODUCTS.vodka.ferment} days)</span>`);
    else if (n) out.push(`<span class="dim">${n} bucket${n > 1 ? 's' : ''} waiting for the tank</span>`);
    return (out.length ? out.join(sep) : `Fermenting tank: bring potato mash and press Q to fill it <span class="dim">(0/${cap})</span>`) + tail;
  }
  if (s.k === 0) {
    const v = lineRecipe(s.line.i).variety, vn = v === 'russet' ? '' : VARIETIES[v].n + ' ', stock = `<span class="dim">(${potStock(v)} ${vn}in storage)</span>`;
    const n = s.insp.length, cbar = s.cur ? bar : '';
    // kontrollbordet: håll E för att väga och kontrollera, Q tar de kontrollerade (eller en okontrollerad ur lagret)
    const check = belt ? '' : n >= outCap(s) ? 'The tray is full' : s.cur ? '<b>Hold E</b> check the potato on the scale'
      : (s.back && s.back.length) ? `<b>Hold E</b> check a potato <span class="dim">(sorts out bad ones, +${Math.round((INSPECT.bonus - 1) * 100)} % quality)</span>` : '';
    const unc = belt ? 0 : session.carry.filter((it) => it.stage === 0 && !it.ok && !it.fresh).length, nb = s.back ? s.back.length : 0;
    const free = inCap(s) - nb;
    if (unc && free > 0) return `<b>Q</b> put ${Math.min(unc, free)} unchecked potato${unc > 1 ? 'es' : ''} on the bench <span class="dim">(room for ${free})</span>${nb || s.cur ? `${sep}<b>Hold E</b> check the potatoes on the bench` : ''}${tail}${cbar}`;
    if (unc && n && room) return `The bench is full${sep}<b>Q</b> take ${n} checked${sep}<b>Hold E</b> check more${tail}${cbar}`;
    if (unc) return `The bench is full${n >= outCap(s) ? ' and so is the tray' : ''}${n < outCap(s) ? `${sep}<b>Hold E</b> check the potatoes on it` : `${sep}Put something down to take the checked ones`}${tail}${cbar}`;
    if (nb && !s.cur && n < outCap(s)) return `<b>Hold E</b> check the ${nb} potato${nb > 1 ? 'es' : ''} on the bench${n ? `${sep}<b>Q</b> take ${n} checked` : ''}${tail}${cbar}`;
    if (n) return `${room ? `<b>Q</b> take ${n} checked potato${n > 1 ? 'es' : ''}` : 'Your hands are full'}${check ? sep + check : ''}${tail}${cbar}`;
    if (belt && !potStock(v) && !s.cur && !nb) return `No ${vn}potatoes in storage. Order more at the office computer.${tail}`;
    if (belt) return canWork(s) ? `<b>Hold E</b> ${s.d.verb.toLowerCase()} ${stock}${tail}${bar}` : `The belt is full here.${tail}`;
    // Otto: ingen säck här längre, potatisarna hämtas från lagret längs väggen
    if (!nb && !s.cur) return `Fetch potatoes from the storage by the wall <span class="dim">(${potTotal()} in storage)</span>, then put them on the bench with <b>Q</b>${toolWear(s)}${tail}`;
    return `${check}${toolWear(s)}${tail}${cbar}`;
  }
  if (s.k === 6) return shopPrompt(s, fit, sep, tail);
  if (belt) { // handarbete vid bandet: varorna kommer själva
    if (!s.busy) return `${s.d.name}: ${s.inQ.length ? 'getting ready' : 'waiting for the belt'}${svc}${tail}`;
  } else {
    // IN- och OUT-ytorna (Otto): visa vad som ligger där och att Q tar de färdiga även medan man arbetar
    const oc = outCount(s), pn = (s.pin || []).length;
    if (s.busy && oc) tail = `${sep}${room ? `<b>Q</b> take ${oc} done` : 'Hands full'} <span class="dim">(OUT ${oc}/${outCap(s)})</span>${tail}`;
    if (pn || inCap(s)) tail = ` <span class="dim">· IN ${pn}/${inCap(s)}</span>${tail}`;
    if (s.ready && !s.busy) return room ? `<b>Q</b> take the ${nm(s.k)} <span class="dim">(${[s.ready, ...(s.rdy || [])].map((it) => `${itemPct(it)} %`).join(', ')})</span>${tail}` : `The ${nm(s.k)} is ready. Your hands are full.${tail}`;
    const where = crankTool(s) ? `in the ${toolDef(s).n.toLowerCase()}` : 'on the bench';
    if (!s.busy && unsalted && unsalted === fit) return `<b>Q</b> put the unsalted chips back ${where} to season them${svc}${tail}`;
    if (!s.busy) return fit ? `<b>Q</b> put ${crankTool(s) ? `${Math.min(fit, toolBatch(s))} × ${nm(s.k - 1)}` : `the ${nm(s.k - 1)}`} ${where}${svc}${tail}` : `${s.d.name}: bring a ${nm(s.k - 1)} and press Q to put it ${where}${svc}${tail}`;
  }
  if (crankTool(s)) { // Next 21: tryck E i takt
    const n = 1 + s.more.length, b = toolBatch(s), T = toolDef(s);
    const add = !belt && fit && s.prog === 0 && n < b ? `${sep}<b>Q</b> add ${Math.min(fit, b - n)} more` : '';
    const idle = performance.now() / 1000 - (s.lastCrank || -9) > 1.5, r = s.rhy;
    const rt = idle || !r ? '' : r.hit ? ' <span class="ok">hit!</span>' : r.early ? ' <span class="bad">too early</span>' : ' <span class="bad">too late</span>';
    return `<b>Tap E</b> when the line is in the green to use the ${T.n.toLowerCase()} <span class="dim">(${n}/${b})</span>${rt}${add}${toolWear(s)}${svc}${tail}${rhythmBar(s)}${bar}`;
  }
  if (s.k === 3) { // med flera korgar går alla ned tillsammans (Otto)
    const nb = toolBatch(s), n = 1 + s.more.length, more = nb > 1 && n < nb && fit ? `${sep}<b>Q</b> fill another basket <span class="dim">(${n}/${nb})</span>` : nb > 1 ? ` <span class="dim">(${n}/${nb} baskets)</span>` : '';
    return s.frying
      ? `<b>Keep holding E</b>, release when the line is in the green <span style="color:#${fryColor(s.t, fryIdealAt(s, s.busy.r)).getHexString()}">${s.t.toFixed(1)} s</span>${fryBar(s.t, fryIdealAt(s, s.busy.r), fryZone(s))}`
      : `<b>Hold E</b> to lower the basket${nb > 1 ? 's' : ''} into the oil${more}${tail}`;
  }
  if (s.d.id === 'pase' && s.busy && !belt && productOf(s.line.i) === 'chips') { const i = paseStep(s.prog); return `<b>Hold E</b> ${PASE_STEPS[i][1]} <span class="dim">(step ${i + 1}/${PASE_STEPS.length})</span>${tail}${bar}`; }
  return `<b>Hold E</b> to ${s.d.verb.toLowerCase()}${tail}${bar}`;
}

let hudT = 0, lastPrompt = '';
// Uppe till höger (Otto): vad man bär, och beställningar på väg med en laddningsstapel.
const orderT0 = new WeakMap(); // när en beställning först syntes, för stapelns längd
let sideSig = '';
function renderSideHud() {
  const c = session.carry, cap = carryCap(), n = carried(), jr = jarOf();
  const byStage = {};
  for (const it of c) { const key = itemProduct(it) + '|' + it.stage; byStage[key] = (byStage[key] || 0) + 1; } // Next 26: per produkt och steg
  const cap1 = (t) => t[0].toUpperCase() + t.slice(1);
  // Otto 2026-12-15: kryddburken tar en plats men har ingen kvalitet, så den visar portioner i stället för procent.
  const jarRow = jr ? (n <= 8 ? `<div class="qi"><span>Jar of ${FLAVORS[jr.f].n}</span><b>${jr.n} serv.</b></div>` : ` · jar of ${FLAVORS[jr.f].n}`) : '';
  const parts = n <= 8 ? c.slice().sort((a, b) => a.stage - b.stage || b.q - a.q).map((it) => `<div class="qi"><span>${cap1(stageName(it))}</span><b class="${itemPct(it) >= 70 ? 'ok' : itemPct(it) < 40 ? 'bad' : ''}">${itemPct(it)} %</b></div>`).join('')
    : Object.entries(byStage).map(([key, k]) => { const [pr, st] = key.split('|'), its = c.filter((it) => it.stage === +st && itemProduct(it) === pr); return `${k} ${stageNameOf(pr, +st, k > 1)} <span class="dim">(${Math.min(...its.map(itemPct))}–${Math.max(...its.map(itemPct))} %)</span>`; }).join(' · ');
  const cells = cap <= 40 ? `<div class="cells">${Array.from({ length: cap }, (_, i) => `<i class="${i < n ? 'on' : ''}${i === handCap() ? ' bp' : ''}"></i>`).join('')}</div>` : `<div class="pb"><i style="width:${Math.round((n / cap) * 100)}%"></i></div>`;
  const carry = `<div class="box side"><small>Carrying</small><div class="cnt"><b class="big">${n}</b><span>/ ${cap}</span></div>${cells}<div class="dim">${n ? parts + jarRow : 'Empty hands'}</div></div>`;
  const os = G.orders.slice().sort((a, b) => a.eta - b.eta);
  const rows = os.map((o) => {
    if (!orderT0.has(o)) orderT0.set(o, { t0: G.time, tot: Math.max(1, o.eta - G.time) });
    const r = orderT0.get(o), f = o.arrived ? 1 : Math.min(1, Math.max(0, 1 - (o.eta - G.time) / r.tot));
    return `<div class="ord${o.arrived ? ' here' : ''}"><div><span>${orderName(o)}</span><em>${o.arrived ? (mailboxLayout(PLACE)?'at the mailbox':'at the office') : eta(o)}</em></div><div class="pb"><i style="width:${Math.round(f * 100)}%"></i></div></div>`;
  }).join('');
  const orders = os.length ? `<div class="box side"><small>Deliveries</small>${rows}</div>` : '';
  // Aktiva kartongordrar (Otto: tydligt så man inte missar): har X av Y, tid kvar, varning nära deadline.
  const ds = G.deals.slice().sort((a, b) => a.due - b.due).map((d) => {
    const minG = d.minG || 1, have = Math.min(cartonsOf(d.rid, minG), d.n), left = dueLeft(d), ready = have >= d.n && left > 0, warn = !ready && left < DAY_LENGTH / 3;
    return `<div class="ord${ready ? ' here' : warn ? ' warn' : ''}"><div><span>${d.buyer}: ${recipeById(d.rid).n}</span><em>${ready ? 'deliver on the computer' : `${warn ? '⚠ ' : ''}${timeLeft(left)}`}</em></div>` +
      `<div class="dim">${have} of ${d.n} cartons</div><div class="pb"><i style="width:${Math.round((have / d.n) * 100)}%"></i></div></div>`;
  }).join('');
  const deals = ds ? `<div class="box side"><small>Orders</small>${ds}</div>` : '';
  // Next 25: pågående och kommande händelser i en liten nyhetsruta
  const nw = knownEvents().filter((e) => phaseOf(e) !== 'over').map((e) => `<div class="ord${phaseOf(e) === 'soon' ? '' : ' warn'}"><div><span>${headline(e)}</span><em>${phaseOf(e) === 'soon' ? `day ${e.start}` : PHASE[phaseOf(e)].toLowerCase()}</em></div><div class="dim">${effectsOf(e).map((x) => `${x.pct === null ? '⏱' : x.up ? '▲' : '▼'} ${x.what}`).join(' · ')}</div></div>`).join('');
  const news = nw ? `<div class="box side"><small>Spud News</small>${nw}</div>` : '';
  const h = carry + news + deals + orders;
  if (h !== sideSig) { sideSig = h; $('side').innerHTML = h; }
}
// Följ etikettens faktiska höjd när väder eller uppdrag bryts över flera rader.
const hudLayout = new ResizeObserver(() => {
  const below = $('stats').getBoundingClientRect().bottom + 9;
  $('rcol').style.setProperty('--hudBelow', below + 'px');
  $('alerts').style.setProperty('--alertsTop', below + $('goal').offsetHeight + 8 + 'px');
});
hudLayout.observe($('stats'));
hudLayout.observe($('goal'));

function stationLabel(s) {
  if (!s || session.look) return '';
  if(s.homeOven)return 'Kitchen oven';
  if(s.homeDoor)return s.name||'Front door';
  if(s.mailbox)return 'Mailbox & deliveries';
  if(s.trash)return 'Trash';
  if (s === 'office') return 'Office';
  if(s.backroom)return s.name;
  if(s.cellar)return CELLAR_STATIONS[s.i]?.name||'';
  if(s.bunker)return s.exit?'Ladder':'Field shed hatch';
  if(s.seasoningLab)return 'Seasoning Lab';
  if(s.prototypeBench)return 'Prototype Bench';
  if (s.store) return `${STORAGE_UNITS[s.id].n} ${s.k + 1}`;
  if (s.pack) return 'Packing table';
  if (s.bagShelf) return 'Bag shelf';
  if (s.spiceRack) return 'Seasoning shelf';
  return s.d?.name || '';
}

export function updateHUD(dt) {
  updateRumourUI();
  $('prompt').classList.toggle('houseOvenPrompt',!!session.target?.homeOven&&!session.panel);
  const port=aimedGridPort();
  const hint=session.factoryEdit||session.heldStation?'':port&&!session.look
    ? (port.side==='out'?'Belt pickup · <b>Q</b> collect':'Belt infeed · <b>Q</b> load'):promptText();
  const label = hint && stationLabel(session.target);
  const pt = (label ? '<span class="stationLabel">' + label + '</span>' : '') + hint + (pad.active ? ' ' : ''); // byter även när man växlar mellan kontroll och tangentbord
  const promptKey=pt+'|'+(pad.active?pad.family:'keyboard');
  if (promptKey !== lastPrompt) {
    lastPrompt = promptKey;
    $('cross').classList.toggle('engaged', !!label);
    showPrompt($('prompt'), pt.trim() ? glyphs(pt) : '');
    const meter = $('prompt').querySelector('.pb > i');
    if (meter) {
      const percent = Math.max(0, Math.min(100, parseFloat(meter.style.width) || 0));
      const bar = meter.parentElement;
      bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-valuenow', String(percent));
      if (!bar.hasAttribute('aria-label')) bar.setAttribute('aria-label', label || 'Progress');
      bar.dataset.pct = Math.round(percent) + '%';
    }
    placePick(); // väljaren följer instruktionsrutans överkant
  }
  syncPick(pt.trim() ? pickData(session.target) : null, pad.active ? pad.family : false); // väljaren vid skär- och kryddstationen
  hudT += dt;
  if (hudT < 0.2) return;
  hudT = 0;
  $('hMoney').textContent = money(G.money);
  $('hMoney').classList.toggle('neg', G.money < 0);
  const date = calendarDate(G.time);
  $('hDayL').textContent = `Day ${gameDay()} · ${seasonOf().n} · ${weather().n}${(sk('weathersense')||sk('farm_weather_sense')) ? ` · then ${forecastDays(4).slice(1).map((f) => f.w.n).join(', ')}` : ''}`; // Next 18, Weather sense (Next 29)
  $('hClock').textContent = calendarClock(date);
  const dateEl = $('hDate');
  dateEl.textContent = calendarShort(date);
  dateEl.dateTime = calendarISO(date);
  $('hPot').textContent = potTotal();
  $('hBags').textContent = G.sold;
  $('hClass').textContent = myClass() ? CLASSES[myClass()].n : '–';
  renderSideHud();
  $('hQ').textContent = G.qs.length ? `${recentPct()} % · grade ${gradeOf(recentPct())}` : '–'; // Next 19
  const [a, b] = goal();
  $('gTitle').textContent = a; $('gTxt').textContent = b;
  const deed = G.shedDeed;
  $('gLong').textContent = deed ? (deed.remaining ? `Main goal · Pay off ${loanMoney(deed.remaining)}` : 'Main goal complete · Paid in full')
    : 'Main goal · Start the bank loan in Finances';
  const broken = [];
  for (const l of lines) if (l) for (const s of l.st) if (s.broken) broken.push(`<div>Stopped: ${s.d.name}, line ${l.i + 1} · broken ${PARTS[s.part].n.toLowerCase()}${partsInStock(s.part) ? '' : ' (none in storage)'}</div>`);
  if (G.money < 0) broken.unshift(`<div>Cash is negative. Rent and bills keep coming every day.</div>`);
  if (!potTotal()) broken.push(`<div style="background:rgba(60,45,10,.9);border-color:var(--y)">No potatoes in storage. Order more at the office computer.</div>`);
  for (const d of G.deals) if (gameDay() >= d.due) broken.push(`<div style="background:rgba(60,45,10,.9);border-color:var(--y)">Deliver ${d.n} carton${d.n > 1 ? 's' : ''} to ${d.buyer} today</div>`);
  $('alerts').innerHTML = broken.join('');
  renderPanel();
}

// ---------- konkurs ----------
export function showGameOver() {
  if (!G.bankrupt) return;
  closePanel();
  if (document.exitPointerLock) document.exitPointerLock();
  session.started = false;
  $('overTxt').textContent = `Your company lasted ${gameDay()} days, sold ${G.sold} bags of chips and earned ${money(G.earned)} in total. Time for a fresh start.`;
  $('over').style.display = 'grid';
  $('overBtn').onclick = () => location.assign(linkToSaveList());
}

// ---------- sparplatser ----------
// Läser en sparplats utan att ladda den, för att visa en sammanfattning.
function slotInfo(n) {
  try {
    const s = JSON.parse(localStorage.getItem(slotKey(n)));
    if (!s || !s.lines) return null;
    return s;
  } catch (e) { return null; }
}
const slotText = (s) => {
  if (!s) return '<small>Empty. Start a new company.</small>';
  if (s.bankrupt) return '<small>Went bankrupt. Start a new company.</small>';
  const cls = s.players && s.players.p1 && s.players.p1.cls;
  return `<small>Day ${Math.floor((s.time || 0) / DAY_LENGTH) + 1} · ${money(s.money)} · ${(PREMISES[s.premises] || PREMISES.shed).name}${cls ? ' · ' + CLASSES[cls].n : ''} · ${s.sold} bags sold</small>`;
};
// ---------- startmeny (Otto: tydlig New game / Load game) ----------
// Vyer: menu = huvudmeny, new = välj plats för nytt företag, load = välj sparat företag,
// setup = nytt företag väljer klass och kamera, cont = fortsätt med kameraval.
// Byte av sparplats laddar om sidan; vyn efter omladdningen sparas i sessionStorage.
const hasGame = (s) => !!(s && !s.bankrupt && s.players && s.players.p1 && s.players.p1.cls);
const slotsAll = () => Array.from({ length: SLOTS }, (_, i) => i + 1);
const gotoSlot = (n, view, wipe) => {
  try {
    if (wipe) { localStorage.removeItem(slotKey(n)); localStorage.removeItem(autoKey(n)); }
    localStorage.setItem(SLOT_SELECTION_KEY, String(n));
    sessionStorage.setItem('potatogame-view', view);
  } catch (err) { /* lagring saknas */ }
  location.reload(); // config och spelstatus läses om för den nya platsen
};
let slotDel = 0, autoPick = '', menuReady = null;
// Autosparningarna under en sparplats i Load game. Första klicket frågar, andra laddar.
const autoList = (n) => {
  const list = autosaves(n);
  if (!list.length) return '<small class="dim auto-none">Autosaves appear here at the start of each new day.</small>';
  const cur = slotInfo(n), now = cur ? Math.floor((cur.time || 0) / DAY_LENGTH) + 1 : 0;
  return '<div class="autos"><small class="dim">Go back to the start of a day:</small>' + list.map((a) => {
    const id = n + ':' + a.day, back = now - a.day;
    return `<button class="auto ${autoPick === id ? 'warn' : ''}" data-auto="${id}">${autoPick === id
      ? `Click again to go back to day ${a.day}. Later progress is lost.`
      : `↺ Day ${a.day} · ${money(a.money)} <span class="dim">· ${back <= 0 ? 'today' : back === 1 ? '1 day back' : back + ' days back'}</span>`}</button>`;
  }).join('') + '</div>';
};
export function startView() {
  let v = null;
  try { v = sessionStorage.getItem('potatogame-view'); sessionStorage.removeItem('potatogame-view'); } catch (e) { /* ingen lagring */ }
  return v || 'menu';
}
export function renderStartMenu(view, onReady) {
  if (onReady) menuReady = onReady;
  const box = $('slotPick'), show = (id, on) => { $(id).style.display = on ? '' : 'none'; };
  const cur = slotInfo(SLOT), saved = slotsAll().filter((n) => hasGame(slotInfo(n)));
  show('classPick', view === 'setup'); show('goBtn', view === 'setup' || view === 'cont');
  const back = '<button class="back" data-v="menu">‹ Back</button>';
  if (view === 'menu') {
    box.innerHTML = '<div class="menu">' +
      (hasGame(cur) ? `<button data-v="cont" class="main"><b>Continue</b><small>Slot ${SLOT} · ${slotText(cur).replace(/<\/?small>/g, '')}</small></button>` : '') +
      '<button data-v="new"><b>New game</b><small>Start a new company in a save slot</small></button>' +
      `<button data-v="load" ${saved.length ? '' : 'disabled'}><b>Load game</b><small>${saved.length ? `${saved.length} saved compan${saved.length > 1 ? 'ies' : 'y'}` : 'No saved games yet'}</small></button></div>`;
  } else if (view === 'new') {
    box.innerHTML = back + '<h3>New game: choose a save slot</h3><p class="dim">Each slot holds one company. Starting over in a used slot replaces that game.</p><div class="classes slots">' + slotsAll().map((n) => {
      const info = slotInfo(n), used = hasGame(info);
      return `<div class="slot"><button data-new="${n}" class="${used && slotDel === n ? 'warn' : ''}"><b>Slot ${n}</b>${used ? (slotDel === n ? '<small>Click again to replace this game</small>' : slotText(info)) : '<small>Empty</small>'}</button></div>`;
    }).join('') + '</div>';
  } else if (view === 'load') {
    box.innerHTML = back + '<h3>Load game</h3><div class="classes slots">' + saved.map((n) =>
      `<div class="slot"><button data-load="${n}" class="${n === SLOT ? 'on' : ''}"><b>Slot ${n}</b>${slotText(slotInfo(n))}</button>` +
      autoList(n) +
      `<button class="del" data-del="${n}">${slotDel === n ? 'Click again to delete' : 'Delete'}</button></div>`).join('') + '</div>';
  } else if (view === 'setup') {
    box.innerHTML = back + `<h3>New company in slot ${SLOT}</h3>`;
  } else if (view === 'cont') {
    box.innerHTML = back + `<h3>Slot ${SLOT}</h3><p>${slotText(cur).replace(/<\/?small>/g, '')}</p>`;
  }
  if (view === 'setup') renderClassPicker(menuReady);
  else if (view === 'cont') menuReady(true);
  box.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.v) {
      slotDel = 0; autoPick = '';
      if (b.dataset.v === 'cont' && SLOT && hasGame(cur)) return renderStartMenu('cont');
      return renderStartMenu(b.dataset.v);
    }
    if (b.dataset.new) {
      const n = +b.dataset.new, used = hasGame(slotInfo(n));
      if (used && slotDel !== n) { slotDel = n; return renderStartMenu('new'); }
      if (n === SLOT && !used && !hasGame(cur)) return renderStartMenu('setup'); // redan här, och tom
      return gotoSlot(n, 'setup', true);
    }
    if (b.dataset.auto) {
      const id = b.dataset.auto, [n, day] = id.split(':').map(Number);
      slotDel = 0;
      if (autoPick !== id) { autoPick = id; return renderStartMenu('load'); }
      autoPick = '';
      if (restoreAutosave(n, day)) return gotoSlot(n, 'cont');
      return renderStartMenu('load');
    }
    if (b.dataset.load) { const n = +b.dataset.load; return n === SLOT ? renderStartMenu('cont') : gotoSlot(n, 'cont'); }
    if (b.dataset.del) {
      const n = +b.dataset.del;
      if (slotDel !== n) { slotDel = n; return renderStartMenu('load'); }
      try { localStorage.removeItem(slotKey(n)); localStorage.removeItem(autoKey(n)); } catch (err) { /* lagring saknas */ }
      if (n === SLOT) { try { sessionStorage.setItem('potatogame-view', 'load'); } catch (err) { /* */ } location.reload(); return; }
      slotDel = 0; renderStartMenu(slotsAll().some((k) => hasGame(slotInfo(k))) ? 'load' : 'menu');
    }
  };
}

// ---------- klassval ----------
// Ett nytt företag väljer klass på startskärmen. Valet kan ändras tills man trycker Start (Otto),
// sedan gäller klassen hela företaget. Ett sparat företag visar sin klass.
let pickCls = null;
export const pendingClass = () => pickCls;
export function renderClassPicker(onReady) {
  const box = $('classPick'), fixed = myClass();
  if (fixed) {
    box.innerHTML = `<h3>2. Class</h3><p>This company plays as <b>${CLASSES[fixed].n}</b>. ${CLASSES[fixed].d}</p><p class="dim">The class stays the same for the whole company. Pick an empty slot, or delete this one, to start over with another class.</p>`;
    onReady(true); return;
  }
  box.innerHTML = '<h3>Choose your class</h3><p class="dim">You can change your mind until you press Start.</p><div class="classes">' + Object.entries(CLASSES).map(([id, c]) =>
    `<button data-c="${id}" class="${pickCls === id ? 'on' : ''}"><b>${c.n}${pickCls === id ? ' ✓' : ''}</b><small>${c.d}</small></button>`).join('') + '</div>';
  box.onclick = (e) => {
    const b = e.target.closest('button[data-c]');
    if (!b) return;
    pickCls = b.dataset.c;
    renderClassPicker(onReady);
  };
  onReady(!!pickCls);
}

// Säljdisken (Otto 2026-12-16): Q ställer påsar i chipshyllan, håll E vid kassaapparaten när en kund väntar.
function shopPrompt(s, fit, sep, tail) {
  const n = s.line.crate.length, nb = payerBags(s.line);
  const q = fit ? `<b>Q</b> put ${fit} bag${fit > 1 ? 's' : ''} on the chips shelf` : n ? `${n} bag${n > 1 ? 's' : ''} on the chips shelf` : 'The chips shelf is empty';
  if (nb) return `<b>Hold E</b> ring up ${nb} bag${nb > 1 ? 's' : ''} for ${money(payerSum(s.line))} at the register${fit ? sep + q : ''}${tail}<div class="pb"><i style="width:${Math.round(s.prog * 100)}%"></i></div>`;
  const cw = customersWaiting(s.line);
  const cust = `<br><span class="dim">${G.lines[s.line.i].crateMode === 'pack' ? 'Kept for cartons: no customers come' : cw ? `${cw} customer${cw > 1 ? 's' : ''} in the shop. They take bags from the shelf and pay at the register.` : 'Customers come in through the loading door, take bags from the shelf and pay at the register. Better quality brings more of them.'}</span>`;
  return q + tail + cust;
}
