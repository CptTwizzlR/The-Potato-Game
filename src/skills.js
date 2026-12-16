// Färdigheter och research tree (Next 14). Bara läsfunktioner; ändringar sker via act() i logic.js.
// Erfarenheten är per spelare (G.players[pid].xp), trädets noder gäller hela företaget (G.tree).
import { G, session } from './state.js';
import { SKILLS, SKILL, SKILL_TREE, BASE_PARTS, TREE_MAP } from './config.js';

export const SKILL_OF_STATION = Object.keys(SKILLS).filter((k) => SKILLS[k].k !== undefined).sort((a, b) => SKILLS[a].k - SKILLS[b].k);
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
export const totalLevels = (p = me()) => Object.keys(SKILLS).reduce((a, sk) => a + level(sk, p), 0);
// Next 23: upptäckter kan ge extra poäng (G.bonusPts). De gäller företaget, så varje spelare får dem.
export const pointsLeft = (p = me()) => totalLevels(p) + (G.bonusPts || 0) - (p.spent || 0);

export const hasNode = (id) => (G.tree || []).includes(id);
export const hasEff = (e) => SKILL_TREE.some((n) => n.eff === e && hasNode(n.id));
export const nodeById = (id) => SKILL_TREE.find((n) => n.id === id);

// Är en receptdel upplåst? Grunddelarna har alla, resten kommer från trädet.
export function partOpen(key, v) {
  if (BASE_PARTS[key] === v) return true;
  if (key === 'variety') return (G.varieties || []).includes(v); // Otto: sorterna låses upp med krav, inte i trädet
  const n = SKILL_TREE.find((x) => x.part && x.part[0] === key && x.part[1] === v);
  return !!n && hasNode(n.id);
}
export const recipeOpen = (r) => ['variety', 'cut', 'fry', 'flavor', 'bag'].every((k) => partOpen(k, r[k]));

// Kan den här spelaren låsa upp noden nu? Returnerar en orsak om inte.
export function nodeBlock(n) {
  if (hasNode(n.id)) return 'Unlocked';
  const par = parentOf(n.id); // Next 23: noden ritas under en annan nod i trädet, den måste vara upplåst först
  if (par && nodeById(par) && !hasNode(par)) return `Unlock ${nodeById(par).n} first`;
  if (level(n.skill) < n.lvl) return `Needs ${SKILLS[n.skill].n} level ${n.lvl}`;
  if (pointsLeft() < n.pts) return `Needs ${n.pts} skill point${n.pts > 1 ? 's' : ''}`;
  return null;
}
// Föräldern i trädets graf (TREE_MAP.pos), eller null.
export const parentOf = (id) => (TREE_MAP.pos[id] && TREE_MAP.pos[id][2]) || null;
// Snabbare handarbete per nivå i färdigheten (multiplikator på farten).
export const skillSpeed = (sk) => 1 + level(sk) * SKILL.speed;
