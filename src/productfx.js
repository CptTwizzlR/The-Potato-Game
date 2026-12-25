// Next 26: hur pommes frites och vodka ser ut i varje steg (stage 2–5). Potatisen (0–1) ser ut som vanligt.
import * as THREE from 'three';
import { M, rnd, ctex } from './engine.js';

const FONT = '"Barlow Condensed",sans-serif';
const stripGeo = new THREE.BoxGeometry(0.022, 0.022, 0.16);
const frost = M(0xeaf4fb, { roughness: 0.95, metalness: 0 });
const bucketMat = M(0x8d969e, { roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide });
const glass = new THREE.MeshStandardMaterial({ color: 0xdfeff5, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.35 });
const spirit = new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.05, transparent: true, opacity: 0.55 });
const capMat = M(0x2b2f36, { roughness: 0.4, metalness: 0.6 });
let friesBagMat = null, labelMat = null, cellarLabelMat=null;

function friesBagTex() {
  return ctex(128, 192, (c, w, h) => {
    c.fillStyle = '#2f6fd0'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e8f3ff'; for (let i = 0; i < 26; i++) c.fillRect(Math.random() * w, Math.random() * h * 0.35, 2, 2); // frost
    c.fillStyle = '#f3c74a'; for (let i = 0; i < 9; i++) { c.save(); c.translate(30 + i * 8, 120); c.rotate(-0.35 + i * 0.08); c.fillRect(-4, -34, 8, 50); c.restore(); }
    c.fillStyle = '#d3302c'; c.fillRect(22, 140, 84, 40);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 30px ${FONT}`; c.fillText('FROZEN', w / 2, 58); c.fillText('FRIES', w / 2, 88);
    c.font = `700 22px ${FONT}`; c.fillText('2.5 KG', w / 2, 168);
  });
}
function labelTex(cellar=false) {
  return ctex(256, 96, (c, w, h) => {
    c.fillStyle = '#f5efe2'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#7a1d1d'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10);
    c.fillStyle = '#1d1d1d'; c.textAlign = 'center'; c.font = `700 34px ${FONT}`; c.fillText('POTATO VODKA', w / 2, 50);
    c.font = `600 20px ${FONT}`; c.fillText(cellar?'PRIVATE RESERVE':'40 % · DISTILLED IN THE SHED', w / 2, 76);
  });
}

// Lägger till produktens modell i it.g. it.mat används för stavarna så att fritösen kan färga dem.
export function productMesh(it, st) {
  const g = it.g, p = it.r.product;
  if (p === 'fries') {
    if (st < 5) {
      if (!it.mat) { it.mat = M(0xf3e2b0, { roughness: 0.5, metalness: 0 }); it.mat.color.convertSRGBToLinear(); }
      const m = st === 4 ? frost : it.mat;
      for (let k = 0; k < 9; k++) {
        const s = new THREE.Mesh(stripGeo, m);
        s.position.set(rnd(-0.06, 0.06), 0.015 + (k % 3) * 0.022, rnd(-0.03, 0.03));
        s.rotation.set(0, rnd(-0.5, 0.5), st === 2 ? 0 : rnd(-0.15, 0.15));
        s.userData.base = s.position.clone(); s.userData.rot = s.rotation.clone();
        s.castShadow = true; g.add(s);
      }
      return;
    }
    friesBagMat = friesBagMat || M(0xffffff, { map: friesBagTex(), roughness: 0.6, metalness: 0 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.08), friesBagMat);
    b.position.y = 0.15; b.castShadow = true; g.add(b);
    return;
  }
  // vodka
  if (st === 2 || st === 3) { // en hink med mos, jäst mos bubblar
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.17, 16, 1, true), bucketMat);
    b.position.y = 0.085; b.castShadow = true; g.add(b);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), bucketMat); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.002; g.add(bottom);
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.105, 16), M(it.cellarStep===2?0xa9a26d:st === 2 ? 0xe9dcae : 0xc9a85a, { roughness: 0.9, metalness: 0 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.15; g.add(top);
    if (st === 3) for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), M(0xf2e3b0, { roughness: 0.3 })); s.position.set(rnd(-0.07, 0.07), 0.152, rnd(-0.07, 0.07)); g.add(s); }
    return;
  }
  if (st === 4) { // glasburk med råsprit
    const j = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 16), glass); j.position.y = 0.1; g.add(j);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.14, 16), spirit); l.position.y = 0.075; g.add(l);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.025, 16), capMat); c.position.y = 0.21; g.add(c);
    return;
  }
  // flaska
  labelMat = labelMat || M(0xffffff, { map: labelTex(), roughness: 0.7, metalness: 0 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 16), glass); body.position.y = 0.11; g.add(body);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.19, 16), spirit); liq.position.y = 0.1; g.add(liq);
  if(it.cellarStep)cellarLabelMat ||= M(0xffffff,{map:labelTex(true),roughness:.7,metalness:0});
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.0515, 0.0515, 0.09, 16, 1, true), it.cellarStep?cellarLabelMat:labelMat); lab.position.y = 0.1; g.add(lab);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.05, 0.08, 12), glass); neck.position.y = 0.26; g.add(neck);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.035, 12), capMat); cap.position.y = 0.315; g.add(cap);
  body.castShadow = true;
}
