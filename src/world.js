// Lokalen (träskjulet), produktionslinjerna och stationerna (handarbetsbänkar, skyltar, lampor).
import * as THREE from 'three';
import { scene, M, mat, mesh, box, cyl, ctex, rnd } from './engine.js';
import { addCollider, COL } from './collision.js';
import { G } from './state.js';
import { FLAVORS, STATIONS, TIERS, STATION_X, LINE_Z, BELT_Y, BELT_START, BELT_END, CRATE_X, OFFICE, PLACE, entryOffset } from './config.js';
import { setTier } from './machines.js';
import { lineRecipe } from './recipes.js';

export const lines = []; // körtidsobjekt per byggd linje
export const DOOR = { x: 0, z: 0, col: null, mesh: null }; // ytterdörren mot fältet
export let beltTex = null;
export let bagMats = [];

const FONT = '"Barlow Condensed",sans-serif';

// Plankor: ljusa och mörka brädor med fogar.
function planks(w, h, base, n, vertical) {
  return ctex(w, h, (g) => {
    const tones = ['#8a5a32', '#9a6a3c', '#7c5030', '#a37445', '#865833'];
    for (let i = 0; i < n; i++) {
      g.fillStyle = tones[(i * 7 + base) % tones.length];
      if (vertical) g.fillRect((i * w) / n, 0, w / n - 2, h); else g.fillRect(0, (i * h) / n, w, h / n - 2);
    }
    g.fillStyle = 'rgba(0,0,0,.18)';
    for (let i = 0; i < 30; i++) g.fillRect(Math.random() * w, Math.random() * h, 3, 1);
  });
}

// Betonggolv med fläckar och målade gångstråk.
function concrete(w, h, lines) {
  return ctex(w, h, (g) => {
    g.fillStyle = '#8d8f8c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 6, 6); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    if (lines) { g.fillStyle = '#e0b81c'; g.fillRect(0, h - 14, w, 6); }
  });
}
// Korrugerad plåt (verkstad) eller släta väggpaneler (fabrikshall).
function sheet(w, h, base, ribs) {
  return ctex(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < ribs; i++) {
      g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect((i * w) / ribs, 0, w / ribs / 3, h);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect((i * w) / ribs + w / ribs / 3, 0, 3, h);
    }
  });
}

export function buildPremises() {
  const P = PLACE, hw = P.w / 2, hd = P.d / 2, st = P.style;

  // golv: plankor i skjulet, betong i verkstaden och hallen
  const ft = st === 'wood' ? planks(256, 256, 1, 8, false) : concrete(256, 256, st === 'factory');
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(P.w / 4, P.d / 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.d), M(0xffffff, { map: ft, roughness: 0.95 }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);

  // väggar: stående bräder, plåt eller paneler
  const wt = st === 'wood' ? planks(256, 256, 3, 10, true) : st === 'metal' ? sheet(256, 256, '#5d7184', 16) : sheet(256, 256, '#c9ccc8', 4);
  wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(P.w / 5, 1);
  const wm = M(0xffffff, { map: wt, roughness: 0.95 });
  const wt2 = wt.clone(); wt2.needsUpdate = true; wt2.repeat.set(P.d / 5, 1);
  const wm2 = M(0xffffff, { map: wt2, roughness: 0.95 });
  box(P.w, P.wallH, 0.3, wm, 0, P.wallH / 2, -hd - 0.15);
  // framväggen har en öppning för ytterdörren (Next 8: dörren leder ut till potatisfältet)
  const dx = -hw + 7, dl = dx - 1 - -hw, dr = hw - (dx + 1);
  box(dl, P.wallH, 0.3, wm, -hw + dl / 2, P.wallH / 2, hd + 0.15);
  box(dr, P.wallH, 0.3, wm, hw - dr / 2, P.wallH / 2, hd + 0.15);
  box(2, P.wallH - 3, 0.3, wm, dx, 3 + (P.wallH - 3) / 2, hd + 0.15);
  box(0.3, P.wallH, P.d, wm2, -hw - 0.15, P.wallH / 2, 0);
  box(0.3, P.wallH, P.d, wm2, hw + 0.15, P.wallH / 2, 0);
  // gavlar (trianglar ovanför kortväggarna)
  const gable = new THREE.Shape([new THREE.Vector2(-hd, 0), new THREE.Vector2(hd, 0), new THREE.Vector2(0, P.roofH - P.wallH)]);
  for (const x of [-hw - 0.15, hw + 0.15]) {
    const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), M(st === 'wood' ? 0x7c5030 : st === 'metal' ? 0x52657a : 0xb9bcb8, { roughness: 0.95, side: THREE.DoubleSide }));
    gm.rotation.y = Math.PI / 2; gm.position.set(x, P.wallH, 0); scene.add(gm);
  }
  addCollider(-hw - 5, -hw, -hd - 5, hd + 5); addCollider(hw, hw + 5, -hd - 5, hd + 5);
  addCollider(-hw - 5, hw + 5, -hd - 5, -hd);
  addCollider(-hw - 5, dx - 1, hd, hd + 0.3); addCollider(dx + 1, hw + 5, hd, hd + 0.3);
  DOOR.x = dx; DOOR.z = hd; DOOR.col = [dx - 1, dx + 1, hd, hd + 0.3]; COL.push(DOOR.col); // dörren är stängd tills fältet köps

  // sadeltak med takstolar (kastar inga skuggor så att solen lyser in)
  const slope = Math.hypot(hd, P.roofH - P.wallH), ang = Math.atan2(P.roofH - P.wallH, hd);
  const roofM = M(st === 'wood' ? 0x5e4128 : st === 'metal' ? 0x46505a : 0x6d7378, { roughness: 1, side: THREE.DoubleSide });
  for (const sgn of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(P.w + 1, slope + 0.6), roofM);
    r.rotation.order = 'YXZ'; r.rotation.x = -Math.PI / 2 + sgn * -ang;
    r.position.set(0, (P.wallH + P.roofH) / 2, (sgn * hd) / 2);
    scene.add(r);
  }
  const beam = st === 'wood' ? M(0x4a321e, { roughness: 1 }) : M(0x3d6f9e, { metalness: 0.5, roughness: 0.5 }); // träbjälkar eller blå stålbalkar
  for (let x = -hw + 2; x < hw; x += 4) {
    box(0.18, 0.18, P.d, beam, x, P.wallH - 0.1, 0).castShadow = false;
    for (const sgn of [-1, 1]) {
      const b = box(0.15, 0.15, slope, beam, x, (P.wallH + P.roofH) / 2, (sgn * hd) / 2);
      b.rotation.x = sgn * ang; b.castShadow = false;
    }
  }
  box(P.w, 0.2, 0.2, beam, 0, P.roofH - 0.15, 0).castShadow = false;

  // glödlampor i taket
  // skjulet har glödlampor, större lokaler har lysrörsarmaturer
  const bulbM = M(0xfff2c0, { emissive: 0xffd27a, emissiveIntensity: 2 });
  const tubeM = M(0xffffff, { emissive: 0xeef4ff, emissiveIntensity: 1.6 });
  const rows = st === 'wood' ? [2] : P.lineZ.map((z) => z + 1);
  for (const lz of rows) for (let x = -hw + 5; x < hw; x += 8) {
    box(0.02, 1.6, 0.02, mat.dark, x, P.roofH - 1, lz);
    if (st === 'wood') mesh(new THREE.SphereGeometry(0.14, 10, 8), bulbM, x, P.roofH - 1.9, lz).castShadow = false;
    else box(2.2, 0.08, 0.25, tubeM, x, P.roofH - 1.85, lz).castShadow = false;
    const pl = new THREE.PointLight(st === 'wood' ? 0xffd8a0 : 0xf2f6ff, st === 'wood' ? 0.55 : 0.5, st === 'wood' ? 16 : 22, 2);
    pl.position.set(x, P.roofH - 2.1, lz); scene.add(pl);
  }

  // små fönster och en dörr
  const glass = M(0x9ec8e8, { emissive: 0x6a9cc4, emissiveIntensity: 0.7, roughness: 0.2 });
  for (let x = -hw + 6; x < hw - 3; x += 9) box(1.6, 1, 0.05, glass, x, 2.8, -hd + 0.02).castShadow = false;
  DOOR.mesh = new THREE.Group(); DOOR.mesh.position.set(dx - 1, 0, hd); scene.add(DOOR.mesh); // gångjärn i vänsterkanten
  box(2, 3, 0.06, M(0x3a2616, { roughness: 1 }), 1, 1.5, 0, DOOR.mesh);
  box(0.12, 0.12, 0.12, mat.yel, 1.7, 1.5, -0.1, DOOR.mesh);

  // namnskylt
  const sg = ctex(1024, 160, (g, w, h) => {
    g.fillStyle = '#2a1c10'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6c418'; g.font = `700 116px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('THE POTATO GAME', w / 2, h / 2 + 6);
  });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.1), new THREE.MeshBasicMaterial({ map: sg }));
  sm.position.set(0, P.wallH - 0.8, -hd + 0.05); scene.add(sm);

  // kontorshörna: ett enkelt skrivbord
  box(1.8, 0.08, 0.8, mat.wood, OFFICE.x, 0.85, OFFICE.z + 1.4);
  for (const a of [-0.8, 0.8]) for (const b of [-0.32, 0.32]) box(0.07, 0.83, 0.07, mat.wood, OFFICE.x + a, 0.42, OFFICE.z + 1.4 + b);
  const pc = box(0.7, 0.45, 0.06, M(0x111111, { emissive: 0x29c4b0, emissiveIntensity: 0.8 }), OFFICE.x, 1.2, OFFICE.z + 1.55);
  pc.rotation.x = -0.1;
  box(0.5, 0.03, 0.2, mat.dark, OFFICE.x, 0.9, OFFICE.z + 1.2);
  const ot = ctex(256, 64, (g, w, h) => {
    g.fillStyle = '#f6c418'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#14161a'; g.font = `700 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('OFFICE', w / 2, h / 2 + 3);
  });
  const os = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({ map: ot, side: THREE.DoubleSide }));
  os.position.set(OFFICE.x, 2.2, OFFICE.z + 1.9); os.rotation.y = Math.PI; scene.add(os);
  scene.add(ring(OFFICE.x, OFFICE.z, 0.6));
  addCollider(OFFICE.x - 0.95, OFFICE.x + 0.95, OFFICE.z + 0.95, OFFICE.z + 1.85);
  buildOfficeExtras();

  // potatissäckar längs bakväggen
  const sack = M(0xa88a5c, { roughness: 1 });
  for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.5, 10, 8), sack, -hw + 1.5 + (i % 3) * 1, 0.36, -hd + 1 + Math.floor(i / 3) * 0.9).scale.set(1, 0.7, 0.8);

  beltTex = ctex(128, 64, (g, w, h) => {
    g.fillStyle = '#2a2d30'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3c4044'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 7, h);
  });
  beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping;
  beltTex.repeat.set((BELT_END + 0.5 - BELT_START) / 1.4, 1);

  bagMats = FLAVORS.map((f) => {
    const t = ctex(128, 176, (g, w, h) => {
      g.fillStyle = f.c; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f6c418'; g.beginPath(); g.ellipse(w / 2, h * 0.6, 46, 34, 0, 0, 7); g.fill();
      g.fillStyle = '#e8a93c'; g.beginPath(); g.ellipse(w / 2, h * 0.62, 30, 20, -0.3, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 44px ${FONT}`; g.fillText('CHIPS', w / 2, 52);
      g.font = '600 13px Barlow,sans-serif'; g.fillText(f.n.toUpperCase(), w / 2, h - 14);
    });
    const side = M(f.c, { roughness: 0.35, metalness: 0.3 }), face = M(0xffffff, { map: t, roughness: 0.35, metalness: 0.2 });
    return [side, side, side, side, face, face];
  });
}

function ring(x, z, opacity) {
  const r = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 40), new THREE.MeshBasicMaterial({ color: 0xf6c418, transparent: true, opacity }));
  r.rotation.x = -Math.PI / 2; r.position.set(x, 0.02, z);
  return r;
}

export function buildLine(i) {
  const z = LINE_Z[i], g = new THREE.Group();
  g.position.z = z; scene.add(g);
  const line = { i, z, g, items: [], crate: [], pile: [], st: [] };
  const len = BELT_END + 0.5 - BELT_START, cx = (BELT_START + BELT_END + 0.5) / 2;

  // transportbandet (köps i maskinbutiken). Smalare och lägre än förut, med en spärr före varje station.
  const bg = new THREE.Group(); g.add(bg); line.beltG = bg;
  const bt = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.7), M(0xffffff, { map: beltTex, roughness: 0.9 }));
  bt.rotation.x = -Math.PI / 2; bt.position.set(cx, BELT_Y + 0.061, 0); bt.receiveShadow = true; bg.add(bt);
  box(len, 0.12, 0.7, mat.dark, cx, BELT_Y, 0, bg);
  for (const zz of [-0.4, 0.4]) box(len, 0.16, 0.08, mat.steel, cx, BELT_Y + 0.06, zz, bg);
  for (let x = BELT_START + 0.5; x < BELT_END; x += 3) for (const zz of [-0.32, 0.32]) box(0.08, BELT_Y, 0.08, mat.steel, x, BELT_Y / 2, zz, bg);
  const gateX = STATIONS.slice(1, 6).map((d, j) => STATION_X[j + 1] - entryOffset(j + 1)).concat([BELT_END]);
  for (const x of gateX) { // spärr: varorna stannar här tills stationen är ledig
    for (const zz of [-0.45, 0.45]) box(0.06, 0.4, 0.06, mat.dark, x + 0.12, BELT_Y + 0.2, zz, bg);
    box(0.05, 0.05, 0.9, M(0xf6c418), x + 0.12, BELT_Y + 0.3, 0, bg);
  }

  // utan band: en hylla före och efter varje station där varorna ställs och hämtas
  const sg = new THREE.Group(); g.add(sg); line.shelfG = sg; line.shelves = [];
  STATIONS.forEach((d, k) => {
    const xs = [], kg = new THREE.Group(); sg.add(kg); line.shelves[k] = kg; // visas bara när stationen har en maskin
    if (k > 0 && k < 6) xs.push([STATION_X[k] - entryOffset(k), 'in']);
    if (k < 6) xs.push([STATION_X[k] + entryOffset(k), 'out']);
    for (const [x, kind] of xs) {
      box(0.95, 0.05, 0.8, mat.wood, x, BELT_Y, 0, kg);
      // färgad kant och skylt: IN (blå) före stationen, OUT (grön) efter
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.26), new THREE.MeshBasicMaterial({ map: shelfSign(kind, d), side: THREE.DoubleSide }));
      sm.position.set(x, BELT_Y + 0.16, 0.42); sm.rotation.x = -0.2; kg.add(sm);
      box(0.95, 0.03, 0.03, M(kind === 'in' ? 0x3f8ee8 : 0x3fbf6a), x, BELT_Y + 0.04, 0.41, kg);
      for (const a of [-0.4, 0.4]) for (const b of [-0.33, 0.33]) box(0.05, BELT_Y, 0.05, mat.wood, x + a, BELT_Y / 2, b, kg);
    }
  });

  // potatissäcken på golvet vid intaget: Q tar en potatis
  const sackM = M(0xb08d5a, { roughness: 1 });
  mesh(new THREE.SphereGeometry(0.4, 12, 10), sackM, STATION_X[0] - 0.75, 0.38, 0.75, g).scale.set(1, 1.15, 0.9);
  cyl(0.12, 0.2, 0.18, sackM, STATION_X[0] - 0.75, 0.86, 0.75, g);
  for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.1, 8, 6), M(0xc9a46a), STATION_X[0] - 0.75 + (i - 1) * 0.15, 0.95, 0.75, g);

  // försäljningslåda vid bandets slut
  box(2.4, 0.3, 2.2, mat.wood, CRATE_X, 0.15, 0, g);
  const cb = M(0xc49a63, { roughness: 0.95 });
  box(2.2, 1, 0.08, cb, CRATE_X, 0.8, 1.05, g); box(2.2, 1, 0.08, cb, CRATE_X, 0.8, -1.05, g);
  box(0.08, 1, 2.1, cb, CRATE_X + 1.1, 0.8, 0, g); box(0.08, 0.7, 2.1, cb, CRATE_X - 1.1, 0.65, 0, g);
  addCollider(BELT_START - 0.2, CRATE_X + 1.4, z - 1.45, z + 1.45);

  // packbord för kartonger bredvid lådan (Next 7). Kartongerna i lagret staplas bredvid.
  const px = CRATE_X + 2.6, cardboard = M(0xb8895a, { roughness: 1 });
  box(1.4, 0.06, 0.9, mat.wood, px, 0.85, 2.0, g);
  for (const a of [-0.62, 0.62]) for (const b of [1.62, 2.38]) box(0.06, 0.84, 0.06, mat.wood, px + a, 0.42, b, g);
  box(0.55, 0.35, 0.4, cardboard, px - 0.3, 1.05, 2.0, g); // öppen kartong på bordet
  line.pack = { pack: true, line, sx: px, sz: line.z + 3.4, x: px };
  line.cartonG = new THREE.Group(); line.cartonG.position.set(px + 1.1, 0, 0.9); g.add(line.cartonG);
  line.cartonMat = cardboard;
  addCollider(px - 0.75, px + 0.75, z + 1.5, z + 2.5);
  g.add(ring(px, 3.4, 0.55));

  lines[i] = line;
  STATIONS.forEach((d, k) => line.st.push(makeStation(line, k)));
  setBelt(line);
  return line;
}

// Visa band eller hyllor beroende på om linjen har köpt transportband.
export function setBelt(line) {
  const on = !!G.lines[line.i].belt;
  line.beltG.visible = on; line.shelfG.visible = !on;
}

export function drawSign(s) {
  const d = s.d, t = s.data.tier;
  const tx = ctex(512, 160, (c, w, h) => {
    c.fillStyle = '#1c1e21'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f6c418'; c.fillRect(0, 0, 110, h);
    c.fillStyle = '#1c1e21'; c.font = `700 100px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(s.k + 1, 55, h / 2 + 4);
    c.textAlign = 'left'; c.fillStyle = '#f3f1ea'; c.font = `700 64px ${FONT}`; c.fillText(d.name.toUpperCase(), 130, 58);
    c.fillStyle = t ? '#43d17a' : '#b9b6ac'; c.font = '600 34px Barlow,sans-serif';
    c.fillText(t ? TIERS[t].n + ' · level ' + (s.data.lvl + 1) : 'Manual', 132, 122);
  });
  if (s.sign.material.map) s.sign.material.map.dispose();
  s.sign.material.map = tx;
  s.sign.material.needsUpdate = true;
}

function makeStation(line, k) {
  const d = STATIONS[k], x = STATION_X[k];
  const g = new THREE.Group(); g.position.x = x; line.g.add(g);
  const s = {
    d, k, x, z: line.z, line, g,
    data: G.lines[line.i].st[k], // sparad del (nivå, uppgradering)
    busy: null, t: 0, prog: 0, frying: false, repair: 0, done: 0, sp: [], mg: null,
    broken: !!G.lines[line.i].st[k].broken, part: G.lines[line.i].st[k].broken || null, open: false, // haveri sparas i data.broken
    sx: x, sz: line.z + 2.45, // platsen där spelaren står för att arbeta
    inQ: [], out: [], // varor som väntar på hyllan före och efter stationen
    inX: x - entryOffset(k), outX: x + entryOffset(k),
  };
  s.sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.87), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  s.sign.position.set(0, 4.1, 1.75); g.add(s.sign);
  for (const xx of [-1.1, 1.1]) box(0.02, 1.4, 0.02, mat.dark, xx, 5.2, 1.75, g);
  box(0.08, 2.4, 0.08, mat.dark, 1.4, 4.2, -1.25, g);
  s.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0x555555 }));
  s.lamp.position.set(1.4, 5.5, -1.25); g.add(s.lamp);
  g.add(ring(0, 2.45, 0.55));
  s.mp = new THREE.Group(); g.add(s.mp);
  buildBench(s);
  setTier(s, s.data.tier);
  return s;
}

function table(p) {
  box(1.5, 0.08, 0.7, mat.wood, 0, 0.88, 1.05, p);
  for (const a of [-0.65, 0.65]) for (const b of [0.78, 1.32]) box(0.07, 0.86, 0.07, mat.wood, a, 0.43, b, p);
}

// Handarbetsbänk som syns tills en maskin köps.
function buildBench(s) {
  const p = s.mp, id = s.d.id;
  if (id !== 'salj') table(p);
  if (id === 'in') for (let i = 0; i < 7; i++) mesh(new THREE.SphereGeometry(0.2, 8, 6), mat.potato, rnd(-0.5, 0.5), 1.02 + (i > 4 ? 0.15 : 0), 1.05 + rnd(-0.2, 0.2), p).scale.set(1, 0.8, 0.85);
  if (id === 'skal') { box(0.3, 0.04, 0.06, mat.dark, 0.4, 0.94, 1.1, p); box(0.18, 0.02, 0.05, mat.steel, 0.62, 0.94, 1.1, p); cyl(0.28, 0.22, 0.18, M(0x6a8fb0), -0.4, 1.01, 1.05, p); }
  if (id === 'skiv') { box(0.7, 0.05, 0.45, M(0xe2c290), -0.1, 0.95, 1.05, p); box(0.5, 0.02, 0.05, mat.steel, 0.45, 0.96, 1.25, p); box(0.2, 0.05, 0.06, mat.dark, 0.75, 0.96, 1.25, p); }
  if (id === 'fry') {
    cyl(0.3, 0.3, 0.08, mat.dark, 0, 0.96, 1.05, p); cyl(0.36, 0.3, 0.38, mat.steel, 0, 1.19, 1.05, p);
    const o = new THREE.Mesh(new THREE.CircleGeometry(0.33, 20), M(0xd99a2b, { emissive: 0x8a4a08, emissiveIntensity: 0.5, roughness: 0.1 }));
    o.rotation.x = -Math.PI / 2; o.position.set(0, 1.33, 1.05); p.add(o);
  }
  if (id === 'krydd') { cyl(0.35, 0.25, 0.2, M(0xe6e2d8), -0.2, 1.02, 1.05, p); s.shaker = cyl(0.07, 0.07, 0.25, M(FLAVORS[lineRecipe(s.line.i).flavor].c), 0.45, 1.05, 1.15, p); }
  if (id === 'pase') for (let i = 0; i < 5; i++) box(0.5, 0.03, 0.7, M(FLAVORS[i % 4].c), 0.2, 0.94 + i * 0.03, 1.05, p).rotation.y = rnd(-0.1, 0.1);
  if (id === 'salj') box(0.6, 0.35, 0.4, M(0x333a40), 0, 1.45, 1.3, p);
}

// Staplade kartonger vid packbordet visar hur många som ligger i lagret (högst 16 syns).
export function showCartons(line, n) {
  if (line.cartonN === n) return;
  line.cartonN = n;
  const g = line.cartonG;
  while (g.children.length) g.remove(g.children[0]);
  for (let k = 0; k < Math.min(n, 16); k++) box(0.55, 0.35, 0.4, line.cartonMat, (k % 2) * 0.6, 0.18 + Math.floor(k / 4) * 0.36, (Math.floor(k / 2) % 2) * 0.45, g);
}

// Skylt på hyllkanten: IN = varor som stationen ska ta, OUT = färdiga varor att hämta.
const signCache = {};
function shelfSign(kind, d) {
  const key = kind + d.id;
  if (signCache[key]) return signCache[key];
  return (signCache[key] = ctex(256, 72, (g, w, h) => {
    g.fillStyle = kind === 'in' ? '#3f8ee8' : '#3fbf6a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.font = `700 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(kind === 'in' ? `IN · ${d.name.toUpperCase()}` : 'OUT · TAKE', w / 2, h / 2 + 2);
  }));
}

// Next 9: kontorsuppgraderingar syns i världen. Nivå 1 = en andra skärm, nivå 2 = en anställd inköpare vid ett eget bord.
let officeG = null;
export function buildOfficeExtras() {
  if (officeG) scene.remove(officeG);
  officeG = new THREE.Group(); scene.add(officeG);
  const add = (m) => { scene.remove(m); officeG.add(m); return m; };
  if (G.office >= 1) {
    const s2 = add(box(0.55, 0.38, 0.05, M(0x111111, { emissive: 0xf6c418, emissiveIntensity: 0.6 }), OFFICE.x + 0.62, 1.16, OFFICE.z + 1.5));
    s2.rotation.set(-0.1, -0.45, 0);
    add(box(0.06, 0.25, 0.06, mat.dark, OFFICE.x + 0.62, 0.98, OFFICE.z + 1.55));
  }
  if (G.office >= 2) {
    const cx = OFFICE.x + 1.6, cz = OFFICE.z + 1.4;
    add(box(0.9, 0.06, 0.6, mat.wood, cx, 0.75, cz));
    for (const a of [-0.38, 0.38]) for (const b of [-0.24, 0.24]) add(box(0.05, 0.72, 0.05, mat.wood, cx + a, 0.37, cz + b));
    add(box(0.45, 0.3, 0.04, M(0x111111, { emissive: 0x29c4b0, emissiveIntensity: 0.7 }), cx, 1.0, cz + 0.2));
    // inköparen: en enkel figur som sitter vid bordet
    add(cyl(0.2, 0.22, 0.6, M(0x3d6fb6), cx, 0.95, cz - 0.45));
    add(mesh(new THREE.SphereGeometry(0.14, 16, 12), M(0xe8b48c), cx, 1.42, cz - 0.45));
    add(box(0.42, 0.45, 0.4, mat.dark, cx, 0.45, cz - 0.5));
    if (!buildOfficeExtras.col) { addCollider(cx - 0.5, cx + 0.5, cz - 0.75, cz + 0.35); buildOfficeExtras.col = true; }
  }
}
