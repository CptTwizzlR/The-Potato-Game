// Gemensam väljare (Otto 2026-12-15): när man stegar mellan val vid en station (1, 2, 3 … eller d-paden ◀ ▶)
// visas alternativen en stund mitt på skärmen och det valda är störst. Används för snitt (cutpick.js) och kan användas för krydda.
// items = [{ icon: html/svg, n: namn }], sel = index för det valda.
let el = null, timer = 0;
export function showPick(items, sel) {
  if (!el) { el = document.createElement('div'); el.id = 'pick'; document.body.appendChild(el); }
  el.innerHTML = items.map((it, i) => `<div class="cp${i === sel ? ' on' : ''}">${it.icon}<b>${it.n}</b><small>${i + 1}</small></div>`).join('');
  el.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), 1800);
}
