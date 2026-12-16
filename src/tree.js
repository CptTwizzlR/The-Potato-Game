// Next 29 (Otto 2026-12-16): Skills och Research på kontorsdatorn.
// Skills: ett träd i taget, ett per färdighet i linjens ordning. Man bläddrar i sidled (pilarna, A/D, ◀ ▶),
// grannträden syns svagt i kanterna. Trädet ritas uppifrån och ned och får plats utan zoom.
// Noderna är dolda tills man når dem: roten och noderna direkt under det man låst upp syns, ??? tills man har nivån.
// Research: företagets projekt, dolda tills en färdighet når rätt nivå.
// Bara ritning och vy här; upplåsning och projekt sker via act() i logic.js.
import { G } from './state.js';
import { SKILLS, SKILL, SKILL_NODES, SKILL_VIEW as V, RESEARCH, VARIETIES, VARIETY_UNLOCK, DAY_LENGTH, money } from './config.js';
import { SKILL_ORDER, pointsLeft, levelInfo, hasNode, nodeBlock, nodeVisible, nodeKnown, ptsFor, ownPts, bonusLeft, canUnlockIn, research, researchById, researchRemaining, researchDurationLabel, researchVisible, researchNodeExposed, SLICING_RESEARCH, bestLevel, hasResearch, partOpen } from './skills.js';
import { price, act, varietyProgress } from './logic.js';

let cur = 0; // vilket träd som visas (index i SKILL_ORDER)
let sel = null; // vald nod, eller 'root'
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const fmt = (n) => Math.round(n).toLocaleString('en-US');

// Nodernas plats: roten överst i mitten, fart till vänster, kvalitet till höger, en rad per steg nedåt.
const W = V.dx * 2, H = V.dy * 2 + V.h + 12;
const pos = (n) => ({ x: W / 2 + (n.br ? 0.5 : -0.5) * V.dx - V.w / 2, y: 6 + (n.par ? 2 : 1) * V.dy });
const ROOT = { x: W / 2 - V.w / 2, y: 6 };

// Ett träd som HTML. ghost = grannträdet i kanten: bara former, inga knappar.
function treeOf(s, ghost) {
  const nodes = SKILL_NODES.filter((n) => n.skill === s && nodeVisible(n));
  let svg = `<svg class="tlines" width="${W}" height="${H}">`;
  for (const n of nodes) {
    const a = n.par ? pos(SKILL_NODES.find((x) => x.id === n.par)) : ROOT, b = pos(n);
    const x1 = a.x + V.w / 2, y1 = a.y + V.h, x2 = b.x + V.w / 2, y2 = b.y, m = (y1 + y2) / 2;
    svg += `<path class="tl${hasNode(n.id) ? ' own' : ''}${!ghost && sel === n.id ? ' hi' : ''}" d="M${x1},${y1} C${x1},${m} ${x2},${m} ${x2},${y2}"/>`;
  }
  svg += '</svg>';
  const box = (id, p, cls, b, small) => ghost ? `<div class="tn ${cls}" style="left:${p.x}px;top:${p.y}px;width:${V.w}px;height:${V.h}px"><b>${b}</b></div>`
    : `<button class="tn ${cls}${sel === id ? ' sel' : ''}" data-a="tnode" data-t="${id}" style="left:${p.x}px;top:${p.y}px;width:${V.w}px;height:${V.h}px"><b>${b}</b><small>${small}</small></button>`;
  const li = levelInfo(s);
  let h = box('root', ROOT, 'root', esc(SKILLS[s].n), `level ${li.lvl}`);
  for (const n of nodes) {
    const known = nodeKnown(n), own = hasNode(n.id), open = !own && !nodeBlock(n);
    h += box(n.id, pos(n), own ? 'own' : open ? 'open' : 'locked', known ? esc(n.n) : '???', own ? '✓ unlocked' : known ? `${n.pts} point${n.pts > 1 ? 's' : ''}` : 'keep working');
  }
  return `<div class="skt" style="width:${W}px;height:${H}px">${svg}${h}</div>`;
}

function infoHTML(s) {
  const li = levelInfo(s);
  if (!sel || sel === 'root') {
    return `<h4>${SKILLS[s].n}</h4><p class="dim">${SKILLS[s].d}. Doing the work gives experience. Every level makes it ${Math.round(SKILL.speed * 100)} % faster and gives one point for this tree.${s === 'sell' && li.lvl ? ` Sales +${Math.min(SKILL.sellCap * 100, li.lvl * SKILL.sellBonus * 100)} %.` : ''}</p>` +
      '<p class="dim">Click a box to see what it does, click it again to unlock it. New boxes show up as you get better.</p>';
  }
  const n = SKILL_NODES.find((x) => x.id === sel);
  if (!n) return '';
  if (!nodeKnown(n)) return `<h4>???</h4><p class="dim">You are not good enough at ${SKILLS[s].n.toLowerCase()} to know what this is yet. Keep working.</p>`;
  const block = nodeBlock(n);
  return `<h4>${esc(n.n)}</h4><p>${esc(n.d)}</p><p class="dim">${SKILLS[s].n} level ${n.lvl} · ${n.pts} point${n.pts > 1 ? 's' : ''}</p>` +
    (hasNode(n.id) ? '<span class="ok">✓ Unlocked</span>' : block ? `<small class="lock">${block}</small>` : `<button data-a="node" data-t="${n.id}">Unlock · ${n.pts} pt${n.pts > 1 ? 's' : ''}</button>`);
}

export function skillsHTML() {
  const N = SKILL_ORDER.length, s = SKILL_ORDER[cur], prev = SKILL_ORDER[(cur + N - 1) % N], next = SKILL_ORDER[(cur + 1) % N];
  if (sel && sel !== 'root' && !SKILL_NODES.some((n) => n.id === sel && n.skill === s && nodeVisible(n))) sel = null;
  const li = levelInfo(s), pct = li.next ? Math.round((li.into / li.next) * 100) : 100, can = canUnlockIn(s), bl = Math.max(0, bonusLeft());
  // Tydlig rad med totalt antal skill points (Ottos önskemål)
  const tot = pointsLeft();
  let h = `<div class="skpts${tot ? ' has' : ''}">Skill points: <b>${tot}</b>${tot ? '<span>Pick a skill below and unlock a node in its tree.</span>' : '<span>Level up a skill by working to earn more.</span>'}</div>`;
  // färdigheterna som en rad överst: var man är, och var det finns något att låsa upp
  h += '<div class="skdots">' + SKILL_ORDER.map((k, i) => { const c = canUnlockIn(k); return `<button data-a="skgo" data-v="${i}" class="${i === cur ? 'on' : ''}">${SKILLS[k].n}${c ? ` <i class="badge">${c}</i>` : ''}</button>`; }).join('') + '</div>';
  h += `<div class="skview"><div class="skghost l">${treeOf(prev, true)}<span>${SKILLS[prev].n}</span></div><button class="skarrow" data-a="skstep" data-v="-1" title="Previous skill (A or ←)">◀</button>` +
    `<div class="skmain">${treeOf(s)}</div><button class="skarrow" data-a="skstep" data-v="1" title="Next skill (D or →)">▶</button><div class="skghost r">${treeOf(next, true)}<span>${SKILLS[next].n}</span></div>` +
    `<div class="tinfo skinfo">${infoHTML(s)}</div></div>`;
  h += `<div class="skfoot"><b>${SKILLS[s].n}</b> <span class="dim">level ${li.lvl}</span><div class="xpbar"><i style="width:${pct}%"></i></div>` +
    `<small class="dim">${li.next ? `${fmt(li.into)} / ${fmt(li.next)} XP` : 'Max level'} · ${ownPts(s)} point${ownPts(s) === 1 ? '' : 's'} to spend${bl ? ` (+${bl} from discoveries, any tree)` : ''} · ${can ? `<span class="ok">${can} can be unlocked</span>` : 'nothing to unlock right now'}</small></div>`;
  return h;
}
// Signatur för omritning: vald nod och vilket träd som visas.
export const skillsSig = () => [cur, sel];
export function skillClick(id) {
  if (sel === id && id !== 'root') {
    const n = SKILL_NODES.find((x) => x.id === id);
    if (n && nodeKnown(n) && !nodeBlock(n)) act('unlockNode', { id }); // andra klicket låser upp
  }
  sel = id;
}
export function skillStep(d) { const N = SKILL_ORDER.length; cur = (cur + d + N) % N; sel = null; }
export function skillGo(i) { cur = i; sel = null; }

// ---------- Research ----------
const RESEARCH_GROUPS = SKILL_ORDER.filter((skill) => RESEARCH.some((r) => r.skill === skill));
const RESEARCH_HINT = {
  watercycle: 'The washing station might not need a fresh supply every time.',
  compost: 'The scraps from the peeling bench could still be useful.',
  kettle: 'There might be another way to get more crunch.',
  f1: 'Something cool and savoury for the first new blend.',
  f2: 'A warmer note for the seasoning shelf.',
  f3: 'Something fresh from the herb garden.',
  f4: 'A blend inspired by an outdoor cookout.',
  f5: 'A seasoning with a tangy finish.',
  f6: 'A bright blend with a kick.',
  f9: 'A rich blend with a changing market.',
  f7: 'An idea for the premium shelf.',
  maxi: 'A different way to portion the chips.',
  exportcontacts: 'The next customers might be farther away.',
  ownparts: 'What if the workshop could do more than repairs?',
  vodka: 'What else could the harvest become?',
};
let researchGroup = RESEARCH_GROUPS.includes('slice') ? 'slice' : RESEARCH_GROUPS[0];
const researchSelections = {};
export const researchSig = () => [researchGroup, researchSelections[researchGroup], bestLevel(researchGroup)];
export function researchGo(skill) { if (RESEARCH_GROUPS.includes(skill)) researchGroup = skill; }
export function researchClick(id) { researchSelections[researchGroup] = id; }

function researchState(r, current) {
  return hasResearch(r.id) ? 'done' : current === r.id ? 'active' : researchVisible(r) ? 'available' : 'locked';
}
function researchStart(r, current) {
  const c = price(r.price);
  return `<button data-a="research" data-t="${r.id}" ${current || G.money < c ? 'disabled' : ''}>Start · ${money(c)} · ${researchDurationLabel(r)}</button>`;
}

function researchSelection(nodes, status) {
  return nodes.find((r) => r.id === researchSelections[researchGroup]) || nodes.find((r) => status(r) === 'active')
    || nodes.find((r) => status(r) === 'available') || nodes.find((r) => status(r) === 'locked') || nodes[0];
}
function researchNodeHTML(r, st, sel, style = '') {
  const tag = { done: 'Complete', active: 'In progress', available: 'Revealed', locked: `${SKILLS[r.skill].n} level ${r.lvl}` }[st];
  return `<button class="rsNode ${st}${sel ? ' sel' : ''}" aria-pressed="${sel}" data-a="rsnode" data-t="${r.id}"${style}><b>${st === 'locked' ? '???' : esc(r.n)}</b><small>${tag}</small></button>`;
}
function researchDetailsHTML(r, st, current) {
  const details = st !== 'locked'
    ? `<h4>${esc(r.n)}</h4><p>${esc(r.d)}</p>`
    : `<h4>???</h4><p>${esc(SLICING_RESEARCH[r.id]?.hint || RESEARCH_HINT[r.id] || 'A new idea for your factory.')}</p><p class="dim">Reveals at ${SKILLS[r.skill].n} level ${r.lvl}.</p>`;
  const cta = st === 'available' ? researchStart(r, current)
    : st === 'active' ? '<span class="ok">Research in progress</span>'
    : st === 'done' ? '<span class="ok">✓ Complete</span>' : '';
  return `<div class="tinfo rsDetails">${details}${cta}</div>`;
}
function researchTreeRoot(skill) {
  return `<div class="rsNode rsRoot"><b>${SKILLS[skill].n}</b><small>Start</small></div>`;
}
function slicingResearchHTML(projects, current, status) {
  const nodes = projects.filter((r) => researchNodeExposed(r)), selected = researchSelection(nodes, status);
  const root = { x: 50, y: 83 };
  const pos = (r) => {
    const n = SLICING_RESEARCH[r.id];
    return { x: n.column ? 76 : 24, y: n.parent ? 17 : 51 };
  };
  const paths = nodes.map((r) => {
    const parent = SLICING_RESEARCH[r.id].parent, from = parent ? pos(researchById(parent)) : root, to = pos(r);
    const mid = (from.y + to.y) / 2;
    return `<path class="${status(r)}" d="M${from.x} ${from.y} C${from.x} ${mid}, ${to.x} ${mid}, ${to.x} ${to.y}"/>`;
  }).join('');
  const buttons = nodes.map((r) => researchNodeHTML(r, status(r), r === selected,
    ` style="grid-column:${SLICING_RESEARCH[r.id].column ? 3 : 1};grid-row:${pos(r).y === 17 ? 1 : 2}"`)).join('');
  return `<div class="rsTreeView"><div class="rsBoard"><div class="rsBranches"><span>Products</span><span>Cuts</span></div>
    <div class="rsTree" role="group" aria-label="Slicing research tree, starting at the bottom">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>
      ${researchTreeRoot('slice')}${buttons}
    </div></div>${researchDetailsHTML(selected, status(selected), current)}</div>`;
}
function levelResearchHTML(skill, projects, current, status) {
  // Visa bara närmaste dolda nivå. Det är en presentationsregel, inte ett krav på att köpa projekt i ordning.
  const nextLevel = Math.min(...projects.filter((r) => status(r) === 'locked').map((r) => r.lvl));
  const tiers = new Map();
  for (const r of projects) {
    if (status(r) === 'locked' && r.lvl !== nextLevel) continue;
    if (!tiers.has(r.lvl)) tiers.set(r.lvl, []);
    tiers.get(r.lvl).push(r);
  }
  const rows = [...tiers.entries()].sort(([a], [b]) => a - b).map(([, nodes]) => nodes);
  const selected = researchSelection(rows.flat(), status);
  return `<p class="dim rsGuide">Revealed ideas can be researched in any order.</p>
    <div class="rsTreeView rsLevelView"><div class="rsBoard rsLevels" role="group" aria-label="${SKILLS[skill].n} research tree, starting at the bottom">
      <div class="rsTier">${researchTreeRoot(skill)}</div>
      ${rows.map((nodes) => `<div class="rsTier">${nodes.map((r) => researchNodeHTML(r, status(r), r === selected)).join('')}</div>`).join('')}
    </div>${researchDetailsHTML(selected, status(selected), current)}</div>`;
}

export function researchHTML() {
  const act0 = research().active, group = researchGroup, skillName = SKILLS[group].n;
  const projects = RESEARCH.filter((r) => r.skill === group), status = (r) => researchState(r, act0?.id);
  let h = '<h3>Research</h3><p class="dim">Pick a skill to discover what your factory can learn. Research costs money and takes time. One project at a time.</p>';
  h += '<div class="seg rsGroups" role="group" aria-label="Research skills">' + RESEARCH_GROUPS.map((skill) => {
    const label = SKILLS[skill].n;
    return `<button data-a="rsgroup" data-t="${skill}" class="${skill === group ? 'on' : ''}" aria-pressed="${skill === group}">${label}</button>`;
  }).join('') + '</div>';
  const active = act0 && researchById(act0.id);
  if (active) {
    const r = active, left = Math.max(0, researchRemaining(act0)), short = act0.endMs != null;
    const tot = short ? r.seconds : r.days * DAY_LENGTH;
    const eta = short ? `${Math.ceil(left)} sec` : left >= DAY_LENGTH ? `${(left / DAY_LENGTH).toFixed(1)} days` : `${Math.ceil(left / 60)} min`;
    h += `<div class="tinfo"><h4>In progress: ${esc(r.n)}</h4><p class="dim">${esc(r.d)}</p><div class="pb"><i style="width:${Math.round((1 - left / tot) * 100)}%"></i></div><small class="dim">Ready in about ${eta}</small></div>`;
  }
  h += `<h4 class="rsTitle">${skillName} research <small>Level ${bestLevel(group)}</small></h4>`;
  h += group === 'slice' ? slicingResearchHTML(projects, act0?.id, status) : levelResearchHTML(group, projects, act0?.id, status);
  // Otto: nya potatissorter låses upp med sålda påsar, rykte och kontrollerade potatisar (ett huvudkrav, två mindre)
  const KN = { sold: 'Bags sold', rep: 'Reputation', checked: 'Potatoes checked at the scale' };
  h += '<h3>New potatoes</h3><p class="dim">New kinds of potato open up as your business grows. Each has one main goal and two smaller ones. Reach all three.</p>';
  for (const v of Object.keys(VARIETY_UNLOCK)) {
    const done = partOpen('variety', v);
    h += `<h4>${VARIETIES[v].n} ${done ? '<span class="ok">✓ Unlocked</span>' : ''}</h4><p class="dim">${VARIETIES[v].d}</p>`;
    if (!done) h += '<table class="fin">' + varietyProgress(v).map((r) => `<tr><td>${r.main ? '<b>' + KN[r.k] + '</b> <small class="dim">main goal</small>' : KN[r.k]}</td><td>${fmt(Math.min(r.have, r.need))} / ${fmt(r.need)}<div class="pb"><i style="width:${Math.round(Math.min(1, r.have / r.need) * 100)}%"></i></div></td></tr>`).join('') + '</table>';
  }
  return h;
}
// Finns det ett projekt man kan starta nu? (för fliken)
export const researchReady = () => !research().active && RESEARCH.some((r) => researchVisible(r) && !hasResearch(r.id) && G.money >= price(r.price));

// Tangentbordet: A/D eller pilarna bläddrar mellan träden när Skills-vyn är öppen.
export function initTree() {
  addEventListener('keydown', (e) => {
    const d = e.code === 'KeyA' || e.code === 'ArrowLeft' ? -1 : e.code === 'KeyD' || e.code === 'ArrowRight' ? 1 : 0;
    if (!d || e.repeat) return;
    if (document.querySelector('#pBody .skview')) { skillStep(d); e.stopPropagation(); }
    else if (e.target.closest?.('.rsGroups') && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
      const by = RESEARCH_GROUPS.indexOf(e.target.dataset.t);
      const next = RESEARCH_GROUPS[(by + d + RESEARCH_GROUPS.length) % RESEARCH_GROUPS.length];
      document.querySelector(`.rsGroups [data-t="${next}"]`)?.focus();
      e.preventDefault(); e.stopPropagation();
    }
  }, true);
}
