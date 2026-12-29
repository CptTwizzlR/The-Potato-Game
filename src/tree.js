// Next 29 (Otto 2026-12-16): Skills och Research på kontorsdatorn.
// Skills: ett träd i taget, ett per färdighet i linjens ordning. Man bläddrar i sidled (pilarna, A/D, ◀ ▶),
// grannträden syns svagt i kanterna. Trädet ritas uppifrån och ned och får plats utan zoom.
// Noderna är dolda tills man når dem: roten och noderna direkt under det man låst upp syns, ??? tills man har nivån.
// Research: företagets projekt, dolda tills en färdighet når rätt nivå.
// Bara ritning och vy här; upplåsning och projekt sker via act() i logic.js.
import { G, session } from './state.js';
import { SKILLS, SKILL, SKILL_NODES, RESEARCH, DAY_LENGTH, money, PLACE } from './config.js';
import { SKILL_ORDER, pointsLeft, levelInfo, hasNode, nodeBlock, nodeVisible, nodeKnown, ownsPeelingTool, ownsSlicingTool, peelingResearchBlock, mainLevelInfo, canUnlockIn, research, researchById, researchRemaining, researchDurationLabel, researchVisible, researchNodeExposed, SLICING_RESEARCH, bestLevel, hasResearch, workshopResearch } from './skills.js';
import { price, act } from './logic.js';
import { GRAPH, BRANCHES, constellationLayout, constellationIcon, researchConstellationIcon } from './skill-constellation.js';

let cur = 0; // vilket träd som visas (index i SKILL_ORDER)
let sel = null; // vald nod, eller 'root'
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const fmt = (n) => Math.round(n).toLocaleString('en-US');

// En personlig färdighetskarta: inga framtida noder eller namn exponeras.
let camera={x:0,y:0,zoom:1}, researchCamera={x:0,y:0,zoom:1}, lastResearchMap='';
const resetSkillCamera=()=>{camera={x:0,y:0,zoom:1};};
const resetResearchCamera=()=>{researchCamera={x:0,y:0,zoom:1};};
const cameraFor=kind=>kind==='research'?researchCamera:camera;
const cameraStyle=(kind='skill')=>{const c=cameraFor(kind);return `translate(${c.x}px,${c.y}px) scale(${c.zoom})`;};
function updateSkillCamera(kind='skill') {
  const c=document.querySelector(kind==='research'?'.researchMap .rsTree':'.skillMapCanvas');
  if(c)c.style.transform=cameraStyle(kind);
}
export function skillZoom(delta,kind='skill'){
  if(delta===0){if(kind==='research')resetResearchCamera();else resetSkillCamera();}
  else {const c=cameraFor(kind);c.zoom=Math.max(kind==='research'?.55:.85,Math.min(2,c.zoom+delta*.15));}
  updateSkillCamera(kind);
  if(delta===0&&kind==='research'){const v=document.querySelector('.researchViewport');if(v)v.scrollTop=v.scrollHeight;}
}
function treeOf(s) {
  const nodes=SKILL_NODES.filter(n=>n.skill===s&&nodeVisible(n));
  const map=constellationLayout(SKILL_NODES,s);
  const knownIds=new Set(nodes.map(n=>n.id));
  const pt=(p)=>`left:${p.x/GRAPH.w*100}%;top:${p.y/GRAPH.h*100}%`;
  let lines='', points='';
  const nodeButton=(id,p,state,n)=>{
    const known=!n||nodeKnown(n), label=!n?SKILLS[s].n:known?n.n:'Unknown skill';
    return `<button class="skillOrb ${state}${sel===id?' chosen':''}" data-a="tnode" data-t="${id}" style="${pt(p)}" aria-label="${esc(label)}, ${state==='own'?'unlocked':state==='open'?'available':state==='root'?'skill overview':'locked'}" title="${esc(label)}" aria-pressed="${sel===id}">${constellationIcon(s,n,known)}${state==='own'?'<span class="orbTick">✓</span>':''}${state==='open'?'<span class="orbDot"></span>':''}</button>`;
  };
  for(const n of nodes){
    const p=map.get(n.id), a=n.par?map.get(n.par):GRAPH.root;
    if(!p||!a)continue;
    const own=hasNode(n.id), open=!own&&!nodeBlock(n), state=own?'own':open?'open':'locked';
    if(!n.par||knownIds.has(n.par))lines+=`<line class="${state}${sel===n.id?' chosen':''}" x1="${a.x}" y1="${a.y}" x2="${p.x}" y2="${p.y}"/>`;
    if(n.extraNode&&knownIds.has(n.extraNode)){
      const extra=map.get(n.extraNode);
      if(extra)lines+=`<line class="extra ${hasNode(n.extraNode)&&own?'own':'locked'}" x1="${extra.x}" y1="${extra.y}" x2="${p.x}" y2="${p.y}"/>`;
    }
    points+=nodeButton(n.id,p,state,n);
  }
  const labels=BRANCHES[s].map((n,i)=>{
    const sign=BRANCHES[s].length===2?(i===0?-1:1):i-1;
    return `<span class="skillBranch" style="left:${50+sign*31}%">${n}</span>`;
  }).join('');
  return `<div class="skillMapCanvas" style="transform:${cameraStyle()}">${labels}<svg class="skillLinks" viewBox="0 0 ${GRAPH.w} ${GRAPH.h}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodeButton('root',GRAPH.root,'root',null)}${points}<span class="skillRootLabel" style="${pt({x:GRAPH.root.x,y:GRAPH.root.y+37})}">${esc(SKILLS[s].n)} · LV ${levelInfo(s).lvl}</span></div>`;
}

function infoHTML(s) {
  const li = levelInfo(s);
  if (!sel || sel === 'root') {
    return `<h4>${SKILLS[s].n}</h4><p class="dim">${SKILLS[s].d}. ${s === 'farm' ? 'Planting, tending and harvesting earns Farming XP. Personal techniques improve yields and quality; equipment is unlocked through Research.' : s === 'repair' ? 'Servicing and repairing worn equipment earns experience. Learn diagnostics, fitting techniques and preventive maintenance.' : s === 'sell' ? 'Serving customers and delivering wholesale orders earns Selling experience. Shop skills help you handle stock; Wholesale skills help you plan orders.' : `Doing the work gives experience. Every level makes it ${Math.round(SKILL.speed * 100)} % faster and adds progress to your player level.`}</p>` +
      '<p class="dim">Select a node to inspect its technique. Unlock available skills with your skill points. New nodes appear as you progress.</p>';
  }
  const n = SKILL_NODES.find((x) => x.id === sel);
  if (!n) return '';
  if (!nodeKnown(n)) return `<h4>???</h4><p class="dim">You are not good enough at ${SKILLS[s].n.toLowerCase()} to know what this is yet. Keep working.</p>`;
  const block = nodeBlock(n);
  return `<h4>${esc(n.n)}</h4><p>${esc(n.d)}</p><p class="dim">${SKILLS[s].n} level ${n.lvl} · ${`${n.pts} point${n.pts>1?'s':''}`}</p>` +
    (hasNode(n.id) ? '<span class="ok">✓ Unlocked</span>' : block ? `<small class="lock">${block}</small>` : `<button data-a="node" data-t="${n.id}">Unlock · ${`${n.pts} pt${n.pts>1?'s':''}`}</button>`);
}

export function skillsHTML() {
  const N = SKILL_ORDER.length, s = SKILL_ORDER[cur];
  if (sel && sel !== 'root' && !SKILL_NODES.some((n) => n.id === sel && n.skill === s && nodeVisible(n))) sel = null;
  const li = levelInfo(s), pct = li.next ? Math.round((li.into / li.next) * 100) : 100, can = canUnlockIn(s), main = mainLevelInfo();
  // Tydlig rad med totalt antal skill points (Ottos önskemål)
  const tot = pointsLeft();
  let h = `<div class="skpts playerProgress${tot ? ' has' : ''}">
    <div><b>Player level ${main.level}</b><span class="availableSkillPoints">Available skill points: <strong>${tot}</strong></span></div>
    <div class="xpbar" role="progressbar" aria-label="Progress to next player level" aria-valuenow="${main.max ? main.perLevel : main.into}" aria-valuemin="0" aria-valuemax="${main.perLevel}"><i style="width:${main.max?100:(main.into/main.perLevel)*100}%"></i></div>
    <small>${main.max?'Max player level':`${main.into} / ${main.perLevel} skill levels to Player level ${main.level+1}`}</small>
  </div>`;
  // färdigheterna som en rad överst: var man är, och var det finns något att låsa upp
  h += '<div class="skdots">' + SKILL_ORDER.map((k, i) => { const c = canUnlockIn(k); return `<button data-a="skgo" data-v="${i}" class="${i === cur ? 'on' : ''}">${SKILLS[k].n}${c ? ` <i class="badge">${c}</i>` : ''}</button>`; }).join('') + '</div>';
  const selected=SKILL_NODES.find(n=>n.id===sel), selectedKnown=!selected||nodeKnown(selected);
  const all=SKILL_NODES.filter(n=>n.skill===s&&!n.legacy), unlocked=all.filter(n=>hasNode(n.id)).length;
  h += `<div class="skview skillConstellation"><section class="skillMap"><header class="skillMapHead"><div><small>PERSONAL TECHNIQUES</small><h3>${SKILLS[s].n}</h3></div><div class="skillMapProgress"><b>${unlocked} / ${all.length}</b><small>MASTERED</small></div></header>
    <div class="skillViewport" aria-label="${SKILLS[s].n} skill graph">${treeOf(s)}</div>
    <footer class="skillMapFooter"><div class="skillLegend"><span><i class="legendOwn"></i> Unlocked</span><span><i class="legendOpen"></i> Available</span><span><i class="legendLocked"></i> Locked</span></div><div class="skillZoom"><button data-skill-zoom="-1" aria-label="Zoom out">−</button><button data-skill-zoom="0" aria-label="Reset view">⌂</button><button data-skill-zoom="1" aria-label="Zoom in">+</button></div></footer>
    </section><aside class="skillDetail"><div class="skillDetailArt">${constellationIcon(s,selected,selectedKnown)}</div><small class="skillDetailKicker">${selected?'SELECTED TECHNIQUE':'SKILL OVERVIEW'}</small><div class="tinfo skinfo">${infoHTML(s)}</div><div class="skillStatus"><div><b>Level ${li.lvl}</b><small>${li.next ? `${fmt(li.into)} / ${fmt(li.next)} XP` : 'Max level'}</small></div><div class="xpbar"><i style="width:${pct}%"></i></div><small>${can?`${can} available to unlock`:'Keep working to reveal new techniques'}</small></div><nav class="skillNavigate"><button class="skarrow" data-a="skstep" data-v="-1" title="Previous skill (A or ←)">‹</button><small>${cur+1} OF ${N}</small><button class="skarrow" data-a="skstep" data-v="1" title="Next skill (D or →)">›</button></nav>
    </aside></div><small class="skillMapHelp">Drag to move · Scroll or use + / − to zoom · Select a node for details</small>`;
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
export function skillStep(d) { const N = SKILL_ORDER.length; cur = (cur + d + N) % N; sel = null; resetSkillCamera(); }
export function skillGo(i) { cur = i; sel = null; resetSkillCamera(); }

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
let researchSelected = null;
export const researchSig = () => [researchGroup, researchSelected, bestLevel(researchGroup), researchGroup==='fry'?!!G.homeOven?.discovered:false, researchGroup === 'peel' ? RESEARCH.filter(r => r.peelSkills || r.needsPeelingTool).map(peelingResearchBlock) : 0, RESEARCH.some(r => r.skill === researchGroup && r.chipPotatoes != null) ? G.chipPotatoes : 0, researchGroup === 'sell' ? G.shopBagsSold : researchGroup === 'premises' ? [G.equip.carry,G.rumour?.stage] : researchGroup === 'farm' ? [!!G.field, !!G.field?.land] : 0];
const nextResearchGroup = (skill, d) => RESEARCH_GROUPS[(RESEARCH_GROUPS.indexOf(skill) + d + RESEARCH_GROUPS.length) % RESEARCH_GROUPS.length];
export function researchGo(skill) {
  if (!RESEARCH_GROUPS.includes(skill)) return;
  if (researchGroup !== skill) {researchCloseDetails();resetResearchCamera();}
  researchGroup = skill;
}
export function researchStep(d) { researchGo(nextResearchGroup(researchGroup, d)); }
export function researchClick(id) { researchSelected = id === researchSelected ? null : id; }
export function keepResearchGroupVisible(strip) {
  const button = strip?.querySelector('[aria-pressed="true"]');
  if (!button) return;
  const slot = strip.getBoundingClientRect(), selected = button.getBoundingClientRect();
  if (selected.left < slot.left) strip.scrollLeft += selected.left - slot.left - 3;
  else if (selected.right > slot.right) strip.scrollLeft += selected.right - slot.right + 3;
}
export function researchCloseDetails() { researchSelected = null; }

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
// Framtida projekt får endast en neutral symbol, aldrig en avslöjande ikon.
function researchNodeHTML(r, st, p, h) {
  const sel=r.id===researchSelected, active=st==='active', known=st!=='locked';
  const label=known?r.n:r.needsWorkshop&&r.skill!=='slice'&&!workshopResearch()?r.n:'Unknown project';
  const statusLabel={done:'Complete',active:'Research in progress',available:'Available',locked:'Locked'}[st];
  const cls=st==='done'?'own':st==='available'?'open':st==='active'?'working':'locked';
  return `<button class="rsNode skillOrb researchOrb ${st} ${cls}${sel?' sel chosen':''}" aria-pressed="${sel}" aria-label="${esc(label).replace(/"/g,'&quot;')}, ${statusLabel}" title="${esc(label).replace(/"/g,'&quot;')}" data-a="rsnode" data-t="${r.id}" ${graphPoint(p,h)}>${researchConstellationIcon(r.skill,r,known)}${st==='done'?'<span class="orbTick">✓</span>':st==='available'?'<span class="orbDot"></span>':active?'<span class="researchOrbActive" aria-hidden="true"></span>':''}${active?`<span class="researchNodeClock" data-rs-clock="node"></span>`:''}</button>`;
}
function researchDetailsHTML(r, st, current) {
  const details = st !== 'locked'
    ? `<h4>${esc(r.n)}</h4><p>${esc(r.d)}</p>`
    : peelingResearchBlock(r) ? `<h4>???</h4><p class="rsRequirement">${peelingResearchBlock(r)}</p>`
    : r.needsSkills ? '<h4>???</h4><p>Buy Quick Knife and Even Slices to reveal this project.</p>'
    : r.needsWorkshop && !workshopResearch() ? `<h4>${esc(r.n)}</h4><p>Requires a Workshop.</p>` : `<h4>???</h4><p>${esc(SLICING_RESEARCH[r.id]?.hint || RESEARCH_HINT[r.id] || 'A new idea for your factory.')}</p><p class="rsRequirement">${r.farmSite === 'field' ? 'Buy a potato field to reveal this project.' : r.farmSite === 'land' ? 'Buy the grass extension to reveal this project.' : r.requiresBasket ? 'Order and collect your first basket to reveal this project.' : r.shopBags !== undefined ? `Sell ${r.shopBags} bags at your shop counter to reveal this project.` : r.chipPotatoes != null ? `Reach ${researchGroupName(r.skill)} level ${r.lvl}, or turn ${r.chipPotatoes} potatoes into chips (${G.chipPotatoes} / ${r.chipPotatoes}).` : `Reveals at ${researchGroupName(r.skill)} level ${r.lvl}.`}</p>`;
  const cta = st === 'available' ? researchStart(r, current)
    : st === 'active' ? `<div class="rsDetailProgress"><div><strong>Research in progress</strong><small data-rs-clock="detail"></small></div>${researchMeter(true)}</div>`
    : st === 'done' ? '<span class="ok">✓ Complete</span>' : '';
  return `<section class="rsDetails${st === 'locked' ? ' mystery' : ''}" aria-label="Selected node"><div class="rsDetailHead"><small>Selected project</small><button aria-label="Close node details" data-a="rsclose" data-t="${r.id}">×</button></div>${details}${cta}</section>`;
}
function researchTreeRoot(skill,p,h) {
  const label=skill==='experimental'?'Prototype Bench':researchGroupName(skill);
  return `<div class="rsNode researchRoot" ${graphPoint(p,h)} aria-label="${esc(label)} research root">${researchConstellationIcon(skill)}</div><span class="researchRootLabel" ${graphPoint({x:p.x,y:p.y+37},h)}>${esc(label)}</span>`;
}
const edge = (d, state = '') => `<path class="${state}" d="${d}"/>`;
function slicingLayout(projects,status){
  const height=432,root={x:500,y:363},nodes=projects.filter(r=>researchNodeExposed(r));
  const columns=[...new Set(nodes.map(r=>SLICING_RESEARCH[r.id].column))].sort((a,b)=>a-b);
  const xs=Object.fromEntries(columns.map((c,i)=>[c,columns.length===1?500:175+650*i/(columns.length-1)]));
  const pos=(r)=>{const a=SLICING_RESEARCH[r.id];return {x:xs[a.column],y:a.row===0?241:110};};
  const exposed=new Set(nodes.map(r=>r.id));
  const lines=nodes.map(r=>{
    const p=pos(r), parent=r.parent||SLICING_RESEARCH[r.id].parent;
    const a=parent&&exposed.has(parent)?pos(researchById(parent)):root;
    return edge(`M${a.x},${a.y} L${p.x},${p.y}`,status(r));
  }).join('');
  const legend=['Cuts','Hand tools','Machines','Products'].map((n,i)=>({n,x:xs[i],y:28})).filter((_,i)=>nodes.some(r=>SLICING_RESEARCH[r.id].column===i));
  return {height,root,nodes,pos,lines,legend};
}
function experimentalLayout(projects,status){
  const height=390,root={x:500,y:321},nodes=projects.filter(r=>researchNodeExposed(r));
  const pos = r => {
    if (!r.parent) return {x:500,y:184};
    const siblings=nodes.filter(n=>n.parent===r.parent);
    return {x:siblings.length<2?500:270+siblings.indexOf(r)*460/(siblings.length-1),y:69};
  };
  const lines=nodes.map(r=>{
    const parent=nodes.find(n=>n.id===r.parent);const a=parent?pos(parent):root,b=pos(r);
    return edge(`M${a.x},${a.y} L${b.x},${b.y}`,status(r));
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
  const height = Math.max(350, 152 + rows.length * 82), root = { x: 500, y: height - 55 }, posMap = new Map();
  for (const [i, row] of rows.entries()) {
    const y = rows.length === 1 ? 108 : height - 140 - i * 82;
    for (const [j, r] of row.entries()) {
      const x = rows.length === 1 && row.length === 1 ? root.x
        : row.length === 1 ? (i % 2 ? 665 : 335)
        : 160 + 680 * j / Math.max(1, row.length - 1);
      posMap.set(r.id, { x, y });
    }
  }
  const nodes = rows.flat(), pos = (r) => posMap.get(r.id);
  if (nodes.length === 1) {
    return { height, root, nodes, pos, lines: edge(`M${root.x},${root.y} V${pos(nodes[0]).y}`, status(nodes[0])), legend: [] };
  }
  const independent=nodes.filter(r=>!r.parent||!posMap.has(r.parent));
  const lines=(independent.length?edge(`M${root.x},${root.y} V${Math.min(...independent.map(r=>pos(r).y))}`,'spine'):'')+nodes.map(r=>{
    const p=pos(r),a=r.parent&&posMap.get(r.parent);
    if(a)return edge(`M${a.x},${a.y} L${p.x},${p.y}`,status(r));
    return edge(`M${root.x},${Math.min(root.y,p.y+23)} L${p.x},${p.y}`,status(r));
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
  const selected = g.nodes.find((r) => r.id === researchSelected);
  const strip = experimental ? '' : `<div class="rsNav" role="group" aria-label="Research skills">
    <button class="rsArrow" data-a="rsstep" data-v="-1" aria-label="Previous research skill">‹</button>
    <div class="rsGroups">${RESEARCH_GROUPS.map((skill) => `<button data-a="rsgroup" data-t="${skill}" class="${skill === group ? 'on' : ''}" aria-pressed="${skill === group}">${researchGroupName(skill)}</button>`).join('')}</div>
    <button class="rsArrow" data-a="rsstep" data-v="1" aria-label="Next research skill">›</button>
  </div>`;
  if(lastResearchMap!==group){lastResearchMap=group;resetResearchCamera();}
  const done=g.nodes.filter(r=>status(r)==='done').length,available=g.nodes.filter(r=>status(r)==='available').length;
  return `<section class="rsScreen researchConstellation" data-active-project="${active?.id ?? ''}">
    <div class="rsToolbar">${experimental?'<h3>Experimental</h3>':''}${strip}<small>${experimental?'Prototype Bench':group==='premises'?'Factory space':`Level ${bestLevel(group)}`}</small>${sharedActive&&!active?'<span class="rsIdle">A project is already running</span>':researchRunning(active)}</div>
    <div class="rsStage researchStage"><section class="skillMap researchMap"><header class="skillMapHead"><div><small>FACTORY KNOWLEDGE</small><h3>${skillName}</h3></div><div class="skillMapProgress"><b>${done}</b><small>RESEARCHED</small></div></header>
      <div class="rsViewport skillViewport researchViewport" data-skill="${group}" aria-label="${skillName} research tree, starting at the bottom">
        <div class="rsTree" style="--graph-height:${g.height}px;transform:${cameraStyle('research')}">
          <svg viewBox="0 0 1000 ${g.height}" preserveAspectRatio="none" aria-hidden="true">${g.lines}</svg>
          ${g.legend.map(label=>`<b class="rsBranchLabel" ${graphPoint(label,g.height)}>${label.n}</b>`).join('')}
          ${researchTreeRoot(group,g.root,g.height)}
          ${g.nodes.map(r=>researchNodeHTML(r,status(r),g.pos(r),g.height)).join('')}
        </div>
      </div>
      <footer class="skillMapFooter"><div class="skillLegend"><span><i class="legendOwn"></i> Researched</span><span><i class="legendOpen"></i> Available</span><span><i class="legendWorking"></i> In progress</span><span><i class="legendLocked"></i> Locked</span></div><small class="researchMapHelp">Drag to move · Scroll to zoom</small><div class="skillZoom"><button data-research-zoom="-1" aria-label="Zoom out">−</button><button data-research-zoom="0" aria-label="Reset view">⌂</button><button data-research-zoom="1" aria-label="Zoom in">+</button></div></footer>
    </section><aside class="skillDetail researchDetail"><div class="skillDetailArt">${researchConstellationIcon(group,selected,!selected||status(selected)!=='locked')}</div>
      ${selected?researchDetailsHTML(selected,status(selected),sharedActive?.id):`<section class="rsDetails" aria-label="Research overview"><small class="skillDetailKicker">RESEARCH OVERVIEW</small><h4>${skillName}</h4><p>Discover new techniques, tools and products for the whole factory. Research is shared across all players.</p><p class="dim">Select a project to see its cost, research time and requirements.</p></section>`}
      <div class="skillStatus"><div><b>Available projects</b><strong>${available}</strong></div><small>${experimental?'Experimental research is only available at the Prototype Bench.':'Research is paid for with factory funds, not skill points.'}</small></div>
    </aside></div>
  </section>`;

}
// Finns det ett projekt man kan starta nu? (för fliken)
export const researchReady = () => !research().active && RESEARCH.some((r) => !r.experimental && researchVisible(r) && !hasResearch(r.id) && G.money >= price(r.price));

// Tangentbordet: A/D eller pilarna bläddrar mellan träden när Skills-vyn är öppen.
export function initTree() {
  // Kameran är lokal UI-status, aldrig en del av sparning eller multiplayer.
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-skill-zoom],[data-research-zoom]');
    if(b){e.preventDefault();e.stopPropagation();const k=b.dataset.researchZoom!==undefined?'research':'skill';skillZoom(+(b.dataset.researchZoom??b.dataset.skillZoom),k);}
  },true);
  let drag=null;
  document.addEventListener('pointerdown', e=>{
    const v=e.target.closest?.('.skillViewport');
    if(!v||e.target.closest('button')||e.button!==0)return;
    const kind=v.classList.contains('researchViewport')?'research':'skill', c=cameraFor(kind);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,v,kind,ox:c.x,oy:c.y};
    v.setPointerCapture(e.pointerId); v.classList.add('dragging');
  });
  document.addEventListener('pointermove', e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const c=cameraFor(drag.kind),maxY=drag.kind==='research'?Math.max(drag.v.scrollHeight,drag.v.clientHeight):drag.v.clientHeight;
    c.x=Math.max(-drag.v.clientWidth,Math.min(drag.v.clientWidth,drag.ox+e.clientX-drag.x));
    c.y=Math.max(-maxY,Math.min(maxY,drag.oy+e.clientY-drag.y));
    updateSkillCamera(drag.kind);
  });
  const endDrag=e=>{if(drag?.id===e.pointerId){drag.v.classList.remove('dragging');drag=null;}};
  document.addEventListener('pointerup',endDrag);
  document.addEventListener('pointercancel',endDrag);
  document.addEventListener('wheel',e=>{
    const v=e.target.closest?.('.skillViewport');if(!v)return;
    e.preventDefault();skillZoom(e.deltaY<0?1:-1,v.classList.contains('researchViewport')?'research':'skill');
  },{passive:false});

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
