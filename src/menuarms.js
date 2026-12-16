// Robotarmar i startmenyn (Otto 2026-12-15): två smala sexaxliga armar (vita länkar, svarta leder)
// sträcker sig in i magnetfältet. Den vänstra skalar potatisen medan den snurrar som i en svarv,
// den högra hackar skivor som flyger ut och blir chips. Sedan materialiseras en ny potatis.
import * as THREE from 'three';

const L1 = 1.25, L2 = 1.1; // kortare delar (Otto) // överarm och underarm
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
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6, 16), black); pole.position.y = -3.5; root.add(pole); // står på en pelare från golvet
  const shoulder = new THREE.Group(); root.add(shoulder); shoulder.add(link(L1, 0.085));
  const elbow = new THREE.Group(); elbow.position.x = L1; shoulder.add(elbow); elbow.add(link(L2, 0.07));
  const wrist = new THREE.Group(); wrist.position.x = L2; elbow.add(wrist);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 20), black); flange.rotation.z = Math.PI / 2; flange.position.x = 0.05; wrist.add(flange);
  wrist.add(tool);
  return { side, root, shoulder, elbow, wrist, tip: new THREE.Vector3() };
}

// Laserverktyg (Otto: "futuristiskt, cyan som laser"): ett lysande blad och en mjuk gloria runt.
const laser = new THREE.MeshBasicMaterial({ color: 0x6ff4ff, toneMapped: false });
const laserGlow = new THREE.MeshBasicMaterial({ color: 0x34e6ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
function beam(w, h, d, glow) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), laser));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(w + glow, h + glow * 0.6, d + glow), laserGlow));
  return g;
}

// Y-skalaren: mörkt metallhandtag med cyan ränder, två skänklar och en laserlist mellan dem
// som dras upp och ned över den snurrande potatisen.
function peelerTool() {
  const g = new THREE.Group();
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.22, 16), black); grip.rotation.z = Math.PI / 2; grip.position.x = 0.2; g.add(grip);
  for (const x of [0.14, 0.24]) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 20), laser); st.rotation.y = Math.PI / 2; st.position.x = x; g.add(st); }
  for (const sy of [1, -1]) { // skänklarna i ett Y
    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.035), steel);
    prong.position.set(0.38, sy * 0.075, 0); prong.rotation.z = sy * 0.62; g.add(prong);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), laser); tip.position.set(0.47, sy * 0.15, 0); g.add(tip);
  }
  const blade = beam(0.014, 0.28, 0.014, 0.05); blade.position.x = 0.47; g.add(blade);
  g.scale.setScalar(1.4); // större så att den syns i utzoomad bild
  g.userData.blade = blade; g.userData.reach = 0.5 * 1.4;
  return g;
}
// Laserkniven: en emitter med ett lysande blad som skär lodrätt genom potatisen.
function knifeTool() {
  const g = new THREE.Group();
  const hold = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.12), black); hold.position.x = 0.17; g.add(hold);
  const em = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.9), steel); em.position.set(0.3, 0.06, 0); em.rotation.y = 0.65; g.add(em);
  // Laserskiva: genomskinligt cyan ljus med en skarp lysande skäregg längst ned.
  const blade = new THREE.Group(); blade.position.set(0.3, -0.1, 0); blade.rotation.y = 0.65; g.add(blade); // vriden så att bladet syns framifrån
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.3), new THREE.MeshBasicMaterial({ color: 0x34e6ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sheet.rotation.y = Math.PI / 2; blade.add(sheet);
  const edge = beam(0.012, 0.012, 0.86, 0.04); edge.position.y = -0.15; blade.add(edge);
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

// Snittet: allt till höger om CUT.constant skärs bort. menu3d.js lägger planet på potatisens
// material och ritar insidan (baksidorna) som en ljus snittyta.
export const CUT = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 100);
const box3 = new THREE.Box3();

export function createArms(scene) {
  // Armarna står utanför bild till vänster och höger och sträcker sig in mellan ringarna.
  const L = makeArm(-1, peelerTool()), Rt = makeArm(1, knifeTool());
  L.root.position.set(-2.1, -0.35, 0.2); Rt.root.position.set(2.3, -0.4, -0.2); // vänster lägre: tydlig armbåge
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
  const rest = (arm) => tmp.set(arm.side * 2.5, 1.25, 0.1).clone();
  const target = new THREE.Vector3();
  let flow = 0;
  let lastCut = -1, lastCycle = -1, x0 = 0, x1 = 0; // potatisens utsträckning i x när hackningen börjar

  update.flow = () => flow;
  return update;
  function update(t, dt, pot, pmat) {
    const c = t % CYCLE, cyc = Math.floor(t / CYCLE), p = pot.position;
    if (cyc !== lastCycle) { lastCycle = cyc; lastCut = -1; if (pmat) pmat.color.copy(BROWN); }
    // 0–2 s: ny potatis faller in genom övre ringen och bromsar in i mitten (Otto: ringarna är
    // start och slut på ett rör). 12.8–14 s: sista biten åker på samma sätt ut genom nedre ringen.
    const k = Math.min(1, c / 2), drop = (1 - k) * (1 - k) * (1 - k) * 3.2; // snabbt in, mjukt stopp
    const sk = Math.max(0, Math.min(1, (c - 12.8) / 1.2)), sink = sk * sk * sk * 4.8; // långsam start, sedan snabbt ut
    p.y += drop - sink;
    const cuts = Math.max(0, Math.min(6, Math.floor((c - 9) / 0.6) + 1));
    const s = 1; pot.scale.setScalar(1);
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
    if (c < 8.5) CUT.constant = 100;
    if (c >= 2 && c < 8.5) { box3.setFromObject(pot); x0 = box3.min.x; x1 = box3.max.x; }
    const step = (x1 - x0) / 7, cutAt = (k) => x1 - (k + 1) * step; // sex snitt, sista sjundedelen blir kvar
    const stroke = c > 9 && c < 12.6 ? ((c - 9) % 0.6) / 0.6 : 0; // 0 = uppe, ner, upp
    const down = stroke < 0.45 ? ease(stroke / 0.45) : 1 - ease((stroke - 0.45) / 0.55);
    target.set(cutAt(Math.min(5, Math.max(0, lastCut + 1))) + 0.05, p.y + 0.62 - down * 1.15, p.z); // bladet går ned där nästa snitt ska
    aim(Rt, rest(Rt).lerp(target, inR));
    if (c > 8.5 && c < 13) spin = 0;
    if (c > 9 && c < 12.6 && cuts - 1 > lastCut && stroke > 0.45) { // en skiva per snitt
      lastCut = cuts - 1; CUT.constant = cutAt(lastCut);
      const m = new THREE.Mesh(chipGeo, chipMat); m.rotation.z = Math.PI / 2;
      const mid = lastCut / 5; m.position.set(cutAt(lastCut) + step / 2, p.y, p.z); m.scale.setScalar(0.75 + Math.sin(0.5 + mid * 2.2) * 0.45); // skivorna är störst på mitten
      m.userData = { v: new THREE.Vector3(0.7 + Math.random() * 0.4, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6), w: new THREE.Vector3(Math.random() * 3, Math.random() * 3, Math.random() * 3), age: 0, s0: m.scale.x };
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
      // Skivan glider ut en kort stund, dras in mot rörets mitt och åker sedan rakt ned ut genom
      // nedre ringen, som potatisen kom in uppifrån (Otto).
      const m = chips[i], u = m.userData; u.age += dt;
      if (u.age > 0.45) {
        u.v.x += (-m.position.x * 7 - u.v.x * 3.5) * dt; u.v.z += (-m.position.z * 7 - u.v.z * 3.5) * dt; // in mot mitten
        if (u.age > 0.9) u.v.y -= dt * (2 + (u.age - 0.9) * 9); else u.v.y *= 1 - dt * 3;
        if (m.position.y < -4) { scene.remove(m); chips.splice(i, 1); continue; }
      } else u.v.multiplyScalar(1 - dt * 1.5);
      m.position.addScaledVector(u.v, dt);
      m.rotation.x += u.w.x * dt; m.rotation.y += u.w.y * dt;
    }
    // Hur mycket fältet bär just nu (strålarna i menu3d.js lyser starkare): in, skivor ut, sista biten ut.
    flow = Math.max(1 - k, chips.length ? 0.6 : 0, sk > 0 && sk < 1 ? 1 : 0);
    return spin;
  }
}
