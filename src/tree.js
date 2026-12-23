// Next 29 (Otto 2026-12-16): Skills och Research på kontorsdatorn.
// Skills: ett träd i taget, ett per färdighet i linjens ordning. Man bläddrar i sidled (pilarna, A/D, ◀ ▶),
// grannträden syns svagt i kanterna. Trädet ritas uppifrån och ned och får plats utan zoom.
// Noderna är dolda tills man når dem: roten och noderna direkt under det man låst upp syns, ??? tills man har nivån.
// Research: företagets projekt, dolda tills en färdighet når rätt nivå.
// Bara ritning och vy här; upplåsning och projekt sker via act() i logic.js.
import { G, session } from './state.js';
import { SKILLS, SKILL, SKILL_NODES, SKILL_VIEW as V, RESEARCH, DAY_LENGTH, money, PLACE } from './config.js';
import { SKILL_ORDER, pointsLeft, levelInfo, hasNode, nodeBlock, nodeVisible, nodeKnown, ownsPeelingTool, ownsSlicingTool, peelingResearchBlock, equipmentParentMet, equipmentResearchParent, mainLevelInfo, canUnlockIn, research, researchById, researchRemaining, researchDurationLabel, researchVisible, researchNodeExposed, SLICING_RESEARCH, bestLevel, hasResearch, workshopResearch } from './skills.js';
import { price, act } from './logic.js';
import { thumb } from './thumbs.js';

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
  const wash = s === 'wash', bag = s === 'bag', peel = s === 'peel', season = s === 'season', fry = s === 'fry', slicing = s === 'slice' || peel || season || fry || wash || bag, w = slicing ? V.dx * 3 : W, gap = 69, top = 108;
  const hgt = slicing ? top + 3 * gap + V.h + 12 : s === 'sell' ? H + 32 : H;
  const root = slicing ? { x: (w - V.w) / 2, y: 6 } : ROOT;
  const xy = s === 'sell' ? n=>{ const p=pos(n);return {...p,y:p.y+32}; } : !slicing ? pos : (n) => ({ x: (n.br + .5) * V.dx - V.w / 2, y: top + n.row * gap });
  let svg = `<svg class="tlines" width="${w}" height="${hgt}">`;
  for (const n of nodes) {
    const a = n.par ? xy(SKILL_NODES.find((x) => x.id === n.par)) : root, b = xy(n);
    const x1 = a.x + V.w / 2, y1 = a.y + V.h, x2 = b.x + V.w / 2, y2 = b.y, m = (y1 + y2) / 2;
    const sidestep = slicing && n.par && y2 - y1 > gap - V.h;
    const edge = x1 + V.w / 2 + 5 + (n.row === 3 && n.br === 0 ? 6 : 0);
    const path = sidestep ? `M${x1},${y1} V${y1+7} H${edge} V${y2-7} H${x2} V${y2}` : `M${x1},${y1} C${x1},${m} ${x2},${m} ${x2},${y2}`;
    svg += `<path class="tl${hasNode(n.id) ? ' own' : ''}${!ghost && sel === n.id ? ' hi' : ''}" d="${path}"/>`;
  }
  svg += '</svg>';
  const box = (id, p, cls, b, small) => ghost ? `<div class="tn ${cls}" style="left:${p.x}px;top:${p.y}px;width:${V.w}px;height:${V.h}px"><b>${b}</b></div>`
    : `<button class="tn ${cls}${sel === id ? ' sel' : ''}" data-a="tnode" data-t="${id}" style="left:${p.x}px;top:${p.y}px;width:${V.w}px;height:${V.h}px"><b>${b}</b><small>${small}</small></button>`;
  const li = levelInfo(s);
  let h = box('root', root, 'root', esc(SKILLS[s].n), `level ${li.lvl}`);
  if (s === 'sell') {
    h += ['Shop','Wholesale'].map((label,br)=>`<div class="sliceBranch" style="left:${br*V.dx}px;width:${V.dx}px">${label}</div>`).join('');
  }
  if (slicing) {
    const hasTools = nodes.some((n) => n.br === 2);
    h += (wash ? ['Brush Technique','Rinse Technique','Inspection'] : bag ? ['Filling','Sealing','Cartons'] : fry ? ['Basket Technique','Timing','Oil Care'] : season ? ['Rescue the Batch','Tool Technique','Blend Flavours'] : [peel ? 'Grip' : 'Knife Technique', 'Precision', 'Hand Tools']).map((label, br) => `<div class="sliceBranch" style="left:${br*V.dx}px;width:${V.dx}px">${label}${br === 2 && !hasTools && !season && !fry && !wash && !bag ? `<small>Install a ${peel?'Crank Peeler':'Lever Slicer'}</small>` : ''}</div>`).join('');
  }
  for (const n of nodes) {
    const known = nodeKnown(n), own = hasNode(n.id), open = !own && !nodeBlock(n);
    h += box(n.id, xy(n), own ? 'own' : open ? 'open' : 'locked', known ? esc(n.n) : '???', own ? '✓ unlocked' : known ? `${n.pts} point${n.pts > 1 ? 's' : ''}` : 'keep working');
  }
  return `<div class="skt" style="width:${w}px;height:${hgt}px">${svg}${h}</div>`;
}

function infoHTML(s) {
  const li = levelInfo(s);
  if (!sel || sel === 'root') {
    return `<h4>${SKILLS[s].n}</h4><p class="dim">${SKILLS[s].d}. ${s === 'sell' ? 'Serving customers and delivering wholesale orders earns Selling experience. Shop skills help you handle stock; Wholesale skills help you plan orders.' : `Doing the work gives experience. Every level makes it ${Math.round(SKILL.speed * 100)} % faster and adds progress to your player level.`}</p>` +
      '<p class="dim">Click a box to see what it does, click it again to unlock it. New boxes show up as you get better.</p>';
  }
  const n = SKILL_NODES.find((x) => x.id === sel);
  if (!n) return '';
  if (!nodeKnown(n)) return `<h4>???</h4><p class="dim">You are not good enough at ${SKILLS[s].n.toLowerCase()} to know what this is yet. Keep working.</p>`;
  const block = nodeBlock(n);
  return `<h4>${esc(n.n)}</h4><p>${esc(n.d)}</p><p class="dim">${SKILLS[s].n} level ${n.lvl} · ${`${n.pts} point${n.pts>1?'s':''}`}</p>` +
    (hasNode(n.id) ? '<span class="ok">✓ Unlocked</span>' : block ? `<small class="lock">${block}</small>` : `<button data-a="node" data-t="${n.id}">Unlock · ${`${n.pts} pt${n.pts>1?'s':''}`}</button>`);
}

export function skillsHTML() {
  const N = SKILL_ORDER.length, s = SKILL_ORDER[cur], prev = SKILL_ORDER[(cur + N - 1) % N], next = SKILL_ORDER[(cur + 1) % N];
  if (sel && sel !== 'root' && !SKILL_NODES.some((n) => n.id === sel && n.skill === s && nodeVisible(n))) sel = null;
  const li = levelInfo(s), pct = li.next ? Math.round((li.into / li.next) * 100) : 100, can = canUnlockIn(s), main = mainLevelInfo();
  // Tydlig rad med totalt antal skill points (Ottos önskemål)
  const tot = pointsLeft();
  let h = `<div class="skpts playerProgress${tot ? ' has' : ''}">
    <div><b>Player level ${main.level}</b><span>Skill points: <strong>${tot}</strong></span></div>
    <div class="xpbar" role="progressbar" aria-label="Progress to next player level" aria-valuenow="${main.max ? main.perLevel : main.into}" aria-valuemin="0" aria-valuemax="${main.perLevel}"><i style="width:${main.max?100:(main.into/main.perLevel)*100}%"></i></div>
    <small>${main.max?'Max player level':`${main.into} / ${main.perLevel} skill levels to Player level ${main.level+1}`}</small>
  </div>`;
  // färdigheterna som en rad överst: var man är, och var det finns något att låsa upp
  h += '<div class="skdots">' + SKILL_ORDER.map((k, i) => { const c = canUnlockIn(k); return `<button data-a="skgo" data-v="${i}" class="${i === cur ? 'on' : ''}">${SKILLS[k].n}${c ? ` <i class="badge">${c}</i>` : ''}</button>`; }).join('') + '</div>';
  h += `<div class="skview"><div class="skghost l">${treeOf(prev, true)}<span>${SKILLS[prev].n}</span></div><button class="skarrow" data-a="skstep" data-v="-1" title="Previous skill (A or ←)">◀</button>` +
    `<div class="skmain${s === 'slice' || s === 'peel' || s === 'season' || s === 'fry' || s === 'wash' || s === 'bag' ? ' sliceSkills' : ''}">${treeOf(s)}</div><button class="skarrow" data-a="skstep" data-v="1" title="Next skill (D or →)">▶</button><div class="skghost r">${treeOf(next, true)}<span>${SKILLS[next].n}</span></div>` +
    `<div class="tinfo skinfo">${infoHTML(s)}</div></div>`;
  h += `<div class="skfoot"><b>${SKILLS[s].n}</b> <span class="dim">level ${li.lvl}</span><div class="xpbar"><i style="width:${pct}%"></i></div>` +
    `<small class="dim">${li.next ? `${fmt(li.into)} / ${fmt(li.next)} XP` : 'Max level'} · ${can ? `<span class="ok">${can} can be unlocked</span>` : 'nothing to unlock right now'}</small></div>`;
  return h;
}
// Signatur för omritning: vald nod och vilket träd som visas.
export const skillsSig = () => [cur, sel, ownsPeelingTool(), ownsSlicingTool()];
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
RESEARCH_GROUPS.push('premises');
const researchGroupName = (id) => id === 'premises' ? 'Premises' : id === 'experimental' ? 'Experimental' : SKILLS[id].n;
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
  shedextension: 'The end wall could open up into more space.',
  wholesaleorders: 'The shop might not be the only place to sell your chips.',
  exportcontacts: 'The next customers might be farther away.',
  ownparts: 'What if the workshop could do more than repairs?',
  grassland: 'What lies just beyond the fence?',
  fieldshelter: 'A little shelter for the far side of the field.',
  vodka: 'What else could the harvest become?',
};
let researchGroup = RESEARCH_GROUPS.includes('slice') ? 'slice' : RESEARCH_GROUPS[0];
let researchSelected = null, researchFromShop = false;
export const researchSig = () => [researchGroup, researchSelected, researchFromShop, bestLevel(researchGroup), researchGroup === 'peel' ? RESEARCH.filter(r => r.peelSkills || r.needsPeelingTool).map(peelingResearchBlock) : 0, RESEARCH.some(r => r.skill === researchGroup && r.chipPotatoes != null) ? G.chipPotatoes : 0, researchGroup === 'sell' ? G.shopBagsSold : researchGroup === 'premises' ? G.equip.carry : researchGroup === 'farm' ? [!!G.field, !!G.field?.land] : 0];
const nextResearchGroup = (skill, d) => RESEARCH_GROUPS[(RESEARCH_GROUPS.indexOf(skill) + d + RESEARCH_GROUPS.length) % RESEARCH_GROUPS.length];
export function researchGo(skill) {
  if (!RESEARCH_GROUPS.includes(skill)) return;
  if (researchGroup !== skill) researchCloseDetails();
  researchGroup = skill;
}
export function researchStep(d) { researchGo(nextResearchGroup(researchGroup, d)); }
export function researchClick(id) { researchFromShop=false; researchSelected = id === researchSelected ? null : id; }
export function researchOpenEquipment(id) {
  const project=researchById(id);
  if(!project || project.experimental || !project.equipment)return;
  researchGo(project.skill); researchSelected=id; researchFromShop=true;
}
export function keepResearchGroupVisible(strip) {
  const button = strip?.querySelector('[aria-pressed="true"]');
  if (!button) return;
  const slot = strip.getBoundingClientRect(), selected = button.getBoundingClientRect();
  if (selected.left < slot.left) strip.scrollLeft += selected.left - slot.left - 3;
  else if (selected.right > slot.right) strip.scrollLeft += selected.right - slot.right + 3;
}
export function researchCloseDetails() { researchSelected = null; researchFromShop=false; }

function researchState(r, current) {
  return hasResearch(r.id) ? 'done' : current === r.id ? 'active' : researchVisible(r) ? 'available' : 'locked';
}
function researchStart(r, current) {
  const c = price(r.price);
  return `<button data-a="research" data-t="${r.id}" ${current || G.money < c ? 'disabled' : ''}>Start · ${c ? money(c) + ' · ' : ''}${researchDurationLabel(r)}</button>`;
}

const graphPoint = (p, h) => `style="--gx:${p.x / 10}%;--gy:${100 * p.y / h}%"`;
function researchMeter(semantic = false) {
  return `<span class="rsMeter" ${semantic ? 'role="progressbar" aria-label="Research progress" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100"' : 'aria-hidden="true"'}><span></span></span>`;
}
const researchThumb = (r) => {
  const projects = { conveyor_belts:'belt', prototype_bench:'office:2', robotic_handling:'belt', extended_arm_reach:'belt', variety_sorting:'belt', thin:'cut:thin', crinkle:'cut:crinkle', fries:'cut:thin', maxi:'carton', exportcontacts:'truck', wholesaleorders:'carton', ownparts:'part:gear' };
  const work = { wash:'m:in', peel:'tool:skal', slice:'tool:skiv', fry:'m:fry', season:'spice', bag:'m:pase', sell:'carton', farm:'field', premises:'prem:0', repair:'tool:skiv', experimental:'office:2' };
  return projects[r.id] || work[r.skill] || 'news';
};
const researchArt = (key, className = '') => `<span class="rsArt ${className}">${thumb(key)}</span>`;

function researchNodeHTML(r, st, p, h) {
  const sel = r.id === researchSelected, active = st === 'active';
  const tag = { done: 'Complete', active: 'In progress', available: 'Revealed', locked: r.needsSkills ? 'Buy Slicing skills' : r.peelSkills ? 'Learn two skills' : r.needsPeelingTool ? 'Install a Crank Peeler' : r.needsWorkshop && !workshopResearch() ? 'Requires a Workshop' : r.farmSite === 'field' ? 'Buy a potato field' : r.farmSite === 'land' ? 'Buy the extra land' : r.requiresBasket ? 'Get a basket' : r.shopBags !== undefined ? `${Math.min(G.shopBagsSold, r.shopBags)} / ${r.shopBags} shop sales` : r.chipPotatoes != null ? `Lv. ${r.lvl} or ${r.chipPotatoes} potatoes` : `Level ${r.lvl}` }[st];
  const label = active ? ` aria-label="${esc(r.n).replace(/"/g, '&quot;')}, research in progress"` : '';
  return `<button class="rsNode ${st}${sel ? ' sel' : ''}" aria-pressed="${sel}"${label} data-a="rsnode" data-t="${r.id}" ${graphPoint(p, h)}>${st === 'locked' ? '<span class="pcLock rsLock" aria-hidden="true"></span>' : researchArt(researchThumb(r))}<b>${st === 'locked' && (!r.needsWorkshop||r.skill==='slice') ? '???' : esc(r.n)}</b><small${active ? ' data-rs-clock="node"' : ''}>${tag}</small>${active ? researchMeter() : ''}</button>`;
}
function researchDetailsHTML(r, st, current) {
  const parent=equipmentResearchParent(r);
  const fromShop=researchFromShop && r.equipment;
  const shopReq=r.needsWorkshop&&!workshopResearch()?'Requires a Workshop.':
    parent&&!equipmentParentMet(r)?`Complete ${esc(researchById(parent)?.n||'the previous project')} first.`:
    peelingResearchBlock(r) || (r.needsSkills?'Buy Quick Knife and Even Slices to reveal this project.':
      SKILLS[r.skill]?`Reveals at ${SKILLS[r.skill].n} level ${r.lvl}.`:'Complete the research requirements first.');
  const details = st === 'locked' && fromShop
    ? `<h4>${esc(r.n)}</h4><p>${esc(r.d)}</p><p class="rsRequirement">${shopReq}</p>${parent&&!equipmentParentMet(r)&&researchById(parent)?.equipment?`<button data-a="gearresearch" data-t="${parent}">View prerequisite</button>`:''}`
    : st !== 'locked'
    ? `<h4>${esc(r.n)}</h4><p>${esc(r.d)}</p>`
    : peelingResearchBlock(r) ? `<h4>???</h4><p class="rsRequirement">${peelingResearchBlock(r)}</p>`
    : r.needsSkills ? '<h4>???</h4><p>Buy Quick Knife and Even Slices to reveal this project.</p>'
    : r.needsWorkshop && !workshopResearch() ? `<h4>${esc(r.n)}</h4><p>Requires a Workshop.</p>` : `<h4>???</h4><p>${esc(SLICING_RESEARCH[r.id]?.hint || RESEARCH_HINT[r.id] || 'A new idea for your factory.')}</p><p class="rsRequirement">${r.farmSite === 'field' ? 'Buy a potato field to reveal this project.' : r.farmSite === 'land' ? 'Buy the grass extension to reveal this project.' : r.requiresBasket ? 'Order and collect your first basket to reveal this project.' : r.shopBags !== undefined ? `Sell ${r.shopBags} bags at your shop counter to reveal this project.` : r.chipPotatoes != null ? `Reach ${SKILLS[r.skill].n} level ${r.lvl}, or turn ${r.chipPotatoes} potatoes into chips (${G.chipPotatoes} / ${r.chipPotatoes}).` : `Reveals at ${SKILLS[r.skill].n} level ${r.lvl}.`}</p>`;
  const cta = st === 'available' ? researchStart(r, current)
    : st === 'active' ? `<div class="rsDetailProgress"><div><strong>Research in progress</strong><small data-rs-clock="detail"></small></div>${researchMeter(true)}</div>`
    : st === 'done' ? '<span class="ok">✓ Complete</span>' : '';
  return `<section class="rsDetails${st === 'locked' ? ' mystery' : ''}" aria-label="Selected node"><div class="rsDetailHead"><small>Selected node</small><button aria-label="Close node details" data-a="rsclose" data-t="${r.id}">×</button></div>${st === 'locked' ? '' : researchArt(researchThumb(r), 'rsArtDetail')}${details}${cta}</section>`;
}
function researchTreeRoot(skill, p, h) {
  return `<div class="rsNode rsRoot" ${graphPoint(p, h)}>${researchArt(researchThumb({ skill }))}<b>${skill === "experimental" ? "Workbench" : researchGroupName(skill)}</b><small>Start</small></div>`;
}
const edge = (d, state = '') => `<path class="${state}" d="${d}"/>`;
function slicingLayout(projects,status){
  const height=432,root={x:500,y:371},nodes=projects.filter(r=>researchNodeExposed(r)), xs=[128,375,625,872];
  const pos=(r)=>{const a=SLICING_RESEARCH[r.id];return {x:xs[a.column],y:a.row===0?241:110};};
  const jointY=314;
  const lines=edge(`M${root.x},${root.y} V${jointY}`,'spine')+nodes.map(r=>{
    const p=pos(r), parent=r.parent||SLICING_RESEARCH[r.id].parent;
    if(parent){ const p0=pos(researchById(parent));return edge(`M${p0.x},${p0.y} V${p.y}`,status(r));}
    return edge(`M${root.x},${jointY} H${p.x} V${p.y}`,status(r));
  }).join('');
  const legend=['Cuts','Hand tools','Machines','Products'].map((n,i)=>({n,x:xs[i],y:28})).filter((_,i)=>nodes.some(r=>SLICING_RESEARCH[r.id].column===i));
  return {height,root,nodes,pos,lines,legend};
}
function experimentalLayout(projects,status){
  const height=365,root={x:500,y:308},nodes=projects.filter(r=>researchNodeExposed(r));
  const pos = r => {
    if (!r.parent) return {x:500,y:184};
    const siblings=nodes.filter(n=>n.parent===r.parent);
    return {x:siblings.length<2?500:270+siblings.indexOf(r)*460/(siblings.length-1),y:69};
  };
  const lines=nodes.map(r=>{
    const a=r.parent?pos(researchById(r.parent)):root,b=pos(r);
    const mid=(a.y+b.y)*.5;
    return edge(`M${a.x},${a.y} V${mid} H${b.x} V${b.y}`,status(r));
  }).join('');
  return {height,root,nodes,pos,lines,legend:[]};
}
function levelResearchLayout(projects, status) {
  // Bara närmaste dolda nivå visas. Förgreningarna är läsvägar, inte köpkrav.
  const nextLevel = Math.min(...projects.filter((r) => !r.farmSite && researchNodeExposed(r) && status(r) === 'locked').map((r) => r.lvl));
  const tiers = new Map();
  for (const r of projects) {
    if (!researchNodeExposed(r) || (!r.farmSite && status(r) === 'locked' && r.lvl !== nextLevel)) continue;
    const tier = r.tier ?? r.lvl;
    if (!tiers.has(tier)) tiers.set(tier, []);
    tiers.get(tier).push(r);
  }
  const rows = [...tiers.entries()].sort(([a], [b]) => a - b).map(([, nodes]) => nodes);
  const height = Math.max(328, 118 + rows.length * 82), root = { x: 410, y: height - 46 }, posMap = new Map();
  for (const [i, row] of rows.entries()) {
    const y = rows.length === 1 ? 108 : height - 140 - i * 82;
    for (const [j, r] of row.entries()) {
      const x = rows.length === 1 && row.length === 1 ? root.x
        : row.length === 1 ? (i % 2 ? 555 : 235)
        : 235 + 320 * j / Math.max(1, row.length - 1);
      posMap.set(r.id, { x, y });
    }
  }
  const nodes = rows.flat(), pos = (r) => posMap.get(r.id);
  if (nodes.length === 1) {
    return { height, root, nodes, pos, lines: edge(`M${root.x},${root.y} V${pos(nodes[0]).y}`, status(nodes[0])), legend: [] };
  }
  const top = Math.min(...nodes.map((r) => pos(r).y));
  const lines = edge(`M${root.x},${root.y} V${top}`, 'spine') + nodes.map((r) => {
    const p = pos(r);
    return edge(`M${root.x},${p.y} H${p.x}`, status(r)) + `<circle class="rsJoint" cx="${root.x}" cy="${p.y}" r="4"/>`;
  }).join('');
  return { height, root, nodes, pos, lines, legend: [] };
}
function researchRunning(active) {
  const r = active && researchById(active.id);
  if (!r) return '<span class="rsIdle">No active project</span>';
  return `<div class="rsRunning"><span>${esc(r.n)}</span><small data-rs-clock="header"></small>${researchMeter()}</div>`;
}
// Uppdatera bara mätaren och nedräkningen; ersätt inte knappar eller den skrollade trädyta de ligger på.
export function updateResearchProgress(screen, active) {
  const r = screen?.dataset.activeProject && researchById(screen.dataset.activeProject);
  if (!r) return;
  const running = active?.id === r.id, done = !running && hasResearch(r.id);
  if (!running && !done) return;
  const left = running ? Math.max(0, researchRemaining(active)) : 0, short = active?.endMs != null;
  const total = short ? r.seconds : r.days * DAY_LENGTH;
  const fraction = Math.max(0, Math.min(1, left > 0 ? 1 - left / total : 1));
  const percent = Math.floor(fraction * 100);
  const eta = short || left < 60 ? `${Math.ceil(left)} sec`
    : left >= DAY_LENGTH ? `${(left / DAY_LENGTH).toFixed(1)} days` : `${Math.ceil(left / 60)} min`;
  screen.style.setProperty('--rs-progress', fraction.toFixed(4));
  for (const clock of screen.querySelectorAll('[data-rs-clock]')) {
    const text = done ? 'Complete' : left === 0 ? 'Finishing…'
      : clock.dataset.rsClock === 'header' ? `Ready in ${eta}` : `${eta} left`;
    if (clock.textContent !== text) clock.textContent = text;
  }
  const meter = screen.querySelector('[role="progressbar"]');
  if (meter) {
    const value = String(percent), valueText = `${percent}% complete${left > 0 ? `, ${eta} remaining` : ''}`;
    if (meter.getAttribute('aria-valuenow') !== value) meter.setAttribute('aria-valuenow', value);
    if (meter.getAttribute('aria-valuetext') !== valueText) meter.setAttribute('aria-valuetext', valueText);
  }
}
export function researchHTML(experimental=false) {
  const sharedActive=research().active, group=experimental?'experimental':researchGroup, skillName=researchGroupName(group);
  const active=sharedActive && !!researchById(sharedActive.id)?.experimental===experimental ? sharedActive : null;
  const projects=RESEARCH.filter(r=>r.skill===group && !!r.experimental===experimental && (!r.farmSite || PLACE.shopDivider || hasResearch(r.id)));
  const status=r=>researchState(r,active?.id);
  const g=experimental?experimentalLayout(projects,status):group==='slice'?slicingLayout(projects,status):levelResearchLayout(projects,status);
  const selected = (researchFromShop ? projects : g.nodes).find((r) => r.id === researchSelected);
  const strip = experimental ? '' : `<div class="rsNav" role="group" aria-label="Research skills">
    <button class="rsArrow" data-a="rsstep" data-v="-1" aria-label="Previous research skill">‹</button>
    <div class="rsGroups">${RESEARCH_GROUPS.map((skill) => `<button data-a="rsgroup" data-t="${skill}" class="${skill === group ? 'on' : ''}" aria-pressed="${skill === group}">${researchGroupName(skill)}</button>`).join('')}</div>
    <button class="rsArrow" data-a="rsstep" data-v="1" aria-label="Next research skill">›</button>
  </div>`;
  return `<section class="rsScreen" data-active-project="${active?.id ?? ''}">
    <div class="rsToolbar"><h3>${experimental?'Experimental':'Research'}</h3>${strip}<small>${experimental?'Prototype Bench':group === 'premises' ? 'Factory space' : `Level ${bestLevel(group)}`}</small>${sharedActive&&!active?'<span class="rsIdle">A project is already running</span>':researchRunning(active)}</div>
    <div class="rsStage">
      <div class="rsViewport" data-skill="${group}" aria-label="${skillName} research tree, starting at the bottom">
        <div class="rsTree" style="--graph-height:${g.height}px">
          <svg viewBox="0 0 1000 ${g.height}" preserveAspectRatio="none" aria-hidden="true">${g.lines}</svg>
          ${g.legend.map((label) => `<b class="rsBranchLabel" ${graphPoint(label, g.height)}>${label.n}</b>`).join('')}
          ${researchTreeRoot(group, g.root, g.height)}
          ${g.nodes.map((r) => researchNodeHTML(r, status(r), g.pos(r), g.height)).join('')}
        </div>
      </div>
      ${selected ? researchDetailsHTML(selected,status(selected),sharedActive?.id) : ''}
    </div>
    <small class="rsHelp">Select a node for details${experimental ? ' · Complete Robotic Handling to reveal reach and sorting' : group === 'slice' ? '' : ' · Revealed ideas can be researched in any order'}</small>
  </section>`;
}
// Finns det ett projekt man kan starta nu? (för fliken)
export const researchReady = () => !research().active && RESEARCH.some((r) => !r.experimental && researchVisible(r) && !hasResearch(r.id) && G.money >= price(r.price));

// Tangentbordet: A/D eller pilarna bläddrar mellan träden när Skills-vyn är öppen.
export function initTree() {
  addEventListener('resize', () => keepResearchGroupVisible(document.querySelector('#panel.pcResearch .rsGroups')));
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const d = e.code === 'KeyA' || e.code === 'ArrowLeft' ? -1 : e.code === 'KeyD' || e.code === 'ArrowRight' ? 1 : 0;
    if (document.querySelector('#pBody .skview') && d) { skillStep(d); e.stopPropagation(); }
    else if (e.target.closest?.('.rsGroups') && d && e.code.startsWith('Arrow')) {
      const next = nextResearchGroup(e.target.dataset.t, d);
      const selector = `.rsGroups [data-t="${next}"]`;
      document.querySelector(selector)?.click();
      document.querySelector(selector)?.focus({ preventScroll: true });
      e.preventDefault(); e.stopPropagation();
    }
  }, true);
}
