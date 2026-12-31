// Prestanda: varje tänd punkt- eller spotlampa räknas för varje pixel, även när den sitter långt bort.
// Därför ritas bara de närmaste lamporna. Fyra fasta spotlampor lånar läge, färg och styrka från dem.
// Antalet och sorten ändras aldrig, så spelet slipper bygga om materialen (det gav hack på flera sekunder).
// Originalen släcks via layers och inte via visible, eftersom husen själva styr visible på sina lampor.
import * as THREE from 'three';
export const LAMPS = 4;
const OFF = 31, FADE = 4, KEEP = 0.8, SCAN = 0.5; // OFF = lager som kameran inte ser, FADE per sekund, KEEP i meter
const lit = (o) => { if (o.intensity <= 0) return false; for (; o; o = o.parent) if (!o.visible) return false; return true; };

export function createLampBudget(scene, max = LAMPS) {
  let lamps = [], scanT = Infinity, first = true;
  const slots = Array.from({ length: max }, () => {
    const light = new THREE.SpotLight(0xffffff, 0);
    light.userData.budget = true; scene.add(light, light.target);
    return { light, src: null, k: 0 };
  });
  const pos = new THREE.Vector3();
  function scan() {
    lamps = [];
    // Fönstrets dagsljus har egen skugga och ritar solfläckarna på golvet, så det räknas inte som lampa.
    scene.traverse((o) => { if ((o.isPointLight || o.isSpotLight) && !o.userData.window && !o.userData.budget) { o.layers.set(OFF); lamps.push(o); } });
  }
  function copy({ light, src, k }) {
    light.position.setFromMatrixPosition(src.matrixWorld);
    light.color.copy(src.color); light.intensity = src.intensity * k;
    light.distance = src.distance; light.decay = src.decay;
    if (src.isSpotLight) {
      light.angle = src.angle; light.penumbra = src.penumbra;
      light.target.position.setFromMatrixPosition(src.target.matrixWorld);
    } else { // en spotlampa som lyser åt alla håll är en punktlampa
      light.angle = Math.PI; light.penumbra = 0.01;
      light.target.position.copy(light.position); light.target.position.y -= 1;
    }
  }
  return {
    get active() { return slots.filter((s) => s.src).map((s) => s.src); },
    update(dt, x, y, z) {
      if ((scanT += dt) > SCAN) { scanT = 0; scan(); }
      const held = new Set(slots.map((s) => s.src));
      const want = lamps.filter(lit)
        .map((lamp) => ({ lamp, d: pos.setFromMatrixPosition(lamp.matrixWorld).distanceTo({ x, y, z }) - (held.has(lamp) ? KEEP : 0) }))
        .sort((a, b) => a.d - b.d).slice(0, max).map((n) => n.lamp);
      for (const s of slots) {
        if (s.src) {
          s.k = Math.max(0, Math.min(1, s.k + (want.includes(s.src) ? dt : -dt) * FADE));
          if (s.k === 0 || !lit(s.src) || !lamps.includes(s.src)) { s.src = null; s.k = 0; }
        }
        if (!s.src) {
          s.src = want.find((l) => !slots.some((o) => o.src === l)) || null;
          s.k = first ? 1 : 0; // vid start tänds de direkt
        }
        if (s.src) copy(s); else s.light.intensity = 0;
      }
      first = false;
    },
  };
}
