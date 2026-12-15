// Gemensam väljare (Otto 2026-12-15): när man stegar mellan val vid en station (1 bakåt, 2 framåt eller d-paden ◀ ▶)
// visas alternativen en stund mitt på skärmen och det valda är störst. Används för snitt (cutpick.js) och kan användas för krydda.
// items = [{ icon: html/svg, n: namn }], sel = index för det valda.
let el = null, timer = 0, gone = 0, owner = null;
// owner = stationen valen hör till: går man därifrån tonas de bort direkt (Otto 2026-12-15).
export function showPick(items, sel, s = null) {
  if (!el) { el = document.createElement('div'); el.id = 'pick'; el.style.display = 'none'; document.body.appendChild(el); }
  owner = s;
  el.innerHTML = items.map((it, i) => `<div class="cp${i === sel ? ' on' : ''}">${it.icon}<b>${it.n}</b></div>`).join('');
  clearTimeout(gone);
  if (el.style.display === 'none') { el.style.display = 'flex'; void el.offsetWidth; } // så att intoningen startar
  el.classList.add('show');
  placePick();
  clearTimeout(timer);
  timer = setTimeout(hidePick, 1800);
}
// Tona bort och ta sedan bort helt (display none), så att inget kan ligga kvar på skärmen.
export function hidePick() {
  if (!el || el.style.display === 'none') return;
  clearTimeout(timer); clearTimeout(gone);
  el.classList.remove('show'); owner = null;
  gone = setTimeout(() => { if (!el.classList.contains('show')) el.style.display = 'none'; }, 300);
}
// Varje bildruta: valen försvinner när man lämnar stationen eller öppnar en panel.
export function checkPick(target, panel) {
  if (el && owner && el.classList.contains('show') && (panel || target !== owner)) hidePick();
}

// Otto 2026-12-15: korten ligger kant i kant med uppmaningsrutan (#prompt) ovanför den.
export function placePick() {
  if (!el) return;
  const pr = document.getElementById('prompt');
  const r = pr && pr.style.display !== 'none' ? pr.getBoundingClientRect() : null;
  el.style.bottom = r && r.height ? `${Math.round(window.innerHeight - r.top)}px` : '';
}
