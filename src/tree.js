// Next 23: forskningsträdet som en graf på kontorsdatorn (R&D). Noder som rutor, linjer mellan dem,
// panorera och zooma med mus, styrkors och spakar. Upptäckta recept är egna noder kopplade till sina delar.
// Bara ritning och vy här; upplåsning sker via act('unlockNode') i logic.js.
import { G } from './state.js';
import { SKILLS, SKILL_TREE, BASE_PARTS, TREE_MAP, DISCOVERY, RECIPES, FLAVORS, VARIETIES, CUTS, FRIES, BAGS, VARIETY_UNLOCK, money } from './config.js';
import { hasNode, nodeBlock, partOpen, level, parentOf } from './skills.js';
import { recipeById, owns, PARTS } from './recipes.js';
import { price, act } from './logic.js';

const T = TREE_MAP;
const UNS = FLAVORS.findIndex((f) => f.none);
const view = { x: 20, y: 16, s: 0.7, init: false }; // panorering och zoom sparas mellan omritningar
let sel = null; // vald nod
let drag = null, dragged = false;
const PART_N = { variety: (v) => VARIETIES[v].n, cut: (v) => `${CUTS[v].n} cut`, fry: (v) => (v === 'regular' ? 'Regular frying' : FRIES[v].n), flavor: (v) => FLAVORS[v].n, bag: (v) => BAGS[v].n };
const ROOT_N = { pot: 'Potatoes' };

// Noden för en receptdel (för linjerna från upptäckterna).
function partNode(k, v) {
  if (BASE_PARTS[k] === v) return `b:${k}:${v}`;
  if (k === 'flavor' && v === UNS) return 'unsalted';
  if (k === 'variety') return VARIETY_UNLOCK[v] ? `v:${v}` : null;
  const n = SKILL_TREE.find((x) => x.part && x.part[0] === k && x.part[1] === v);
  return n ? n.id : null;
}
// Delarna en upptäckt kopplas till: alla delar som inte är grunddelar, och alltid smaken.
function discParts(r) {
  return PARTS.filter((k) => k === 'flavor' || BASE_PARTS[k] !== r[k]).map((k) => partNode(k, r[k])).filter(Boolean);
}

// Hela grafen: noder med läge och linjer. Byggs om varje gång (billigt, några hundra noder som mest).
function model() {
  const N = new Map(), E = [];
  const add = (id, o) => {
    const p = T.pos[id];
    if (!p && o.x === undefined) return;
    N.set(id, { id, x: o.x ?? p[0], y: o.y ?? p[1], ...o });
    const par = o.par ?? (p && p[2]);
    if (par) E.push({ a: par, b: id });
  };
  // rötter: en per färdighet som har noder, plus potatissorterna
  for (const sk of Object.keys(SKILLS)) if (T.pos['s:' + sk]) add('s:' + sk, { kind: 'root', n: SKILLS[sk].n, sub: `your level ${level(sk)}`, st: 'own' });
  add('s:pot', { kind: 'root', n: ROOT_N.pot, sub: 'new kinds as you grow', st: 'own' });
  for (const [k, v] of Object.entries(BASE_PARTS)) add(`b:${k}:${v}`, { kind: 'base', n: PART_N[k](v), sub: 'from the start', st: 'own' });
  add('unsalted', { kind: 'base', n: FLAVORS[UNS].n, sub: 'empty seasoning drum', st: 'own' });
  for (const v of Object.keys(VARIETY_UNLOCK)) add(`v:${v}`, { kind: 'variety', n: VARIETIES[v].n, sub: partOpen('variety', v) ? '✓ unlocked' : 'goals under New potatoes', st: partOpen('variety', v) ? 'own' : 'locked', v });
  // noderna i SKILL_TREE. Saknas de i TREE_MAP läggs de under sin färdighet.
  const low = {};
  for (const [id, p] of Object.entries(T.pos)) low[p[0]] = Math.max(low[p[0]] ?? 0, id.startsWith('d:') ? 0 : p[1]);
  for (const n of SKILL_TREE) {
    const block = nodeBlock(n), own = hasNode(n.id);
    const st = own ? 'own' : block ? 'locked' : 'open';
    const sub = own ? '✓ unlocked' : block || `${n.pts} pt${n.pts > 1 ? 's' : ''}${n.price ? ' + ' + money(price(n.price)) : ''}`;
    if (T.pos[n.id]) add(n.id, { kind: 'node', n: n.n, sub, st, node: n });
    else {
      const r = T.pos['s:' + n.skill], x = r ? r[0] : 10.5, y = (low[x] = (low[x] ?? 0) + 1);
      add(n.id, { kind: 'node', n: n.n, sub, st, node: n, x, y, par: r ? 's:' + n.skill : null });
    }
  }
  // upptäckter: kända recept på sina platser (??? om de inte är hittade), övriga upptäckta i rader under
  const dl = [];
  for (const r of RECIPES) {
    const found = owns(r.id), id = 'd:' + r.id;
    if (!T.pos[id]) { if (found) dl.push(r); continue; }
    add(id, { kind: 'disc', n: found ? r.n : '???', sub: found ? '✓ discovered' : bonusText(r.id) || 'not found yet', st: found ? 'found' : 'unknown', r });
  }
  for (const rid of G.found || []) { const r = recipeById(rid); if (!T.pos['d:' + r.id] && !dl.includes(r)) dl.push(r); }
  dl.forEach((r, i) => add('d:' + r.id, { kind: 'disc', n: r.n, sub: '✓ discovered', st: 'found', r, x: i % T.perRow, y: T.discRow + 1.2 + Math.floor(i / T.perRow) }));
  for (const d of N.values()) if (d.kind === 'disc') for (const p of discParts(d.r)) if (N.has(p)) E.push({ a: p, b: d.id, disc: true });
  return { N, E };
}
function bonusText(rid) {
  const b = DISCOVERY.bonus[rid];
  if (!b) return '';
  const t = [];
  if (b.pts) t.push(`+${b.pts} pt${b.pts > 1 ? 's' : ''}`);
  if (b.money) t.push(money(b.money));
  if (b.price) t.push(`+${Math.round((b.price - 1) * 100)} % price`);
  return 'Bonus: ' + t.join(', ');
}
const px = (d) => d.x * T.dx, py = (d) => d.y * T.dy;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// HTML för grafen och rutan med detaljer under.
export function treeHTML() {
  const { N, E } = model();
  if (sel && !N.has(sel)) sel = null;
  const W = Math.max(...[...N.values()].map((d) => px(d))) + T.w + 20, H = Math.max(...[...N.values()].map((d) => py(d))) + T.h + 20;
  const near = sel ? new Set(E.filter((e) => e.a === sel || e.b === sel).flatMap((e) => [e.a, e.b])) : null;
  let svg = `<svg class="tlines" width="${W}" height="${H}">`;
  // rubrik för upptäckterna
  svg += `<text x="0" y="${T.discRow * T.dy - 14}" class="thead">DISCOVERIES · make new combinations on a line to find more</text>`;
  for (const e of E) {
    const a = N.get(e.a), b = N.get(e.b);
    if (!a || !b) continue;
    const x1 = px(a) + T.w / 2, y1 = py(a) + T.h, x2 = px(b) + T.w / 2, y2 = py(b), m = (y1 + y2) / 2;
    const cls = ['tl', e.disc ? 'disc' : '', b.st === 'own' || b.st === 'found' ? 'own' : '', sel && (e.a === sel || e.b === sel) ? 'hi' : ''].join(' ');
    svg += `<path class="${cls}" data-a="${e.a}" data-b="${e.b}" d="M${x1},${y1} C${x1},${m} ${x2},${m} ${x2},${y2}"/>`;
  }
  svg += '</svg>';
  let nodes = '';
  for (const d of N.values()) {
    const cls = ['tn', d.kind, d.st, d.id === sel ? 'sel' : '', near && !near.has(d.id) ? 'dimmed' : ''].join(' ');
    nodes += `<button class="${cls}" data-a="tnode" data-t="${d.id}" style="left:${px(d)}px;top:${py(d)}px;width:${T.w}px;height:${T.h}px"><b>${esc(d.n)}</b><small>${esc(d.sub)}</small></button>`;
  }
  return `<div class="tview" data-w="${W}" data-h="${H}"><div class="tworld" style="${tf()}">${svg}${nodes}</div>` +
    '<div class="tzoom"><button data-a="tzoom" data-v="1">+</button><button data-a="tzoom" data-v="-1">−</button><button data-a="tzoom" data-v="0">Fit</button></div></div>' +
    `<div class="tinfo">${infoHTML(N)}</div>`;
}
const tf = () => `transform:translate(${view.x}px,${view.y}px) scale(${view.s})`;

function infoHTML(N) {
  const d = sel && N.get(sel);
  if (!d) return '<p class="dim">Click a box to see what it does, click it again to unlock it. Drag to move around and scroll to zoom. Lines show what leads to what: glowing boxes can be unlocked now, grey ones need more first.</p>';
  let h = `<h4>${esc(d.n)}</h4>`;
  if (d.kind === 'root') return h + `<p class="dim">${d.id === 's:pot' ? 'New kinds of potato open up as your business grows, see New potatoes below.' : `${SKILLS[d.id.slice(2)].d}. Doing the work gives experience, and every level gives a skill point.`}</p>`;
  if (d.kind === 'base') return h + '<p class="dim">You have this from the start.</p>';
  if (d.kind === 'variety') return h + `<p class="dim">${VARIETIES[d.v].d}. ${d.st === 'own' ? 'Unlocked. Order it under Ordering and choose it for a line under Production.' : 'Opens up when you reach its goals, see New potatoes below.'}</p>`;
  if (d.kind === 'node') {
    const n = d.node, block = nodeBlock(n), c = price(n.price), par = parentOf(n.id);
    h += `<p>${esc(n.d)}</p><p class="dim">Needs ${SKILLS[n.skill].n} level ${n.lvl}${par && SKILL_TREE.some((x) => x.id === par) ? ` and ${SKILL_TREE.find((x) => x.id === par).n}` : ''} · ${n.pts} skill point${n.pts > 1 ? 's' : ''}${c ? ' + ' + money(c) : ''}</p>`;
    return h + (hasNode(n.id) ? '<span class="ok">✓ Unlocked</span>' : block ? `<small class="lock">${block}</small>`
      : `<button data-a="node" data-t="${n.id}" ${G.money < c ? 'disabled' : ''}>Unlock · ${n.pts} pt${n.pts > 1 ? 's' : ''}${c ? ' + ' + money(c) : ''}</button>`);
  }
  // upptäckt
  const r = d.r, parts = PARTS.map((k) => `${PART_N[k](r[k])}${partOpen(k, r[k]) ? '' : ' <span class="bad">(locked)</span>'}`).join(' · ');
  if (d.st === 'unknown') {
    h += `<p class="dim">A famous recipe nobody has made here yet. Something with ${FLAVORS[r.flavor].n.toLowerCase()}${r.bag === 'maxi' ? ' in a big bag' : ''}. The lines show which parts lead to it.</p>`;
    const ready = PARTS.every((k) => partOpen(k, r[k]));
    h += `<p class="${ready ? 'ok' : 'dim'}">${ready ? 'You have all the parts it needs. Try combinations on a line!' : 'Needs more parts from the tree.'}</p>`;
  } else h += `<p class="dim">${parts}</p>`;
  const b = bonusText(r.id);
  return h + (b ? `<p>${d.st === 'unknown' ? 'When you find it: ' : ''}${b.replace('Bonus: ', 'bonus ')}</p>` : '');
}

// ---------- vy: panorera, zooma, välja ----------
const vp = () => document.querySelector('#pBody .tview');
function apply() {
  const w = document.querySelector('#pBody .tworld');
  if (w) w.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`;
}
function clampView() {
  const v = vp();
  if (!v) return;
  const W = +v.dataset.w * view.s, H = +v.dataset.h * view.s, cw = v.clientWidth, ch = v.clientHeight;
  view.x = Math.min(cw * 0.6, Math.max(cw * 0.4 - W, view.x));
  view.y = Math.min(ch * 0.6, Math.max(ch * 0.4 - H, view.y));
}
function zoomAt(f, cx, cy) {
  const s = Math.min(T.zoom[1], Math.max(T.zoom[0], view.s * f));
  view.x = cx - ((cx - view.x) * s) / view.s; view.y = cy - ((cy - view.y) * s) / view.s; view.s = s;
  clampView(); apply();
}
// Visa hela trädet i bredd, från toppen.
function fit() {
  const v = vp();
  if (!v) return;
  view.s = Math.min(T.zoom[1], Math.max(T.zoom[0], (v.clientWidth - 24) / +v.dataset.w));
  view.x = 12; view.y = 12; apply();
}
// Anropas efter att panelen ritats om.
function onWheel(e) {
  const t = e.currentTarget;
  e.preventDefault();
  const r = t.getBoundingClientRect();
  zoomAt(Math.pow(1.0015, -e.deltaY), e.clientX - r.left, e.clientY - r.top);
}
export function treeMounted() {
  const t = vp();
  if (!t) return;
  if (!t._wheel) { t._wheel = true; t.addEventListener('wheel', onWheel, { passive: false }); }
  if (!view.init) { view.init = true; fit(); view.s = Math.max(view.s, T.start); apply(); } // börja läsbart, Fit visar allt
  apply();
}
// Flytta vyn så att noden syns (handkontrollen flyttar fokus mellan noderna).
function show(id) {
  const v = vp(), el = v && v.querySelector(`.tn[data-t="${CSS.escape(id)}"]`);
  if (!el) return;
  const x = el.offsetLeft * view.s + view.x, y = el.offsetTop * view.s + view.y, w = T.w * view.s, h = T.h * view.s, m = 20;
  if (x < m || x + w > v.clientWidth - m) view.x += v.clientWidth / 2 - (x + w / 2);
  if (y < m || y + h > v.clientHeight - m) view.y += v.clientHeight / 2 - (y + h / 2);
  v.scrollTop = 0; v.scrollLeft = 0; apply();
}
function select(id) {
  sel = id;
  const v = vp();
  if (!v) return;
  const { N, E } = model(), near = new Set(E.filter((e) => e.a === id || e.b === id).flatMap((e) => [e.a, e.b]));
  v.querySelectorAll('.tn').forEach((el) => { el.classList.toggle('sel', el.dataset.t === id); el.classList.toggle('dimmed', !near.has(el.dataset.t)); });
  v.querySelectorAll('.tl').forEach((el) => el.classList.toggle('hi', el.dataset.a === id || el.dataset.b === id));
  const info = document.querySelector('#pBody .tinfo');
  if (info) info.innerHTML = infoHTML(N);
}
// Klick på en nod: första klicket väljer, nästa låser upp om det går (samma med ✕ på handkontrollen).
export function treeClick(id) {
  if (dragged) { dragged = false; return; }
  const n = SKILL_TREE.find((x) => x.id === id);
  if (sel === id && n && !nodeBlock(n)) { act('unlockNode', { id }); return; }
  select(id);
}
export function treeZoom(v) {
  const t = vp();
  if (!t) return;
  if (!v) fit(); else zoomAt(v > 0 ? 1.25 : 0.8, t.clientWidth / 2, t.clientHeight / 2);
}
// Handkontrollen: fokus på en nod väljer den och flyttar vyn dit.
export function treeFocus(el) { show(el.dataset.t); select(el.dataset.t); }
// Höger spak panorerar, L2/R2 zoomar. Returnerar true om trädet tog emot (då scrollas inte panelen).
export function treePad(rx, ry, zin, zout, dt, active) {
  const t = vp();
  if (!t || !active) return false;
  if (rx || ry) { view.x -= rx * T.padPan * dt; view.y -= ry * T.padPan * dt; clampView(); apply(); }
  if (zin || zout) zoomAt(Math.pow(T.padZoom, (zin - zout) * dt), t.clientWidth / 2, t.clientHeight / 2);
  return true;
}

// Mus: dra för att panorera, hjulet zoomar runt pekaren. Kopplas en gång till panelen.
export function initTree(body) {
  body.addEventListener('mousedown', (e) => {
    const t = e.target.closest('.tview');
    if (!t || e.button !== 0 || e.target.closest('.tzoom')) return;
    drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; dragged = false;
  });
  addEventListener('mousemove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!dragged && Math.abs(dx) + Math.abs(dy) < 5) return;
    dragged = true; view.x = drag.vx + dx; view.y = drag.vy + dy; clampView(); apply();
  });
  addEventListener('mouseup', () => { drag = null; setTimeout(() => { dragged = false; }, 0); });
  // ett drag ska inte räknas som klick på noden man släppte på
  body.addEventListener('click', (e) => { if (dragged && e.target.closest('.tview')) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
  // Hjulet lyssnas bara på själva trädet (se treeMounted): en icke-passiv wheel-lyssnare på hela panelen
  // tvingar webbläsaren att vänta på spelet vid varje skrollsteg, det gjorde skrollen laggig.
}
