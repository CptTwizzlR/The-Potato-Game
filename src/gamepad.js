// Next 13: handkontroll via Gamepad API, PS5 DualSense och Xbox (standardmappning).
// Knapparna översätts till samma tangenthändelser som tangentbordet, så att spelet bara har en väg
// in (input.js och act()). Spakarna ger analog gång och kameravy. I menyer flyttar styrkorset fokus.
import { session, G } from './state.js';
import { P, orbit } from './player.js';
import { lines } from './world.js';
import { clamp } from './engine.js';
import { PAD } from './config.js';
import { controllerFamily, controllerLabel, controllerGlyph, standardButton } from './controller-labels.js';

// Standardmappning (W3C): 0 kryss, 1 cirkel, 2 fyrkant, 3 triangel, 4 L1, 5 R1, 6 L2, 7 R2,
// 8 Create, 9 Options, 10 L3, 11 R3, 12–15 styrkors upp/ned/vänster/höger, 16 PS, 17 pekplatta.
const B = { cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, create: 8, options: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15, touch: 17 };
// knapp → tangent i spelet (när ingen meny är öppen). Ottos layout: L2 plockar upp och lägger ned, R2 utför (håll),
// ✕ interagerar (datorn, stationsinfo), ◯ backar, □ hoppar, R1 + höger spak svänger kameran, L2 plockar upp och lägger ned (som Q).
const GAME_KEYS = { up:'PadBelt', l1:'PadRotateBench', r2: 'KeyE', l2: 'PadPick', cross: 'PadX', square: 'Space', triangle: 'KeyF', r3: 'KeyV', touch: 'KeyV', create: 'KeyT', circle: 'Escape', options: 'Escape' };

export const pad = { active: false, mx: 0, mz: 0, run: false, index: null, family: 'dualsense' };
const prev = [], heldKeys = new Map();
let previousDevice = null;
export const padLabel = button => controllerLabel(pad.family, button);
export const padGlyph = button => controllerGlyph(pad.family, button);
function activateFamily(gp) {
  const family=controllerFamily(gp.id);
  if(pad.family!==family) {
    pad.family=family;document.body.classList.toggle('pad-xbox',family==='xbox');
    for(const node of document.querySelectorAll('[data-pad-button]')) node.textContent=padLabel(node.dataset.padButton);
  }
}
function releaseMapped(n) {
  if(!heldKeys.has(n))return;
  const code=heldKeys.get(n);heldKeys.delete(n);
  if(![...heldKeys.values()].includes(code))key('keyup',code);
}
function releaseAll() { for(const n of [...heldKeys.keys()])releaseMapped(n); }

let focusEl = null, lastBroken = 0, lastSold = null;

const dz = (v) => (Math.abs(v) < PAD.deadzone ? 0 : (v - Math.sign(v) * PAD.deadzone) / (1 - PAD.deadzone));
const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));

addEventListener('gamepadconnected', (e) => { pad.index = e.gamepad.index; });
addEventListener('gamepaddisconnected', (e) => { if (pad.index === e.gamepad.index) { pad.index = null; previousDevice=null; releaseAll(); prev.fill(false); setActive(false); } });
// tangentbord eller mus tar tillbaka tangentikonerna
addEventListener('keydown', (e) => { if (e.isTrusted) setActive(false); });
addEventListener('mousemove', (e) => { if (e.isTrusted && (Math.abs(e.movementX) + Math.abs(e.movementY) > 4)) setActive(false); });

function setActive(on) {
  if (pad.active === on) return;
  pad.active = on;
  document.body.classList.toggle('pad', on);
  if (!on) setFocus(null);
}

function getPad() {
  const list = navigator.getGamepads ? navigator.getGamepads() : [];
  if (pad.index !== null && list[pad.index]) return list[pad.index];
  for (const g of list) if (g && g.mapping === 'standard') { pad.index = g.index; return g; }
  for (const g of list) if (g) { pad.index = g.index; return g; }
  return null;
}

// ---------- menyer: styrkorset flyttar fokus mellan knappar, kryss klickar ----------
const menuOpen = () => !session.started || !!session.panel;
function menuRoot() {
  if (!session.started) return document.getElementById('start');
  return document.getElementById('panel');
}
function focusables() {
  const root = menuRoot();
  if (!root) return [];
  // Otto 2026-12-16: även knappar man inte har råd med går att stega till (✕ gör inget på dem), så att man kan läsa allt
  return [...root.querySelectorAll('button, input, select, summary, a[href], [data-a]')].filter((el) => el.offsetParent !== null);
}
// panelerna ritas om med innerHTML, så fokus sparas som en signatur och letas upp igen
const sigOf = (el) => [el.id, el.dataset.a, el.dataset.t, el.dataset.v, el.dataset.l, el.dataset.k, el.dataset.c, el.textContent.trim().slice(0, 24)].join('|');
let focusSig = null;
function refocus() {
  if (!focusEl || focusEl.isConnected || !focusSig) return;
  const el = focusables().find((e) => sigOf(e) === focusSig);
  focusEl = null; if (el) setFocus(el);
}
function setFocus(el) {
  if (focusEl) focusEl.classList.remove('padfocus');
  focusEl = el; focusSig = el ? sigOf(el) : null;
  if (!el) return;
  el.classList.add('padfocus'); el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
// närmaste knapp i en riktning. Först den närmaste raden (eller kolumnen) åt det hållet, mätt kant mot kant,
// sedan den i raden som ligger mest rakt fram. Då går upp ett steg upp och inte hela vägen till flikarna (Otto).
function moveFocus(dx, dy) {
  const els = focusables();
  if (!els.length) return;
  if (!focusEl || !els.includes(focusEl)) { setFocus(defaultFocus()); return; } // börja i innehållet, inte på Close
  const r = focusEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let cand = [];
  for (const el of els) {
    if (el === focusEl) continue;
    const q = el.getBoundingClientRect(), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy;
    if (x * dx + y * dy <= 2) continue;
    // avstånd kant mot kant åt rörelseriktningen, och hur långt åt sidan den ligger (0 om de överlappar)
    const gap = Math.max(0, dy > 0 ? q.top - r.bottom : dy < 0 ? r.top - q.bottom : dx > 0 ? q.left - r.right : r.left - q.right);
    const side = dy ? Math.max(0, q.left - r.right, r.left - q.right) : Math.max(0, q.top - r.bottom, r.top - q.bottom);
    const off = dy ? Math.abs(x) : Math.abs(y);
    if (!dy && side > 0 && side > gap * 2) continue; // vänster/höger: bara sådant som ligger ungefär i samma höjd
    cand.push({ el, gap, side, off });
  }
  // Står man i en lista som skrollar (datorns .pcBody) letar vi först där: knappar som skrollats bort ovanför
  // ligger annars geometriskt ovanför flikarna, och då hoppade upp rakt till flikraden.
  const box = focusEl.closest('.pcBody');
  if (box && cand.some((c) => box.contains(c.el))) cand = cand.filter((c) => box.contains(c.el));
  if (!cand.length) return;
  const g0 = Math.min(...cand.map((c) => c.gap));
  const row = cand.filter((c) => c.gap <= g0 + PAD.rowSlack);
  row.sort((a, b) => a.side - b.side || a.off - b.off);
  setFocus(row[0].el);
}
// Vänster spak flyttar också fokus, med en kort paus innan det upprepas (som styrkorset hållet).
// Hållet styrkors upprepar på samma sätt, så stegningen går i jämn takt.
let stickDir = null, stickT = 0;
function stickNav(gp, dt) {
  const x = gp.axes[0] || 0, y = gp.axes[1] || 0;
  const bt = (i) => standardButton(gp,i);
  const dp = bt(B.up) ? 'up' : bt(B.down) ? 'down' : bt(B.left) ? 'left' : bt(B.right) ? 'right' : null;
  const dir = dp || (Math.abs(x) < 0.55 && Math.abs(y) < 0.55 ? null : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'));
  if (dir !== stickDir) { stickDir = dir; stickT = PAD.repeatDelay; return dir; }
  if (!dir) return null;
  stickT -= dt;
  if (stickT <= 0) { stickT = PAD.repeatRate; return dir; }
  return null;
}
// Det som får fokus först: huvudknappen i startmenyn, annars första knappen som inte är Back eller Close.
function defaultFocus() {
  const els = focusables(), go = document.getElementById('goBtn');
  const main = els.find((el) => el.classList.contains('main'));
  if (main) return main;
  const cls = document.getElementById('classPick');
  if (!session.started && els.includes(go) && !(cls && cls.offsetParent && cls.querySelector('button'))) return go; // Fortsätt: rakt på Start
  return els.find((el) => !el.disabled && el.id !== 'x' && !el.classList.contains('back') && el.tagName !== 'SUMMARY') || els[0];
}
function menuButtons(down, gp, dt) {
  refocus();
  const sd = stickNav(gp, dt);
  down.up = down.down = down.left = down.right = false; // styrkorset går via stickNav, med upprepning
  if (sd) down[sd] = true;
  // startskärmen byter innehåll när man väljer: ge fokus till något direkt så att markeringen alltid syns
  if (pad.active && (!focusEl || !focusEl.isConnected || !focusables().includes(focusEl))) { const d = defaultFocus(); if (d) setFocus(d); }
  if (down.up) moveFocus(0, -1);
  if (down.down) moveFocus(0, 1);
  if ((down.left || down.right) && focusEl?.matches('input[type="range"]')) {
    if(down.left)focusEl.stepDown();else focusEl.stepUp();
    focusEl.dispatchEvent(new Event('input',{bubbles:true}));
    focusEl.dispatchEvent(new Event('change',{bubbles:true}));
  } else {
    if (down.left) moveFocus(-1, 0);
    if (down.right) moveFocus(1, 0);
  }
  if (down.cross) { if (!focusEl || !focusables().includes(focusEl)) moveFocus(0, 1); else if (!focusEl.disabled) focusEl.click(); }
  if ((down.circle || (down.options && session.panel==='menu') || (down.triangle && typeof session.panel==='object' && session.panel?.d)) && session.panel) { key('keydown','Escape'); key('keyup','Escape'); }
  if (!session.started) {
    // ◯ backar ett steg i startmenyn, Options startar direkt när Start-knappen syns
    if (down.circle) { const bk = document.querySelector('#slotPick .back, #slotPick a[href]') || [...document.querySelectorAll('#slotPick form button')].find(b=>b.textContent.trim()==='Cancel'); if (bk) { bk.click(); setFocus(null); } }
    const go = document.getElementById('goBtn');
    if (down.options && go && go.offsetParent && !go.disabled) go.click();
  }
  // L1/R1 byter flik på kontorsdatorn
  if (down.l1 || down.r1) {
    const tabs = [...document.querySelectorAll('#pBody .tabs.top button')];
    const i = tabs.findIndex((t) => t.classList.contains('on'));
    if (tabs.length) { const n = tabs[(i + (down.r1 ? 1 : tabs.length - 1)) % tabs.length]; n.click(); setFocus(null); }
  }
  // höger spak scrollar panelen
  const sy = dz(gp.axes[3] || 0);
  // på datorn är det .pcBody som skrollar, panelen själv har overflow hidden
  if (sy && session.panel) (document.querySelector('#pBody .pcBody') || document.getElementById('panel')).scrollBy(0, sy * 14);
}

// ---------- vibration vid haveri och såld påse ----------
export function rumble(strong, weak, ms) {
  const gp = getPad();
  const act = gp && gp.vibrationActuator;
  if (!pad.active || !act || !act.playEffect) return;
  act.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {});
}
function watchEvents() {
  let broken = 0;
  for (const l of lines) if (l) for (const s of l.st) if (s.broken) broken++;
  if (broken > lastBroken) rumble(0.8, 0.4, 350);
  lastBroken = broken;
  if (lastSold !== null && G.sold > lastSold) rumble(0, 0.35, 120);
  lastSold = G.sold;
}

// Anropas varje bildruta från main.js.
export function pollGamepad(dt) {
  const gp = getPad();
  pad.mx = pad.mz = 0; pad.run = false; orbit.pad = false;
  if (!gp) {
    releaseAll();prev.fill(false);previousDevice=null;setActive(false);
    return;
  }
  const device = gp.index+'|'+gp.id;
  if(previousDevice!==device){releaseAll();prev.fill(false);previousDevice=device;}
  activateFamily(gp);
  const bt = (i) => standardButton(gp,i);
  const now = {}, down = {}, up = {};
  for (const [n, i] of Object.entries(B)) {
    now[n] = !(n==='touch' && pad.family==='xbox') && bt(i); down[n] = now[n] && !prev[i]; up[n] = !now[n] && prev[i];
  }
  const lx = dz(gp.axes[0] || 0), ly = dz(gp.axes[1] || 0), rx = dz(gp.axes[2] || 0), ry = dz(gp.axes[3] || 0);
  if (Object.values(now).some(Boolean) || lx || ly || rx || ry) setActive(true);

  if (menuOpen()) {
    // släpp hållen arbets- eller plockknapp om en meny öppnas mitt i
    releaseAll();
    menuButtons(down, gp, dt);
  } else {
    setFocus(null);
    for (const [n, normalCode] of Object.entries(GAME_KEYS)) {
      const code=session.heldStation&&n==='triangle'?'PadOriginalBench':normalCode;
      if (down[n]) { heldKeys.set(n,code); key('keydown', code); }
      if (up[n]) releaseMapped(n);
    }
    if (session.mode !== 'tour') {
      pad.mx = lx; pad.mz = -ly;
      pad.run = now.l3; // L3 springer
      const inv = PAD.invertY ? -1 : 1;
      // L2 plockar upp och lägger ned som Q (Otto 2026-12-16). Håll R1 och rör höger spak för att svänga kameran i tredjeperson.
      if (down.left || down.right) { const c = down.right ? 'PadNext' : 'PadPrev'; key('keydown', c); key('keyup', c); } // d-paden ◀ ▶ stegar mellan valen vid stationen (snitt, krydda), Otto
      orbit.pad = now.r1 && session.mode === 'tp';
      if (orbit.pad) { // R1 + höger spak: kameran svänger runt figuren i tredjeperson, figuren står kvar (Otto)
        orbit.yaw -= rx * PAD.lookSpeed * dt;
        orbit.pitch = clamp(orbit.pitch - ry * PAD.lookSpeed * 0.7 * dt * inv, -0.9, 0.8);
      } else {
        P.yaw -= rx * PAD.lookSpeed * dt;
        P.pitch = clamp(P.pitch - ry * PAD.lookSpeed * 0.7 * dt * inv, -1.3, 1.2);
      }
    }
  }
  for (const [n,i] of Object.entries(B)) prev[i] = now[n];
  if (session.started) watchEvents();
}

// Samma symbolkälla för stationernas HUD, menyernas fotrader och byggläget.
const promptButtons = { E:'r2', Q:'l2', F:'triangle', V:'r3', T:'create', Esc:'circle', R2:'r2', L2:'l2', L1:'l1', R1:'r1', R3:'r3', L3:'l3', RT:'r2', LT:'l2', LB:'l1', RB:'r1', RS:'r3', LS:'l3' };
export function glyphs(html) {
  if (!pad.active || !html) return html;
  return html
    .replace(/<b>E<\/b> use the office computer/g, `<b>${padGlyph('cross')}</b> use the office computer`)
    .replace(/<b>([^<]*)<\/b>/g, (m,s)=>`<b>${s.replace(/\b(E|Q|F|V|T|Esc|R2|L2|L1|R1|R3|L3|RT|LT|LB|RB|RS|LS)\b/g,k=>padGlyph(promptButtons[k]))}</b>`)
    .replace(/<b>1<\/b> ◀ /g, '<i class="ps">◀</i> ').replace(/ ▶ <b>2<\/b>/g, ' <i class="ps">▶</i>')
    .replace(/<b>1<\/b> and <b>2<\/b>/g, '<i class="ps">◀</i> and <i class="ps">▶</i>')
    .replace(/\bF info\b/g, `${padGlyph('triangle')} info`)
    .replace(/\bE or Esc closes\b/g, `${padGlyph('circle')} closes`)
    .replace(/\b(press|hold|tap|with) (Q|E|F)\b/gi, (m,verb,k)=>`${verb} ${padGlyph(promptButtons[k.toUpperCase()])}`);
}
