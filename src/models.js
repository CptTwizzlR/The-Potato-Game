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
