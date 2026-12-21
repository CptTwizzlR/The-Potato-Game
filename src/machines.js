import { cutProgress, peelProgress, potato, skinFor, stockShape } from './potato.js';
// 3D-modeller för maskinerna. Byggs när en maskin köps och ersätter handarbetsbänken.
// s.sp får snurrande delar: [objekt, axel, hastighet].
import * as THREE from 'three';
import { M, mat, mesh, box, cyl, rnd } from './engine.js';
import { FLAVORS } from './config.js';
import { G } from './state.js';
import { lineRecipe, potStock } from './recipes.js';
import { addCollider, fitStationCol } from './collision.js';
import { drawSign, buildSurf } from './world.js';
import { loadModel, prepare } from './models.js';

function frame(g, m, h) {
  for (const z of [-1.15, 1.15]) {
    box(2.6, 0.15, 0.15, m, 0, h, z, g);
    for (const x of [-1.2, 1.2]) box(0.15, h, 0.15, m, x, h / 2, z, g);
  }
}

// Skåpbilen står till höger i lastporten så att kunderna kan gå in till säljbordet bredvid den (Otto 2026-12-15).
const VAN_POS = [2.1, -3.85];
const BUILDERS = {
  in(g, s) {
    const gm = M(0x3d8a5a, { metalness: 0.4, roughness: 0.45 });
    frame(g, gm, 2.2);
    cyl(1.6, 0.45, 2, gm, 0, 3.3, 0, g);
    for (let k = 0; k < 12; k++) mesh(new THREE.SphereGeometry(0.3, 10, 8), mat.potato, rnd(-1, 1), 4.35 + rnd(0, 0.3), rnd(-1, 1), g).scale.set(1, 0.8, 0.85);
    const dr = new THREE.Group(); dr.position.set(0, 2.6, 0); g.add(dr);
    cyl(0.35, 0.35, 2.4, mat.steel, 0, 0, 0, dr, 12).rotation.z = Math.PI / 2;
    for (let k = 0; k < 4; k++) box(2.4, 0.05, 0.06, mat.dark, 0, Math.cos(k * 1.57) * 0.36, Math.sin(k * 1.57) * 0.36, dr);
    s.sp.push([dr, 'x', 4]);
  },
  skal(g, s) {
    frame(g, mat.dark, 1.6);
    const dr = new THREE.Group(); dr.position.y = 2.6; g.add(dr);
    cyl(1.05, 1.05, 2.6, mat.steel, 0, 0, 0, dr, 20).rotation.z = Math.PI / 2;
    const rib = M(0x8e959c, { metalness: 0.6 });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; box(2.62, 0.08, 0.12, rib, 0, Math.cos(a) * 1.06, Math.sin(a) * 1.06, dr).rotation.x = -a; }
    for (const x of [-1.32, 1.32]) cyl(1.12, 1.12, 0.1, mat.dark, x, 0, 0, dr, 20).rotation.z = Math.PI / 2;
    s.sp.push([dr, 'x', 4]);
    cyl(0.7, 0.3, 0.8, mat.steel, -1.6, 2.4, 0, g);
    box(0.8, 0.6, 0.8, M(0x2f5f9e), 0, 3.95, 0, g);
  },
  skiv(g, s) {
    frame(g, mat.dark, 1.5);
    box(2.4, 1.3, 2.4, M(0xc8352c), 0, 2.2, 0, g);
    box(2.5, 0.12, 2.5, mat.steel, 0, 2.9, 0, g);
    const dg = new THREE.Group(); dg.position.y = 3.15; g.add(dg);
    cyl(0.95, 0.95, 0.25, mat.steel, 0, 0, 0, dg);
    for (let k = 0; k < 6; k++) box(1.8, 0.08, 0.12, mat.dark, 0, 0.15, 0, dg).rotation.y = k * 0.52;
    s.sp.push([dg, 'y', 9]);
    cyl(0.9, 0.35, 1, mat.steel, 0, 3.9, 0, g);
  },
  fry(g, s) {
    const fm = M(0x9aa2aa, { metalness: 0.7, roughness: 0.3 });
    box(4.4, 1.3, 2.6, fm, 0, 1.25, 0, g);
    s.oil = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.2), M(0xd99a2b, { emissive: 0xb0600c, emissiveIntensity: 0.55, roughness: 0.15 }));
    s.oil.rotation.x = -Math.PI / 2; s.oil.position.y = 1.91; g.add(s.oil);
    const pw = new THREE.Group(); pw.position.set(0, 2.15, 0); g.add(pw);
    for (let k = 0; k < 4; k++) box(0.08, 0.9, 2.1, mat.dark, 0, 0, 0, pw).rotation.z = k * 0.785;
    s.sp.push([pw, 'z', -1.5]);
    box(4.6, 0.8, 2.8, fm, 0, 4.1, 0, g);
    for (const x of [-2.2, 2.2]) for (const z of [-1.3, 1.3]) box(0.1, 2, 0.1, fm, x, 2.9, z, g);
    cyl(0.45, 0.45, 3, fm, 0, 6, 0, g, 14);
  },
  krydd(g, s) {
    frame(g, mat.dark, 1.6);
    const om = M(0xe6a11e, { metalness: 0.3 });
    const piv = new THREE.Group(); piv.position.y = 2.7; piv.rotation.z = -0.12; g.add(piv);
    const dr = new THREE.Group(); piv.add(dr);
    cyl(1.1, 1.1, 3.2, om, 0, 0, 0, dr, 20).rotation.z = Math.PI / 2;
    for (let k = 0; k < 3; k++) cyl(1.18, 1.18, 0.15, mat.steel, -1 + k, 0, 0, dr, 20).rotation.z = Math.PI / 2;
    s.sp.push([dr, 'x', 2.2]);
    cyl(0.8, 0.25, 1.4, mat.steel, -0.6, 4.6, 0, g);
    s.band = cyl(0.82, 0.82, 0.25, M(FLAVORS[lineRecipe(s.line.i).flavor].c), -0.6, 5.1, 0, g);
  },
  pase(g, s) {
    const bm = M(0x2b5fae, { metalness: 0.3 });
    for (const z of [-1.15, 1.15]) box(2.4, 1.7, 0.2, bm, 0, 0.85, z, g);
    box(2.2, 3.4, 2.4, bm, 0, 3.4, 0, g);
    box(1.4, 1.6, 0.05, M(0x9ec8e8, { metalness: 0.4, roughness: 0.1, emissive: 0x2a4a66, emissiveIntensity: 0.5 }), 0, 3.4, 1.21, g).castShadow = false;
    const rl = new THREE.Group(); rl.position.set(0, 5.6, 0); g.add(rl);
    cyl(0.6, 0.6, 2, M(0xd8dde2, { metalness: 0.8, roughness: 0.25 }), 0, 0, 0, rl).rotation.x = Math.PI / 2;
    s.sp.push([rl, 'z', 2]);
    const wh = new THREE.Group(); wh.position.set(0, 6.7, 0); g.add(wh);
    cyl(0.35, 0.35, 0.8, mat.steel, 0, 0, 0, wh, 12);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; box(0.32, 0.5, 0.32, mat.steel, Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95, wh).rotation.y = -a; }
    s.sp.push([wh, 'y', 0.8]);
  },
  salj(g, s) {
    // skåpbil som står parkerad bakom lådan och kör ut fulla lådor
    const van = new THREE.Group(); van.position.set(VAN_POS[0], 0, VAN_POS[1]); g.add(van);
    box(3, 2, 2.1, M(0xf6c418), -0.5, 1.45, 0, van);
    box(1.2, 1.5, 2.1, M(0x2b5fae), 1.6, 1.2, 0, van);
    box(0.05, 0.6, 1.8, M(0x9ec8e8, { metalness: 0.4, roughness: 0.1 }), 2.21, 1.55, 0, van);
    for (const x of [-1.3, 1.5]) for (const z of [-1.05, 1.05]) cyl(0.38, 0.38, 0.25, mat.blk, x, 0.38, z, van, 16).rotation.x = Math.PI / 2;
    if (!s.vanCol) { s.vanCol = true; addCollider(s.x + VAN_POS[0] - 2.1, s.x + VAN_POS[0] + 2.3, s.z + VAN_POS[1] - 1.15, s.z + VAN_POS[1] + 1.15); } // bara en gång, även när nivån byts
  },
};

// Serviceluckan på framsidan. Bakom luckan sitter maskinens delar; den trasiga lyser rött när luckan är öppen.
// Läget [x, y, z] är i maskinens koordinater, luckan pekar mot spelaren (+z), på skåpbilen mot lådan.
const HATCH = { in: [0.75, 1.1, 1.25], skal: [0.75, 1.1, 1.25], skiv: [0, 2.2, 1.25], fry: [1.2, 1.2, 1.35], krydd: [0.75, 1.1, 1.25], pase: [0.65, 1.0, 1.35], salj: [VAN_POS[0] - 0.5, 1.2, VAN_POS[1] + 1.1] };
const partMat = () => M(0xb8bec4, { metalness: 0.7, roughness: 0.35 });
export function partMesh(id, m) {
  const g = new THREE.Group();
  if (id === 'gear' || id === 'roller' || id === 'tyre') { // kugghjul: ring med kuggar
    cyl(0.17, 0.17, 0.07, m, 0, 0, 0, g, 14).rotation.x = Math.PI / 2;
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; box(0.06, 0.07, 0.07, m, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0, g).rotation.z = a; }
  } else if (id === 'belt') { // drivrem: avlång ögla
    for (const y of [-0.12, 0.12]) box(0.36, 0.04, 0.05, m, 0, y, 0, g);
    for (const x of [-0.18, 0.18]) cyl(0.12, 0.12, 0.05, m, x, 0, 0, g, 10).rotation.x = Math.PI / 2;
  } else { // övriga: en kloss med en axel
    box(0.3, 0.22, 0.1, m, 0, 0, 0, g);
    cyl(0.04, 0.04, 0.2, m, 0.2, 0, 0, g, 8).rotation.z = Math.PI / 2;
  }
  return g;
}
function addHatch(s, mg) {
  const [x, y, z] = HATCH[s.d.id];
  const h = new THREE.Group(); h.position.set(x, y, z); mg.add(h);
  box(1.3, 0.9, 0.14, mat.dark, 0, 0, -0.05, h); // fack
  s.parts = {};
  s.d.parts.forEach((id, i) => {
    const pm = partMesh(id, partMat());
    pm.position.set(-0.4 + i * (0.8 / Math.max(1, s.d.parts.length - 1)), 0, 0.06);
    h.add(pm); s.parts[id] = pm;
  });
  const door = new THREE.Group(); door.position.set(-0.65, 0, 0.12); h.add(door); // gångjärn på vänster sida
  box(1.3, 0.9, 0.05, M(0x6b7178, { metalness: 0.6, roughness: 0.4 }), 0.65, 0, 0, door);
  box(0.08, 0.2, 0.06, mat.dark, 1.15, 0, 0.04, door); // handtag
  box(0.5, 0.12, 0.02, M(0xf6c418), 0.65, 0.3, 0.03, door); // varningsdekal
  s.door = door;
}
// Luckan öppnas och stängs mjukt; den trasiga delen lyser.
export function animateHatch(s, dt, blink) {
  if (s.hatchAct) animateModelHatch(s, dt);
  else if (!s.door) return;
  else {
  const want = s.open ? -1.9 : 0;
  s.door.rotation.y += (want - s.door.rotation.y) * Math.min(1, dt * 6);
  }
  for (const [id, g] of Object.entries(s.parts)) {
    const bad = s.broken && id === s.part;
    g.traverse((o) => { if (o.material) { o.material.emissive.setHex(bad ? (blink ? 0xaa1100 : 0x440000) : 0); o.material.color.setHex(bad ? 0x8a3a2a : (o.material.userData.c0 ?? 0xb8bec4)); } });
  }
}
// Blender-modellens lucka styrs av klippet HatchOpen, som spolas fram och tillbaka.
function animateModelHatch(s, dt) {
  s.hk += ((s.open ? 1 : 0) - s.hk) * Math.min(1, dt * 6);
  s.hatchAct.time = s.hk * s.hatchAct.getClip().duration;
}

// Byt maskinnivå på en station (0 = handarbete).
export function setTier(s, t) {
  s.data.tier = t;
  if (s.cutter) { s.g.remove(s.cutter.g); s.cutter=null; }
  s.washFeed=null;
  if (s.mg) { s.g.remove(s.mg); s.mg = null; }
  s.sp.length = 0; s.band = null; s.oil = null; s.door = null; s.parts = {}; s.mixer = null; s.hatchAct = null;
  if (t > 0) { s.mg = new THREE.Group(); s.g.add(s.mg); BUILDERS[s.d.id](s.mg, s); addHatch(s, s.mg); useMachineModel(s); }
  s.mp.visible = t === 0;
  if (s.d.id === 'skiv') buildSurf(s); // handbordets hinder ska inte ligga kvar framför maskinens hyllor
  fitStationCol(s);
  if (s.busy && t > 0) { s.busy.g.visible = false; s.frying = false; s.t = 0; }
  drawSign(s);
}

// Next 7f: Blender-modellerna för maskinerna. Den procedurella maskinen byggs först och döljs när
// modellen har laddats, så att spelet fungerar även om en fil saknas.
const MODEL = { in: 'washer', skal: 'peeler', skiv: 'slicer', fry: 'fryer', krydd: 'seasoner', pase: 'bagger', salj: 'van' };
function useMachineModel(s) {
  const mg = s.mg, file = MODEL[s.d.id];
  if (!file) return;
  loadModel(file).then((g) => {
    if (s.mg !== mg) return; // maskinen hann bytas medan filen laddade
    const root = prepare(g.scene.clone(true));
    // material som ändras per station (trasig del, olja, smakfärg) klonas så att stationerna inte delar dem
    root.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.material.name || '';
      if (n.startsWith('Part_') || n === 'Oil' || n === 'FlavorColor') {
        o.material = o.material.clone();
        o.material.userData.c0 = o.material.color.getHex();
      }
    });
    if (s.d.id === 'salj') root.position.set(VAN_POS[0], 0, VAN_POS[1]); // skåpbilen står där den procedurella stod
    const flavor = s.band ? s.band.material.color.getHex() : null;
    for (const c of mg.children) c.visible = false;
    mg.add(root);
    // Blenderfilerna innehåller statiska exempel som annars överlappar
    // varandra och syns även när maskinen är tom.
    if (s.k<=2) root.traverse(o=>{
      if (/^Potato[.0-9]*$/.test(o.name)) o.visible=false;
    });
    if (s.k===0) {
      const feed=s.washFeed=new THREE.Mesh(potato(0).whole,skinFor());
      feed.position.set(-.7,3.43,0);
      mg.add(feed);
    }
    if (s.k===2) buildCutter(s,root);
    s.sp.length = 0; s.door = null; s.oil = null; s.band = null;
    s.parts = {};
    for (const id of s.d.parts) { const n = root.getObjectByName('Part_' + id); if (n) s.parts[id] = n; }
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.name === 'Oil') s.oil = o;
      if (o.material.name === 'FlavorColor') { s.band = o; if (flavor !== null) o.material.color.setHex(flavor); }
    });
    fitStationCol(s); // modellen är inte lika stor som den procedurella maskinen
    s.mixer = new THREE.AnimationMixer(root);
    const clip = (n) => g.animations.find((a) => a.name === n);
    // skåpbilen står parkerad, så hjulen ska inte snurra
    if (clip('Run') && s.d.id !== 'salj') s.mixer.clipAction(clip('Run')).play();
    if (clip('HatchOpen')) {
      s.hatchAct = s.mixer.clipAction(clip('HatchOpen'));
      s.hatchAct.setLoop(THREE.LoopOnce, 1); s.hatchAct.clampWhenFinished = true; s.hatchAct.play(); s.hatchAct.paused = true;
      s.hk = s.open ? 1 : 0;
    }
  }).catch((e) => console.warn(`${file}.glb kunde inte laddas, behåller den procedurella maskinen`, e));
}


// Främre inspektionslucka på skärmaskinens röda trumma. Enbart den vara
// som faktiskt bearbetas syns, även när maskinen stannar för reparation.
function buildCutter(s,root) {
  root.traverse(o=>{
    if (/^(ChipSlice|Window)[.0-9]*$/.test(o.name)) o.visible=false;
  });
  const g=new THREE.Group(), knife=new THREE.Group();
  g.position.set(.25,1.845,.748); s.g.add(g);
  box(.54,.32,.022,mat.dark,0,.145,-.113,g);
  for(const sign of [-1,1]) {
    box(.02,.31,.215,mat.steel,sign*.26,.145,0,g);
    box(.54,.02,.215,mat.steel,0,.145+sign*.155,0,g);
  }
  box(.006,.072,.16,mat.steel,0,.036,0,knife);
  box(.013,.082,.018,mat.dark,0,.113,-.072,knife);
  g.add(knife);
  s.cutter={g,knife};
}
// En potatis i taget. Använd samma lagerplats som när maskinen tar varan.
export function animatePotato(s,progress) {
  if (s.washFeed) {
    const v=lineRecipe(s.line.i).variety, n=potStock(v);
    s.washFeed.visible=n>0;
    if (n>0) {
      s.washFeed.geometry=potato(stockShape(n-1)).whole;
      s.washFeed.material=skinFor(v);
    }
    return;
  }
  if (s.k===1 && s.busy?.stage===0) {
    const it=s.busy;
    it.g.visible=true;
    it.g.position.set(s.x-.74+1.48*progress,1.89+.065*Math.abs(Math.sin(progress*12)),s.z+.12);
    it.g.rotation.set(0,progress*8,0);
    peelProgress(it,progress);
    return;
  }
  if (!s.cutter) return;
  const {knife,g}=s.cutter, it=s.busy;
  knife.visible=!!it && it.stage===1;
  if (!knife.visible) return;
  it.g.visible=true;
  it.g.position.set(s.x+g.position.x-.12,g.position.y,s.z+g.position.z);
  it.g.rotation.set(0,0,0);
  cutProgress(it,progress,{x:.24,y:0,z:0},knife);
  knife.position.x-=.12;
}
