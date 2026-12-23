import { stationPoint, stationYaw } from './station-space.js';
// Varorna på bandet: potatis (0), skalad (1), skivor (2), friterat (3), kryddat (4), påse (5).
import * as THREE from 'three';
import { BENCH_POS, toolSlot } from './benchfx.js';
import { M, clamp, ctex } from './engine.js';
import { BELT_Y, FRY_IDEAL, FRY_ZONE } from './config.js';
import { bagMesh } from './bags.js';
import { RECIPES } from './config.js';
import { potato, skinFor, flesh, addSlices } from './potato.js';
import { productMesh } from './productfx.js';
import { G, session } from './state.js';
import { peelerBoard, peelerInputSlot } from './peelerfx.js';
import { aimedSeasoning, seasonSlot } from './seasonfx.js';
import { preciseFryer, fryBasketSpot } from './fryerfx.js';

// Kryddkornens färg per smak (inte påsfärgen). Salt syns som ljusa korn.
const SPICE_C = ['#fffdf5', '#5f9a3e', '#c0391b', '#4c7a2a', '#7a2f10', '#f4f6ea', '#5fae1e', '#2b2b2b', null]; // null = osaltat, inga korn
function seasonMat(it) {
  if (SPICE_C[it.fl] === null) return; // osaltade chips: inga kryddkorn
  // Kartan färgas och materialet blir vitt. Behåll färgen före det för co-op.
  if (session.coopRole) it.coopFryColor = it.mat.color.toArray();
  const base = '#' + it.mat.color.clone().convertLinearToSRGB().getHexString(), sc = SPICE_C[it.fl] || '#c0391b';
  let seed = 0x309412 ^ (+it.fl || 0);
  // Samma låga upplösning, smak och kornplacering i båda webbläsarna.
  const random = session.coopRole ? () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) : Math.random;
  it.mat.map = ctex(64, 64, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 5 ? sc : 'rgba(255,255,255,.7)'; const r = 0.6 + random() * 1.4; c.beginPath(); c.arc(random() * w, random() * h, r, 0, 7); c.fill(); }
  });
  it.mat.color.set(0xffffff); it.mat.needsUpdate = true;
}
export const C_PALE = new THREE.Color(0xf0dc98);
export const C_GOLD = new THREE.Color(0xe2a646);
const C_BURNT = new THREE.Color(0x4a2810);

// ideal = sekunder för perfekt fritering (längre för kettle-chips)
export function fryColor(t, ideal = FRY_IDEAL) {
  return t <= ideal
    ? C_PALE.clone().lerp(C_GOLD, clamp(t / ideal, 0, 1))
    : C_GOLD.clone().lerp(C_BURNT, clamp((t - ideal) / 3.5, 0, 1));
}
// I det gröna fältet (FRY_ZONE) blir chipsen bäst, närmast mitten allra bäst. Utanför sjunker kvaliteten.
// zone = gröna fältets halva bredd i sekunder, krymper med gammal olja (fryZone i logic.js)
export function fryQuality(t, ideal = FRY_IDEAL, zone = FRY_ZONE) {
  const d = Math.abs(t - ideal);
  return d <= zone ? 1 + 0.04 * (1 - d / zone) : clamp(1 - (d - zone) / 2.5, 0.1, 1);
}
const dirtGeo=new THREE.SphereGeometry(1,6,4);
const dirtMat=M(0x513018,{roughness:.98}), looseMat=M(0x705038,{roughness:1}), damageMat=M(0x47452f,{roughness:1});
function addSoil(it,m){
  const w=it.wash;
  const pos=m.geometry.attributes.position, norm=m.geometry.attributes.normal;
  const flecks=(count,weight,material,base,under=false)=>{
    for(let i=0;i<Math.ceil(count*weight);i++){
      const n=(base+i*73+(it.shape||0)*17)%pos.count;
      if(under&&pos.getY(n)>.065)continue;
      const patch=new THREE.Mesh(dirtGeo,material), r=(.008+(i%3)*.002)*(base===57?.57:1);
      patch.position.set(pos.getX(n),pos.getY(n),pos.getZ(n));
      const normal=new THREE.Vector3(norm.getX(n),norm.getY(n),norm.getZ(n)).normalize();
      patch.position.addScaledVector(normal,.002);patch.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
      patch.scale.set(r,r*.72,r*.26);it.g.add(patch);
    }
  };
  if(w){flecks(9,w.clumps,dirtMat,47);flecks(19,w.loose,looseMat,57);flecks(22,w.underside,dirtMat,220,true);}
  if(it.bad)flecks(2,1,damageMat,260);
}
export function setStage(it, st) {
  it.stage = st;
  const g = it.g;
  g.clear();
  if (st >= 2 && it.r?.product) { productMesh(it, st); return; }
  it.shape ??= 0;
  if (st < 2) {
    const m = new THREE.Mesh(potato(it.shape).whole, st ? flesh : skinFor(it.r?.variety));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    if(st===0)addSoil(it,m);
  } else if (st < 5) {
    // Samma snittytor genom fritering och kryddning.
    if (!it.mat) { it.mat = M(st>=3 ? 0xe2a646 : 0xf0dca0, { roughness: 0.32, metalness: 0.02 }); it.mat.color.convertSRGBToLinear(); }
    if (st >= 3) { it.mat.roughness = 0.5; it.mat.emissive.setHex(0x140a01); } // friterat: varmare och lite glöd så att det ser gyllene ut
    if (st === 4 && !it.mat.map) seasonMat(it);
    addSlices(it, it.mat, st >= 3);
  } else {
    // Otto: unik påse per recept, smaken på påsen följer det som faktiskt kryddats (it.fl)
    const m = bagMesh({ ...(it.r || RECIPES[0]), flavor: it.fl ?? (it.r ? it.r.flavor : 0) });
    m.position.y = 0.2 * m.scale.y;
    g.add(m);
  }

}

export function placeOnBelt(it, line) {
  it.g.visible = true;
  it.g.rotation.set(0, 0, 0);
  it.g.position.set(it.x, BELT_Y + .061, line.z);
}

// i = plats i ordningen när flera varor ligger på bänken (Next 21: handverktyg tar flera åt gången)
// Var vara nummer i ligger på bänken, [x, y, z]. Används också för den gula placeringsringen.
export function benchSpot(s, i = 0) {
  if (preciseFryer(s)) return fryBasketSpot(s, i);
  if (s.d.id === 'skal' && !s.data.tier && !G.lines[s.line.i].belt) return s.data.tool ? peelerInputSlot(s, i) : peelerBoard(s);
  const b = BENCH_POS[s.d.id] || [0, 0.92];
  if (aimedSeasoning(s)) return seasonSlot(s, i);
  const ts = s.data.tool && !s.data.tier && !s.bagRound ? toolSlot(s.d.id, i, s.data.tool.lv) : null;
  return ts ? stationPoint(s, ...ts) : stationPoint(s, b[0] + i * 0.16, b[1], s.d.id === 'fry' ? 1.0 : 1.05);
}
export function placeOnBench(it, s, i = 0) {
  const p = benchSpot(s, i);
  it.g.visible = true;
  it.g.rotation.set(0, stationYaw(s), 0);
  it.g.position.set(p[0], p[1], p[2]);
}
