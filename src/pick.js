// Väljaren vid stationerna (Otto 2026-12-15): en egen panel med gul ram som ligger precis ovanför
// instruktionsrutan så länge man står vid skärstationen eller kryddstationen. Överst korten (det valda
// är störst), under dem "1 ◀ val ▶ 2". Panelen tonas in och ut samtidigt som instruktionsrutan.
// d = { key, items: [{ icon: html/svg, n: namn }], sel: index, label: html } eller null.
import { glyphs } from './gamepad.js';

let el = null, key = '', gone = 0;
const fadeIn = (e) => { if (getComputedStyle(e).display === 'none') { e.style.display = 'block'; e.classList.add('off'); void e.offsetWidth; } e.classList.remove('off'); };
// Tona ut och dölj sedan helt (display none), så att inget kan bli liggande på skärmen.
function fadeOut(e, done) {
  if (e.classList.contains('off') || e.style.display === 'none') return 0;
  e.classList.add('off');
  return setTimeout(() => { if (e.classList.contains('off')) { e.style.display = 'none'; if (done) done(); } }, 260);
}

export function syncPick(d, padOn) {
  if (!el) { el = document.createElement('div'); el.id = 'pick'; el.className = 'off'; el.style.display = 'none'; document.body.appendChild(el); }
  if (!d) { if (!el.classList.contains('off')) gone = fadeOut(el, () => { key = ''; }); return; }
  const k = d.key + '|' + padOn;
  if (k !== key) {
    key = k;
    el.innerHTML = `<div class="cards">${d.items.map((it, i) => `<div class="cp${i === d.sel ? ' on' : ''}">${it.icon}<b>${it.n}</b></div>`).join('')}</div>` +
      glyphs(`<div class="stp"><b>1</b> ◀ <span>${d.label}</span> ▶ <b>2</b></div>`);
  }
  clearTimeout(gone);
  fadeIn(el);
  placePick();
}

// Panelen ligger kant i kant med instruktionsrutan (#prompt) ovanför den.
export function placePick() {
  if (!el) return;
  const pr = document.getElementById('prompt');
  const r = pr && pr.style.display !== 'none' ? pr.getBoundingClientRect() : null;
  if (r && r.height) el.style.bottom = `${Math.round(window.innerHeight - r.top)}px`;
}

// Instruktionsrutan tonas också in och ut i stället för att försvinna direkt.
let prGone = 0;
export function showPrompt(pr, html) {
  clearTimeout(prGone);
  if (html) { pr.innerHTML = html; fadeIn(pr); } else prGone = fadeOut(pr);
}
