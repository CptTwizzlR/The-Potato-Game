// Blender-modeller (Next 7f): laddar .glb-filer från public/models och byter ut de procedurella
// delarna när de har laddats. Misslyckas en laddning ligger de procedurella delarna kvar.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const cache = {};

// Relativ sökväg så att det fungerar både i dev och i bygget. Den fristående artifact-versionen
// bäddar in modellerna som data-URL:er i window.__MODELS.
export function loadModel(name) {
  if (!cache[name]) {
    const url = (window.__MODELS && window.__MODELS[name]) || `models/${name}.glb`;
    cache[name] = new Promise((ok, fail) => loader.load(url, (g) => ok(g), undefined, fail));
  }
  return cache[name];
}

// Skuggor och lite justering av material så att modellerna passar spelets ljus.
export function prepare(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) if (m && m.emissive && m.emissive.getHex() !== 0) m.emissiveIntensity = Math.max(m.emissiveIntensity || 1, 1.6);
  });
  return root;
}

// Kör fn och returnerar de objekt som den lade till i scenen (utom ljuskällor, som behålls).
export function grab(scene, fn) {
  const before = new Set(scene.children);
  fn();
  return scene.children.filter((o) => !before.has(o) && !o.isLight);
}

// Potatisarna (Next 7f): tio former, Potato0..Potato9, med gropar och fläckar i vertexfärger.
// POT.nodes[i] är formen som ett Object3D (mesh-barnet bär kvantiseringens skala och förskjutning).
export const POT = { ready: false, nodes: [], skin: null, mats: {} };
export const potatoesLoaded = loadModel('potatoes').then((g) => {
  for (let i = 0; i < 10; i++) {
    const n = g.scene.getObjectByName('Potato' + i);
    if (!n) continue;
    n.position.set(0, 0, 0); n.rotation.set(0, 0, 0); n.updateMatrixWorld(true);
    POT.nodes.push(n);
    n.traverse((o) => { if (o.isMesh) POT.skin = o.material; });
  }
  POT.ready = POT.nodes.length > 0 && !!POT.skin;
}).catch((e) => console.warn('potatoes.glb kunde inte laddas, potatisarna förblir klot', e));

// Potatisskal i en viss färg (sort, tvättad, skalad). Vertexfärgerna ger gropar och fläckar ovanpå.
export function potatoMat(hex) {
  if (!POT.ready) return null;
  if (!POT.mats[hex]) { const m = POT.skin.clone(); m.color.setHex(hex); m.roughness = 0.9; m.metalness = 0; POT.mats[hex] = m; }
  return POT.mats[hex];
}

// En potatis av form i (0–9) med material m, redo att läggas i en grupp.
export function potatoMesh(i, m) {
  const o = POT.nodes[i % POT.nodes.length].clone(true);
  o.traverse((c) => { if (c.isMesh) { c.material = m; c.castShadow = true; } });
  return o;
}

// Byt dekorpotatisar (klot) mot Blender-potatisar när formerna har laddats. Klotets storlek behålls.
export function swapDecoPotatoes(list, hex) {
  potatoesLoaded.then(() => {
    if (!POT.ready) return;
    list.forEach((sph, i) => {
      const r = sph.geometry.parameters.radius, p = potatoMesh(i * 3 + 1, potatoMat(hex));
      p.position.copy(sph.position); p.rotation.set(0.3 * (i % 3), i * 1.3, 0); p.scale.setScalar(Math.min(1.3, r / 0.115));
      sph.parent.add(p); sph.visible = false;
    });
  });
}
