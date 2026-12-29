import { flooringTexture } from './flooring.js';
import { planks } from './world.js';
import { PLACE } from './config.js';
// Produktbilder till webbshoppen i Ordering (Otto 2026-12-13): små renderingar av spelets egna
// 3D-modeller i färg mot transparent bakgrund.
// Bilderna ritas en gång med en egen liten renderare och sparas som data-URL:er.
import * as THREE from 'three';
import { M, mat, box, cyl } from './engine.js';
import { loadModel, prepare, potatoMat, potatoMesh } from './models.js';
import { partMesh } from './machines.js';
import { buildPeelerMachine, styleUsedPeeler } from './peeler-machines.js';
import { buildMachineFamily } from './machine-families.js';
import { manualStationPreview } from './benchfx.js';
import { gridArmPreview } from './grid-arm-view.js';
import { gridBeltPreview } from './grid-belts.js';
import { buildNode as bulkNodePreview, makeBelt as bulkBeltPreview, disposeGroup as disposeBulkPreview } from './bulk-production-view.js';
import { MACHINES as BULK_MACHINES } from './bulk-production.js';
import { PARTS, VARIETIES, STATIONS, TIERS } from './config.js';
import { potatoSack, wovenBasket } from './inventoryfx.js';

const W = 256, H = 192;
const IMG = {}; // nyckel -> data-URL
let ready = false, busy = false;
const bulkQueue=new Set(),bulkFailed=new Set();
let bulkTimer=0,thumbRefresh;
function requestBulkThumb(k){
  if(!/^bulk:[a-z]+:[1-4]$/.test(k)||bulkFailed.has(k))return;
  bulkQueue.add(k);scheduleBulkThumbs();
}
function scheduleBulkThumbs(){
  if(!ready||busy||bulkTimer||!bulkQueue.size)return;
  bulkTimer=setTimeout(renderBulkThumbs,0);
}
export const thumbsReady = () => ready;

// <img> för ett kort, eller en tom ruta medan bilderna ritas.
export const thumb = (k) => {
  if(IMG[k])return `<img src="${IMG[k]}" alt="" width="${W}" height="${H}">`;
  requestBulkThumb(k);
  return '<i class="noimg" aria-hidden="true"></i>';
};

const wood = M(0xb5884e, { roughness: 0.9 });
const red = M(0xc0392b), green = M(0x4f9a3c, { roughness: 1 }), soil = M(0x5a3d22, { roughness: 1 }), card = M(0xc8a06a, { roughness: 0.9 });

function potato(g, i, x, y, z, s = 1, col = 0x9a6a3a) {
  const pm = potatoMat(col);
  const o = pm ? potatoMesh(i, pm) : new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), mat.potato);
  o.position.set(x, y, z); o.scale.multiplyScalar(s); o.rotation.set(i, i * 2, 0); g.add(o); return o;
}
function pile(n, r = 0.3) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * Math.sqrt(i / n); potato(g, i, Math.cos(a) * d, 0.1 + (n - i) * 0.012, Math.sin(a) * d); }
  return g;
}
function sack(col) {
  const g = potatoSack(false, 1);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.23 * Math.sqrt(i / 9);
    potato(g, i, Math.cos(a) * r, 0.47 + (9 - i) * 0.01, Math.sin(a) * r, 0.74, col);
  }
  potato(g, 9, 0.39, 0.06, 0.2, 0.9, col);
  potato(g, 4, 0.49, 0.06, 0.07, 0.72, col);
  return g;
}
function cutSample(kind) {
  const g = new THREE.Group(), flesh = M(0xf1cf79, { roughness: 0.85 });
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.11, z = (i % 2) * 0.095;
    const c = cyl(0.135, 0.15, kind === 'thin' ? 0.015 : 0.037, flesh, x, i * 0.025 + 0.045, z, g, 32);
    c.scale.z = 0.78;
    c.rotation.z = (i - 2) * 0.07;
    if (kind === 'crinkle') for (let j = -2; j <= 2; j++) {
      const ridge = box(0.18 - Math.abs(j) * 0.025, 0.012, 0.019, flesh, x, c.position.y + 0.022 + j * 0.002, z + j * 0.034, g);
      ridge.rotation.z = c.rotation.z;
    }
  }
  return g;
}
function crate(w = 0.6, h = 0.35, d = 0.45, m = wood) {
  const g = new THREE.Group();
  box(w, 0.04, d, m, 0, 0.02, 0, g);
  for (const z of [-d / 2, d / 2]) for (let y = 0; y < 3; y++) box(w, h / 4, 0.03, m, 0, 0.08 + y * h / 3, z, g);
  for (const x of [-w / 2, w / 2]) for (let y = 0; y < 3; y++) box(0.03, h / 4, d, m, x, 0.08 + y * h / 3, 0, g);
  return g;
}
function basket() {
  const g = wovenBasket();
  g.position.set(0, 0, 0);
  for (let i = 0; i < 5; i++) potato(g, i, -0.115 + (i % 3) * 0.1, 0.086, (i < 3 ? 0.06 : -0.06), 0.78);
  return g;
}
function backpack(sz) {
  const g = new THREE.Group(), m = M([0x5d7a3a, 0x8a4b2a, 0x2f5a8a][sz] || 0x5d7a3a);
  const h = 0.4 + sz * 0.15;
  box(0.4, h, 0.22, m, 0, h / 2, 0, g);
  box(0.36, 0.16, 0.08, m, 0, h * 0.3, 0.14, g);
  box(0.42, 0.1, 0.24, m, 0, h + 0.03, -0.02, g);
  for (const x of [-0.12, 0.12]) box(0.05, h * 0.9, 0.03, mat.dark, x, h / 2, -0.13, g);
  return g;
}
function pallet() {
  const g = new THREE.Group();
  box(1.1, 0.12, 0.9, wood, 0, 0.06, 0, g);
  for (const [x, z] of [[-0.27, -0.2], [0.27, -0.2], [-0.27, 0.22], [0.27, 0.22]]) { const c = crate(0.5, 0.3, 0.38); c.position.set(x, 0.12, z); g.add(c); }
  return g;
}
function shelf() {
  const g = new THREE.Group();
  for (const x of [-0.6, 0.6]) for (const z of [-0.25, 0.25]) box(0.05, 1.6, 0.05, mat.steel, x, 0.8, z, g);
  for (let y = 0; y < 3; y++) { box(1.25, 0.04, 0.55, mat.steel, 0, 0.3 + y * 0.55, 0, g); for (const x of [-0.35, 0.35]) { const c = crate(0.5, 0.25, 0.4); c.position.set(x, 0.32 + y * 0.55, 0); g.add(c); } }
  return g;
}
// Next 24: kryddhylla med burkar, och förrådsrummet (en tillbyggnad med dörr)
function spiceRack(rows) {
  const g = new THREE.Group(), w = rows > 2 ? 1.4 : 1.0;
  for (const x of [-w / 2, w / 2]) box(0.05, 0.4 + rows * 0.45, 0.3, wood, x, (0.4 + rows * 0.45) / 2, 0, g);
  for (let r = 0; r < rows; r++) { const y = 0.3 + r * 0.45; box(w, 0.03, 0.3, wood, 0, y, 0, g); for (let i = 0; i < (rows > 2 ? 6 : 5); i++) cyl(0.055, 0.055, 0.15, M([0x2a6fdb, 0xd8342c, 0x2b9a55, 0x7a3b1c][(i + r) % 4]), -w / 2 + 0.12 + i * 0.22, y + 0.09, 0, g, 12); }
  return g;
}
function annexRoom() {
  const g = building(0);
  const a = box(0.9, 0.6, 0.9, M(0x7c5534), 0.95, 0.3, 0, g); a.castShadow = true;
  box(0.05, 0.45, 0.3, M(0x2a1c10), 0.52, 0.23, 0.2, g);
  return g;
}
function shaker(color) {
  const g = new THREE.Group();
  cyl(0.16, 0.18, 0.45, M(color), 0, 0.22, 0, g, 20);
  cyl(0.16, 0.16, 0.06, mat.steel, 0, 0.48, 0, g, 20);
  box(0.25, 0.16, 0.01, M(0xf3efe2), 0, 0.22, 0.175, g);
  return g;
}
function oilCan() {
  const g = new THREE.Group();
  box(0.36, 0.5, 0.2, M(0xd8b13a, { metalness: 0.5, roughness: 0.4 }), 0, 0.25, 0, g);
  cyl(0.04, 0.04, 0.08, red, 0.1, 0.54, 0, g, 10);
  box(0.16, 0.03, 0.04, mat.dark, -0.06, 0.52, 0, g);
  return g;
}
function filter() {
  const g = new THREE.Group();
  cyl(0.28, 0.28, 0.06, mat.steel, 0, 0.03, 0, g, 24);
  cyl(0.24, 0.24, 0.065, M(0xe8e2cf, { roughness: 1 }), 0, 0.035, 0, g, 24);
  cyl(0.06, 0.06, 0.07, mat.dark, 0, 0.04, 0, g, 12);
  return g;
}
function seeds() {
  const g = crate(0.7, 0.18, 0.5);
  for (let i = 0; i < 6; i++) potato(g, i, -0.2 + (i % 3) * 0.2, 0.12, i < 3 ? -0.1 : 0.1, 0.7);
  return g;
}
function beltLine() {
  const g = new THREE.Group();
  box(1.8, 0.06, 0.5, mat.dark, 0, 0.75, 0, g);
  for (let i = 0; i < 8; i++) cyl(0.04, 0.04, 0.52, mat.steel, -0.8 + i * 0.23, 0.72, 0, g, 8).rotation.x = Math.PI / 2;
  for (const x of [-0.8, 0.8]) for (const z of [-0.2, 0.2]) box(0.05, 0.72, 0.05, mat.steel, x, 0.36, z, g);
  potato(g, 1, -0.3, 0.86, 0); potato(g, 2, 0.3, 0.86, 0);
  return g;
}
function packer() {
  const g = new THREE.Group();
  box(0.9, 0.9, 0.7, M(0x3c6e8f), 0, 0.45, 0, g);
  box(0.5, 0.3, 0.02, mat.dark, 0, 0.6, 0.36, g);
  const c = box(0.5, 0.3, 0.4, card, 0.75, 0.15, 0, g);
  box(0.5, 0.02, 0.05, M(0x9c7a48), 0.75, 0.31, 0, g); c.castShadow = false;
  return g;
}
function field(rows = 4) {
  const g = new THREE.Group();
  box(1.6, 0.06, 1.2, soil, 0, 0.03, 0, g);
  for (let r = 0; r < rows; r++) for (let i = 0; i < 6; i++) { const p = cyl(0.04, 0.08, 0.18, green, -0.62 + i * 0.25, 0.14, -0.45 + r * (0.9 / (rows - 1)), g, 6); p.scale.x = 1.3; }
  return g;
}
function tractor(kind) {
  const g = new THREE.Group(), c = M(kind === 'planter' ? 0x3f8a3a : 0xc0392b);
  box(0.7, 0.35, 0.45, c, 0, 0.45, 0, g); box(0.3, 0.35, 0.4, c, -0.15, 0.8, 0, g);
  for (const [x, r] of [[-0.25, 0.25], [0.3, 0.16]]) for (const z of [-0.28, 0.28]) cyl(r, r, 0.12, mat.blk, x, r, z, g, 16).rotation.x = Math.PI / 2;
  box(0.25, 0.25, 0.7, mat.steel, 0.55, 0.2, 0, g);
  return g;
}
function office(lv) {
  const g = new THREE.Group();
  box(1.2, 0.05, 0.6, wood, 0, 0.72, 0, g); for (const x of [-0.55, 0.55]) box(0.05, 0.72, 0.55, wood, x, 0.36, 0, g);
  for (let i = 0; i <= Math.min(lv, 2); i++) { box(0.4, 0.3, 0.04, mat.dark, -0.3 + i * 0.32, 1.0, -0.1, g); box(0.36, 0.25, 0.01, M(0x0b2416, { emissive: 0x2f8a55 }), -0.3 + i * 0.32, 1.0, -0.075, g); }
  return g;
}
// Next 25: en hopvikt tidning till nyhetsabonnemanget
function paper() {
  const g = new THREE.Group(), pg = M(0xece6d6), ink = M(0x2a2a2a);
  const a = box(0.9, 0.03, 0.6, pg, 0, 0.3, 0, g); a.rotation.z = 0.05;
  box(0.7, 0.012, 0.09, ink, 0, 0.33, -0.2, g);
  for (let i = 0; i < 4; i++) box(0.32, 0.01, 0.03, M(0x777777), -0.18, 0.325, -0.05 + i * 0.08, g);
  box(0.3, 0.012, 0.26, M(0xc9a46a), 0.2, 0.325, 0.06, g);
  g.rotation.y = -0.4;
  return g;
}
function building(size) {
  const g = new THREE.Group(), w = 1 + size * 0.5;
  box(w, 0.7, 0.9, M([0x8a5a32, 0x9aa3ad, 0x6d7b86][size] || 0x9aa3ad), 0, 0.35, 0, g);
  const r = box(w + 0.1, 0.06, 1.05, M(0x3a3d42), 0, 0.78, 0, g); r.rotation.x = 0;
  box(0.35, 0.45, 0.02, mat.dark, 0, 0.23, 0.46, g);
  for (let i = 0; i < size + 1; i++) box(0.18, 0.15, 0.02, M(0xbfe8ff, { emissive: 0x335566 }), -w / 2 + 0.25 + i * 0.3, 0.5, 0.46, g);
  return g;
}
function newLine() { const g = beltLine(); const m = box(0.5, 0.6, 0.5, M(0x7b8a94, { metalness: 0.5 }), -0.6, 1.1, 0, g); m.scale.set(1, 1, 1); return g; }

let R, S, C;
function shot(key, obj, yaw = 0.6, scale = 1) {
  if (!obj) return;
  obj.rotation.y += yaw;
  S.add(obj);
  const b = new THREE.Box3().setFromObject(obj), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
  const r = (Math.max(sz.x, sz.y * 1.3, sz.z) * 0.95 + 0.05)*scale;
  C.position.set(c.x + r * 0.15, c.y + r * 0.55, c.z + r * 1.25); C.lookAt(c);
  R.render(S, C);
  IMG[key] = R.domElement.toDataURL('image/png');
  S.remove(obj);
}

// Bulkprodukterna kan vara ett sent fynd. Ritar bara de synliga korten
// efter att de efterfrågats, högst fyra i en separat liten renderingsomgång.
function renderBulkThumbs(){
  bulkTimer=0;if(!ready||busy)return;
  const keys=[...bulkQueue].slice(0,4);for(const key of keys)bulkQueue.delete(key);
  busy=true;
  try{
    R=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    R.outputEncoding=THREE.sRGBEncoding;R.setSize(W,H,false);R.setPixelRatio(1);R.setClearColor(0,0);
    S=new THREE.Scene();C=new THREE.PerspectiveCamera(32,W/H,.05,100);
    S.add(new THREE.HemisphereLight(0xffffff,0x665040,.9));
    const sun=new THREE.DirectionalLight(0xfff1de,1.05);sun.position.set(2,4,3);S.add(sun);
    for(const key of keys){
      const [,kind,tier]=key.split(':');
      if(!BULK_MACHINES[kind]){bulkFailed.add(key);continue;}
      const model=bulkNodePreview({id:'preview',kind,tier:+tier,x:6,z:2,facing:0});
      model.g.position.set(0,0,0);model.highlight.visible=false;
      shot(key,model.g,.45,1.08);disposeBulkPreview(model.g);
    }
  }catch(e){console.warn('bulk thumbs',e);for(const key of keys)if(!IMG[key])bulkFailed.add(key);}
  finally{if(R){R.dispose();R.forceContextLoss();R=null;}busy=false;}
  thumbRefresh?.();scheduleBulkThumbs();
}

// Ritar alla produktbilder mot transparent bakgrund.
export async function makeThumbs(onDone) {
  thumbRefresh=onDone;
  if (ready || busy) return; busy = true;
  try {
    R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    R.outputEncoding = THREE.sRGBEncoding;
    R.setSize(W, H, false); R.setPixelRatio(1); R.setClearColor(0x000000, 0);
    S = new THREE.Scene(); C = new THREE.PerspectiveCamera(32, W / H, 0.05, 100);
    S.add(new THREE.HemisphereLight(0xffffff, 0x665040, 0.9));
    const sun = new THREE.DirectionalLight(0xfff1de, 1.05); sun.position.set(2, 4, 3); S.add(sun);
    const peeler=await loadModel('peeler').catch(()=>null);
    // Samma modeller i datorn som på produktionsgolvet.
    for(const d of STATIONS)for(let t=1;t<TIERS.length;t++){
      const preview=new THREE.Group(), info={d,line:{i:-1},sp:[],preview:true};
      if(d.id==='skal'){
        if(t===1&&peeler)preview.add(styleUsedPeeler(prepare(peeler.scene.clone(true))));
        else buildPeelerMachine(preview,info,t===1?2:t);
      }else buildMachineFamily(preview,info,t);
      shot('m:'+d.id+':'+t,preview,.49,1.31);
      if(t===1)IMG['m:'+d.id]=IMG['m:'+d.id+':1'];
    }
    IMG.truck=IMG['m:salj:1'];
    const bulkBelt=bulkBeltPreview({path:[[5,2],[6,2],[7,2]]});
    shot('bulk:belt',bulkBelt.group,.45,1.12);
    [6, 12, 20].forEach((n, i) => shot('pot:' + i, pile(n, 0.18 + i * 0.08)));
    shot('carry:1', basket()); shot('carry:2', (() => { const g = crate(); for (let i = 0; i < 5; i++) potato(g, i, -0.2 + i * 0.1, 0.3, 0); return g; })());
    [1, 2, 3].forEach((i) => shot('pack:' + i, backpack(i - 1)));
    for (const [v, def] of Object.entries(VARIETIES)) shot('sack:' + v, sack(v === 'russet' ? 0x996028 : def.c), 0.22);
    IMG['stor:sack'] = IMG['sack:russet'];
    for (const id of ['thin', 'crinkle']) shot('cut:' + id, cutSample(id), 0.3);
    shot('carton', box(0.65, 0.45, 0.5, card, 0, 0.225, 0));
    shot('stor:pallet', pallet()); shot('stor:shelf', shelf());
    shot('srack:small', spiceRack(2)); shot('srack:rack', spiceRack(4)); shot('annex', annexRoom());
    shot('spice', shaker(0xd94f2b)); shot('oil', oilCan()); shot('filter', filter()); shot('seeds', seeds());
    for (const id of Object.keys(PARTS)) { const g = partMesh(id, M(0xb8bec4, { metalness: 0.7, roughness: 0.35 })); g.rotation.x = -0.4; shot('part:' + id, g, 0.3); }
    shot('surf', (() => { const g = new THREE.Group(); box(0.9, 0.04, 0.55, mat.steel, 0, 0.88, 0, g); for (const a of [-0.4, 0.4]) for (const b of [-0.22, 0.22]) box(0.04, 0.86, 0.04, mat.wood, a, 0.43, b, g); for (let i = 0; i < 6; i++) potato(g, i, -0.3 + (i % 3) * 0.3, 0.96, i < 3 ? -0.1 : 0.12, 0.9); return g; })());
    shot('belt', beltLine()); shot('grid-arm',gridArmPreview(),.51,1.05); shot('grid-belt',gridBeltPreview(),.46,1.04); shot('packer', packer()); shot('line', newLine());
    for (const id of ['in', 'skal', 'skiv', 'fry', 'krydd', 'pase']) {
      shot('starter:'+id,manualStationPreview(id,2),.36,1.03);
      shot('tool:'+id+':0',manualStationPreview(id,3),.36,1.03);
      shot('tool:'+id+':1',manualStationPreview(id,4),.36,1.03);
      IMG['tool:'+id]=IMG['tool:'+id+':0'];
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    shot('field', field()); shot('fexpand', field(6)); shot('planter', tractor('planter')); shot('harvester', (await loadModel('harvest-drone').catch(()=>null))?.scene.clone(true) || tractor('harvester'));
    [0, 1, 2, 3].forEach((lv) => shot('office:' + lv, office(lv)));
    shot('news', paper());
    for(let lv=0;lv<3;lv++){
      const g=new THREE.Group(), map=lv?flooringTexture(lv):PLACE.style==='wood'?planks(256,256,1,7,false):null;
      const tile=box(1.02,.16,.86,M(map?0xffffff:0x888d89,{roughness:.72}),0,.08,0,g);
      const slab=box(1.02,.012,.86,M(map?0xffffff:0x888d89,{map,roughness:.69}),0,.168,0,g);
      shot('floor:'+lv,g,.50);
      map?.dispose(); tile.material.dispose();tile.geometry.dispose();slab.material.dispose();slab.geometry.dispose();
    }
    [0, 1, 2].forEach((s) => shot('prem:' + s, building(s)));
  } catch (e) { console.warn('thumbs', e); }
  if (R) { R.dispose(); R.forceContextLoss(); R = null; }
  ready = true; busy = false;
  if (onDone) onDone();
  scheduleBulkThumbs();
}
