// Väljaren vid stationerna (Otto 2026-12-15): en egen panel med gul ram som ligger precis ovanför
// instruktionsrutan så länge man står vid skärstationen eller kryddstationen. Raden "1 ◀ val ▶ 2" syns
// hela tiden; korten (det valda störst) tonas in ovanför bara när man stegar och tonas sedan ut igen.
// Panelen tonas in och ut samtidigt som instruktionsrutan.
// d = { key, at: station + valt, items: [{ icon: html/svg, n: namn }], sel: index, label: html } eller null.
import { glyphs } from './gamepad.js';

let el = null, key = '', gone = 0, at = '', shut = 0;
export const CARDS_MS = 1800; // så länge korten syns efter ett steg
const fadeIn = (e) => { if (getComputedStyle(e).display === 'none') { e.style.display = 'block'; e.classList.add('off'); void e.offsetWidth; } e.classList.remove('off'); };
// Tona ut och dölj sedan helt (display none), så att inget kan bli liggande på skärmen.
function fadeOut(e, done) {
  if (e.classList.contains('off') || e.style.display === 'none') return 0;
  e.classList.add('off');
  return setTimeout(() => { if (e.classList.contains('off')) { e.style.display = 'none'; if (done) done(); } }, 260);
}

export function syncPick(d, padOn) {
  if (!el) { el = document.createElement('div'); el.id = 'pick'; el.className = 'off'; el.style.display = 'none'; document.body.appendChild(el); }
  if (!d) { if (!el.classList.contains('off')) gone = fadeOut(el, () => { key = ''; at = ''; el.classList.remove('open'); }); return; }
  // korten visas när valet ändras vid samma station, inte när man bara kommer fram
  const here = d.at.split(':')[0];
  if (at && at !== d.at && at.split(':')[0] === here) {
    el.classList.add('open');
    clearTimeout(shut); shut = setTimeout(() => el.classList.remove('open'), CARDS_MS);
  } else if (at.split(':')[0] !== here) { el.classList.remove('open'); clearTimeout(shut); }
  at = d.at;
  const k = d.key + '|' + padOn;
  if (k !== key) {
    key = k;
    // Korten och raden byts inuti behållarna, som får vara kvar: en ny behållare skulle hoppa direkt
    // till utfällt läge i stället för att fällas ut (Otto 2026-12-15).
    if (!el.firstChild) el.innerHTML = '<div class="cards"></div><div class="stp"></div>';
    el.firstChild.innerHTML = d.items.map((it, i) => `<div class="cp${i === d.sel ? ' on' : ''}">${it.icon}<b>${it.n}</b></div>`).join('');
    el.lastChild.innerHTML = glyphs(`<b>1</b> ◀ <span>${d.label}</span> ▶ <b>2</b>`);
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
