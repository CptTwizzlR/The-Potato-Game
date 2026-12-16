// Next 29 (Otto 2026-12-16): Skills och Research på kontorsdatorn.
// Skills: ett träd i taget, ett per färdighet i linjens ordning. Man bläddrar i sidled (pilarna, A/D, ◀ ▶),
// grannträden syns svagt i kanterna. Trädet ritas uppifrån och ned och får plats utan zoom.
// Noderna är dolda tills man når dem: roten och noderna direkt under det man låst upp syns, ??? tills man har nivån.
// Research: företagets projekt, dolda tills en färdighet når rätt nivå.
// Bara ritning och vy här; upplåsning och projekt sker via act() i logic.js.
import { G } from './state.js';
import { SKILLS, SKILL, SKILL_NODES, SKILL_VIEW as V, RESEARCH, VARIETIES, VARIETY_UNLOCK, DAY_LENGTH, money } from './config.js';
import { SKILL_ORDER, pointsLeft, levelInfo, hasNode, nodeBlock, nodeVisible, nodeKnown, ptsFor, ownPts, bonusLeft, canUnlockIn, research, researchVisible, hasResearch, partOpen } from './skills.js';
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
export function researchHTML() {
  const R0 = research(), act0 = R0.active, list = RESEARCH.filter(researchVisible), hidden = RESEARCH.length - list.length;
  let h = '<h3>Research</h3><p class="dim">What the company knows: new products, flavours, cuts, frying and bags. A project costs money and takes a few days, then the whole factory can use it. One project at a time. New ideas show up when you get good at something.</p>';
  if (act0) {
    const r = RESEARCH.find((x) => x.id === act0.id), left = Math.max(0, act0.end - G.time), tot = r.days * DAY_LENGTH;
    h += `<div class="tinfo"><h4>In progress: ${esc(r.n)}</h4><p class="dim">${esc(r.d)}</p><div class="pb"><i style="width:${Math.round((1 - left / tot) * 100)}%"></i></div><small class="dim">Ready in about ${left >= DAY_LENGTH ? `${(left / DAY_LENGTH).toFixed(1)} days` : `${Math.ceil(left / 60)} min`}</small></div>`;
  }
  h += '<table class="fin parts">';
  for (const r of list) {
    const done = hasResearch(r.id), on = act0 && act0.id === r.id, c = price(r.price);
    const st = done ? '<span class="ok">✓ Done</span>' : on ? '<span class="dim">in progress…</span>'
      : `<button data-a="research" data-t="${r.id}" ${act0 || G.money < c ? 'disabled' : ''}>Start · ${money(c)} · ${r.days} day${r.days > 1 ? 's' : ''}</button>`;
    h += `<tr><td><b>${esc(r.n)}</b><small class="dim">${esc(r.d)} Idea from ${SKILLS[r.skill].n.toLowerCase()}.</small></td><td>${st}</td></tr>`;
  }
  h += '</table>';
  if (!list.length) h += '<p class="dim">No ideas yet. Get better at your work and they will come.</p>';
  if (hidden) h += `<p class="dim">${hidden} more idea${hidden > 1 ? 's are' : ' is'} still hidden.</p>`;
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
    if (!document.querySelector('#pBody .skview')) return;
    const d = e.code === 'KeyA' || e.code === 'ArrowLeft' ? -1 : e.code === 'KeyD' || e.code === 'ArrowRight' ? 1 : 0;
    if (d && !e.repeat) { skillStep(d); e.stopPropagation(); }
  }, true);
}
