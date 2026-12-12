// HUD, uppmaningar, toast-meddelanden och köp-/kontorspaneler.
import { G, session } from './state.js';
import { STATIONS, TIERS, FLAVORS, LINE_Z, LINE_COST, MAX_LEVEL, buyCost, upgradeCost } from './config.js';
import { lines } from './world.js';
import { act, ptime, isAuto } from './logic.js';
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
  $('pBody').innerHTML = `<small class="dim">Kontoret</small><h2>Bygg ut fabriken</h2>
  <div class="row"><span>Linjer</span><b>${n} av ${LINE_Z.length}</b></div>
  <div class="row"><span>Sålda påsar totalt</span><b>${G.sold}</b></div>` +
  (n < LINE_Z.length
    ? `<button class="wide" data-a="line" ${G.money < LINE_COST[n] ? 'disabled' : ''}>Bygg linje ${n + 1} – ${LINE_COST[n]} kr</button><p class="dim">En ny linje börjar med handarbete i alla steg, precis som den första.</p>`
    : '<p class="ok">Hallen är full. Fler hallar kommer senare.</p>') +
  `<h3>Kommer senare</h3><p class="dim">Exportkedjor, kunder och ordrar, inköp av potatis och multiplayer där ni är flera som hjälps åt.</p>
  <button class="wide" data-a="reset">${confirmReset ? 'Klicka igen för att radera allt' : 'Börja om från början'}</button>`;
}

function renderStation(s) {
  const t = s.data.tier, l = s.data.lvl;
  const ns = JSON.stringify([s.line.i, s.k, t, l, s.broken, Math.floor(G.money / 10), G.flavor]);
  if (ns === sig) return; sig = ns;
  let h = `<small class="dim">Linje ${s.line.i + 1} · station ${s.k + 1} av 7</small><h2>${s.d.name}</h2><p>${s.d.info}</p>`;
  h += s.broken
    ? `<p class="bad">Trasig: ${s.d.fault}. Håll E vid stationen för att laga.</p>`
    : `<p class="${t ? 'ok' : 'dim'}">${t ? `${TIERS[t].n} maskin, nivå ${l + 1} · ${Math.round(60 / ptime(s))} st/min` : 'Handarbete. Du gör jobbet själv med E.'}</p>`;
  if (s.d.id === 'krydd') h += `<h3>Krydda</h3><div class="seg">${FLAVORS.map((f, k) => `<button data-a="fl" data-v="${k}" class="${G.flavor === k ? 'on' : ''}">${f.n}</button>`).join('')}</div>`;
  h += '<h3>Maskin</h3>' + [1, 2, 3].map((k) => {
    const c = buyCost(s.k, k);
    const btn = k === t ? '<button class="on" disabled>Installerad</button>'
      : `<button data-a="buy" data-v="${k}" ${k < t || G.money < c ? 'disabled' : ''}>${k < t ? 'Lägre' : 'Köp'}</button>`;
    return `<div class="tier"><b>${TIERS[k].n} – ${c} kr</b><small>${TIERS[k].d}</small>${btn}</div>`;
  }).join('');
  if (t) h += l < MAX_LEVEL
    ? `<button class="wide" data-a="up" ${G.money < upgradeCost(s.k, t, l) ? 'disabled' : ''}>Uppgradera hastighet till nivå ${l + 2} – ${upgradeCost(s.k, t, l)} kr</button>`
    : '<p class="dim">Högsta hastighetsnivån.</p>';
  h += '<p class="dim">F eller Esc stänger</p>';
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
  if (G.sold === 0) return ['Sälj din första påse', 'Börja vid station 1: tryck E för att lägga potatis på bandet. Följ potatisen och gör varje steg. Sälj lådan vid station 7.'];
  if (!machines) return ['Köp din första maskin', 'Gå till en station och tryck F. Intaget är billigast att automatisera.'];
  if (st.some((s) => !s.tier)) return ['Automatisera linje 1', `${st.filter((s) => s.tier).length} av 7 steg har maskin. Billiga maskiner går sönder oftare, håll E för att laga.`];
  if (G.lines.length < LINE_Z.length) return [`Bygg linje ${G.lines.length + 1}`, `Gå till kontoret vid ingången. Kostar ${LINE_COST[G.lines.length]} kr.`];
  return ['Fabriken är full', 'Uppgradera till Industri-maskiner. Export och multiplayer kommer i nästa version.'];
}

function promptText() {
  const s = session.target;
  if (!s || session.panel || session.mode === 'tour') return '';
  if (s === 'office') return '<b>E</b> kontoret: bygg ut fabriken';
  const tail = ' <span class="dim">· F köp maskin</span>';
  if (s.broken && isAuto(s)) return `<b>Håll E</b> laga ${s.d.name.toLowerCase()} <span class="dim">(${s.d.fault.toLowerCase()})</span><div class="pb"><i style="width:${Math.round(s.repair * 100)}%"></i></div>`;
  if (isAuto(s)) return `${s.d.name}: ${TIERS[s.data.tier].n} maskin, nivå ${s.data.lvl + 1}${s.k === 6 ? ` · ${s.line.crate.length} påsar i lådan` : ''} <span class="dim">· F uppgradera</span>`;
  if (s.k === 0) return `<b>E</b> ${s.d.verb.toLowerCase()}${tail}`;
  if (s.k === 6) {
    const n = s.line.crate.length, sum = s.line.crate.reduce((a, c) => a + c.p, 0);
    return n ? `<b>E</b> sälj lådan: ${n} påsar, ${sum} kr${tail}` : 'Lådan är tom' + tail;
  }
  if (!s.busy) return `${s.d.name}: väntar på potatis${tail}`;
  if (s.k === 3) return s.frying
    ? `<b>E</b> lyft korgen <span style="color:#${fryColor(s.t).getHexString()}">${s.t.toFixed(1).replace('.', ',')} s</span> <span class="dim">(bäst runt 3,5 s)</span>`
    : '<b>E</b> sänk ned i oljan' + tail;
  return `<b>E</b> ${s.d.verb.toLowerCase()} (${s.prog}/${s.d.n})${tail}`;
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
  $('hMoney').textContent = G.money + ' kr';
  $('hBags').textContent = G.sold;
  $('hQ').textContent = G.qs.length ? Math.round((G.qs.reduce((a, b) => a + b, 0) / G.qs.length) * 100) + ' %' : '–';
  const [a, b] = goal();
  $('gTitle').textContent = a; $('gTxt').textContent = b;
  const broken = [];
  for (const l of lines) if (l) for (const s of l.st) if (s.broken) broken.push(`<div>Stopp: ${s.d.name}, linje ${l.i + 1}</div>`);
  $('alerts').innerHTML = broken.join('');
  renderPanel();
}
