// Startmenyns 3D-scen (Otto 2026-12-15): en potatis som svävar och snurrar i ett magnetfält
// mellan två lysande cyan-ringar, en över och en under. Egen liten renderare bakom menyn,
// till vänster om knapparna. Stängs av och städas bort när spelet startar.
import * as THREE from 'three';
import { POT, potatoesLoaded, potatoMesh, potatoMat } from './models.js';

const CYAN = 0x34e6ff;
let R = null; // { renderer, scene, cam, pot, rings, … }

export function startMenu3D(host) {
  if (R || !host) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);
  const cv = renderer.domElement; cv.id = 'menu3d'; cv.setAttribute('aria-hidden', 'true');
  host.prepend(cv);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  cam.position.set(0, 0.25, 7.6); cam.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0x9fdcff, 0x1a1410, 0.3));
  const key = new THREE.DirectionalLight(0xffe2b8, 1.0); key.position.set(2.5, 2, 3); scene.add(key);
  const glowTop = new THREE.PointLight(CYAN, 1.6, 5, 2); glowTop.position.set(0, 1.35, 0.2); scene.add(glowTop);
  const glowBot = new THREE.PointLight(CYAN, 1.6, 5, 2); glowBot.position.set(0, -1.35, 0.2); scene.add(glowBot);

  // Ringarna: en lysande kärna, ett mörkt metallhölje och en mjuk gloria runt.
  const rings = [];
  const ringMat = new THREE.MeshBasicMaterial({ color: CYAN, toneMapped: false });
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x23272d, metalness: 0.8, roughness: 0.35 });
  const haloMat = new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (const y of [1.45, -1.45]) {
    const g = new THREE.Group(); g.position.y = y; g.rotation.x = Math.PI / 2 - 0.22;
    g.add(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 16, 96), ringMat));
    const shell = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.11, 16, 96), shellMat); shell.scale.set(1, 1, 0.55); shell.position.z = y > 0 ? -0.06 : 0.06; g.add(shell);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.13, 12, 96), haloMat));
    scene.add(g); rings.push(g);
  }

  // Fältet: en svag ljuskägla mellan ringarna och några tunna fältlinjer som glider upp och ned.
  const beamMat = new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 2.9, 48, 1, true), beamMat); scene.add(beam);
  const waves = [];
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(1, 0.008, 6, 96), new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    w.rotation.x = Math.PI / 2 - 0.22; w.userData.o = i / 4; scene.add(w); waves.push(w);
  }
  // Gnistor som virvlar i fältet.
  const N = 140, pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) seed.push({ a: Math.random() * 6.283, r: 0.35 + Math.random() * 0.75, y: Math.random(), s: 0.2 + Math.random() * 0.6 });
  const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0x9ff4ff, size: 0.035, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  scene.add(sparks);

  // Potatisen: Blender-modellen när den har laddats, annars ett avlångt klot.
  const pot = new THREE.Group(); scene.add(pot);
  const fallback = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 24), new THREE.MeshStandardMaterial({ color: 0xb98a4e, roughness: 0.9 }));
  fallback.scale.set(1.25, 0.85, 0.9); pot.add(fallback);
  potatoesLoaded.then(() => {
    if (!R || !POT.ready) return;
    const p = potatoMesh(4, potatoMat(0x7a4f28));
    const box = new THREE.Box3().setFromObject(p), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    p.position.sub(c);
    const wrap = new THREE.Group(); wrap.add(p); wrap.scale.setScalar(1.35 / Math.max(size.x, size.y, size.z));
    pot.remove(fallback); pot.add(wrap);
  });

  R = { renderer, scene, cam, pot, rings, waves, sparks, pos, seed, glowTop, glowBot, beam, host, t: 0, last: performance.now(), raf: 0 };
  const fit = () => {
    const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    // Smalt fönster: backa kameran så att ringarna får plats.
    cam.position.z = cam.aspect < 0.8 ? 7.6 / Math.max(0.5, cam.aspect / 0.8) : 7.6;
    cam.updateProjectionMatrix();
  };
  R.fit = fit; addEventListener('resize', fit); fit();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loop = (now) => {
    if (!R) return;
    R.raf = requestAnimationFrame(loop);
    if (host.style.display === 'none') return stopMenu3D();
    const dt = Math.min(0.05, (now - R.last) / 1000); R.last = now; R.t += still ? dt * 0.15 : dt;
    const t = R.t;
    // Svävar: långsam gungning, snurr runt egen axel och en liten vickning.
    pot.position.y = Math.sin(t * 1.3) * 0.12;
    pot.rotation.y += dt * (still ? 0.1 : 0.55);
    pot.rotation.x = Math.sin(t * 0.7) * 0.25; pot.rotation.z = Math.cos(t * 0.9) * 0.18;
    const pulse = 0.85 + Math.sin(t * 3.1) * 0.15;
    glowTop.intensity = 1.6 * pulse; glowBot.intensity = 1.6 * (1.7 - pulse);
    rings.forEach((g, i) => { g.rotation.z = t * (i ? -0.3 : 0.3); g.position.y = (i ? -1.45 : 1.45) + Math.sin(t * 1.3 + i) * 0.02; });
    haloMat.opacity = 0.1 + pulse * 0.06; beamMat.opacity = 0.025 + pulse * 0.015;
    for (const w of waves) {
      const k = (t * 0.35 + w.userData.o) % 1; // 0 = nedre ringen, 1 = övre
      w.position.y = -1.4 + k * 2.8; const r = 1.0 - Math.sin(k * Math.PI) * 0.18; w.scale.set(r, r, r);
      w.material.opacity = Math.sin(k * Math.PI) * 0.45;
    }
    for (let i = 0; i < N; i++) {
      const s = seed[i], a = s.a + t * s.s * 2, y = ((s.y + t * s.s * 0.25) % 1) * 2.8 - 1.4;
      pos[i * 3] = Math.cos(a) * s.r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(a) * s.r;
    }
    sparkGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, cam);
  };
  R.raf = requestAnimationFrame(loop);
}

// Stäng av scenen när menyn döljs (spelet startar) så att den inte kostar något.
export function stopMenu3D() {
  if (!R) return;
  cancelAnimationFrame(R.raf); removeEventListener('resize', R.fit);
  R.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  R.renderer.dispose(); R.renderer.domElement.remove();
  R = null;
}
