// Färdigheter (Next 14), Skills och Research (Next 29). Bara läsfunktioner; ändringar sker via act() i logic.js.
// Erfarenheten och Skills-noderna är per spelare (G.players[pid].xp och .nodes), Research gäller hela företaget (G.research).
import { G, session } from './state.js';
import { SKILLS, SKILL, SKILL_NODES, RESEARCH, BASE_PARTS, PLACE, PROTOTYPE_BENCH } from './config.js';

export const SKILL_OF_STATION = Object.keys(SKILLS).filter((k) => SKILLS[k].k !== undefined).sort((a, b) => SKILLS[a].k - SKILLS[b].k);
export const SKILL_ORDER = Object.keys(SKILLS); // Washing … Farming, i linjens ordning
export const me = () => G.players[session.pid] || {};
export const xpOf = (sk, p = me()) => (p.xp && p.xp[sk]) || 0;
export const need = (l) => Math.round(SKILL.base * Math.pow(SKILL.growth, l - 1)); // XP från nivå l-1 till l

// Nivå och hur långt man har kommit mot nästa: { lvl, into, next }
export function levelInfo(sk, p = me()) {
  let x = xpOf(sk, p), lvl = 0;
  while (lvl < SKILL.maxLevel && x >= need(lvl + 1)) { x -= need(lvl + 1); lvl++; }
  return { lvl, into: x, next: lvl < SKILL.maxLevel ? need(lvl + 1) : 0 };
}
export const level = (sk, p) => levelInfo(sk, p).lvl;
// Högsta nivån bland alla spelare (Research väcks av företaget, vid co-op räcker det att någon kan).
export const bestLevel = (sk) => Math.max(0, ...Object.values(G.players).map((p) => level(sk, p)));

// ---------- Skills (personliga) ----------
export const nodeById = (id) => SKILL_NODES.find((n) => n.id === id);
export const hasNode = (id, p = me()) => (p.nodes || []).includes(id);
export const sk = (id) => (hasNode(id) ? nodeById(id).v : null); // nodens värde om man har den, annars null
export const spentIn = (s, p = me()) => SKILL_NODES.reduce((a, n) => a + (n.skill === s && hasNode(n.id, p) ? n.pts : 0), 0);
// Extra poäng från upptäckter (G.bonusPts) får användas i vilket träd som helst. Det som ett träd har använt
// utöver sina egna nivåer tas från dem.
export const bonusLeft = (p = me()) => (G.bonusPts || 0) - SKILL_ORDER.reduce((a, s) => a + Math.max(0, spentIn(s, p) - level(s, p)), 0);
export const ownPts = (s, p = me()) => Math.max(0, level(s, p) - spentIn(s, p));
export const ptsFor = (s, p = me()) => ownPts(s, p) + Math.max(0, bonusLeft(p));
export const pointsLeft = (p = me()) => SKILL_ORDER.reduce((a, s) => a + ownPts(s, p), 0) + Math.max(0, bonusLeft(p));
// Synlig i trädet: roten och noderna direkt under det man låst upp. Resten syns inte alls.
export const ownsPeelingTool = () => G.lines.some((line) => !!line?.st?.[1]?.tool);
const needsPeelingTool = (n) => n.skill === 'peel' && n.br === 2;
export const nodeVisible = (n, p = me()) => !n.legacy && (hasNode(n.id, p)
  || ((!needsPeelingTool(n) || ownsPeelingTool()) && (!n.par || hasNode(n.par, p))));
export const nodeKnown = (n, p = me()) => hasNode(n.id, p) || level(n.skill, p) >= n.lvl; // annars visas ???
// Kan spelaren låsa upp noden nu? Returnerar en orsak om inte.
export function nodeBlock(n, p = me()) {
  if (hasNode(n.id, p)) return 'Unlocked';
  if (n.legacy) return 'This legacy skill cannot be purchased';
  if (needsPeelingTool(n) && !ownsPeelingTool()) return 'Install a Crank Peeler first';
  if (n.par && !hasNode(n.par, p)) return `Unlock ${nodeById(n.par).n} first`;
  if (level(n.skill, p) < n.lvl) return `Needs ${SKILLS[n.skill].n} level ${n.lvl}`;
  if (ptsFor(n.skill, p) < n.pts) return `Needs ${n.pts} ${SKILLS[n.skill].n} point${n.pts > 1 ? 's' : ''}`;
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
// Använd en gemensam spärr i butikens kort och köphandlingen. Redan monterade verktyg påverkas inte.
export function peelingToolResearchBlock(s) {
  if (s?.d?.id !== 'skal') return null;
  const tool = s.data.tool;
  if (tool && tool.lv >= 1) return null;
  if (!tool && !hasResearch('crank_peeler') && !ownsPeelingTool()) return 'Complete Crank Peeler under Research → Peeling.';
  if (tool && !hasResearch('big_crank_peeler') && !G.lines.some(line => (line?.st?.[1]?.tool?.lv || 0) >= 1)) return 'Complete Big Crank Peeler under Research → Peeling.';
  return null;
}
export function peelingResearchBlock(r) {
  if (r.peelSkills && !Object.values(G.players).some(p => r.peelSkills.every(id => hasNode(id, p)))) return 'Learn both Quick Turn and Tip Control in Skills.';
  if (r.needsPeelingTool && !ownsPeelingTool()) return 'Install a Crank Peeler first.';
  return null;
}
export const hasEff = (e) => RESEARCH.some((r) => r.eff === e && hasResearch(r.id));
export const effV = (e) => { const r = RESEARCH.find((x) => x.eff === e); return r && hasResearch(r.id) ? r.v : null; };
// Piloten använder befintliga projekt och nivåer. Den räfflade skärningen är nästa steg på snittgrenen.
export const SLICING_RESEARCH = {
  fries: { parent: null, column: 0, hint: 'Something new for the freezer.' },
  thin: { parent: null, column: 1, hint: 'A different kind of cut.' },
  crinkle: { parent: 'thin', column: 1, hint: 'Give the next slice a different shape.' },
};
const savedResearch = (r, state) => state.done.includes(r.id) || state.active?.id === r.id;

// Pågående eller klara projekt i gamla sparningar göms inte om föräldern saknas.
export function researchNodeExposed(r, state = research()) {
  const parent = r.parent || SLICING_RESEARCH[r.id]?.parent;
  return !parent || state.done.includes(parent) || savedResearch(r, state);
}
export const workshopResearch = () => ['workshop','hall'].includes(G.premises);
export function researchKnownAt(r, state, atLevel) {
  if (r.peelSkills || r.needsPeelingTool) return savedResearch(r,state) || !peelingResearchBlock(r);
  if(r.experimental && !savedResearch(r,state) && (!workshopResearch() || !state.done.includes(PROTOTYPE_BENCH.id)))return false;
  if(r.needsWorkshop)return savedResearch(r,state)||workshopResearch();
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
  if (key === 'variety') return (G.varieties || []).includes(v); // Otto: sorterna låses upp med krav
  const r = RESEARCH.find((x) => x.part && x.part[0] === key && x.part[1] === v);
  return !!r && hasResearch(r.id);
}
export const recipeOpen = (r) => ['variety', 'cut', 'fry', 'flavor', 'bag'].every((k) => partOpen(k, r[k]));
