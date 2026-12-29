import {bulkTierResearchReady} from './bulk-tier-research.js';
import {inventorDiscovered,bulkResearchReady} from './bulk-factory-rules.js';
import { surveyVisible, oldVodkaBusiness } from './rumour-rules.js';
// Färdigheter (Next 14), Skills och Research (Next 29). Bara läsfunktioner; ändringar sker via act() i logic.js.
// Erfarenheten och Skills-noderna är per spelare (G.players[pid].xp och .nodes), Research gäller hela företaget (G.research).
import { equipmentToolProject, equipmentMachineProject, equipmentToolStation } from './equipment-research.js';
import { G, session } from './state.js';
import { SKILLS, SKILL, SKILL_NODES, RESEARCH, BASE_PARTS, PLACE, PROTOTYPE_BENCH, FLAVORS } from './config.js';

import { playerProgress, skillProgress, skillWallet } from './skill-progression.js';

export const SKILL_OF_STATION = Object.keys(SKILLS).filter((k) => SKILLS[k].k !== undefined).sort((a, b) => SKILLS[a].k - SKILLS[b].k);
export const SKILL_ORDER = Object.keys(SKILLS); // Washing … Farming, i linjens ordning
export const me = () => G.players[session.pid] || {};
export const levelInfo = (sk, p = me()) => skillProgress(sk, p);
export const mainLevelInfo = (p = me()) => playerProgress(p);
export const level = (sk, p) => levelInfo(sk, p).lvl;
// Högsta nivån bland alla spelare (Research väcks av företaget, vid co-op räcker det att någon kan).
export const bestLevel = (sk) => (session.coopRole==='guest' ? session.coopResearchSummary?.levels?.[sk] : undefined) ?? Math.max(0, ...Object.values(G.players).map((p) => level(sk, p)));

// ---------- Skills (personliga) ----------
export const nodeById = (id) => SKILL_NODES.find((n) => n.id === id);
export const hasNode = (id, p = me()) => (p.nodes || []).includes(id);
export const sk = (id, p = me()) => (hasNode(id,p) ? nodeById(id).v : null); // nodens värde om man har den, annars null
export const pointsLeft = (p = me()) => skillWallet(p);
// Synlig i trädet: roten och noderna direkt under det man låst upp. Resten syns inte alls.
export const ownsPeelingTool = () => G.lines.some((line) => !!line?.st?.[1]?.tool);
export const ownsSlicingTool = () => G.lines.some(line => !!line?.st?.[2]?.tool);
const needsSlicingTool = n => n.skill === 'slice' && n.br === 2;
const needsPeelingTool = (n) => n.skill === 'peel' && n.br === 2;
export const nodeVisible = (n, p = me()) => !n.legacy && (hasNode(n.id, p)
  || ((!needsPeelingTool(n) || ownsPeelingTool()) && (!needsSlicingTool(n) || ownsSlicingTool()) && (!n.par || hasNode(n.par, p))));
export const nodeKnown = (n, p = me()) => hasNode(n.id, p) || level(n.skill, p) >= n.lvl; // annars visas ???
// Kan spelaren låsa upp noden nu? Returnerar en orsak om inte.
export function nodeBlock(n, p = me()) {
  if (hasNode(n.id, p)) return 'Unlocked';
  if (n.legacy) return 'This legacy skill cannot be purchased';
  if (n.needsWashTrough && !G.lines.some(line => !line.st[0].tier && (line.st[0].tool?.lv ?? 0)>=1)) return 'Install a Rinse trough first';
  if (n.needsFryBaskets && !G.lines.some(line => !line.st[3].tier && line.st[3].tool)) return 'Install a fryer with at least two baskets';
  if (n.needsFryFilter && !(G.stock.filters > 0 || G.lines.some(line => line.st[3].filters > 0))) return 'Order a filter before learning this technique';
  if (needsPeelingTool(n) && !ownsPeelingTool()) return 'Install a Crank Peeler first';
  if (needsSlicingTool(n) && !ownsSlicingTool()) return 'Install a Lever Slicer first';
  if(n.research && !hasResearch(n.research)) return `Research ${researchById(n.research)?.n || 'Thin Cut'} first`;
  if (n.extraNode && !hasNode(n.extraNode,p)) return `Unlock ${nodeById(n.extraNode).n} first`;
  if (n.id === 'feel_the_dial' && !G.lines.some(line=>(line?.st?.[4]?.tool?.lv ?? -1)>=1 || line?.st?.[4]?.tier)) return 'Install a seasoning carousel first';
  if (n.par && !hasNode(n.par, p)) return `Unlock ${nodeById(n.par).n} first`;
  if (level(n.skill, p) < n.lvl) return `Needs ${SKILLS[n.skill].n} level ${n.lvl}`;
  if (pointsLeft(p) < n.pts) return `Needs ${n.pts} skill point${n.pts > 1 ? 's' : ''}`;
  return null;
}
export const canUnlockIn = (s, p = me()) => SKILL_NODES.filter((n) => n.skill === s && nodeVisible(n, p) && !nodeBlock(n, p)).length;
// Snabbare handarbete per nivå i färdigheten, gånger fart-noderna (multiplikator på farten).
const SPEED_NODE = { wash: 'quickrinse', peel: 'fastpeel', slice: 'quickknife', fry: 'hothands', season: 'quickshake', bag: 'fastpacker', repair: 'quickfix' }; // Fast harvest gäller bara skörden (logic.js)
export const skillSpeed = (s) => (1 + level(s) * SKILL.speed) * (sk(SPEED_NODE[s]) || 1);

// ---------- Research (företaget) ----------
// Äldre pågående projekt har speltidsdeadline; nya korta projekt använder verklig tid.
export const researchRemaining = (active) => active.endMs == null
  ? active.end - G.time : (active.endMs - Date.now()) / 1000;
export const researchDurationLabel = (r) => r.seconds == null
  ? `${r.days} day${r.days === 1 ? '' : 's'}` : `${r.seconds} sec`;
export const research = () => G.research || { done: [], seen: [], active: null };
export const researchById = (id) => RESEARCH.find((r) => r.id === id);
export const hasResearch = (id) => research().done.includes(id);
// The shop and the authoritative purchase both consult this lookup. Installed
// and in-transit equipment is never modified by adding research requirements.
export function ownsEquipmentTool(id,lv=0) {
  const k=equipmentToolStation(id);
  return k>=0 && G.lines.some(line=>line?.st?.[k]?.tool&&(line.st[k].tool.lv||0)>=lv);
}
export function toolResearchRequirement(s) {
  const id=s?.d?.id, tool=s?.data?.tool, lv=tool?(tool.lv||0)+1:0;
  const project=equipmentToolProject(id,lv);
  return project && !hasResearch(project) && !ownsEquipmentTool(id,lv) ? researchById(project) : null;
}
export function machineResearchRequirement(k,tier) {
  const id=equipmentMachineProject(k,tier);
  return id&&!hasResearch(id)?researchById(id):null;
}
export const packerResearchRequirement=()=>hasResearch('carton_packer')?null:researchById('carton_packer');
export const equipmentResearchParent = r => r.parent || SLICING_RESEARCH[r.id]?.parent;
export const equipmentParentMet=(r,state=research())=>{
  const id=equipmentResearchParent(r);
  return !id || state.done.includes(id) || !!r.priorTool && ownsEquipmentTool(r.priorTool);
};
export function peelingResearchBlock(r) {
  if (r.peelSkills && !factorySkillGate(r,r.peelSkills)) return 'Learn both Quick Turn and Tip Control in Skills.';
  if (r.needsPeelingTool && !ownsPeelingTool()) return 'Install a Crank Peeler first.';
  return null;
}
export const hasEff = (e) => RESEARCH.some((r) => r.eff === e && hasResearch(r.id));
export const effV = (e) => { const r = RESEARCH.find((x) => x.eff === e); return r && hasResearch(r.id) ? r.v : null; };
// Piloten använder befintliga projekt och nivåer. Den räfflade skärningen är nästa steg på snittgrenen.
export const SLICING_RESEARCH = {
  thin: { row: 0, column: 0, hint: 'A different kind of cut.' },
  crinkle: { row: 1, column: 0, parent: 'thin', hint: 'Give the next slice a different shape.' },
  lever_slicer: { row: 0, column: 1, hint: 'A hand press for two potatoes.' },
  multi_blade_slicer: { row: 1, column: 1, hint: 'Several blades in one pass.' },
  batch_hopper: { row: 0, column: 2, hint: 'Load a batch rather than standing by the machine.' },
  twin_cutters: { row: 1, column: 2, hint: 'Two cutting channels in parallel.' },
  fries: { row: 0, column: 3, hint: 'Something new for the freezer.' },
};
const factorySkillGate=(r,need)=>session.coopRole==='guest' && session.coopResearchSummary
  ? session.coopResearchSummary.skills.includes(r.id)
  : Object.values(G.players).some(p=>need.every(id=>hasNode(id,p)));
// Dela endast beslutsunderlaget till Research, inte frånkopplade spelares profiler.
export const coopResearchSummary=()=>({
  levels:Object.fromEntries([...new Set(RESEARCH.map(r=>r.skill))].map(sk=>[sk,bestLevel(sk)])),
  skills:RESEARCH.filter(r=>(r.needsSkills||r.peelSkills) && factorySkillGate(r,r.needsSkills||r.peelSkills)).map(r=>r.id),
});
const savedResearch = (r, state) => state.done.includes(r.id) || state.active?.id === r.id;

// Pågående eller klara projekt i gamla sparningar göms inte om föräldern saknas.
export function researchNodeExposed(r, state = research()) {
  if(r.hiddenInventor&&!inventorDiscovered(G))return false;
  if(r.bulkHallProject&&!savedResearch(r,state)&&!bulkResearchReady(G))return false;
  if(r.discovery==='oven_baked_chips'&&!G.homeOven?.discovered)return false;
  if(r.bulkTierProject&&!savedResearch(r,state)&&!bulkTierResearchReady({...G,research:state},r.bulkTierProject))return false;
  if(r.secretSurvey && !surveyVisible(G))return false;
  if(r.legacyVodka && !oldVodkaBusiness(G))return false;
  if (r.hideBelow && !savedResearch(r,state) && !state.seen.includes(r.id) && bestLevel(r.skill)<r.lvl) return false;
  return equipmentParentMet(r,state) || savedResearch(r,state);
}
export const workshopResearch = () => ['workshop','hall'].includes(G.premises);
export function researchKnownAt(r, state, atLevel) {
  if(r.hiddenInventor)return inventorDiscovered(G)&&G.premises==='hall'&&equipmentParentMet(r,state);
  if(r.bulkHallProject)return savedResearch(r,state)||bulkResearchReady(G);
  if(r.discovery==='oven_baked_chips')return G.homeOven?.discovered===true;
  if(r.secretSurvey)return surveyVisible(G);
  if(r.legacyVodka && !oldVodkaBusiness(G))return false;
  if(r.needsSkills && !savedResearch(r,state) && !factorySkillGate(r,r.needsSkills)) return false;
  if (r.peelSkills || r.needsPeelingTool) return savedResearch(r,state) || !peelingResearchBlock(r);
  if(r.experimental && !savedResearch(r,state) && (!workshopResearch() || !state.done.includes(PROTOTYPE_BENCH.id)))return false;
  if(r.needsWorkshop && !workshopResearch())return savedResearch(r,state);
  if (r.farmSite) return savedResearch(r, state) || (!!PLACE.shopDivider && researchNodeExposed(r, state)
    && (r.farmSite === 'land' ? !!G.field?.land : !!G.field));
  if (r.requiresBasket) return savedResearch(r, state) || (G.premises === 'starter' && G.equip.carry > 0);
  if (r.shopBags !== undefined) return savedResearch(r, state) || G.shopBagsSold >= r.shopBags;
  return savedResearch(r, state) || (researchNodeExposed(r, state) && (state.seen.includes(r.id) || atLevel >= r.lvl || (r.chipPotatoes != null && G.chipPotatoes >= r.chipPotatoes)));
}
export const researchVisible = (r) => researchKnownAt(r, research(), bestLevel(r.skill));
// Är en receptdel upplåst? Grunddelarna har alla, resten kommer från Research.
export function partOpen(key, v) {
  if (BASE_PARTS[key] === v) return true;
  if (key === 'flavor' && FLAVORS[v]?.ingredient) return hasResearch('seasoning_ingredients');
  if (key === 'variety') return (G.varieties || []).includes(v); // Otto: sorterna låses upp med krav
  const r = RESEARCH.find((x) => x.part && x.part[0] === key && x.part[1] === v);
  return !!r && hasResearch(r.id);
}
export const recipeOpen = (r) => ['variety', 'cut', 'fry', 'flavor', 'bag'].every((k) => partOpen(k, r[k]));
