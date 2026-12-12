// HUD, uppmaningar, toast-meddelanden och köp-/kontorspaneler.
import { G, session } from './state.js';
import { TIERS, FLAVORS, LINE_Z, LINE_COST, MAX_LEVEL, buyCost, upgradeCost, money } from './config.js';
import { lines } from './world.js';
import { act, ptime, isAuto, canWork } from './logic.js';
import { fryColor } from './items.js';

const $ = (id) => document.getElementById(id);

let toastTimer = 0;
export function toast(t) {
  const e = $('toast');
  e.textContent = t;
  e.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { e.style.opacity = 0; }, 2600);
}

// ---------- paneler ----------
let sig = '', confirmReset = false;

export function openPanel(t) {
  session.panel = t; sig = ''; confirmReset = false;
  if (session.locked && document.exitPointerLock) document.exitPointerLock();
  $('panel').style.display = 'block';
  renderPanel();
}
export function closePanel() {
  session.panel = null;
  $('panel').style.display = 'none';
}

function renderOffice() {
  const n = G.lines.length;
  const ns = JSON.stringify(['o', n, G.money >= (LINE_COST[n] || 1e12), confirmReset, G.sold]);
  if (ns === sig) return; sig = ns;
  $('pBody').innerHTML = `<small class="dim">Office</small><h2>Expand the factory</h2>
  <div class="row"><span>Lines</span><b>${n} of ${LINE_Z.length}</b></div>
  <div class="row"><span>Bags sold in total</span><b>${G.sold}</b></div>` +
  (n < LINE_Z.length
    ? `<button class="wide" data-a="line" ${G.money < LINE_COST[n] ? 'disabled' : ''}>Build line ${n + 1} – ${money(LINE_COST[n])}</button><p class="dim">A new line starts with manual work at every step, just like the first one.</p>`
    : '<p class="ok">The shed only has room for one line. Bigger premises are coming later.</p>') +
  `<h3>Coming later</h3><p class="dim">Export chains, customers and orders, buying potatoes and multiplayer where you help each other out.</p>
  <button class="wide" data-a="reset">${confirmReset ? 'Click again to erase everything' : 'Start over from scratch'}</button>`;
}

function renderStation(s) {
  const t = s.data.tier, l = s.data.lvl;
  const ns = JSON.stringify([s.line.i, s.k, t, l, s.broken, Math.floor(G.money / 10), G.flavor]);
  if (ns === sig) return; sig = ns;
  let h = `<small class="dim">Line ${s.line.i + 1} · station ${s.k + 1} of 7</small><h2>${s.d.name}</h2><p>${s.d.info}</p>`;
  h += s.broken
    ? `<p class="bad">Broken: ${s.d.fault}. Hold E at the station to repair it.</p>`
    : `<p class="${t ? 'ok' : 'dim'}">${t ? `${TIERS[t].n} machine, level ${l + 1} · ${Math.round(60 / ptime(s))} per min` : 'Manual work. Hold E to do the job yourself.'}</p>`;
  if (s.d.id === 'krydd') h += `<h3>Flavour</h3><div class="seg">${FLAVORS.map((f, k) => `<button data-a="fl" data-v="${k}" class="${G.flavor === k ? 'on' : ''}">${f.n}</button>`).join('')}</div>`;
  h += '<h3>Machine</h3>' + [1, 2, 3].map((k) => {
    const c = buyCost(s.k, k);
    const btn = k === t ? '<button class="on" disabled>Installed</button>'
      : `<button data-a="buy" data-v="${k}" ${k < t || G.money < c ? 'disabled' : ''}>${k < t ? 'Lower' : 'Buy'}</button>`;
    return `<div class="tier"><b>${TIERS[k].n} – ${money(c)}</b><small>${TIERS[k].d}</small>${btn}</div>`;
  }).join('');
  if (t) h += l < MAX_LEVEL
    ? `<button class="wide" data-a="up" ${G.money < upgradeCost(s.k, t, l) ? 'disabled' : ''}>Upgrade speed to level ${l + 2} – ${money(upgradeCost(s.k, t, l))}</button>`
    : '<p class="dim">Top speed level reached.</p>';
  h += '<p class="dim">F or Esc closes</p>';
  $('pBody').innerHTML = h;
}

function renderPanel() {
  if (!session.panel) return;
  if (session.panel === 'office') renderOffice(); else renderStation(session.panel);
}

export function initUI() {
  $('x').onclick = closePanel;
  $('pBody').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    const s = session.panel;
    if (!b || !s) return;
    const a = b.dataset.a, v = +b.dataset.v;
    if (a === 'line') act('line');
    if (a === 'reset') { if (confirmReset) act('reset'); else confirmReset = true; }
    if (a === 'fl') act('flavor', { v });
    if (a === 'buy') act('buy', { s, t: v });
    if (a === 'up') act('upgrade', { s });
    sig = ''; renderPanel();
  });
}

// ---------- HUD ----------
function goal() {
  const st = G.lines[0].st, machines = G.lines.reduce((a, l) => a + l.st.filter((s) => s.tier).length, 0);
  if (G.sold === 0) return ['Sell your first bag', 'Start at station 1: hold E to put a potato on the belt. Follow the potato and hold E at every step. Sell the crate at station 7.'];
  if (!machines) return ['Buy your first machine', 'Go to a station and press F. The intake is the cheapest to automate.'];
  if (st.some((s) => !s.tier)) return ['Automate line 1', `${st.filter((s) => s.tier).length} of 7 steps have a machine. Cheap machines break down more often, hold E to repair.`];
  if (G.lines.length < LINE_Z.length) return [`Build line ${G.lines.length + 1}`, `Go to the office by the entrance. Costs ${money(LINE_COST[G.lines.length])}.`];
  return ['The factory is full', 'Upgrade to Industrial machines. Export and multiplayer are coming in a later version.'];
}

function promptText() {
  const s = session.target;
  if (!s || session.panel || session.mode === 'tour') return '';
  if (s === 'office') return '<b>E</b> office: expand the factory';
  const tail = ' <span class="dim">· F buy machine</span>';
  if (s.broken && isAuto(s)) return `<b>Hold E</b> repair ${s.d.name.toLowerCase()} <span class="dim">(${s.d.fault.toLowerCase()})</span><div class="pb"><i style="width:${Math.round(s.repair * 100)}%"></i></div>`;
  if (isAuto(s)) return `${s.d.name}: ${TIERS[s.data.tier].n} machine, level ${s.data.lvl + 1}${s.k === 6 ? ` · ${s.line.crate.length} bags in the crate` : ''} <span class="dim">· F upgrade</span>`;
  const bar = `<div class="pb"><i style="width:${Math.round(s.prog * 100)}%"></i></div>`;
  if (s.k === 0) return canWork(s) ? `<b>Hold E</b> ${s.d.verb.toLowerCase()}${tail}${bar}` : `The belt is full at the intake${tail}`;
  if (s.k === 6) {
    const n = s.line.crate.length, sum = s.line.crate.reduce((a, c) => a + c.p, 0);
    return n ? `<b>Hold E</b> sell the crate: ${n} bags, ${money(sum)}${tail}${bar}` : 'The crate is empty' + tail;
  }
  if (!s.busy) return `${s.d.name}: waiting for potatoes${tail}`;
  if (s.k === 3) return s.frying
    ? `<b>Keep holding E</b>, release to lift <span style="color:#${fryColor(s.t).getHexString()}">${s.t.toFixed(1)} s</span> <span class="dim">(best around 3.5 s)</span>`
    : '<b>Hold E</b> to lower the basket into the oil' + tail;
  return `<b>Hold E</b> to ${s.d.verb.toLowerCase()}${tail}${bar}`;
}

let hudT = 0, lastPrompt = '';
export function updateHUD(dt) {
  const pt = promptText();
  if (pt !== lastPrompt) {
    lastPrompt = pt;
    const pr = $('prompt');
    pr.style.display = pt ? 'block' : 'none';
    pr.innerHTML = pt;
  }
  hudT += dt;
  if (hudT < 0.2) return;
  hudT = 0;
  $('hMoney').textContent = money(G.money);
  $('hBags').textContent = G.sold;
  $('hQ').textContent = G.qs.length ? Math.round((G.qs.reduce((a, b) => a + b, 0) / G.qs.length) * 100) + ' %' : '–';
  const [a, b] = goal();
  $('gTitle').textContent = a; $('gTxt').textContent = b;
  const broken = [];
  for (const l of lines) if (l) for (const s of l.st) if (s.broken) broken.push(`<div>Stopped: ${s.d.name}, line ${l.i + 1}</div>`);
  $('alerts').innerHTML = broken.join('');
  renderPanel();
}
