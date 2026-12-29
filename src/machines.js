import { buildPeelerMachine, styleUsedPeeler } from './peeler-machines.js';
import { stationPoint, stationYaw } from './station-space.js';
import { peelProgress } from './potato.js';
import { buildMachineFamily } from './machine-families.js';
// 3D-modeller för maskinerna. Byggs när en maskin köps och ersätter handarbetsbänken.
// s.sp får snurrande delar: [objekt, axel, hastighet].
import * as THREE from 'three';
import { M, mat, box, cyl } from './engine.js';
import { fitStationCol, COL } from './collision.js';
import { productOf } from './products.js';
import { PLACE } from './config.js';
import { drawSign, buildSurf } from './world.js';
import { loadModel, prepare } from './models.js';

function frame(g, m, h) {
  for (const z of [-1.15, 1.15]) {
    box(2.6, 0.15, 0.15, m, 0, h, z, g);
    for (const x of [-1.2, 1.2]) box(0.15, h, 0.15, m, x, h / 2, z, g);
  }
}

const usedPeeler = function (g, s) {
    frame(g, mat.dark, 1.6);
    const dr = new THREE.Group(); dr.position.y = 2.6; g.add(dr);
    cyl(1.05, 1.05, 2.6, mat.steel, 0, 0, 0, dr, 20).rotation.z = Math.PI / 2;
    const rib = M(0x8e959c, { metalness: 0.6 });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; box(2.62, 0.08, 0.12, rib, 0, Math.cos(a) * 1.06, Math.sin(a) * 1.06, dr).rotation.x = -a; }
    for (const x of [-1.32, 1.32]) cyl(1.12, 1.12, 0.1, mat.dark, x, 0, 0, dr, 20).rotation.z = Math.PI / 2;
    s.sp.push([dr, 'x', 4]);
    cyl(0.7, 0.3, 0.8, mat.steel, -1.6, 2.4, 0, g);
    box(0.8, 0.6, 0.8, M(0x2f5f9e), 0, 3.95, 0, g);
  };

// Serviceluckan på framsidan. Bakom luckan sitter maskinens delar; den trasiga lyser rött när luckan är öppen.
// Läget [x, y, z] är i maskinens koordinater, luckan pekar mot spelaren (+z), på skåpbilen mot lådan.
const HATCH = [0.75, 1.1, 1.25];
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
function addHatch(s, mg, at = HATCH) {
  const [x,y,z,scale=1,face=M(0x687275,{metalness:.48,roughness:.44})] = at;
  const h = new THREE.Group(); h.position.set(x,y,z); h.scale.setScalar(scale); mg.add(h);
  box(1.3, 0.9, 0.14, mat.dark, 0, 0, -0.05, h); // fack
  s.parts = {};
  s.d.parts.forEach((id, i) => {
    const pm = partMesh(id, partMat());
    pm.position.set(-0.4 + i * (0.8 / Math.max(1, s.d.parts.length - 1)), 0, 0.06);
    h.add(pm); s.parts[id] = pm;
  });
  const door = new THREE.Group(); door.position.set(-0.65, 0, 0.12); h.add(door); // gångjärn på vänster sida
  box(1.3, 0.9, 0.05, face, 0.65, 0, 0, door);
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
  s.robotPeeler=null; s.familyAct=null;
  if (s.loaderCol) { const i=COL.indexOf(s.loaderCol);if(i>=0)COL.splice(i,1);s.loaderCol=null; }
  if (s.mg) { s.g.remove(s.mg); s.mg = null; }
  s.sp.length = 0; s.band = null; s.oil = null; s.door = null; s.parts = {}; s.mixer = null; s.hatchAct = null;
  const chippedSales=s.k===6&&productOf(s.line.i)==='chips';
  if (t > 0&&!chippedSales) {
    s.mg = new THREE.Group(); s.g.add(s.mg);
    if (s.d.id === 'skal' && t > 1) {
      buildPeelerMachine(s.mg,s,t);
      addHatch(s,s.mg,t === 2 ? [.24,.83,.97] : t === 3 ? [.33,.83,1.14] : [-.62,.83,1.10]);
    } else if (s.d.id === 'skal') {
      usedPeeler(s.mg,s); addHatch(s,s.mg); useMachineModel(s);
    } else {
      if(s.d.id==='salj')s.mg.position.z=-1.52;
      addHatch(s,s.mg,buildMachineFamily(s.mg,s,t));
      if(s.d.id==='salj')dispatchCollider(s,s.mg);
    }
  }
  s.mp.visible = t === 0 || chippedSales;
  if (s.d.id === 'skiv') buildSurf(s); // handbordets hinder ska inte ligga kvar framför maskinens hyllor
  fitStationCol(s);
  if (s.busy && t > 0) { s.busy.g.visible = false; s.frying = false; s.t = 0; }
  drawSign(s);
}

// Det begagnade skalverket behåller originalets animerade Blender-modell.
function useMachineModel(s) {
  const mg = s.mg, file = 'peeler';
  loadModel(file).then((g) => {
    if (s.mg !== mg) return;
    const root = styleUsedPeeler(prepare(g.scene.clone(true)));
    // material som ändras per station (trasig del, olja, smakfärg) klonas så att stationerna inte delar dem
    root.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.material.name || '';
      if (n.startsWith('Part_') || n === 'Oil' || n === 'FlavorColor') {
        o.material = o.material.clone();
        o.material.userData.c0 = o.material.color.getHex();
      }
    });
    for (const c of mg.children) c.visible = false;
    mg.add(root);
    root.traverse(o=>{if(/^Potato[.0-9]*$/.test(o.name))o.visible=false;});
    s.sp.length=0;s.door=null;
    s.parts={};
    for (const id of s.d.parts) {
      const n=root.getObjectByName('Part_'+id);
      if(n)s.parts[id]=n;
    }
    fitStationCol(s); // modellen är inte lika stor som den procedurella maskinen
    s.mixer = new THREE.AnimationMixer(root);
    const clip = (n) => g.animations.find((a) => a.name === n);
    if (clip('Run')) s.mixer.clipAction(clip('Run')).play();
    if (clip('HatchOpen')) {
      s.hatchAct = s.mixer.clipAction(clip('HatchOpen'));
      s.hatchAct.setLoop(THREE.LoopOnce, 1); s.hatchAct.clampWhenFinished = true; s.hatchAct.play(); s.hatchAct.paused = true;
      s.hk = s.open ? 1 : 0;
    }
  }).catch((e) => console.warn(`${file}.glb kunde inte laddas, behåller den procedurella maskinen`, e));
}


// Arbetsvaran är synlig i det gamla skalverket; de övriga maskinerna
// visar en separat modell i rörelse tills varan når den riktiga OUT-brickan.
export function animatePotato(s,progress) {
  if(s.busy?.stage!==0)return;
  const it=s.busy;
  it.g.visible=true;
  it.g.position.set(...stationPoint(s,-.74+1.48*progress,1.89+.065*Math.abs(Math.sin(progress*12)),.12));
  it.g.rotation.set(0,stationYaw(s)+progress*8,0);
  peelProgress(it,progress);
}

function dispatchCollider(s,g){
  let root=s.g;while(root.parent)root=root.parent;
  root.updateMatrixWorld(true);
  const a=new THREE.Box3();
  g.traverse(o=>{
    if(!o.isMesh)return;
    for(let o0=o;o0&&o0!==g;o0=o0.parent)if(!o0.visible)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    a.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
  });
  if(a.isEmpty())return null;
  const b=[a.min.x,a.max.x,a.min.z,a.max.z];b.height=a.max.y;COL.push(b);
  if(g===s.mg)s.loaderCol=b;
  return b;
}

// Chips säljs fortfarande över kassan eller via datorn. Lastmodulen följer
// påsmaskinen utan ett extra köp; den ersätter aldrig kundernas kassa.
export function syncChipDispatch(line,dt){
  const s=line.st[6], t=productOf(line.i)==='chips'?line.st[5].data.tier:0;
  if(line.dispatch?.tier!==t&& (line.dispatch||t)){
    if(line.dispatch?.g){
      s.g.remove(line.dispatch.g);
      const n=COL.indexOf(line.dispatch.col);if(n>=0)COL.splice(n,1);
    }
    line.dispatch=null;
    if(t){
      const g=new THREE.Group();
      g.position.set(Math.min(4.07,PLACE.w/2-s.x-1.84),0,Math.max(-2.04,-PLACE.d/2+1.10-s.z));
      s.g.add(g);
      const view={d:s.d,line,sp:[]};
      buildMachineFamily(g,view,t);
      line.dispatch={g,tier:t,view,col:dispatchCollider(s,g)};
    }
  }
  const station=line.dispatch;
  if(!station)return;
  const fx=line.dispatchFX;
  if(fx?.n&&dt>0){
    fx.t+=dt;
    if(fx.t>=1.42){fx.t%=1.42;fx.n--;}
  }
  station.view.familyAct(fx?.n?fx.t/1.42:0,fx?.n?fx:null);
  if(fx?.n)for(const [part,axis,speed] of station.view.sp)part.rotation[axis]+=dt*speed;
}
