// Robotarmar i startmenyn (Otto 2026-12-15): två smala sexaxliga armar (vita länkar, svarta leder)
// sträcker sig in i magnetfältet. Den vänstra skalar potatisen medan den snurrar som i en svarv,
// den högra hackar skivor som flyger ut och blir chips. Sedan materialiseras en ny potatis.
import * as THREE from 'three';

const L1 = 1.6, L2 = 1.45; // överarm och underarm
const CYCLE = 16; // sekunder per varv
const BROWN = new THREE.Color(0x4a2c14), PEELED = new THREE.Color(0xf1d27a);

const white = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.35, metalness: 0.1 });
const black = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.5, metalness: 0.4 });
const steel = new THREE.MeshStandardMaterial({ color: 0xc9d1d8, roughness: 0.2, metalness: 0.9 });
const cyanLed = new THREE.MeshBasicMaterial({ color: 0x34e6ff, toneMapped: false });

// En länk längs lokal +x: rundad vit balk med en svart led i början.
function link(len, r) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, len, 20), white);
  body.rotation.z = -Math.PI / 2; body.position.x = len / 2; g.add(body);
  const end = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), white); end.position.x = len; g.add(end);
  const joint = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.45, r * 1.45, r * 2.6, 24), black);
  joint.rotation.x = Math.PI / 2; g.add(joint);
  const led = new THREE.Mesh(new THREE.TorusGeometry(r * 1.47, 0.012, 6, 32), cyanLed); led.position.z = r * 1.31; g.add(led);
  return g;
}

function makeArm(side, tool) {
  const root = new THREE.Group(); // axelns position, vrids runt y mot målet
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.5, 24), black); base.position.y = -0.3; root.add(base);
  const shoulder = new THREE.Group(); root.add(shoulder); shoulder.add(link(L1, 0.085));
  const elbow = new THREE.Group(); elbow.position.x = L1; shoulder.add(elbow); elbow.add(link(L2, 0.07));
  const wrist = new THREE.Group(); wrist.position.x = L2; elbow.add(wrist);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 20), black); flange.rotation.z = Math.PI / 2; flange.position.x = 0.05; wrist.add(flange);
  wrist.add(tool);
  return { side, root, shoulder, elbow, wrist, tip: new THREE.Vector3() };
}

// Skalaren: ett snurrande sågblad. Kniven: ett brett blad som skär lodrätt.
// Y-skalare som i köket (Otto: "tydligare att det är en skalare"): orange handtag, två skänklar
// och ett lodrätt blad med skåra som dras upp och ned över den snurrande potatisen.
function peelerTool() {
  const g = new THREE.Group();
  const orange = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.45 });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.22, 16), orange); grip.rotation.z = Math.PI / 2; grip.position.x = 0.2; g.add(grip);
  for (const sy of [1, -1]) { // skänklarna i ett Y
    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.035), orange);
    prong.position.set(0.38, sy * 0.075, 0); prong.rotation.z = sy * 0.62; g.add(prong);
  }
  const blade = new THREE.Group(); blade.position.x = 0.47; g.add(blade);
  for (const sx of [-0.022, 0.022]) { // två stållister med skåran emellan
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.05), steel); bar.position.x = sx; blade.add(bar);
  }
  for (const sy of [0.15, -0.15]) { const pin = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), black); pin.position.y = sy; blade.add(pin); }
  g.scale.setScalar(1.4); // större så att den syns i utzoomad bild
  g.userData.blade = blade; g.userData.reach = 0.5 * 1.4;
  return g;
}
function knifeTool() {
  const g = new THREE.Group();
  const hold = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.08), black); hold.position.x = 0.17; g.add(hold);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.85), steel); blade.position.set(0.3, -0.08, 0); blade.rotation.y = 0.65; g.add(blade); // vriden så att bladet syns framifrån
  g.userData.reach = 0.3;
  return g;
}

// Tvålänks-IK i armens lodräta plan; handleden hålls vågrät så att verktyget pekar mot potatisen.
const tmp = new THREE.Vector3();
function aim(arm, target) {
  tmp.copy(target).sub(arm.root.position);
  arm.root.rotation.y = Math.atan2(-tmp.z, tmp.x);
  const reach = arm.wrist.children[1].userData.reach;
  const d = Math.hypot(tmp.x, tmp.z) - reach, h = tmp.y;
  const D = Math.min(L1 + L2 - 0.01, Math.max(0.3, Math.hypot(d, h)));
  const c2 = (D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  const a2 = -Math.acos(Math.max(-1, Math.min(1, c2))); // armbågen uppåt
  const a1 = Math.atan2(h, d) - Math.atan2(L2 * Math.sin(a2), L1 + L2 * Math.cos(a2));
  arm.shoulder.rotation.z = a1; arm.elbow.rotation.z = a2; arm.wrist.rotation.z = -(a1 + a2);
}

const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const seg = (t, a, b) => ease((t - a) / (b - a));

export function createArms(scene) {
  // Armarna står utanför bild till vänster och höger och sträcker sig in mellan ringarna.
  const L = makeArm(-1, peelerTool()), Rt = makeArm(1, knifeTool());
  L.root.position.set(-2.45, -0.35, 0.2); Rt.root.position.set(3.1, -0.55, -0.35); // vänster lägre: tydlig armbåge
  scene.add(L.root, Rt.root);

  // Skalflagor (bruna) och chipsskivor.
  const FL = 90, fPos = new Float32Array(FL * 3), fVel = [], fLife = new Float32Array(FL);
  for (let i = 0; i < FL; i++) { fVel.push(new THREE.Vector3()); fPos[i * 3 + 1] = -99; }
  const fGeo = new THREE.BufferGeometry(); fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const flakes = new THREE.Points(fGeo, new THREE.PointsMaterial({ color: 0x9a6232, size: 0.13 }));
  flakes.frustumCulled = false; scene.add(flakes); // gränsklotet räknas inte om när flagorna rör sig
  let fNext = 0;
  const chipMat = new THREE.MeshStandardMaterial({ color: 0xf3cf72, roughness: 0.6, emissive: 0x3a2a08 });
  const chipGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.02, 20);
  const chips = [];
  const rest = (arm) => tmp.set(arm.side * 3.2, 1.7, 0.1).clone();
  const target = new THREE.Vector3();
  let lastCut = -1, lastCycle = -1;

  return function update(t, dt, pot, pmat) {
    const c = t % CYCLE, cyc = Math.floor(t / CYCLE), p = pot.position;
    if (cyc !== lastCycle) { lastCycle = cyc; lastCut = -1; if (pmat) pmat.color.copy(BROWN); }
    // 0–1.5 s: ny potatis materialiseras. 12.6–14 s: det sista försvinner.
    const born = seg(c, 0, 1.5), cuts = Math.max(0, Math.min(6, Math.floor((c - 9) / 0.6) + 1));
    let s = born * (1 - cuts * 0.11) * (1 - seg(c, 12.8, 13.6));
    pot.scale.setScalar(Math.max(0.001, s));
    let spin = 1;
    if (pmat) pmat.color.copy(BROWN).lerp(PEELED, seg(c, 3.6, 7.2)); // skalet försvinner medan armen skalar

    // Vänster arm: in 2–3.5, skalar 3.5–7.5, ut 7.5–9.
    const inL = seg(c, 2, 3.5) * (1 - seg(c, 7.5, 9));
    target.set(p.x - 0.6 * s, p.y + Math.sin(t * 3.2) * 0.26 * s * Math.min(1, seg(c, 3.2, 3.8)), p.z + 0.05); // skalaren drar upp och ned
    aim(L, rest(L).lerp(target, inL));
    if (c > 3.5 && c < 7.5) {
      spin = 9;
      for (let k = 0; k < 4; k++) { // skalflagor sprutar ut från bladet
        const i = fNext++ % FL; fLife[i] = 1.2;
        fPos[i * 3] = target.x + 0.02; fPos[i * 3 + 1] = target.y; fPos[i * 3 + 2] = target.z;
        fVel[i].set(-0.6 - Math.random() * 1.2, (Math.random() - 0.3) * 1.6, (Math.random() - 0.5) * 1.4);
      }
    }
    // Höger arm: in 8–9, sex snitt 9–12.6, ut 12.6–14.
    const inR = seg(c, 8, 9) * (1 - seg(c, 12.6, 14));
    const stroke = c > 9 && c < 12.6 ? ((c - 9) % 0.6) / 0.6 : 0; // 0 = uppe, ner, upp
    const down = stroke < 0.45 ? ease(stroke / 0.45) : 1 - ease((stroke - 0.45) / 0.55);
    target.set(p.x + 0.42 * s, p.y + 0.62 - down * 1.15, p.z);
    aim(Rt, rest(Rt).lerp(target, inR));
    if (c > 8.5 && c < 13) spin = 0;
    if (c > 9 && c < 12.6 && cuts - 1 > lastCut && stroke > 0.45) { // en skiva per snitt
      lastCut = cuts - 1;
      const m = new THREE.Mesh(chipGeo, chipMat); m.rotation.z = Math.PI / 2;
      m.position.set(p.x + 0.45 * s, p.y, p.z); m.scale.setScalar(0.7 + s * 0.5);
      m.userData = { v: new THREE.Vector3(0.5 + Math.random() * 0.4, 0.5 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6), w: new THREE.Vector3(Math.random() * 3, Math.random() * 3, Math.random() * 3), life: 3.2 };
      scene.add(m); chips.push(m);
    }
    // Fysiken för flagor och skivor.
    for (let i = 0; i < FL; i++) {
      if (fLife[i] <= 0) continue;
      fLife[i] -= dt; fVel[i].y -= dt * 1.2;
      fPos[i * 3] += fVel[i].x * dt; fPos[i * 3 + 1] += fVel[i].y * dt; fPos[i * 3 + 2] += fVel[i].z * dt;
      if (fLife[i] <= 0) fPos[i * 3 + 1] = -99;
    }
    fGeo.attributes.position.needsUpdate = true;
    for (let i = chips.length - 1; i >= 0; i--) {
      const m = chips[i], u = m.userData; u.life -= dt;
      u.v.multiplyScalar(1 - dt * 0.6); m.position.addScaledVector(u.v, dt);
      m.rotation.x += u.w.x * dt; m.rotation.y += u.w.y * dt;
      if (u.life < 0.6) m.scale.multiplyScalar(1 - dt * 4);
      if (u.life <= 0) { scene.remove(m); chips.splice(i, 1); }
    }
    return spin;
  };
}
