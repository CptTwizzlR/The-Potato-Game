// HUD, uppmaningar, toast-meddelanden och köp-/kontorspaneler.
import { G, session } from './state.js';
import { STATIONS, TIERS, FLAVORS, LINE_Z, LINE_COST, MAX_LEVEL, buyCost, upgradeCost, money, POTATO_PACKS, PLACE, DAY_LENGTH, DELIVERY, CLASSES, PARTS, CARRY, BELT_COST, PREMISES } from './config.js';
import { lines } from './world.js';
import { act, ptime, isAuto, canWork, dailyBills, canGoBankrupt, gameDay, incomingPotatoes, pendingMachine, price, salePrice, myClass, partsInStock, incomingParts, hasBelt, carryCap } from './logic.js';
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
  $('panel').classList.toggle('pc', t === 'office');
  if (session.locked && document.exitPointerLock) document.exitPointerLock();
  $('panel').style.display = 'block';
  renderPanel();
}
export function closePanel() {
  session.panel = null;
  $('panel').style.display = 'none';
}

const CAT = { potatoes: 'Potatoes', machines: 'Machines', building: 'Building', rent: 'Rent', electricity: 'Electricity', water: 'Water', upkeep: 'Machine upkeep', parts: 'Spare parts', equipment: 'Equipment' };
const sumOut = (t) => Object.values(t.out).reduce((a, b) => a + b, 0);

// Kontorsdatorn: all management sker här, flik för flik.
const TABS = [['buy', 'Purchasing'], ['store', 'Storage'], ['fin', 'Finances'], ['shop', 'Machine shop'], ['prod', 'Production']];
let pcTab = 'buy';
const eta = (o) => { const t = Math.max(0, Math.ceil(o.eta - G.time)); return t >= 60 ? `${Math.floor(t / 60)} min ${t % 60} s` : `${t} s`; };

function tabBuy() {
  const free = PLACE.storage - G.stock.potatoes - incomingPotatoes();
  return `<h3>Potatoes</h3><p class="dim">Delivered to storage about ${DELIVERY.potatoes} seconds after you order. Bigger packs are cheaper per potato. Free storage: ${free} of ${PLACE.storage}.</p><div class="seg">` +
    POTATO_PACKS.map((p, i) => { const c = price(p.price); return `<button data-a="pot" data-v="${i}" ${G.money < c || p.n > free ? 'disabled' : ''}>${p.n} for ${money(c)} <span class="dim">(${money((c / p.n).toFixed(2))} each)</span></button>`; }).join('') + '</div>' +
    equipTable() +
    `<h3>Spare parts</h3><p class="dim">Delivered about ${DELIVERY.parts} seconds after you order. A broken machine stands still until you open the hatch and fit a new part.</p>` + partsTable();
}

// Bärredskap: utan band bär man varorna mellan stationerna.
function equipTable() {
  const cur = G.equip.carry, pend = G.orders.find((o) => o.kind === 'carry');
  let h = `<h3>Carrying</h3><p class="dim">Without a conveyor belt you carry everything between the stations (Q). Now: ${CARRY[cur].n.toLowerCase()}, ${carryCap()} at a time.</p>`;
  const next = CARRY.map((c, i) => [c, i]).filter(([, i]) => i > cur);
  if (pend) h += `<p class="ok">${CARRY[pend.lv].n} on its way · ${eta(pend)}</p>`;
  else if (next.length) h += '<div class="seg">' + next.map(([c, i]) => `<button data-a="carry" data-v="${i}" ${G.money < price(c.price) ? 'disabled' : ''}>${c.n} (carry ${c.cap}) · ${money(price(c.price))}</button>`).join('') + '</div>';
  return h;
}

// Vilka delar väntar trasiga maskiner på just nu?
function partsNeeded() {
  const need = {};
  for (const l of lines) if (l) for (const s of l.st) if (s.broken && s.part) need[s.part] = (need[s.part] || 0) + 1;
  return need;
}
const usedIn = (id) => [...new Set(lines.filter(Boolean).flatMap((l) => l.st.filter((s) => s.data.tier && s.d.parts.includes(id)).map((s) => s.d.name)))];

function partsTable() {
  const need = partsNeeded();
  const ids = Object.keys(PARTS).sort((a, b) => (need[b] || 0) - (need[a] || 0) || (usedIn(b).length > 0) - (usedIn(a).length > 0));
  return '<table class="fin parts">' + ids.map((id) => {
    const p = PARTS[id], c = price(p.price), u = usedIn(id);
    const tag = need[id] ? ` <span class="bad">needed by ${need[id]} machine${need[id] > 1 ? 's' : ''}</span>` : '';
    return `<tr><td><b>${p.n}</b>${tag}<small class="dim">${u.length ? 'Fits ' + u.join(', ') : 'Not used by your machines yet'} · ${partsInStock(id)} in storage${incomingParts(id) ? `, ${incomingParts(id)} on the way` : ''}</small></td>` +
      `<td><button data-a="part" data-p="${id}" ${G.money < c ? 'disabled' : ''}>Order 1 · ${money(c)}</button></td></tr>`;
  }).join('') + '</table>';
}

function orderList() {
  if (!G.orders.length) return '<p class="dim">No deliveries on the way.</p>';
  return '<table class="fin">' + G.orders.map((o) => o.kind === 'potatoes'
    ? `<tr><td>${o.n} potatoes</td><td>${eta(o)}</td></tr>`
    : o.kind === 'carry' ? `<tr><td>${CARRY[o.lv].n}</td><td>${eta(o)}</td></tr>`
    : o.kind === 'belt' ? `<tr><td>Conveyor belt, line ${o.line + 1}</td><td>${eta(o)}</td></tr>`
    : o.kind === 'part' ? `<tr><td>${o.n} × ${PARTS[o.part].n.toLowerCase()}</td><td>${eta(o)}</td></tr>`
    : `<tr><td>${TIERS[o.tier].n} ${STATIONS[o.k].name.toLowerCase()} machine, line ${o.line + 1}</td><td>${eta(o)}</td></tr>`).join('') + '</table>';
}

function tabStore() {
  const inc = incomingPotatoes(), pct = Math.round((G.stock.potatoes / PLACE.storage) * 100);
  return `<h3>Storage</h3><table class="fin"><tr><td>Potatoes in storage</td><td>${G.stock.potatoes} of ${PLACE.storage}</td></tr><tr><td>On the way</td><td>${inc}</td></tr></table>` +
    `<div class="pb"><i style="width:${pct}%"></i></div>` +
    `<h3>Spare parts in storage</h3>` + (Object.values(G.stock.parts).some((n) => n > 0)
      ? '<table class="fin">' + Object.entries(G.stock.parts).filter(([, n]) => n > 0).map(([id, n]) => `<tr><td>${PARTS[id].n}</td><td>${n}</td></tr>`).join('') + '</table>'
      : '<p class="dim">No spare parts. Order them under Purchasing.</p>') +
    `<h3>Deliveries</h3>` + orderList();
}

function tabFin() {
  const bills = dailyBills(), billSum = Object.values(bills).reduce((a, b) => a + b, 0);
  const t = G.today;
  let h = `<h3>Today (day ${t.day})</h3><table class="fin"><tr><td>Income</td><td>${money(t.income)}</td></tr>` +
    Object.entries(t.out).map(([k, v]) => `<tr><td>${CAT[k] || k}</td><td class="neg">−${money(v)}</td></tr>`).join('') +
    `<tr><td><b>Result so far</b></td><td class="${t.income - sumOut(t) < 0 ? 'neg' : ''}">${money(t.income - sumOut(t))}</td></tr></table>`;
  h += `<h3>Bills at the end of the day</h3><table class="fin">` +
    Object.entries(bills).filter(([, v]) => v).map(([k, v]) => `<tr><td>${CAT[k]}</td><td>${money(v)}</td></tr>`).join('') +
    `<tr><td><b>Total</b></td><td>${money(billSum)}</td></tr></table>`;
  if (G.days.length) h += `<h3>Earlier days</h3><table class="fin">` + G.days.slice(-5).reverse().map((d) =>
    `<tr><td>Day ${d.day}: in ${money(d.income)}, out ${money(d.expenses)}</td><td class="${d.income - d.expenses < 0 ? 'neg' : ''}">${money(d.income - d.expenses)}</td></tr>`).join('') + '</table>';
  if (canGoBankrupt()) h += `<h3 class="neg">Out of money</h3><p>You can't afford more potatoes and have nothing left to sell. You can keep going if money comes in, or declare bankruptcy and end the game.</p><button class="wide" data-a="bankrupt">Declare bankruptcy</button>`;
  h += `<h3>Save</h3><button class="wide" data-a="reset">${confirmReset ? 'Click again to erase everything' : 'Start over from scratch'}</button>`;
  return h;
}

function tabShop() {
  let h = `<p class="dim">Machines are delivered and installed at the station about ${DELIVERY.machine} seconds after you order.</p>`;
  for (const l of lines) {
    if (!l) continue;
    h += `<h3>Line ${l.i + 1}</h3>`;
    const bp = G.orders.find((o) => o.kind === 'belt' && o.line === l.i);
    h += `<div class="mrow"><div><b>Conveyor belt</b><small>${hasBelt(l) ? 'Installed: goods roll from station to station by themselves' : 'None: you carry everything by hand'}</small></div>` +
      (hasBelt(l) ? '<span></span>' : bp ? `<span class="dim">On its way · ${eta(bp)}</span>` : `<div class="seg"><button data-a="belt" data-l="${l.i}" ${G.money < price(BELT_COST) ? 'disabled' : ''}>Buy belt ${money(price(BELT_COST))}</button></div>`) + '</div>';
    h += l.st.map((s) => {
      const t = s.data.tier, lv = s.data.lvl, pend = pendingMachine(l.i, s.k);
      const now = t ? `${TIERS[t].n}, level ${lv + 1}${s.broken ? ' · <span class="bad">broken</span>' : ''}` : 'Manual';
      let ctl;
      if (pend) ctl = `<span class="dim">${TIERS[pend.tier].n} on its way · ${eta(pend)}</span>`;
      else {
        ctl = '<div class="seg">' + [1, 2, 3].filter((k) => k > t).map((k) => {
          const c = price(buyCost(s.k, k));
          return `<button data-a="buy" data-l="${l.i}" data-k="${s.k}" data-v="${k}" title="${TIERS[k].d}" ${G.money < c ? 'disabled' : ''}>${TIERS[k].n} ${money(c)}</button>`;
        }).join('');
        if (t && lv < MAX_LEVEL) { const c = price(upgradeCost(s.k, t, lv)); ctl += `<button data-a="up" data-l="${l.i}" data-k="${s.k}" ${G.money < c ? 'disabled' : ''}>Speed level ${lv + 2} ${money(c)}</button>`; }
        ctl += '</div>';
      }
      return `<div class="mrow"><div><b>${s.k + 1}. ${s.d.name}</b><small>${now}</small></div>${ctl}</div>`;
    }).join('');
  }
  if (G.lines.length < LINE_Z.length) h += `<h3>New line</h3><button class="wide" data-a="line" ${G.money < price(LINE_COST[G.lines.length]) ? 'disabled' : ''}>Build line ${G.lines.length + 1} – ${money(price(LINE_COST[G.lines.length]))}</button>`;
  return h + premisesBox();
}

// Lokalen och nästa steg: skjul → verkstad → fabrikshall.
function premisesBox() {
  const nx = PREMISES[PLACE.next];
  let h = `<h3>Premises</h3><p>${PLACE.name}: room for ${LINE_Z.length} line${LINE_Z.length > 1 ? 's' : ''} and ${PLACE.storage} potatoes. Rent ${money(PLACE.rent)} per day.</p>`;
  if (!nx) return h + '<p class="dim">This is the biggest factory you can have for now.</p>';
  const c = price(nx.price);
  return h + `<div class="mrow"><div><b>Move to: ${nx.name}</b><small>${nx.d1} Your machines, lines and belts come with you.</small></div>` +
    `<div class="seg"><button data-a="move" ${G.money < c ? 'disabled' : ''}>Move · ${money(c)}</button></div></div>`;
}

function tabProd() {
  return `<h3>Flavour</h3><p class="dim">The seasoning station uses this flavour for every new bag.</p><div class="seg">${FLAVORS.map((f, k) => `<button data-a="fl" data-v="${k}" class="${G.flavor === k ? 'on' : ''}">${f.n}</button>`).join('')}</div>` +
    `<h3>Recipes</h3><p class="dim">Coming soon: buy new recipes or develop your own.</p>`;
}

function renderOffice() {
  const ticking = (pcTab === 'store' || pcTab === 'shop') && G.orders.length ? Math.floor(G.time) : 0;
  const ns = JSON.stringify(['o', pcTab, G.lines.length, G.money, G.stock.potatoes, G.orders.length, G.today, G.flavor, G.stock.parts, G.equip, G.lines.map((l) => l.belt), confirmReset, canGoBankrupt(), ticking,
    lines.map((l) => l && l.st.map((s) => [s.data.tier, s.data.lvl, s.broken, s.part]))]);
  if (ns === sig) return; sig = ns;
  const body = { buy: tabBuy, store: tabStore, fin: tabFin, shop: tabShop, prod: tabProd }[pcTab]();
  $('pBody').innerHTML = `<div class="pcHead"><b>SpudOS</b><span>${PLACE.name} · Day ${gameDay()} · ${money(G.money)}</span></div>` +
    `<div class="tabs">${TABS.map(([id, n]) => `<button data-a="tab" data-t="${id}" class="${pcTab === id ? 'on' : ''}">${n}</button>`).join('')}</div>` +
    `<div class="pcBody">${body}</div><p class="dim">E or Esc closes the computer</p>`;
}

// Stationspanelen visar bara information, köp sker på kontorsdatorn.
function renderStation(s) {
  const t = s.data.tier, l = s.data.lvl, pend = pendingMachine(s.line.i, s.k);
  const ns = JSON.stringify([s.line.i, s.k, t, l, s.broken, s.open, !!pend, G.stock.parts]);
  if (ns === sig) return; sig = ns;
  let h = `<small class="dim">Line ${s.line.i + 1} · station ${s.k + 1} of 7</small><h2>${s.d.name}</h2><p>${s.d.info}</p>`;
  h += s.broken
    ? `<p class="bad">Broken ${PARTS[s.part].n.toLowerCase()}. Hold E to open the hatch and fit a new one.</p>`
    : `<p class="${t ? 'ok' : 'dim'}">${t ? `${TIERS[t].n} machine, level ${l + 1} · ${Math.round(60 / ptime(s))} per min` : 'Manual work. Hold E to do the job yourself.'}</p>`;
  if (pend) h += `<p class="ok">A ${TIERS[pend.tier].n.toLowerCase()} machine is on its way.</p>`;
  if (t) h += '<h3>Parts behind the hatch</h3><table class="fin">' + s.d.parts.map((id) =>
    `<tr><td>${PARTS[id].n}${s.broken && s.part === id ? ' <span class="bad">broken</span>' : ''}</td><td>${partsInStock(id)} in storage</td></tr>`).join('') + '</table>';
  h += '<p class="dim">Buy and upgrade machines at the office computer.</p><p class="dim">F or Esc closes</p>';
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
    const target = b.dataset.l !== undefined ? lines[+b.dataset.l].st[+b.dataset.k] : s;
    if (a === 'tab') { pcTab = b.dataset.t; confirmReset = false; }
    if (a === 'line') act('line');
    if (a === 'pot') act('buyPotatoes', { i: v });
    if (a === 'part') act('buyPart', { part: b.dataset.p });
    if (a === 'carry') act('buyCarry', { lv: v });
    if (a === 'move') { act('move'); if (session.moving) { closePanel(); toast(`Moving to the ${session.moving.toLowerCase()}…`); } }
    if (a === 'belt') act('buyBelt', { line: +b.dataset.l });
    if (a === 'bankrupt') { act('bankrupt'); showGameOver(); }
    if (a === 'reset') { if (confirmReset) act('reset'); else confirmReset = true; }
    if (a === 'fl') act('flavor', { v });
    if (a === 'buy') act('buy', { s: target, t: v });
    if (a === 'up') act('upgrade', { s: target });
    sig = ''; renderPanel();
  });
}

// ---------- HUD ----------
function goal() {
  const st = G.lines[0].st, machines = G.lines.reduce((a, l) => a + l.st.filter((s) => s.tier).length, 0);
  if (canGoBankrupt()) return ['Out of money', 'Go to the office computer. You can declare bankruptcy under Finances if you want to end the game.'];
  if (G.sold === 0) return ['Sell your first bag', hasBelt(lines[0])
    ? 'Start at station 1: hold E to put a potato on the belt. Follow the potato and hold E at every step. Sell the crate at station 7.'
    : 'Hold E at station 1 to take a potato. Press Q to pick it up, carry it to the next station and press Q to put it down. Hold E at every step, then sell the crate at station 7.'];
  if (!G.equip.carry && !G.orders.some((o) => o.kind === 'carry') && !hasBelt(lines[0]) && G.sold > 0 && G.sold < 20) return ['Get a basket', `Carrying one potato at a time is slow. Order a basket at the office computer (Purchasing).`];
  if (!machines) return ['Buy your first machine', 'Go to the office computer by the entrance and open the Machine shop. The intake is the cheapest to automate.'];
  if (st.some((s) => !s.tier)) return ['Automate line 1', `${st.filter((s) => s.tier).length} of 7 steps have a machine. Cheap machines break down more often. Keep spare parts in storage so you can fix them.`];
  if (G.lines.length < LINE_Z.length) return [`Build line ${G.lines.length + 1}`, `Use the office computer by the entrance. Costs ${money(price(LINE_COST[G.lines.length]))}.`];
  const nx = PREMISES[PLACE.next];
  if (nx) return [`Move to a ${nx.name.toLowerCase()}`, `${nx.d1} Costs ${money(price(nx.price))} at the office computer (Machine shop).`];
  return ['The factory is full', 'Upgrade to Industrial machines. Export and multiplayer are coming in a later version.'];
}

function promptText() {
  const s = session.target;
  if (!s || session.panel || session.mode === 'tour') return '';
  if (s === 'office') return '<b>E</b> use the office computer';
  const c = session.carry;
  const q = c.length && c[0].stage === s.k - 1 ? ` <span class="dim">·</span> <b>Q</b> put down ${c.length}`
    : s.out && s.out.length && c.length < carryCap() && (!c.length || c[0].stage === s.out[0].stage) ? ` <span class="dim">·</span> <b>Q</b> pick up <span class="dim">(${s.out.length} on the shelf)</span>` : '';
  const tail = q + ' <span class="dim">· F info</span>';
  if (s.broken && isAuto(s)) {
    const pn = PARTS[s.part].n.toLowerCase(), rb = `<div class="pb"><i style="width:${Math.round(s.repair * 100)}%"></i></div>`;
    if (!s.open) return `<b>Hold E</b> open the hatch on the ${s.d.name.toLowerCase()} <span class="dim">(broken ${pn})</span>${rb}`;
    if (partsInStock(s.part) > 0) return `<b>Hold E</b> replace the ${pn} <span class="dim">(${partsInStock(s.part)} in storage)</span>${rb}`;
    return `No ${pn} in storage. ${incomingParts(s.part) ? 'One is on the way.' : 'Order one at the office computer.'}${tail}`;
  }
  if (isAuto(s)) return `${s.d.name}: ${TIERS[s.data.tier].n} machine, level ${s.data.lvl + 1}${s.k === 6 ? ` · ${s.line.crate.length} bags in the crate` : ''}${tail}`;
  const bar = `<div class="pb"><i style="width:${Math.round(s.prog * 100)}%"></i></div>`;
  if (s.k === 0) return canWork(s) ? `<b>Hold E</b> ${s.d.verb.toLowerCase()} <span class="dim">(${G.stock.potatoes} in storage)</span>${tail}${bar}` : G.stock.potatoes ? `The shelf is full. Carry the potatoes to peeling.${tail}` : `No potatoes in storage. Order more at the office computer.${tail}`;
  if (s.k === 6) {
    const n = s.line.crate.length, sum = s.line.crate.reduce((a, c) => a + c.p, 0);
    return n ? `<b>Hold E</b> sell the crate: ${n} bags, ${money(salePrice(sum))}${tail}${bar}` : 'The crate is empty' + tail;
  }
  if (!s.busy) return `${s.d.name}: ${s.inQ.length ? 'getting ready' : 'waiting for potatoes'}${tail}`;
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
  $('hClass').textContent = myClass() ? CLASSES[myClass()].n : '–';
  $('hQ').textContent = G.qs.length ? Math.round((G.qs.reduce((a, b) => a + b, 0) / G.qs.length) * 100) + ' %' : '–';
  const [a, b] = goal();
  $('gTitle').textContent = a; $('gTxt').textContent = b;
  const broken = [];
  for (const l of lines) if (l) for (const s of l.st) if (s.broken) broken.push(`<div>Stopped: ${s.d.name}, line ${l.i + 1} · broken ${PARTS[s.part].n.toLowerCase()}${partsInStock(s.part) ? '' : ' (none in storage)'}</div>`);
  if (G.money < 0) broken.unshift(`<div>Cash is negative. Rent and bills keep coming every day.</div>`);
  if (!G.stock.potatoes) broken.push(`<div style="background:rgba(60,45,10,.9);border-color:var(--y)">No potatoes in storage. Order more at the office computer.</div>`);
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

// ---------- klassval ----------
// Visas på startskärmen tills spelaren har valt klass. Klassen går inte att byta i samma spel.
export function renderClassPicker(onPick) {
  const box = $('classPick');
  if (myClass()) { box.innerHTML = `<p>You play as <b>${CLASSES[myClass()].n}</b>. ${CLASSES[myClass()].d}</p>`; onPick(); return; }
  box.innerHTML = '<h3>Choose your class</h3><div class="classes">' + Object.entries(CLASSES).map(([id, c]) =>
    `<button data-c="${id}"><b>${c.n}</b><small>${c.d}</small></button>`).join('') + '</div>';
  box.onclick = (e) => {
    const b = e.target.closest('button[data-c]');
    if (!b) return;
    act('chooseClass', { cls: b.dataset.c });
    box.onclick = null;
    renderClassPicker(onPick);
  };
}
