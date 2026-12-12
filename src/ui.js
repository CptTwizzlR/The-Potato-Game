// HUD, uppmaningar, toast-meddelanden och köp-/kontorspaneler.
import { G, session } from './state.js';
import { TIERS, FLAVORS, LINE_Z, LINE_COST, MAX_LEVEL, buyCost, upgradeCost, money, POTATO_PACKS, PLACE, DAY_LENGTH } from './config.js';
import { lines } from './world.js';
import { act, ptime, isAuto, canWork, dailyBills, canGoBankrupt, gameDay } from './logic.js';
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

const CAT = { potatoes: 'Potatoes', machines: 'Machines', building: 'Building', rent: 'Rent', electricity: 'Electricity', water: 'Water', upkeep: 'Machine upkeep' };
const sumOut = (t) => Object.values(t.out).reduce((a, b) => a + b, 0);

function renderOffice() {
  const n = G.lines.length, br = canGoBankrupt();
  const ns = JSON.stringify(['o', n, G.money, G.stock.potatoes, G.today, confirmReset, br]);
  if (ns === sig) return; sig = ns;
  const bills = dailyBills(), billSum = Object.values(bills).reduce((a, b) => a + b, 0);
  const t = G.today, y = G.days[G.days.length - 1];
  let h = `<small class="dim">Office</small><h2>Run the business</h2>`;
  h += `<h3>Buy potatoes</h3><p class="dim">In storage: ${G.stock.potatoes} of ${PLACE.storage}. Bigger packs are cheaper per potato.</p><div class="seg">` +
    POTATO_PACKS.map((p, i) => `<button data-a="pot" data-v="${i}" ${G.money < p.price || G.stock.potatoes + p.n > PLACE.storage ? 'disabled' : ''}>${p.n} for ${money(p.price)} <span class="dim">(${money((p.price / p.n).toFixed(2))} each)</span></button>`).join('') + '</div>';
  h += `<h3>Today (day ${t.day})</h3><table class="fin"><tr><td>Income</td><td>${money(t.income)}</td></tr>` +
    Object.entries(t.out).map(([k, v]) => `<tr><td>${CAT[k] || k}</td><td class="neg">−${money(v)}</td></tr>`).join('') +
    `<tr><td><b>Result so far</b></td><td class="${t.income - sumOut(t) < 0 ? 'neg' : ''}">${money(t.income - sumOut(t))}</td></tr></table>`;
  h += `<h3>Bills at the end of the day</h3><table class="fin">` +
    Object.entries(bills).filter(([, v]) => v).map(([k, v]) => `<tr><td>${CAT[k]}</td><td>${money(v)}</td></tr>`).join('') +
    `<tr><td><b>Total</b></td><td>${money(billSum)}</td></tr></table>`;
  if (y) h += `<p class="dim">Yesterday: income ${money(y.income)}, expenses ${money(y.expenses)}, result ${money(y.income - y.expenses)}.</p>`;
  h += `<h3>Premises</h3>` + (n < LINE_Z.length
    ? `<button class="wide" data-a="line" ${G.money < LINE_COST[n] ? 'disabled' : ''}>Build line ${n + 1} – ${money(LINE_COST[n])}</button>`
    : `<p class="dim">${PLACE.name}: room for one line and ${PLACE.storage} potatoes. Rent ${money(PLACE.rent)} per day. Bigger premises are coming later.</p>`);
  if (br) h += `<h3 class="neg">Out of money</h3><p>You can't afford more potatoes and have nothing left to sell. You can keep going if money comes in, or declare bankruptcy and end the game.</p><button class="wide" data-a="bankrupt">Declare bankruptcy</button>`;
  h += `<button class="wide" data-a="reset">${confirmReset ? 'Click again to erase everything' : 'Start over from scratch'}</button>`;
  $('pBody').innerHTML = h;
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
    if (a === 'pot') act('buyPotatoes', { i: v });
    if (a === 'bankrupt') { act('bankrupt'); showGameOver(); }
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
  if (canGoBankrupt()) return ['Out of money', 'Go to the office. You can declare bankruptcy there if you want to end the game.'];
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
  if (s.k === 0) return canWork(s) ? `<b>Hold E</b> ${s.d.verb.toLowerCase()} <span class="dim">(${G.stock.potatoes} in storage)</span>${tail}${bar}` : G.stock.potatoes ? `The belt is full at the intake${tail}` : `No potatoes in storage. Buy more at the office.${tail}`;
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
  $('hMoney').classList.toggle('neg', G.money < 0);
  const f = (G.time % DAY_LENGTH) / DAY_LENGTH, mins = Math.floor((6 * 60 + f * 24 * 60) % (24 * 60));
  $('hDayL').textContent = 'Day ' + gameDay();
  $('hClock').textContent = String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
  $('hPot').textContent = G.stock.potatoes;
  $('hBags').textContent = G.sold;
  $('hQ').textContent = G.qs.length ? Math.round((G.qs.reduce((a, b) => a + b, 0) / G.qs.length) * 100) + ' %' : '–';
  const [a, b] = goal();
  $('gTitle').textContent = a; $('gTxt').textContent = b;
  const broken = [];
  for (const l of lines) if (l) for (const s of l.st) if (s.broken) broken.push(`<div>Stopped: ${s.d.name}, line ${l.i + 1}</div>`);
  if (G.money < 0) broken.unshift(`<div>Cash is negative. Rent and bills keep coming every day.</div>`);
  if (!G.stock.potatoes) broken.push(`<div style="background:rgba(60,45,10,.9);border-color:var(--y)">No potatoes in storage. Buy more at the office.</div>`);
  $('alerts').innerHTML = broken.join('');
  renderPanel();
}

// ---------- konkurs ----------
export function showGameOver() {
  if (!G.bankrupt) return;
  closePanel();
  if (document.exitPointerLock) document.exitPointerLock();
  session.started = false;
  $('overTxt').textContent = `Your company lasted ${gameDay()} days, sold ${G.sold} bags of chips and earned ${money(G.earned)} in total. Time for a fresh start.`;
  $('over').style.display = 'grid';
  $('overBtn').onclick = () => act('reset');
}
