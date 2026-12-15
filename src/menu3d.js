// Startmenyns 3D-scen (Otto 2026-12-15): en potatis som svävar och snurrar i ett magnetfält
// mellan två lysande cyan-ringar, en över och en under. Egen liten renderare bakom menyn,
// till vänster om knapparna. Stängs av och städas bort när spelet startar.
import * as THREE from 'three';
import { POT, potatoesLoaded, potatoMesh, potatoMat } from './models.js';
import { createArms, CUT } from './menuarms.js';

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
  renderer.localClippingEnabled = true; // snitten i potatisen
  const cv = renderer.domElement; cv.id = 'menu3d'; cv.setAttribute('aria-hidden', 'true');
  host.prepend(cv);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  cam.position.set(0.1, 0.3, 9.4); // utzoomat, och scenen hamnar lite åt vänster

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
  // Pulser (Otto: ringarna ska "skicka ut"): varje ring blixtrar till i takt och skickar en våg in mot
  // potatisen och en krusning utåt i sitt eget plan. Två vågor per ring är i luften samtidigt.
  const PULSE = 2.8; // sekunder mellan pulserna
  const waveMat = () => new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const waves = [], ripples = [];
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 96), waveMat());
      w.rotation.x = Math.PI / 2 - 0.22; w.userData = { ring: i, o: j }; scene.add(w); waves.push(w);
    }
    const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 96), waveMat());
    r.material.side = THREE.DoubleSide; r.rotation.x = Math.PI / 2 - 0.22; r.userData = { ring: i }; scene.add(r); ripples.push(r);
  }
  // Strålar (Otto: "som ett magnetfält som bär potatisen"): ljusstrimmor skjuter från övre ringen
  // ned mot mitten och från nedre ringen upp. De blir fler och starkare när något åker in eller ut.
  const RAYS = 36, rays = [];
  const rayGeo = new THREE.PlaneGeometry(0.03, 0.7);
  for (let i = 0; i < RAYS; i++) {
    const m = new THREE.Mesh(rayGeo, new THREE.MeshBasicMaterial({ color: 0x8ff7ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.userData = { dir: i % 2 ? 1 : -1, k: Math.random(), sp: 0.5 + Math.random() * 0.7, a: Math.random() * 6.283, r: 0.15 + Math.random() * 0.8 };
    scene.add(m); rays.push(m);
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.9, 24, 1, true), new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  scene.add(core); // ljuspelaren i mitten som bär potatisen in och bitarna ut
  let flowS = 0;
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
  const capMat = new THREE.MeshBasicMaterial({ color: 0xf2d98a, side: THREE.BackSide, clippingPlanes: [CUT] }); // snittytan
  fallback.material.clippingPlanes = [CUT];
  const addCap = (root) => { const caps = []; root.traverse((o) => { if (o.isMesh) caps.push(o); }); for (const o of caps) { const c = new THREE.Mesh(o.geometry, capMat); c.position.copy(o.position); c.rotation.copy(o.rotation); c.scale.copy(o.scale); o.parent.add(c); } };
  fallback.add(new THREE.Mesh(fallback.geometry, capMat));
  potatoesLoaded.then(() => {
    if (!R || !POT.ready) return;
    R.pmat = potatoMat(0x4a2c14).clone(); // egen kopia: färgen går från skal till skalad
    R.pmat.clippingPlanes = [CUT];
    const p = potatoMesh(4, R.pmat); addCap(p);
    const box = new THREE.Box3().setFromObject(p), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    p.position.sub(c);
    const wrap = new THREE.Group(); wrap.add(p); wrap.scale.setScalar(1.35 / Math.max(size.x, size.y, size.z));
    pot.remove(fallback); pot.add(wrap);
  });

  const arms = createArms(scene);
  R = { pmat: fallback.material, renderer, scene, cam, pot, rings, waves, ripples, sparks, pos, seed, glowTop, glowBot, beam, host, t: 0, last: performance.now(), raf: 0 };
  const fit = () => {
    const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    // Smalt fönster: backa kameran så att ringarna får plats.
    const narrow = cam.aspect < 0.8; cam.position.z = narrow ? 7.6 / Math.max(0.5, cam.aspect / 0.8) : 9.4;
    cam.position.x = narrow ? 0 : 0.1; cam.lookAt(cam.position.x, 0, 0);
    cam.updateProjectionMatrix();
  };
  if (import.meta.env.DEV) window.__menu = R; // felsökning: sätt __menu.t för att hoppa i sekvensen
  R.fit = fit; addEventListener('resize', fit); fit();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loop = (now) => {
    if (!R) return;
    R.raf = requestAnimationFrame(loop);
    if (host.style.display === 'none') return stopMenu3D();
    const dt = Math.min(0.05, (now - R.last) / 1000); R.last = now; R.t += still ? dt * 0.15 : dt;
    const t = R.t;
    // Svävar: långsam gungning, snurr runt egen axel och en liten vickning.
    pot.position.y = Math.sin(t * 0.8) * 0.12;
    const spin = arms(t, dt, pot, R.pmat); // robotarmarna skalar och hackar
    flowS += (arms.flow() - flowS) * Math.min(1, dt * 4); // mjuk övergång
    core.material.opacity = 0.03 + flowS * 0.12; core.scale.set(1 + flowS * 0.6, 1, 1 + flowS * 0.6);
    for (const m of rays) {
      const u = m.userData; u.k += dt * u.sp * (0.5 + flowS * 1.6);
      if (u.k > 1) { u.k -= 1; u.a = Math.random() * 6.283; u.r = 0.12 + Math.random() * (0.35 + (1 - flowS) * 0.5); }
      const y0 = u.dir < 0 ? 1.4 : -1.4; // övre strålar går nedåt, nedre uppåt
      m.position.set(Math.cos(u.a) * u.r, y0 + u.dir * u.k * 1.5, Math.sin(u.a) * u.r);
      m.lookAt(cam.position.x, m.position.y, cam.position.z); // vänd mot kameran
      m.material.opacity = Math.sin(u.k * Math.PI) * (0.18 + flowS * 0.55);
    }
    pot.rotation.y += dt * (still ? 0.06 : 0.3) * spin;
    pot.rotation.x = Math.sin(t * 0.4) * 0.22; pot.rotation.z = Math.cos(t * 0.5) * 0.16;
    // Pulsen: ph = 0 när ringarna blixtrar, sedan klingar skenet av.
    const ph = (t / PULSE) % 1, flash = Math.exp(-ph * 7), glow = 0.55 + flash * 1.6;
    ringMat.color.setHex(CYAN).multiplyScalar(0.75 + flash * 1.4);
    glowTop.intensity = glowBot.intensity = 1.6 * glow;
    rings.forEach((g, i) => {
      g.rotation.z = t * (i ? -0.15 : 0.15); g.position.y = (i ? -1.45 : 1.45) + Math.sin(t * 0.8 + i) * 0.02;
      g.children[2].scale.setScalar(1 + flash * 0.08);
    });
    haloMat.opacity = 0.07 + flash * 0.3; beamMat.opacity = 0.02 + flash * 0.05;
    for (const w of waves) {
      const { ring, o } = w.userData, age = ((t / PULSE + o) % 2); // 0..2 pulser gammal
      const k = Math.min(1, age / 1.4), e = 1 - Math.pow(1 - k, 2); // vågen bromsar in mot mitten
      const y0 = ring ? -1.45 : 1.45; w.position.y = y0 * (1 - e * 0.95);
      const r = 1.0 + Math.sin(k * Math.PI) * 0.12; w.scale.set(r, r, r);
      w.material.opacity = age < 1.4 ? Math.pow(1 - k, 1.5) * 0.75 : 0;
    }
    for (const r of ripples) {
      r.position.y = rings[r.userData.ring].position.y;
      const k = Math.min(1, ph / 0.55), sc = 1.05 + k * 0.85; r.scale.set(sc, sc, sc);
      r.material.opacity = (1 - k) * 0.35;
    }
    for (let i = 0; i < N; i++) {
      const s = seed[i], a = s.a + t * s.s * 1, y = ((s.y + t * s.s * 0.12) % 1) * 2.8 - 1.4;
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
