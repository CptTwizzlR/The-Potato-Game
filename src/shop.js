// Säljdisken (Otto 2026-12-16): en gammaldags lanthandel i stället för det öppna säljbordet. En träddisk med en
// kassaapparat i mässing som spelaren håller E vid, och en chipshylla bredvid där kunderna själva plockar påsar.
// Spelaren står på +z-sidan (bakom disken), kunderna kommer från lastporten på -z-sidan.
import * as THREE from 'three';
import { M, box, cyl, mesh, ctex } from './engine.js';
import { addCollider } from './collision.js';
import { loadModel, prepare } from './models.js';
import { PLACE, SHOP } from './config.js';
import { shopPoint, shopYaw, shopBounds } from './shop-space.js';
import { shopStockOffset } from './handstations.js';

const FONT = '"Barlow Condensed",sans-serif';
const dark = M(0x5a3820, { roughness: 0.55 }), varnish = M(0x7a4b28, { roughness: 0.35, metalness: 0.05 });
const panel = M(0x8a5a32, { roughness: 0.6 }), brass = M(0xc9973f, { metalness: 0.8, roughness: 0.32 });
const ivory = M(0xf1ead6, { roughness: 0.4 }), black = M(0x1b1b1b, { roughness: 0.5 });
const shelfWood = M(0x9c6a3c, { roughness: 0.85 });

function sign(text, w, h, bg, fg) {
  return ctex(w, h, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.strokeStyle = fg; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = fg; c.font = `700 ${Math.round(h * 0.55)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + 3);
  });
}

// Disken med kassaapparaten. g är linjens grupp (z = 0 är linjen).
function counter(line, g) {
  const C = SHOP.counter, x = C.dx, z = C.dz, h = C.h;
  box(C.w, 0.06, C.d, varnish, x, h - 0.03, z, g); // skiva
  box(C.w - 0.08, h - 0.16, C.d - 0.12, dark, x, (h - 0.06) / 2 + 0.05, z, g); // stomme
  box(C.w - 0.04, 0.08, C.d - 0.08, M(0x2e1d10), x, 0.04, z, g); // sockel
  // fyllningar på kundsidan, som en gammal butiksdisk
  for (let i = 0; i < 3; i++) {
    const px = x - C.w / 2 + (C.w / 3) * (i + 0.5);
    box(C.w / 3 - 0.16, h - 0.4, 0.03, panel, px, h / 2, z - C.d / 2 + 0.05, g);
    box(C.w / 3 - 0.26, h - 0.5, 0.02, varnish, px, h / 2, z - C.d / 2 + 0.035, g);
  }
  // hylla på spelarens sida under skivan
  box(C.w - 0.2, 0.03, 0.3, panel, x, 0.45, z + C.d / 2 - 0.18, g);
  addCollider(...shopBounds(line, x - C.w / 2 - 0.05, x + C.w / 2 + 0.05, z - C.d / 2 - 0.05, z + C.d / 2 + 0.05), 1.8);

  // kassaapparaten i mässing, med tangenterna mot spelaren
  const reg = new THREE.Group(); reg.position.set(x + 0.15, h, z + 0.02); g.add(reg);
  box(0.5, 0.12, 0.44, brass, 0, 0.06, 0, reg); // fot
  const drawer = new THREE.Group(); reg.add(drawer);
  box(0.46, 0.1, 0.4, M(0x6b4423, { roughness: 0.5 }), 0, 0.06, 0.02, drawer); // kassalådan, glider ut mot spelaren
  box(0.12, 0.025, 0.02, brass, 0, 0.06, 0.225, drawer);
  for (const [cx, cz] of [[-0.12, -0.05], [0.04, -0.05], [-0.12, 0.08], [0.04, 0.08], [0.15, 0.0]]) cyl(0.035, 0.035, 0.012, M(0xd4b15a, { metalness: 0.9, roughness: 0.3 }), cx, 0.12, cz, drawer, 12); // mynt i lådan
  box(0.5, 0.26, 0.3, brass, 0, 0.25, -0.06, reg); // kropp
  const keys = new THREE.Group(); keys.position.set(0, 0.36, 0.12); keys.rotation.x = 0.55; reg.add(keys);
  box(0.46, 0.03, 0.22, M(0x8c6a2e, { metalness: 0.7, roughness: 0.4 }), 0, 0, 0, keys);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const k = cyl(0.022, 0.022, 0.03, ivory, -0.17 + c * 0.085, 0.03, -0.07 + r * 0.07, keys, 10);
    cyl(0.006, 0.006, 0.05, black, k.position.x, 0.0, k.position.z, keys, 6);
  }
  box(0.5, 0.18, 0.14, brass, 0, 0.47, -0.15, reg); // visningsfönstret
  const screen = sign('$ 0.00', 320, 64, '#1a1a1a', '#f6e7b0');
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.08), new THREE.MeshBasicMaterial({ map: screen }));
  win.position.set(0, 0.48, -0.079); reg.add(win);
  const win2 = win.clone(); win2.rotation.y = Math.PI; win2.position.z = -0.221; reg.add(win2);
  // flaggan som hoppar upp när man slår in ett köp, synlig från båda håll
  const flag = new THREE.Group(); flag.position.set(0, 0.5, -0.15); reg.add(flag);
  const ft = sign('SALE', 256, 96, '#c0392b', '#fff4d6');
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.08), new THREE.MeshBasicMaterial({ map: ft, side: THREE.DoubleSide }));
  fm.position.y = 0.0; flag.add(fm);
  // vev på sidan och en krona ovanpå
  const crank = new THREE.Group(); crank.position.set(0.27, 0.22, 0.0); reg.add(crank);
  cyl(0.03, 0.03, 0.05, brass, 0.02, 0, 0, crank, 12).rotation.z = Math.PI / 2;
  box(0.02, 0.14, 0.02, brass, 0.05, -0.06, 0, crank);
  cyl(0.02, 0.02, 0.06, black, 0.07, -0.13, 0, crank, 10).rotation.z = Math.PI / 2;
  box(0.52, 0.03, 0.16, brass, 0, 0.575, -0.15, reg);
  mesh(new THREE.SphereGeometry(0.03, 10, 8), brass, 0, 0.61, -0.15, reg);
  line.reg = { g: reg, drawer, flag, crank, t: 9, screen, flagY: flag.position.y };
  useRegisterModel(line, reg, screen, ft);

  // en ringklocka och en burk med godis gör disken till en lanthandel
  cyl(0.06, 0.07, 0.02, black, x - 0.6, h + 0.01, z - 0.05, g, 16);
  mesh(new THREE.SphereGeometry(0.055, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), brass, x - 0.6, h + 0.02, z - 0.05, g);
  const jar = new THREE.MeshStandardMaterial({ color: 0xdfefff, transparent: true, opacity: 0.35, roughness: 0.1 });
  cyl(0.09, 0.09, 0.24, jar, x - 0.3, h + 0.12, z - 0.1, g, 18);
  for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(0.025, 8, 6), M([0xe74c3c, 0xf1c40f, 0x2ecc71][i % 3]), x - 0.3 + Math.cos(i * 2.3) * 0.05, h + 0.03 + (i % 3) * 0.04, z - 0.1 + Math.sin(i * 2.3) * 0.05, g);
  cyl(0.095, 0.095, 0.03, brass, x - 0.3, h + 0.255, z - 0.1, g, 18);
}

// Kassaapparaten som Blender-modell (Otto 2026-12-16): register.glb ersätter den procedurella när den har laddats.
// Noderna Drawer, Flag och Crank animeras av updateRegister, beloppet läggs som textur framför WindowFront/WindowBack.
function useRegisterModel(line, reg, screen, saleTex) {
  loadModel('register').then((g) => {
    if (line.reg?.g !== reg) return; // disken hann byggas om
    const root = prepare(g.scene.clone(true));
    const drawer = root.getObjectByName('Drawer'), flag = root.getObjectByName('Flag'), crank = root.getObjectByName('Crank');
    if (!drawer || !flag || !crank) return;
    const shown = new THREE.MeshBasicMaterial({ map: screen });
    for (const [n, dz, ry] of [['WindowFront', 0.003, 0], ['WindowBack', -0.003, Math.PI]]) {
      const w = root.getObjectByName(n);
      if (!w) continue;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.058), shown);
      pl.position.z = dz; pl.rotation.y = ry; w.add(pl);
    }
    const sale = new THREE.MeshBasicMaterial({ map: saleTex });
    for (const [dz, ry] of [[0.0035, 0], [-0.0035, Math.PI]]) { // SALE på båda sidor om den röda plattan
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.068), sale);
      pl.position.z = dz; pl.rotation.y = ry; flag.add(pl);
    }
    for (const c of reg.children) c.visible = false;
    reg.add(root);
    Object.assign(line.reg, { drawer, flag, crank, flagY: flag.position.y });
  }).catch((e) => console.warn('register.glb kunde inte laddas, behåller den procedurella kassaapparaten', e));
}

// En öppen lanthandelshylla: riktiga lagervaror ska synas från både kassan och kundgången.
let displayFinish;
function displayShelf(g, S) {
  const { dx: x, dz: z, w, d, ys, top } = S;
  const bay = new THREE.Group(); bay.name = 'Open chips display'; g.add(bay);
  const olive = M(0x485240, { roughness: 0.83 });
  const trim = M(0x68735b, { roughness: 0.76 });
  const pin = M(0xc9a768, { metalness: 0.48, roughness: 0.55 });
  const enamel = M(0xf5ebce, { roughness: 0.56 });
  if (!displayFinish) {
    const map = ctex(256, 64, (c, tw, th) => {
      c.fillStyle = '#b9804c'; c.fillRect(0, 0, tw, th);
      for (let i = 0; i < 61; i++) {
        const y = (i * 23) % 64;
        c.strokeStyle = i % 4 === 0 ? '#ffe0a541' : '#61402324';
        c.beginPath(); c.moveTo(0, y);
        c.bezierCurveTo(68, y + Math.sin(i) * 5, 147, y + Math.cos(i * 2) * 7, tw, y); c.stroke();
      }
    });
    displayFinish = M(0xffffff, { map, roughness: 0.78 });
  }
  for (const sx of [-1, 1]) {
    const px = x + sx * (w / 2 - .045);
    for (const sz of [-1, 1]) {
      const pz = z + sz * (d / 2 - .045);
      box(.09, top, .09, olive, px, top / 2, pz, bay);
      box(.106, .09, .106, trim, px, .055, pz, bay);
    }
    for (const y of ys) box(.045, .12, d - .07, olive, px, y + .02, z, bay);
    box(.062, .14, .029, olive, x + .59 * sx, top + .037, z, bay);
  }
  box(w, .068, d, displayFinish, x, top - .015, z, bay);
  for (const y of ys) {
    box(w - .08, .04, d - .035, displayFinish, x, y, z, bay);
    for (const sz of [-1, 1]) {
      const pz = z + sz * (d / 2 - .014);
      box(w - .10, .061, .031, olive, x, y + .025, pz, bay);
      box(w - .10, .009, .032, trim, x, y + .056, pz, bay);
      for (const sx of [-1, 1]) box(.018, .013, .013, pin, x + sx * (w / 2 - .14), y + .028, pz + sz * .014, bay);
    }
  }
  // Den grunda påfyllningsytan är kvar där Q placerar påsarna.
  const dropZ = z + d / 2 + .14, dropX = x + shopStockOffset(PLACE);
  box(.8, .055, .31, displayFinish, dropX, 1.02, dropZ, bay);
  for (const side of [-1, 1]) box(.06, 1, .06, olive, dropX + .32 * side, .5, dropZ + .09, bay);
  const drop = new THREE.Mesh(new THREE.PlaneGeometry(.53, .10), new THREE.MeshBasicMaterial({
    map: sign('STOCK BAGS', 512, 96, '#eee0bf', '#424b37'),
  }));
  drop.name = 'Stock Bags label';
  drop.position.set(dropX, 1.05, dropZ + .065); drop.rotation.x = -Math.PI / 2; bay.add(drop);

  // Dubbelsidig emaljskylt utan ryggskiva som döljer varorna.
  const plaque = ctex(512, 128, (c, tw, th) => {
    c.fillStyle = '#f5ebce'; c.fillRect(0, 0, tw, th);
    c.strokeStyle = '#4a533d'; c.lineWidth = 4;
    c.beginPath(); c.roundRect(9, 9, tw - 18, th - 18, 12); c.stroke();
    c.fillStyle = '#69543a'; c.textAlign = 'center';
    c.font = '700 17px Georgia,serif'; c.fillText('THE POTATO SHED', tw / 2, 37);
    c.fillStyle = '#374330'; c.font = '700 42px Georgia,serif'; c.fillText('POTATO CHIPS', tw / 2, 94);
  });
  box(1.38, .34, .042, olive, x, top + .22, z, bay);
  box(1.34, .301, .047, enamel, x, top + .22, z, bay);
  const plaqueMat = new THREE.MeshBasicMaterial({ map: plaque });
  for (const dir of [-1, 1]) {
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .286), plaqueMat);
    board.position.set(x, top + .22, z + dir * .024);
    board.rotation.y = dir < 0 ? Math.PI : 0;
    bay.add(board);
  }
}

// Chipshyllan bredvid disken; mått, kollision och påfyllningssikte delas mellan utförandena.
function shelf(line, g) {
  const S = SHOP.shelf, x = S.dx, z = S.dz;
  if (PLACE.shopDivider) {
    displayShelf(g, S);
    const dropZ = z + S.d / 2 + 0.14, dropX = x + shopStockOffset(PLACE);
    addCollider(...shopBounds(line, x - S.w / 2, x + S.w / 2, z - S.d / 2, z + S.d / 2), 2.32);
    addCollider(...shopBounds(line, dropX - 0.4, dropX + 0.4, dropZ - 0.155, dropZ + 0.155), 1.1);
    return;
  }
  for (const y of S.ys.concat([S.top])) box(S.w, 0.04, S.d, shelfWood, x, y, z, g);
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(0.06, S.top + 0.02, 0.06, dark, x + a * (S.w / 2 - 0.03), (S.top + 0.02) / 2, z + b * (S.d / 2 - 0.03), g);
  // Otto 2026-12-16: hyllan vänd mot kunderna. Ryggen (fyllningar) mot spelarens sida, kanter som håller påsarna mot kundsidan.
  const backH = S.top;
  box(S.w, backH, 0.03, dark, x, backH / 2, z + S.d / 2 - 0.015, g);
  for (let i = 0; i < 2; i++) box(S.w / 2 - 0.14, backH - 0.3, 0.02, panel, x + (i ? 1 : -1) * S.w / 4, backH / 2, z + S.d / 2 + 0.005, g);
  for (const y of S.ys) box(S.w, 0.05, 0.015, varnish, x, y + 0.045, z - S.d / 2 + 0.008, g);
  // Spelarens sida: en liten påfyllningsyta visar var de färdiga påsarna läggs in.
  const dropZ = z + S.d / 2 + 0.14, dropX = x + shopStockOffset(PLACE);
  box(0.8, 0.055, 0.31, varnish, dropX, 1.02, dropZ, g);
  box(0.06, 1, 0.06, dark, dropX - 0.32, 0.5, dropZ + 0.09, g);
  const drop = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.094), new THREE.MeshBasicMaterial({
    map: sign('STOCK BAGS', 512, 96, '#315e4c', '#f3e3b5'),
  }));
  drop.name = 'Stock Bags label';
  drop.rotation.x = -0.54; drop.position.set(dropX, 1.035, dropZ + 0.152); g.add(drop);
  // skylt på toppen, läsbar från båda håll
  const t = sign('POTATO CHIPS', 512, 112, '#f3e3b5', '#8b2e16');
  for (const r of [0, Math.PI]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.28), new THREE.MeshBasicMaterial({ map: t }));
    m.position.set(x, S.top + 0.22, z + (r ? -0.012 : 0.012)); m.rotation.y = r; g.add(m);
  }
  box(1.34, 0.32, 0.02, dark, x, S.top + 0.22, z, g);
  addCollider(...shopBounds(line, x - S.w / 2, x + S.w / 2, z - S.d / 2, z + S.d / 2), 2.32);
  addCollider(...shopBounds(line, dropX - 0.4, dropX + 0.4, dropZ - 0.155, dropZ + 0.155), 1.1);
}

export function buildShop(line, g) {
  const stand = new THREE.Group(), [x, , z] = shopPoint(line, 0, 0, 0);
  stand.position.set(x, 0, z - line.z); stand.rotation.y = shopYaw(); g.add(stand);
  counter(line, stand);
  shelf(line, stand);
}

// Visningsfönstret visar senaste köpet (anropas från ringUp i logic.js).
export function showSale(line, v) {
  const r = line.reg;
  if (!r) return;
  const c = r.screen.image.getContext('2d'), w = c.canvas.width, h = c.canvas.height;
  c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#f6e7b0'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
  c.fillStyle = '#f6e7b0'; c.font = `700 35px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(`$ ${Number(v).toFixed(2)}`, w / 2, h / 2 + 3);
  r.screen.needsUpdate = true;
}

// Kassaapparaten: lådan glider ut, flaggan hoppar upp och vevan snurrar efter ett köp (reg.t = 0 i logic.js).
export function updateRegister(line, dt) {
  const r = line.reg;
  if (!r) return;
  r.t += dt;
  const open = r.t < 0.25 ? r.t / 0.25 : r.t < 1.6 ? 1 : Math.max(0, 1 - (r.t - 1.6) / 0.3);
  r.drawer.position.z = open * 0.24;
  r.flag.position.y = r.flagY + Math.min(1, r.t / 0.15) * (r.t < 2 ? 0.1 : Math.max(0, 0.1 - (r.t - 2) * 0.3));
  r.crank.rotation.x = r.t < 0.5 ? r.t * 12 : 0;
}
