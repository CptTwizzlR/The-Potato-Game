import {bulkTierRequirement} from './bulk-tier-research.js';
import {machinePlacementProblem} from './machine-ownership-world.js';
import {allocateMachineOrder,receiveMachineOrder,placeOwnedMachine,findOwnedMachine,releaseOwnedMachine,ownsMachineTier,machineStockEntry,validMachineId,BASE_STATIONS} from './machine-ownership.js';
import {MACHINES as BULK_MACHINES,BULK_TIERS,bulkSpec,bulkTier,bulkNodeSpec,STOCK as BULK_SUPPLIES,CASE as BULK_CASE,act as bulkAct,tick as bulkTick,audit as bulkAudit} from './bulk-production.js';
import {bulkReceive,newFactoryBulk,bulkUnlocked,bulkKnown,BULK_BELT_PACK,BULK_STOCK,BULK_QUALITY,bulkBuild,bulkBuildProblem,bulkRoutePreview,worldBulkCell,validBulkCell} from './bulk-factory-rules.js';
import {bulkBlockedCells,bulkRackReach,bulkNodeReach,bulkPlacementBlocked} from './bulk-factory-world.js';
import {freshHomeOven,ovenCommand,ovenPortionValid,OVEN_DISCOVERY} from './home-oven-rules.js';
import { NEIGHBORHOOD } from './yard.js';
import {FARM_GEAR,moisture,stress,soilLabel,farmKind,dronePlotBusy, droneJobValid, farmTiming,farmAccuracy,cropTick,harvestResult,clamp as farmClamp} from './farming-rules.js';
import {weatherOf} from './season.js';
import {wearCycle,wearLevel,setWear,worstPart,newRepairJob,moveDial,repairTap,repairTolerance,serviceRestore} from './repair-rules.js';
import {emptyCellarSales,cellarSalesDue,tickCellarSales,acceptCellarOrder,stageCellarOrder} from './cellar-sales.js';
import {EXTRA_CONFIG,extraDef,extraFactory,extraDefaults,extraLevel,extraSkillBlock,extraResearchBlock,extraOrderBlock,extraCapacity,extraHas,newExtraRound,fermentationProgress,fermentationCheck,fermentationFinish,nextCue,cueTap,extraCorrect,extraPenalty,emptyCellarPacking,packCellarBottle,CELLAR_CARTON_SIZE} from './cellar-extra-rules.js';
import {CONVERT_NODES,CONVERT_TIERS,convertFactory,convertDefault,convertLevel,convertSkillBlock,convertResearchBlock,convertOrderBlock,newConvertRound,convertComplete,convertTap,convertSelect,convertCorrect,convertPenalty} from './convert-rules.js';
import {cellarAdminTarget} from './cellar-admin.js';
import {MASH_NODES,MASH_TIERS,mashFactory,mashDefault,mashLevel,mashSkillBlock,mashResearchBlock,mashOrderBlock,newMashRound,mashComplete,mashStroke,mashSelect,mashCorrect,mashPenalty} from './mash-rules.js';
import {CELLAR_STATIONS,CELLAR_MATERIALS,CELLAR_STAGES,cellarActive,cellarRec,cellarAccepts,cellarReach,cellarDue,emptyCellar} from './cellar-rules.js';
import { hatchTarget, bunkerReach, updateBunker } from './bunker-world.js';
import { BUNKER, bunkerBuilt, bunkerContains, bunkerBuildDue, beginRumour, noteDue, dialogueAvailable, surveyVisible } from './rumour-rules.js';
import { counterTerms, wholesaleStock } from './selling-techniques.js';
import { pctColor, startWash, readWash, washRecord, soil, washQuality, washPhase, brush, rinse, washEquipment } from './washing-rules.js';
import { BAG_TECH, pourResult, fillFactor, sealFactor, savedSeal, bagPercent, cartonPercent, weakestBag } from './bagging-techniques.js';
import { labTarget, mountSeasoningLab } from './seasoning-lab.js';
import { SEASONING, SEASONING_BLEND, blendFeedback, seasoningAmount, seasoningCoverage, seasoningHit, savedSeasoningBlend, validBlendRatio, stashSeasoning, scoopSeasoning, canStartSeasoningDose, releaseSeasoningDose } from './seasoning-rules.js';
import { FRY_TECH, fryPressMode, fryingOilGuide, restedFryTime, fryDipTime } from './frying-techniques.js';
import { beltPathWire, beltPathFromWire, cargoWire, cargoFromWire } from './grid-coop-wire.js';
import {copyStationAddress,stationAddress,resolveStationAddress,stationAddressKey,sameStationAddress} from './machine-grid-address.js';
import { safeRecipeName } from './coop-office.js';
import { officeFurniture, officeDistance } from './office-space.js';
import { progressAtXp } from './skill-progression.js';
import { FACTORY_GRID, GRID_BELT_RESEARCH, SKILL_NODES, SLICER_MACHINE, ROBOTICS_TIER, TRANSFER_ARMS } from './config.js';
import { Y as GRID_BELT_Y, validTile, tile, tileKey, meter, beltCells, byBelt, cellBlocked, routeProblem, beltCostBase, mountGridBelt, unmountGridBelt, endItem, beltRoom, addGridItem, poseBeltItem, animateBeltSurface, advanceGridBelts, length as gridBeltLength } from './grid-belts.js';
import { roomBounds, customPosition, defaultStationPosition, layoutOrderBlock, savePosition, validateStationMove } from './station-layout.js';
import { syncGridArmViews, startGridArmVisualFlight, tickGridArmVisuals, gridArmVisualBusy, gridArmFlightSnapshot, applyGridArmFlightSnapshot, tickGridArmReplicas } from './grid-arm-view.js';
import { mountPrototypeBench, prototypeTarget } from './prototype-bench.js';
import { pad, padLabel } from './gamepad.js';
import { trayLayout, traySpot, stationPoint, stationArea, stationYaw } from './station-space.js';
// Spelregler: bandet, stationerna, försäljning och alla handlingar (act).
import * as THREE from 'three';
import { resetChips } from './chipfx.js';
import { scene, rnd, M } from './engine.js';
import { emptyShopSales, G, save, clearSave, newLine, newLedger, session, autosave, beforeSave, coopCheckpoint } from './state.js';
import { SHED_EXPANSION, STATIONS, TIERS, FLAVORS, STATION_X, LINE_Z, LINE_COST, CRATE_SIZE, BELT_SPEED, BELT_END, MAX_LEVEL, entryOffset, buyCost, upgradeCost, bagPrice, money, CRATE_X, PLACE, ROOM_RIGHT, POTATO_PACKS, BILLS, DAY_LENGTH, DELIVERY, CLASSES, PARTS, REPAIR, CARRY, BELT_COST, TRAY_CAP, ITEM_GAP, BELT_Y, PREMISES, VARIETIES, CUTS, FRIES, BAGS, RECIPES, TEST_KITCHEN, CARTON, WHOLESALE, SUPPLIERS, OFFICE_LEVELS, CONTRACT, AUTO_BUY, FARM, FARM_SITE, EXPORT, STORAGE_UNITS, SURFACES, SKILLS, SKILL, RESEARCH, CONSUME, MARKET, BUYERS, BACKPACKS, TOOLS, CRANK, INSPECT, POTATO_SPREAD, QUALITY, FRY_ZONE, UNSALTED, BAG_SHELF, bagShelfX, bagShelfZ, VARIETY_UNLOCK, PRODUCTS, EVENTS, SPICE_JAR, SPICE_RACKS, ANNEX, DISCOVERY, WALKIN, LOOSE_CARTON, SHOP, SHELF_W } from './config.js';
import { SHED_DEED, loanMoney, FLOORING, floorLevel } from './config.js';
import { unseen, headline, effectsOf, eventDelay, phaseOf } from './events.js';
import { SKILL_OF_STATION, level, mainLevelInfo, skillSpeed, effV, sk, nodeById, nodeBlock, me, partOpen, researchById, researchVisible, hasResearch, research, researchRemaining, researchDurationLabel, SLICING_RESEARCH, coopResearchSummary } from './skills.js';
import { lines, buildLine, buildOwnedMachine, disposeOwnedMachine, drawSign, buildOfficeExtras, buildSurf, placeStation, updateShedDeedSign, updateMainFloor } from './world.js';
import { defaultFurniturePosition, applyFurniturePositions, serialiseFurniturePosition, validateFurnitureMove, furnitureAttachmentBlocked } from './furniture.js';
import { setTier } from './machines.js';
import { clearFraction, COL, fitStationCol } from './collision.js';
import { FIELD, buildFarm, plots } from './farm.js';
import { mailboxLayout, mailboxReach, MAILBOX_PARCELS, dueDeliveries } from './mailbox-rules.js';
import { YARD, recoverYardPosition } from './yard.js';
import { trashAim, dropInTrash } from './trash-world.js';
import { trashable, worstTrash } from './trash-rules.js';
import { yardContains } from './yard-layout.js';
import { binItems, binRoom, distributePotatoes, syncPotatoTotals } from './potatobins.js';
import { buildStorage, storeTargets, applyStoragePositions, storageMoveCheck, defaultStoragePosition, serialiseStoragePosition, storageName } from './storage.js';
import { buildSpiceRacks, buildAnnex, annexBox, markJarTaken, spiceRackLayout, applySpiceRackLayout } from './storeroom.js';
import { showSale } from './shop.js';
import { shopPoint, shopYaw } from './shop-space.js';
import { stockShape } from './potato.js';
import { setStage, placeOnBelt, placeOnBench, benchSpot, fryColor, fryQuality, C_GOLD, C_PALE } from './items.js';
import { emit, pm } from './particles.js';
import { leverPan } from './benchfx.js';
import { CHECK_SCALE, BAG_TRAY } from './handstations.js';
import { INSPECTION_PAIR } from './inspection-bench-models.js';
import { toolResearchRequirement, machineResearchRequirement, packerResearchRequirement } from './skills.js';
import { PEEL, PEEL_PATCHES, PEEL_GRIPS, peelPatch } from './peeling-techniques.js';
import { peelerWorkArea, peelerCatchArea, peelerCatch, startPeelerRoll } from './peelerfx.js';
import { aimedSeasoning, seasonWorkArea, seasonControls, isSeasonRefill, seasonCompartments, seasonCapacity, seasonOutArea, seasonOutSpot, startSeasonSlide } from './seasonfx.js';
import { preciseFryer, fryWorkArea, fryDrainArea, fryDrainSlot, fryBasketSpot, startFryDrain, setFryDrainPose, FRY_WELL } from './fryerfx.js';
import { marketMult, satOf, marketKey, stockOf, demandOf } from './market.js';
import { STARTER_TOOLS, WASH_RINSE_RATE, manualStationLevel, starterToolActive } from './config.js';
import { qualityPct, gradeOf, gradePrice, recentPct } from './quality.js';
import { wholesaleOpen, orderBuyerOpen, orderBuyerLikes } from './sales.js';
import { rawBuyMult, rawSellMult } from './rawindex.js';
import { potatoSeason, growSeason, canPlant, seasonOf, dayInSeason, badHarvest, weather } from './season.js';
import { lineRecipe, recipeMult, stepTime, fryIdeal, potStock, potTotal, recipeById, owns, ownedRecipes, knownParts, marketDemand, recipeFor, planOf, partsOf, PARTS as RPARTS } from './recipes.js';
import { toast, showSkillProgress } from './ui.js';
import { PRODUCT_RECIPES, productOf, productOpen, productVisible, productBlock, stationDef, stageName, itemProduct, fermentTime } from './products.js';
import { P } from './player.js';

export const ptime = (s) => s.d.base * TIERS[s.data.tier].spd * Math.pow(0.75, s.data.lvl) * stepTime(s.k, busyR(s));
export const isAuto = (s) => s.data.tier > 0;
export const works = (s) => isAuto(s) && !s.broken && !s.data.repairJob;

// Haveri: en slumpad del i maskinen går sönder. Delen sparas i s.data.broken så att haveriet finns kvar efter omladdning.
// Next 29: Preventive care sänker risken, Early warning varnar några varor innan maskinen går sönder.
function maybeBreak(s) {
  const result=wearCycle(s.data,s.d.parts,TIERS[s.data.tier].brk,sk('preventive')||1);
  if(result.failed){
    breakPart(s,result.part);
    toast(`${s.d.name} (line ${s.line.i+1}): ${PARTS[result.part].n} wore out. Open station info to repair.`);
  } else if(result.warning && Object.values(G.players).some(p=>p.nodes?.some(id=>id==='repair_warning'||id==='earlywarning'))) {
    toast(`${s.d.name}: a component is nearing failure. Service it before it stops.`);
  }
}
// ---------- färdigheter (Next 14) ----------
// Erfarenhet till den lokala spelaren. Worker får mer i fabriken, Farmer mer på fältet.
function gainXp(sk, n, pid=session.pid) {
  const p = G.players[pid];
  if (!p || !SKILLS[sk] || !n) return;
  p.xp = p.xp || {};
  const cls = p.cls, factory = sk !== 'farm';
  if ((cls === 'worker' && factory) || (cls === 'farmer' && !factory)) n *= SKILL.classXp;
  const currentXp = p.xp[sk] || 0;
  const before = level(sk, p), after = progressAtXp(currentXp + n).lvl;
  if (after <= before) { p.xp[sk] = currentXp + n; return; }
  const mainBefore = mainLevelInfo(p);
  const availableBefore = new Set(SKILL_NODES.filter((node) => !nodeBlock(node,p)).map((node) => node.id));
  const researchBefore = new Set(RESEARCH.filter((r) => r.skill === sk && researchVisible(r)).map((r) => r.id));
  p.xp[sk] = currentXp + n;
  const main = mainLevelInfo(p), gained = main.earned - mainBefore.earned;
  const newSkill = SKILL_NODES.some((node) => !availableBefore.has(node.id) && !nodeBlock(node,p));
  const R0 = research();
  let newResearch = false;
  for (const r of RESEARCH) {
    if (r.experimental || r.skill !== sk || !researchVisible(r) || R0.seen.includes(r.id) || R0.done.includes(r.id)) continue;
    R0.seen.push(r.id);
    newResearch ||= !researchBefore.has(r.id);
  }
  const note = newSkill && newResearch ? 'New skills and research available.'
    : newSkill ? 'New skills available.' : newResearch ? 'New research available.' : '';
  const count = gained > 1 ? gained + ' skill points' : '1 skill point';
  if(pid===session.pid)showSkillProgress(SKILLS[sk].n, gained ? `Player level ${main.level} · +${count}` : '', note);
}

function gainMashXp(pid,auto=false){
  const p=G.players[pid];if(!p)return;
  p.xp ||= {};
  const old=mashLevel(p),main=mainLevelInfo(p);
  p.xp.mash=(p.xp.mash||0)+(auto?2:12)*(p.cls==='worker'?SKILL.classXp:1);
  const f=G.mashFactory ||= mashDefault(),lv=mashLevel(p);
  f.bestLevel=Math.max(f.bestLevel,lv);
  if(lv>old){const next=mainLevelInfo(p),points=next.earned-main.earned;
    if(pid===session.pid)showSkillProgress('Cook & Mash',points?('Player level '+next.level+' · +'+points+' skill point'):'','New skills and research available.');
  }
}
function completeMash(rec,pid,auto=false){
  const item={st:CELLAR_STAGES[1],q:Math.max(0,rec.item.q*(1-mashPenalty(rec.mash))),fl:UNSALTED,rid:'vodka',cellarStep:1};
  if(Number.isSafeInteger(rec.item.id))item.id=rec.item.id;
  G.cellar[0]={phase:'out',item};
  gainMashXp(pid,auto);save();return true;
}
function gainConvertXp(pid,auto=false){
  const p=G.players[pid];if(!p)return;
  p.xp ||= {};
  const old=convertLevel(p),main=mainLevelInfo(p);
  p.xp.convert=(p.xp.convert||0)+(auto?2:12)*(p.cls==='worker'?SKILL.classXp:1);
  const f=G.convertFactory ||= convertDefault(),lv=convertLevel(p);
  f.bestLevel=Math.max(f.bestLevel,lv);
  if(lv>old){const next=mainLevelInfo(p),points=next.earned-main.earned;
    if(pid===session.pid)showSkillProgress('Conversion Tank',points?('Player level '+next.level+' · +'+points+' skill point'):'','New skills and research available.');
  }
}
function completeConvert(rec,pid,auto=false){
  const item={st:CELLAR_STAGES[2],q:Math.max(0,rec.item.q*(1-convertPenalty(rec.convert))),fl:UNSALTED,rid:'vodka',cellarStep:2};
  if(Number.isSafeInteger(rec.item.id))item.id=rec.item.id;
  G.cellar[1]={phase:'out',item};
  gainConvertXp(pid,auto);save();return true;
}
function gainExtraXp(d,pid,count,auto=false){
  const p=G.players[pid];if(!p)return;
  p.xp ||= {};const old=extraLevel(d,p),main=mainLevelInfo(p);
  p.xp[d.key]=(p.xp[d.key]||0)+(auto?2:12)*count*(p.cls==='worker'?SKILL.classXp:1);
  G.cellarExtras ||= extraDefaults();const f=G.cellarExtras[d.key],lv=extraLevel(d,p);
  f.bestLevel=Math.max(f.bestLevel,lv);
  if(lv>old&&pid===session.pid){
    const next=mainLevelInfo(p),points=next.earned-main.earned;
    showSkillProgress(d.name,points?'Player level '+next.level+' · +'+points+' skill point':'','New skills and research available.');
  }
}
function completeExtra(d,rec,pid,auto=false){
  const items=[rec.item,...(rec.extra||[])].map(v=>{
    const item={st:CELLAR_STAGES[d.idx+1],q:Math.max(0,v.q*(1-extraPenalty(d,rec.extraRound))),fl:UNSALTED,rid:'vodka',cellarStep:d.idx+1};
    if(Number.isSafeInteger(v.id))item.id=v.id;return item;
  });
  G.cellar[d.idx]={phase:'out',item:items[0],extra:items.slice(1)};
  gainExtraXp(d,pid,items.length,auto);if(d.idx===4)toast('Finished bottles ready at the Bottling Bench.');save();return true;
}
function packBackroomBottles(){
  const d=extraDef(4),p=me(),count=extraFactory(G,d).tier>=4&&extraHas(p,d,'rhythm')?2:1;
  const pack=G.cellarPacking ||= emptyCellarPacking();let packed=0;
  for(let n=0;n<count;n++){
    const i=session.carry.findIndex(it=>it.cellarStep===5&&it.stage===5);
    if(i<0)break;
    const it=session.carry[i],rec=itemRec(it);
    if(!packCellarBottle(pack,rec))break;
    session.carry.splice(i,1);clearCoopItem(it);packed++;
  }
  if(!packed)return false;
  toast(pack.partial.length?'Carton: '+pack.partial.length+'/'+CELLAR_CARTON_SIZE:'Special Flavor carton ready.');save();return true;
}
const stationSkill = (s) => SKILL_OF_STATION[s.k];

// ---------- förbrukning (Next 15) ----------
// Kryddtrumman tar en portion ur behållaren per påse. Behållaren har en smak åt gången.
export const spiceOf = (f) => (G.stock.spice && G.stock.spice[f]) || 0;
// Otto 2026-12-14: smaken kommer från det som ligger i trumman. Tom trumma ger osaltade chips, linjen stannar inte.
// Otto 2026-12-15: flera kryddkar på bänken, det valda (s.data.sel) är det som kryddar.
// Bara kryddstationen har kar. Andra stationer (t.ex. skalaren) får ett tomt kar i stället för ett fel.
export const tubOf = (s) => (s.data.tubs && s.data.tubs[s.data.sel]) || { f: null, n: 0 };
export const spiceOk = (s) => tubOf(s).n > 0;
// Karet som en burk hälls i: ett kar med samma smak, annars det valda om det är tomt, annars första tomma.
// Är alla fulla av andra smaker byts det valda karets krydda (den gamla går tillbaka till hyllan).
export function pourTub(s, f) {
  const T = s.data.tubs;
  let i = T.findIndex((x) => x.f === f && x.n > 0);
  if (i < 0) i = tubOf(s).n <= 0 ? s.data.sel : T.findIndex((x) => x.n <= 0);
  return i < 0 ? s.data.sel : i;
}
// Stega mellan karen (1/2/3 eller styrkorset). Bara vid chipslinjens kryddstation.
export function pickTub(s, i) {
  if (!s || s.k !== 4 || productOf(s.line.i) !== 'chips') return;
  if (aimedSeasoning(s) && (seasonCompartments(s) < 2 || s.prog > 0 || s.seasoningRound)) return;
  const n = aimedSeasoning(s) ? seasonCompartments(s) : s.data.tubs.length;
  s.data.sel = ((i % n) + n) % n;
  save();
}
// Next 24: kryddan hämtas som en burk från kryddhyllan (Q) och hälls i trumman (håll E).
// Burken man bär sparas på spelaren, så att den finns kvar efter omladdning.
export const jarOf = () => me().jar || null;
// Handströaren fyller bara det valda facket. Maskinerna väljer behållare som tidigare.
const refillTubIndex = (s, f) => aimedSeasoning(s) ? s.data.sel : pourTub(s, f);
export function refillFlavor(s) {
  const j = jarOf();
  if (!j || j.n <= 0) return null;
  const h = s.data.tubs[refillTubIndex(s, j.f)];
  return h.f !== j.f || h.n < seasonCapacity(s) || validBlendRatio(h.ratio)!==validBlendRatio(j.ratio) ? j.f : null;
}
// En installerad maskin eller ett band fortsätter använda den tidigare kapaciteten.
function fitLegacySpiceTubs(s) {
  for (const t of s.data.tubs) {
    const excess = t.n - CONSUME.hopper;
    if (excess > 0) { stashSeasoning(G.stock,t.f,excess,t.ratio); t.n -= excess; }
  }
}
// Den krydda man borde hämta till en linje: linjens valda smak om den finns på hyllan, annars den man har mest av.
export function wantedSpice(i = 0) {
  const want = planOf(i).flavor;
  if (!FLAVORS[want].none && spiceOf(want) > 0) return want;
  const alt = FLAVORS.map((f, k) => k).filter((k) => !FLAVORS[k].none && spiceOf(k) > 0).sort((a, b) => spiceOf(b) - spiceOf(a))[0];
  return alt === undefined ? null : alt;
}
// ---------- kryddlager och förråd (Next 24) ----------
export const spiceTotal = () => Object.values(G.stock.spice || {}).reduce((a, n) => a + n, 0);
export const spiceCap = () => G.spiceRacks.reduce((a, id) => a + SPICE_RACKS[id].jars * SPICE_JAR, 0);
export const incomingSpice = () => G.orders.filter((o) => o.kind === 'supply' && o.item === 'spice').reduce((a, o) => a + o.n, 0);
export const spiceRoom = () => spiceCap() - spiceTotal() - incomingSpice();
// Antal platser för potatisförvaring och kryddhyllor: lokalens egna plus förrådsrummets.
export const storeSlots = () => PLACE.slots + (G.annex ? ANNEX.slots : 0);
export const rackSlots = () => PLACE.spice.slots + (G.annex ? ANNEX.spiceSlots : 0);
export const pendingRack = () => G.orders.filter((o) => o.kind === 'srack');
export const annexPending = () => G.orders.find((o) => o.kind === 'annex');
export const annexLocation = () => PLACE.annexWall === 'west' ? 'in the left wall just past Slicing' : 'in the end wall';
export const annexBlock = () => G.premises === SHED_EXPANSION.from && PLACE.annexWall !== 'west' ? 'Extend the shed first' : '';
// Är alla platser upptagna ersätter en ny hylla den minsta som är mindre (som potatisförvaringen).
export function canBuySpiceRack(id) {
  const r = SPICE_RACKS[id];
  if (!r || G.money < price(r.price) || pendingRack().length) return false;
  if (G.spiceRacks.length < rackSlots()) return true;
  return G.spiceRacks.some((x) => SPICE_RACKS[x].jars < r.jars);
}
function installSpiceRack(id) {
  if (G.spiceRacks.length < rackSlots()) G.spiceRacks.push(id);
  else {
    let k = -1;
    G.spiceRacks.forEach((x, i) => { if (SPICE_RACKS[x].jars < SPICE_RACKS[id].jars && (k < 0 || SPICE_RACKS[x].jars < SPICE_RACKS[G.spiceRacks[k]].jars)) k = i; });
    if (k < 0) return;
    G.spiceRacks[k] = id;
  }
  buildSpiceRacks();
}
// Q vid kryddhyllan: ta en burk. Med en burk i handen byter Q till nästa krydda på hyllan, och efter den sista ställs burken tillbaka.
// Otto 2026-12-15: tittar man på en burk (gul ring) tas just den. Burken tar en plats i inventoryt men har ingen kvalitet.
function jarBack() {
  const p = me(), j = p.jar;
  if (!j) return;
  stashSeasoning(G.stock,j.f,j.n,j.ratio); p.jar = null;
}
function takeJar(f, spot) {
  const p=me(), jar=scoopSeasoning(G.stock,f,SPICE_JAR);
  if(!jar)return;
  if (spot !== undefined) markJarTaken(spot);
  p.jar=jar;
  toast(`Took a jar of ${FLAVORS[f].n} (${jar.n} servings${jar.ratio==null?'':` · ${jar.ratio}/${100-jar.ratio} blend`}). At the seasoning bench, aim at the shaker and hold E. At a machine, hold E at the drum.`);
  save();
}
function lookJarQ(look) {
  const j = jarOf();
  if (j && j.f === look.f) { jarBack(); toast(`Put the ${FLAVORS[look.f].n} jar back on the shelf`); save(); return; }
  if (!j && invFull()) return fullMsg();
  jarBack(); // byter burk: den man bär ställs tillbaka
  takeJar(look.f, look.i);
}
function rackQ() {
  const p = me(), j = p.jar;
  const kinds = FLAVORS.map((f, k) => k).filter((k) => !FLAVORS[k].none && (spiceOf(k) > 0 || (j && j.f === k)));
  let f;
  if (j) {
    jarBack();
    const next = kinds.filter((k) => k > j.f && spiceOf(k) > 0)[0];
    if (next === undefined) { toast(`Put the ${FLAVORS[j.f].n} jar back on the shelf`); save(); return; }
    f = next;
  } else {
    if (invFull()) return fullMsg();
    f = wantedSpice(0);
    if (f === null) return toast('The spice shelves are empty. Order seasoning at the office computer (Ordering → Seasoning).');
  }
  takeJar(f);
}
// Fritösens olja: kvaliteten sjunker när slitaget går över oilBad, ner till oilWorst när oljan är helt slut.
export const oilQ = (w) => (w <= CONSUME.oilBad ? 1 : 1 - ((w - CONSUME.oilBad) / (1 - CONSUME.oilBad)) * (1 - CONSUME.oilWorst));
// Otto: ju äldre olja, desto mindre grönt fält att pricka vid handfritering. Ny olja (eller filter) gör det större igen.
export const oilZone = (w) => 1 - Math.min(1, Math.max(0, w)) * (1 - CONSUME.zoneMin);
const fryTechAt = s => aimedFrying(s) && productOf(s.line.i)==='chips';
export const fryManualActorFree=(s,pid=session.pid)=>!fryTechAt(s)||!session.coopRole||!s.fryPid||s.fryPid===pid;
const claimFryer=s=>{if(session.coopRole==='host'&&fryTechAt(s))s.fryPid ||= session.pid;};
const releaseFryer=s=>{s.fryPid=null;};
// Värdens tick avgör när en gäst släpper korgen. Bara XP/skilltolkning växlar
// till satsens ägare här; den lokala spelarens händer och position rörs inte.
function asFryOwner(s,run){
  if(session.coopRole!=='host'||!s.fryPid||s.fryPid===session.pid||!G.players[s.fryPid])return run();
  const previous={pid:session.pid,notice:session.coopToast}, pid=s.fryPid;
  session.pid=pid;session.coopToast=message=>session.coopFryNotice?.(pid,message);
  try{return run();}finally{session.pid=previous.pid;session.coopToast=previous.notice;}
}
export function releaseFryPlayer(pid){
  if(session.coopRole!=='host'||!pid)return;
  for(const line of lines){
    const s=line?.st?.[3];
    if(s?.fryPid!==pid)continue;
    s.held=false;s.fryServiceHeld=false;
    // Keep ownership on immersion until the host lifts and awards the work once.
    if(s.frying||s.fryRedip)continue;
    s.fryFilter=false;s.fryFilterHeld=false;s.svc=0;
    releaseFryer(s);
  }
}
export function fryObservedTime(s){
  const extra=session.coopRole==='guest'&&s.frying&&!s.fryCheck&&Number.isFinite(s.frySeenAt)
    ? Math.max(0,Math.min(.36,(performance.now()-s.frySeenAt)/1000)):0;
  return (s.t||0)+extra;
}
export function fryObservedDip(s){
  const d=s?.fryRedip;
  if(!d)return null;
  const extra=session.coopRole==='guest'&&Number.isFinite(s.frySeenAt)
    ? Math.max(0,Math.min(.36,(performance.now()-s.frySeenAt)/1000)):0;
  return {it:d.it,t:Math.min(FRY_TECH.dipLimit,d.t+extra)};
}
const fryCrumbs = s => fryTechAt(s) ? Math.min(FRY_TECH.crumbsMax,Math.max(0,+s.data.fryCrumbs||0)) : 0;
const fryerWorn = s => Math.min(1,(s?.data?.oil||0)+(s?fryCrumbs(s):0));
export const fryZone = (s) => (s && starterToolActive(s) && s.d.id === 'fry' ? STARTER_TOOLS.fry.zone : 1) * FRY_ZONE * oilZone(fryerWorn(s)) * (sk('perfecttiming') || 1); // Perfect timing
const mayFilter = s => G.stock.filters > 0 && (s.data.filters || 0) < CONSUME.maxFilters;
const frySetting = (s,id) => fryTechAt(s) && s.data.fryTech?.[id] && !!sk(id);
export function fryTechniqueView(s){
  if(!fryTechAt(s))return null;
  const hung=s.hung.length>0, idle=!s.busy && !hung && !s.frying && !s.fryRedip,
    available=fryManualActorFree(s),
    observed=fryObservedTime(s),
    n=s.busy?1+s.more.length:0,
    checking=!!s.fryCheck,
    ideal=s.busy?fryIdealAt(s,s.busy.r):0,
    greenStart=ideal-fryZone(s),
    ready=s.ready,
    canDip=!!(available && sk('fry_second_dip') && (s.fryRedip || idle && ready?.fryResult && !ready.fryResult.used && !ready.fryDrain && !ready.fryRest && !s.coopFryDraining)),
    canSwap=!!(available && !hung && sk('fry_basket_swap')&&toolBatch(s)>=2&&!s.frying&&!s.fryRedip&&ready&&(s.coopFryDraining||[ready,...s.rdy].some(it=>it.fryDrain||it.fryRest>0))
      && n<toolBatch(s)&&handFor(s)>=0);
  return { idle,available,loaded:n>0,frying:!!s.frying,checking,canDip,canSwap,
    canShake:!!(available && !hung && sk('fry_basket_shake')&&n&&!s.fryShaken&&!checking),
    canPeek:!!(available && sk('fry_check_chip')&&s.frying&&!checking&&!s.fryPeekUsed),
    canSkim:!!(available && idle&&sk('fry_quick_skim')&&fryCrumbs(s)>0),
    bubbles:!!(sk('fry_bubbles')&&s.frying&&observed>=greenStart-FRY_TECH.bubbleLead&&observed<greenStart),
    skim:fryCrumbs(s), redip:fryObservedDip(s),
    immersed:s.fryImmersed || n,
    oil:sk('fry_oil_check')?fryingOilGuide(s.data.oil,fryCrumbs(s),CONSUME.oilWear*(sk('oilwhisperer')||1),mayFilter(s)):null,
    filter: !!(available && idle && sk('fry_filter_control') && fryerWorn(s)>.15 && mayFilter(s)),
    clear:s.fryFilter?Math.round(100*Math.min(1,(s.svc||0))):0,
    settings:[
      ['fry_tilt_drain','Tilt Drain',true],
      ['fry_split_load','Split Load',toolBatch(s)>=2],
      ['fry_pull_rest','Pull and Rest',true],
      ['fry_full_flush','Full Flush on next oil change',true],
    ].filter(([id,,equipped])=>equipped&&sk(id)).map(([id,label])=>({id,label,on:!!frySetting(s,id)})),
  };
}
export function fryShortcut(s,part,step){
  const view=fryTechniqueView(s);
  return view?fryPressMode(part,step,view):null;
}
function fryTechniqueAction(s, name, setting, enabled) {
  if(!fryTechAt(s)||session.target!==s||!fryManualActorFree(s))return false;
  const v=fryTechniqueView(s);
  if(name==='setting'&&session.panel===s&&!s.frying&&!s.fryRedip&&v.settings.some(x=>x.id===setting)){
    s.data.fryTech ||= {};
    s.data.fryTech[setting]=typeof enabled==='boolean'?enabled:!s.data.fryTech[setting];
    save();return true;
  }
  if(name==='armFilter'&&session.panel===s&&(v.filter||s.fryFilter)){
    const armed=typeof enabled==='boolean'?enabled:!s.fryFilter;
    if(armed===!!s.fryFilter)return true;
    if(armed)claimFryer(s);else releaseFryer(s);
    s.fryFilter=armed;s.svc=0;s.fryFilterHeld=false;s.fryFilterTime=0;
    toast(s.fryFilter?'Hold E to filter, then release when clear.':'Filter cancelled.');
    return true;
  }
  if(name!==fryPressMode(session.sliceAim,name==='peek'||name==='basketSwap'?1:-1,v))return false;
  if(name==='shake'){
    s.fryShaken=true;s.fryShake=FRY_TECH.shakeSeconds;
    toast('Basket Shake: slices loosened.');
  }else if(name==='peek'){
    s.fryCheck=FRY_TECH.peekSeconds;s.fryPeekUsed=true;
    toast(s.t<fryIdealAt(s,s.busy.r)-fryZone(s)?'Still pale · keep holding to lower it again':'The chips are changing colour.');
  }else if(name==='skim'){
    s.data.fryCrumbs=Math.max(0,fryCrumbs(s)-FRY_TECH.skimMax);
    toast('Skimmed the loose crumbs.');
    save();
  }else if(name==='basketSwap'){
    const it=takeFor(s);if(!it)return false;
    it.inside=true;loadAimedSlot(s,it);layoutBench(s);
    toast('Basket Swap: the next portion is loaded.');
    save();
  }else if(name==='secondDip'){
    if(s.fryRedip) return liftSecondDip(s);
    claimFryer(s);s.fryRedip={it:s.ready,t:0};s.svc=0;
    toast('Second Dip: lift the portion again before it darkens.');
  }else return false;
  return true;
}
function liftSecondDip(s) {
  const d=s.fryRedip, result=d?.it.fryResult;
  s.fryRedip=null;
  releaseFryer(s);
  if(!result || d.it!==s.ready) return false;
  const t=fryDipTime(result.t,d.t,result.ideal);
  d.it.q=result.base*fryQuality(t,result.ideal,fryZone(s));
  d.it.mat.color.copy(fryColor(t,result.ideal)).convertSRGBToLinear();
  result.used=true;
  s.data.oil=Math.min(1,(s.data.oil||0)+CONSUME.oilWear*.25);
  layoutFryingOutputs(s);
  toast(fryMsg(d.it,t,result.ideal,fryZone(s)));
  save();return true;
}

// Vad håll E gör som skötsel vid stationen just nu: 'refill', 'oil', 'filter' eller null.
export function serviceKind(s, tubIndex = null) {
  if (!s || s.k === undefined || s.frying || s.fryRedip || s.hung?.length || !fryManualActorFree(s)) return null;
  if (s.busy && !isAuto(s) && !(tubIndex !== null && aimedSeasoning(s) && !s.prog)) return null; // ladda kar före bearbetning, även med chips i skålen
  if (s.k === 4 && productOf(s.line.i) !== 'chips') return null; // Next 26: frysen och pannan har ingen krydda
  if (s.k === 3 && productOf(s.line.i) === 'vodka') return null; // jäskaret har ingen olja
  if (s.k === 4) return s.seasoningRound || refillFlavor(s) === null ? null : 'refill'; // Next 24: bara med en burk i handen
  if (s.k === 3 && fryerWorn(s) > 0.15) {
    if (fryTechAt(s) && s.fryFilter && sk('fry_filter_control') && mayFilter(s)) return 'filterControl';
    if (G.stock.oil > 0) return 'oil';
    if (G.stock.filters > 0 && (s.data.filters || 0) < CONSUME.maxFilters) return 'filter';
  }
  return null;
}
export function stopShakerRefill(s, pid = session.pid) {
  if (!s || (s.svcPid && s.svcPid !== pid)) return;
  s.svc = 0; s.svcTub = null; s.svcFlavor = null; s.svcPid = null;
}
function service(s, dt, tubIndex = null) {
  const personal = tubIndex !== null && aimedSeasoning(s);
  // A different player never inherits someone else's partly poured jar.
  if (personal && s.svcPid && s.svcPid !== session.pid) return;
  if (personal && tubIndex !== s.data.sel) { stopShakerRefill(s); return; }
  const kind = serviceKind(s, tubIndex);
  if (!kind) { stopShakerRefill(s); return; }
  if (kind === 'refill') {
    const f = jarOf().f, i = refillTubIndex(s, f);
    if (s.svcTub !== i || s.svcFlavor !== f) s.svc = 0;
    s.svcTub = i; s.svcFlavor = f; if (personal) s.svcPid = session.pid;
  }
  s.svcT = performance.now(); // spicedisplay.js visar burken som häller så länge E hålls in
  P.stamp = P.stamp || 0.25;
  if (kind==='filterControl'){
    s.fryFilterHeld=true;s.fryFilterTime=0;
    s.svc=Math.min(1.30,(s.svc||0)+dt/CONSUME.serviceHold);
    return;
  }
  if(kind==='oil'||kind==='filter'){
    claimFryer(s);s.fryServiceHeld=true;
  }
  s.svc = (s.svc || 0) + (dt * workSpeed()) / (kind === 'refill' ? CONSUME.refillHold : CONSUME.serviceHold);
  if (s.svc < 1) return;
  s.svc = 0;
  if (kind === 'refill') {
    const j = jarOf(), f = j.f, i = s.svcTub, h = s.data.tubs[i];
    const ratio=validBlendRatio(j.ratio), replace=h.f!==f||validBlendRatio(h.ratio)!==ratio;
    const back=replace&&h.n?h.n:0, old=h.f;
    if(replace){if(back)stashSeasoning(G.stock,h.f,back,h.ratio); h.f=f;h.n=0;h.ratio=ratio;}

    const cap = seasonCapacity(s), n = Math.min(cap - h.n, j.n);
    j.n -= n; h.n += n;
    s.data.sel = i; // karet man fyllde blir det valda
    if (j.n <= 0) me().jar = null;
    if (personal) stopShakerRefill(s);
    const left = j.n > 0 ? ` ${j.n} servings left in the jar.` : ' The jar is empty.';
    const vessel = aimedSeasoning(s) ? (seasonCompartments(s) > 1 ? `compartment ${i + 1}` : 'the shaker') : `tub ${i + 1}`;
    toast(`Filled ${vessel} with ${FLAVORS[f].n} (${h.n}/${cap}).${left}${back ? ` The remaining ${FLAVORS[old].n} seasoning went back to the shelf.` : ''}`);
  } else if (kind === 'oil') {
    const flush=frySetting(s,'fry_full_flush');
    G.stock.oil--; s.data.oil = 0; s.data.filters = 0;
    if(flush) s.data.fryCrumbs=0; else if(fryTechAt(s))s.data.fryCrumbs=fryCrumbs(s)*.40;
    if(fryTechAt(s))releaseFryer(s);
    toast(flush?'Full Flush: fresh oil and a clean fryer bottom.':'Fresh oil in the fryer');
  } else {
    G.stock.filters--; s.data.filters = (s.data.filters || 0) + 1; s.data.oil = Math.max(0, s.data.oil - CONSUME.filterCut);
    if(fryTechAt(s)){s.data.fryCrumbs=Math.max(0,fryCrumbs(s)-FRY_TECH.filterClarity);releaseFryer(s);}
    toast(`Oil filtered (${s.data.filters}/${CONSUME.maxFilters} before it must be changed)`);
  }
  save();
}

function tickFryTechniques(s,dt) {
  if(s.fryCheck>0)s.fryCheck=Math.max(0,s.fryCheck-dt);
  if(s.fryShake>0)s.fryShake=Math.max(0,s.fryShake-dt);
  for(const it of [s.ready,...s.rdy])if(it?.fryRest>0)it.fryRest=Math.max(0,it.fryRest-dt);
  if (s.fryRedip) {
    s.fryRedip.t+=dt;
    if(s.fryRedip.t>=FRY_TECH.dipLimit)liftSecondDip(s);
    else {const [x,,z]=fryBasketSpot(s,0);s.fryRedip.it.g.position.set(x,FRY_WELL.down+.04,z);}
  }
  if(!s.fryFilter){
    if(session.coopRole && s.fryPid && !s.frying && !s.fryRedip){
      if(s.fryServiceHeld)s.fryServiceHeld=false;
      else {s.svc=0;releaseFryer(s);}
    }
    return;
  }
  if(s.fryFilterHeld){s.fryFilterHeld=false;return;}
  if(!s.svc){
    // A prepared filter never reserves the station indefinitely.
    s.fryFilterTime=(s.fryFilterTime||0)+dt;
    if(s.fryFilterTime>12){s.fryFilter=false;releaseFryer(s);}
    return;
  }
  const clarity=Math.min(1,s.svc);
  s.svc=0;
  if(!mayFilter(s)||s.busy||s.frying){s.fryFilter=false;releaseFryer(s);return;}
  if(clarity<.25){toast('Keep holding the filter until the oil starts clearing.');return;}
  G.stock.filters--;s.data.filters=(s.data.filters||0)+1;
  s.data.oil=Math.max(0,(s.data.oil||0)-CONSUME.filterCut*clarity);
  s.data.fryCrumbs=Math.max(0,fryCrumbs(s)-FRY_TECH.filterClarity*clarity);
  s.fryFilter=false;releaseFryer(s);
  toast(clarity>=1?'Filter Control: the oil is clear.':'Filter Control: stopped before the oil was clear.');
  save();
}
export function breakPart(s, part) {
  setWear(s.data,part,1); s.data.repairJob=null; s.broken = true; s.part = part; s.data.broken = part; s.repair = 0; s.open = false;
}
export const partPrice = (id) => price(Math.round(PARTS[id].price * (effV('ownparts') || 1))); // Next 29: Own spare parts
export const partsInStock = (id) => G.stock.parts[id] || 0;
export const incomingParts = (id) => G.orders.filter((o) => o.kind === 'part' && o.part === id).reduce((a, o) => a + o.n, 0);
// Delar visas och säljs först när de passar en installerad maskin, även innan den behöver lagas.
export const machinePartUsers = (id) => [...new Set(lines.filter(Boolean).flatMap((l) =>
  l.st.filter((s) => isAuto(s) && s.d.parts.includes(id)).map((s) => s.d.name)))];


// The station information panel is also the service hatch. All mutation happens here,
// including when a guest operates it via the host. A spare is consumed only on success.
export const repairParts=s=>!s?.data||!s.d?[]:isAuto(s)?s.d.parts:s.data.tool?['tool']:[];
export const repairPartName=(s,id)=>id==='tool'?(toolDef(s)?.n||'Hand tool'):PARTS[id]?.n;
export const repairBasis=s=>JSON.stringify([s.data.tier,s.data.tool?.lv??null,s.data.broken??null,s.data.repairSerial||0,s.data.repairJob?.rev??null]);
export const repairSkill=id=>!!sk(id);
export function repairView(s) {
  const ids=repairParts(s), j=s.data.repairJob;
  return {ids,j,basis:repairBasis(s),exact:repairSkill('repair_wear_check')||hasResearch('repair_diagnostic_meter'),
    fault:repairSkill('repair_fault_finder')?worstPart(s.data,ids):null, test:repairSkill('repair_test_run'),
    tolerance:j?repairTolerance(j,repairSkill,hasResearch):0,
    recover:repairSkill('repair_part_recovery')||repairSkill('tinker'),meter:hasResearch('repair_diagnostic_meter')};
}
function repairAction(s,a) {
  if(!repairParts(s).length||session.heldStation===s||Math.min(Math.hypot(P.x-s.x,P.z-s.z),Math.hypot(P.x-s.sx,P.z-s.sz))>2.65)return;
  if(a.basis!==repairBasis(s))return toast('Equipment changed. Review the current service panel.');
  const d=s.data, j=d.repairJob, ids=repairParts(s);
  if(a.kind==='cancel'){
    if(j){d.repairJob=null;d.repairSerial=(d.repairSerial||0)+1;save();}
    return;
  }
  if(a.kind==='start'){
    if(j||!ids.includes(a.part)||!['service','replace','recover'].includes(a.mode))return;
    if(!isAuto(s)&&(s.busy||s.cur||s.frying||s.seasoningRound))return toast('Finish the current batch before servicing the hand tool.');
    const w=wearLevel(d,a.part);
    if(w<.18)return toast('This component is in good condition.');
    if(a.mode==='service'&&w>=1)return toast('A failed part must be replaced.');
    if(a.mode==='recover'&&(w<.35||w>=1||!repairView(s).recover))return;
    if(a.mode==='replace'&&(a.part==='tool'?G.money<toolFixCost(s):partsInStock(a.part)<=0))return toast('Order a spare part first.');
    const serial=(d.repairSerial||0)+1;d.repairSerial=serial;
    d.repairJob=newRepairJob(a.part,a.mode,session.pid,{
      precision:hasResearch('repair_precision_tools'),fast:repairSkill('repair_fast_hands'),
      clean:repairSkill('repair_clean_sweep'),rhythm:repairSkill('repair_service_rhythm')},serial);
    save();return;
  }
  if(!j||!ids.includes(j.part))return;
  // A different player may continue the shared job; their personal perks apply only
  // to what they actually do. Explicit cancel is always available, even after reconnect.
  if(j.pid!==session.pid)return toast('Another player started this job. Cancel it to take over.');
  if(a.kind==='dial'){if(moveDial(j,a.delta))save();return;}
  if(a.kind==='test'){
    if(repairSkill('repair_test_run')){j.tested=true;j.rev++;save();}
    return;
  }
  if(a.kind!=='tap')return;
  if(j.mode==='replace'&&(j.part==='tool'?G.money<toolFixCost(s):partsInStock(j.part)<=0))return toast('A spare part is no longer available.');
  const result=repairTap(j,repairTolerance(j,repairSkill,hasResearch),j.mode==='service'&&repairSkill('repair_gentle_adjust'));
  j.tested=false;
  if(result==='miss'){toast('Alignment missed. Try again.');save();return;}
  if(result!=='done'){save();return;}
  const w=wearLevel(d,j.part);
  d.repairTuned||={};delete d.repairTuned[j.part];
  if(j.mode==='replace'){
    if(j.part==='tool')spend('parts',toolFixCost(s));else G.stock.parts[j.part]--;
    setWear(d,j.part,j.perfect&&repairSkill('repair_precision_fit')?0:.10);
    if(d.broken===j.part){d.broken=null;s.broken=false;s.part=null;s.open=false;s.repair=0;}
  } else if(j.mode==='recover'){
    setWear(d,j.part,Math.max(0,w-.48));
  } else {
    setWear(d,j.part,Math.max(0,w-serviceRestore(hasResearch)));
    if(j.perfect&&repairSkill('repair_fine_tune'))d.repairTuned[j.part]=true;
  }
  gainXp('repair',j.mode==='replace'?SKILL.xpRepair:j.mode==='recover'?20:15);
  d.repairJob=null;d.repairSerial=(d.repairSerial||0)+1;
  toast(`${repairPartName(s,j.part)}: ${j.mode==='service'?'service complete':j.mode==='recover'?'recovered':'replacement fitted'}.`);
  save();
}

const spotFree = (line, x) => !line.items.some((i) => !i.inside && Math.abs(i.x - x) < ITEM_GAP + 0.05);
export const hasBelt = () => false; // äldre linjekod får inte aktivera ett uttjänt band
export const handCap = () => CARRY[G.equip.carry].cap; // det som syns i händerna (korg eller låda)
export const carryCap = () => handCap() + BACKPACKS[G.equip.pack || 0].cap; // plus ryggsäcken

// ---------- IN- och OUT-ytor vid stationerna (Otto) ----------
export const surfLv = (s, side) => (s.data && s.data[side === 'in' ? 'sin' : 'sout']) || 0;
export const inCap = (s) => (s.k === 0 ? Math.max(INSPECT.bench, SURFACES.in[surfLv(s, 'in')].cap)
  : Math.max(aimedPeeling(s) && crankTool(s) && sk('peelqueue') ? 1 : 0, SURFACES.in[surfLv(s, 'in')].cap));
export const outCap = (s) => (s.k === 0 ? Math.max(INSPECT.tray, SURFACES.out[surfLv(s, 'out')].cap) : Math.max(SURFACES.out[surfLv(s, 'out')].cap, toolBatch(s)));
export const outCount = (s) => (s.ready ? 1 : 0) + (s.rdy ? s.rdy.length : 0);
export const surfPending = (s, side) => G.orders.find((o) => o.kind === 'surf' && o.line === s.line.i && o.k === s.k && o.side === side);
// Samma rutnät för alla nivåer, inklusive grundbrickan.
export const surfSpot = (s, side, i) => traySpot(s, side < 0 ? 'in' : 'out', i);
function layoutPin(s) {
  (s.pin || []).forEach((it, i) => {
    if (it.armFlight) return;
    it.g.visible = true; it.g.rotation.set(0, stationYaw(s), 0);
    it.g.position.set(...surfSpot(s, -1, i));
  });
}

// ---------- hyllor och bärande ----------
// Varorna på en hylla läggs i ett litet rutnät.
const machineSlot = (x,z,i) => [x + (i % 2 - .5) * .26, BELT_Y + .043, z + (Math.floor(i / 2)-1) * .21];
function layoutTray(arr, x, z) {
  arr.forEach((it, i) => {
    if (it.armFlight) return;
    it.g.visible = true; it.g.rotation.set(0, 0, 0);
    it.g.position.set(...machineSlot(x,z,i));
  });
}
// Begagnad skärmaskin matas med en potatis; från New kan hela lasten gå i magasinet.
const hasCutHopper = (s) => s.k === 2 && s.data.tier >= 2;
const canSwapCutTray = (s) => s.k === 2 && s.data.tier >= 4;
export const machineInCap = (s) => hasCutHopper(s) ? SLICER_MACHINE.hopper : s.k === 2 && isAuto(s) ? 1 : TRAY_CAP;
const queuedCutOut = (s) => s.cutReserve?.length || 0;
export const machineOutCount = (s) => queuedCutOut(s) + s.out.length;
const ownedSlot=(s,side,i=0)=>stationPoint(s,side*entryOffset(s.k)+(i%2-.5)*.26,BELT_Y+.043,(Math.floor(i/2)-1)*.21);
const machineInputSlot = (s, i) => {
  if(s.data.machineId){if(!hasCutHopper(s)||i<TRAY_CAP)return ownedSlot(s,-1,i);const row=i-TRAY_CAP;return stationPoint(s,-.43+(row%3-1)*.19,2.9+Math.floor(row/3)*.055,-.39+Math.floor(row/3)*.23);}
  if (!hasCutHopper(s) || i < TRAY_CAP) return machineSlot(s.inX,s.z,i);
  const row = i - TRAY_CAP;
  return [s.x-.43+(row%3-1)*.19,2.9+Math.floor(row/3)*.055,s.z-.39+Math.floor(row/3)*.23];
};
const layoutIn = (s) => {
  s.inQ.forEach((it,i)=>{
    if(it.armFlight)return;
    it.g.visible=true;it.g.rotation.set(0,0,0);
    it.g.position.set(...machineInputSlot(s,i));
  });
};
const layoutOut = (s) => {
  if(s.data.machineId){for(const [i,it] of s.out.entries()){if(it.armFlight)continue;it.g.visible=true;it.g.rotation.set(0,stationYaw(s),0);it.g.position.set(...ownedSlot(s,1,i));}}else layoutTray(s.out, s.outX, s.z);
  if (s.cutReserve?.length) {
    if(s.data.machineId){s.cutReserve.forEach((it,i)=>{if(!it.armFlight){it.g.visible=true;it.g.position.set(...ownedSlot(s,1,i));}});}else layoutTray(s.cutReserve, s.outX, s.z);
    const y = s.outSwapTray?.position.y ?? BELT_Y - .34;
    for (const it of s.cutReserve) it.g.position.y = y + .045;
  }
};
const takeMachineOut = (s) => (queuedCutOut(s) ? s.cutReserve : s.out).shift();
function cutTrayExchange(s) {
  if (!canSwapCutTray(s) || !works(s) || hasBelt(s.line)
    || s.out.length < TRAY_CAP || queuedCutOut(s) + s.out.length > TRAY_CAP * SLICER_MACHINE.spareOutTrays) return false;
  // Reservfacket rymmer exakt en hel bricka. Det töms före den aktiva brickan.
  s.cutReserve = [...(s.cutReserve || []), ...s.out.splice(0, TRAY_CAP)];
  s.cutSwapClock = .38;
  if (s.outSwapTray) s.outSwapTray.position.y = BELT_Y + .03;
  layoutOut(s);
  return true;
}
function loadMachineInput(s, quiet, reject = ()=>false) {
  const capacity = machineInCap(s), maxLoad = hasCutHopper(s) ? capacity : 1;
  let n = 0;
  while (s.inQ.length < capacity && n < maxLoad) {
    const it = takeFor(s, reject);
    if (!it) break;
    s.inQ.push(it); n++;
  }
  if (n) {
    layoutIn(s);
    if (!quiet) toast(hasCutHopper(s) ? `Loaded ${n} into the batch hopper (${s.inQ.length}/${capacity}).` : 'Put one item on the IN tray.');
  }
  return n;
}
// En färdig vara lämnas efter stationen, där nästa arm eller spelaren kan hämta den.
// En färdig vara lämnas vidare: på bandet om det finns plats, annars på hyllan efter stationen.
function release(s, it) {
  const line = s.line;
  if (hasBelt(line) && !machineOutCount(s) && spotFree(line, s.outX)) { it.x = s.outX; placeOnBelt(it, line); line.items.push(it); return true; }
  if (s.out.length >= TRAY_CAP) return false;
  it.x = s.outX; s.out.push(it); layoutOut(s);
  return true;
}

// En påse som data (pris, kvalitet, recept). fl: påsens smak, för att kunna ritas om efter laddning.
function bagRec(line, it) {
  const g = qualityPct(line.i, it.r, it.q); // Next 19: kvalitet i procent
  return { p: bagPrice(it.q, (it.r ? recipeMult(it.r) : 1) * gradePrice(g) * (it.trimmed ? 0.9 : 1)), q: it.q, g, rid: it.r ? it.r.id : 'classic', fl: it.fl, ...(it.seal ? { seal: { ...it.seal } } : {}), ...(it.trimmed ? {trimmed:it.trimmed} : {}) };
}
function addToCrate(line, it) {
  if(it.cellarStep)return false;
  if (line.crate.length >= CRATE_SIZE) return false;
  const k = line.crate.length;
  line.crate.push(bagRec(line, it));
  it.g.visible = true;
  line.pile.push(it.g);
  placeInCrate(line, it.g, k);
  return true;
}
// Otto 2026-12-16: påsarna står upprätt i chipshyllan bredvid disken, 2 rader om 5 på varje plan.
function placeInCrate(line, g, k) {
  g.visible=!line.shopDisplay.carried;
  const S = SHOP.shelf, per = S.cols * S.rows, lv = Math.min(S.ys.length - 1, Math.floor(k / per)), j = k % per;
  const col = j % S.cols, row = Math.floor(j / S.cols), cw = (S.w - 0.2) / S.cols;
  // Den öppna översta hyllan fylls först. Vänd bakre raden mot personalen.
  const level = PLACE.shopDivider ? S.ys.length - 1 - lv : lv;
  const rear = PLACE.shopDivider && level === S.ys.length - 1 && row;
  if (PLACE.shopDivider) {
    g.position.set(...stationPoint(line.shopDisplay, cw * (col - (S.cols - 1) / 2), S.ys[level] + 0.02, (row ? 0.14 : -0.14)));
    g.rotation.set(0, line.shopDisplay.yaw + (rear ? 0 : Math.PI), 0);
    return;
  }
  g.position.set(...stationPoint(line.shopDisplay, - (S.w - 0.2) / 2 + cw * (col + 0.5), S.ys[level] + 0.04 + (k >= per * S.ys.length ? 0.45 : 0), (row ? 0.15 : -0.15)));
  g.rotation.set(0.1, line.shopDisplay.yaw + (rear ? 0 : Math.PI) + ((k * 37) % 7) * 0.04 - 0.12, ((k * 53) % 9) * 0.01 - 0.04);
}

// ---------- kartonger ----------
// Receptet med flest påsar i lådan, om det räcker till en kartong.
export function packable(line) {
  const cnt = {};
  for (const c of line.crate) if (!PRODUCT_RECIPES[c.rid]) cnt[c.rid] = (cnt[c.rid] || 0) + 1; // kartonger bara för chips
  const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] >= CARTON.size ? best[0] : null;
}
// Next 19: kartongerna håller isär kvalitetsnivåerna, c.gs = { nivå: antal }. minG = lägsta nivå som räknas.
export const cartonsOf = (rid, minG = 1) => { const c = G.cartons[rid]; if (!c) return 0; if (minG <= 1) return c.n; return Object.entries(c.gs || {}).reduce((a, [g, n]) => a + (+g >= minG ? n : 0), 0); };
export const cartonGrades = (rid) => (G.cartons[rid] ? G.cartons[rid].gs || {} : {});
// Ta n kartonger, de sämsta nivåerna som räcker först (de finaste sparas). Ger snittkvaliteten i procent.
function takeCartons(rid, n, minG = 1) {
  const c = G.cartons[rid];
  let left = n, sum = 0;
  for (const g of Object.keys(c.gs).map(Number).sort((a, b) => a - b)) {
    if (g < minG || !left) continue;
    const k = Math.min(left, c.gs[g]);
    c.gs[g] -= k; if (!c.gs[g]) delete c.gs[g];
    left -= k; sum += k * (g * 10 - 5);
  }
  c.n -= n - left; if (c.n <= 0) delete G.cartons[rid];
  // Bara ett grafiskt kvitto på kartonger som faktiskt lämnade lagret.
  if(n>left){
    const equipped = lines.filter(l=>l&&productOf(l.i)==='chips'&&l.st[5].data.tier);
    const line=equipped.find(l=>lineRecipe(l.i).id===rid)||equipped[0];
    if(line){
      if(!line.dispatchFX?.n)line.dispatchFX={t:0,n:0};
      line.dispatchFX.n=Math.min(8,line.dispatchFX.n+n-left);
    }
  }

  return n - left ? sum / (n - left) : 0;
}
// Snittkvaliteten i procent för ett recepts kartonger.
export const cartonPct = (rid) => { const gs = cartonGrades(rid), n = Object.values(gs).reduce((a, b) => a + b, 0); return n ? Object.entries(gs).reduce((a, [g, k]) => a + k * (g * 10 - 5), 0) / n : 50; };
export const cartonTotal = () => Object.values(G.cartons).reduce((a, c) => a + c.n, 0);
// Packbordet (Otto 2026-12-16): påsarna läggs med Q direkt ned i kartongen, inte via säljhyllan.
// Stegen: 1 = vik kartongen, 2–13 = påsarna (en per påse i kartongen), 14 = stäng flikarna, 15 = tejpa och klart.
// Påsarna i den öppna kartongen ligger i line.box och sparas med linjen (G.benches).
const cartonGrade = bags => bags.length ? gradeOf(cartonPercent(bags)) : null;
const boxOf = (line) => line.box || (line.box = []);
const packState = (line) => {
  const pk = line.pk || (line.pk = { step: 0, rid: null, acc: 0, done: 0 }), b = boxOf(line);
  if (b.length && pk.step < 1 + b.length) { pk.step = 1 + b.length; pk.rid = b[0].rid; } // efter laddning
  return pk;
};
export const boxCount = (line) => boxOf(line).length;
export const boxRecipe = (line) => (boxOf(line)[0] || {}).rid || null;
export const packSteps = () => CARTON.size + 3;
// Kan E göra något vid packbordet: vika en kartong, eller stänga och tejpa en full.
export const packCanE = (line) => { const pk = packState(line); return !line.pack.carried && pk.done <= 0.45 && (pk.step === 0 || boxCount(line) >= CARTON.size); };
const cartonSelection = new WeakMap();
const cartonPick = line => {
  if (!cartonSelection.has(line)) cartonSelection.set(line, {});
  return cartonSelection.get(line);
};
const liveCartonOrders = () => G.deals.filter(d => gameDay() <= d.due);
export function cartonSkillControl(line, cmd) {
  const b = boxOf(line), pk = packState(line), pick = cartonPick(line);
  if (!b.length || pk.step > CARTON.size + 1) return;
  if (cmd === 'inspect' && sk('grade_check')) {
    pick.index = Number.isInteger(pick.index) ? (pick.index + 1) % b.length : weakestBag(b);
  } else if (cmd === 'swap' && sk('bag_swap') && Number.isInteger(pick.index)) {
    const bag = b[pick.index];
    if (bag) act('bagTechnique', { s:line.pack, name:'swap', index:pick.index, expected:bag.q });
  } else if (cmd === 'order' && sk('order_match')) {
    const orders = liveCartonOrders(), i = orders.findIndex(d => d.id === pick.order);
    pick.order = orders[(i + 1) % orders.length]?.id;
    if (!pick.order) toast('No accepted wholesale orders. Check Sales → Orders at the office.');
  }
}
export const raisedCartonBag = line => sk('grade_check') && packState(line).step <= CARTON.size + 1
  ? cartonPick(line).index : null;
export function cartonSkillView(line) {
  const b = boxOf(line), pk = line.pk, pick = cartonPick(line);
  if (!b.length || (pk?.step || 0) > CARTON.size + 1) {
    delete pick.index; delete pick.order;
    return null;
  }
  const weak = weakestBag(b), selected = sk('grade_check') && Number.isInteger(pick.index) ? b[pick.index] : null;
  const order = sk('order_match') ? liveCartonOrders().find(d=>d.id===pick.order) : null, grade = cartonGrade(b);
  const target = order && (order.minG || 1);
  return { check:!!sk('grade_check'), swap:!!sk('bag_swap'), orders:!!sk('order_match'), grade,
    weakest:selected ? [weak,bagPercent(b[weak])] : null, selected:selected ? [pick.index,bagPercent(selected)] : null,
    match:order ? { buyer:BUYERS[order.buyerId]?.n || 'Wholesale order', rid:order.rid, target, recipe:b[0].rid===order.rid,
      ready:b.length===CARTON.size && b[0].rid===order.rid && grade>=target } : null,
  };
}
function cartonSwap(line, {name,index,expected}) {
  if (name!=='swap' || !sk('bag_swap') || line.pack.carried || !Number.isInteger(index)) return;
  const pk = packState(line), b = boxOf(line), bag = b[index];
  if (!bag || pk.step > CARTON.size + 1 || pk.done > .45) return;
  if (expected !== bag.q) return toast('This bag changed. Inspect the carton again.');
  const c = session.carry;
  const at = c.findIndex(it=>it.stage===5 && it.r?.id===bag.rid && it.q!==bag.q);
  // Två olika exemplar kan ha precis samma kvalitet och är fortfarande utbytbara.
  const i = at < 0 ? c.findIndex(it=>it.stage===5 && it.r?.id===bag.rid) : at;
  if (i<0) return toast('Carry another bag of exactly the same recipe to swap it in.');
  const newBag = c[i];
  c[i] = makeBag(bag); b[index] = bagRec(line,newBag);
  scene.remove(newBag.g); save();
  return toast(`Swapped bag ${index+1}. Estimated carton grade: ${cartonGrade(b)}.`);
}
function packStep(line) {
  const pk = packState(line), N = CARTON.size;
  if (!packCanE(line)) return;
  pk.acc = 0;
  const [x,,z] = stationPoint(line.pack,line.pv.x,1.1,line.pv.z);
  if (pk.step === 0) { pk.step = 1; emit(x, 1.1, z, pm.steam, 2, { s: 0.15, v: 0.3, vy: 0.5, life: 0.4, size: 0.05 }); return; } // vikt
  pk.step = Math.max(pk.step, N + 1) + 1;
  if (pk.step === N + 2) emit(x, 1.1, z, pm.steam, 2, { s: 0.15, v: 0.3, vy: 0.5, life: 0.4, size: 0.05 }); // stängd
  if (pk.step >= N + 3) {
    const bags = boxOf(line).splice(0); cartonSelection.delete(line);
    pk.lastRid = bags[0].rid; pk.step = 0; pk.rid = null; pk.done = 0.9;
    storeCarton(bags);
    gainXp('bag', SKILL.xpPack);
  }
}
// Q vid packbordet: påsarna man bär läggs ned i kartongen (ett recept, tolv påsar). Bär man inga tas de tillbaka.
function packQ(line) {
  const pk = packState(line), b = boxOf(line), N = CARTON.size, c = session.carry;
  if (line.pack.carried || pk.done > 0.45) return;
  const chips = (it) => it.stage === 5 && it.r && !PRODUCT_RECIPES[it.r.id];
  if (!c.some(chips)) {
    if (c.some((it) => it.stage === 5)) return toast('Only chips go in cartons.');
    if (!b.length) return toast(`Packing table: carry finished bags here and press Q to put them in a carton (${N} bags of one recipe).`);
    if (pk.step > N + 1) return;
    let n = 0;
    while (b.length && !invFull()) { const r = b.pop(); toHand(makeBag(r)); n++; }
    if (!n) return fullMsg();
    pk.step = b.length ? 1 + b.length : 1; if (!b.length) pk.rid = null;
    return toast(`Took ${n} bag${n > 1 ? 's' : ''} back out of the carton.`);
  }
  if (b.length >= N) return toast('The carton is full. Hold E to close and tape it.');
  const rid = b.length ? b[0].rid : null;
  let n = 0, other = false;
  const order = c.map((it, k) => k).filter((k) => chips(c[k])).sort((i, j) => c[j].q - c[i].q); // de bästa först
  const take = [];
  for (const k of order) {
    const want = rid || (take[0] && take[0].r.id) || c[k].r.id;
    if (c[k].r.id !== want) { other = true; continue; }
    if (b.length + take.length >= N) break;
    take.push(c[k]);
  }
  for (const it of take) { c.splice(c.indexOf(it), 1); b.push(bagRec(line, it)); scene.remove(it.g); n++; }
  if (pk.step === 0) emit(...stationPoint(line.pack,line.pv.x,1.1,line.pv.z), pm.steam, 2, { s: 0.15, v: 0.3, vy: 0.5, life: 0.4, size: 0.05 }); // kartongen viks av sig själv
  pk.step = 1 + b.length; pk.rid = b[0].rid;
  const left = N - b.length;
  toast(`Put ${n} bag${n > 1 ? 's' : ''} of ${recipeById(pk.rid).n} in the carton (${b.length}/${N}).${left ? '' : ' Full: hold E to close and tape it.'}${other ? ' One carton holds one recipe.' : ''}`);
  save();
}

// Kartongmaskinen packar från säljhyllan när linjen sparar påsarna till kartonger: tolv påsar av samma recept.
function packCarton(line) {
  const rid = packable(line);
  if (!rid) return false;
  const bags = [];
  for (let i = line.crate.length - 1; i >= 0 && bags.length < CARTON.size; i--) {
    if (line.crate[i].rid !== rid) continue;
    bags.push(line.crate[i]);
    line.crate.splice(i, 1);
    scene.remove(line.pile[i]); line.pile.splice(i, 1);
  }
  line.pile.forEach((g, k) => placeInCrate(line, g, k));
  storeCarton(bags);
  return true;
}
// En färdig kartong in i lagret, med påsarnas snittkvalitet som nivå.
function storeCarton(bags) {
  const rid = bags[0].rid, n = bags.length;
  const q = bags.reduce((a, b) => a + b.q, 0);
  const c = G.cartons[rid] || (G.cartons[rid] = { n: 0, q: 0, gs: {} });
  c.q = (c.q * c.n + q / n) / (c.n + 1); c.n++; // medelkvalitet för kartongerna
  const g = cartonGrade(bags); c.gs = c.gs || {}; c.gs[g] = (c.gs[g] || 0) + 1; // kartongens nivå = påsarnas snitt
  // påsarna räknas som sålda först när grossisten betalar
  toast(`Packed a grade ${g} carton of ${recipeById(rid).n} (${cartonsOf(rid)} in storage). Sell cartons on the office computer: Sales → Orders or Export.`);
  save();
}

// ---------- grossister ----------
export const repBonus = () => (G.rep / 100) * 0.25;
function newOffer() {
  const own = ownedRecipes(), active = new Set([...G.offers, ...G.deals].map(o => o.buyerId));
  const options = Object.keys(BUYERS).filter(id => orderBuyerOpen(id) && own.some(r => orderBuyerLikes(id, r.id)));
  // Visa gärna nyöppnade köpare först, men erbjud också enklare ordrar om de större är upptagna.
  const buyerId = options.slice().reverse().find(id => !active.has(id)) || options.at(-1);
  if (!buyerId) return false;
  const B = BUYERS[buyerId], choices = own.filter(r => orderBuyerLikes(buyerId, r.id));
  const r = choices[Math.floor(Math.random() * choices.length)];
  const n = B.cartons <= 2 ? B.cartons : B.cartons - Math.floor(Math.random() * 2);
  const ppc = Math.round(CARTON.size * bagPrice(0.9, recipeMult(r)) * (WHOLESALE.premium + repBonus()) * marketMult(r.id) * rawSellMult(r));
  G.offers.push({ id: Math.floor(G.time * 10) + G.offers.length, buyer: B.n, buyerId, minG: B.minG, rid: r.id, n, ppc,
    due: gameDay() + 1 + (n > 2 ? 1 : 0), expires: G.time + DAY_LENGTH });
  return true;
}
export const offerStockCheck = o => wholesaleStock(G.cartons[o.rid], o, liveCartonOrders());
function activeOffer(o) {
  return wholesaleOpen() && o && o.expires > G.time && gameDay() <= o.due &&
    (!o.buyerId || (orderBuyerOpen(o.buyerId) && orderBuyerLikes(o.buyerId, o.rid)));
}
function updateWholesale() {
  G.offers = G.offers.filter((o) => o.expires > G.time);
  if (wholesaleOpen() && G.time >= G.nextOffer) {
    G.nextOffer = G.time + WHOLESALE.every;
    if (G.offers.length < WHOLESALE.maxOffers && newOffer()) { toast('New carton order offer on the office computer (Sales → Orders)'); }
  }
  for (const d of G.deals) if (gameDay() > d.due && !d.missed) {
    d.missed = true;
    G.rep = Math.max(0, G.rep - WHOLESALE.repLoss);
    toast(`Missed delivery to ${d.buyer}. Your reputation drops to ${G.rep}.`);
  }
  G.deals = G.deals.filter((d) => !d.missed);
}

// ---------- inventory och lösa föremål (Next 7c) ----------
// Varje vara är ett eget föremål. Spelaren bär dem i sin inventory (hand, korg, trälåda),
// kan lägga dem var som helst (G) och plocka upp dem igen (Q).
export const STAGE_NAMES = ['potato', 'peeled potato', 'slices', 'fried chips', 'seasoned chips', 'bag of chips'];
export const loose = []; // föremål som ligger fritt på golvet
// Next 26: varor efter steg 1 hör till sin produkt. li = linjen man lägger på (potatis passar alla linjer).
const fitsLine = (it, li) => !it.cellarStep && (li === undefined || it.stage <= 1 || itemProduct(it) === productOf(li));
const handHas = (stage, li) => session.carry.findIndex((it) => it.stage === stage && fitsLine(it, li));
// Otto 2026-12-15: chips som kom ut osaltade (tom trumma) kan läggas tillbaka i kryddstationen och kryddas igen.
export const reseason = (it, s) => s.k === 4 && it.stage === 4 && it.fl === UNSALTED && !(it.r && it.r.product) && productOf(s.line.i) === 'chips';
// Passar varan på den här stationen: föregående steg på rätt linje, eller osaltade chips vid kryddstationen.
export const fitsStation = (it, s) => (it.stage === s.k - 1 && fitsLine(it, s.line.i)) || reseason(it, s);
const handFor = (s) => session.carry.findIndex((it) => fitsStation(it, s));
// Receptet en vara får när den läggs på en linje: linjens produkt, eller chips med linjens plan.
const itemRecipe = (li, v) => PRODUCT_RECIPES[productOf(li)] || recipeFor({ ...planOf(li), variety: v || planOf(li).variety });
// Otto 2026-12-15: kryddburken man bär räknas mot inventoryt (en plats).
export const carried = () => session.carry.length + (me().jar ? 1 : 0);
const invFull = () => carried() >= carryCap();
function toHand(it) { resetChips(it); session.carry.push(it); }
// Sortera själv (Otto): på bänken läggs den bästa först, på golvet släpps den sämsta först.
function takeFor(s, reject = () => false) {
  let i = -1;
  session.carry.forEach((it, k) => { if (fitsStation(it, s) && !reject(it) && (i < 0 || it.q > session.carry[i].q)) i = k; });
  return i < 0 ? null : session.carry.splice(i, 1)[0];
}
function takeFromHand(stage, li) {
  let i = -1;
  session.carry.forEach((it, k) => { if (it.stage === stage && fitsLine(it, li) && (i < 0 || it.q > session.carry[i].q)) i = k; });
  return i < 0 ? null : session.carry.splice(i, 1)[0];
}
const pctList = (its) => its.map((it) => `${itemPct(it)} %`).join(', ');

// Q gör allt med föremål (Ottos loop): plocka upp och lägg ned. E är att arbeta med det som ligger på bänken.
// Handarbete utan band: Q vid säcken tar en potatis, Q vid en station lägger varan på bänken,
// håll E för att bearbeta den, Q tar upp den färdiga varan. Vid maskiner används IN- och OUT-borden.
const unchecked = (it) => it.stage === 0 && !it.ok;
// Okontrollerade potatisar som lagts tillbaka ligger till vänster på kontrollbordet.
const backSpot = (s, i) => traySpot(s, 'in', i);
function layoutBack(s) {
  s.back.forEach((it, i) => {
    if (it.armFlight) return;
    it.g.visible = true; it.g.rotation.set(0, stationYaw(s), 0);
    it.g.position.set(...backSpot(s, i));
  });
}
const manualStation = (s) => s && s.k !== undefined && !isAuto(s) && !hasBelt(s.line);
function dropNear(it, x, z, fromPlayer = false) {
  if (PLACE.shopDivider) {
    const dx = x - P.x, dz = z - P.z;
    if (fromPlayer) {
      const t = clearFraction(P.x, P.z, dx, dz, 0.23);
      x = P.x + dx * t; z = P.z + dz * t;
    }
    const free = (a, b) => (!YARD||yardContains(YARD,a,b,-.22)||bunkerContains(G,a,b,-.22)) && !loose.some(o => Math.hypot(a - o.g.position.x, b - o.g.position.z) < 0.42)
      && COL.every(([x0, x1, z0, z1]) => a <= x0 - 0.21 || a >= x1 + 0.21 || b <= z0 - 0.21 || b >= z1 + 0.21);
    if (!free(x, z)) {
      search: for (let r = 0.43; r < 3; r += 0.43) for (let i = 0; i < 16; i++) {
        const a = x + r * Math.cos(i * Math.PI / 8), b = z + r * Math.sin(i * Math.PI / 8);
        if (!free(a, b) || (fromPlayer && clearFraction(P.x, P.z, a - P.x, b - P.z, 0.21) < 1)) continue;
        x = a; z = b; break search;
      }
    }
  }
  it.g.visible = true; it.g.rotation.set(0, Math.random() * 6, 0);
  it.g.position.set(x, 0.005, z);
  loose.push(it);
}
// ---------- sparningen minns golvet, inventoryt och var man står (Otto 2026-12-15) ----------
// Föremålen sparas som { st, q, fl, rid, ... }: G.floor för golvet (gemensamt), G.players[pid].carry och .at för spelaren.
// at.prem = lokalen; efter en flytt gäller inte den gamla positionen.
// Stabilt id för golvföremål, inte deras tillfälliga plats i arrayen.
const coopItemIds = new WeakMap();
let coopItemSeq = 0;
export const coopItemId = (it) => {
  if (!it || it.jar) return null;
  if (!coopItemIds.has(it)) coopItemIds.set(it, ++coopItemSeq);
  return coopItemIds.get(it);
};
export function itemRec(it) {
  const o = { st: it.stage, q: Math.round(it.q * 1e4) / 1e4, fl: it.fl, rid: it.r ? it.r.id : undefined, sh: it.shape };
  if (session.coopRole) o.id = coopItemId(it);
  if (it.cellarStep) o.cellarStep=it.cellarStep;
  if (it.extraPortion) o.extra = 1;
  if (it.stage === 5 && it.seal) o.seal = it.seal;
  if (it.secondPass) o.sp = 1;
  if (it.trimmed) o.trim = it.trimmed;
  if (it.sliceRecovered) o.sr = 1;
  if (it.sliceBoost) o.sb = it.sliceBoost;
  if (it.stage === 4 && it.seasoningRec) o.seasoningRec = it.seasoningRec;
  if(it.stage===3 && it.fryResult) o.fr=[it.fryResult.t,it.fryResult.ideal,it.fryResult.base,!!it.fryResult.used];
  if (it.stage === 0 && it.wash) o.wash = washRecord(it.wash);
  if (it.stage === 0 && it.firstWash) o.fw = 1;
  if (it.bad) o.bad = 1;
  if (it.ok) o.ok = 1;
  if (it.stage === 0 && it.stockDay) o.sd = it.stockDay;
  if (it.w) o.w = it.w;
  if (it.mat && it.stage >= 2 && it.stage < 5) {
    o.c = it.mat.color.getHex(); // samma värden i en gammal solofil
    if (session.coopRole) o.rgb = it.coopFryColor || it.mat.color.toArray();
  }
  return o;
}
export function itemFrom(o) {
  const it = { g: new THREE.Group(), x: 0, inside: false, q: o.q, fl: o.fl, r: o.rid ? recipeById(o.rid) : undefined, bad: !!o.bad, ok: !!o.ok, shape: o.sh };
  if (session.coopRole && Number.isSafeInteger(o.id) && o.id > 0) {
    coopItemIds.set(it, o.id); coopItemSeq = Math.max(coopItemSeq, o.id);
  }
  if (Number.isInteger(o.cellarStep)&&o.cellarStep>=1&&o.cellarStep<=5&&o.rid==='vodka'&&o.st===CELLAR_STAGES[o.cellarStep])it.cellarStep=o.cellarStep;
  if (o.extra) it.extraPortion = true;
  if (o.st === 5) it.seal = savedSeal(o.seal);
  if (o.sp) it.secondPass = true;
  if (o.trim) it.trimmed = o.trim;
  if (o.sr) it.sliceRecovered = true;
  if (o.sb) it.sliceBoost = o.sb;
  if (o.st===4 && o.seasoningRec && Number.isFinite(o.seasoningRec.q0)
    && Number.isFinite(o.seasoningRec.dose) && Number.isFinite(o.seasoningRec.coverage)) it.seasoningRec = o.seasoningRec;
  if(o.st===3&&Array.isArray(o.fr)&&o.fr.length===4&&o.fr.slice(0,3).every(n=>Number.isFinite(n)&&n>=0&&n<=60)){
    it.fryResult={t:o.fr[0],ideal:o.fr[1],base:o.fr[2],used:o.fr[3]===true};
  }
  if(o.st===3){if(o.ftp===true)it.fryTiltPending=true;if(Number.isFinite(o.frt)&&o.frt>0)it.fryRest=Math.min(FRY_TECH.restSeconds,o.frt);}
  if (o.st===0) { it.wash=readWash(o.wash); it.firstWash=!!o.fw; }
  if (o.sd) it.stockDay = o.sd;
  if (o.w) it.w = o.w;
  if (o.c !== undefined) {
    it.mat = M(0xf0dca0, { roughness: 0.32, metalness: 0.02 });
    if (session.coopRole && Array.isArray(o.rgb)) it.mat.color.fromArray(o.rgb);
    else it.mat.color.setHex(o.c);
  }
  scene.add(it.g); setStage(it, o.st);
  return it;
}
let restored = false; // innan restoreWorld har körts finns inget i scenen att spara
beforeSave.push(() => {
  if (!restored) return;
  if (PLACE.layoutVersion) G.shedLayoutVersion = PLACE.layoutVersion;
  const p = G.players[session.pid] || (G.players[session.pid] = { cls: null, mainPointOffset:0 });
  if (session.started && !session.heldStation) p.at = { x: +P.x.toFixed(2), z: +P.z.toFixed(2), yaw: +P.yaw.toFixed(3), pitch: +P.pitch.toFixed(3), prem: G.premises };
  p.carry = session.carry.map(itemRec);
  G.floor = loose.map((it) => ({ ...itemRec(it), x: it.gridPendingDrop ? meter(it.gridPendingDrop[0]) : +it.g.position.x.toFixed(3), z: it.gridPendingDrop ? meter(it.gridPendingDrop[1]) : +it.g.position.z.toFixed(3), ry: +it.g.rotation.y.toFixed(2) }));
  for(const b of byBelt.values())b.rec.items=b.queue.map(o=>({...itemRec(o.item),d:+o.d.toFixed(4)}));
  G.benches = lines.filter(Boolean).map(line => lineRec(line,true)); // Otto 2026-12-16: allt vid stationerna, på bandet och på säljbordet
});
// Varorna vid stationerna: bänken, IN/OUT-ytorna, kontrollbordet, det som bearbetas (med hur långt det kommit),
// bandet (med läge) och påsarna på säljbordet. Det som är inne i en maskin ligger i busy och sparas där, inte på bandet.
const BENCH_LISTS = ['back', 'insp', 'pin', 'inQ', 'out', 'cutReserve', 'more', 'rdy', 'hung'];
const BENCH_ONE = ['busy', 'ready', 'cur', 'washAside', 'washPartner'];
function lineRec(line, persistent = false) {
  // Väntande fritöskorgar sparar valt lyftsätt och vilotid; nätbilden använder
  // separat visuell pose och ska inte bygga om föremål vid varje vilotids-tick.
  const record=it=>{const r=itemRec(it);if(persistent&&it.stage===3){
    if(it.fryTiltPending)r.ftp=true;
    if(it.fryRest>0)r.frt=it.fryRest;
  }return r;};
  return {
    i: line.i,
    st: line.st.map((s) => {
      const o = {};
      for (const k of BENCH_LISTS) if (s[k] && s[k].length) o[k] = s[k].map(record);
      for (const k of BENCH_ONE) if (s[k]) o[k] = record(s[k]);
      if (s.k === 5 && (s.bagPrimed || s.bagRound)) {
        if (s.bagPrimed) o.bagPrimed = true;
        if (s.bagRound) o.bagRound = {...s.bagRound, pid: null, holding: false, armed: true};
      }
      if (s.k === 2) {
        if (s.sliceBeat) o.sbt = s.sliceBeat;
        if (s.nextSliceBoost) o.nsb = s.nextSliceBoost;
        if (s.sliceBatchQ) o.sbq = s.sliceBatchQ;
        if (s.accN) { o.sn = s.accN; o.sa = s.acc; }
      }
      if (s.busy && aimedPeeling(s)) {
        if (s.peelMask) o.peelMask = s.peelMask;
        if (s.peelRescue) o.peelRescue = true;
        if (s.peelRescue && Number.isFinite(s.peelRescueQuality)) o.peelRescueQuality = s.peelRescueQuality;
      }
      if (s.busy || s.cur) { o.t = +(s.t || 0).toFixed(3); o.prog = +(s.prog || 0).toFixed(4); }
      if (session.coopRole && s.frying) o.frying = true;
      return o;
    }),
    belt: line.items.filter((it) => !it.inside && !it.done).map((it) => ({ ...itemRec(it), x: +it.x.toFixed(3) })),
    crate: (persistent || session.coopRole === 'host' // kundernas obetalda påsar står på hyllan igen efter omladdning
      ? line.crate.concat((line.cust?.list || []).flatMap(c=>c.paid ? [] : c.bags.map(b=>b.c)))
      : line.crate).map(c=>({...c})),
    box: boxOf(line).map((c) => ({ ...c })), // påsarna i den öppna kartongen på packbordet
  };
}
const INSIDE = { hung: true, back: true, insp: true, pin: true, more: true, busy: true, cur: true, washAside: true, washPartner: true };
function restoreLine(rec) {
  const line = lines[rec.i];
  if (!line) return;
  rec.st.forEach((o, slot) => {
    const s = line.st[slot];
    if (!s) return;const k=s.k;
    const mk = (r, key) => { const it = itemFrom(r); it.inside = !!INSIDE[key]; return it; };
    for (const key of BENCH_LISTS) if (o[key]) { if (!s[key]) s[key] = []; s[key].push(...o[key].map((r) => mk(r, key))); }
    for (const key of BENCH_ONE) if (o[key]) s[key] = mk(o[key], key);
    if (k === 5 && session.coopRole !== 'guest') {
      s.bagPrimed = o.bagPrimed === true;
      s.bagRound = s.busy ? restoreBagRound(o.bagRound) : null;
    }
    if (k === 2) {
      s.sliceBeat = o.sbt || 0;
      s.nextSliceBoost = o.nsb || 0;
      s.sliceBatchQ = o.sbq || 0;
      s.accN = o.sn || 0; s.acc = o.sa || 0;
    }
    if (s.busy || s.cur) { s.t = o.t || 0; s.prog = o.prog || 0; s.frying = false; }
    if (s.busy && aimedPeeling(s)) {
      if (!crankTool(s) && Number.isInteger(o.peelMask) && o.peelMask > 0 && o.peelMask <= PEEL.allPatches) {
        s.peelMask = o.peelMask; s.peelPatch = peelPatch(o.peelMask); s.peelAwait = true;
      }
      if (crankTool(s) && o.peelRescue && !s.more.length) {
        s.peelRescue = true;
        s.peelRescueQuality = Number.isFinite(o.peelRescueQuality) ? Math.min(1.25, Math.max(.25, o.peelRescueQuality)) : 1;
      }
    }
    if (s.busy && isAuto(s)) for (const it of [s.busy, ...s.more]) it.g.visible = false; // inne i maskinen
    if (s.cur) { s.cur.g.visible = true; s.cur.g.rotation.y = stationYaw(s); s.cur.g.position.set(...stationPoint(s, CHECK_SCALE.x, CHECK_SCALE.y, CHECK_SCALE.z)); } // på vågen
    if (k===0) layoutWashExtras(s);
    layoutBack(s); layoutInsp(s); layoutIn(s); layoutOut(s);
    if(aimedFrying(s))s.hung.forEach((it,i)=>{it.g.visible=true;it.g.position.set(...fryBasketSpot(s,i));});
    if (!(s.busy && isAuto(s))) layoutBench(s); else if (s.ready) { const b = s.busy; s.busy = null; layoutBench(s); s.busy = b; }
  });
  for (const r of rec.belt || []) { const it = itemFrom(r); it.x = r.x; placeOnBelt(it, line); line.items.push(it); }
  line.box = (rec.box || []).map((c) => ({ ...c }));
  packState(line); // annars ser kartongen tom ut efter laddning tills nästa påse läggs i
  for (const c of rec.crate || []) { // påsarna på säljbordet
    const it = makeBag({ rid: c.rid, q: c.q, fl: c.fl });
    line.crate.push(c); line.pile.push(it.g); placeInCrate(line, it.g, line.crate.length - 1);
  }
}

// En äldre planlösning kan ha golvpositioner där det nu står en vägg eller bänk.
// Justera bara otillgängliga positioner inne i den gamla lokalen. Fältet och förrådsrummet lämnas i fred.
function oldShedPosition(x, z, radius) {
  const prior = PLACE.previousFootprint, left = PLACE.x0, hd = PLACE.d / 2;
  if (!prior || G.shedLayoutVersion === PLACE.layoutVersion) return { x, z };
  // Från v9 flyttades bara lagerraden. Rör inte äldre föremål vid butik, fält eller förråd på nytt.
  if (G.shedLayoutVersion === 9 && !storeTargets().some((u) =>
    u.k < 3 && Math.abs(x - u.x) < u.w / 2 + radius && Math.abs(z - u.z) < 0.53 + radius)) return { x, z };
  // Äldre Plan B-sparningar kan ha spelare eller varor i gamla förrådet på östsidan.
  const west = PLACE.annexWall === 'west' && G.annex ? annexBox() : null;
  const moved = west && x >= ROOM_RIGHT && x < ROOM_RIGHT + 0.3 + ANNEX.w && z >= west.z0 && z <= west.z1;
  // Plan B v5 hade redan det här skjulets yttermått. Flytta inte någonting alldeles utanför fältdörren.
  const sameFootprint = PLACE.annexWall === 'west' && G.shedLayoutVersion >= 5;
  const oldRight = sameFootprint ? ROOM_RIGHT : left + prior.w, oldDepth = sameFootprint ? hd : prior.d / 2;
  if (!moved && (x < left || x > oldRight || Math.abs(z) > oldDepth)) return { x, z };
  // Efter flytten av lagerplats fem är gångytan bakom disken endast för kunder.
  if (!moved && PLACE.shopDivider && x > PLACE.shopDivider.left && x < PLACE.salesWall.doorX + PLACE.salesWall.doorHalf && z >= PLACE.salesWall.z - SHOP.counter.dz) {
    z = PLACE.salesWall.z - 2.25;
  }
  const border = radius + 0.01;
  const [x0, x1, z0, z1] = moved ? [west.x0, west.x1, west.z0, west.z1] : [left, left + PLACE.w, -hd, hd];
  if (moved) x = west.x1 - (x - ROOM_RIGHT - 0.3);
  const bound = (x, z) => ({
    x: Math.max(x0 + border, Math.min(x1 - border, x)),
    z: Math.max(z0 + border, Math.min(z1 - border, z)),
  });
  const free = (p) => COL.every(([x0, x1, z0, z1]) => Math.hypot(
    p.x - Math.max(x0, Math.min(x1, p.x)), p.z - Math.max(z0, Math.min(z1, p.z)),
  ) > radius);
  const p = bound(x, z);
  if (free(p)) return p;
  for (let r = 0.15; r <= 3; r += 0.15) for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12, q = bound(p.x + r * Math.cos(angle), p.z + r * Math.sin(angle));
    if (free(q)) return q;
  }
  return { x: PLACE.start.x, z: PLACE.start.z };
}

// Körs en gång när scenen är byggd: lägger tillbaka det som sparades.
export function restoreWorld() {
  if (restored) return;
  restored = true;
  const p = G.players[session.pid] || {}, here = !p.at || p.at.prem === G.premises;
  if (p.at && here) Object.assign(P, recoverYardPosition(oldShedPosition(p.at.x,p.at.z,.4),.45), { yaw: p.at.yaw, pitch: p.at.pitch });
  for (const o of p.carry || []) { const it = itemFrom(o); it.g.visible = false; session.carry.push(it); }
  (G.floor || []).forEach((o, i) => {
    const it = itemFrom(o);
    if (here) {
      const initial=oldShedPosition(o.x,o.z,.12), {x,z}=recoverYardPosition(initial,.22);
      if(x!==initial.x||z!==initial.z){dropNear(it,x,z);return;}
      it.g.visible = true; it.g.position.set(x, 0.005, z); it.g.rotation.set(0, o.ry || 0, 0); loose.push(it);
    }
    else dropNear(it, PLACE.start.x + (i % 4) * 0.3 - 0.45, PLACE.start.z - 1 - Math.floor(i / 4) * 0.3); // ny lokal: vid ingången
  });
  for (const rec of G.benches || []) restoreLine(here ? rec : { ...rec, st: [], belt: [] });
  loadFreeFactory();
}
const fullMsg = () => toast(`You are carrying all you can (${carryCap()}). Buy a basket, crate or backpack at the office computer.`);
// mode: 'station' sköter bara stationerna, 'look' plockar upp eller lägger ned exakt där man tittar (används inte av knapparna sedan 2026-12-16).
// Utan mode (Q) gör det som passar. look = föremålet på golvet som spelaren tittar på, aim = punkten på golvet (player.js).
// ---------- lasthyllan (Otto 2026-12-14) ----------
// Påsarna på hyllan sparas i G.lines[i].shelf som { rid, q, fl } och syns som påsar på hyllplanen.
export const shelfOf = (li) => G.lines[li].shelf || (G.lines[li].shelf = []);
function makeBag(rec) {
  const it = { g: new THREE.Group(), x: 0, inside: false, q: rec.q, fl: rec.fl, r: recipeById(rec.rid), ok: true, bad: false, seal: savedSeal(rec.seal), trimmed:rec.trimmed };
  scene.add(it.g); setStage(it, 5);
  return it;
}
let reservedTag;
function layoutShelf(line) {
  const s=line.bagShelf, c=Math.cos(s.yaw), d=Math.sin(s.yaw);
  const rec=shelfOf(line.i);
  const items=line.shelfItems.map((it,i)=>({it,reserved:rec[i]?.reserved===true})).sort((a,b)=>a.reserved-b.reserved);
  const ns=items.filter(x=>x.reserved).length;
  items.forEach(({it,reserved}, k) => {
    const i=reserved ? 24-ns+k-(items.length-ns) : k;
    const t = Math.floor(i / 12), j = i % 12;
    if (reserved && !it.reserveTag) {
      reservedTag ||= new THREE.Mesh(new THREE.BoxGeometry(.091,.045,.009),new THREE.MeshBasicMaterial({color:0xe6b34b}));
      const tag=it.reserveTag=reservedTag.clone();
      tag.position.set(0,.15,.058); it.g.add(tag);
    }
    const dx=-.65+(j%6)*.26, dz=-.1+Math.floor(j/6)*.18;
    it.g.visible = !s.carried; it.g.rotation.set(0, Math.PI+s.yaw, 0);
    it.g.position.set(s.x+c*dx+d*dz, [0.94, 0.38][t] ?? 0.38, s.z-d*dx+c*dz);
  });
}
function ensureShelf(line) {
  if (line.shelfItems) return;
  line.shelfItems = shelfOf(line.i).map(makeBag);
  layoutShelf(line);
}
function shelfQ(line, reserve=false) {
  if(line.bagShelf.carried || reserve && !sk('reserve_stock'))return;
  ensureShelf(line);
  const c = session.carry, rec = shelfOf(line.i), room = BAG_SHELF.cap - rec.length;
  if (handHas(5) >= 0) {
    if (!room) return toast(`The bag shelf is full (${BAG_SHELF.cap}). Sell some first: put them on the chips shelf.`);
    let n = 0;
    for (let i = c.length - 1; i >= 0 && n < room; i--) if (c[i].stage === 5 && !c[i].cellarStep && (!reserve || c[i].r && !PRODUCT_RECIPES[c[i].r.id])) {
      const it = c.splice(i, 1)[0];
      rec.push({ rid: it.r ? it.r.id : 'classic', q: it.q, fl: it.fl, ...(reserve ? {reserved:true} : {}), ...(it.seal ? { seal: { ...it.seal } } : {}), ...(it.trimmed ? {trimmed:it.trimmed} : {}) }); line.shelfItems.push(it); n++;
    }
    if (!n) return toast('Bring finished bags of chips to set aside for a carton.');
    layoutShelf(line); save();
    if (reserve) return toast(`Set aside ${n} bag${n === 1 ? '' : 's'} for cartons.`);
    return toast(`Put ${n} bag${n > 1 ? 's' : ''} on the shelf (${rec.length}/${BAG_SHELF.cap}). They keep until you put them on the chips shelf to sell.`);
  }
  if (!rec.some(b=>!!b.reserved===reserve)) return toast(reserve ? 'No bags set aside.' : 'No regular bags here. Tagged bags are set aside for cartons.');
  if (invFull()) return fullMsg();
  let n = 0;
  for(let i=rec.length-1;i>=0&&!invFull();i--) if (!!rec[i].reserved===reserve) {
    const it=line.shelfItems[i];
    if(it.reserveTag){it.g.remove(it.reserveTag);delete it.reserveTag;}
    rec.splice(i,1);line.shelfItems.splice(i,1);toHand(it);n++;
  }
  layoutShelf(line); save();
  toast(reserve ? `Collected ${n} set-aside bag${n===1?'':'s'} for cartons.` : `Took ${n} bag${n > 1 ? 's' : ''} from the shelf. Put them on the chips shelf to sell them.`);
}

// Otto 2026-12-16: var Q skulle lägga det man bär på stationen man står vid, [x, y, z] eller null.
// Speglar lägg-grenarna i qAction utan att ändra något, så att en gul ring kan visa platsen.
export function putSpot(s, look) {
  const c = session.carry;
  if (!s || !c.length || (look && (look.jar || loose.includes(look)))) return null;
  if (s.bagShelf || s.store || s.spiceRack || s.pack || s.plot) return null;
  if (s.k === 0 && manualStation(s)) {
    const room = Math.max(0, inCap(s) - s.back.length);
    return c.some((it) => unchecked(it) && !it.fresh) && room ? backSpot(s, s.back.length) : null;
  }
  if (s.k > 0 && s.k < 6 && manualStation(s)) {
    if (s.ready || s.hung.length || handFor(s) < 0) return null;
    if (s.k === 4 && handFor(s) >= 0 && !spiceOk(s) && c.every((it) => !fitsStation(it, s) || reseason(it, s))) return null;
    if (!s.busy) return benchSpot(s, 0);
    if (s.prog === 0 && !s.frying && 1 + s.more.length < toolBatch(s)) return benchSpot(s, 1 + s.more.length);
    const pin = s.pin || [];
    return pin.length < inCap(s) ? surfSpot(s, -1, pin.length) : null;
  }
  if (s.k > 0 && s.k < 6 && isAuto(s) && !hasBelt(s.line)) {
    if (machineOutCount(s) && !invFull()) return null;
    if (s.inQ.length >= machineInCap(s) || !c.some((it) => fitsStation(it, s) && !(reseason(it, s) && !spiceOk(s)))) return null;
    const i = Math.min(s.inQ.length, TRAY_CAP - 1);
    return machineSlot(s.inX,s.z,i);
  }
  return null;
}

// Slicing utan band och manuell skalning har separata mål för IN, arbete och OUT.
export const aimedSlicing = (s) => !!s && s.k === 2 && s.d.id === 'skiv' && !hasBelt(s.line);
export const aimedPeeling = (s) => !!s && s.k === 1 && s.d.id === 'skal' && manualStation(s);
export const aimedBench = (s) => !!s?.pack || aimedPeeling(s) || aimedSlicing(s) || aimedSeasoning(s) || aimedFrying(s) || aimedChecking(s) || aimedBagging(s) || aimedShop(s);
export const aimedWork = (part) => part === 'work' || part === 'cutter';
const aimSurface = (s, side) => stationArea(s, side, trayLayout(s, side));
export function sliceAreas(s) {
  if (!aimedSlicing(s)) return [];
  if (isAuto(s)&&s.data.machineId) return [
    stationArea(s,'in',{x:-entryOffset(s.k),y:BELT_Y+.045,z:0,w:SHELF_W,d:.8}),
    stationArea(s,'out',{x:entryOffset(s.k),y:BELT_Y+.045,z:0,w:SHELF_W,d:.8}),
    stationArea(s,'cutter',{x:0,y:BELT_Y+.35,z:0,w:1.2,d:.75}),
  ];
  if (isAuto(s)) return [
    { part: 'in', xyz: [s.inX, BELT_Y + 0.045, s.z], w: SHELF_W, d: 0.8 },
    { part: 'out', xyz: [s.outX, BELT_Y + 0.045, s.z], w: SHELF_W, d: 0.8 },
    { part: 'cutter', xyz: [s.x, BELT_Y + 0.35, s.z + (PLACE.shopDivider ? 1.12 : 0)], w: 1.2, d: 0.75 },
  ];
  const hand = crankTool(s);
  const a = [stationArea(s, 'cutter', { x: hand ? 0 : -0.12, y: benchSpot(s)[1], z: 1.05, w: hand ? toolBatch(s) * 0.19 : 0.46, d: 0.28 })];
  if (inCap(s)) a.push(aimSurface(s, 'in'));
  a.push(aimSurface(s, 'out'));
  return a;
}
export function benchAimAreas(s) {
  if (s.pack) {
    const {x,z}=s.line.pv, raised=s.line.pk?.step || s.line.pk?.done;
    const area = y => stationArea(s,'work',{x,y,z,w:.55,d:.4});
    return raised ? [area(1.19), area(.93)] : [area(.93)];
  }
  if (aimedChecking(s)) return checkingAreas(s);
  if (aimedBagging(s)) return baggingAreas(s);
  if (aimedShop(s)) return shopAreas(s);
  if (aimedFrying(s)) return fryingAreas(s);
  if (aimedSeasoning(s)) {
    const a = [seasonWorkArea(s), ...seasonControls(s), surfLv(s, 'out') ? aimSurface(s, 'out') : seasonOutArea(s)];
    if (inCap(s)) a.push(aimSurface(s, 'in'));
    return a;
  }
  if (!aimedPeeling(s)) return sliceAreas(s);
  const a = [peelerWorkArea(s), surfLv(s, 'out') ? aimSurface(s, 'out') : peelerCatchArea(s)];
  if (inCap(s)) a.push(aimSurface(s, 'in'));
  return a;
}
const canLoadBench = (s) => !s.hung.length && (!s.busy || (!s.prog && !s.seasoningRound && 1 + s.more.length < toolBatch(s)));
export function benchAimMarker(s, part) {
  if (aimedFrying(s)) return fryingMarker(s, part);
  const area = benchAimAreas(s).find((a) => a.part === part);
  if (!area) return null;
  if (s.pack || aimedChecking(s) || aimedShop(s)) return area.xyz;
  if (aimedWork(part) && !isAuto(s) && canLoadBench(s) && handFor(s) >= 0) return benchSpot(s, s.busy ? 1 + s.more.length : 0);
  return area.xyz;
}
function stageAimedInput(s, it) {
  it.inside = true;
  if (it.stage <= 1) { it.r = itemRecipe(s.line.i, it.r && it.r.variety); it.fl = it.r.flavor; }
}
function loadAimedSlot(s, it) {
  if (!s.busy) { s.busy = it; s.t = 0; s.prog = s.bagPrimed ? .2 : 0; s.bagPrimed = false; if (aimedPeeling(s)) resetPeeling(s); } else s.more.push(it);
}
// Kontrollvåg, påsbord och kassa: skilda arbets- och läggytor utan att ändra innehåll eller tider.
export const aimedChecking = (s) => !!s && s.k === 0 && s.d.id === 'in' && manualStation(s);
export const aimedBagging = (s) => !!s && s.k === 5 && s.d.id === 'pase' && manualStation(s);
export const aimedShop = (s) => !!s && s.k === 6 && (productOf(s.line.i) === 'chips' || (!hasBelt(s.line) && !isAuto(s)));
export function checkingAreas(s) {
  return [aimSurface(s,'in'), stationArea(s,'work',CHECK_SCALE), aimSurface(s,'out')];
}
export function baggingAreas(s) {
  return [
    stationArea(s, 'work', crankTool(s) && !s.bagRound
      ? { x: -0.4, y: 0.963, z: 1.045, w: 0.59, d: 0.51 }
      : { x: -0.30, y: BAG_TRAY.y + .012, z: BAG_TRAY.z, w: .78, d: .46 }),
    aimSurface(s, 'out'),
    ...(inCap(s) ? [aimSurface(s, 'in')] : []),
  ];
}
export function shopAreas(s) {
  const c=SHOP.counter, f=s.line.stockTable;
  return [
    { part: 'work', xyz: shopPoint(s.line, c.dx + 0.15, c.h + 0.23, c.dz + 0.18), w: 0.53, d: 0.46 },
    ...(f.carried?[]:[stationArea(f,'in',{x:0,y:1.055,z:0,w:.8,d:.34})]),
  ];
}
export function checkingQ(s, part, quiet) {
  if (part === 'out' || part === 'overflow') {
    if (!s.insp.length) return toast('There are no checked potatoes to collect yet.');
    if (invFull()) return fullMsg();
    const got = [];
    const it = s.insp.shift(); it.inside = false; toHand(it); got.push(it);
    layoutInsp(s); save(); if (!quiet) return toast(`Took ${got.length} checked ${got.length > 1 ? 'potatoes' : 'potato'}: ${pctList(got)}`);
  }
  if (!['in', 'queue', 'work'].includes(part)) return;
  if (part === 'work' && !washActorFree(s)) return;
  if (part === 'work' && s.cur && !session.carry.some(unchecked)) {
    // Otto 2026-12-28: potatisen går inte att plocka upp från vågen, man accepterar eller slänger den.
    return toast(s.cur.wash?.checked ? 'Accept the potato or throw it away.' : 'Finish washing this potato first.');
  }
  const direct = part === 'work' && !s.cur && !s.back.length;
  const room = Math.max(0, inCap(s) - s.back.length);
  const c = session.carry;
  if (!direct && !room) return toast('The IN tray is full. Check potatoes at the scale first.');
  let n = 0;
  const limit = 1;
  for (let i = c.length - 1; i >= 0 && n < limit; i--) {
    if (!unchecked(c[i])) continue;
    const it = c.splice(i, 1)[0];
    stageAimedInput(s, it);
    if (direct) startInspection(s, it);
    else s.back.push(it);
    n++;
  }
  if (!n) return toast('Bring unchecked potatoes from storage to the inspection table.');
  layoutBack(s); save();
  if (!direct && !quiet) toast('Potato queued. Aim at the wash station and hold E to brush.');
}
const bagResearched = () => hasResearch('bag_holder');
// Den redan ärvda formen håller vikmönstret stabilt vid sparning, utan en ny slump varje bildruta.
export const creasedBag = it => (it?.shape | 0) % 5 === 3;
export const bagRoundAt = s => s?.d?.id === 'pase' && aimedBagging(s) && productOf(s.line.i) === 'chips' && !s.carried && !hasBelt(s.line);
export const bagActorFree = (s, pid = session.pid) => !s?.bagRound?.pid || s.bagRound.pid === pid;
function restoreBagRound(r) {
  if (!r || !['fill','preparing','seam'].includes(r.phase) || !Number.isFinite(r.travel)) return null;
  const travel = Math.max(0, Math.min(BAG_TECH.travelMax, r.travel));
  const result = pourResult(travel);
  const poured = r.phase === 'seam';
  return { phase:r.phase, travel, angle:r.angle === 'steep' ? 'steep' : 'gentle',
    amount:poured ? r.automatic ? 1 : r.recovered ? result.amount + result.spill : result.amount : 0,
    spill:poured && !r.recovered && !r.automatic ? result.spill : 0,
    recovered:!!r.recovered, flat:!!r.flat, automatic:!!r.automatic,
    queued:!!r.queued, pid:null, armed:true, holding:false };
}
export function releaseBagPlayer(s, pid) {
  const b = s?.bagRound;
  if (!b || b.pid !== pid) return;
  b.pid = null; b.holding = false; b.armed = true;
}
function startBagRound(s, automatic) {
  if (!s.busy || s.more.length || s.prog > .2 || outCount(s) >= outCap(s)) return;
  s.bagRound = { phase:automatic ? 'preparing' : 'fill', pid:session.pid, travel:0, amount:0, spill:0,
    angle:'gentle', automatic, holding:false, armed:true };
  s.prog = automatic ? s.prog : .2;
  layoutBench(s); save();
}
function finishBagPour(s) {
  const b = s.bagRound;
  b.holding = false;
  if (b.travel < .02) return;
  Object.assign(b, pourResult(b.travel), { phase:'seam', armed:true });
  s.prog = .74;
  save();
}
function workBagRound(s, dt) {
  const b = s.bagRound;
  if (!bagActorFree(s) || !s.busy || outCount(s) >= outCap(s)) return;
  if (!b.holding || b.phase === 'seam' && !b.armed) return;
  b.pid ||= session.pid;
  P.stamp ||= .25; s.wt = .12;
  if (b.phase === 'fill') {
    b.travel = Math.min(BAG_TECH.travelMax, b.travel + dt * (b.angle === 'steep' ? 1.65 : 1) / BAG_TECH.pourSeconds);
    s.prog = .2 + .47 * pourResult(b.travel).amount;
    return;
  }
  if (b.phase === 'preparing') {
    s.prog = Math.min(.74, s.prog + dt * .64);
    if (s.prog >= .74) { b.phase = 'seam'; b.amount = 1; b.armed = false; b.holding = false; save(); }
    return;
  }
  s.prog = Math.min(1, s.prog + dt * .26 / BAG_TECH.sealSeconds);
  if (s.prog < 1) return;
  const it = s.busy, weak = !b.flat && (creasedBag(it) || b.travel > BAG_TECH.stopMax);
  it.q *= fillFactor(b.amount) * sealFactor(weak);
  it.seal = { weak, short:weak && b.travel > BAG_TECH.stopMax, checked:false, redone:false };
  if (finish(s)) {
    s.bagPrimed = !!b.queued && bagResearched();
    s.bagRound = null; save();
  }
}
// 1 och 2 följer arbetsmomentet; trigger/vanliga E-anrop arbetar på samma station.
function bagTechnique(s, a) {
  if (s?.pack) return cartonSwap(s.line, a);
  if (!bagRoundAt(s)) return;
  const part = a.part ?? session.sliceAim, name = a.name, b = s.bagRound;
  if (part === 'out') {
    const it = s.ready;
    if (!it || name !== 'one' && name !== 'two') return;
    if (!sk('seal_check')) return;
    if (name === 'one') {
      if (it.seal) { it.seal.checked = true; save(); }
      return toast(it.seal?.weak ? it.seal.short ? 'Weak seal, and the seam is too short. It needs a fresh pouch.' : 'Weak seal: the seam has a gap.' : 'Seal check: intact.');
    }
    if (!sk('reseal') || !it.seal?.weak || !it.seal.checked || it.seal.redone) return;
    const replaced = it.seal.short;
    it.q /= sealFactor(true); // återställ bara den kvalitetsförlust som den svaga fogen gav
    it.seal = { weak:false, short:false, checked:true, redone:true };
    save();
    return toast(replaced ? 'Chips transferred into a fresh pouch from the bagging bench and resealed.' : 'Bag resealed.');
  }
  if (part !== 'work' || !bagActorFree(s)) return;
  if (!b) {
    if (name === 'one' && sk('steady_pour')) startBagRound(s, false);
    if (name === 'two' && sk('flat_fold')) startBagRound(s, true);
    return;
  }
  if (name === 'one' && b.phase === 'fill' && !b.pid && !sk('steady_pour')) {
    s.bagRound = null; s.prog = 0; save();
    return toast('Reset to normal bagging. The portion is back on the tray.');
  }
  if (name === 'hold') {
    // Efter ett släpp får äldre hållpaket aldrig starta förseglingen av misstag.
    if (b.phase !== 'fill' || sk('steady_pour')) { b.pid = session.pid; b.holding = true; }
    return;
  }
  if (name === 'release') {
    if (b.phase === 'fill' && b.holding) finishBagPour(s);
    b.holding = false;
    if (b.phase === 'seam') b.armed = true;
    return;
  }
  if (b.phase === 'fill' && name === 'one' && sk('steady_pour')) {
    b.pid = session.pid; b.angle = b.angle === 'gentle' ? 'steep' : 'gentle'; return;
  }
  if (['fill','preparing'].includes(b.phase) && name === 'two' && sk('next_bag') && bagResearched() && !b.queued) {
    b.pid = session.pid; b.queued = true; save(); return toast('The next empty pouch is ready in the holder.');
  }
  if (b.phase !== 'seam' || s.prog > .74) return;
  if (name === 'one' && b.spill > 0 && sk('tray_recovery')) {
    b.pid = session.pid; b.amount += b.spill; b.spill = 0; b.recovered = true; save();
    return toast('Returned the spilled chips from the steel tray.');
  }
  if (name === 'two' && sk('flat_fold') && !b.flat) {
    b.pid = session.pid; b.flat = true; save();
    return toast('Crease flattened. The pouch is ready to seal.');
  }
}
export function baggingQ(s, part, quiet) {
  if (part === 'out') {
    if (!s.ready) return toast('There are no sealed bags to collect yet.');
    if (invFull()) return fullMsg();
    toHand(s.ready); s.ready = s.rdy.shift() || null;
    layoutBaggingOutputs(s); return;
  }
  if (part === 'in') {
    const cap = inCap(s);
    if (!cap || s.pin.length >= cap) return toast('The IN tray is full.');
    let n = 0;
    if (handFor(s) >= 0) { const it = takeFor(s); it.inside = true; s.pin.push(it); n++; }
    if (!n) return toast('Bring seasoned chips to the IN tray.');
    layoutPin(s); if (!quiet) return toast(`Put ${n} on the IN tray`);
    return;
  }
  if (part === 'work') {
    if (s.bagRound) return toast('Finish sealing this bag before loading more chips.');
    if (!canLoadBench(s)) return toast(inCap(s) ? 'The bagging station is loaded. Aim at the IN tray to queue more.' : 'Finish the loaded portions first.');
    const it = takeFor(s);
    if (!it) return toast('Bring a portion of seasoned chips.');
    // Behåll receptet inklusive portionsstorleken från produktionslinjen.
    it.inside = true;
    loadAimedSlot(s, it); layoutBench(s);
  }
}
export const restockOptions = () => [...new Set(session.carry.filter(it=>it.stage===5&&it.r&&!it.cellarStep).map(it=>it.r.id))];
export function restockChoice() {
  const rid=session.restockRecipe;
  return sk('targeted_restock') && rid && restockOptions().includes(rid) ? rid : null;
}
export function stepRestock(step) {
  if (!sk('targeted_restock')) return;
  const ids=[null,...restockOptions()];
  const i=ids.indexOf(restockChoice());
  session.restockRecipe=ids[(i+step+ids.length)%ids.length];
}
export function shopQ(s, part, recipe=null) {
  if (part !== 'in' || s.line.stockTable.carried) return;
  if (recipe !== null && (!sk('targeted_restock') || !restockOptions().includes(recipe))) return;
  const c = session.carry;
  let n = 0;
  for (let i = c.length - 1; i >= 0; i--) if (c[i].stage === 5 && (!recipe || c[i].r?.id===recipe) && addToCrate(s.line, c[i])) { c.splice(i, 1); n++; }
  if (n) toast(`Put ${n} on the chips shelf`);
  else toast(s.line.crate.length >= CRATE_SIZE ? 'The chips shelf is full.' : 'Bring sealed bags to stock the chips shelf.');
}

export const peeledReady = (s) => s.ready ? [s.ready, ...s.rdy].filter((it) => !it.peelRoll).length : 0;
// Manuell fritering: fyll en korg i taget, fritera med håll E och hämta från en separat OUT-yta.
export const aimedFrying = preciseFryer;
export function fryingAreas(s) {
  if (!aimedFrying(s)) return [];
  const areas = [fryWorkArea(s), surfLv(s, 'out') ? aimSurface(s, 'out') : fryDrainArea(s)];
  if (inCap(s)) areas.push(aimSurface(s, 'in'));
  return areas;
}
export function fryingMarker(s, part) {
  const aim = fryingAreas(s).find((a) => a.part === part);
  if (!aim) return null;
  if (part !== 'work') return aim.xyz;
  if (s.frying) return [aim.xyz[0], FRY_WELL.oil + 0.02, aim.xyz[2]];
  if (canLoadBench(s) && handFor(s) >= 0) return benchSpot(s, s.busy ? 1 + s.more.length : 0);
  return [aim.xyz[0], FRY_WELL.up + 0.04, aim.xyz[2]];
}
const fryingOutputSpot = (s, i) => surfLv(s, 'out') ? surfSpot(s, 1, i) : fryDrainSlot(s, i);
export function layoutFryingOutputs(s) {
  if (!s.ready) return;
  [s.ready, ...s.rdy].forEach((it, i) => {
    const p = fryingOutputSpot(s, i);
    if (it.fryDrain) it.fryDrain.to = p;
    else setFryDrainPose(it, p, i, s);
  });
}
export function settleFryingVisuals(s) {
  if (!aimedFrying(s)) return;
  for (const it of [s.busy, ...s.more, s.ready, ...s.rdy]) if (it) {
    if (it.fryDrain) { setFryDrainPose(it, it.fryDrain.to, 0, s); delete it.fryDrain; }
  }
}
export function fryingQ(s, part, quiet) {
  if (part === 'out') {
    if(s.fryRedip)return fryManualActorFree(s)?liftSecondDip(s):false;
    if (!s.ready) return toast('There is nothing to collect from the drain tray yet.');
    if (s.ready.fryRest>0) return toast('Let the chips finish on the warm drain tray.');
    if (s.ready.fryDrain?.extra>0) return toast('Let the tilted basket finish draining first.');
    if (invFull()) return fullMsg();
    delete s.ready.fryDrain;
    toHand(s.ready); s.ready = s.rdy.shift() || null;
    layoutFryingOutputs(s); return;
  }
  if (part === 'in') {
    const cap = inCap(s);
    if (!cap || s.pin.length >= cap) return toast('The IN tray is full.');
    if (handFor(s) < 0) return toast('Bring a portion to fry to the IN tray.');
    const it = takeFor(s); it.inside = true; s.pin.push(it);
    layoutPin(s); if (!quiet) toast('Put one portion on the IN tray.');
    return;
  }
  if (part !== 'work' || !fryManualActorFree(s) || s.fryRedip || s.fryFilter) return;
  if (s.busy && s.frying) {
    s.fryLiftWait = s.fryWorkHeld = true; // håll E ska inte omedelbart sänka nästa sats efter Q
    liftBasket(s); return;
  }
  if (s.hung.length) return toast('The raised basket empties automatically when OUT has room.');
  if (!canLoadBench(s)) return toast(inCap(s) ? 'All baskets are filled. Queue more on the IN tray.' : 'All baskets are filled. Hold E to lower them.');
  const it = takeFor(s);
  if (!it) return toast('Bring a portion to fry.');
  it.inside = true; loadAimedSlot(s, it); layoutBench(s);
}
export const seasonedReady = (s) => s.ready ? [s.ready, ...s.rdy].filter((it) => !it.seasonSlide).length : 0;
function aimedBenchQ(s, part, quiet) {
  const peel = aimedPeeling(s), season = aimedSeasoning(s);
  const crop = season ? 'a portion of fried chips' : peel ? 'a potato' : 'a peeled potato';
  const crops = season ? 'fried chips' : peel ? 'potatoes' : 'peeled potatoes';
  if (season && part === 'spiceDial') return toast('Press E at the dial to switch seasoning.');
  if (season && isSeasonRefill(part)) return toast(jarOf() ? 'Hold E while aiming at the shaker to pour the jar.' : 'Take a jar from the spice shelf with Q, then hold E at the shaker.');
  if (part === 'out') {
    const n = isAuto(s) ? machineOutCount(s) : season ? seasonedReady(s) : peel ? peeledReady(s) : outCount(s);
    if (!n) return toast(season ? 'No portions to collect yet.' : peel
      ? (outCount(s) ? 'Wait for the peeled potatoes to land.' : 'There are no peeled potatoes to collect yet.')
      : 'There are no slices on the OUT tray yet.');
    if (invFull()) return fullMsg();
    if (isAuto(s)) { toHand(takeMachineOut(s)); layoutOut(s); }
    else {
      if (peel || season) {
        const left = [s.ready, ...s.rdy], i = left.findIndex(it => !it.peelRoll && !it.seasonSlide);
        toHand(left.splice(i, 1)[0]);
        s.ready = left.shift() || null; s.rdy = left;
      } else {
        delete s.ready.sliceFall; delete s.ready.boardSweep; toHand(s.ready); s.ready = s.rdy.shift() || null;
      }
      layoutBench(s);
    }
    return;
  }
  const rejectUnsalted = (it) => season && reseason(it, s) && !spiceOk(s);
  if (season && handFor(s) >= 0 && session.carry.every((it) => !fitsStation(it, s) || rejectUnsalted(it))) {
    return toast('Refill the shaker before seasoning unsalted chips again.');
  }
  if (part === 'in') {
    const auto = isAuto(s), cap = auto ? machineInCap(s) : inCap(s), q = auto ? s.inQ : s.pin;
    if (!cap || q.length >= cap) return toast('The IN tray is full.');
    if (handFor(s) < 0) return toast(`Bring ${crops} to the IN tray.`);
    if (auto) { loadMachineInput(s, quiet, rejectUnsalted); return; }
    const it = takeFor(s, rejectUnsalted);
    if (!it) return;
    stageAimedInput(s, it);
    q.push(it);
    layoutPin(s);
    if (!quiet) toast('Put one item on the IN tray.');
    return;
  }
  if (aimedWork(part)) {
    if (isAuto(s)) return toast('Put peeled potatoes on the IN tray.');
    if (peel && crankTool(s) && sk('peelqueue') && s.prog > 0 && s.pin.length < inCap(s)) {
      const queued = takeFor(s);
      if (!queued) return toast('Bring a potato to queue.');
      stageAimedInput(s, queued); s.pin.push(queued); layoutPin(s);
      if (!quiet) toast('Queued for the next batch.');
      return;
    }
    if (!canLoadBench(s)) return toast(season
      ? (inCap(s) ? 'Aim at the IN tray to queue more chips.' : 'Finish seasoning this batch first.')
      : peel ? (inCap(s) ? 'Aim at the IN tray to queue more potatoes.' : 'Finish peeling this batch first.')
      : 'The slicer is loaded. Aim at the IN tray to queue more.');
    const it = takeFor(s, rejectUnsalted);
    if (!it) return toast(`Bring ${crop}.`);
    stageAimedInput(s, it); loadAimedSlot(s, it); layoutBench(s);
  }
}
const returnablePotato = (it) => it.stage === 0 && !it.extraPortion;
const returnRoom = (k) => Math.max(0, Math.min(binRoom(G, k), storageCap() - potTotal() - incomingPotatoes()));
function storePotato(s, quiet) {
  const c = session.carry;
  const i = c.findIndex(returnablePotato);
  if (i < 0) return toast('Only whole, unpeeled potatoes can go back into storage.');
  if (!returnRoom(s.k)) return toast(binRoom(G, s.k) ? 'The remaining space is reserved for deliveries.' : 'This container is full.');
  const it = c.splice(i, 1)[0], v = it.r?.variety || 'russet';
  binItems(G, s.k).unshift({ v, q: it.q, ok: !!it.ok, bad: !!it.bad, sh: it.shape, wash:washRecord(it.wash), fw:it.firstWash||undefined, day: it.stockDay === gameDay() ? undefined : it.stockDay });
  if (it.stockDay === gameDay()) G.today.used = Math.max(0, (G.today.used || 0) - 1);
  syncPotatoTotals(G);
  scene.remove(it.g);
  save();
  if (!quiet) toast(`Returned one ${VARIETIES[v].n} potato to ${STORAGE_UNITS[s.id].n.toLowerCase()} ${s.k + 1}.`);
}

// En förhandsvisning av samma kapacitet och varor som Q får flytta. Ändrar inte spelstatus.
export function inventoryTransferAt(s, part) {
  if (s?.trash) return { taking: false, count: session.carry.filter(trashable).length };
  if (s?.store) return part === 'storeReturn'
    ? { taking: false, count: Math.min(returnRoom(s.k), session.carry.filter(returnablePotato).length) }
    : { taking: true, count: Math.max(0, Math.min(binItems(G, s.k).length, carryCap() - carried())) };
  if (!s || s === 'office' || s.cellar || s.backroom || s.bunker || s.pack || s.bagShelf || s.spiceRack || s.plot || aimedShop(s)) return null;
  const room = Math.max(0, carryCap() - carried()), c = session.carry;
  const result = (taking, count) => ({ taking, count: Math.max(0, count) });
  if (aimedBench(s)) {
    const checking = aimedChecking(s);
    if (part === 'out' || (checking && part === 'overflow')) {
      const n = checking ? s.insp.length : isAuto(s) ? machineOutCount(s)
        : aimedPeeling(s) ? peeledReady(s) : aimedSeasoning(s) ? seasonedReady(s) : outCount(s);
      return result(true, Math.min(n, room));
    }
    if (part !== 'in' && !(checking && part === 'queue')) return null;
    if (checking) return result(false, Math.min(part === 'in' ? 1 : Infinity, inCap(s) - s.back.length, c.filter(unchecked).length));
    const auto = isAuto(s), cap = auto ? machineInCap(s) : inCap(s), q = auto ? s.inQ : s.pin;
    return result(false, Math.min(cap - q.length, c.filter(it => fitsStation(it, s) &&
      !(aimedSeasoning(s) && reseason(it, s) && !spiceOk(s))).length));
  }
  if (s.d && s.k > 0 && s.k < 6 && manualStation(s)) {
    if (s.ready) return result(true, Math.min(outCount(s), room));
    // Behåll arbetet vid själva verktyget som det var; räkna bara den separata IN-kön.
    if (!canLoadBench(s) || s.frying) return result(false, Math.min(inCap(s) - s.pin.length,
      c.filter(it => fitsStation(it, s) && !(reseason(it, s) && !spiceOk(s))).length));
  }
  // Äldre maskinbord utan separat siktpunkt följer samma prioritet som Q: OUT före IN.
  if (s.d && isAuto(s) && !hasBelt(s.line)) {
    if (s.k === 0 || (s.k < 6 && machineOutCount(s) && room)) return result(true, Math.min(machineOutCount(s), room));
    if (s.k > 0 && s.k < 6) return result(false, Math.min(machineInCap(s) - s.inQ.length,
      c.filter(it => fitsStation(it, s) && !(reseason(it, s) && !spiceOk(s))).length));
  }
  return null;
}

// Otto 2026-12-28: soptunnan utanför huset. Den sämsta varan slängs först och försvinner för gott.
function trashQ(quiet) {
  if (!trashAim(P)) return;
  const i = worstTrash(session.carry);
  if (i < 0) return toast(session.carry.some((it) => it.stage === 0) ? 'Whole potatoes go back into storage, not in the trash.' : 'Carry a bad batch here to throw it away.');
  const it = session.carry.splice(i, 1)[0];
  dropInTrash(it, P, clearCoopItem);
  if (!quiet) toast(`Threw away: ${stageName(it)} · ${itemPct(it)} %`);
  save();
}

function qAction(s, mode, look, aim, slicePart, quiet, saleRecipe=null) {
  const c = session.carry, pick = true, put = true;
  if (mode === 'station') look = null;
  if (look && look.jar) return lookJarQ(look); // en burk på kryddhyllan som man tittar på
  if (s && s.bagShelf && mode !== 'look' && !(look && loose.includes(look))) return shelfQ(s.line);
  if (mode === 'look' && !look && s && s.k === 0 && manualStation(s) && c.some(unchecked)) c.forEach((it) => { it.fresh = false; }); // L1 vid kontrollbordet: tillbaka på bänken
  else if (mode === 'look') {
    if (look && loose.includes(look)) { if (invFull()) return fullMsg(); loose.splice(loose.indexOf(look), 1); toHand(look); toast(`Picked up a ${stageName(look)} · ${itemPct(look)} %`); return; }
    if (!c.length) return;
    let w = 0; c.forEach((it, k) => { if (it.q < c[w].q) w = k; });
    const it = c.splice(w, 1)[0], p = aim || { x: P.x - Math.sin(P.yaw) * 0.9, z: P.z - Math.cos(P.yaw) * 0.9 };
    toast(`Put down a ${stageName(it)} · ${itemPct(it)} %`); dropNear(it, p.x, p.z, true); return;
  }
  if (pick && look && loose.includes(look)) { // exakt det man tittar på
    if (invFull()) return fullMsg();
    loose.splice(loose.indexOf(look), 1); toHand(look); toast(`Picked up a ${stageName(look)} · ${itemPct(look)} %`); return;
  }
  if (s?.trash) return trashQ(quiet);
  // Lagerplatser har också ett k-index, men är inte arbetsstationer.
  if (s && s.spiceRack) return rackQ(); // Next 24: kryddburkar från hyllan
  if (s?.store) {
    if (slicePart === 'storeReturn') return storePotato(s, quiet);
    if (invFull()) return fullMsg();
    if (!binItems(G, s.k).length) return toast('This container is empty. Try another one or order more potatoes.');
    const first = G.intro?.firstPotatoTaken === false;
    const it = newPotato(lines[0], lineRecipe(0).variety, first, s.k);
    if (!it) return;
    toHand(it);
    if (first) { G.intro.firstPotatoTaken = true; save(); }
    if (!quiet) toast(`Took one ${VARIETIES[it.r.variety].n} potato from ${STORAGE_UNITS[s.id].n.toLowerCase()} ${s.k + 1}.`);
    return;
  }
  if (aimedChecking(s)) return checkingQ(s, slicePart, quiet);
  if (aimedBagging(s)) return baggingQ(s, slicePart, quiet);
  if (aimedShop(s)) return shopQ(s, slicePart, saleRecipe);
  if (aimedFrying(s)) return fryingQ(s, slicePart, quiet);
  if (s?.pack) return packQ(s.line); // packbordet: påsarna direkt i kartongen
  if (aimedBench(s)) return aimedBenchQ(s, slicePart, quiet);
  const benchRoom = (st) => Math.max(0, inCap(st) - st.back.length);
  if (put && s && s.k === 0 && manualStation(s) && c.some((it) => unchecked(it) && !it.fresh) && (benchRoom(s) || !s.insp.length || invFull())) { // okontrollerade potatisar på bänken vid vågen (Otto)
    const room = benchRoom(s);
    if (!room) return toast(s.insp.length >= outCap(s) ? 'The bench and the tray are full. Take the checked potatoes first: put some down, or check them later.' : 'The bench is full. Hold E to check the potatoes on it first.');
    let n = 0;
    for (let i = c.length - 1; i >= 0 && n < room; i--) if (unchecked(c[i]) && !c[i].fresh) { const it = c.splice(i, 1)[0]; it.inside = true; it.r = itemRecipe(s.line.i, it.r && it.r.variety); it.fl = it.r.flavor; s.back.push(it); n++; }
    layoutBack(s); toast(`Put ${n} unchecked ${n > 1 ? 'potatoes' : 'potato'} on the bench. Hold E to check ${n > 1 ? 'them' : 'it'}.`); return;
  }
  if (pick && s && s.k === 0 && s.insp.length) { // kontrollerade potatisar på brickan
    if (invFull()) return fullMsg();
    const got = [];
    while (s.insp.length && !invFull()) { const it = s.insp.shift(); it.inside = false; toHand(it); got.push(it); }
    toast(`Took ${got.length} checked ${got.length > 1 ? 'potatoes' : 'potato'}: ${pctList(got)}`);
    layoutInsp(s); return;
  }
  if (pick && s && s.k === 0 && manualStation(s)) { // ingen säck längre (Otto): potatisarna hämtas från lagret
    return toast('Fetch potatoes from the storage by the wall and put them here with Q.');
  }
  if (s && s.k > 0 && s.k < 6 && manualStation(s)) {
    if (pick && s.ready) { // ta upp de färdiga varorna från bänken
      if (invFull()) return fullMsg();
      const it = s.ready; toHand(it); s.ready = s.rdy.shift() || null;
      if (!quiet) toast(`Took the ${stageName(it)}: ${itemPct(it)} %`);
      layoutBench(s); return;
    }
    // lägg varan på bänken. Med handverktyg får flera plats innan man börjar veva.
    if (put && s.k === 4 && handFor(s) >= 0 && !spiceOk(s) && session.carry.every((it) => !fitsStation(it, s) || reseason(it, s))) return toast('Those chips are unsalted because the drum was empty. Fill the drum first: take a jar from the spice shelf with Q and hold E here.');
    if (put && handFor(s) >= 0 && (!s.busy || (s.prog === 0 && !s.frying && 1 + s.more.length < toolBatch(s)))) {
      while (handFor(s) >= 0) {
        const it = takeFor(s);
        it.inside = true; if (it.stage <= 1) { it.r = itemRecipe(s.line.i, it.r && it.r.variety); it.fl = it.r.flavor; }
        if (!s.busy) { s.busy = it; s.t = 0; s.prog = 0; } else s.more.push(it);
        if (1 + s.more.length >= toolBatch(s)) break;
      }
      layoutBench(s); return;
    }
    // bänken är upptagen: lägg på IN-ytan till vänster om den finns (Otto)
    const pin = s.pin || (s.pin = []);
    if (put && handFor(s) >= 0 && pin.length < inCap(s)) {
      const it = takeFor(s); stageAimedInput(s, it); pin.push(it);
      layoutPin(s); if (!quiet) toast(`Put one on the IN table (${pin.length}/${inCap(s)}). It goes in when the bench is free.`); return;
    }
    if (put && handFor(s) < 0 && handHas(s.k - 1) >= 0) return toast(`That belongs on a ${PRODUCTS[itemProduct(c[handHas(s.k - 1)])].n.toLowerCase()} line. This line makes ${PRODUCTS[productOf(s.line.i)].n.toLowerCase()}.`);
    if (put && handFor(s) >= 0 && s.busy) return toast(inCap(s) ? 'The IN table is full.' : 'The bench is busy. Buy an IN table under Ordering to queue more.');
  }
  if (put && s && s.k === 6 && handHas(5) >= 0) { // påsar i lådan
    let n = 0;
    for (let i = c.length - 1; i >= 0; i--) if (c[i].stage === 5 && addToCrate(s.line, c[i])) { c.splice(i, 1); n++; }
    if (n) { toast(`Put ${n} on the chips shelf`); return; }
  }
  if (s && s.k > 0 && s.k < 6 && isAuto(s) && !hasBelt(s.line)) { // maskin utan band: IN- och OUT-borden
    if (pick && machineOutCount(s) && !invFull()) { toHand(takeMachineOut(s)); layoutOut(s); return; }
    if (put && loadMachineInput(s, quiet, (it)=>reseason(it,s) && !spiceOk(s))) return;
  }
  if (pick && s && s.k === 0 && isAuto(s) && !hasBelt(s.line) && s.out.length) { // intagsmaskinens OUT-bord
    if (invFull()) return fullMsg();
    toHand(s.out.shift()); layoutOut(s); return;
  }
  // golvet: lägg ned den sämsta (man plockar upp genom att titta på ett föremål, se ovan)
  if (put && c.length) { let w = 0; c.forEach((it, k) => { if (it.q < c[w].q) w = k; }); const it = c.splice(w, 1)[0]; toast(`Put down a ${stageName(it)} · ${itemPct(it)} %`); dropNear(it, P.x - Math.sin(P.yaw) * 0.9, P.z - Math.cos(P.yaw) * 0.9, true); }
}

// ---------- pengar ----------
function spend(cat, v) {
  G.money -= v;
  G.today.out[cat] = (G.today.out[cat] || 0) + v;
}
function earn(v) {
  G.money += v; G.earned += v; G.today.income += v;
}
export const machineCount = () => G.lines.reduce((a, l) => a + l.st.filter((s) => s.tier).length, 0);
export function dailyBills() {
  const n = machineCount();
  let upkeep = 0;
  for (const l of G.lines) l.st.forEach((s, k) => { if (s.tier) upkeep += buyCost(s.kind??k, s.tier) * BILLS.upkeepRate; });
  return {
    rent: PLACE.rent + (G.annex ? ANNEX.rent : 0), // Next 24: förrådsrummet hyrs per dag
    electricity: n * BILLS.electricityPerMachine,
    water: Math.round((BILLS.waterBase + n * BILLS.waterPerMachine) * (sk('watersaver') || 1) * (effV('watercycle') || 1)), // Next 29: Water saver och Water recycling
    upkeep: Math.round(upkeep),
    wages: OFFICE_LEVELS[G.office].wage + EVENTS.sub[G.news.sub].wage, // inköpare och nyhetsabonnemang
  };
}
export const gameDay = () => Math.floor(G.time / DAY_LENGTH) + 1;

// Klockan går hela tiden. Vid varje dagsskifte dras hyra och räkningar.
// Nya potatissorter (Otto): hur långt man har kommit mot varje krav, 0–1.
export const varietyStat = (k) => (k === 'sold' ? G.sold : k === 'rep' ? G.rep : G.checked || 0);
export function varietyProgress(v) {
  const u = VARIETY_UNLOCK[v], keys = [u.main, ...['sold', 'rep', 'checked'].filter((k) => k !== u.main)];
  return keys.map((k, i) => ({ k, main: i === 0, need: u[k], have: varietyStat(k) }));
}
export const varietyReady = (v) => varietyProgress(v).every((r) => r.have >= r.need);
export function updateClock(dt) {
  if (Object.keys(VARIETY_UNLOCK).some((v) => !(G.varieties || []).includes(v) && varietyReady(v))) act('varieties');
  const before = gameDay();
  G.time += dt;
  if (gameDay() > before) act('newDay');
  if (G.orders.some((o) => o.eta <= G.time && !o.arrived)) act('deliver');
  if(noteDue(G))act('rumourNote');
  if(bunkerBuildDue(G))act('bunkerExcavated');
  if(cellarActive(G)){
    if(cellarSalesDue(G.cellarSales,G.time))act('cellarSalesTick');
    for(let i=0;i<CELLAR_STATIONS.length;i++)if(cellarDue(G,i))act('cellarFinish',{i});
    if(G.mashFactory?.research&&G.time>=G.mashFactory.research.until)act('mashResearchDone');
    if(G.convertFactory?.research&&G.time>=G.convertFactory.research.until)act('convertResearchDone');
    for(const d of Object.values(EXTRA_CONFIG))if(G.cellarExtras?.[d.key]?.research&&G.time>=G.cellarExtras[d.key].research.until)act('extraResearchDone',{i:d.idx});
  }
  if(G.homeOven?.phase==='baking'&&G.time>=G.homeOven.until)act('homeOvenFinish');
  if (G.research && G.research.active && researchRemaining(G.research.active) <= 0) act('researchDone'); // Next 29
  if (G.office >= 2 && G.rules.length && G.time >= G.nextAuto) act('autoBuy');
  if (G.export && G.export.trips.some((t) => (!t.paid && t.arrive <= G.time) || t.back <= G.time)) act('exportTick');
  if (unseen().length) act('news'); // Next 25: ny nyhet på Spud News
  if ((wholesaleOpen() && G.time >= G.nextOffer) || G.deals.some((d) => gameDay() > d.due) || G.offers.some((o) => o.expires <= G.time)) act('wholesale');
}

// ---------- klasser ----------
export const myClass = () => G.players[session.pid] && G.players[session.pid].cls;
const bonus = (key) => (CLASSES[myClass()] || {})[key] || 1; // den lokala spelarens bonus
const hasClass = (c) => Object.values(G.players).some((p) => p.cls === c);
// Inköpspris och försäljning med Managerns bonus (gäller hela företaget).
export const price = (c) => Math.round(c * (hasClass('manager') ? CLASSES.manager.buy : 1));
// Försäljning: Manager-bonus, Selling-nivån (+1 % per nivå) och Haggler (+5 %).
export const sellMult = () => (hasClass('manager') ? CLASSES.manager.sell : 1) * (1 + Math.min(SKILL.sellCap, level('sell') * SKILL.sellBonus)) * (sk('haggle') || 1);
export const salePrice = (v) => Math.round(v * sellMult());
export const workSpeed = () => 1 / bonus('work'); // Worker: snabbare handarbete och reparationer
export const farmSpeed = () => 1 / bonus('farm'); // Farmer: används när odlingen byggs
export const seedPrice = (c) => Math.round(c * bonus('seeds'));

// ---------- beställningar ----------
// ---------- lager (Next 7d) ----------
// Kapaciteten är summan av den förvaring man har köpt.
export const storageCap = () => G.storage.reduce((a, id) => a + STORAGE_UNITS[id].cap, 0);
export const pendingStorage = () => G.orders.filter((o) => o.kind === 'storage');
// Är alla platser upptagna ersätter ny förvaring den minsta som är mindre.
export function canBuyStorage(id) {
  const u = STORAGE_UNITS[id];
  if (!u || G.money < price(u.price) || pendingStorage().length) return false;
  if (G.storage.length < storeSlots()) return true;
  return G.storage.some((x) => STORAGE_UNITS[x].cap < u.cap);
}
function installStorage(id) {
  if (G.storage.length < storeSlots()) { G.storage.push(id); G.potatoBins.push([]); }
  else {
    let k = -1;
    G.storage.forEach((x, i) => { if (STORAGE_UNITS[x].cap < STORAGE_UNITS[id].cap && (k < 0 || STORAGE_UNITS[x].cap < STORAGE_UNITS[G.storage[k]].cap)) k = i; });
    if (k < 0) return;
    if(G.storagePositions)delete G.storagePositions[k];
    G.storage[k] = id;
  }
  buildStorage();
}

export const incomingPotatoes = () => G.orders.filter((o) => o.kind === 'potatoes').reduce((a, o) => a + o.n, 0);
export const incomingOf = (v) => G.orders.filter((o) => o.kind === 'potatoes' && (o.variety || 'russet') === v).reduce((a, o) => a + o.n, 0);

// ---------- supply chain (Next 9) ----------
// Pris för en potatispack från en leverantör. disc = kontraktsrabatt.
// Next 22: en kryddsäck kostar grundpriset × smakens värde × kryddans index.
export const spicePackCost = (f) => (FLAVORS[f] && !FLAVORS[f].none ? price(Math.round(CONSUME.spicePrice * FLAVORS[f].v * rawBuyMult(FLAVORS[f].id))) : 0);
export const packCost = (base, v, sup, disc = 0) => price(Math.round(base * VARIETIES[v].cost * SUPPLIERS[sup].price * ((SUPPLIERS[sup].best && SUPPLIERS[sup].best[v]) || 1) * (1 - disc) * rawBuyMult('potato'))); // Next 22: potatisindexet (säsongen ingår i det)
// Otto: leverantörerna låses upp med total försäljning och rykte (SUPPLIERS[].need).
export const supplierOpen = (sup) => { const n = SUPPLIERS[sup] && SUPPLIERS[sup].need; return !!SUPPLIERS[sup] && (!n || (G.sold >= (n.sold || 0) && G.rep >= (n.rep || 0))); }; // Next 18: säsongens potatispris
// Kontrakt: styckpriset från närmaste större pack, minus kontraktsrabatten.
export function contractCost(c) {
  const p = POTATO_PACKS.find((x) => x.n >= c.n) || POTATO_PACKS[POTATO_PACKS.length - 1];
  return packCost((p.price / p.n) * c.n, c.v, c.sup, CONTRACT.discount);
}
// Beställ potatis. Returnerar ett felmeddelande eller null.
function orderPotatoes(v, n, cost, sup, label) {
  if (G.money < cost) return 'Not enough money';
  if (potTotal() + incomingPotatoes() + n > storageCap()) return 'Not enough room in storage';
  spend('potatoes', cost);
  G.orders.push({ kind: 'potatoes', variety: v, n, sup, eta: G.time + SUPPLIERS[sup].eta + eventDelay('potato') }); // Next 25: strejk försenar
  if (label) toast(`${label}: ${n} ${VARIETIES[v].n} potatoes from ${SUPPLIERS[sup].n} for ${money(cost)}`);
  return null;
}
// Inköparen följer reglerna: köp en pack när lager + på väg understiger gränsen.
function autoBuy() {
  G.nextAuto = G.time + AUTO_BUY.every;
  for (const r of G.rules) {
    if (potStock(r.v) + incomingOf(r.v) >= r.below) continue;
    const p = POTATO_PACKS[r.i];
    const err = orderPotatoes(r.v, p.n, packCost(p.price, r.v, G.supplier), G.supplier, 'Clerk ordered');
    if (err && !r.warned) { toast(`Clerk could not order ${VARIETIES[r.v].n}: ${err.toLowerCase()}`); r.warned = true; }
    if (!err) r.warned = false;
  }
}
// Prognos: potatisåtgång per dag (snitt av de senaste dagarna och dagens takt) och hur länge lagret räcker.
export function forecast() {
  const past = G.days.slice(-3).map((d) => d.used || 0);
  const frac = Math.max(0.1, (G.time % DAY_LENGTH) / DAY_LENGTH);
  const todayRate = (G.today.used || 0) / frac;
  const all = past.length ? [...past, todayRate] : [todayRate];
  const perDay = Math.round(all.reduce((a, b) => a + b, 0) / all.length);
  const daily = G.contracts.reduce((a, c) => a + c.n, 0);
  const daysLeft = perDay > 0 ? (potTotal() + incomingPotatoes()) / perDay : Infinity;
  return { perDay, daily, daysLeft, past };
}
export const pendingMachine = (li, k) => G.orders.find((o) => o.kind === 'machine' && !o.machineId && o.line === li && o.k === k);
// Fysiska leveranser väntar vid brevlådan, med samma sparade orderposter och kapacitetsreservationer.
export const PARCEL_KINDS = MAILBOX_PARCELS;
export const deliveryLocation=()=>mailboxLayout(PLACE)?'mailbox':'office';
export const parcels = () => G.orders.filter((o) => o.arrived);
export function orderName(o) {
  switch (o.kind) {
    case 'potatoes': return `${o.n} ${VARIETIES[o.variety || 'russet'].n} potatoes`;
    case 'machine': return `${TIERS[o.tier].n} ${STATIONS[o.k].name.toLowerCase()} machine`;
    case 'part': return `${o.n} × ${PARTS[o.part].n.toLowerCase()}`;
    case 'supply': return o.item === 'spice' ? `${FLAVORS[o.f].n} seasoning${validBlendRatio(o.ratio)==null?'':` · ${o.ratio}/${100-o.ratio} blend`}` : o.item === 'oil' ? 'Frying oil' : 'Oil filter';
    case 'farmGear': return FARM_GEAR[o.m]?.n||'Farm equipment';
    case 'seeds': return `${o.n} ${VARIETIES[o.v].n} seed potatoes`;
    case 'carry': return CARRY[o.lv].n;
    case 'pack': return BACKPACKS[o.lv].n;
    case 'belt': return `Conveyor belt, line ${o.line + 1}`;
    case 'gridArm': return 'Robot arm';
    case 'bulkModule': return BULK_MACHINES[o.module]?`${BULK_TIERS[bulkTier(o.tier)].label} · ${BULK_MACHINES[o.module].label}`:'Bulk module';
    case 'bulkBeltPack': return 'Bulk conveyor segments × '+BULK_BELT_PACK.n;
    case 'bulkSupply': return 'Bulk '+(BULK_SUPPLIES[o.item]?.label||'supply');
    case 'gridBeltPack': return `Conveyor belt pack × ${o.n}`;
    case 'storage': return STORAGE_UNITS[o.id].n;
    case 'srack': return SPICE_RACKS[o.id].n;
    case 'annex': return `${ANNEX.n} (builders)`;
    case 'surf': return SURFACES[o.side][o.lv].n;
    case 'starterTool': return STARTER_TOOLS[STATIONS[o.k].id].n;
    case 'tool': { const T = TOOLS[STATIONS[o.k].id]; return o.lv ? T.up[o.lv - 1].n : T.n; }
    default: return 'Delivery';
  }
}
function deliver() {
  const {packages,building}=dueDeliveries(G.orders,G.time,!!mailboxLayout(PLACE));
  const destination=deliveryLocation();
  for(const o of packages){
    o.arrived=true;
    toast(`Delivered to the ${destination}: ${orderName(o)}. Collect with ${pad.active?padLabel('l2'):'Q'}.`);
  }
  G.orders=G.orders.filter(o=>!building.includes(o));
  if(building.length)applyOrders(building);
  else if(packages.length)save();
}
// Paketen vid brevlådan: Q bekräftar mottagandet; utrustningen installeras och varorna läggs i lagret.
function pickParcels(regularOnly=false) {
  const ps = parcels().filter(o=>!regularOnly || (o.kind!=='gridArm' && o.kind!=='gridBeltPack'));
  if (!ps.length) return;
  const regular=ps.filter(o=>o.kind!=='gridArm'&&o.kind!=='gridBeltPack'&&parcelCanInstall(o));
  const held=ps.filter(o=>o.kind!=='gridArm'&&o.kind!=='gridBeltPack'&&!regular.includes(o));
  if(held.length)toast('Some deliveries cannot be installed yet. They will remain at the mailbox.');
  const unpacked = new Set(regular);
  let arms = 0, blocked = false, beltTiles = 0;
  for (const o of ps) {
    if (o.kind === 'gridArm') {
      if (unpackGridArm()) { unpacked.add(o); arms++; }
      else blocked = true;
    } else if (o.kind === 'gridBeltPack') {
      unpacked.add(o);
      if (BELT_PACK_SIZES.includes(o.n)) beltTiles += o.n;
    }
  }
  G.orders = G.orders.filter((o) => !unpacked.has(o));
  if(regular.length)applyOrders(regular,false);
  if (beltTiles) {
    G.beltTiles = availableBeltTiles() + beltTiles;
    toast(`Unpacked ${beltTiles} conveyor tiles at the ${deliveryLocation()}. ${G.beltTiles} in stock.`);
  }
  if (arms) toast(`Unpacked ${arms === 1 ? 'a robot arm' : arms + ' robot arms'} inside the factory. Use Build Mode to move ${arms === 1 ? 'it' : 'them'}.`);
  if (blocked) toast('No room to unpack another arm inside the factory. Clear the area and collect your parcel again.');
  if (unpacked.size) save();
}
function parcelCanInstall(o){
  if(o.kind==='machine'){
    if(o.k<6)return !!o.machineId&&!!TIERS[o.tier];
    const s=lines[o.line]?.st[o.k];
    return !!s&&!!TIERS[o.tier]&&o.tier>s.data.tier&&!machineSpaceBlock(s.k,o.tier)
      &&(o.tier!==ROBOTICS_TIER||s.data.tier===ROBOTICS_TIER-1)
      &&!gridArms().some(r=>[r.source,r.drop?.kind==='station'&&r.drop].some(p=>p&&p.line===o.line&&p.k===o.k));
  }
  if(o.kind==='farmGear')return !!G.field&&!!FARM_GEAR[o.m];
  return true;
}
function applyOrders(due,saveNow=true) {
  for (const o of due) {
    if(o.kind==='bulkModule'&&Object.hasOwn(BULK_MACHINES,o.module)){
      const s=G.bulk ||= newFactoryBulk();bulkReceive(s,o.module,bulkTier(o.tier),1);
      toast('Unpacked '+orderName(o)+'. Visit the bulk equipment crate in Build Mode.');
    }
    if(o.kind==='bulkBeltPack'){const s=G.bulk ||= newFactoryBulk();s.beltStock+=BULK_BELT_PACK.n;toast('Unpacked '+BULK_BELT_PACK.n+' bulk conveyor segments.');}
    if(o.kind==='bulkSupply'&&BULK_STOCK.includes(o.item)){const s=G.bulk ||= newFactoryBulk();s.stock[o.item]+=BULK_SUPPLIES[o.item].lot;toast('Bulk '+BULK_SUPPLIES[o.item].label+' delivered.');}
    if (o.kind === 'potatoes') { addPotatoes(o.variety || 'russet', o.n, SUPPLIERS[o.sup || 'local'].q); toast(`Delivery: ${o.n} ${VARIETIES[o.variety || 'russet'].n} potatoes are in storage`); }
    if (o.kind === 'storage') { installStorage(o.id); toast(`Delivery: ${STORAGE_UNITS[o.id].n.toLowerCase()} installed. Storage holds ${storageCap()} potatoes.`); }
    if (o.kind === 'srack') { installSpiceRack(o.id); toast(`Delivery: ${SPICE_RACKS[o.id].n.toLowerCase()} installed. The shelves hold ${spiceCap()} servings of seasoning.`); }
    if (o.kind === 'annex') { G.annex = true; buildAnnex(); buildStorage(); buildSpiceRacks(); toast(`The ${ANNEX.n.toLowerCase()} is ready! The door is ${annexLocation()}. Room for ${ANNEX.slots} more storage units and ${ANNEX.spiceSlots} spice racks.`); }
    if(o.kind==='farmGear'&&G.field&&FARM_GEAR[o.m]){G.field[o.m]=true;buildFarm();toast(`${FARM_GEAR[o.m].n} installed at the field.`);}
    if (o.kind === 'seeds') { G.seeds[o.v] = seedsOf(o.v) + o.n; toast(`Delivery: ${o.n} ${VARIETIES[o.v].n} seed potatoes`); }
    if (o.kind === 'pack') { G.equip.pack = Math.max(G.equip.pack || 0, o.lv); toast(`Delivery: ${BACKPACKS[o.lv].n.toLowerCase()}. You can carry ${carryCap()} at a time.`); }
    if (o.kind === 'carry') { G.equip.carry = Math.max(G.equip.carry, o.lv); toast(`Delivery: ${CARRY[o.lv].n.toLowerCase()}. You can carry ${carryCap()} at a time.`); }
    if (o.kind === 'supply') {
      if (o.item === 'spice') { stashSeasoning(G.stock,o.f,o.n,o.ratio); toast(`Delivery: ${o.n} servings of ${FLAVORS[o.f].n} seasoning`); }
      else if (o.item === 'oil') { G.stock.oil++; toast('Delivery: a can of frying oil'); }
      else { G.stock.filters++; toast('Delivery: an oil filter'); }
    }
    if (o.kind === 'surf') { // IN- eller OUT-yta installeras vid stationen
      const s = lines[o.line] && lines[o.line].st[o.k];
      if (s) { s.data[o.side === 'in' ? 'sin' : 'sout'] = o.lv; buildSurf(s); layoutBench(s); if (s.k === 0) { layoutBack(s); layoutInsp(s); } toast(`Installed: ${SURFACES[o.side][o.lv].n.toLowerCase()} at ${s.d.name}`); }
    }
    if (o.kind === 'starterTool') {
      const s = lines[o.line]?.st[o.k], T = s && STARTER_TOOLS[s.d.id];
      if (T) {
        s.data.starterTool = true;
        toast(`Installed: ${T.n} at ${s.d.name}${s.data.tier ? ' (stored while the machine runs)' : ''}`);
      }
    }
    if (o.kind === 'tool') {
      const s = lines[o.line] && lines[o.line].st[o.k];
      if (s) {
        const d = s.data;
        if (aimedPeeling(s) && !d.tool) {
          if (s.busy && s.peelMask) setStage(s.busy, 0); // låt veven göra klart utan den manuella putsvyn
          resetPeeling(s);
        }
        d.tool = d.tool || { w: 0, lv: 0 };
        d.tool.lv = o.lv || 0; d.tool.w = 0; buildSurf(s); // en bättre variant ersätter den gamla
        layoutBench(s);
        toast(`Delivery: ${toolDef(s).n.toLowerCase()} at ${s.d.name}${d.tier ? ' (in storage while the machine runs)' : ''}`);
      }
    }
    if (o.kind === 'part') { G.stock.parts[o.part] = partsInStock(o.part) + o.n; toast(`Delivery: ${o.n} × ${PARTS[o.part].n.toLowerCase()} in storage`); }
    if (o.kind === 'machine' && o.k<6) {
      if(receiveMachineOrder(G,o))toast('Machine unpacked. Place it in Build Mode. Your existing equipment remains in place.');
      continue;
    }
    if (o.kind === 'machine') {
      const s = lines[o.line] && lines[o.line].st[o.k];
      if (!s || !TIERS[o.tier] || o.tier <= s.data.tier || machineSpaceBlock(s.k,o.tier)
        || (o.tier === ROBOTICS_TIER && s.data.tier !== ROBOTICS_TIER-1)) continue;
      for (const it of s.hung.splice(0)) putFryOut(s, it); // korgen försvinner när maskinen ställs dit
      settlePeelerRolls(s); settleSeasonSlides(s); settleFryingVisuals(s);
      if (aimedSeasoning(s)) fitLegacySpiceTubs(s);
      if (s.k === 2 && !s.data.tier) {
        const input = [s.busy, ...s.more, ...s.pin, ...s.inQ].filter(Boolean);
        const output = [s.ready, ...s.rdy, ...s.out].filter(Boolean);
        const old = { x: s.x, z: s.z, turn: s.turn };
        s.busy = s.ready = null; s.more = []; s.pin = []; s.rdy = []; s.prog = 0;
        s.inQ = input.splice(0, o.tier >= 2 ? SLICER_MACHINE.hopper : 1); s.out = output.splice(0, TRAY_CAP);
        for (const [i, it] of [...input, ...output].entries()) {
          it.inside = false; const [x, , z] = stationPoint(old, (i % 5) * 0.25 - 0.5, 0, 1.65 + Math.floor(i / 5) * 0.26);
          dropNear(it, x, z);
        }
        if (PLACE.opening) placeStation(s, o.tier);
        layoutIn(s); layoutOut(s);
      }
      s.broken = false; s.open = false; s.part = null; s.data.broken = null; s.data.wear={};s.data.repairJob=null;s.data.repairTuned={};s.data.repairSerial=(s.data.repairSerial||0)+1;setTier(s, o.tier);
      toast(`Delivery: ${TIERS[o.tier].n} machine installed at ${s.d.name}`);
    }
  }
  if(saveNow)save();
}

// ---------- export (Next 12) ----------
// Dagens favoritrecept per marknad, samma för alla spelare samma dag.
export const hotRecipe = (m) => { const L = EXPORT.markets[m].likes; let h = gameDay() * 31; for (const ch of m) h = (h * 7 + ch.charCodeAt(0)) % 9973; return L[h % L.length]; };
// Vad en kartong ger på en marknad (före transportkostnaden).
export function exportPrice(m, rid, q, pct = cartonPct(rid)) {
  const mk = EXPORT.markets[m];
  if (!mk.likes.includes(rid)) return 0;
  const bonus = hotRecipe(m) === rid ? 1 + EXPORT.hotBonus : 1;
  return salePrice(Math.round(CARTON.size * bagPrice(q, recipeMult(recipeById(rid)) * gradePrice(pct)) * mk.mult * bonus * marketMult(rid, m) * rawSellMult(recipeById(rid)) * (effV('exportcontacts') || 1))); // Export contacts
}
export const freeTrucks = () => (G.export ? G.export.trucks - G.export.trips.length : 0);
// Lasta automatiskt: de kartonger marknaden vill ha, mest värda först, upp till en lastbil.
export function planLoad(m) {
  const opts = EXPORT.markets[m].likes.filter((rid) => cartonsOf(rid) > 0).map((rid) => ({ rid, n: cartonsOf(rid), v: exportPrice(m, rid, G.cartons[rid].q) })).sort((a, b) => b.v - a.v);
  const load = []; let room = EXPORT.truckCap, pay = 0;
  for (const o of opts) { const n = Math.min(o.n, room); if (!n) break; load.push({ rid: o.rid, n }); pay += n * o.v; room -= n; }
  return { load, pay, n: EXPORT.truckCap - room };
}
function sendTruck(m) {
  const mk = EXPORT.markets[m], e = G.export;
  if (!e || !mk || freeTrucks() < 1) return;
  const fee = price(mk.fee), pl = planLoad(m);
  if (!pl.n || G.money < fee) return;
  for (const l of pl.load) { takeCartons(l.rid, l.n); addSale(l.rid, l.n * CARTON.size, m); }
  spend('export', fee);
  e.trips.push({ id: Math.floor(G.time * 10), m, load: pl.load, pay: pl.pay, arrive: G.time + mk.trip, back: G.time + 2 * mk.trip, paid: false });
  toast(`Truck to ${mk.n} with ${pl.n} cartons. Paid on arrival.`); save();
}
function updateExport() {
  const e = G.export;
  for (const t of e.trips) if (!t.paid && t.arrive <= G.time) {
    t.paid = true; earn(t.pay); G.sold += t.load.reduce((a, l) => a + l.n, 0) * CARTON.size; G.exported = (G.exported || 0) + t.pay;
    toast(`The truck reached ${EXPORT.markets[t.m].n}: +${money(t.pay)}`);
  }
  const back = e.trips.filter((t) => t.back <= G.time);
  if (back.length) { e.trips = e.trips.filter((t) => t.back > G.time); toast('A truck is back at the factory'); }
  save();
}

// ---------- farming: shared plot state, personal work and optional automation ----------
const growTime = () => FARM.grow;
export const growth = d => d?.v ? (d.g!==undefined?farmClamp(d.g):farmClamp((G.time-d.at)/growTime())) : 0;
export const seedsOf = v => G.seeds[v] || 0;
export const seedCost = v => price(seedPrice(Math.round(FARM.seedPrice * VARIETIES[v].cost)));
export const growLeft = d => Math.max(0,Math.ceil(growTime()*(1-growth(d))/Math.max(.05,growSeason()*(moisture(d)<.24||moisture(d)>.91?.58:1))));
const farmHas=id=>!!sk(id);
const farmVarieties=()=>Object.keys(G.seeds).filter(v=>VARIETIES[v]&&partOpen('variety',v)&&seedsOf(v)>0);
const plantVariety=d=>[d?.choice,G.field.v,...farmVarieties()].find(v=>v&&partOpen('variety',v)&&seedsOf(v)>0)||null;
const nextFarmPlot=i=>i%3<2?G.field?.plots[i+1]:null;
const farmBaseYield=()=>FARM.yield+(sk('greenthumb')||0)+(effV('compost')||0);
const farmRoom=n=>potTotal()+incomingPotatoes()+n<=storageCap();
function plant(i,accuracy=1,variety=null){
 const d=G.field?.plots[i],v=variety||plantVariety(d);
 if(!d||d.v||!v||!seedsOf(v)||!canPlant())return false;
 G.seeds[v]--;Object.assign(d,{v,at:G.time,g:0,moisture:.65,stress:0,plantQuality:accuracy,leftovers:null,prepared:false,choice:null,twin:false,saveSeed:false,clean:false,work:null,irrigatedAt:null});
 return true;
}
function harvest(i,accuracy=1,automatic=false){
 const d=G.field?.plots[i];
 if(!d?.v||growth(d)<1)return false;
 const v=d.v,base=farmBaseYield(),result=harvestResult(base,d,accuracy,!automatic&&farmHas('farm_clean_harvest')&&d.clean,!automatic&&farmHas('farm_seed_keeper')&&d.saveSeed);
 if(!farmRoom(result.kept)){toast('Storage is full. Make room before you harvest.');return false;}
 if(result.kept){addPotatoes(v,result.kept,result.q);G.grown=(G.grown||0)+result.kept;}
 if(result.seed||(!automatic&&sk('seedsaver')))G.seeds[v]=seedsOf(v)+result.seed+(!automatic?(sk('seedsaver')||0):0);
 Object.assign(d,{v:null,g:0,work:null,irrigatedAt:null,saveSeed:false,clean:false,leftovers:result.missed?{v,n:result.missed,q:result.q}:null});
 if(!automatic)toast(`Harvested ${result.kept} potatoes${result.missed?' · '+result.missed+' missed':''}${result.seed?' · one seed saved':''}.`);
 return true;
}
const farmReach=i=>Number.isInteger(i)&&!!plots[i]&&Math.hypot(P.x-plots[i].sx,P.z-plots[i].sz)<=1.85;
export function farmView(i){
 const d=G.field?.plots[i];if(!d)return null;
 const kind=farmKind(d,growth(d),farmHas), next=nextFarmPlot(i), v=plantVariety(d);
 const options={selection:kind==='plant'&&farmHas('farm_seed_selection'),twin:kind==='plant'&&farmHas('farm_twin_planting')&&next&&!next.v&&!next.work,
   seed:kind==='harvest'&&farmHas('farm_seed_keeper'),clean:kind==='harvest'&&farmHas('farm_clean_harvest')};
 return {kind,droneBusy:dronePlotBusy(G.field,i),work:d.work,soil:soilLabel(d),exact:farmHas('farm_soil_read'),moisture:moisture(d),stress:stress(d),v,
   options,timing:farmTiming(kind,G.field,farmHas,d.prepared),twin:!!d.twin,seed:!!d.saveSeed,clean:!!d.clean,leftovers:d.leftovers?.n||0};
}
function farmControl(i,option){
 if(!farmReach(i))return;
 const d=G.field?.plots[i],v=farmView(i);if(!d||!v||d.work||v.droneBusy)return;
 if(option==='selection'&&v.options.selection){
   const list=farmVarieties();if(list.length){d.choice=list[(list.indexOf(v.v)+1)%list.length];save();}
 } else if(option==='two'&&v.options.twin){d.twin=!d.twin;save();}
 else if(option==='two'&&v.options.seed){d.saveSeed=!d.saveSeed;save();}
 else if(option==='clean'&&v.options.clean){d.clean=!d.clean;save();}
}
function farmWork(i,dt,token){
 if(!farmReach(i)||!Number.isSafeInteger(token)||!Number.isFinite(dt)||dt<=0||dt>.15)return;
 const d=G.field.plots[i],v=farmView(i);if(!v||v.droneBusy)return;
 if(d.finished?.[0]===session.pid&&d.finished?.[1]===token)return;
 if(v.kind==='plant'&&(!v.v||!canPlant()))return;
 if(v.kind==='water'&&(moisture(d)>.82&&stress(d)<.15))return;
 if(d.work&&d.work.pid!==session.pid&&G.time-d.work.at<2)return;
 if(!d.work||d.work.token!==token||d.work.pid!==session.pid){
   d.work={pid:session.pid,token,kind:v.kind,p:0,at:G.time,target:v.timing.target,width:v.timing.width,duration:v.timing.duration};
 }
 const w=d.work;w.at=G.time;
 w.p=Math.min(1.35,w.p+dt*farmSpeed()*skillSpeed('farm')*(w.kind==='harvest'?(sk('fastharvest')||1):1)/w.duration);
 P.stamp=P.stamp||.25;
}
function finishFarm(i,token,cancel=false){
 const d=G.field?.plots[i],w=d?.work;
 if(!w||w.pid!==session.pid||w.token!==token)return;
 d.work=null;d.finished=[session.pid,token];
 if(cancel||!farmReach(i))return;
 const accuracy=farmAccuracy(w.p,w.target,w.width);
 if(accuracy===null){toast('Keep holding until the green zone.');return;}
 let done=false;
 if(w.kind==='plant'){
   const v=plantVariety(d), twin=d.twin&&farmHas('farm_twin_planting')&&nextFarmPlot(i)&&!nextFarmPlot(i).v&&!nextFarmPlot(i).work&&seedsOf(v)>=2, prepared=accuracy>=.8&&farmHas('farm_row_rhythm');
   const quality=farmClamp(accuracy+(farmHas('farm_seed_selection')?.08:0));
   if(plant(i,quality,v)){
     done=true;
     if(twin&&accuracy>=.75)plant(i+1,quality,v);
     else if(prepared&&nextFarmPlot(i)&&!nextFarmPlot(i).v&&!nextFarmPlot(i).work)nextFarmPlot(i).prepared=true;
     toast(`Planted ${VARIETIES[v].n}${twin&&accuracy>=.75?' in two plots':''}.`);
   }
 }else if(w.kind==='water'&&d.v&&growth(d)<1){
   const before=moisture(d),beforeStress=stress(d);
   d.moisture=farmClamp(before+.48*accuracy+(accuracy<.35?.40:0));
   if(farmHas('farm_crop_rescue')&&accuracy>=.8)d.stress=Math.max(0,beforeStress-.35);
   done=Math.abs(before-d.moisture)>.08||stress(d)<beforeStress;
   if(done)toast(soilLabel(d)==='Saturated'?'Too much water.':soilLabel(d)==='Dry'?'The soil is still dry.':'Watering complete.');
 }else if(w.kind==='harvest')done=harvest(i,accuracy);
 else if(w.kind==='recover'&&!d.v&&d.leftovers?.n&&farmHas('farm_second_pass')){
   const rec=d.leftovers,n=Math.max(1,Math.round(rec.n*accuracy));
   if(farmRoom(n)){addPotatoes(rec.v,n,rec.q);G.grown=(G.grown||0)+n;d.leftovers=null;done=true;toast(`Recovered ${n} missed potatoes.`);}
 }
 if(done)gainXp('farm',w.kind==='water'?5:SKILL.xpFarm);
 save();
}
function farmAuto(dt){
 const f=G.field;if(!f)return;
 for(const d of f.plots){
   if(d.work&&G.time-d.work.at>2){d.finished=[d.work.pid,d.work.token];d.work=null;}
   if(d.v&&growth(d)<1){
     d.g=growth(d);
     if(cropTick(d,dt,weatherOf(),growSeason()/growTime(),!!f.irrigation))d.irrigatedAt=G.time;
   }
 }
 for(const [key,m,fn,want] of [['planter',FARM.planter,i=>plant(i,.91),d=>!d.v&&!d.work]]){
   if(!f[key])continue;
   session[key+'T']=(session[key+'T']||0)+dt;
   if(session[key+'T']<m.every)continue;
   session[key+'T']=0;
   const i=f.plots.findIndex(want);
   if(i>=0&&fn(i)){f[key+'At']=i;f[key+'Until']=G.time+3;save();}
 }
 // Värden reserverar rutan tills drönaren lämnat potatisen. Inga varor vid avfärd.
 if(!f.harvester)return;
 if(f.droneJob&&!droneJobValid(f,f.droneJob)){f.droneJob=null;save();}
 if(f.droneJob&&G.time>=f.droneJob.end){
   const job=f.droneJob;f.droneJob=null;
   if(harvest(job.plot,.96,true)){f.harvesterAt=job.plot;f.harvesterUntil=G.time;}
   save();
 }
 if(!f.droneJob){
   const i=f.plots.findIndex(d=>d.v&&growth(d)>=1&&!d.work&&farmRoom(harvestResult(farmBaseYield(),d,.96).kept));
   if(i>=0){f.droneJob={plot:i,start:G.time,end:G.time+FARM.harvester.every};save();}
 }
}

// Konkurs är ett frivilligt val när pengarna och potatisen är slut.
export function canGoBankrupt() {
  if(G.bulk?.nodes.some(n=>n.input||n.output||n.job)||G.bulk?.edges.some(e=>e.cargo))return false;
  if (G.money >= price(POTATO_PACKS[0].price) || potTotal() > 0 || incomingPotatoes() > 0) return false;
  return !session.carry.length && !loose.length && lines.every((l) => !l || (l.items.length === 0 && l.crate.length === 0 && l.st.every((s) => !onBench(s) && !s.inQ.length && !machineOutCount(s))));
}

// Leveranser och skörd fyller lediga platser. Maskinintaget hämtar vald sort från första behållaren som har den.
const addPotatoes = (v, n, q = 1) => {
  const have = potStock(v);
  G.pq[v] = (potatoQ(v) * have + q * n) / (have + n);
  distributePotatoes(G, Array.from({ length: n }, () => ({ v, base: q })));
  syncPotatoTotals(G);
};
export const potatoQ = (v) => G.pq[v] || 1;
const trayRoom = (line,s=line.st[0]) => s.out.length < TRAY_CAP;
const canSpawn = (line, hand,s=line.st[0]) => potStock(lineRecipe(line.i).variety) > 0 && (hand ? !invFull() : trayRoom(line,s));
function newPotato(line, v = planOf(line.i).variety, guaranteedGood = false, k) {
  const bin = k === undefined ? G.potatoBins.find((items) => items.some((it) => it.v === v)) : binItems(G, k);
  if (!bin?.length) return null;
  const index = bin.findIndex((it) => it.v === v);
  const [stock] = bin.splice(Math.max(0, index), 1);
  v = stock.v;
  syncPotatoTotals(G);
  // En redan hanterad potatis behåller kvalitet, skal och resultat från vågen.
  const rolled = stock.q !== undefined;
  const bad = !guaranteedGood && (rolled ? !!stock.bad : Math.random() < INSPECT.bad);
  const q = rolled ? stock.q : stock.base * (1 + (Math.random() * 2 - 1) * POTATO_SPREAD) * (bad ? INSPECT.badQ[0] + Math.random() * (INSPECT.badQ[1] - INSPECT.badQ[0]) : 1);
  const r = itemRecipe(line.i, v);
  const it = { g: new THREE.Group(), x: line.st[0].outX, inside: false, q, fl: r.flavor, r, bad,
    ok: !!stock.ok, wash:readWash(stock.wash) || (!stock.ok ? startWash() : null), firstWash:guaranteedGood||!!stock.fw, shape: stock.sh ?? stockShape(potStock(v)), stockDay: stock.day || gameDay() };
  if (!stock.day || stock.day === gameDay()) G.today.used = (G.today.used || 0) + 1;
  scene.add(it.g); setStage(it, 0);
  return it;
}
function spawnPotato(line, hand,s=line.st[0]) {
  if (!canSpawn(line, hand,s)) return false;
  const it = newPotato(line);
  if (!it) return false;
  if (hand) { toHand(it); return true; }
  // Existing automatic intake still runs its own wash and does not inherit manual soil penalties.
  it.wash = null; setStage(it,0);
  return release(s, it);
}

// Kryddningen (Otto 2026-12-14): det som ligger i trumman bestämmer smaken. Är trumman tom blir chipsen osaltade.
// En ny kombination är ett upptäckt recept.
function seasonItem(s, it) {
  const h = tubOf(s), blend = s.seasoningRound?.blend;
  const f = blend ? SEASONING_BLEND.flavor : h.n > 0 ? h.f : UNSALTED;
  if (h.n > 0 && (blend || !(Math.random() < (sk('spicesaver',G.players[s.seasoningRound?.pid]||me()) || 0)))) h.n--;
  if(blend){
    s.data.tubs[blend.other].n--;
    it.q*=it.seasoningRec?.recipeQuality ?? 1;
  }
  if(!blend && f===SEASONING_BLEND.flavor && validBlendRatio(h.ratio)!=null){
    const taste=blendFeedback(h.ratio), quality=.92+.08*taste.score/100;
    it.q*=quality;
    if(it.seasoningRec)it.seasoningRec.q0*=quality;
  }
  const base = it.r ? partsOf(it.r) : planOf(s.line.i);
  it.r = recipeFor({ ...base, flavor: f }); it.fl = f;
  if (!owns(it.r.id)) discover(it.r);
}
const seasoningQ = (rec) => .70 + .30 * (.55 * seasoningAmount(rec.dose).score + .45 * rec.coverage) / 100;
export const timedSeasoning = (s) => aimedSeasoning(s) && !starterShopStep();
export const seasoningOut = (s) => s?.ready && !s.ready.seasonSlide ? s.ready : null;
const seasoningPart = (s,a) => a.remote && session.coopRole==='host' ? a.part : session.target===s ? session.sliceAim : null;
function seasoningAdjust(s,type,a) {
  if(!timedSeasoning(s) || seasoningPart(s,a)!=='out' || !sk('taste_test'))return;
  const it=seasoningOut(s), rec=it?.seasoningRec;
  if(!rec)return;
  const amount=seasoningAmount(rec.dose);
  if(type==='taste')return toast(`${amount.label==='balanced'?'The total dose is right':amount.label==='low'?'Too little seasoning':'Too much seasoning'} · ${rec.coverage}% even coating`);
  if(type==='pinch' && sk('pinch_finish') && !rec.fixed && amount.label!=='high'){
    if(amount.label==='low')rec.dose=Math.min(SEASONING.doseCenter,rec.dose+.12);
    else if(rec.coverage<100)rec.coverage=Math.min(100,rec.coverage+Math.round(100/(rec.points||3)));
    else return;
  } else if(type==='blend' && sk('blend_back') && !rec.fixed && amount.label==='high'){
    const i=session.carry.findIndex(x=>x.stage===3 && !x.bad && itemProduct(x)==='chips');
    if(i===-1)return toast('Bring one unseasoned portion of fried chips to blend in.');
    const [spare]=session.carry.splice(i,1); scene.remove(spare.g);
    rec.dose=Math.max(SEASONING.doseCenter,rec.dose-.20);
    rec.q0=(rec.q0+spare.q)/2;
  } else return;
  rec.fixed=true; it.q=rec.q0*seasoningQ(rec); save();
  toast(`Adjusted the batch · ${seasoningAmount(rec.dose).score}% dose · ${rec.coverage}% coverage`);
}
function seasoningPartner(s){
  if(!sk('double_season') || !partOpen('flavor',SEASONING_BLEND.flavor))return -1;
  const h=tubOf(s), first=FLAVORS[h.f]?.id, n=s.busy?1+s.more.length:1;
  const other=first==='sour-cream-base'?'onion-base':first==='onion-base'?'sour-cream-base':null;
  if(!other)return -1;
  return s.data.tubs.slice(0,seasonCompartments(s)).findIndex(t=>FLAVORS[t.f]?.id===other&&t.n>=n);
}
export function seasoningChoice(s) {
  return { two:!!sk('two_pass_sweep'), partner:seasoningPartner(s), blend:!!s?.seasonBlendWanted };
}
export function seasoningDialHop(s){
  const n=seasonCompartments(s);
  return n>1&&sk('feel_the_dial') ? Array.from({length:n-1},(_,i)=>i+1).find(i=>s.data.tubs[(s.data.sel+i)%n]?.n>0)||1 : 1;
}
function seasoningTap(s,a){
  const round=s?.seasoningRound;
  if(!round || round.pid!==session.pid || round.phase!=='sweep' || !timedSeasoning(s) || !aimedWork(seasoningPart(s,a)))return;
  if(round.taps>=round.points.length)return;
  round.taps++;
  // Ta emot trycket på värdens tidslinje; klienten ändrar aldrig resultat eller tid.
  round.hits=seasoningHit(round.elapsed/round.duration,round.points,round.width,round.hits);
}
function startSeasoningRound(s){
  if(!timedSeasoning(s)||!s.busy||s.svcPid||!canStartSeasoningDose(s.seasoningRound,session.pid))return;
  const n=1+s.more.length;
  if(tubOf(s).n<n||outCap(s)-outCount(s)<n)return null;
  if(!s.seasoningRound){
    s.prog=0;
    const other=s.seasonBlendWanted?seasoningPartner(s):-1;
    const t=toolOf(s), dur=s.d.hold*stepTime(s.k,busyR(s))*(t?toolDef(s).time*n/toolSpeed(s):1);
    const remote=!!session.coopRole && session.pid!=='p1';
    s.seasoningRound={pid:session.pid,phase:'dose',edgeHeld:false,sel:s.data.sel,elapsed:0,idle:0,taps:0,hits:[],doses:[],
      rate:.70/dur, duration:remote?2.45:SEASONING.sweepSecs,
      points:sk('two_pass_sweep')&&s.seasonTwoPass?SEASONING.twoZones:SEASONING.zones,
      width:(sk('even_sweep')?SEASONING.evenWindow:SEASONING.window)+(remote ? .026 : 0),
      separate:!!sk('separate_doses'),blend:other===-1?null:{other}};
  }
  const r=s.seasoningRound;
  r.phase='dose';r.edgeHeld=true;
}
export function abortSeasoningRound(s,pid){
  if(!s?.seasoningRound || (pid && s.seasoningRound.pid!==pid))return;
  s.seasoningRound=null;s.prog=0;
}
function tickSeasoningRound(s,dt){
  const r=s.seasoningRound;
  if(!r)return;
  if(!s.busy || !timedSeasoning(s) || s.data.sel!==r.sel){abortSeasoningRound(s);return;}
  if(r.phase==='dose2'){
    r.idle+=dt;if(r.idle>12)abortSeasoningRound(s);
    return;
  }
  if(r.phase==='dose'&&r.edgeHeld){
    s.wt=.12;if(r.pid===session.pid)P.stamp=P.stamp||.25;
    s.prog=Math.min(1,s.prog+dt*r.rate);
    if(s.prog>=1){r.idle+=dt;if(r.idle>8)abortSeasoningRound(s);}
    return;
  }
  if(r.phase==='sweep'){
    r.elapsed+=dt;
    if(r.elapsed>=r.duration || r.taps>=r.points.length){
      const n=1+s.more.length;
      const valid=tubOf(s).n>=n && (!r.blend || s.data.tubs[r.blend.other].n>=n);
      if(!valid || outCap(s)-outCount(s)<n){s.seasoningRound=null;s.prog=0;toast('Make room and refill before trying again.');return;}
      const dose=r.doses.reduce((a,b)=>a+b,0)/r.doses.length,
        coverage=seasoningCoverage(r.hits,r.points.length);
      const items=[s.busy,...s.more];
      for(const it of items){
        const rec={dose,coverage,points:r.points.length,q0:it.q*toolQ(s)};
        if(r.blend){
          const first=FLAVORS[tubOf(s).f]?.id==='sour-cream-base';
          const a=r.doses.length<2?50:Math.round(100*r.doses[first?0:1]/Math.max(.01,r.doses[0]+r.doses[1]));
          const taste=blendFeedback(Math.max(1,Math.min(99,a)));
          rec.recipeQuality=.92+.08*taste.score/100;rec.q0*=rec.recipeQuality;
        }
        it.seasoningRec=rec;
      }
      finishBatch(s,true);
      s.seasoningRound=null; s.seasonBlendWanted=false; s.prog=0;
      toast(`Seasoned · ${seasoningAmount(dose).score}% dose · ${coverage}% coverage`);save();return;
    }
  }
}
// Next 23: en ny upptäckt hamnar i trädet på datorn. Vissa ger en bonus (DISCOVERY i config).
function discover(r) {
  G.found.push(r.id);
  const b = DISCOVERY.bonus[r.id] || {}, got = [];
  const count = G.found.filter(id=>id!=='classic').length;
  const bonus = (b.pts || 0) + Number(!!DISCOVERY.every && count % DISCOVERY.every === 0);
  if (bonus) {
    const player = me();
    player.mainPointOffset = (player.mainPointOffset || 0) + bonus;
    got.push(`+${bonus} skill point${bonus === 1 ? '' : 's'}`);
  }
  if (b.money) { earn(b.money); got.push(`+${money(b.money)}`); }
  if (b.price) got.push(`sells for ${Math.round((b.price - 1) * 100)} % more`);
  toast(`New recipe discovered: ${r.n}!${got.length ? ` Bonus: ${got.join(', ')}.` : ''} It is now in the recipe book under Production. Sell a bag to see how much people want it.`);
}

// Otto 2026-12-15: snittet ställs in direkt på skärstationen (linjens plan.cut). Varan får stationens snitt
// när den skivas, och skivningen tar den tid snittet kräver.
// Otto 2026-12-16: friteringen (regular / deep fried) ställs in på samma sätt direkt på fritösen (plan.fry).
const cutAt = (s, r) => (!r || r.product ? r : s.k === 2 ? recipeFor({ ...partsOf(r), cut: planOf(s.line.i).cut })
  : s.k === 3 ? recipeFor({ ...partsOf(r), fry: planOf(s.line.i).fry }) : r);
const busyR = (s) => cutAt(s, s.busy && s.busy.r);
const knifeBoard = (s) => aimedSlicing(s) && !isAuto(s) && !crankTool(s) && productOf(s.line.i) === 'chips';
const leverSlicer = (s) => aimedSlicing(s) && crankTool(s) && productOf(s.line.i) === 'chips';
const gripSpeed = (s) => s.k === 2 && !isAuto(s) && busyR(s)?.cut === 'thin' ? sk('thincutgrip') || 1 : 1;

// Bara första portionen på OUT bearbetas: samma som Q plockar upp. Ingen extra erfarenhet eller extra portion.
export function sliceRefineAction(s) {
  const it = aimedSlicing(s) && !isAuto(s) && s.ready;
  if (!it || it.stage !== 2 || itemProduct(it) !== 'chips' || it.sliceFall || it.boardSweep) return null;
  if (sk('secondpass') && !it.secondPass && !it.trimmed && it.q < 1.12) return 'Second Pass';
  if (sk('cleanbatch') && !it.trimmed) return 'Clean Batch';
  return null;
}
function refineSlices(s, part) {
  if (part !== 'out') return;
  const action = sliceRefineAction(s);
  if (!action) return;
  const it = s.ready;
  if (action === 'Second Pass') {
    it.secondPass = true;
    it.q = Math.min(1.12, it.q + sk('secondpass'));
    toast(`Second Pass: evened out one portion · ${itemPct(it)} %`);
  } else {
    it.trimmed = sk('cleanbatch');
    setStage(it, 2);
    toast('Clean Batch: two pieces trimmed · a smaller portion with more even frying');
  }
  save();
}
export const slicerCut = (s) => s.k === 2 && productOf(s.line.i) === 'chips' ? planOf(s.line.i).cut : null;
export const fryerFry = (s) => s.k === 3 && productOf(s.line.i) === 'chips' ? planOf(s.line.i).fry : null;
// sekunder i oljan för perfekt fritering av varan i just den här fritösen
export const fryIdealAt = (s, r) => fryIdeal(cutAt(s, r));
const HAND_Q = { 1: 'cleanpeel', 2: 'evenslices', 4: 'evencoating', 5: 'tightseal' }; // kvalitetsnoderna per station
// Next 29: en extra vara likadan som it (Steady hand, Less air). Får den inte plats blir det ingen.
function extraItem(s, it) {
  const x = { g: new THREE.Group(), x: it.x, inside: false, q: it.q, fl: it.fl, r: it.r, ok: it.ok, shape: it.shape, trimmed: it.trimmed, extraPortion: true };
  scene.add(x.g); setStage(x, it.stage);
  if (it.mat && x.mat) x.mat.color.copy(it.mat.color);
  const bench = !isAuto(s) && !hasBelt(s.line);
  if (bench && outCount(s) < outCap(s)) {
    if (s.ready) s.rdy.push(x); else s.ready = x;
    if (aimedPeeling(s)) layoutPeelerOutputs(s); else if (aimedBagging(s)) layoutBaggingOutputs(s); else placeOnBench(x, s, s.ready === x ? 0 : s.rdy.length);
    return;
  }
  if (!bench && release(s, x)) return;
  scene.remove(x.g);
}
// Stationen är klar med sin vara: skicka ut den på bandet i nästa skick.
function finish(s, manualQ, batchIndex = 0) {
  const line = s.line, it = s.busy;
  const k = s.k, auto = isAuto(s), bench = !auto && !hasBelt(line); // handarbete utan band: varan blir kvar på bänken
  const lift = k === 3 && aimedFrying(s); // Otto: lyft alltid, även vid full OUT. Väntande chips töms automatiskt.
  if (!bench && s.out.length >= TRAY_CAP && !cutTrayExchange(s)) return false;
  if (!lift && bench && k > 0 && k < 6 && outCount(s) >= outCap(s)) return false; // OUT-ytan är full (Otto)
  if(k===1 && !it.ok && it.wash)it.q*=washQuality(it.wash);
  if (k === 3 && itemProduct(it) === 'vodka') { // Next 26: jäst mos, ingen olja
    if (auto) it.q *= TIERS[s.data.tier].q;
    setStage(it, 3);
  } else if (k === 3) {
    const q = auto ? TIERS[s.data.tier].q * oilQ(s.data.oil || 0)
      : it.trimmed ? Math.max(manualQ, fryQuality(s.t, fryIdealAt(s, it.r), fryZone(s) + 0.22) * toolQ(s)) : manualQ; // sliten olja: sämre chips i maskinen, mindre grönt fält för hand
    it.q *= q;
    s.data.oil = Math.min(1, (s.data.oil || 0) + CONSUME.oilWear * (sk('oilwhisperer') || 1));
    if (s.data.oil >= 0.8 && !s.oilWarned) { s.oilWarned = true; toast(`The oil in the fryer on line ${line.i + 1} is nearly spent. Change or filter it.`); }
    if (s.data.oil < 0.8) s.oilWarned = false;
    it.r = cutAt(s, it.r); // friteringen från fritösen
    setStage(it, 3);
    it.mat.color.copy(auto ? C_GOLD.clone().lerp(C_PALE, 1 - q) : fryColor(s.t, fryIdealAt(s, it.r))).convertSRGBToLinear(); // hex är sRGB
  } else {
    if (auto) it.q *= TIERS[s.data.tier].q;
    if (k === 2) it.r = cutAt(s, it.r); // snittet från skärstationen
    if (k === 4 && !(it.r && it.r.product)) seasonItem(s, it); // pommes frites och vodka kryddas inte // smaken från trumman, eller osaltat
    setStage(it, k);
  }
  it.inside = false;
  if (k === 5 && !s.bagRound && bagRoundAt(s) && G.intro?.firstBagMade !== false &&
      !sk('tightseal') && creasedBag(it)) {
    // Den vanliga fogen kan också bli svag. Första tutorialpåsen och äldre Tight Seal lämnas orörda.
    it.q *= sealFactor(true);
    it.seal = {weak:true, short:false, checked:false, redone:false};
  }
  if (!auto) it.q *= it.seasoningRec && k===4 ? seasoningQ(it.seasoningRec) * (sk(HAND_Q[k]) || 1) : sk(HAND_Q[k]) || 1; // Next 29: Clean peel, Even slices, Even coating, Tight seal
  gainXp(stationSkill(s), auto ? SKILL.xpMachine : SKILL.xpHand,k===4?s.seasoningRound?.pid:k===5?s.bagRound?.pid||undefined:undefined);
  if (lift) { it.inside = true; it.g.visible = true; s.hung.push(it); }
  else if (bench) {
    if (s.ready) s.rdy.push(it); else s.ready = it;
    if (aimedSlicing(s)) layoutSlicerOutputs(s);
    else if (aimedPeeling(s)) layoutPeelerOutputs(s);
    else if (aimedSeasoning(s)) {
      startSeasonSlide(s, it, batchIndex, seasonOutputSpot(s, outCount(s) - 1));
      layoutSeasonOutputs(s);
    } else if (aimedBagging(s)) layoutBaggingOutputs(s);
    else placeOnBench(it, s, s.ready === it ? 0 : s.rdy.length);
  } // färdig, ligger på bänken tills spelaren tar den med Q
  else release(s, it);
  if (!auto && k === 1 && Math.random() < (sk('steadyhand') || 0)) extraItem(s, it); // Steady hand: mindre svinn
  if (!auto && k === 5 && sk('lessair') && (s.data.la = (s.data.la || 0) + 1) % sk('lessair') === 0) extraItem(s, it); // Less air
  s.busy = null; s.prog = 0; s.frying = false; s.t = 0; s.done++;
  if (auto) maybeBreak(s);
  // Räkna den verkliga potatisen när den lämnar fritösen, inte försäljning, pommes eller bonusportioner.
  if (k === 3 && itemProduct(it) === 'chips' && !it.extraPortion) {
    G.chipPotatoes++;
    if (auto && SHED_DEED.milestones.includes(G.chipPotatoes)) toast(`Milestone: ${G.chipPotatoes} potatoes turned into chips!`);
  }
  if (k === 5 && itemProduct(it) === 'chips' && G.intro?.firstBagMade === false) {
    G.intro.firstBagMade = true;
    save();
  }
  return true;
}

// ---------- marknaden (Next 16) ----------
// Registrera en försäljning: marknaden mättas (m = exportmarknad, annars hemmamarknaden).
function addSale(rid, n, m, f) {
  const key = marketKey(rid, m);
  G.market.sat[key] = { s: satOf(key) + n, t: G.time };
  G.market.stk[key] = { s: stockOf(key, demandOf(rid, m)) + n, t: G.time }; // köparnas lager säljs av över några dagar
  if (!m) { const t = G.market.today[rid] || (G.market.today[rid] = { n: 0, v: 0 }); t.n += n; t.v += n * f; }
  G.soldR = G.soldR || {}; G.soldR[rid] = (G.soldR[rid] || 0) + n;
}
function closeMarketDay(d) {
  const ids = new Set(ownedRecipes().map((r) => r.id).concat(Object.keys(G.market.today), Object.keys(PRODUCT_RECIPES).filter((id) => G.soldR && G.soldR[id])));
  for (const rid of ids) {
    const t = G.market.today[rid], h = G.market.hist[rid] || (G.market.hist[rid] = []);
    h.push({ d, n: t ? t.n : 0, f: +(t && t.n ? t.v / t.n : marketMult(rid)).toFixed(3) });
    while (h.length > MARKET.history) h.shift();
  }
  G.market.today = {};
}

// Pommes och vodka behåller sin egen automatiska distribution. Chips går aldrig via skåpbilen.
function dispatchOtherProducts(line) {
  let n = 0, value = 0;
  for (let i = line.crate.length - 1; i >= 0; i--) {
    const c = line.crate[i], r = PRODUCT_RECIPES[c.rid];
    if (!r) continue;
    const mult = marketMult(c.rid);
    value += c.p * (PRODUCTS[r.product].pay || 1) * mult * rawSellMult(r);
    addSale(c.rid, 1, null, mult); n++;
    line.crate.splice(i, 1);
    const [mesh] = line.pile.splice(i, 1); if (mesh) scene.remove(mesh);
  }
  if (!n) return false;
  line.pile.forEach((g, k) => placeInCrate(line, g, k));
  const pay = salePrice(value);
  earn(pay); G.sold += n;
  toast(`Distributor paid ${money(pay)} for ${n} items`);
  save();
  return true;
}

// ---------- kunder vid skjulet (Otto 2026-12-15) ----------
// Kvaliteten som styr kundflödet: påsarna på bordet, annars de senast sålda.
export function walkinPct(line) {
  const c = line.crate.filter((b) => !PRODUCT_RECIPES[b.rid]);
  if (c.length) return c.reduce((a, b) => a + (b.g || 10), 0) / c.length;
  return recentPct() || 30;
}
// Sekunder till nästa kund: färre sekunder med bättre kvalitet.
// Klockan i speltimmar (0–24). Dagen börjar 06:00, som klockan i HUD:en.
export const clockHour = () => (6 + ((G.time % DAY_LENGTH) / DAY_LENGTH) * 24) % 24;
// Hur stor del av dagflödet som kommer just nu: 1 på dagen, WALKIN.night på natten, linjärt däremellan.
export function walkinRush(h = clockHour()) {
  const W = WALKIN, n = W.night;
  if (h >= W.dayFrom && h < W.dayTo) return 1;
  if (h >= W.nightTo && h < W.dayFrom) return n + ((1 - n) * (h - W.nightTo)) / (W.dayFrom - W.nightTo); // morgon
  if (h >= W.dayTo && h < W.nightFrom) return 1 - ((1 - n) * (h - W.dayTo)) / (W.nightFrom - W.dayTo); // kväll
  return n;
}
export const walkinGap = (line) => WALKIN.every / (WALKIN.qLo + ((WALKIN.qHi - WALKIN.qLo) * walkinPct(line)) / 100) / (sk('regulars') || 1); // Regulars
// Kunderna kommer bara när bordet säljer påsar (inte "Keep for cartons") och ingen kartong håller på att packas.
export const walkinOpen = (line) => G.lines[line.i] && G.lines[line.i].crateMode !== 'pack';
export const walkinCanBuy = (line) => walkinOpen(line) && line.crate.length > 0;
// Otto 2026-12-16: kunden plockar en påse ur chipshyllan, den bästa först. Ger { c, m } (posten och påsens modell) eller null.
function walkinTake(line) {
  if (!walkinCanBuy(line)) return null;
  let i = 0;
  line.crate.forEach((c, k) => { if ((c.g || 10) > (line.crate[i].g || 10)) i = k; });
  const c = line.crate.splice(i, 1)[0], m = line.pile.splice(i, 1)[0];
  line.pile.forEach((g, k) => placeInCrate(line, g, k));
  return { c, m };
}
// Kunden gick utan att betala: påsarna ställs tillbaka i hyllan.
function walkinReturn(line, bags) {
  for (const b of bags) { line.crate.push(b.c); if (b.m) { scene.attach(b.m); line.pile.push(b.m); } }
  line.pile.forEach((g, k) => placeInCrate(line, g, k));
}
// Spelaren håller E vid kassaapparaten: kunden vid disken betalar för påsarna den har i händerna.
import { snapshotShopCustomers, applyShopCustomerSnapshot } from './customers.js';

const payer = (line) => (line.payer && line.payer.ready && !line.payer.paid ? line.payer : null);
export const payerBags = (line) => { const c = payer(line); return c ? c.bags.length : 0; };
export function payerSum(line) {
  const c = payer(line);
  if (!c) return 0;
  if (session.coopRole==='guest' && Number.isSafeInteger(c.coopQuote) && c.coopQuote>=0) return c.coopQuote;
  return salePrice(c.bags.reduce((a, { c: b }) => { const pr = PRODUCT_RECIPES[b.rid]; return a + b.p * WALKIN.pay * (pr ? PRODUCTS[pr.product].pay || 1 : 1) * marketMult(b.rid) * rawSellMult(recipeById(b.rid)); }, 0));
}
function ringUp(s, dt) {
  const line = s.line, c = payer(line);
  if (!c) { s.prog = 0; return; }
  P.stamp = P.stamp || 0.25;
  s.prog = Math.min(1, s.prog + (dt * workSpeed()) / WALKIN.ring);
  if (s.prog < 1) return;
  s.prog = 0;
  const pay = payerSum(line), n = c.bags.length, prior = G.shopBagsSold;
  const encounter=c.bags.some(({c:b})=>!PRODUCT_RECIPES[b.rid])?beginRumour(G,c,session.pid):null;
  for (const { c: b } of c.bags) {
    addSale(b.rid, 1, null, marketMult(b.rid));
    G.shopSales.recipes[b.rid] = (G.shopSales.recipes[b.rid] || 0) + 1;
    if (!PRODUCT_RECIPES[b.rid]) { G.qs.push(b.g); G.shopBagsSold++; }
  }
  G.shopSales.n += n; G.shopSales.cash += pay;
  while (G.qs.length > 30) G.qs.shift();
  c.paid = true;
  earn(pay); G.sold += n;
  if(encounter){G.rumour=encounter;c.rumourEncounter=true;}
  gainXp('sell', SKILL.xpHand);
  if (line.reg) {
    line.reg.t=0; line.reg.saleValue=pay;
    line.reg.saleId=(line.reg.saleId||0)+1;
    showSale(line,pay);
  } // kassalådan öppnas (shop.js)
  emit(...shopPoint(line, SHOP.counter.dx, 1.35, SHOP.counter.dz), pm.coin, 8, { s: 0.25, v: 1.2, vy: 3, g: 10, life: 0.8, size: 0.07 });
  toast(prior < WHOLESALE.shopBags && G.shopBagsSold >= WHOLESALE.shopBags
    ? 'New idea: Wholesale Orders! Start it on the office computer under Research → Selling.'
    : `Sold ${n} bag${n > 1 ? 's' : ''} over the counter: +${money(pay)}`);
  save();
}

// ---------- kartonger utan order (Otto 2026-12-15) ----------
const looseToday = () => (G.loose && G.loose.day === gameDay() ? G.loose.n : 0);
export const looseLeft = () => Math.max(0, LOOSE_CARTON.perDay - looseToday());
// Pris för en kartong utan order, med kartongernas snittkvalitet.
export function loosePrice(rid) {
  const r = recipeById(rid), c = G.cartons[rid];
  return salePrice(CARTON.size * bagPrice(0.9, recipeMult(r)) * LOOSE_CARTON.pay * marketMult(rid) * rawSellMult(r) * (0.8 + 0.2 * (c ? c.q : 0.9)) * gradePrice(cartonPct(rid)));
}

// Två kanaler får varsin verklig potatis vid samma cykelstart. En utgång som
// blockerar den bakre kanalen håller kvar potatisen med färdig tid (även vid sparning).
function takeCutChannel(s) {
  if (!s.inQ.length || s.inQ[0].armFlight) return null;
  const it = s.inQ.shift(); it.inside = true; it.g.visible = false;
  return it;
}
function finishCutChannels(s) {
  const elapsed = s.t;
  while (s.busy && works(s)) {
    if (!finish(s)) break;
    if (!s.more.length) break;
    s.busy = s.more.shift();
    s.t = elapsed;
  }
}

export function updateLine(line, dt) {
  const S = line.st;
  ensureShelf(line);
  if (line.shelves) line.shelves.forEach((g, k) => { g.visible = isAuto(S[k]); }); // IN- och OUT-bord finns bara vid maskiner
  for(const s0 of S.filter(s=>s.k===0)){
  if (works(s0)) { s0.t += dt; if (s0.t >= ptime(s0) && spawnPotato(line,false,s0)) { s0.t = 0; s0.done++; gainXp('wash', SKILL.xpMachine); maybeBreak(s0); } }}
  for (const s of S.filter(s=>s.k>=1&&s.k<6)) {
    const k=s.k;
    if (session.heldStation === s) continue;
    if(k===3 && fryTechAt(s))asFryOwner(s,()=>tickFryTechniques(s,dt));
    if (k === 2 && knifeBoard(s) && s.busy && s.prog > 0 && s.prog < 1) {
      s.slicePause = (s.slicePause || 0) + dt;
      if (s.slicePause > (sk('steadystart') || 0.6)) { s.prog = 0; s.slicePause = 0; }
    }
    if(k===3 && aimedFrying(s) && s.hung.length && !s.frying && !s.fryRedip)pourBasket(s);
    if (k === 3 && s.fryLiftWait) {
      if (!s.fryWorkHeld) s.fryLiftWait = false;
      s.fryWorkHeld = false;
    }
    if (k === 2 && isAuto(s)) {
      if (s.outSwapTray) {
        s.outSwapTray.visible=canSwapCutTray(s) && !hasBelt(line);
        if (s.cutSwapClock > 0) {
          s.cutSwapClock=Math.max(0,s.cutSwapClock-dt);
          s.outSwapTray.position.y=BELT_Y-.34+.37*(s.cutSwapClock/.38);
          layoutOut(s);
        }
      }
      cutTrayExchange(s);
      if (s.busy && works(s)) {
        s.t += dt;
        if (s.t >= ptime(s)) finishCutChannels(s);
      }
    } else if (s.busy && works(s)) {
      if (k === 4 && productOf(line.i) === 'chips' && !spiceOk(s) && !s.spiceWarned) { s.spiceWarned = true; toast(`The seasoning drum on line ${line.i + 1} is empty, so the chips come out unsalted. Refill it with E.`); }
      if (k === 4 && spiceOk(s)) s.spiceWarned = false;
      s.t += dt; if (s.t >= ptime(s)) finish(s);
    }
    else if (k === 3 && isTank(s)) { if (s.tankMsg && !s.data.tank) s.tankMsg = false; tankDone(s); }
    else if (s.busy && !isAuto(s) && s.frying) {
      // handfritering: korgen är nere så länge spelaren håller E, släpper man lyfts den
      if (s.held) {
        if(!s.fryCheck)s.t +=dt;
        for(const it of [s.busy,...s.more].slice(0,s.fryImmersed||Infinity))it.mat.color.copy(fryColor(s.t,fryIdealAt(s,it.r))).convertSRGBToLinear();
      } // Otto: alla korgar har samma tid
      else asFryOwner(s,()=>liftBasket(s));
    }
    if(k===4 && s.seasoningRound)tickSeasoningRound(s,dt);
    // Spara utanför asFryOwner så värdens egna händer inte skrivs som gästens.
    if(k===3 && s.fryDirty){s.fryDirty=false;save();}
    s.held = false;
  }
  // handarbete: IN-ytan matar bänken när den är ledig (Otto)
  for (const s of S.filter(s=>s.k>=1&&s.k<6)) {
    const k=s.k;
    if (session.heldStation === s) continue;
    if (isAuto(s) || hasBelt(line) || !s.pin || !s.pin.length) continue;
    let moved = false;
    while (s.pin.length && !s.hung.length && !s.pin[0].armFlight && (!s.busy || (s.prog === 0 && !s.seasoningRound && !s.bagRound && !s.frying && !(s.t > 0) && 1 + s.more.length < toolBatch(s)))) {
      const it = s.pin.shift();
      if (!s.busy) { s.busy = it; s.t = 0; s.prog = s.bagPrimed ? .2 : 0; s.bagPrimed = false; if (aimedPeeling(s)) resetPeeling(s); } else s.more.push(it);
      moved = true;
    }
    if (moved) layoutBench(s);
  }
  // stationer tar nästa vara från hyllan före sig
  for (const s of S.filter(s=>s.k>=1&&s.k<6)) {
    const k=s.k;
    if (session.heldStation === s) continue;
    if (!s.busy && s.k === 2 && isAuto(s) && works(s)) {
      s.busy = takeCutChannel(s);
      if (s.busy) {
        while (s.data.tier >= 3 && s.inQ.length && !s.inQ[0].armFlight && s.more.length + 1 < SLICER_MACHINE.channels) s.more.push(takeCutChannel(s));
        s.t = 0; s.prog = 0; layoutIn(s);
      }
    } else if (!s.data.repairJob && !s.busy && !s.ready && s.inQ.length && !s.inQ[0].armFlight && (!isAuto(s) || !s.broken)) {
      const it = s.inQ.shift(); layoutIn(s);
      it.inside = true; s.busy = it; s.t = 0; s.prog = 0;
      if (isAuto(s)) it.g.visible = false; else placeOnBench(it, s);
    }
  }
  // med band rullar varor från hyllan efter stationen ut på bandet när det finns plats
  if (hasBelt(line)) for (const s of S) if (s.out.length && spotFree(line, s.outX)) {
    const it = s.out.shift(); it.x = s.outX; placeOnBelt(it, line); line.items.push(it); layoutOut(s);
  }
  const s6 = S[6];
  const mode = G.lines[line.i].crateMode;
  if (works(s6)) { s6.t += dt; if (s6.t >= ptime(s6)) { s6.t = 0; if (line.crate.length && mode === 'shop' && productOf(line.i) !== 'chips' && dispatchOtherProducts(line)) { s6.done++; gainXp('sell', SKILL.xpMachine); maybeBreak(s6); } } }
  // kartongmaskinen packar automatiskt när tolv påsar av samma recept ligger i lådan
  if (G.lines[line.i].packer) { line.packT = (line.packT || 0) + dt; if (line.packT >= CARTON.packerTime) { line.packT = 0; if (mode === 'pack') packCarton(line); } }

  // bandet: varorna rör sig framåt, köar bakom varandra och väntar vid nästa station
  const items = line.items;
  items.sort((a, b) => b.x - a.x);
  let ahead = 1e9;
  for (const it of items) {
    if (it.inside) continue;
    let lim = ahead - ITEM_GAP;
    if (it.stage < 5) {
      const s = S[it.stage + 1], en = s.x - entryOffset(s.k);
      if (it.x <= en + 0.001) {
        lim = Math.min(lim, en);
        if (it.x >= en - 0.01 && s.k === 2 && isAuto(s)) {
          if (works(s) && s.inQ.length < machineInCap(s)) {
            it.inside = true; s.inQ.push(it); layoutIn(s); continue;
          }
        } else if (it.x >= en - 0.01 && !s.busy && (!isAuto(s) || !s.broken)) {
          it.inside = true; s.busy = it; s.t = 0; s.prog = 0;
          if (isAuto(s)) it.g.visible = false; else placeOnBench(it, s);
          continue;
        }
      }
    } else {
      lim = Math.min(lim, BELT_END);
      if (it.x >= BELT_END - 0.01 && addToCrate(line, it)) { it.done = true; continue; }
    }
    it.x = Math.min(it.x + BELT_SPEED * dt, Math.max(it.x, lim));
    it.g.position.x = it.x;
    ahead = it.x;
  }
  for (let i = items.length - 1; i >= 0; i--) if (items[i].done || items[i].inside) items.splice(i, 1);
}


const it_q = (s) => s.ready || s.busy;
function fryMsg(it, tt, ideal, z = FRY_ZONE) {
  const pct = it ? ` · ${itemPct(it)} %` : '';
  return (tt < ideal - z ? 'Pale and soggy…' : tt > ideal + z ? (tt > ideal + 2 ? 'Burnt!' : 'A bit too dark') : 'Perfectly golden!') + pct;
}
export const fryOutFull = (s) => outCount(s) >= outCap(s);
function putFryOut(s, it) {
  it.inside = false;
  if (s.ready) s.rdy.push(it); else s.ready = it;
}
// Otto: lyftet avslutar friteringen och ställer färdiga varor i kön. Töm
// i ordning när OUT har plats, oberoende av vem som står vid stationen.
// Kör endast i vår auktoritativa solo/värd-tick. Ingen ny kvalitet, olja eller XP.
function pourBasket(s) {
  const n = Math.min(s.hung.length, Math.max(0, outCap(s) - outCount(s)));
  if (!n) return false;
  s.hung.splice(0, n).forEach((it, i) => {
    const tilt=!!it.fryTiltPending;
    delete it.fryTiltPending;
    putFryOut(s, it);
    startFryDrain(s, it, i, fryingOutputSpot(s, outCount(s) - 1), tilt);
  });
  s.full = false;
  s.fryDirty = true;
  return true;
}
function liftBasket(s) {
  if(fryTechAt(s))return liftTechniqueBasket(s);
  const before = G.chipPotatoes;
  const tt = s.t, ideal = fryIdealAt(s, s.busy && s.busy.r), first = s.busy, rest = s.more || [];
  const z = fryZone(s), q = fryQuality(tt, ideal, z) * toolQ(s);
  finish(s, q); // går alltid, även när OUT är full
  s.full = false;
  // de andra korgarna kom upp samtidigt, med samma tid (Otto)
  s.more = [];
  for (const it of rest) { s.busy = it; s.t = tt; finish(s, q); }
  if (rest.length) wearTool(s, 1 + rest.length);
  const milestone = SHED_DEED.milestones.find(n => n > before && n <= G.chipPotatoes);
  toast(fryMsg(first, tt, ideal, z) + (rest.length ? ` (${1 + rest.length} baskets)` : '') +
    (milestone ? ` · Milestone: ${milestone} potatoes turned into chips!` : ''));
  if(aimedFrying(s)){pourBasket(s);s.fryDirty=true;}
  else if (milestone) save();
}

function liftTechniqueBasket(s) {
  const before=G.chipPotatoes, tt=s.t, tech=fryTechAt(s);
  const loaded=[s.busy,...s.more], cut=s.fryImmersed||loaded.length;
  const batch=loaded.slice(0,cut), waiting=loaded.slice(cut), z=fryZone(s);
  const drained=[];
  let restApplied=false;
  s.more=[];
  for(const it of batch){
    const ideal=fryIdealAt(s,it.r), effective=restedFryTime(tt,ideal,z,frySetting(s,'fry_pull_rest')), resting=effective!==tt, q0=it.q*toolQ(s);
    const tilt=frySetting(s,'fry_tilt_drain'),
      drainQ=tilt && Math.abs(effective-ideal)<=z ? 1.015 : 1;
    s.busy=it;s.t=effective;
    finish(s,fryQuality(effective,ideal,z)*toolQ(s)*drainQ); // går alltid, även när OUT är full
    if(tech && effective<ideal-z){
      it.fryResult={t:effective,ideal,base:q0,used:false};
    }
    if(tilt)it.fryTiltPending=true; // spelarens val vid lyftet, även om en annan spelare frigör OUT
    if(resting){it.fryRest=FRY_TECH.restSeconds;restApplied=true;}
    drained.push(it);
  }
  s.full=false;
  if(tech)s.data.fryCrumbs=Math.min(FRY_TECH.crumbsMax,fryCrumbs(s)+drained.length*(FRY_TECH.crumbLoad+(s.fryShaken?0:FRY_TECH.crumbUnshaken)));
  if(batch.length>1)wearTool(s,drained.length);
  s.busy=waiting.shift()||null;s.more=waiting;s.t=0;s.frying=false;
  s.fryImmersed=0;s.fryShaken=false;s.fryCheck=0;s.fryPeekUsed=false;releaseFryer(s);
  layoutBench(s);
  const first=drained[0], ideal=fryIdealAt(s,first.r);
  const milestone=SHED_DEED.milestones.find(n=>n>before&&n<=G.chipPotatoes);
  pourBasket(s);s.fryDirty=true;
  toast((restApplied?'Pull and Rest: the chips finish on the warm tray.':fryMsg(first,tt,ideal,z))
    +(drained.length>1?` (${drained.length} baskets)`:'')
    +(milestone?` · Milestone: ${milestone} potatoes turned into chips!`:''));
}

// Next 26: ligger det något kvar på linjen? (då går den inte att ställa om)
export const lineBusy = (line) => line.items.some((it) => it.stage >= 2) || line.st.some((st) => st.k >= 2 && (onBench(st) || st.inQ.length || machineOutCount(st) || (st.pin && st.pin.length) || st.data.tank));
// Kan stationen arbetas på för hand just nu?
export function canWork(s) {
  if(s.data.repairJob)return false;
  if (s.k === 6) return !!payer(s.line); // Otto 2026-12-16: kassaapparaten, även när skåpbilen finns
  if (isAuto(s)) return false;
  if (s.k === 0) return hasBelt(s.line) && canSpawn(s.line, false); // utan band tar man potatis ur säcken med Q
  return !!s.busy;
}

// ---------- handverktyg (Next 21) ----------
// Verktyget sparas i stationens data (s.data.tool = { w: slitage 0–1, n: extra frityrkorgar }).
// Det används bara utan maskin: när en maskin står där ligger verktyget kvar i lagret.
// Next 26: fritösen på en vodkalinje är ett jäskar. Man fyller det och förseglar med E,
// sedan jäser moset i några speldagar (sparas i s.data.tank så att det klarar omladdning).
export const isTank = (s) => !!s && s.k === 3 && !isAuto(s) && productOf(s.line.i) === 'vodka';
export const tankLeft = (s) => (s.data.tank ? Math.max(0, s.data.tank.at + fermentTime() * DAY_LENGTH - G.time) : 0);
function sealTank(s) {
  if (s.data.tank) { if (!s.tankMsg) { s.tankMsg = true; toast('The tank is already fermenting. Wait until it is done.'); } return; }
  if (!s.busy) return;
  const all = [s.busy, ...s.more];
  s.data.tank = { q: all.map((it) => it.q), at: G.time };
  for (const it of all) scene.remove(it.g);
  s.busy = null; s.more = []; s.prog = 0; s.t = 0;
  toast(`Sealed the tank: ${all.length} buckets of mash ferment for ${fermentTime()} days`); save();
}
function tankDone(s) {
  if (!s.data.tank || tankLeft(s) > 0) return;
  const qs = s.data.tank.q; s.data.tank = null;
  for (const q of qs) {
    const it = { g: new THREE.Group(), x: s.x, inside: false, q, fl: UNSALTED, r: PRODUCT_RECIPES.vodka, ok: true, bad: false };
    scene.add(it.g); setStage(it, 3); gainXp(stationSkill(s), SKILL.xpHand);
    if (s.ready) s.rdy.push(it); else s.ready = it;
  }
  s.done += qs.length; layoutBench(s);
  toast(`The fermenting tank on line ${s.line.i + 1} is done: ${qs.length} buckets of fermented mash`); save();
}
export const toolOf = (s) => (s && s.k !== undefined && s.data && s.data.tool && !isAuto(s) && TOOLS[s.d.id] ? s.data.tool : null);
// Verktygets egenskaper på dess nivå (lv 0 = grundverktyget, sedan TOOLS[id].up).
export const toolDef = (s) => { const T = TOOLS[s.d.id], t = s.data && s.data.tool, lv = (t && t.lv) || 0; return T && lv && T.up ? Object.assign({}, T, T.up[lv - 1]) : T; };
export const nextTool = (s) => { const T = TOOLS[s.d.id], t = s.data && s.data.tool; if (!T) return null; if (!t) return T; return (T.up || [])[(t.lv || 0)] || null; };
export const crankTool = (s) => !!toolOf(s) && s.d.id !== 'in' && s.d.id !== 'fry' && !aimedSeasoning(s);
export const fryTool = (s) => !!toolOf(s) && s.d.id === 'fry';
export const toolBatch = (s) => (isTank(s) ? PRODUCTS.vodka.tank : (crankTool(s) || fryTool(s) || (aimedSeasoning(s) && toolOf(s))) && !hasBelt(s.line) ? toolDef(s).batch : 1);
export const toolSpeed = (s) => 1 - (toolOf(s) ? toolOf(s).w : 0) * (1 - CRANK.wornSpeed);
export const toolQ = (s) => (toolOf(s) ? (toolDef(s).q || 1) * (1 - toolOf(s).w * (1 - CRANK.wornQ)) : 1);
export const toolFixCost = (s) => price(Math.max(2, Math.round(toolDef(s).price * CRANK.fix)));
const starterTime = (s) => starterToolActive(s) ? STARTER_TOOLS[s.d.id]?.time ?? 1 : 1;
export const starterToolPending = (s) => G.orders.find((o) => o.kind === 'starterTool' && o.line === s.line.i && o.k === s.k);
export const toolPending = (s) => G.orders.find((o) => o.kind === 'tool' && o.line === s.line.i && o.k === s.k);
const onBench = (st) => (st.insp ? st.insp.length : 0) + (st.cur ? 1 : 0) + (st.washAside ? 1 : 0) + (st.washPartner ? 1 : 0) + (st.back ? st.back.length : 0) + (st.busy ? 1 : 0) + (st.ready ? 1 : 0) + (st.more ? st.more.length : 0) + (st.rdy ? st.rdy.length : 0) + (st.hung ? st.hung.length : 0) + (st.bk ? st.bk.filter((b) => b.it).length : 0);
// Varorna i produktionen vid flytt till en ny lokal: färdiga påsar följer med (i handen eller till golvet vid
// ingången) och allt annat blir potatis igen. Set: en vara kan ligga både på bandet och i en maskin.
function goodsForMove() {
  const rest = new Set(loose);
  for (const l of lines) if (l) {
    for (const it of l.items) rest.add(it);
    for (const st of l.st) for (const it of [...stationItems(st), ...(st.bk || []).flatMap((b) => b.it || [])]) rest.add(it);
  }
  for (const it of session.carry) rest.delete(it);
  const all = [...session.carry, ...rest], bag = (it) => it.stage === 5;
  return {
    carry: session.carry.filter(bag).map(itemRec),
    floor: [...rest].filter(bag).map((it) => ({ ...itemRec(it), x: 0, z: 0 })), // restoreWorld ställer dem vid ingången
    back: all.filter((it) => !bag(it)).length,
  };
}
function wearTool(s, n) {
  const t = toolOf(s);
  if (!t || !n) return;
  const was = t.w;
  t.w = Math.min(1, t.w + TOOLS[s.d.id].wear * n * (sk('knifecare') || 1)*(s.data.repairTuned?.tool ? .72 : 1)); // Knife care
  if (was < 0.8 && t.w >= 0.8) toast(`The ${toolDef(s).n.toLowerCase()} on line ${s.line.i + 1} is worn and slow. Open station info to service or replace worn parts.`);
}
// Taktmätaren: strecket pendlar fram och tillbaka (0–1). pass = vilken väg det är på, så att man bara får en träff per väg.
export const rhythmZone = (s) => (leverSlicer(s) && sk('steadypull')) || Math.min(.95, CRANK.zone + (aimedPeeling(s) && crankTool(s) && sk('peelsteadycrank') ? PEEL.crankZone : 0));
export const crankZone = rhythmZone;
export function rhythmPos(s, now) {
  const ph = (now + s.k * 0.37) / CRANK.sweep, u = ph % 1;
  return { x: Math.floor(ph) % 2 ? 1 - u : u, pass: Math.floor(ph) };
}
// Träffsäkerhet för ett tryck: 1 mitt i, 0 i kanten. hit = inom det gröna fältet.
export function rhythmHit(x, zone = CRANK.zone) {
  const d = Math.abs(x - 0.5);
  return { acc: Math.max(0, 1 - d / 0.5), hit: d <= zone / 2 };
}
// Varans egen kvalitet i procent (0–100), det som visas när man håller den. Samma skala som processdelen i Next 19.
export const itemPct = (it) => Math.round(100 * Math.max(0, Math.min(1, (it.q - QUALITY.procLo) / (QUALITY.procHi - QUALITY.procLo))));
export function fryBaskets(s) {
  const n = 1 + (fryTool(s) ? toolOf(s).n || 0 : 0);
  s.bk = s.bk || [];
  while (s.bk.length < n) s.bk.push({ it: null, t: 0, down: false });
  return s.bk.slice(0, n);
}
function layoutSlicerOutputs(s) {
  if (!s.ready) return;
  [s.ready, ...s.rdy].forEach((it, i) => {
    const p = traySpot(s, 'out', i);
    if (it.sliceFall) { it.sliceFall.to = p; return; }
    if (it.boardSweep) { it.boardSweep.to = p; return; }
    it.g.visible = true;
    it.g.rotation.set(0, stationYaw(s), 0);
    it.g.position.set(...p);
  });
}
const peelerOutputSpot = (s, i) => surfLv(s, 'out') ? surfSpot(s, 1, i) : peelerCatch(s, i);
// När band eller maskin installeras avslutas bara den visuella rörelsen; varorna finns kvar.
function settlePeelerRolls(s) {
  if (!aimedPeeling(s) || !s.ready) return;
  for (const it of [s.ready, ...s.rdy]) if (it.peelRoll) {
    it.g.position.set(...it.peelRoll.to);
    it.g.visible = true;
    delete it.peelRoll;
  }
}
function layoutPeelerOutputs(s) {
  if (!s.ready) return;
  [s.ready, ...s.rdy].forEach((it, i) => {
    const p = peelerOutputSpot(s, i);
    if (it.peelRoll) { it.peelRoll.to = p; return; }
    it.g.visible = true;
    it.g.rotation.set(0, stationYaw(s), 0);
    it.g.position.set(...p);
  });
}
const seasonOutputSpot = (s, i) => surfLv(s, 'out') ? surfSpot(s, 1, i) : seasonOutSpot(s, i);
function settleSeasonSlides(s) {
  if (!aimedSeasoning(s) || !s.ready) return;
  for (const it of [s.ready, ...s.rdy]) if (it.seasonSlide) {
    it.g.position.set(...it.seasonSlide.to); resetChips(it); delete it.seasonSlide;
  }
}
function layoutSeasonOutputs(s) {
  if (!s.ready) return;
  [s.ready, ...s.rdy].forEach((it, i) => {
    const p = seasonOutputSpot(s, i);
    if (it.seasonSlide) { it.seasonSlide.to = p; return; }
    it.g.visible = true; it.g.position.set(...p); it.g.rotation.set(0, stationYaw(s), 0);
  });
}
function layoutBaggingOutputs(s) {
  if (!s.ready) return;
  [s.ready, ...s.rdy].forEach((it, i) => {
    const p = traySpot(s, 'out', i);
    it.g.visible = true;
    it.g.rotation.set(0, stationYaw(s), 0);
    it.g.position.set(...p);
  });
}
function layoutBench(s) {
  if (s.busy) [s.busy, ...s.more].forEach((it, i) => placeOnBench(it, s, i));
  // de färdiga: på bänken utan OUT-yta, annars på plåten till höger (Otto)
  if (aimedSlicing(s) && !isAuto(s)) layoutSlicerOutputs(s);
  else if (aimedPeeling(s)) layoutPeelerOutputs(s);
  else if (aimedSeasoning(s)) layoutSeasonOutputs(s);
  else if (aimedFrying(s)) layoutFryingOutputs(s);
  else if (aimedBagging(s)) layoutBaggingOutputs(s);
  else if (s.ready) [s.ready, ...s.rdy].forEach((it, i) => { if (!surfLv(s, 'out')) placeOnBench(it, s, i); else { const p = surfSpot(s, 1, i); it.g.visible = true; it.g.rotation.set(0, i * 1.1, 0); it.g.position.set(p[0], p[1], p[2]); } });
  layoutPin(s);
}
// Ett tryck på E vid ett vevat verktyg. now = sekunder (lokal klocka).
function crank(s, now) {
  if (!crankTool(s) || !canWork(s) || s.peelRescue) return;
  if (s.k === 2 && s.prog >= 1) { finishBatch(s); return; } // full OUT: släpp färdigt utan nya poäng, träffar eller slitage
  const slicer = leverSlicer(s), { x, pass } = rhythmPos(s, now), { acc, hit } = rhythmHit(x, rhythmZone(s));
  if (s.rhy && s.rhy.pass === pass && (s.rhy.hit || s.rhy.recovered)) return;
  if (slicer && now < (s.leverReady || 0)) return;
  if (slicer) {
    const quick = hit && sk('quickreset');
    s.leverReady = now + (quick || 0.50);
    s.leverDown = quick ? 0.11 : 0.22;
    s.leverReturn = quick ? 23 : 12;
    if (s.nextSliceBoost && !s.prog && !s.accN && !s.busy.sliceBoost) {
      for (const it of [s.busy, ...s.more]) it.sliceBoost = s.nextSliceBoost;
      s.nextSliceBoost = 0;
    }
    if (!hit && sk('recoverypull') && !s.busy.sliceRecovered) {
      s.busy.sliceRecovered = true;
      s.rhy = { pass, recovered: true };
      s.cr = (s.cr || 0) + 1; s.crT = now;
      toast('Recovery Pull: try again on the next swing');
      save();
      return;
    }
    if (sk('batchrhythm')) {
      s.sliceBeat = hit && acc >= 0.72 ? (s.sliceBeat || 0) + 1 : 0;
      if (s.sliceBeat >= 3) {
        s.sliceBeat = 0;
        s.nextSliceBoost = sk('batchrhythm');
        toast('Batch Rhythm: the next batch gets a quality boost');
      }
    }
  }
  s.lastCrank = now;
  const eff = hit ? 1 : CRANK.slow;
  s.rhy = { eff, hit, pass, early: x < 0.5 };
  s.acc = (s.acc || 0) + acc; s.accN = (s.accN || 0) + 1;
  s.cr = (s.cr || 0) + 1; s.crT = now; s.wt = 0.45;
  const n = 1 + s.more.length, T = toolDef(s);
  const dur = (s.d.hold * stepTime(s.k, busyR(s)) * T.time * n) / (workSpeed() * skillSpeed(stationSkill(s)) * toolSpeed(s) * gripSpeed(s));
  s.prog = Math.min(1, s.prog + (eff * CRANK.sweep) / dur);
  if (s.prog >= 1) {
    if (aimedPeeling(s)) { finishPeelerBatch(s); save(); }
    else finishBatch(s);
  }
}
function finishPeelerBatch(s) {
  const count = 1 + s.more.length, mean = s.accN ? s.acc / s.accN : 1;
  if (!s.full && sk('peelrescue') && count > 1 && mean < PEEL.rescueAccuracy && outCap(s) - outCount(s) >= count) {
    // De färdiga går till OUT. Den sista stannar kvar i trumman för ett eget omtag.
    const last = s.more.pop(), multiplier = toolQ(s) * (CRANK.missQ + (CRANK.hitQ - CRANK.missQ) * .9);
    finishBatch(s);
    s.busy = last; s.prog = 1; s.peelRescue = true; s.peelRescueQuality = multiplier;
    layoutBench(s); toast('Batch Rescue: the last potato needs a finishing turn.');
    return;
  }
  finishBatch(s);
}
function finishBatch(s, held = false) {
  const mean = s.accN ? s.acc / s.accN : 0.5; // hur bra takten var över satsen
  const slicing = s.k === 2;
  const all = [s.busy, ...s.more], qm = (slicing && s.sliceBatchQ) || toolQ(s) * (held ? 1 : CRANK.missQ + (CRANK.hitQ - CRANK.missQ) * mean), left = [];
  s.more = []; s.acc = 0; s.accN = 0;
  for (const [i, it] of all.entries()) {
    if (left.length) { left.push(it); continue; }
    const q0 = it.q;
    s.busy = it; it.q *= qm * (it.sliceBoost || 1);
    if (!finish(s, undefined, i)) { it.q = q0; left.push(it); }
    else if (aimedSlicing(s)) {
      delete it.sliceBoost; delete it.sliceRecovered;
      it.sliceFall = { t: 0, delay:(all.length-1-i)*.13, pan:leverPan(s,i) };
      it.g.visible = false;
    } else if (aimedPeeling(s)) {
      const out = [s.ready, ...s.rdy];
      const j = out.indexOf(it);
      startPeelerRoll(s, it, i, peelerOutputSpot(s, j));
      // Steady hand kan lägga en extra färdig potatis direkt efter den ordinarie.
      for (let k = j + 1; k < out.length; k++) startPeelerRoll(s, out[k], i + (k - j) * 0.5, peelerOutputSpot(s, k));
    }
  }
  if (slicing) s.sliceBatchQ = left.length ? qm : 0;
  wearTool(s, all.length - left.length);
  if (left.length) { s.busy = left.shift(); s.more = left; s.prog = 1; if (!s.full) { s.full = true; toast('No room after the station, carry the finished ones away'); } }
  else s.full = false;
  layoutBench(s);
}
// ---------- Washing & Inspection ----------
export const washActorFree=(s,pid=session.pid)=>!aimedChecking(s)||!s.washPid||s.washPid===pid||performance.now()>=s.washUntil;
const claimWash=(s)=>{s.washPid=session.pid;s.washUntil=performance.now()+800;};
const batchWashTool=(s)=>!s.data.tier&&(toolOf(s)?.lv??0)>=1;
const washedPartner=(s)=>s.back.findIndex(it=>it.wash?.clumps===0&&!it.wash.checked&&!it.armFlight);
// Kvaliteten potatisen får när den lämnar vågen, och samma värde i procent som visas överallt annars.
const washedQ=(s,it)=>it.q*INSPECT.bonus*toolQ(s)*(sk('sharpeye')||1)*washQuality(it.wash);
export const washPct=(s,it)=>itemPct({q:washedQ(s,it)});
const washReady=(s)=>!s.washPartner||s.washPartner.wash.checked;
export function washNext(s,key) {
  if (!aimedChecking(s) || !washActorFree(s)) return;
  if (!s.cur) return key==='2'&&s.washAside ? 'recall' : undefined;
  const w=s.cur.wash; if(!w)return;
  const phase=washPhase(w);
  if (phase==='check') {
    if(!washReady(s))return;
    // Otto 2026-12-28: man väljer själv för varje potatis, med procenten på vågen som hjälp.
    if(key==='1'&&s.insp.length<outCap(s))return 'accept';
    if(key==='2'&&!s.cur.firstWash)return 'reject';
    if(key==='e'&&sk('wash_recheck')&&!w.second&&!s.washAside&&(s.cur.bad||soil(w)>.01))return 'defer';
  } else if (phase==='brush') {
    if(key==='1'&&sk('wash_turn')&&w.clumps<1&&!w.side)return 'turn';
    if(key==='2'&&sk('wash_spot')&&w.clumps<1)return 'spot';
  } else {
    if(key==='1'&&sk('wash_angle')&&!w.angle)return 'angle';
    if(key==='2'&&sk('wash_batch')&&batchWashTool(s)&&!s.washPartner&&washedPartner(s)>=0)return 'batch';
  }
}
export function washingHint(s) {
  if(!washActorFree(s))return 'Another player is working here.';
  const tags={turn:'turn while brushing',spot:'spot-brush',angle:'rinse underside',batch:'batch rinse',accept:'accept',reject:'throw away',defer:'set aside for a second look',recall:'recheck the potato set aside'};
  const cur=s.cur, w=cur?.wash, p=washPhase(w);
  const keys=['1','2','e'].map(key=>{
    const a=washNext(s,key);
    return a ? ` · <b>${key.toUpperCase()}</b> ${tags[a]}`:'';
  }).join('');
  const score=pct=>`<span style="color:${pctColor(pct)};font-weight:800">${pct} %</span>`;
  if(!cur)return (s.back.length ? '<b>Hold E</b> brush the next potato':'<b>Q</b> load an unchecked potato')+keys;
  const cue=s.washPartner&&!s.washPartner.wash.checked&&p==='check'?'<b>Hold E</b> finish rinsing the second potato' : p!=='check' ? (p==='brush'?'<b>Hold E</b> brush off the clumps':'<b>Hold E</b> rinse off loose dirt')
    : score(washPct(s,cur))+' quality'
      +(sk('wash_tell')?(cur.bad?' · damaged':' · no damage')+(soil(w)>.015?', dirt remains':', clean'):'')
      +(s.insp.length>=outCap(s)?' · OUT is full, collect the potatoes there first':'');
  return cue+keys+(s.washPartner?' · 2 in trough':'');
}
export function layoutInsp(s) {
  s.insp.forEach((it, i) => {
    it.g.visible = true; it.g.rotation.set(0, stationYaw(s), 0);
    it.g.position.set(...traySpot(s, 'out', i));
  });
}
function layoutWashExtras(s) {
  for (const [it,x,y,z] of [[s.washAside,.39,1.055,.85],[s.washPartner,...INSPECTION_PAIR[1]]]) if(it){
    it.g.visible=true; it.g.rotation.set(0,stationYaw(s),0);
    it.g.position.set(...stationPoint(s,x,y,z));
  }
}
function startInspection(s, it) {
  it.wash ||= startWash();
  it.inside = true; it.w = it.w || Math.round(140 + Math.random() * 160);
  it.g.visible = true; it.g.rotation.set(0, stationYaw(s), 0);
  it.g.position.set(...stationPoint(s, CHECK_SCALE.x, CHECK_SCALE.y, CHECK_SCALE.z));
  s.cur = it; s.prog = 0;
}
function decideWash(s, accept) {
  const it=s.cur;
  if (!it || (accept && s.insp.length>=outCap(s)) || (!accept && it.firstWash)) return false;
  s.cur=null; s.prog=0; s.done++;
  gainXp('wash',SKILL.xpHand); G.checked=(G.checked||0)+1;
  if (!accept) {
    G.stock.rejects=(G.stock.rejects||0)+1;
    s.toss.push({it,t:0});
    toast(`Threw away a potato · ${washPct(s,it)} %`);
  } else {
    it.q = washedQ(s,it);
    it.ok=true;
    if(toolOf(s))wearTool(s,1);
    s.insp.push(it); layoutInsp(s);
  }
  if(s.washPartner){const next=s.washPartner;s.washPartner=null;startInspection(s,next);}
  s.washPid=null; save(); return true;
}
function washTechnique(s,name) {
  const key=['turn','angle','accept'].includes(name)?'1':name==='defer'?'e':'2';
  if(washNext(s,key)!==name)return false;
  const it=s.cur, w=it?.wash; claimWash(s);
  if(name==='accept'||name==='reject')return decideWash(s,name==='accept');
  if(name==='turn')w.side=1;
  if(name==='spot')brush(w,Math.min(.26,w.clumps),true);
  if(name==='angle'){w.angle=true;if(s.washPartner)s.washPartner.wash.angle=true;}
  if(name==='batch'){
    [s.washPartner]=s.back.splice(washedPartner(s),1);
    if(w.angle)s.washPartner.wash.angle=true;
    layoutBack(s);
  }
  if(name==='defer'){
    s.washAside=it; s.cur=null; s.prog=0;
    if(s.washPartner){startInspection(s,s.washPartner);s.washPartner=null;}
    s.washPid=null;
  }
  if(name==='recall'){
    const next=s.washAside; s.washAside=null;
    next.wash.second=true; next.wash.checked=false;
    // The fresh look includes a final angled rinse to expose the suspect mark.
    next.wash.angle=true; startInspection(s,next);
  }
  layoutWashExtras(s);save();return true;
}
function inspect(s, dt) {
  if(!washActorFree(s))return;
  if (!s.cur) {
    if (s.back[0]?.armFlight) return;
    if (!s.back.length) return;
    startInspection(s,s.back.shift());layoutBack(s);
  }
  const w=s.cur.wash ||= startWash(), phase=washPhase(w);
  if(phase==='check' && washReady(s))return;
  claimWash(s);s.wt=.12;
  const equipment = washEquipment(manualStationLevel(s), STARTER_TOOLS.in.time, WASH_RINSE_RATE);
  const step = dt * workSpeed() * skillSpeed('wash') * (sk('doublebasket') || 1) / (INSPECT.hold * equipment.time);
  if(phase==='brush')brush(w,step*.86);
  else {
    if(!w.checked)rinse(w,step*.95*equipment.rinse,!!sk('wash_angle')||w.second);
    if(s.washPartner&&!s.washPartner.wash.checked)rinse(s.washPartner.wash,step*.95*equipment.rinse,!!sk('wash_angle'));
  }
  s.prog = w.checked ? 1 : phase==='brush'? .5*(1-w.clumps) : .5+.5*(1-Math.min(1,w.loose+.6*(w.angle?w.underside:0)));
  if(w.checked && phase!=='check')save();
}

// Handarbete: anropas varje bildruta medan spelaren håller in E vid stationen.
function resetPeeling(s) {
  s.peelMask = 0; s.peelPatch = 0; s.peelPart = 0; s.peelGrip = 0; s.peelTurn = 0; s.peelFine = false;
  s.peelAwait = false; s.peelSideReached = false; s.peelBreak = 0; s.peelRescue = false; s.peelRescueQuality = undefined;
}
function peelTechnique(s, step) {
  if (!aimedPeeling(s) || !s.busy || outCount(s) >= outCap(s)) return;
  if (crankTool(s)) {
    if (step < 0) return;
    if (s.peelRescue) {
      const it = s.busy, multiplier = s.peelRescueQuality ?? 1;
      it.q *= multiplier;
      if (!finish(s)) { it.q /= multiplier; return; }
      wearTool(s, 1);
      const i = [s.ready, ...s.rdy].indexOf(it);
      startPeelerRoll(s, it, 0, peelerOutputSpot(s, i));
      resetPeeling(s); save();
    } else if (sk('peelshortcycle') && s.rhy?.hit && s.prog >= PEEL.shortCycle && s.prog < 1) {
      s.prog = 1; finishPeelerBatch(s); save();
    }
    return;
  }
  if (s.peelMask) {
    if (step < 0) {
      s.peelPatch = peelPatch(s.peelMask, s.peelPatch, 1);
      s.peelTurn = (s.peelTurn || 0) + 1; s.peelPart = 0; s.peelFine = false;
    } else if (sk('peelspot')) {
      s.peelFine = !s.peelFine; s.peelPart = 0;
    }
  } else if (step < 0 && sk('peelquickturn')) {
    s.peelTurn = (s.peelTurn || 0) + 1;
    // Regrip låter samma drag fortsätta när man vänder mitt i arbetet.
    if (!sk('peelregrip')) s.peelBreak = .14;
    if (s.prog >= .25 && !s.peelSideReached) {
      s.peelSideReached = true;
      s.prog = Math.min(PEEL.bulk - .005, s.prog + .09);
    }
  } else if (step > 0 && sk('peelspiral')) {
    s.peelGrip = ((s.peelGrip || 0) + 1) % (sk('peelreverse') ? 3 : 2);
  }
}
export function peelingHint(s) {
  if (!s.busy) return '';
  if (crankTool(s)) {
    if (s.peelRescue) return '<b>2</b> finish the last potato';
    if (sk('peelshortcycle') && s.rhy?.hit && s.prog >= PEEL.shortCycle && s.prog < 1) return ' · <b>2</b> Short Cycle';
    return '';
  }
  if (!s.peelMask) {
    const turn = sk('peelquickturn') ? ' · <b>1</b> turn' : '';
    const grip = sk('peelspiral') ? ' · <b>2</b> stroke: ' + PEEL_GRIPS[s.peelGrip || 0] : '';
    return turn + grip;
  }
  const i = s.peelPatch || 0, n = [0,1,2].filter(j => s.peelMask & 1 << j).length;
  const detail = i === 1 && sk('peeleyes') ? 'Eye Scoop' : i !== 1 && sk('peelbruise') && s.busy.shape % 2 === i / 2 ? 'Bruise Cut' : 'Spot Trim';
  if (s.peelAwait) return 'Skin remains · release and <b>hold E</b> again to clean it';
  return '<b>Hold E</b> clean ' + PEEL_PATCHES[i] + ' (' + n + ' left)' +
    (n > 1 ? ' · <b>1</b> turn' : '') + (sk('peelspot') ? ' · <b>2</b> ' + detail + (s.peelFine ? ' on' : '') : '');
}
function workHandPeeler(s, dt) {
  if (outCount(s) >= outCap(s)) {
    if (!s.full) toast('The OUT tray is full. Take the finished potatoes with Q.');
    s.full = true; return;
  }
  s.full = false;
  const speed = workSpeed() * skillSpeed('peel');
  const dur = s.d.hold * stepTime(s.k, busyR(s)) * starterTime(s);
  if (s.peelBreak > 0) { s.peelBreak -= dt; return; }
  if (!s.peelMask) {
    const direction = s.peelGrip || 0;
    const rate = direction === 1 ? PEEL.spiralRate : direction === 2 && s.prog >= PEEL.bulk / 2 ? PEEL.reverseRate : 1;
    s.prog = Math.min(PEEL.bulk, s.prog + dt * speed * rate / dur);
    if (s.prog < PEEL.bulk) return;
    s.peelMask = PEEL.allPatches; s.peelPatch = Math.abs(s.peelTurn || 0) % 3; s.peelPart = 0; s.peelAwait = true;
    save(); return;
  }
  if (s.peelAwait) return;
  const i = peelPatch(s.peelMask, s.peelPatch);
  s.peelPatch = i;
  const fine = s.peelFine && sk('peelspot');
  const eye = fine && i === 1 && sk('peeleyes');
  const bruise = fine && i !== 1 && sk('peelbruise') && s.busy.shape % 2 === i / 2;
  const mod = eye ? PEEL.eyeTime : bruise ? PEEL.bruiseTime : fine ? PEEL.spotTime : i !== 1 && sk('peeltip') ? PEEL.tipTime : 1;
  s.peelPart = (s.peelPart || 0) + dt * speed / (PEEL.cleanupSeconds * mod * starterTime(s));
  if (s.peelPart < 1) return;
  if (bruise && s.busy.w) s.busy.w = Math.round(s.busy.w * PEEL.bruiseYield);
  s.peelMask &= ~(1 << i); // endast den valda skalbiten försvinner
  s.prog = PEEL.bulk + .2 * (3 - [0,1,2].filter(j => s.peelMask & 1 << j).length) / 3;
  s.peelPart = 0; s.peelPatch = peelPatch(s.peelMask, i);
  if (!s.peelMask && finish(s)) resetPeeling(s);
  save();
}
function work(s, dt) {
  if(s.data.repairJob)return;
  if (!fryManualActorFree(s))return;
  if (s.k === 0 && manualStation(s)) { inspect(s, dt); return; } // kontrollbordet
  if (isTank(s)) { sealTank(s); return; } // Next 26: försegla jäskaret
  if (s.k === 6) { ringUp(s, dt); return; } // kassaapparaten vid säljdisken
  if (s.k === 3 && s.fryLiftWait) { s.fryWorkHeld = true; return; }
  if (s.k === 3 && s.hung.length) { // lyfta färdiga chips väntar på plats på OUT; nästa sats får inte sänkas
    if (!s.full) toast('The raised basket will empty when OUT has room.');
    s.full = true; return;
  }
  if (!canWork(s)) { if (!aimedSeasoning(s)) service(s, dt); return; }
  if (aimedSeasoning(s)) {
    if(timedSeasoning(s))return; // Minispelet startar endast vid en ny tryckkant.
    const n = 1 + s.more.length;
    // En hel sats ska få samma smak, även om Spice saver skulle räcka längre.
    if (tubOf(s).n < n || outCap(s) - outCount(s) < n) return;
    const t = toolOf(s), dur = s.d.hold * stepTime(s.k, busyR(s)) * (t ? toolDef(s).time * n / toolSpeed(s) : 1);
    P.stamp = P.stamp || 0.25;
    s.wt = 0.12;
    s.prog = Math.min(1, s.prog + dt * workSpeed() * skillSpeed('season') / dur);
    if (s.prog >= 1) { finishBatch(s, true); save(); }
    return;
  }
  if (s.bagRound && aimedBagging(s)) { workBagRound(s, dt); return; }
  if (crankTool(s)) return; // handverktyg: man trycker E i takt (crank), att hålla in gör inget // fylla på krydda eller sköta oljan
  P.stamp = P.stamp || 0.25;
  const [bx, , bz] = stationPoint(s, 0, 0, 1.05);
  if (s.k === 3) {
    if (s.fryRedip || s.fryFilter) return;
    if (!s.frying) { claimFryer(s);s.frying = true; s.t = 0; s.fryImmersed=frySetting(s,'fry_split_load')?Math.ceil((1+s.more.length)/2):1+s.more.length; emit(bx, 1.4, bz, pm.steam, 4, { s: 0.2, v: 0.3, vy: 1, life: 1.2, size: 0.15, grow: 2 }); }
    s.held = true;
    return;
  }
  if (aimedPeeling(s)) { s.wt = .12; workHandPeeler(s, dt); return; }
  if (knifeBoard(s)) s.slicePause = 0;
  s.prog = Math.min(1, s.prog + (dt * workSpeed() * skillSpeed(stationSkill(s)) * gripSpeed(s)) / (s.d.hold * stepTime(s.k, busyR(s)) * starterTime(s)));
  s.wt = 0.12; // verktyget på bänken rör sig så länge E hålls in (benchfx.js)
  if (s.prog < 1) return;
  if (s.k === 0) { spawnPotato(s.line, false); s.done++; s.prog = 0; gainXp('wash', SKILL.xpHand); return; }
  const cut = s.busy;
  const sweep = knifeBoard(s) && sk('boardsweep');
  if (finish(s)) {
    s.full = false;
    if (sweep) {
      cut.boardSweep = { t: 0, from: benchSpot(s), to: traySpot(s, 'out', outCount(s) - 1) };
      cut.g.position.set(...cut.boardSweep.from);
      if (!s.pin.length && outCount(s) < outCap(s)) {
        const next = takeFor(s);
        if (next) { stageAimedInput(s, next); loadAimedSlot(s, next); layoutBench(s); }
      }
    }
  }
  else if (!s.full) { s.full = true; toast(hasBelt(s.line) ? 'No room after the station, carry the finished ones away' : 'The OUT side is full. Take the finished ones with Q, or buy a bigger OUT table.'); }
}

// Alla ändringar av spelstatus går hit. I multiplayer skickas samma handlingar till servern.
// Under de nya startuppdragen får spelaren inte köpa något som förbrukar
// potatisbudgeten eller pengarna man sparar till korgen.
// Handverktyg låses upp genom fabrikens forskning, inte genom ett extra kontantköp i Skills.
export function machineSpaceBlock(k, tier) {
  if (!PLACE.folded || (PLACE.opening && k === 2 && tier === 1)) return '';
  return k === 2 && tier === 1 ? 'Extend the shed to fit a used slicer.' : 'Requires a Workshop.';
}
export function extensionBlock() {
  if (G.premises !== SHED_EXPANSION.from) return '';
  return hasResearch(SHED_EXPANSION.research) ? '' : 'Complete Shed extension under Research → Premises first.';
}
export function starterShopStep() {
  if (!G.intro) return null;
  if (!G.sold) return 'sell';
  if (!G.intro.russetOrdered) return 'potatoes';
  return !G.intro.basketOrdered && !G.equip.carry && !G.orders.some(o=>o.kind==='carry' && o.lv===1) ? 'basket' : null;
}
// Reservväg om allt råmaterial går förlorat före den första försäljningen.
export function starterResupply(step) {
  if((step!=='sell'&&(step!=='basket'||G.money>=price(CARRY[1].price)))||potTotal()||incomingPotatoes())return false;
  const viable=it=>!!it&&!it.bad&&itemProduct(it)==='chips';
  return ![...session.carry,...loose].some(viable) && !lines.some(l=>l.crate.length||l.payer
    || l.cust?.list.some(c=>!c.paid&&c.bags.length)||shelfOf(l.i).length||l.items.length
    || l.st.some(s=>[s.cur,s.washAside,s.washPartner,s.busy,s.ready,...s.insp,...s.back,...s.pin,...s.rdy,...s.hung,...s.inQ,...s.out].some(viable)));
}
const STARTER_LOCKED_PURCHASES = new Set([
  'buyPotatoes', 'buyCarry', 'buySurf', 'buyStarterTool', 'buyTool', 'fixTool', 'buy', 'buySupply',
  'buyPacker', 'move', 'buyPack', 'buyPart', 'upgrade', 'license', 'buyGridArm', 'buyGridBeltPack','buyBulkModule','buyBulkBeltPack','buyBulkSupply',
  'startResearch', 'testRecipe', 'seasoningLabTest', 'seasoningLabSave', 'line', 'buySpiceRack', 'buyAnnex',
  'buyStorage', 'buyExport', 'buyTruck', 'buyField', 'expandField', 'buyFarmLand', 'buyFieldShelter', 'buyFarmMachine',
  'buySeeds', 'newsSub', 'upgradeOffice', 'buyFloor', 'addRule', 'addContract',
]);
// ---------- fria transportband och robotarmar på byggrutnätet ----------
export const freeBelts=()=>G.gridBelts||[];
export const gridBelts=freeBelts;
export const gridArms=()=>G.gridArms||[];
const armBases=new Map();
export const gridBeltPrice=beltCostBase;
export const BELT_PACK_SIZES=Object.freeze([10,25,50]);
export const beltPackPrice=n=>price(n*FACTORY_GRID.beltCellPrice);
export const availableBeltTiles=()=>Number.isSafeInteger(G.beltTiles)&&G.beltTiles>0?G.beltTiles:0;
export function gridBeltMoveBlock(b) {
  if(!b)return 'This conveyor no longer exists.';
  if(b.queue.length||gridArms().some(r=>r.drop?.id===b.rec.id||!r.source&&validTile(r.pick)&&beltCells.get(tileKey(r.pick))?.belt===b))
    return 'Empty the belt and disconnect its arms first.';
  return '';
}
export function gridBeltBlock() {
  if (!logisticsWorkshop()) return 'Move into a Workshop to build conveyor belts.';
  if (!hasResearch(GRID_BELT_RESEARCH)) return 'Research Conveyor Belts on the office computer under Premises.';
  return '';
}
const logisticsWorkshop=()=>['workshop','hall'].includes(G.premises);
export const gridGroupsOpen=logisticsWorkshop;
// Borttagna armar i lagret, med och utan sorteringssensor: { plain, sensor }.
export const storedArms=sensor=>{const n=G.armStock?.[sensor?'sensor':'plain'];return Number.isSafeInteger(n)&&n>0?n:0;};
const stockArm=(sensor,d)=>{G.armStock={plain:storedArms(false),sensor:storedArms(true)};G.armStock[sensor?'sensor':'plain']+=d;};
export function gridArmOrderBlock() {
  if (!logisticsWorkshop()) return 'Move into a Workshop first.';
  if (!hasResearch('robotic_handling')) return 'Complete Robotic Handling at the Prototype Bench.';
  if (gridArms().length + storedArms(false) + storedArms(true) + G.orders.filter((o) => o.kind === 'gridArm').length >= TRANSFER_ARMS.max)
    return 'All arm slots are in use, in storage or on order.';
  return '';
}
const gridArmOpen=()=>gridGroupsOpen()&&hasResearch('robotic_handling');
const dist2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const pointOfGrid=p=>p.map(meter);
const gridPlayers=()=>[P,...(session.coopPlacementPlayers?.()||[])];
const playerOnGrid=(p,players,r)=>players.some(v=>Math.hypot(meter(p[0])-v.x,meter(p[1])-v.z)<r);
export const gridArmReachTiles=()=>hasResearch('extended_arm_reach')?FACTORY_GRID.armReachUpgradeCells:FACTORY_GRID.armReachCells;
export const GRID_ARM_TOO_FAR='Too far';
const gridArmReachProblem=(distance)=>distance>meter(gridArmReachTiles())+1e-6?GRID_ARM_TOO_FAR:distance<.44?'Too close to the arm’s base.':'';
const itemTile=it=>[tile(it.g.position.x),tile(it.g.position.z)];
const sameTile=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const freeAt=p=>!loose.some(it=>sameTile(it.gridPendingDrop||itemTile(it),p));
export function gridInputPoint(s,i=0){
  if(isAuto(s)) return machineInputSlot(s,i);
  return traySpot(s,'in',i);
}
// Paket öppnas vid kontoret, men får aldrig blockera platsen framför datorn.
export function unpackGridArm(sensor=false) {
  if (!gridArmOpen() || gridArms().length>=TRANSFER_ARMS.max) return false;
  if(!officeFurniture||officeFurniture.carried)return false;
  const tileNear=[tile(officeFurniture.sx),tile(officeFurniture.sz)];
  const candidates=[];
  for(let dx=-16;dx<=16;dx++)for(let dz=-16;dz<=16;dz++){
    const d=Math.hypot(dx,dz);
    if(d>=6&&d<=16&&Math.abs(dx)>=4)candidates.push({d,t:[tileNear[0]+dx,tileNear[1]+dz]});
  }
  candidates.sort((a,b)=>a.d-b.d);
  const players=gridPlayers();
  const base=candidates.find(({t})=>!gridArmBaseProblem(t,0)&&!playerOnGrid(t,players,.7)&&freeAt(t))?.t;
  if(!base)return false;
  (G.gridArms ||= []).push({id:Math.max(0,...gridArms().map(r=>r.id))+1,base,sensor,variety:''});
  syncGridHardware();
  return true;
}
export function moveGridArmProblem(arm,base) {
  if(!gridArmOpen())return 'Requires a Workshop and Robotic Handling research.';
  if(!arm)return 'This arm no longer exists.';
  if(gridArmVisualBusy(arm.id))return 'Wait for the arm to finish.';
  const block=gridArmBaseProblem(base,arm.id);
  if(block)return block;
  if(playerOnGrid(base,gridPlayers(),.57)||!freeAt(base))
    return 'Keep the spot clear of players and goods.';
  return '';
}
function gridDropFor(d){
  if(d?.kind==='station'){
    const s=resolveStationAddress(lines,d);
    return s&&s.k>=0&&s.k<6&&!(s.k===0&&isAuto(s)) ? {xyz:gridInputPoint(s),s}:null;
  }
  if(!validTile(d?.tile))return null;
  const [x,z]=pointOfGrid(d.tile), b=beltCells.get(tileKey(d.tile));
  if(d.kind==='belt')return b&&b.belt.rec.id===d.id?{xyz:[x,GRID_BELT_Y+.018,z],b}:null;
  return d.kind==='floor'?{xyz:[x,.005,z],floor:d.tile}:null;
}
export function armGridDropAt(p){
  let best=null, dist=.53;
  for(const l of lines)for(const s of l.st){
    if(s.k>=6||s.k===0&&isAuto(s))continue;
    const [x,,z]=gridInputPoint(s),d=Math.hypot(x-p[0],z-p[1]);
    if(d<dist){dist=d;best={kind:'station',...stationAddress(s)};}
  }
  if(best)return best;
  const t=p.map(tile),b=beltCells.get(tileKey(t));
  return b?{kind:'belt',tile:t,id:b.belt.rec.id}:{kind:'floor',tile:t};
}
export const armStationPoint=d=>gridDropFor(d)?.xyz;
export function gridDropLabel(d){
  const s=d?.kind==='station'&&resolveStationAddress(lines,d);
  return s?`Line ${d.line+1} · ${s.d.name}${s.data.machineId?' '+TIERS[s.data.tier].n+' · '+s.data.machineId:''} IN`:d?.kind==='belt'?`Belt ${d.id} · tile ${d.tile.join(', ')}`:d?.tile?`Floor · tile ${d.tile.join(', ')}`:'Choose a destination';
}
function gridSourceStation(src) {
  const s = resolveStationAddress(lines,src);
  return s && s.k >= 0 && s.k < 6 ? s : null;
}
export function armSourcePoint(src) {
  const s = gridSourceStation(src);
  return s ? isAuto(s) ? (s.data.machineId?ownedSlot(s,1,0):machineSlot(s.outX,s.z,0)) : traySpot(s,'out',0) : null;
}
const planar = ([x,,z]) => [x,z];
export function armStationPorts(side) {
  const out = [];
  for (const l of lines) for (const s of l.st) {
    if (s.k >= 6 || (side === 'in' && s.k === 0 && isAuto(s))) continue;
    const port = {kind:'station',...stationAddress(s)};
    const xyz = side === 'in' ? gridInputPoint(s) : armSourcePoint(port);
    if(xyz)out.push({port,xyz,label:`${s.d.name}${s.data.machineId?' '+TIERS[s.data.tier].n+' · '+s.data.machineId:''} ${side.toUpperCase()}`});
  }
  return out;
}
export function gridArmBaseProblem(base,id) {
  if (!validTile(base) || cellBlocked(base,.35,[armBases.get(id)]))
    return 'Choose a clear spot for the robot arm.';
  return '';
}
export function gridArmPickupProblem(base,pick,source) {
  const src=source ? armSourcePoint(source) : null;
  if (!validTile(base) || !validTile(pick) || source && !src) return 'Choose a yellow OUT circle.';
  if(source){
    if(!sameTile(pick,planar(src).map(tile)))return 'Choose the station’s yellow OUT circle.';
    // En ny maskinbeställning ersätter inte stationen som redan står här.
  }else{
    const b=beltCells.get(tileKey(pick))?.belt;
    if(!b||!sameTile(pick,b.rec.path.at(-1)))return 'Choose the conveyor’s yellow OUT circle.';
  }
  const P=src ? planar(src) : pointOfGrid(pick), B=pointOfGrid(base);
  if (!roomBounds.every((v,i)=>i===0?P[0]>v:i===1?P[0]<v:i===2?P[1]>v:P[1]<v))
    return 'Choose a pickup point inside the factory.';
  return gridArmReachProblem(dist2(B,P));
}
export function gridArmPlan(pick,drop,id,selectedBase,source) {
  const prior=gridArms().find(a=>a.id===id);
  if(!gridArmOpen())return {error:'Requires a Workshop and Robotic Handling research.'};
  if(id&&!prior)return {error:'This arm no longer exists.'};
  if(!id&&gridArms().length>=TRANSFER_ARMS.max)return {error:'Remove an arm before adding another.'};
  if(prior&&gridArmVisualBusy(id))return {error:'Wait for the arm to finish.'};
  const base=prior?.base || selectedBase, out=gridDropFor(drop);
  const baseError=gridArmBaseProblem(base,id);
  if(baseError)return {error:baseError};
  const pickError=gridArmPickupProblem(base,pick,source);
  if(pickError)return {error:pickError};
  if(!out || drop.kind==='floor' || drop.kind==='belt'&&!sameTile(drop.tile,out.b.belt.rec.path[0]))
    return {error:'Choose a yellow IN circle.'};
  if(source && drop.kind==='station' && sameStationAddress(source,drop))
    return {error:'Choose a different station for drop-off.'};
  // Väntande fysiska enheter har ännu inga portar och påverkar inte befintliga.
  const P=source?planar(armSourcePoint(source)):pointOfGrid(pick),D=planar(out.xyz),B=pointOfGrid(base);
  if(sameTile(P.map(tile),D.map(tile)))return {error:'Choose a different drop-off point.'};
  const reachError=gridArmReachProblem(dist2(B,D));
  if(reachError)return {error:reachError};
  return {base};
}
function syncGridHardware(){
  const wanted=new Set(gridArms().map(r=>r.id));
  for(const [id,col] of armBases)if(!wanted.has(id)){
    const i=COL.indexOf(col);if(i>=0)COL.splice(i,1);armBases.delete(id);
  }
  const views=[];
  for(const a of gridArms()){
    const out=gridDropFor(a.drop);
    if(!validTile(a.base))continue;
    const [x,z]=pointOfGrid(a.base), prev=armBases.get(a.id);
    if(!prev||prev[0]!==x-.315||prev[2]!==z-.315){
      if(prev){const i=COL.indexOf(prev);if(i>=0)COL.splice(i,1);}
      const c=[x-.315,x+.315,z-.315,z+.315];c.height=1.28;armBases.set(a.id,c);COL.push(c);
    }
    const pick=a.source && armSourcePoint(a.source) ? planar(armSourcePoint(a.source)) : validTile(a.pick) ? pointOfGrid(a.pick) : null;
    views.push({...a,base:[x,z],pick,drop:out?.xyz});
  }
  syncGridArmViews(views);
}
const canRoute=(arm,it,d=gridDropFor(arm.drop))=>!!d&&(!arm.sensor||!arm.variety||arm.variety===it.r?.variety)
  &&(!d.s||(d.s.k===0?unchecked(it):fitsStation(it,d.s)));
function availableGridDrop(d){
  const s=d.s;
  if(s){
    if(session.heldStation===s||s.broken||s.data.repairJob)return false;
    return s.k===0?s.back.length<inCap(s):isAuto(s)?s.inQ.length<machineInCap(s):!hasBelt(s.line)&&s.pin.length<inCap(s);
  }
  if(d.b)return beltRoom(d.b.belt,d.b.d);
  return freeAt(d.floor)&&!cellBlocked(d.floor,.08);
}
function startGridTransfer(arm,it,d){
  if(gridArmVisualBusy(arm.id)||!availableGridDrop(d))return false;
  const s=d.s, from=it.g.position.toArray();
  const to=s?(s.k===0?traySpot(s,'in',s.back.length):gridInputPoint(s,isAuto(s)?s.inQ.length:s.pin.length)):d.xyz;
  if(!startGridArmVisualFlight(arm.id,it,from,to))return false;
  it.armFlight=true;it.gridArmId=arm.id;it.inside=!!s;
  if(s){
    stageAimedInput(s,it);
    (s.k===0?s.back:isAuto(s)?s.inQ:s.pin).push(it);
  }else if(d.b){
    addGridItem(d.b.belt,d.b.d,it);it.g.position.fromArray(from);
  }else{it.gridPendingDrop=d.floor;loose.push(it);}
  return true;
}
function takeGridSource(arm,it,d){
  if(!canRoute(arm,it,d)||!startGridTransfer(arm,it,d))return false;
  return true;
}
const gridReady=it=>!it.armFlight&&!it.peelRoll&&!it.sliceFall&&!it.boardSweep&&!it.seasonSlide&&!it.fryDrain;
export function tickFreeFactory(dt){
  const b=G.bulk;
  if(bulkUnlocked(G)&&b?.running){
    const before=b.nodes.filter(n=>n.kind==='fry').reduce((n,m)=>n+m.processed,0);
    bulkTick(b,dt);
    const after=b.nodes.filter(n=>n.kind==='fry').reduce((n,m)=>n+m.processed,0);
    G.chipPotatoes+=Math.max(0,after-before);
  }

  const group=new Map(), pickups=new Map(), stationPickups=new Map();
  for(const a of gridArms()){
    if(!a.drop||!validTile(a.pick)||session.carriedGridArm===a.id)continue;
    if(a.source){
      const key=stationAddressKey(a.source);
      if(!key||!gridSourceStation(a.source))continue;
      if(!stationPickups.has(key))stationPickups.set(key,[]);
      stationPickups.get(key).push(a);continue;
    }
    const p=beltCells.get(tileKey(a.pick));
    if(p){if(!group.has(p.belt))group.set(p.belt,[]);group.get(p.belt).push({a,d:p.d});}
    if(!pickups.has(tileKey(a.pick)))pickups.set(tileKey(a.pick),[]);
    pickups.get(tileKey(a.pick)).push(a);
  }
  for(const t of group.values())t.sort((a,b)=>a.d-b.d);
  const due=[];
  advanceGridBelts(dt,(b,o,next)=>{
    if(o.item.armFlight)return o.d;
    for(const {a,d} of group.get(b)||[]){
      const dest=gridDropFor(a.drop);
      if(o.d>d+.006||next<d-.006||!canRoute(a,o.item,dest))continue;
      if(due.some(v=>v.o===o))break;
      o.d=d;due.push({a,b,o,dest});return d;
    }
  });
  // Skjut upp överföring till efter banduppdateringen: målbandets kö får inte
  // sorteras medan samma kö används i loopen.
  for(const {a,b,o,dest} of due){
    const i=b.queue.indexOf(o);
    if(i>=0 && takeGridSource(a,o.item,dest)){b.queue.splice(b.queue.indexOf(o),1);b.end.visible=!!endItem(b);}
  }
  for(const it of pickups.size?loose.slice():[])if(gridReady(it)){
    const k=tileKey(itemTile(it)), as=pickups.get(k);
    if(as?.some(a=>takeGridSource(a,it,gridDropFor(a.drop)))){
      const i=loose.indexOf(it);if(i>=0)loose.splice(i,1);
    }
  }
  if(pickups.size||stationPickups.size)for(const l of lines)for(const s of l.st){
    if(session.heldStation===s||s.k>=6)continue;
    const out=isAuto(s)?[...(s.cutReserve||[]), ...s.out]:s.k===0?s.insp:[s.ready,...s.rdy].filter(Boolean);
    let relayout=false;
    for(const it of out.slice())if(gridReady(it)&&[
      ...(stationPickups.get(stationAddressKey(stationAddress(s))) || []), ...(pickups.get(tileKey(itemTile(it))) || [])
    ].some(a=>takeGridSource(a,it,gridDropFor(a.drop)))){
      if (isAuto(s)) { const q = s.cutReserve?.includes(it) ? s.cutReserve : s.out; q.splice(q.indexOf(it), 1); }
      else if(out===s.insp)out.splice(out.indexOf(it),1);
      else if(s.ready===it)s.ready=s.rdy.shift()||null;
      else s.rdy.splice(s.rdy.indexOf(it),1);
      relayout=true;
    }
    if(relayout){if(isAuto(s))layoutOut(s);else if(s.k===0)layoutInsp(s);else layoutBench(s);}
  }
  tickGridArmVisuals(dt,(id,it)=>{
    delete it.armFlight;delete it.gridPendingDrop;delete it.gridArmId;
    const arm=gridArms().find(a=>a.id===id),s=gridDropFor(arm?.drop)?.s;
    if(s){
      if(s.k===0)layoutBack(s);else if(isAuto(s))layoutIn(s);else layoutPin(s);
    }else if(arm?.drop?.kind==='floor'){it.inside=false;}
  });
}
export const tickGridBelts=tickFreeFactory;
function loadFreeFactory(){
  for(const rec of freeBelts()){
    if(!Array.isArray(rec?.path)||rec.path.length<FACTORY_GRID.minCells||rec.path.some(p=>!validTile(p)))continue;
    const b=mountGridBelt(rec);
    for(const o of rec.items||[])addGridItem(b,Math.max(0,Math.min(gridBeltLength(b),o.d)),itemFrom(o));
    b.end.visible=!!endItem(b);
  }
  syncGridHardware();
}


// Den signerade värden simulerar hela kedjan. Gästens kopia är bara återgivning
// och siktesunderlag: beräkna aldrig lokala överföringar eller försäljning.
function coOpGridFactorySnapshot() {
  const arms=gridArms();
  if(!byBelt.size&&!arms.length)return undefined;
  const belts=[];
  for(const b of byBelt.values()){
    const path=beltPathWire(b.rec.path);
    if(path)belts.push([b.rec.id,...path,b.queue.map(o=>cargoWire(o.d,itemRec(o.item),o.item.armFlight))]);
  }
  return {belts,arms,flights:gridArmFlightSnapshot(coopItemId)};
}
let coopGridArmsSignature='', coopGridSnapshotAge=0, coopGridPayloadIds=new Set();

export function applyCoopGridFactory(packet) {
  // Older hosts have no grid packet; the same empty state also removes a last belt/arm.
  const recs=new Map(), occupied=new Set();
  for(const raw of Array.isArray(packet?.belts)?packet.belts.slice(0,FACTORY_GRID.maxBelts):[]){
    if(!Array.isArray(raw))continue;
    const [id,x,z,turns,cargo]=raw, path=beltPathFromWire(x,z,turns,FACTORY_GRID.minCells,FACTORY_GRID.maxCells);
    if(!Number.isSafeInteger(id)||id<1||recs.has(id)||!path||path.some(p=>occupied.has(tileKey(p))))continue;
    for(const p of path)occupied.add(tileKey(p));
    recs.set(id,{id,path,cargo,pathSig:x+','+z+':'+turns});
  }
  // Remove everything changing before remounting. Otherwise a replaced collider
  // or beltCell could erase a different belt using the same tile in the new state.
  let remount=false;
  for(const [id,b] of byBelt){
    if(recs.has(id)&&recs.get(id).pathSig===b.coopPathSig)continue;
    for(const o of b.queue)clearCoopItem(o.item);
    unmountGridBelt(b);remount=true;
  }
  const seenItems=new Set();
  for(const rec of recs.values()){
    let b=byBelt.get(rec.id);
    if(!b){b=mountGridBelt({id:rec.id,path:rec.path,items:[]});b.coopPathSig=rec.pathSig;remount=true;}
    const former=new Map(b.queue.map(o=>[coopItemId(o.item),o])), next=[];
    const len=gridBeltLength(b), cap=Math.ceil(len/(FACTORY_GRID.beltGap-.002))+1;
    for(const raw of Array.isArray(rec.cargo)?rec.cargo.slice(0,cap):[]){
      const info=cargoFromWire(raw,len);
      if(!info||seenItems.has(info.item.id))continue;
      seenItems.add(info.item.id);
      let o=former.get(info.item.id);
      if(o){
        former.delete(info.item.id);
        // Existing models are kept by ID. An in-place transfer does not change item stage.
        o.d=info.d;
      }else{o={d:info.d,viewD:info.d,item:itemFrom(info.item)};poseBeltItem(b,o);}
      o.item.armFlight=info.airborne;
      next.push(o);
    }
    for(const o of former.values())clearCoopItem(o.item);
    b.queue=next.sort((a,c)=>c.d-a.d);
    b.end.visible=!!endItem(b);
  }
  G.gridBelts=[...byBelt.values()].map(b=>b.rec);
  const seenArms=new Set(), arms=[];
  const stationPort=p=>!!resolveStationAddress(lines,p);
  const usableTile=p=>validTile(p)&&p.every(v=>Math.abs(v)<=4096);
  for(const a of Array.isArray(packet?.arms)?packet.arms.slice(0,TRANSFER_ARMS.max):[]){
    if(!Number.isSafeInteger(a?.id)||a.id<1||seenArms.has(a.id)||!usableTile(a.base))continue;
    seenArms.add(a.id);
    const arm={id:a.id,base:a.base,sensor:a.sensor===true,variety:Object.hasOwn(VARIETIES,a.variety)?a.variety:''};
    if(usableTile(a.pick)&&(!a.source||stationPort(a.source))) {
      const d=a.drop;
      if(d?.kind==='station'&&stationPort(d))arm.drop={kind:d.kind,...copyStationAddress(d)};
      if(d?.kind==='belt'&&usableTile(d.tile)&&Number.isSafeInteger(d.id)&&d.id>0)arm.drop={kind:d.kind,id:d.id,tile:d.tile};
      if(d?.kind==='floor'&&usableTile(d.tile))arm.drop={kind:d.kind,tile:d.tile};
      if(arm.drop) {
        arm.pick=a.pick;
        if(a.source)arm.source=copyStationAddress(a.source);
      }
    }
    arms.push(arm);
  }
  G.gridArms=arms;
  const armSig=JSON.stringify(G.gridArms.map(a=>[a,armSourcePoint(a.source),gridDropFor(a.drop)?.xyz]));
  if(remount||armSig!==coopGridArmsSignature){coopGridArmsSignature=armSig;syncGridHardware();}
  coopGridPayloadIds=applyGridArmFlightSnapshot(packet?.flights);
  coopGridSnapshotAge=0;
}
function renderCoopGridFactory(dt) {
  // Predict belt visuals for at most a snapshot interval. The OUT prompt still
  // uses the last authoritative d, so a guest can't pick up an anticipated item.
  if(byBelt.size){
    const c=FACTORY_GRID, step=Math.min(.35,coopGridSnapshotAge+=dt), ease=dt?1-Math.exp(-dt*22):1;
    for(const b of byBelt.values()){
      let ahead=gridBeltLength(b)+c.beltGap;
      for(const o of b.queue){
        const target=Math.min(ahead-c.beltGap,gridBeltLength(b),o.d+(o.item.armFlight?0:c.beltSpeed*step));
        o.viewD=Math.max(0,Math.min(ahead-c.beltGap,o.viewD+(target-o.viewD)*ease));
        ahead=o.viewD;
        if(!o.item.armFlight)poseBeltItem(b,{d:o.viewD,item:o.item});
      }
    }
    animateBeltSurface(dt);
  }
  const payload=new Map();
  if(coopGridPayloadIds.size){
    for(const b of byBelt.values())for(const o of b.queue)if(coopGridPayloadIds.has(coopItemId(o.item)))payload.set(coopItemId(o.item),o.item);
    for(const l of lines)if(l)for(const s of l.st)for(const it of stationItems(s))if(coopGridPayloadIds.has(coopItemId(it)))payload.set(coopItemId(it),it);
    for(const it of loose)if(coopGridPayloadIds.has(coopItemId(it)))payload.set(coopItemId(it),it);
  }
  tickGridArmReplicas(dt,id=>payload.get(id));
}

export const furnitureMoveCheck = (f,p,reset=false) => validateFurnitureMove(f,p,P,loose,lines.flatMap(l=>l.st),storeTargets(),reset,session.coopPlacementPlayers?.()||[]);
function applyFurnitureLayout() {
  for(const f of applyFurniturePositions()){
    if(f.bagShelf&&f.line.shelfItems)layoutShelf(f.line);
    if(f.shopDisplay)f.line.pile.forEach((g,k)=>placeInCrate(f.line,g,k));
  }
}
export const stationMoveCheck = (s,p,reset=false) => validateStationMove(s,p,lines.flatMap(l=>l.st),P,loose,reset,session.coopPlacementPlayers?.()||[]);
const hasManualLayout = (line) => line.st.some(customPosition);
function applyManualStationLayout(s, colliders=true) {
  placeStation(s);
  if(colliders)fitStationCol(s);
  if(s.k===0)layoutWashExtras(s);
  if(s.cur){
    s.cur.g.position.set(...stationPoint(s,CHECK_SCALE.x,CHECK_SCALE.y,CHECK_SCALE.z));
    s.cur.g.rotation.y=stationYaw(s);
  }
  layoutBack(s);layoutInsp(s);layoutIn(s);layoutOut(s);layoutBench(s);
}
// Maskinernas korta körtidsbild: sparfilens stationer innehåller varorna men
// inte reparationsluckan, timer för tomgång eller den pågående kartonganimationen.
// Värden är ensam om att avsluta arbete, förbruka delar och lägga till varor.
const coopMachinery = new WeakMap();
const finiteMachineValue = (x, max) => Number.isFinite(x) ? Math.min(max, Math.max(0, x)) : 0;
const machineTick = (x, max) => Math.round(finiteMachineValue(x, max) * 1000) / 1000;
const machineRun = (s) => works(s) && (s.k === 0 || s.k === 6 || !!s.busy);
export function snapshotCoopMachinery(line) {
  const pk = line.pk, fx = line.dispatchFX;
  const now = performance.now();
  return {
    stations: line.st.map(s => {
      const auto = isAuto(s), cap = auto ? ptime(s) : 0;
      const run = session.heldStation !== s && machineRun(s) && s.t < cap;
      const service = !aimedSeasoning(s) && s.svc > 0 && now - s.svcT < 450
        ? [machineTick(s.svc, 1), s.svcFlavor ?? null, s.svcTub ?? null] : null;
      return [auto ? machineTick(s.t, cap) : null, run, !!s.open, machineTick(s.repair, 1),
        machineTick(s.cutSwapClock, .38), service];
    }),
    carton: pk ? [pk.step, pk.rid, pk.lastRid ?? null, machineTick(pk.done, .9)] : null,
    dispatch: fx?.n ? [fx.n, machineTick(fx.t, 1.42)] : null,
  };
}
export function applyCoopMachinery(line, rec) {
  const now = performance.now(), received = rec?.stations;
  // Äldre värdar skickar fortfarande maskinens trasiga del och själva varorna.
  const tracks = line.st.map((s, k) => {
    const row = Array.isArray(received?.[k]) ? received[k] : null;
    const auto = isAuto(s);
    s.part = auto && Object.hasOwn(PARTS, s.data.broken) ? s.data.broken : null;
    s.broken = s.part !== null;
    s.open = s.broken && row?.[2] === true;
    s.repair = s.broken ? finiteMachineValue(row?.[3], 1) : 0;
    if (line.shelves?.[k]) line.shelves[k].visible = auto;
    if (s.outSwapTray) {
      s.outSwapTray.visible = canSwapCutTray(s);
      s.cutSwapClock = finiteMachineValue(row?.[4], .38);
      s.outSwapTray.position.y = BELT_Y - .34 + .37 * (s.cutSwapClock / .38);
    }
    if (!aimedSeasoning(s)) {
      const svc = row?.[5];
      s.svc = finiteMachineValue(svc?.[0], 1);
      s.svcFlavor = Number.isInteger(svc?.[1]) && Object.hasOwn(FLAVORS, svc[1]) ? svc[1] : null;
      s.svcTub = Number.isInteger(svc?.[2]) && svc[2] >= 0 && svc[2] < 3 ? svc[2] : null;
    }
    if (auto && Number.isFinite(row?.[0])) {
      const time = finiteMachineValue(row[0], ptime(s));
      s.t = time;
      return {time, running: row[1] === true, item: s.busy};
    }
    return null;
  });
  const pack = rec?.carton;
  if (Array.isArray(pack)) {
    const view = line.pk || (line.pk = {});
    view.step = Math.trunc(finiteMachineValue(pack[0], packSteps()));
    view.rid = typeof pack[1] === 'string' ? pack[1] : null;
    view.lastRid = typeof pack[2] === 'string' ? pack[2] : null;
    view.acc = 0;
    view.done = finiteMachineValue(pack[3], .9);
  } else if (line.pk || boxCount(line)) {
    // Tom kartong efter en avslutad sats. Visa redan ilagda påsar även med äldre värdar.
    const count = boxCount(line);
    line.pk = {step: count ? 1 + count : 0, rid: boxRecipe(line), acc: 0, done: 0};
  }
  const dispatch = rec?.dispatch;
  line.dispatchFX = Array.isArray(dispatch)
    ? {n: Math.trunc(finiteMachineValue(dispatch[0], 8)), t: finiteMachineValue(dispatch[1], 1.42)} : null;
  coopMachinery.set(line, { now, tracks });
}
export function animateCoopMachinery(line, now) {
  const rec = coopMachinery.get(line);
  if (!rec) return;
  // Extrapolera bara bilder mellan nätverkspaketen, aldrig själva produktionen.
  const elapsed = finiteMachineValue((now - rec.now) / 1000, .45);
  line.st.forEach((s, k) => {
    const row = rec.tracks[k];
    if (row?.running && s.busy === row.item && session.heldStation !== s) s.t = Math.min(row.time + elapsed, ptime(s));
    if (s.outSwapTray?.visible && s.cutSwapClock > 0) {
      const timer = Math.max(0, s.cutSwapClock - elapsed);
      s.outSwapTray.position.y = BELT_Y - .34 + .37 * (timer / .38);
    }
    if (elapsed >= .45 && !aimedSeasoning(s)) { s.svc = 0; s.svcFlavor = null; s.svcTub = null; }
  });
}

// Nätverksbilden tar med bänkföremålens synlighet och pose separat från innehållet.
const stationItems = (s) => [...BENCH_ONE.map(k => s[k]), ...BENCH_LISTS.flatMap(k => s[k] || [])].filter(Boolean);
const poseItem = (it) => {
  const g = it.g;
  return { id: coopItemId(it), p: g.position.toArray(), q: g.quaternion.toArray(), s: g.scale.toArray(), visible: g.visible };
};
function seasoningPose(s){
  const r=s.seasoningRound;
  return r?{pid:r.pid,phase:r.phase,elapsed:r.elapsed,duration:r.duration,points:r.points,
    width:r.width,hits:r.hits,taps:r.taps,rate:r.rate,held:r.edgeHeld,doses:r.doses}:null;
}
const stationPose = (s) => ({
  ...(aimedChecking(s)?{ washing:s.washPid&&performance.now()<s.washUntil?s.washPid:null }:{}),
  ...(aimedBagging(s) ? { bagging: s.bagRound, bagPrimed:!!s.bagPrimed } : {}),
  ...(aimedSeasoning(s)?{seasoning:seasoningPose(s),seasonModes:[!!s.seasonTwoPass,!!s.seasonBlendWanted]}:{}),
  items: stationItems(s).map(poseItem), wt: s.wt || 0,
  // Bara visuellt/läsbart på gästen. Spelreglerna körs av värden.
  ...(aimedSeasoning(s) && s.svc > 0 && s.svcPid ? { pour: [s.svc, s.svcFlavor, s.svcTub] } : {}),
  ...(fryTechAt(s) ? { fry: [s.fryPid||null,s.svc||0,!!s.fryFilter,s.fryCheck||0,s.fryShake||0,
    !!s.fryShaken,!!s.fryPeekUsed,s.fryImmersed||0,s.fryRedip?.t??null,
    s.ready?.fryRest||0,[s.ready,...s.rdy].some(it=>it?.fryDrain||it?.fryRest>0),!!s.ready?.fryDrain?.extra] } : {}),
  ...(aimedPeeling(s) ? { peel: [
    s.peelMask || 0, s.peelPatch || 0, s.peelPart || 0, s.peelGrip || 0,
    s.peelTurn || 0, !!s.peelFine, !!s.peelAwait, !!s.peelRescue, !!s.rhy?.hit, s.cr || 0, s.crT,
  ] } : {}),
});
let coopStationPoses;
const coopTargetP = new THREE.Vector3(), coopTargetQ = new THREE.Quaternion(), coopTargetS = new THREE.Vector3();
export function applyCoopStationVisuals(dt = 0) {
  if (session.coopRole !== 'guest') return;
  const ease = dt ? 1 - Math.exp(-dt * 22) : 1;
  for (const [lineIndex, records] of (coopStationPoses || []).entries()) for (const [k, rec] of records.entries()) {
    const s = lines[lineIndex]?.st[k];
    if (!s || !rec?.items || session.heldStation===s) continue;
    const items = new Map(stationItems(s).map(it => [coopItemId(it), it.g]));
    for (const v of rec.items) {
      const g = items.get(v.id);
      if (!g) continue;
      coopTargetP.fromArray(v.p); coopTargetQ.fromArray(v.q); coopTargetS.fromArray(v.s);
      // Lägg genast på ett nytt objekt/nyligen synlig vara; jämna ut nästa pose.
      const k = !g.visible || !g.userData.coopPoseApplied ? 1 : ease;
      g.visible = v.visible; g.userData.coopPoseApplied = true;
      g.position.lerp(coopTargetP, k); g.quaternion.slerp(coopTargetQ, k); g.scale.lerp(coopTargetS, k);
    }
  }
  renderCoopGridFactory(dt);
}
const COOP_SHARED = ['stock','seasoningBlueprints','seasoningLegacyBlend','storage','storagePositions','spiceRacks','potatoBins','pq','orders','time','money','intro','sold','checked','equip','research',
  'found','unlocked','varieties','field','seeds','news','recipes','soldR','supplier','rep','days','flooring','shedDeed','chipPotatoes','cartons','today','shopSales','shopBagsSold','bonusPts','market','offers','deals','orderRepPeak','office','contracts','rules',
  'export','licenses','annex','earned','grown','loose','beltTiles','armStock','machineStock','nextMachineId','retiredMachineIds','inventor','bulk','rumour','cellar','mashFactory','convertFactory','cellarExtras','cellarPacking','cellarSales'];
function snapshotCoopLine(line) {
  const data = G.lines[line.i];
  return { plan: data.plan, recipe: data.recipe, product: productOf(line.i), crateMode: data.crateMode, packer:!!data.packer,
    payer: line.payer?.ready && !line.payer?.paid ? line.payer.bags.map(({c})=>c) : null,
    shelf: shelfOf(line.i), shelfAisle: line.bagShelf.aisle,
    pack: line.pk?{step:line.pk.step,rid:line.pk.rid,done:line.pk.done,lastRid:line.pk.lastRid}:null, data: data.st, line: { ...lineRec(line), crate: line.crate }, stationPoses: line.st.map(stationPose),
    machinery: snapshotCoopMachinery(line),
    shopCustomers: snapshotShopCustomers(line,payerSum(line)),
  };
}
export function coopSnapshot() {
  return {
    premises: G.premises,
    gridFactory: coOpGridFactorySnapshot(),
    shared: { ...Object.fromEntries(COOP_SHARED.map(k => [k, G[k]])), furniturePositions:G.furniturePositions||{},
      custom:G.custom.map(r=>({...r,n:safeRecipeName(r.n)||'House recipe'})) },
    spiceSlots: spiceRackLayout(),
    seasoningLabPos:labTarget?[labTarget.x,labTarget.z]:null,
    seasoningTests:session.seasoningTests||{},
    researchSummary: coopResearchSummary(),
    ...snapshotCoopLine(lines[0]),
    additionalLines: lines.slice(1).map(snapshotCoopLine),
    players: {p1: G.players.p1}, carry: { p1: session.carry.map(itemRec) },
    floor: loose.map(it => ({ ...itemRec(it), x: it.g.position.x, z: it.g.position.z, ry: it.g.rotation.y })),
  };
}
const coopSig = {};
const changed = (key, value) => {
  const sig = JSON.stringify(value);
  if (sig === coopSig[key]) return false;
  coopSig[key] = sig;
  return true;
};
export function clearCoopItem(it) {
  if (!it) return;
  it.g.parent?.remove(it.g); // repliken kan sitta i medspelarens handgrupp
  if (it.mat) { it.mat.map?.dispose(); it.mat.dispose(); } // unik chipsyta, geometri delas
}
function validCoopLine(b,i) {
  return b?.line?.i===i && Array.isArray(b.line.st) && b.line.st.length>=STATIONS.length&&b.line.st.length<=STATIONS.length+60 &&
    b.line.st.every(o=>o&&typeof o==='object') && Array.isArray(b.data) && b.data.length===b.line.st.length &&
    b.data.every((v,i)=>v&&Number.isInteger(v.tier)&&!!TIERS[v.tier]&&(i<STATIONS.length||validMachineId(v.machineId)&&Number.isInteger(v.kind)&&v.kind>=0&&v.kind<6));
}
function applyCoopLine(line,b) {
  const i=line.i, data=G.lines[i], product=Object.hasOwn(PRODUCTS,b.product||'')?b.product:'chips',
    productChanged=productOf(i)!==product;
  if(productChanged)data.product=product;
  line.payer = Array.isArray(b.payer) ? { ready:true, paid:false, bags:b.payer.map(c=>({c})) } : null;
  data.plan = b.plan;
  if(typeof b.recipe==='string')data.recipe=b.recipe;
  data.crateMode = b.crateMode;
  if(typeof b.packer==='boolean')data.packer=b.packer;
  if(productChanged) for(const s of line.st)s.d=stationDef(i,s.k);
  // Append independent runtime units using the host's immutable machine IDs.
  // Removed empty units are reconciled by ID rather than reassigning queues.
  for(let slot=line.st.length-1;slot>=STATIONS.length;slot--){
    const old=line.st[slot];if(!b.data.some(d=>d.machineId&&d.machineId===old.data.machineId)){disposeOwnedMachine(line,slot);data.st.splice(slot,1);}
  }
  for(let slot=STATIONS.length;slot<b.data.length;slot++){
    const v=b.data[slot];if(!line.st[slot]){data.st[slot]={...v};buildOwnedMachine(line,slot);}
  }
  b.data.forEach((v, k) => {
    const s = line.st[k]; if (!s || !v) return;
    const tierChanged = v.tier !== s.data.tier, levelChanged = v.lvl !== s.data.lvl;
    const rebuild = s.data.sin !== v.sin || s.data.sout !== v.sout || s.data.tool?.lv !== v.tool?.lv || s.data.starterTool !== v.starterTool;
    const reposition=JSON.stringify(s.data.position||null)!==JSON.stringify(v.position||null);
    if(!v.position)delete s.data.position;
    Object.assign(s.data,v);
    s.broken=!!s.data.broken;s.part=s.data.broken||null;
    if (tierChanged || productChanged) { placeStation(s,v.tier); setTier(s,v.tier); }
    else if (levelChanged) drawSign(s);
    // Samma ankare för varor, arbetsytor och kolliderare på värd och gäst.
    if(reposition || tierChanged || productChanged)applyManualStationLayout(s,session.heldStation!==s);
    if(rebuild || productChanged)buildSurf(s);
  });
  if (typeof b.shelfAisle === 'boolean' && line.mountBagShelf(b.shelfAisle) && line.shelfItems) layoutShelf(line);
  if (Array.isArray(b.shelf) && changed('shelf'+i, b.shelf)) {
    const shelf = shelfOf(i); shelf.splice(0,shelf.length,...b.shelf);
    for (const it of line.shelfItems || []) clearCoopItem(it);
    line.shelfItems = null; ensureShelf(line);
  }
  const stationContents = b.line.st.map(({ t, prog, frying, peelMask, peelRescue, peelRescueQuality, bagPrimed, bagRound, ...o }) => o);
  if (changed('bench'+i, [stationContents, b.line.crate, b.line.box])) {
    for (const s of line.st) {
      for (const key of BENCH_LISTS) for (const it of s[key]?.splice(0) || []) clearCoopItem(it);
      for (const key of BENCH_ONE) { clearCoopItem(s[key]); s[key] = null; }
    }
    for (const g of line.pile.splice(0)) scene.remove(g);
    line.crate.length = 0;
    restoreLine({ ...b.line, st: stationContents, belt: [] }, []);
  }
  if (b.pack) Object.assign(packState(line), b.pack);
  coopStationPoses[i] = Array.isArray(b.stationPoses) ? b.stationPoses : [];
  b.line.st.forEach((o, k) => {
    const s = line.st[k]; if(s.k!==6||b.shopCustomers==null)s.prog = o.prog || 0; s.t = o.t || 0; s.frying = !!o.frying;
    if(k===0){s.washPid=b.stationPoses?.[k]?.washing||null;s.washUntil=performance.now()+400;}
    if (b.stationPoses?.[k]) s.wt = b.stationPoses[k].wt;
    if (aimedBagging(s)) {
      s.bagRound = b.stationPoses?.[k]?.bagging ?? null;
      s.bagPrimed = !!b.stationPoses?.[k]?.bagPrimed;
    }
    if (aimedSeasoning(s)) {
      const pour = b.stationPoses?.[k]?.pour;
      [s.svc, s.svcFlavor, s.svcTub] = Array.isArray(pour) ? pour : [0, null, null];
      const rec = b.stationPoses?.[k]?.seasoning;
      const modes=b.stationPoses?.[k]?.seasonModes;
      if(Array.isArray(modes))[s.seasonTwoPass,s.seasonBlendWanted]=modes;
      s.seasoningRound=rec?{...rec,receivedAt:performance.now()}:null;
    }
    if(k===3 && fryTechAt(s)){
      const fr=b.stationPoses?.[k]?.fry;
      const [pid,progress,filter,check,shake,shaken,peek,immersed,redip,rest,draining,tilting]=Array.isArray(fr)?fr:[];
      Object.assign(s,{fryPid:pid||null,svc:progress||0,fryFilter:!!filter,fryCheck:check||0,fryShake:shake||0,
        fryShaken:!!shaken,fryPeekUsed:!!peek,fryImmersed:immersed||0,coopFryDraining:!!draining,coopFryTilting:!!tilting,
        fryRedip:s.ready?.fryResult&&Number.isFinite(redip)?{it:s.ready,t:redip}:null,frySeenAt:performance.now()});
      if(s.ready)s.ready.fryRest=rest||0;
    }
    const peel = b.stationPoses?.[k]?.peel;
    if (aimedPeeling(s) && Array.isArray(peel)) {
      [s.peelMask,s.peelPatch,s.peelPart,s.peelGrip,s.peelTurn,s.peelFine,s.peelAwait,s.peelRescue] = peel;
      s.rhy = { hit: !!peel[8] };
      if (s.cr !== peel[9]) s.crT = performance.now()/1000;
      s.cr = peel[9] || 0;
    }
  });
  applyShopCustomerSnapshot(line,b.shopCustomers);
  applyCoopMachinery(line,b.machinery);
}
function applyCoopSnapshot(b) {
  if (!validCoopLine(b,0) || !Array.isArray(b.carry?.[session.pid]) ||
      !b.players || !Array.isArray(b.floor) || !b.shared ||
      (b.premises != null && b.premises !== G.premises)) return;
  const incoming = [b,...(Array.isArray(b.additionalLines)?b.additionalLines:[])];
  if(incoming.length>LINE_Z.length||incoming.length<lines.length||!incoming.every(validCoopLine))return;
  const debt=G.shedDeed?.remaining, floor=floorLevel(G.flooring), officeLevel=G.office, annex=!!G.annex;
  for (const k of COOP_SHARED) if (Object.hasOwn(b.shared,k)) G[k] = k === 'flooring' ? floorLevel(b.shared[k]) : b.shared[k];
  if(G.annex&&!annex)buildAnnex();
  G.furniturePositions=b.shared.furniturePositions||{};
  if(Array.isArray(b.shared.custom))G.custom=b.shared.custom;
  G.players = b.players;
  session.coopResearchSummary=b.researchSummary??null;
  // Lines are purchased in order and never removed within a premises session.
  for(let i=lines.length;i<incoming.length;i++) {
    // The usual singleplayer builder is safe to use here: no production runs
    // on a guest; it only creates the layout, fixtures and collision shapes.
    G.lines.push(newLine());
    buildLine(i);
  }
  if(changed('officeFarm',G.field?[true,G.field.plots.length,G.field.land,G.field.shelter,G.field.planter,G.field.harvester,G.field.irrigation,G.field.plantTool,G.field.waterTool,G.field.harvestTool]:[false]))buildFarm();
  if(changed('storageLayout',[G.annex,G.storage,G.storagePositions||null]))applyStoragePositions();
  if(changed('spiceRacks',[G.annex,G.spiceRacks]))buildSpiceRacks();
  if(changed('furnitureLayout',[lines.length,G.furniturePositions]))applyFurnitureLayout();
  if(changed('prototypeBench',G.research?.done?.includes('prototype_bench')))mountPrototypeBench();
  if(officeLevel!==G.office)buildOfficeExtras();
  mountSeasoningLab(b.seasoningLabPos);
  session.seasoningTests={[session.pid]:b.seasoningTests?.[session.pid]};
  applySpiceRackLayout(b.spiceSlots);
  if (debt !== G.shedDeed?.remaining) updateShedDeedSign();
  if (floor !== G.flooring) updateMainFloor();
  if (changed('carry', b.carry[session.pid])) {
    for (const it of session.carry) clearCoopItem(it);
    session.carry.splice(0, session.carry.length, ...b.carry[session.pid].map(o => { const it = itemFrom(o); it.g.visible = false; return it; }));
  }
  if (changed('floor', b.floor)) {
    for (const it of loose.splice(0)) clearCoopItem(it);
    for (const o of b.floor) { const it = itemFrom(o); it.g.position.set(o.x, 0.005, o.z); it.g.rotation.y = o.ry; loose.push(it); }
  }
  coopStationPoses ||= [];
  incoming.forEach((rec,i) => applyCoopLine(lines[i],rec));
  applyCoopGridFactory(b.gridFactory);
}
// Skriv bytet atomiskt före omladdningen. Behåll den aktiva lokalen och
// saldot orörda om webbläsaren inte kunde spara den nya världen.
function stageCoopPremisesMove(next,cost) {
  const prior = coopCheckpoint();
  if(!prior)return null;
  const draft = structuredClone(prior), keepingLayout = prior.premises === SHED_EXPANSION.from;
  draft.money -= cost;
  draft.today.out.building = (draft.today.out.building || 0) + cost;
  draft.premises = next;
  if(keepingLayout) {
    // Samma fysiska rum förlängs. Varorna och stationernas ankare står kvar.
    if(draft.players.p1.at)draft.players.p1.at.prem = next;
  } else {
    // Vanliga flyttregler: maskinerna, avsatta påsar och kartonger följer med,
    // liksom färdiga påsar. Övriga varor i produktionen går tillbaka som potatis.
    const {carry,floor,back} = goodsForMove();
    draft.floor = floor;
    draft.benches = draft.benches.map(b=>({...b,st:[],belt:[]}));
    draft.players.p1.carry = carry;
    if(back) {
      const q = draft.pq.russet || 1;
      distributePotatoes(draft,Array.from({length:back},()=>({v:'russet',base:q})));
      syncPotatoTotals(draft);
    }
    for(const l of draft.lines)for(const st of l.st)delete st.position;
    delete draft.storagePositions;
    delete draft.furniturePositions;
  }
  return draft;
}
export function act(type, a = {}) {
  if(session.coopRole==='guest'&&['bulkBuild','bulkOperate','machineBuild'].includes(type))return !!session.coopDispatch?.(type,a);
  if(session.coopRole==='guest'&&['buildGridBelt','moveGridBelt','moveGridArm','programGridArm','useGridBelt'].includes(type))return !!session.coopDispatch?.(type,a);
  // Gästens ja betyder att flytten skickades. Bara värden ändrar den gemensamma layouten.
  if(session.coopRole==='guest'&&(type==='moveStation'||type==='moveStorage'||type==='moveFurniture'||type==='coopPickFixture'))return !!session.coopDispatch?.(type,a);
  if (session.coopRole && session.coopDispatch && !session.coopDispatch(type, a)) return;
  const s = a.s;
  if (STARTER_LOCKED_PURCHASES.has(type) && !(type === 'startResearch' && a.id === 'wholesaleorders')) {
    const step = starterShopStep();
    const russet = type === 'buyPotatoes' && a.variety === 'russet' && POTATO_PACKS[a.i]?.n === 10;
    if (step && !(russet && (step === 'potatoes' || starterResupply(step))) && !(step === 'basket' && type === 'buyCarry' && a.lv === 1)) {
      return toast('Locked during the starter goals. Follow your next goal to unlock the shop.');
    }
  }
  switch (type) {
    case 'homeOvenFinish': {
      if(!G.homeOven||!ovenCommand(G.homeOven,'finish',G.time).ok)return;
      save();return true;
    }
    case 'homeOvenToggle':
    case 'homeOvenTransfer': {
      if(!session.started||session.panel||!P.exploring||!NEIGHBORHOOD?.ovenTarget(P)||session.coopRole)return;
      const o=G.homeOven ||= freshHomeOven();
      if(type==='homeOvenToggle'){
        const r=ovenCommand(o,'toggle',G.time);
        if(!r.ok){if(r.reason)toast(r.reason);return;}
        save();return true;
      }
      if(!o.open)return toast('Open the oven first.');
      if(o.phase==='empty'){
        const i=session.carry.findIndex(it=>!it.jar&&itemProduct(it)==='chips'&&ovenPortionValid(itemRec(it)));
        if(i<0)return toast('Bring a portion of raw potato slices from the slicing station.');
        const it=session.carry[i];
        if(!ovenCommand(o,'load',G.time,itemRec(it)).ok)return;
        session.carry.splice(i,1);clearCoopItem(it);save();return true;
      }
      if(o.phase==='loaded'){
        if(session.carry.length>=handCap())return toast('Your hands are full.');
        const r=ovenCommand(o,'unload',G.time);
        if(r.ok){const it=itemFrom(r.item);it.g.visible=false;session.carry.push(it);save();return true;}
        return;
      }
      if(o.phase==='ready'){
        const r=ovenCommand(o,'taste',G.time);
        if(!r.ok)return;
        if(r.first){
          G.research ||= {done:[],seen:[],active:null};
          if(!G.research.seen.includes(OVEN_DISCOVERY))G.research.seen.push(OVEN_DISCOVERY);
          toast('New discovery: Oven-Baked Chips! Research unlocked on the office computer.');
        }else toast('Crispy oven-baked potato chips!');
        save();return true;
      }
      return;
    }
    case 'startShedDeed':
      if (G.shedDeed) return;
      G.shedDeed = { total: SHED_DEED.total, remaining: SHED_DEED.total };
      updateShedDeedSign(); save(); break;
    case 'payShedDeed': {
      const deed = G.shedDeed;
      if (!deed || deed.remaining <= 0 || starterShopStep()) return;
      if (!a.full && !SHED_DEED.payments.includes(a.amount)) return;
      const payment = a.full ? deed.remaining : Math.min(a.amount, deed.remaining);
      if (G.money < payment) return toast(`You need ${loanMoney(payment)} in cash.`);
      spend('shedDeed', payment);
      deed.remaining -= payment;
      updateShedDeedSign();
      toast(deed.remaining ? `Paid ${loanMoney(payment)} to the bank. ${loanMoney(deed.remaining)} left.`
        : 'Main goal complete: the bank loan is paid in full! You can keep running your factory.');
      save(); break;
    }
    case 'recoverLegacyBeltItem':
    case 'recoverRetiredBeltItem': {
      if (session.panel !== 'office' || !G.retiredBeltCargo?.length) return false;
      if (invFull()) { fullMsg(); return false; }
      const it = itemFrom(G.retiredBeltCargo[0]);
      G.retiredBeltCargo.shift();
      toHand(it); save();
      toast(`Recovered one ${stageName(it)} from the retired conveyor.`); return true;
    }
    case 'buildGridBelt': {
      const lock=gridBeltBlock();
      if(lock){toast(lock);return false;}
      const path=a.path,error=routeProblem(path);
      if(error||path.length<FACTORY_GRID.minCells||freeBelts().length>=FACTORY_GRID.maxBelts){
        toast(error||(path.length<FACTORY_GRID.minCells?'Draw a belt at least one metre long.':'No more free belts can be placed.'));return false;
      }
      const players=gridPlayers();
      if(path.some(p=>playerOnGrid(p,players,.64))){toast('Keep the route clear of all players before building.');return false;}
      if(availableBeltTiles()<path.length){toast('Not enough unpacked conveyor tiles. Order more on the office computer.');return false;}
      const rec={id:Math.max(0,...freeBelts().map(b=>b.id))+1,path:path.map(p=>[...p]),items:[]};
      G.beltTiles=availableBeltTiles()-path.length;
      (G.gridBelts ||= []).push(rec);mountGridBelt(rec);syncGridHardware();save();
      toast('Conveyor placed. Load the IN end with Q.');return true;
    }
    case 'moveGridBelt': {
      const b=byBelt.get(a.id),locked=gridBeltMoveBlock(b);
      if(locked){toast(locked);return false;}
      if(!validTile(a.start))return false;
      const [x0,z0]=b.rec.path[0], dx=a.start[0]-x0,dz=a.start[1]-z0;
      const path=b.rec.path.map(([x,z])=>[x+dx,z+dz]);
      const problem=routeProblem(path,b.cols);
      const players=gridPlayers();
      if(problem||path.some(p=>playerOnGrid(p,players,.64))){
        toast(problem||'Keep the route clear of all players before placing the conveyor.');return false;
      }
      const rec=b.rec;unmountGridBelt(b);rec.path=path;mountGridBelt(rec);syncGridHardware();save();
      return true;
    }
    case 'removeGridBelt': {
      const b=byBelt.get(a.id),locked=gridBeltMoveBlock(b);
      if(locked){toast(locked);return false;}
      G.beltTiles=availableBeltTiles()+b.rec.path.length;
      unmountGridBelt(b);G.gridBelts=freeBelts().filter(x=>x.id!==a.id);save();
      toast('Conveyor tiles returned to the crate by the office.');return true;
    }
    case 'useGridBelt': {
      const b=byBelt.get(a.id), port=b?.ports.find(p=>p.side===a.side);
      if(!port||Math.hypot(P.x-port.x,P.z-port.z)>2.05)return false;
      if(a.side==='in'){
        if(!session.carry.length)return toast('Bring something to the IN end.');
        if(!beltRoom(b,0))return toast('The infeed is occupied.');
        const it=session.carry.shift();resetChips(it);it.inside=false;addGridItem(b,0,it);save();return true;
      }
      const o=endItem(b);
      if(!o||o.item.armFlight)return toast('Nothing is ready at this pickup yet.');
      if(invFull())return fullMsg();
      b.queue.shift();toHand(o.item);b.end.visible=false;save();return true;
    }
    case 'moveGridArm': {
      const arm=gridArms().find(r=>r.id===a.id),block=moveGridArmProblem(arm,a.base);
      if(block){toast(block);return false;}
      if(!sameTile(a.base,arm.base)){
        arm.base=[...a.base];delete arm.pick;delete arm.drop;delete arm.source;
      }
      syncGridHardware();save();return true;
    }
    case 'programGridArm': {
      const r=gridArms().find(r=>r.id===a.id);
      if(!r)return false;
      const plan=gridArmPlan(a.pick,a.drop,r.id,r.base,a.source);
      if(plan.error){toast(plan.error);return false;}
      r.pick=[...a.pick];
      if(a.source)r.source=copyStationAddress(a.source);else delete r.source;
      r.drop=a.drop.kind==='station'?{kind:'station',...copyStationAddress(a.drop)}:{kind:'belt',id:a.drop.id,tile:[...a.drop.tile]};
      syncGridHardware();save();toast('Robot arm programmed.');return true;
    }
    case 'removeGridArm': {
      if(gridArmVisualBusy(a.id))return toast('Wait for the arm to finish.');
      const r=gridArms().find(r=>r.id===a.id);
      if(!r)return false;
      stockArm(r.sensor,1);
      G.gridArms=gridArms().filter(r=>r.id!==a.id);syncGridHardware();save();
      toast('Robot arm stored. Place it again from Grid logistics on the office computer.');return true;
    }
    case 'placeStoredArm': {
      const sensor=a.sensor===true;
      if(!gridArmOpen()||!storedArms(sensor))return false;
      if(!unpackGridArm(sensor)){toast('No room for the arm near the office. Clear the floor there and try again.');return false;}
      stockArm(sensor,-1);save();
      toast('Robot arm placed near the office. Move it in Build Mode, then program it.');return true;
    }
    case 'gridArmSensor': {
      const r=gridArms().find(r=>r.id===a.id),c=price(TRANSFER_ARMS.sensorPrice);
      if(!gridArmOpen()||!r||r.sensor||!hasResearch('variety_sorting')||G.money<c||gridArmVisualBusy(r.id))return false;
      spend('equipment',c);r.sensor=true;syncGridHardware();save();toast('Sorting sensor installed.');return true;
    }
    case 'gridArmFilter': {
      const r=gridArms().find(r=>r.id===a.id);
      if(!gridArmOpen()||!r?.sensor||!hasResearch('variety_sorting')||a.variety&&!Object.hasOwn(VARIETIES,a.variety))return false;
      r.variety=a.variety||'';save();return true;
    }
    case 'moveFurniture': {
      if(session.moving)return false;
      const f=a.f||s, reset=a.reset===true;
      if(!f?.fixtureId)return false;
      const p=reset?defaultFurniturePosition(f):(a.position||a.pos);
      const problem=furnitureMoveCheck(f,p,reset);
      if(problem){toast(problem);return false;}
      if(!G.furniturePositions||typeof G.furniturePositions!=='object'||Array.isArray(G.furniturePositions))G.furniturePositions={};
      if(reset)delete G.furniturePositions[f.fixtureId];
      else G.furniturePositions[f.fixtureId]=serialiseFurniturePosition(p);
      applyFurnitureLayout();
      save();toast(reset?`${f.name} returned to its original spot.`:`${f.name} moved.`);
      return true;
    }
    case 'moveStorage': {
      if(!Number.isSafeInteger(a.index)||session.moving)return false;
      const u=storeTargets()[a.index], reset=a.reset===true;
      const p=reset?defaultStoragePosition(a.index):a.position;
      const problem=storageMoveCheck(u,p,P,loose,reset);
      if(problem){toast(problem);return false;}
      if(!G.storagePositions||typeof G.storagePositions!=='object'||Array.isArray(G.storagePositions))G.storagePositions={};
      if(reset)delete G.storagePositions[a.index];
      else G.storagePositions[a.index]=serialiseStoragePosition(p);
      applyStoragePositions();
      save();toast(reset?`${storageName(u)} returned to its original spot.`:`${storageName(u)} moved.`);
      return true;
    }
    case 'moveStation': {
      if (!s || lines[s.line.i]?.st[s.k] !== s || session.moving) return false;
      const p = a.reset ? defaultStationPosition(s) : a.position;
      const problem = stationMoveCheck(s,p,!!a.reset);
      if (problem) { toast(problem); return false; }
      settlePeelerRolls(s); settleSeasonSlides(s); settleFryingVisuals(s);
      for (const it of [s.ready,...s.rdy].filter(Boolean)) { delete it.sliceFall; delete it.boardSweep; }
      for (const {it} of s.toss) scene.remove(it.g);
      s.toss.length = 0;
      if (a.reset) delete s.data.position; else s.data.position = savePosition(p);
      applyManualStationLayout(s);
      save(); toast(a.reset ? `${s.d.name} returned to its original spot.` : `${s.d.name} moved.`);
      return true;
    }
    case 'coopEnter':
      if (session.coopRole) {
        (G.players.p1 ||= {mainPointOffset:0}).cls ||= 'worker';
      }
      break;
    case 'coopRegisterGuest':
      if(!/^p[0-9]+$/.test(a.pid)||a.pid==='p1'||!session.coopRole||
          (session.coopRole==='guest'&&(a.remove||a.pid!==session.pid||session.started)))return false;
      if(a.remove)delete G.players[a.pid];
      else (G.players[a.pid] ||= {mainPointOffset:0}).cls ||= 'worker';
      return true;
    case 'coopSync': if (session.coopRole === 'guest') applyCoopSnapshot(a.snapshot); break;
    case 'work': work(s, a.dt); break;
    case 'seasoningDoseStart': {
      if(!timedSeasoning(s)||!aimedWork(seasoningPart(s,a)))break;
      if(s.seasoningRound?.phase==='sweep')seasoningTap(s,a);
      else startSeasoningRound(s);
      break;
    }
    case 'seasoningDoseEnd': {
      const r=s?.seasoningRound;
      if(releaseSeasoningDose(r,session.pid,s?.prog)==='dose2'){
        s.prog=0;
        if(!r.warned)toast('Now hold and release to add the second seasoning.');
        r.warned=true;
      }
      break;
    }
    case 'seasoningTap': seasoningTap(s,a);break;
    case 'seasoningRescue': seasoningAdjust(s,a.mode,a);break;
    case 'seasoningMode': {
      if(!timedSeasoning(s)||!aimedWork(seasoningPart(s,a))||s.seasoningRound)return;
      if(a.mode==='passes'&&sk('two_pass_sweep'))s.seasonTwoPass=!s.seasonTwoPass;
      if(a.mode==='blend'&&seasoningPartner(s)>=0)s.seasonBlendWanted=!s.seasonBlendWanted;
      break;
    }
    case 'bagTechnique': return bagTechnique(s, a);
    case 'fryTechnique': return fryTechniqueAction(s,a.name,a.setting,a.enabled);
    case 'crank': crank(s, a.now); break;
    case 'peelWorkStart': if (aimedPeeling(s) && !crankTool(s) && s.peelMask) s.peelAwait = false; break;
    case 'washTechnique': return washTechnique(s,a.name);
    case 'peelTechnique': peelTechnique(s, a.step); break;
    case 'sliceRefine': refineSlices(s, a.slicePart); break;
    case 'buySurf': { // Otto: större IN- och OUT-ytor vid stationerna
      const side = a.side, lv = surfLv(s, side) + 1, S = SURFACES[side][lv];
      if (!S || surfPending(s, side)) return;
      const c = price(S.price);
      if (G.money < c) return;
      spend('equipment', c);
      G.orders.push({ kind: 'surf', line: s.line.i, k: s.k, side, lv, eta: G.time + DELIVERY.equipment });
      toast(`Ordered: ${S.n.toLowerCase()} for ${s.d.name}`); save(); break;
    }
    case 'buyStarterTool': {
      const T = s?.data && STARTER_TOOLS[s.d.id];
      if (!T || manualStationLevel(s) !== 1 || starterToolPending(s) || toolPending(s)) return;
      const c = price(T.price);
      if (G.money < c) return;
      spend('equipment', c);
      G.orders.push({ kind: 'starterTool', line: s.line.i, k: s.k, eta: G.time + DELIVERY.equipment });
      toast(`Ordered: ${T.n}`); save(); break;
    }
    case 'buyTool': { // Next 21: handverktyg levereras som utrustning
      if (!s?.data) return;
      const T = nextTool(s), t = s.data.tool; // första verktyget eller nästa, bättre variant
      if (!T || manualStationLevel(s) < 2 || toolPending(s)) return;
      const project=toolResearchRequirement(s);
      if (project) return toast(`Research ${project.n} first.`);
      const c = price(T.price);
      if (G.money < c) return;
      spend('equipment', c);
      G.orders.push({ kind: 'tool', line: s.line.i, k: s.k, lv: t ? (t.lv || 0) + 1 : 0, eta: G.time + DELIVERY.equipment });
      toast(`Ordered: ${T.n.toLowerCase()}`); save(); break;
    }
    case 'fixTool': { // nya delar (blad, rem, lager): verktyget blir som nytt
      const t = s.data.tool, T = TOOLS[s.d.id];
      if (!t || !T || t.w <= 0 || s.data.repairJob) return;
      const c = toolFixCost(s);
      if (G.money < c) return;
      spend('parts', c); t.w = 0; if(s.data.repairTuned)delete s.data.repairTuned.tool;
      toast(`New parts fitted on the ${T.n.toLowerCase()}`); save(); break;
    }
    case 'buy': {
      if (!s || !TIERS[a.t] || a.t < 1 || (s.k === 6 && productOf(s.line.i) === 'chips')) return;
      const block=machineSpaceBlock(s.k,a.t);if(block)return toast(block);
      const project=machineResearchRequirement(s.k,a.t);
      if(project)return toast(project.experimental?'Complete Robotic Handling at the Prototype Bench first.':`Research ${project.n} first.`);
      const c=price(buyCost(s.k,a.t));if(G.money<c)return;
      if(s.k<6){
        const owned=G.lines[s.line.i].st.length-STATIONS.length+(G.machineStock||[]).filter(v=>v?.line===s.line.i).length+G.orders.filter(v=>v.kind==='machine'&&v.k<6&&v.line===s.line.i).length;
        if(owned>=60)return toast('This line has reached its machine storage limit.');
        if(a.t===ROBOTICS_TIER&&!ownsMachineTier(G,s.line.i,s.k,ROBOTICS_TIER-1)&&!ownsMachineTier(G,s.line.i,s.k,ROBOTICS_TIER))return toast('Requires an Industrial machine of this type.');
        const order=allocateMachineOrder(G,{line:s.line.i,k:s.k,tier:a.t,eta:G.time+DELIVERY.machine});
        if(!order)return toast('Machine storage is full.');
        spend('machines',c);G.orders.push(order);
        toast(`Ordered: ${TIERS[a.t].n} ${STATIONS[s.k].name.toLowerCase()} machine. Existing equipment stays.`);save();return true;
      }
      if(a.t<=s.data.tier||pendingMachine(s.line.i,s.k))return;
      if(a.t===ROBOTICS_TIER&&s.data.tier!==ROBOTICS_TIER-1)return;
      spend('machines',c);G.orders.push({kind:'machine',line:s.line.i,k:s.k,tier:a.t,eta:G.time+DELIVERY.machine});save();return true;
    }
    case 'deliver': deliver(); break;
    case 'pickParcels': if(mailboxLayout(PLACE)?mailboxReach(PLACE,P):!officeFurniture?.carried&&officeDistance(P)<=2.35)pickParcels(a.regularOnly===true); break;
    case 'repairAction': repairAction(s,a); break;
    case 'service': service(s, a.dt, a.refillTub ?? null); break;
    case 'stopShakerRefill': stopShakerRefill(s); break;
    case 'seasoningLabTest': {
      if (!labTarget || session.panel !== labTarget || Math.hypot(P.x-labTarget.sx,P.z-labTarget.sz)>2.35
        || !hasResearch('seasoning_ingredients') || !hasResearch('f1')) return;
      const test = blendFeedback(Number(a.ratio),sk('balance_check')?2:sk('taste_test')?1:0);
      const ingredients=FLAVORS.flatMap((f,i)=>f.ingredient?[i]:[]);
      if(!test || ingredients.length!==2) return;
      if(ingredients.some(f=>spiceOf(f)<SEASONING.sampleServings)) return toast('Order Sour Cream and Onion under Seasoning first.');
      for(const f of ingredients)G.stock.spice[f]=spiceOf(f)-SEASONING.sampleServings;
      session.seasoningTests ||= {}; session.seasoningTests[session.pid] = test; save(); break;
    }
    case 'seasoningLabSave': {
      if (!labTarget || session.panel !== labTarget || Math.hypot(P.x-labTarget.sx,P.z-labTarget.sz)>2.35
        || !hasResearch('seasoning_ingredients') || !hasResearch('f1')) return;
      const test=session.seasoningTests?.[session.pid];
      if (!test || test.a !== Number(a.ratio)) return toast('Test the new ratio before saving.');
      G.seasoningBlueprints ||= {};
      G.seasoningBlueprints[SEASONING_BLEND.id]={ ratio:test.a, score:test.score };
      toast('Sour Cream & Onion saved. Order it under Ordering → Seasoning → My Recipes.');
      save(); break;
    }
    case 'buySupply': { // krydda, olja och filter levereras som reservdelar
      const it = a.item, f = +a.f || 0;
      const c = it === 'spice' ? spicePackCost(f) : it === 'oil' ? price(CONSUME.oilPrice) : it === 'filter' ? price(CONSUME.filterPrice) : 0;
      if (!c || G.money < c || (it === 'spice' && !partOpen('flavor',f))) return;
      if (it === 'spice' && f === SEASONING_BLEND.flavor && hasResearch('seasoning_lab') && !G.seasoningLegacyBlend && !savedSeasoningBlend(G)) return toast('Save this blend at the Seasoning Lab before ordering.');
      if (it === 'spice' && spiceRoom() < CONSUME.spicePack) return toast(`No room on the spice shelves (${spiceTotal()} of ${spiceCap()} servings, ${incomingSpice()} on the way). Buy a spice rack under Ordering → Equipment.`); // Next 24
      spend('supplies', c);
      const blend=it==='spice'&&f===SEASONING_BLEND.flavor?savedSeasoningBlend(G):null;
      G.orders.push({ kind: 'supply', item: it, f, ...(blend?{ratio:blend.ratio}:{}), n: it === 'spice' ? CONSUME.spicePack : 1, eta: G.time + DELIVERY.parts + (it === 'spice' ? eventDelay('spice') : 0) }); // Next 25: fast lastskepp försenar kryddor
      toast(`Ordered ${it === 'spice' ? `${CONSUME.spicePack} servings of ${FLAVORS[f].n}` : it === 'oil' ? 'a can of frying oil' : 'an oil filter'}`); save(); break;
    }
    case 'q':
      qAction(s, a.mode, a.look, a.aim, a.slicePart, a.quiet, a.saleRecipe); break;
    case 'reserveBags': if (s?.bagShelf) return shelfQ(s.line,true); break;
    case 'pick': pickTub(s, a.i); break; // Otto 2026-12-15: välj kryddkar med 1/2/3
    case 'step': if(s?.k===4){
      const n=seasonCompartments(s);
      if(n>1 && a.d===1 && seasoningPart(s,a)==='spiceDial'){
        pickTub(s,s.data.sel+seasoningDialHop(s));
      }else pickTub(s,s.data.sel+a.d);
      break;
    } else break; // styrkorset vänster/höger
    case 'pack': { // håll in E vid packbordet: ett steg i taget i jämn takt (eller tryck E för att gå snabbare)
      const line = a.line;
      if (!packCanE(line)) return;
      const pk = packState(line);
      pk.acc += a.dt * workSpeed() * skillSpeed('bag');
      if (pk.acc >= CARTON.packHold / 3) packStep(line); // tre E-steg: vika, stänga, tejpa
      break;
    }
    case 'packStep': packStep(a.line); break; // ett tryck på E
    case 'crateMode': if (G.lines[a.line]) { G.lines[a.line].crateMode = a.mode; save(); } break;
    case 'buyPacker': {
      if (PLACE.folded) return toast('Requires a Workshop.');
      const project=packerResearchRequirement();
      if(project)return toast(`Research ${project.n} first.`);
      const l = G.lines[a.line], c = price(CARTON.packerCost);
      if (!l || l.packer || G.money < c) return;
      spend('machines', c); l.packer = true; l.crateMode = 'pack';
      toast(`Carton packer installed on line ${a.line + 1}`); save(); break;
    }
    case 'wholesale': updateWholesale(); break;
    case 'acceptOffer': {
      if (!wholesaleOpen()) return;
      const i = G.offers.findIndex((o) => o.id === a.id);
      const o = G.offers[i];
      if (!activeOffer(o) || G.deals.length >= WHOLESALE.maxAccepted) return;
      G.deals.push(G.offers.splice(i, 1)[0]); save(); break;
    }
    case 'counterOffer': {
      const o=G.offers.find(x=>x.id===a.id);
      if (!sk('counteroffer') || !activeOffer(o)) return;
      const terms=counterTerms(o);
      if (!terms) return;
      Object.assign(o,terms);save();
      toast(`Revised terms from ${o.buyer}: delivery by day ${o.due}. Accept the offer to confirm it.`);
      break;
    }
    case 'walkinTake': return lines[a.line] ? walkinTake(lines[a.line]) : null;
    case 'walkinReturn': if (lines[a.line]) walkinReturn(lines[a.line], a.bags); break;
    case 'sellLoose': { // överskottskartonger till lokala köpare, sämsta nivån först
      if (!wholesaleOpen()) return;
      const c = G.cartons[a.rid], n = Math.min(a.n || 1, cartonsOf(a.rid), looseLeft());
      if (!c || n < 1) return;
      const q = c.q, r = recipeById(a.rid), pct = takeCartons(a.rid, n);
      const pay = salePrice(n * CARTON.size * bagPrice(0.9, recipeMult(r)) * LOOSE_CARTON.pay * marketMult(a.rid) * rawSellMult(r) * (0.8 + 0.2 * q) * gradePrice(pct));
      G.loose = { day: gameDay(), n: looseToday() + n };
      earn(pay); G.sold += n * CARTON.size; addSale(a.rid, n * CARTON.size, null, marketMult(a.rid));
      const who = LOOSE_CARTON.buyers[Math.floor(Math.random() * LOOSE_CARTON.buyers.length)];
      toast(`${who} bought ${n} carton${n > 1 ? 's' : ''} of ${r.n} for ${money(pay)}`);
      save(); break;
    }
    case 'deliverDeal': { // grossisten betalar när kartongerna levereras
      const i = G.deals.findIndex((d) => d.id === a.id), d = G.deals[i];
      if (!d || gameDay() > d.due || cartonsOf(d.rid, d.minG || 1) < d.n) return;
      const q = G.cartons[d.rid].q, pct = takeCartons(d.rid, d.n, d.minG || 1), pay = salePrice(Math.round(d.ppc * d.n * (0.8 + 0.2 * q) * gradePrice(pct)));
      G.deals.splice(i, 1);
      earn(pay); G.sold += d.n * CARTON.size; addSale(d.rid, d.n * CARTON.size, null, marketMult(d.rid));
      const before = Object.keys(BUYERS).filter(orderBuyerOpen);
      G.rep = Math.min(100, G.rep + WHOLESALE.repWin);
      G.orderRepPeak = Math.max(G.orderRepPeak, G.rep);
      const unlocked = Object.keys(BUYERS).filter(id => orderBuyerOpen(id) && !before.includes(id));
      toast(`${d.buyer} paid ${money(pay)} for ${d.n} carton${d.n > 1 ? 's' : ''}. Reputation ${G.rep}.` +
        (unlocked.length ? ` New buyer: ${unlocked.map(id => BUYERS[id].n).join(', ')}!` : ''));
      if (unlocked.length) G.nextOffer = Math.min(G.nextOffer, G.time);
      gainXp('sell',SKILL.xpHand*d.n);
      save(); break;
    }
    case 'move': {
      if(PLACE.next!==SHED_EXPANSION.to&&G.lines.some(l=>l.st.length>STATIONS.length))return toast('Store your independent machines before moving premises.');
      if (freeBelts().length || gridArms().length) return toast('Dismantle free belts and store robot arms before moving premises. They come with you.'); // Maskinerna och färdiga påsar följer med; övriga varor blir potatis igen.
      const nx = PREMISES[PLACE.next], cost = nx && price(nx.price);
      if (!nx || G.money < cost || session.moving) return;
      const block = extensionBlock();
      if (block) return toast(block);
      if (session.coopRole) {
        if (session.coopRole!=='host' || session.pid!=='p1') return false;
        const draft=stageCoopPremisesMove(PLACE.next,cost);
        if (!draft || !session.coopSavePremises?.(draft)) return toast('Could not save this move. The factory has not moved.');
        session.moving = nx.name;
        setTimeout(() => location.reload(), 650);
        return true;
      }
      spend('building', cost);
      if (G.premises === SHED_EXPANSION.from) {
        // Samma lokal efter omladdning: behåll bänkar, varor på golvet, kassa, lådor och position.
        for (const l of lines) if (l) for (const c of l.cust?.list || []) {
          if (!c.paid && c.bags.length) { walkinReturn(l, c.bags); c.bags = []; }
        }
        G.premises = SHED_EXPANSION.to;
        save();
        session.moving = nx.name;
        setTimeout(() => location.reload(), 650);
        break;
      }
      const { carry, floor, back } = goodsForMove();
      for (const it of [...session.carry, ...loose]) scene.remove(it.g);
      session.carry.length = 0; loose.length = 0; restored = false; // annars sparas de en gång till (bänkarna och bandet räknades in ovan)
      G.floor = floor; G.benches = []; G.players[session.pid].carry = carry;
      for (const l of lines) if (l) {
        G.benches.push({ i: l.i, st: [], crate: l.crate.concat(l.cust?.list.filter(c => !c.paid).flatMap(c => c.bags.map(b => b.c)) || []), box: boxOf(l) });
      }
      if (back) addPotatoes('russet', back, potatoQ('russet'));
      for (const l of G.lines) for (const st of l.st) delete st.position;
      delete G.storagePositions;
      delete G.furniturePositions;
      G.premises = PLACE.next;
      save();
      session.moving = nx.name;
      setTimeout(() => location.reload(), 900);
      break;
    }
    case 'buyFloor': {
      const current=floorLevel(G.flooring), lv=a.lv, floor=FLOORING[lv];
      if (!floor || lv !== current + 1 || session.moving || session.coopRole === 'guest') return;
      const cost=price(floor.price);
      if (G.money < cost) return;
      spend('building', cost);
      G.flooring=lv;
      updateMainFloor();
      toast(`Installed: ${floor.n} · +${Math.round((floor.speed-1)*100)}% movement speed indoors.`);
      save(); break;
    }
    case 'buyCarry': { // bärredskap: korg, trälåda
      const lv = a.lv, c = CARRY[lv];
      if (!c || lv <= G.equip.carry || G.orders.some((o) => o.kind === 'carry' && o.lv === lv) || G.money < price(c.price)) return; // nivåerna kan beställas var för sig
      spend('equipment', price(c.price));
      G.orders.push({ kind: 'carry', lv, eta: G.time + DELIVERY.equipment });
      if (G.intro && lv === 1) G.intro.basketOrdered = true;
      toast(`Ordered: ${c.n.toLowerCase()}`); save(); break;
    }
    case 'buyBulkModule':
    case 'buyBulkBeltPack':
    case 'buyBulkSupply': {
      if(session.panel!=='office'||!bulkUnlocked(G))return false;
      const tier=a.tier??2;
      if(type==='buyBulkModule'){const requirement=bulkTierRequirement(G,tier);if(requirement)return toast(requirement);}
      const module=type==='buyBulkModule'&&Object.hasOwn(BULK_MACHINES,a.module)?bulkSpec(a.module,tier):null;
      const supply=type==='buyBulkSupply'&&BULK_STOCK.includes(a.item)?BULK_SUPPLIES[a.item]:null;
      const d=module||supply||(type==='buyBulkBeltPack'?BULK_BELT_PACK:null);
      if(!d)return false;
      const b=G.bulk ||= newFactoryBulk();
      if(module&&b.nodes.length+Object.values(b.inventory).reduce((n,v)=>n+v,0)+G.orders.filter(o=>o.kind==='bulkModule').length>=28)return toast('Bulk module storage is full.');
      const cost=price(d.price);
      if(G.money<cost)return toast('Not enough cash for this order.');
      spend(module?'machines':supply?'supplies':'equipment',cost);
      const o=module?{kind:'bulkModule',module:a.module,tier}:supply?{kind:'bulkSupply',item:a.item}:{kind:'bulkBeltPack'};
      G.orders.push({...o,eta:G.time+DELIVERY.equipment});toast('Ordered '+orderName(o)+'. Collect it at the delivery point.');save();return true;
    }
    case 'machineBuild': {
      if(session.panel||(!session.factoryEdit&&!a.remote)||!validMachineId(a.id))return false;
      const owned=findOwnedMachine(G,a.id), stock=machineStockEntry(G,a.id),target=owned&&lines[owned.line]?.st[owned.slot];
      if(a.command==='place'){
        if(!stock)return false;
        const problem=machinePlacementProblem(stock.k,a.position,P,session.coopPlacementPlayers?.()||[],loose);
        if(problem)return toast(problem);
        const info=placeOwnedMachine(G,a.id,a.position);if(!info)return false;
        buildOwnedMachine(lines[info.line],info.slot);save();return true;
      }
      if(!target||owned.data.machineId!==a.id)return false;
      const connected=gridArms().some(r=>[r.source,r.drop?.kind==='station'&&r.drop].some(p=>p?.machineId===a.id));
      if(connected)return toast('Disconnect the robot arm first.');
      if(a.command==='move'){
        if(Math.hypot(target.x-P.x,target.z-P.z)>8.8)return toast('Move closer to the machine first.');
        const problem=machinePlacementProblem(target.k,a.position,P,session.coopPlacementPlayers?.()||[],loose,target);
        if(problem)return toast(problem);
        target.data.position={...a.position};applyManualStationLayout(target);save();return true;
      }
      if(a.command==='stow'){
        if(Math.hypot(target.x-P.x,target.z-P.z)>3.5||stationItems(target).length||target.data.repairJob||target.svc>0)return toast('Empty the machine and finish servicing before storing it.');
        if(!releaseOwnedMachine(G,a.id,{keep:true}))return false;
        disposeOwnedMachine(lines[owned.line],owned.slot);save();return true;
      }
      return false;
    }
    case 'bulkBuild': {
      if(!bulkUnlocked(G)||!G.bulk||session.panel||(!session.factoryEdit&&!a.remote))return false;
      if(a.version!==G.bulk.version)return toast('The bulk layout changed. Aim and try again.');
      const b=G.bulk,n=b.nodes.find(n=>n.id===a.id),from=b.nodes.find(n=>n.id===a.from),to=b.nodes.find(n=>n.id===a.to);
      const [x,z]=validBulkCell(a.cell)?worldBulkCell(a.cell):[Infinity,Infinity];
      if(['place','move'].includes(a.command)){
        if(a.command==='move'&&!n)return false;
        if(!validBulkCell(a.cell)||Math.hypot(P.x-x,P.z-z)>5.9||bulkPlacementBlocked(a.cell,gridPlayers(),loose))return toast('Choose clear floor within reach. Step out of the footprint.');
      }else if(a.command==='connect'){
        if(!from||!to||!bulkNodeReach(to,P,4.0))return false;
      }else if(a.command==='disconnect'){
        const e=b.edges.find(e=>e.id===a.id);
        if(!e||!e.path.some(p=>{const [x,z]=worldBulkCell(p);return Math.hypot(P.x-x,P.z-z)<4.0;}))return false;
      }else if(a.command==='stow'){
        if(!n||!bulkNodeReach(n,P,4.0))return false;
      }else return false;
      const result=bulkBuild(b,a.command,a,bulkBlockedCells());
      if(result.message)toast(result.message);
      if(result.ok)save();return result.ok;
    }
    case 'bulkOperate': {
      if(!bulkUnlocked(G)||!G.bulk||session.panel)return false;
      const b=G.bulk,n=b.nodes.find(m=>m.id===a.id);
      if(!n||!bulkNodeReach(n,P))return false;
      let r;
      if(a.command==='load'){
        if(n.kind!=='intake')return false;
        const spec=bulkNodeSpec(n),max=Math.min(spec.batch*2,potStock('russet'),spec.buffer-n.input);
        if(max<=0)return toast('Intake full or no Russet potatoes in storage.');
        const loadedBefore=b.loaded;
        b.stock.potatoes=max;r=bulkAct(b,'load',{id:n.id,qty:max});b.stock.potatoes=0;
        if(r.ok){
          // Debitera den mängd som faktiskt accepterades i maskinens IN.
          const accepted=b.loaded-loadedBefore;
          let left=accepted;for(const bin of G.potatoBins){for(let i=bin.length-1;i>=0&&left>0;i--)if(bin[i].v==='russet'){bin.splice(i,1);left--;}}
          syncPotatoTotals(G);G.today.used=(G.today.used||0)+accepted;
        }
      }else if(a.command==='collect'){
        if(n.kind!=='dispatch')return false;
        r=bulkAct(b,'collect',{id:n.id});
        if(r.ok){
          const qty=b.cartons;b.cartons=0;
          const c=G.cartons.classic||={n:0,q:0,gs:{}};
          c.q=(c.q*c.n+BULK_QUALITY.q*qty)/(c.n+qty);c.n+=qty;c.gs||={};
          c.gs[BULK_QUALITY.grade]=(c.gs[BULK_QUALITY.grade]||0)+qty;
          r.message=`Collected ${qty} Classic Salted cartons. Sell them under Sales → Orders or Export.`;
        }
      }else if(a.command==='run'){
        if(n.kind!=='intake')return false;
        r=bulkAct(b,'run',{value:!b.running});
      }else if(a.command==='flush'){
        if(n.kind!=='intake')return false;
        r=bulkAct(b,'flush',{value:!b.flush});
      }else if(a.command==='toggle'){
        r=bulkAct(b,'toggle',{id:n.id});
      }else if(a.command==='service'){
        r=bulkAct(b,'service',{id:n.id});
      }else return false;
      if(r.message)toast(r.message);
      if(r.ok)save();return r.ok;
    }
    case 'buyGridBeltPack': {
      if (session.panel !== 'office' || !BELT_PACK_SIZES.includes(a.n)) return false;
      const block = gridBeltBlock(), c = beltPackPrice(a.n);
      if (block || G.money < c) { toast(block || `You need ${money(c)}.`); return false; }
      spend('equipment', c);
      G.orders.push({ kind: 'gridBeltPack', n: a.n, eta: G.time + DELIVERY.equipment });
      toast(`Ordered ${a.n} conveyor tiles. Unpack the parcel at the ${deliveryLocation()} when it arrives.`);
      save(); return true;
    }
    case 'buyGridArm': {
      if (session.panel !== 'office') return false;
      const block = gridArmOrderBlock(), c = price(TRANSFER_ARMS.price);
      if (block || G.money < c) { toast(block || `You need ${money(c)}.`); return false; }
      spend('equipment', c);
      G.orders.push({ kind: 'gridArm', eta: G.time + DELIVERY.equipment });
      toast(`Robot arm ordered. Unpack it at the ${deliveryLocation()} when it arrives.`);
      save(); return true;
    }
    case 'buyPack': { // ryggsäck, går att ha samtidigt som korg eller låda
      const lv = a.lv, c = BACKPACKS[lv];
      if (!c || lv <= (G.equip.pack || 0) || G.orders.some((o) => o.kind === 'pack' && o.lv === lv) || G.money < price(c.price)) return;
      spend('equipment', price(c.price));
      G.orders.push({ kind: 'pack', lv, eta: G.time + DELIVERY.equipment });
      toast(`Ordered: ${c.n.toLowerCase()}`); save(); break;
    }
    case 'buyPart': { // reservdelar beställs styckvis och levereras efter DELIVERY.parts sekunder
      const p = PARTS[a.part], n = a.n || 1;
      if (!p || !machinePartUsers(a.part).length) return;
      const cost = partPrice(a.part) * n;
      if (G.money < cost) return;
      spend('parts', cost);
      G.orders.push({ kind: 'part', part: a.part, n, eta: G.time + DELIVERY.parts });
      toast(`Ordered ${n} × ${p.n.toLowerCase()} for ${money(cost)}`); save(); break;
    }
    case 'upgrade': {
      if (s.k === 6 && productOf(s.line.i) === 'chips') return;
      const c = price(upgradeCost(s.k, s.data.tier, s.data.lvl));
      if (!isAuto(s) || s.data.lvl >= MAX_LEVEL || G.money < c) return;
      spend('machines', c); s.data.lvl++; drawSign(s);
      toast(`${STATIONS[s.k].name} upgraded to level ${s.data.lvl + 1}`); save(); break;
    }
    case 'recipe': { // välj vad en linje tillverkar. Varor som redan är på väg behåller sitt recept.
      const l = G.lines[a.line];
      if (!l || !owns(a.id)) return;
      l.recipe = a.id; l.plan = partsOf(recipeById(a.id));
      toast(`Line ${a.line + 1} is set up for ${recipeById(a.id).n}`); save(); break;
    }
    case 'plan': { // Otto 2026-12-14: ställ in en del av linjens plan (potatis, snitt, fritering, krydda, påse)
      const l = G.lines[a.line];
      if (!l || !RPARTS.includes(a.k)) return;
      const v = a.k === 'flavor' ? +a.v : a.v;
      if (!partOpen(a.k, v) && !(a.k === 'flavor' && FLAVORS[v] && FLAVORS[v].none)) return;
      l.plan = { ...planOf(a.line), [a.k]: v };
      const r = recipeFor(l.plan);
      if (a.k === 'cut') { toast(`The slicer on line ${a.line + 1} now makes ${CUTS[v].n.toLowerCase()} cut slices`); save(); break; }
      if (a.k === 'fry') { toast(`The fryer on line ${a.line + 1} now makes ${FRIES[v].n.toLowerCase()} chips (${+fryIdeal(r).toFixed(1)} s in the oil)`); save(); break; }
      toast(owns(r.id) ? `Line ${a.line + 1} is set up for ${r.n}` : `Line ${a.line + 1} is set up for something new. Make a bag to discover it!`); save(); break;
    }
    case 'product': { // Next 26: ställ om linjen till en annan produkt. Linjen måste vara tom.
      const l = G.lines[a.line], line = lines[a.line], p = a.t;
      if (!l || !line || !PRODUCTS[p] || !productVisible(p) || productOf(a.line) === p) return;
      const block = productBlock(p);
      if (block) return toast(`${PRODUCTS[p].n}: ${block.toLowerCase()}`);
      if (lineBusy(line)) return toast(`Empty line ${a.line + 1} first: nothing may be left on the benches, tables, belt or in the tank.`);
      l.product = p;
      for (const s of line.st) { s.d = stationDef(a.line, s.k); drawSign(s); }
      toast(`Line ${a.line + 1} now makes ${PRODUCTS[p].n.toLowerCase()}`); save(); break;
    }
    case 'license': { // Next 26: licens för en produkt, t.ex. bränneri för vodka
      const P = PRODUCTS[a.t], c = P && P.license ? price(P.license) : 0;
      if (!c || !productVisible(a.t) || (G.licenses || []).includes(a.t) || G.money < c) return;
      spend('licences', c); G.licenses = (G.licenses || []).concat(a.t);
      toast(`Bought a licence for ${P.n.toLowerCase()}. Pick it for a line under Production.`); save(); break;
    }
    case 'varieties': { // Otto: nya sorter när kraven är nådda
      G.varieties = G.varieties || [];
      for (const v of Object.keys(VARIETY_UNLOCK)) if (!G.varieties.includes(v) && varietyReady(v)) {
        G.varieties.push(v);
        toast(`New potato unlocked: ${VARIETIES[v].n}! Order it under Ordering and pick it for a line under Production.`);
      }
      save(); break;
    }
    case 'unlockNode': { // Next 29: lås upp en Skills-nod med poäng ur färdighetens eget träd
      const n = nodeById(a.id), block = n && nodeBlock(n);
      if (!n || block) { if (block && block !== 'Unlocked') toast(block); return; }
      const p = me(); p.nodes = p.nodes || []; p.nodes.push(n.id);
      toast(`Unlocked ${n.n}: ${n.d}`); save(); break;
    }
    case 'cellarTransfer': {
      const i=a.i,part=a.part;
      if(!['in','out'].includes(part)||!cellarReach(G,P,i,part))return false;
      G.cellar ||= emptyCellar();
      const rec=cellarRec(G,i);
      const d=extraDef(i);
      if(d&&rec?.phase==='in'&&part==='in'){
        const k=session.carry.findIndex(it=>cellarAccepts(i,it)),n=1+(rec.extra?.length||0);
        if(k>=0&&n<extraCapacity(G,d)){
          const it=session.carry.splice(k,1)[0];(rec.extra ||= []).push(itemRec(it));clearCoopItem(it);save();toast('Loaded '+(n+1)+'/'+extraCapacity(G,d)+' batches.');return true;
        }
      }
      if(part==='out'||rec?.phase==='in'){
        if(!rec||rec.phase!==(part==='out'?'out':'in'))return toast('Nothing to collect here yet.');
        if(invFull())return fullMsg();
        const it=itemFrom(rec.item);if(d&&rec.extra?.length)G.cellar[i]={phase:rec.phase,item:rec.extra[0],extra:rec.extra.slice(1)};else G.cellar[i]=null;toHand(it);save();
        toast('Collected '+stageName(it)+'.');return true;
      }
      if(rec)return toast('This station is occupied. Collect the OUT tray first.');
      const k=session.carry.findIndex(it=>cellarAccepts(i,it));
      if(k<0)return toast('Bring '+CELLAR_MATERIALS[i]+' to the IN tray.');
      const it=session.carry.splice(k,1)[0],item=itemRec(it);
      clearCoopItem(it);G.cellar[i]={phase:'in',item,...(d?{extra:[]}:{})};save();
      toast('Loaded the IN tray. Aim at the work area and press E.');return true;
    }
    case 'mashSkill': {
      if(cellarAdminTarget(G,P)?.backroom!=='bench')return false;
      const n=MASH_NODES.find(n=>n.id===a.id),p=me(),block=mashSkillBlock(n,p,G);
      if(block)return toast(block);
      (p.mashNodes ||= []).push(n.id);
      const f=G.mashFactory ||= mashDefault();
      if(!f.learned.includes(n.id))f.learned.push(n.id);
      toast('Learned '+n.name+'.');save();return true;
    }
    case 'mashResearch': {
      if(cellarAdminTarget(G,P)?.backroom!=='bench'||!Number.isInteger(a.tier))return false;
      const block=mashResearchBlock(G,a.tier);if(block)return toast(block);
      const f=G.mashFactory ||= mashDefault(),d=MASH_TIERS[a.tier-1];
      spend('research',d.researchPrice);f.research={tier:a.tier,until:G.time+12+a.tier*4};
      toast('Research started: '+d.research+'.');save();return true;
    }
    case 'mashResearchDone': {
      const f=G.mashFactory,r=f?.research;
      if(!cellarActive(G)||!r||G.time<r.until)return false;
      if(!f.done.includes(r.tier))f.done.push(r.tier);
      f.research=null;toast('New equipment available at the Backroom Computer.');save();return true;
    }
    case 'mashOrder': {
      if(cellarAdminTarget(G,P)?.backroom!=='computer'||!Number.isInteger(a.tier))return false;
      const block=mashOrderBlock(G,a.tier);if(block)return toast(block);
      const f=G.mashFactory ||= mashDefault(),d=MASH_TIERS[a.tier-1];
      spend('equipment',d.price);f.order={tier:a.tier,until:G.time+12};
      toast('Equipment ordered. Collect and install when it arrives.');save();return true;
    }
    case 'mashInstall': {
      if(cellarAdminTarget(G,P)?.backroom!=='computer')return false;
      const f=G.mashFactory,r=f?.order;
      if(!r||r.tier!==a.tier||G.time<r.until||r.tier!==f.tier+1)return false;
      if(cellarRec(G,0))return toast('Clear Cook & Mash before installing equipment.');
      f.tier=r.tier;f.order=null;toast('Installed '+MASH_TIERS[f.tier-1].name+'.');save();return true;
    }
    case 'cellarMash': {
      if(!cellarReach(G,P,0,'work'))return false;
      const r=cellarRec(G,0)?.mash;if(!r)return false;
      if(a.kind==='select'&&mashSelect(r,a.d)){save();return true;}
      if(a.kind==='correct'){
        if(!mashCorrect(r,me()))return toast('No correction available for this zone.');
        save();return true;
      }
      return false;
    }
    case 'convertSkill': {
      if(cellarAdminTarget(G,P)?.backroom!=='bench')return false;
      const n=CONVERT_NODES.find(n=>n.id===a.id),p=me(),block=convertSkillBlock(n,p,G);
      if(block)return toast(block);
      (p.convertNodes ||= []).push(n.id);
      const f=G.convertFactory ||= convertDefault();
      if(!f.learned.includes(n.id))f.learned.push(n.id);
      toast('Learned '+n.name+'.');save();return true;
    }
    case 'convertResearch': {
      if(cellarAdminTarget(G,P)?.backroom!=='bench'||!Number.isInteger(a.tier))return false;
      const block=convertResearchBlock(G,a.tier);if(block)return toast(block);
      const f=G.convertFactory ||= convertDefault(),d=CONVERT_TIERS[a.tier-1];
      spend('research',d.researchPrice);f.research={tier:a.tier,until:G.time+12+a.tier*4};
      toast('Research started: '+d.research+'.');save();return true;
    }
    case 'convertResearchDone': {
      const f=G.convertFactory,r=f?.research;
      if(!cellarActive(G)||!r||G.time<r.until)return false;
      if(!f.done.includes(r.tier))f.done.push(r.tier);
      f.research=null;toast('New equipment available at the Backroom Computer.');save();return true;
    }
    case 'convertOrder': {
      if(cellarAdminTarget(G,P)?.backroom!=='computer'||!Number.isInteger(a.tier))return false;
      const block=convertOrderBlock(G,a.tier);if(block)return toast(block);
      const f=G.convertFactory ||= convertDefault(),d=CONVERT_TIERS[a.tier-1];
      spend('equipment',d.price);f.order={tier:a.tier,until:G.time+12};
      toast('Equipment ordered. Collect and install when it arrives.');save();return true;
    }
    case 'convertInstall': {
      if(cellarAdminTarget(G,P)?.backroom!=='computer')return false;
      const f=G.convertFactory,r=f?.order;
      if(!r||r.tier!==a.tier||G.time<r.until||r.tier!==f.tier+1)return false;
      if(cellarRec(G,1))return toast('Clear Conversion Tank before installing equipment.');
      f.tier=r.tier;f.order=null;toast('Installed '+CONVERT_TIERS[f.tier-1].name+'.');save();return true;
    }
    case 'cellarConvert': {
      if(!cellarReach(G,P,1,'work'))return false;
      const r=cellarRec(G,1)?.convert;if(!r)return false;
      if(a.kind==='select'&&convertSelect(r,a.d)){save();return true;}
      if(a.kind==='correct'){
        if(!convertCorrect(r,me()))return toast('No correction available for this zone.');
        save();return true;
      }
      return false;
    }
    case 'cellarOrderAccept': {
      if(cellarAdminTarget(G,P)?.backroom!=='computer'||!Number.isSafeInteger(a.id))return false;
      if(!acceptCellarOrder(G.cellarSales,a.id,G.time))return false;
      toast('Order accepted. Prepare the required cartons.');save();return true;
    }
    case 'cellarOrderStage': {
      if(cellarAdminTarget(G,P)?.backroom!=='computer'||!Number.isSafeInteger(a.id))return false;
      if(!stageCellarOrder(G.cellarSales,G.cellarPacking,a.id))return toast('Not enough qualifying packed cartons.');
      toast('Order ready at the pickup area.');save();return true;
    }
    case 'cellarSalesTick': {
      if(!cellarActive(G))return false;
      const s=G.cellarSales ||= emptyCellarSales(),r=tickCellarSales(s,G.time);
      if(!r.changed)return false;
      if(r.payout)earn(r.payout);
      if(r.notice)toast(r.notice+(r.payout?' '+money(r.payout):''));
      save();return true;
    }
    case 'extraSkill': {
      const d=extraDef(a.i);if(!d||cellarAdminTarget(G,P)?.backroom!=='bench')return false;
      const n=d.nodes.find(n=>n.id===a.id),p=me(),block=extraSkillBlock(d,n,p,G);
      if(block)return toast(block);
      (p[d.key+'Nodes'] ||= []).push(n.id);
      G.cellarExtras ||= extraDefaults();const f=G.cellarExtras[d.key];
      if(!f.learned.includes(n.id))f.learned.push(n.id);
      toast('Learned '+n.name+'.');save();return true;
    }
    case 'extraResearch': {
      const d=extraDef(a.i);if(!d||cellarAdminTarget(G,P)?.backroom!=='bench'||!Number.isInteger(a.tier))return false;
      const block=extraResearchBlock(G,d,a.tier);if(block)return toast(block);
      G.cellarExtras ||= extraDefaults();const f=G.cellarExtras[d.key],t=d.tiers[a.tier-1];
      spend('research',t.researchPrice);f.research={tier:a.tier,until:G.time+12+a.tier*4};
      toast('Research started: '+t.research+'.');save();return true;
    }
    case 'extraResearchDone': {
      const d=extraDef(a.i),f=d&&G.cellarExtras?.[d.key],r=f?.research;
      if(!cellarActive(G)||!r||G.time<r.until)return false;
      if(!f.done.includes(r.tier))f.done.push(r.tier);f.research=null;
      toast('New equipment available at the Backroom Computer.');save();return true;
    }
    case 'extraOrder': {
      const d=extraDef(a.i);if(!d||cellarAdminTarget(G,P)?.backroom!=='computer'||!Number.isInteger(a.tier))return false;
      const block=extraOrderBlock(G,d,a.tier);if(block)return toast(block);
      G.cellarExtras ||= extraDefaults();const f=G.cellarExtras[d.key],t=d.tiers[a.tier-1];
      spend('equipment',t.price);f.order={tier:a.tier,until:G.time+12};toast('Equipment ordered.');save();return true;
    }
    case 'extraInstall': {
      const d=extraDef(a.i);if(!d||cellarAdminTarget(G,P)?.backroom!=='computer')return false;
      const f=G.cellarExtras?.[d.key],r=f?.order;
      if(!r||r.tier!==a.tier||G.time<r.until||r.tier!==f.tier+1)return false;
      if(cellarRec(G,d.idx))return toast('Clear '+d.name+' before installing equipment.');
      f.tier=r.tier;f.order=null;toast('Installed '+d.tiers[f.tier-1].name+'.');save();return true;
    }
    case 'cellarExtraCorrect': {
      const d=extraDef(a.i);if(!d||!cellarReach(G,P,a.i,'work'))return false;
      const r=cellarRec(G,a.i)?.extraRound;if(!r)return false;
      if(!extraCorrect(d,r,me(),G.time))return toast('No correction available.');
      save();return true;
    }
    case 'cellarStart': {
      const i=a.i;
      if(!cellarReach(G,P,i,'work'))return false;
      const rec=cellarRec(G,i),d=extraDef(i);
      if(i===4&&!rec&&session.carry.some(it=>it.cellarStep===5&&it.stage===5))return packBackroomBottles();
      if(d&&rec?.phase==='work'&&rec.extraRound){
        const r=rec.extraRound,p=me();
        if(i===2){
          if(fermentationFinish(r,p,d,G.time))return completeExtra(d,rec,session.pid);
          if(fermentationCheck(r,p,d,G.time)){toast('Checkpoint inspected.');save();return true;}
          return toast('Batch in progress. Inspect near a checkpoint.');
        }
        if(nextCue(r)<0)return completeExtra(d,rec,session.pid);
        cueTap(d,r,p,G.time);save();return true;
      }
      if(i===0&&rec?.phase==='work'&&rec.mash){
        if(mashComplete(rec.mash))return completeMash(rec,session.pid);
        mashStroke(rec.mash,me());save();return true;
      }
      if(i===1&&rec?.phase==='work'&&rec.convert){
        if(convertComplete(rec.convert))return completeConvert(rec,session.pid);
        convertTap(rec.convert,me());save();return true;
      }
      if(rec?.phase!=='in')return toast(rec?.phase==='work'?'Batch in progress.':rec?.phase==='out'?'Collect the OUT tray.':'Load the IN tray first.');
      if(i===0){
        const tier=mashFactory(G).tier;
        if(tier<5)G.cellar[0]={phase:'work',item:rec.item,mash:newMashRound(tier)};
        else G.cellar[0]={phase:'work',item:rec.item,until:G.time+CELLAR_STATIONS[0].seconds,mashActor:session.pid};
      }else if(i===1){
        const tier=convertFactory(G).tier;
        if(tier<5)G.cellar[1]={phase:'work',item:rec.item,convert:newConvertRound(tier,rec.item.id||0)};
        else G.cellar[1]={phase:'work',item:rec.item,until:G.time+CELLAR_STATIONS[1].seconds,convertActor:session.pid};
      }else if(d){
        const tier=extraFactory(G,d).tier,extra=rec.extra||[];
        G.cellar[i]=tier<5?{phase:'work',item:rec.item,extra,extraRound:newExtraRound(d,tier,G.time)}:{phase:'work',item:rec.item,extra,until:G.time+CELLAR_STATIONS[i].seconds,extraActor:session.pid};
      }else G.cellar[i]={phase:'work',item:rec.item,until:G.time+CELLAR_STATIONS[i].seconds};
      save();return true;
    }
    case 'cellarFinish': {
      const i=a.i;
      if(!cellarActive(G)||!CELLAR_STATIONS[i]||!cellarDue(G,i))return false;
      const rec=cellarRec(G,i);
      if(i===0)return completeMash(rec,rec.mashActor||session.pid,!!rec.mashActor);
      if(i===1)return completeConvert(rec,rec.convertActor||session.pid,!!rec.convertActor);
      const d=extraDef(i);if(d)return completeExtra(d,rec,rec.extraActor||session.pid,!!rec.extraActor);
      const item={st:CELLAR_STAGES[i+1],q:rec.item.q,fl:UNSALTED,rid:'vodka',cellarStep:i+1};
      if(Number.isSafeInteger(rec.item.id))item.id=rec.item.id;
      G.cellar[i]={phase:'out',item};
      if(i===4)toast('A potato vodka bottle is ready at the Bottling Bench.');
      save();return true;
    }
    case 'rumourRead': {
      if(!dialogueAvailable(G,session.pid))return;
      G.rumour.dialogueRead=true;save();break;
    }
    case 'rumourNote': {
      if(!noteDue(G))return;
      G.rumour.stage='note';save();break;
    }
    case 'excavateBunker': {
      if(G.rumour?.stage!=='surveyed'||!G.field?.shelter||bunkerBuilt(G)||G.rumour.excavateAt!=null||!bunkerReach(hatchTarget,P))return;
      const c=price(BUNKER.price);
      if(G.money<c)return toast(`You need ${money(c)} to excavate this space.`);
      spend('building',c);
      G.rumour.excavateAt=G.time+BUNKER.buildSeconds;
      toast('Underground construction has started.');save();break;
    }
    case 'bunkerExcavated': {
      if(!bunkerBuildDue(G))return;
      G.rumour.bunkerLevel=1;delete G.rumour.excavateAt;updateBunker(FIELD.shelter,P);
      toast('The field shed is ready. Open its floor hatch.');save();break;
    }
    case 'bunkerReveal': {
      if(!bunkerBuilt(G)||!bunkerContains(G,P.x,P.z)||G.rumour.revealed)return;
      G.rumour.revealed=true;
      toast('A new operation: Potato Vodka. More instructions will follow.');save();break;
    }
    case 'startResearch': { // Next 29: ett Research-projekt i taget, kostar pengar och tar tid
      const r = researchById(a.id), R0 = research(), c = r ? price(r.price) : 0;
      if (!r || R0.done.includes(r.id) || R0.active || !researchVisible(r)) return;
      if(r.secretSurvey && (session.panel!=='office'||officeDistance(P)>2.35||!surveyVisible(G)))return;
      if (r.id === GRID_BELT_RESEARCH && !logisticsWorkshop()) return toast('Requires a Workshop.');
      if (r.experimental && (!prototypeTarget || session.panel !== prototypeTarget ||
        Math.hypot(P.x-prototypeTarget.sx,P.z-prototypeTarget.sz)>2.35))
        return toast('Start that project at the Prototype Bench.');
      if (!r.experimental && session.panel?.prototypeBench) return;
      if (G.money < c) { toast(`You need ${money(c)}`); return; }
      if (c) spend('research', c);
      if (!G.research) G.research = R0;
      G.research.active = r.seconds == null ? { id: r.id, end: G.time + r.days * DAY_LENGTH }
        : { id: r.id, endMs: Date.now() + r.seconds * 1000 };
      toast(`Research started: ${r.n}. Ready in ${researchDurationLabel(r)}.`); save(); break;
    }
    case 'researchDone': {
      const R0 = G.research, r = R0 && R0.active && researchById(R0.active.id);
      if (!r || researchRemaining(R0.active) > 0) return;
      R0.done.push(r.id); R0.active = null;
      if(r.secretSurvey&&surveyVisible(G)){
        G.rumour.stage='surveyed';
        toast('Underground Storage research complete. The field shed is ready for excavation.');
        save();break;
      }
      if (r.id === 'seasoning_lab') {
        if(hasResearch('f1'))G.seasoningLegacyBlend=true; // Gamla upplåsningar behåller butiksköpet.
        const lab = mountSeasoningLab();
        toast(lab ? 'Seasoning Lab ready! Look for the workbench near the office.' : 'Seasoning Lab unlocked. It needs a free spot near the office.');
        save(); break;
      }
      if (r.id === 'prototype_bench') {
        mountPrototypeBench();
        toast('Prototype Bench ready! Use it in the Workshop to open Experimental research.');
        save(); break;
      }
      if (r.id === 'wholesaleorders') {
        G.nextOffer = G.time;
        updateWholesale();
        toast('Research done: Wholesale Orders! Check Sales → Orders for offers.');
        save(); break;
      }
      // Otto 2026-12-14: delarna används direkt. Ställ in linjen under Production och upptäck nya recept.
      const next = r.id === GRID_BELT_RESEARCH ? ' Order conveyor tiles under Ordering → Equipment → Machines.' : r.id === 'robotic_handling' ? ' Order robot arms under Ordering → Equipment → Machines.' : r.farmSite ? ' Available under Ordering → Equipment → Farm.' : r.id === SHED_EXPANSION.research ? ' Extend the shed under Ordering → Equipment → Premises.' : r.equipment ? ' Find the new equipment under Ordering → Equipment.' : r.part ? (r.part[0] === 'flavor' ? ' Buy the seasoning under Ordering → Seasoning and refill the shaker: the chips get that flavour.' : ' Choose it at its station or under Production.')
        : r.eff === 'fries' || r.eff === 'vodka' ? ' Switch a line to it under Production.' : '';
      toast(`Research done: ${r.n}!${next}`);
      // En ny gren kan redan uppfylla nivåkravet när föregående projekt blir klart.
      for (const child of RESEARCH) if (!r.experimental && !child.experimental && (child.parent || SLICING_RESEARCH[child.id]?.parent) === r.id && researchVisible(child) && !R0.seen.includes(child.id) && !R0.done.includes(child.id)) {
        R0.seen.push(child.id); toast(`New idea: ${child.n}! Start it under Research on the office computer.`);
      }
      save(); break;
    }
    case 'testRecipe': { // testköket: kombinera kända delar till ett eget recept och se vad marknaden tycker
      const kp = knownParts(), r = a.r;
      if (G.sold < TEST_KITCHEN.unlockSold || G.money < price(TEST_KITCHEN.cost)) return;
      if (!kp.variety.includes(r.variety) || !kp.cut.includes(r.cut) || !kp.fry.includes(r.fry) || !kp.flavor.includes(r.flavor) || !kp.bag.includes(r.bag)) return;
      spend('recipes', price(TEST_KITCHEN.cost));
      const nr = { id: 'own' + (G.custom.length + 1), n: safeRecipeName(a.name) || `House recipe ${G.custom.length + 1}`, variety: r.variety, cut: r.cut, fry: r.fry, flavor: r.flavor, bag: r.bag, own: true };
      nr.demand = marketDemand(nr);
      G.custom.push(nr); G.recipes.push(nr.id);
      toast(`${nr.n}: the market rates it ${Math.round(nr.demand * 100)} %`); save(); break;
    }
    case 'line': {
      if(G.bulk?.nodes.length)return toast('Reconfigure the bulk equipment before adding another standard line.');
      if (lines.some(hasManualLayout)) return toast(layoutOrderBlock());
      if (freeBelts().length || gridArms().length) return toast('Build the fixed lines first, then place free belts and grid arms.');
      const i = G.lines.length;
      if (i >= LINE_Z.length || G.money < price(LINE_COST[i])) return;
      spend('building', price(LINE_COST[i])); G.lines.push(newLine()); buildLine(i);
      toast(`Line ${i + 1} built!`); save(); break;
    }
    case 'buyPotatoes': {
      const pack = POTATO_PACKS[a.i], v = VARIETIES[a.variety] ? a.variety : 'russet';
      if (!pack) return;
      const sup = supplierOpen(a.sup) ? a.sup : G.supplier;
      const err = orderPotatoes(v, pack.n, packCost(pack.price, v, sup), sup, 'Ordered');
      if (err) { toast(err); return; }
      if (G.intro && v === 'russet' && pack.n === 10) G.intro.russetOrdered = true;
      save(); break;
    }
    case 'newDay': {
      const b = dailyBills();
      for (const k in b) if (b[k]) spend(k, b[k]);
      const total = Object.values(b).reduce((x, y) => x + y, 0);
      const t = G.today, out = Object.values(t.out).reduce((x, y) => x + y, 0);
      G.days.push({ day: t.day, income: t.income, expenses: out, used: t.used || 0 });
      closeMarketDay(t.day);
      G.shopSales = emptyShopSales();
      if (dayInSeason() === 1) toast(`${seasonOf().n} begins. ${seasonOf().plant ? '' : 'The ground is frozen, no planting until spring. '}${seasonOf().id === 'autumn' && badHarvest() ? 'Poor harvest this year: potatoes cost more.' : ''}`);
      if (G.days.length > 14) G.days.shift();
      G.today = newLedger(gameDay());
      toast(`Day ${gameDay()} begins. Rent and bills paid: ${money(total)}`);
      for (const c of G.contracts) { // kontrakten levererar varje morgon
        const err = orderPotatoes(c.v, c.n, contractCost(c), c.sup, null);
        if (err) toast(`Contract delivery from ${SUPPLIERS[c.sup].n} skipped: ${err.toLowerCase()}`);
      }
      save(); autosave(); break;
    }
    case 'autoBuy': autoBuy(); break;
    case 'buySpiceRack': {
      if (!canBuySpiceRack(a.id)) return;
      spend('equipment', price(SPICE_RACKS[a.id].price));
      G.orders.push({ kind: 'srack', id: a.id, eta: G.time + DELIVERY.equipment });
      toast(`Ordered a ${SPICE_RACKS[a.id].n.toLowerCase()}`); save(); break;
    }
    case 'buyAnnex': {
      const block = annexBlock();
      if (block) return toast(block + ' before adding a stockroom.');
      if (G.annex || annexPending() || G.money < price(ANNEX.price)) return;
      spend('building', price(ANNEX.price));
      G.orders.push({ kind: 'annex', eta: G.time + ANNEX.build });
      toast(`Builders are putting up a ${ANNEX.n.toLowerCase()}. Ready in about ${ANNEX.build} seconds.`); save(); break;
    }
    case 'buyStorage': {
      if (!canBuyStorage(a.id)) return;
      spend('equipment', price(STORAGE_UNITS[a.id].price));
      G.orders.push({ kind: 'storage', id: a.id, eta: G.time + DELIVERY.equipment });
      toast(`Ordered a ${STORAGE_UNITS[a.id].n.toLowerCase()}`); save(); break;
    }
    case 'exportTick': updateExport(); break;
    case 'buyExport':
      if (G.export || G.money < price(EXPORT.price)) return;
      spend('export', price(EXPORT.price)); G.export = { trucks: 1, trips: [] };
      toast('Export deal signed. Your first truck is waiting.'); save(); break;
    case 'buyTruck':
      if (!G.export || G.export.trucks >= EXPORT.maxTrucks || G.money < price(EXPORT.truckPrice)) return;
      spend('export', price(EXPORT.truckPrice)); G.export.trucks++;
      toast(`New truck. You have ${G.export.trucks}.`); save(); break;
    case 'sendTruck': sendTruck(a.m); break;
    case 'farm': farmWork(a.i,a.dt,a.token); break;
    case 'farmFinish': finishFarm(a.i,a.token,a.cancel===true); break;
    case 'farmControl': farmControl(a.i,a.option); break;
    case 'farmAuto': farmAuto(a.dt); break;
    case 'buyField': {
      if (G.field || G.money < price(FARM.price)) return;
      spend('building', price(FARM.price));
      G.field = { plots: Array.from({ length: FARM.plots }, () => ({ v: null, at: 0 })), v: 'russet', planter: false, harvester: false };
      G.seeds.russet = seedsOf('russet') + FARM.seedPack; // en första pack sättpotatis ingår
      buildFarm();
      toast('The field is ready. Go out through the front door.'); save(); break;
    }
    case 'expandField': {
      const f = G.field;
      if (!f || f.plots.length >= FARM.plots + FARM.expandPlots || G.money < price(FARM.expandPrice)) return;
      spend('building', price(FARM.expandPrice));
      for (let k = 0; k < FARM.expandPlots; k++) f.plots.push({ v: null, at: 0 });
      buildFarm(); toast(`The field now has ${f.plots.length} plots`); save(); break;
    }
    case 'buyFarmLand': {
      const f = G.field, c = price(FARM_SITE.landPrice);
      if (!PLACE.shopDivider || !f || f.land || !hasResearch(FARM_SITE.landResearch) || G.money < c) return;
      spend('building', c); f.land = true;
      buildFarm(); toast('Grass extension ready. Your growing plots are unchanged.'); save(); break;
    }
    case 'buyFieldShelter': {
      const f = G.field, c = price(FARM_SITE.shedPrice);
      if (!PLACE.shopDivider || !f?.land || f.shelter || !hasResearch(FARM_SITE.shedResearch) || G.money < c) return;
      spend('building', c); f.shelter = true;
      buildFarm(); toast('Field shed built on the grass extension.'); save(); break;
    }
    case 'buyFarmMachine': {
      const f=G.field,m=FARM_GEAR[a.m];
      if(!f||!m||f[a.m]||G.orders.some(o=>o.kind==='farmGear'&&o.m===a.m)||!hasResearch(m.research)||G.money<price(m.price))return;
      spend('equipment',price(m.price));
      if(mailboxLayout(PLACE)){G.orders.push({kind:'farmGear',m:a.m,eta:G.time+DELIVERY.equipment});toast(`Ordered: ${m.n}. Collect at the mailbox.`);}
      else{f[a.m]=true;buildFarm();toast(`${m.n} installed at the field.`);}
      save();break;
    }
    case 'buySeeds': {
      const v = VARIETIES[a.v] ? a.v : 'russet', c = seedCost(v);
      if (!G.field || G.money < c) return;
      spend('potatoes', c);
      G.orders.push({ kind: 'seeds', v, n: FARM.seedPack, eta: G.time + DELIVERY.parts });
      toast(`Ordered ${FARM.seedPack} ${VARIETIES[v].n} seed potatoes for ${money(c)}`); save(); break;
    }
    case 'fieldVar': if (G.field && VARIETIES[a.v] && partOpen('variety',a.v)) { G.field.v = a.v; save(); } break;
    case 'news': { // Next 25: visa nya nyheter som notis och markera dem som sedda
      for (const e of unseen()) {
        G.news.seen.push(e.key);
        const fx = effectsOf(e).map((x) => `${x.what} ${x.pct === null ? '' : x.up ? 'up' : 'down'}`.trim()).join(', ');
        const soon = phaseOf(e) === 'soon' ? `Coming on day ${e.start}: ` : '';
        toast(`📰 Spud News: ${soon}${headline(e)}. ${fx}. Read more on the office computer (News).`);
      }
      if (G.news.seen.length > 60) G.news.seen = G.news.seen.slice(-40);
      save(); break;
    }
    case 'newsSub': { // Next 25: bättre nyhetsbevakning ger förvarning
      const nx = EVENTS.sub[G.news.sub + 1];
      if (!nx || G.money < price(nx.price)) return;
      spend('building', price(nx.price)); G.news.sub++;
      toast(`${nx.n}: you now hear about events ${nx.warn} day${nx.warn > 1 ? 's' : ''} before they happen`); save(); break;
    }
    case 'upgradeOffice': {
      const nx = OFFICE_LEVELS[G.office + 1];
      if (!nx || G.money < price(nx.price)) return;
      if (G.office===1 && officeFurniture && furnitureAttachmentBlocked(officeFurniture,'clerk'))
        return toast('Clear the space beside the office desk before adding a clerk.');
      spend('building', price(nx.price)); G.office++;
      buildOfficeExtras();
      toast(`Office upgraded: ${nx.n}`); save(); break;
    }
    case 'supplier': if (supplierOpen(a.sup)) { G.supplier = a.sup; save(); } break;
    case 'addRule': {
      if (G.office < 2 || G.rules.length >= AUTO_BUY.maxRules || !VARIETIES[a.v] || !POTATO_PACKS[a.i]) return;
      G.rules.push({ v: a.v, below: Math.max(1, Math.round(a.below)), i: a.i }); G.nextAuto = G.time; save(); break;
    }
    case 'delRule': G.rules.splice(a.i, 1); save(); break;
    case 'addContract': {
      if (G.office < 1 || G.contracts.length >= CONTRACT.max || !supplierOpen(a.sup) || !VARIETIES[a.v] || !CONTRACT.sizes.includes(a.n)) return;
      G.contracts.push({ sup: a.sup, v: a.v, n: a.n });
      toast(`Contract signed: ${a.n} ${VARIETIES[a.v].n} potatoes every morning from ${SUPPLIERS[a.sup].n}`); save(); break;
    }
    case 'cancelContract': G.contracts.splice(a.i, 1); save(); break;
    case 'bankrupt':
      if (!canGoBankrupt()) return;
      G.bankrupt = true; save(); break;
    case 'chooseClass': { // klassen väljs en gång per spelare
      const p = G.players[a.pid || session.pid];
      if (!p || p.cls || !CLASSES[a.cls]) return;
      p.cls = a.cls; save(); break;
    }
    case 'reset': clearSave(); location.reload(); break;
  }
}
