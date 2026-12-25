// Ren beräkning av personlig progression, gemensam för sparmigrering och Skills.
import { SKILLS, SKILL, SKILL_NODES } from './config.js';

export const need = (lv) => Math.round(SKILL.base * Math.pow(SKILL.growth, lv - 1));
export const xpOf = (skill, player) => player?.xp?.[skill] || 0;

export function progressAtXp(x) {
  let lvl = 0;
  while (lvl < SKILL.maxLevel && x >= need(lvl + 1)) {
    x -= need(lvl + 1); lvl++;
  }
  return { lvl, into: x, next: lvl < SKILL.maxLevel ? need(lvl + 1) : 0 };
}
export const skillProgress = (skill, player) => progressAtXp(xpOf(skill, player));

export function playerProgress(player) {
  const hasMash = !!player?.xp?.mash || !!player?.mashNodes?.length;
  const skillLevels = Object.keys(SKILLS).reduce((sum, skill) => sum + skillProgress(skill, player).lvl, 0) + (hasMash ? skillProgress('mash',player).lvl : 0);
  const perLevel = SKILL.perPlayerLevel, earned = Math.floor(skillLevels / perLevel);
  return { level: 1 + earned, into: skillLevels % perLevel, perLevel, earned,
    max: skillLevels === SKILL.maxLevel * (Object.keys(SKILLS).length+(hasMash?1:0)) };
}

export function legacyPointOffset(player, bonusPoints = 0) {
  // Behåll exakt samma oanvända saldo, inklusive gammal upptäcktsbonus.
  // Sparade noder kostar inte en gång till och gamla nivåer ger inte dubbla poäng.
  const have = new Set(player.nodes || []);
  let remaining = 0, spent = 0, bonusUsed = 0;
  for (const skill of Object.keys(SKILLS)) {
    const lv = skillProgress(skill, player).lvl;
    const cost = SKILL_NODES.reduce((sum,n) => sum + (n.skill === skill && have.has(n.id) ? n.pts : 0), 0);
    spent += cost;
    remaining += Math.max(0, lv - cost);
    bonusUsed += Math.max(0, cost - lv);
  }
  remaining += Math.max(0, bonusPoints - bonusUsed);
  return remaining + spent - playerProgress(player).earned;
}
export function skillWallet(player) {
  const have = new Set(player.nodes || []);
  const spent = SKILL_NODES.reduce((sum,n) => sum + (have.has(n.id) ? n.pts : 0), 0) + new Set(player.mashNodes||[]).size;
  return Math.max(0, playerProgress(player).earned + (player.mainPointOffset || 0) - spent);
}
