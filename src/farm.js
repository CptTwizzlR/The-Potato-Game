import {moisture,stress,droneJobValid} from './farming-rules.js';
import {makeHarvestDrone,animateHarvestDrone} from './farm-drone.js';
// Potatisfältet utanför ytterdörren (Next 8): gräsyta, staket, rutor med plantor och maskiner.
// Bara utseende och mål för spelaren. Spelstatus (G.field) ändras i logic.js.
import * as THREE from 'three';
import { scene, M, mat, box, cyl, mesh } from './engine.js';
import { COL, addCollider } from './collision.js';
import { G, session } from './state.js';
import { FARM, FARM_SITE, PLACE } from './config.js';
import { DOOR } from './world.js';
import { YARD, buildYard } from './yard.js';

export const plots = []; // körtidsobjekt per ruta: { plot: true, i, sx, sz, g, sprouts }
export const FIELD = { built: false, x0: 0, x1: 0, z1: 0, baseX0: 0, fence: null, fenceCols: [], grass: null, shelter: null, planter: null, harvester: null };
const soil = M(0x3a2414, { roughness: 1 }), drySoil=M(0x765232,{roughness:1}),wetSoil=M(0x201c15,{roughness:1}),stressedLeaf=M(0x837038,{roughness:1}), leaf = M(0x4f9a3a, { roughness: 0.9 }), ripe = M(0x9aa83a, { roughness: 0.9 });
const step = FARM.plot + FARM.gap;

export const plotPos = (i) => ({ x: (YARD ? YARD.field.x0+6.5 : DOOR.x-1) + (i % 3) * step, z: (YARD ? YARD.field.z0+2.5 : DOOR.z+3) + Math.floor(i / 3) * step });
const nearField=()=>YARD?.field.z0 ?? DOOR.z;

const grass = M(0x3f6a28, { roughness: 1 });
function grassPatch(x0, x1, z0, z1, name) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), grass);
  g.name = name;
  g.rotation.x = -Math.PI / 2; g.position.set((x0 + x1) / 2, 0.005, (z0 + z1) / 2);
  g.receiveShadow = true; scene.add(g);
  return g;
}

function buildFence(hasLand) {
  if (FIELD.fence) {
    scene.remove(FIELD.fence); FIELD.fence.traverse((o) => o.geometry?.dispose());
    for (const c of FIELD.fenceCols) { const i = COL.indexOf(c); if (i >= 0) COL.splice(i, 1); }
  }
  const { baseX0, x0, x1, z1 } = FIELD, z0 = nearField();
  const g = new THREE.Group(); g.name = 'Farm fence'; scene.add(g); FIELD.fence = g;
  const wood = mat.wood;
  const post = (x, z) => box(0.1, 1, 0.1, wood, x, 0.5, z, g);
  const xRail = (lo, hi, z) => { for (const y of [0.45, 0.8]) box(hi - lo, 0.08, 0.06, wood, (lo + hi) / 2, y, z, g); };
  for (let x = x0; x <= x1; x += 2) post(x, z1);
  for (let z = z0 + 1; z < z1; z += 2) { post(x0, z); post(x1, z); }
  xRail(x0, x1, z1);
  for (const x of [x0, x1]) for (const y of [0.45, 0.8]) {
    box(0.06, 0.08, z1 - z0, wood, x, y, (z0 + z1) / 2, g);
  }
  const bounds = [[x0 - 1, x0, z0, z1 + 1], [x1, x1 + 1, z0, z1 + 1], [x0 - 1, x1 + 1, z1, z1 + 1]];
  if(YARD){
    const gate=[x1-3.1,x1-.8];
    for(const [a,b] of [[x0,gate[0]],[gate[1],x1]]){
      if(b<=a)continue;
      xRail(a,b,z0);for(let x=a;x<b;x+=2)post(x,z0);post(b,z0);
      bounds.push([a,b,z0-.08,z0+.08]);
    }
  } else if (hasLand) {
    // Tomtens nya kant sluter mot den befintliga fabriksfasaden, inte kundernas gång.
    for (let x = x0; x <= baseX0; x += 2) post(x, z0);
    xRail(x0, baseX0, z0);
    bounds.push([x0 - 1, baseX0, z0 - 1, z0]);
  }
  for(const b of bounds)b.height=1.1;
  COL.push(...bounds); FIELD.fenceCols = bounds;
}

function buildFieldShed() {
  const w = FARM_SITE.shedW, d = FARM_SITE.shedD;
  const x = FIELD.x0 + 2.85, z = nearField() + 2.3;
  const g = new THREE.Group(); g.name = 'Field shed'; g.position.set(x, 0, z); scene.add(g); FIELD.shelter = g;
  const cladding = M(0x745033, { roughness: 0.94 }), trim = M(0x3d2c20, { roughness: 0.9 });
  const roof = M(0x4c4940, { roughness: 0.9 }), eaves = 2.85, rise = 0.62, opening = 2.18;
  box(w, 0.07, d, trim, 0, 0.036, 0, g);
  box(w, eaves, 0.10, cladding, 0, eaves / 2, -d / 2, g);
  for (const side of [-1, 1]) {
    const edge = (w - opening) / 2;
    box(0.10, eaves, d, cladding, side * w / 2, eaves / 2, 0, g);
    box(edge, eaves, 0.10, cladding, side * (w + opening) / 4, eaves / 2, d / 2, g);
    const run = w / 2 + 0.16, slope = rise / (w / 2);
    const panel = box(Math.hypot(run, run * slope), 0.085, d + 0.35, roof,
      side * run / 2, eaves + rise - run * slope / 2, 0, g);
    panel.rotation.z = -side * Math.atan(slope);
    for (const f of [-1, 1]) box(0.12, eaves, 0.14, trim, side * (w / 2 - 0.08), eaves / 2, f * d / 2, g);
    box(0.11, eaves, 0.15, trim, side * opening / 2, eaves / 2, d / 2, g);
    addCollider(x + side * w / 2 - 0.055, x + side * w / 2 + 0.055, z - d / 2, z + d / 2);
  }
  box(opening + 0.2, 0.15, 0.14, trim, 0, eaves - 0.075, d / 2, g);
  const gable = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]);
  const end = cladding.clone(); end.side = THREE.DoubleSide;
  for (const side of [-1, 1]) mesh(new THREE.ShapeGeometry(gable), end, 0, eaves, side * d / 2, g);
  addCollider(x - w / 2, x + w / 2, z - d / 2 - 0.065, z - d / 2 + 0.065);
  addCollider(x - w / 2, x - opening / 2 + 0.055, z + d / 2 - 0.075, z + d / 2 + 0.075);
  addCollider(x + opening / 2 - 0.055, x + w / 2, z + d / 2 - 0.075, z + d / 2 + 0.075);
}

// Bygg fältet om det är köpt. Kan anropas igen när fältet byggs ut.
export function buildFarm() {
  buildYard();
  if (!G.field) return;
  if (!FIELD.built) {
    FIELD.built = true;
    if(!YARD){scene.background = new THREE.Color(0x9cc4e4);scene.fog.color.set(0x9cc4e4);}
    const {x0,x1,z1}=YARD?.field ?? {x0:DOOR.x-5,x1:DOOR.x+11,z1:DOOR.z+15};
    Object.assign(FIELD, { baseX0: x0, x0, x1, z1 });
    grassPatch(x0, x1, nearField(), z1, 'Potato field grass');
    // dörren öppnas
    const i = COL.indexOf(DOOR.col); if (i >= 0) COL.splice(i, 1);
    if (DOOR.mesh) DOOR.mesh.rotation.y = Math.PI / 2;
    if (PLACE.shopDivider && !YARD) addCollider(DOOR.x - 1.16, DOOR.x - 0.97, DOOR.z - 2, DOOR.z);
  }
  const hasLand = !!(PLACE.shopDivider && G.field.land);
  if (hasLand && !FIELD.grass) {
    FIELD.x0 = FIELD.baseX0 - FARM_SITE.width;
    FIELD.grass = grassPatch(FIELD.x0, FIELD.baseX0, nearField(), FIELD.z1, 'Grass extension');
    buildFence(true);
  }
  if (!FIELD.fence) buildFence(false);
  if (hasLand && G.field.shelter && !FIELD.shelter) buildFieldShed();
  while (plots.length < G.field.plots.length) {
    const i = plots.length, { x, z } = plotPos(i);
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const bed=box(FARM.plot,0.12,FARM.plot,soil,0,.06,0,g);
    for (let r = 0; r < 3; r++) box(FARM.plot - 0.2, 0.08, 0.22, soil, 0, 0.15, -0.6 + r * 0.6, g); // fåror
    const sprouts = new THREE.Group(); g.add(sprouts);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const p = new THREE.Group(); p.position.set(-0.6 + c * 0.6, 0.18, -0.6 + r * 0.6); sprouts.add(p);
      cyl(0.02, 0.03, 0.3, leaf, 0, 0.15, 0, p);
      mesh(new THREE.SphereGeometry(0.16, 8, 6), leaf, 0, 0.32, 0, p).scale.set(1, 0.6, 1);
    }
    plots.push({ plot: true, i, sx: x, sz: z, g, sprouts,bed });
  }
  if (G.field.planter && !FIELD.planter) {
    FIELD.planter = new THREE.Group(); FIELD.planter.position.set(FIELD.baseX0 + 1.4, 0, nearField() + 4); scene.add(FIELD.planter);
    if (PLACE.shopDivider) addCollider(FIELD.baseX0 + 0.72, FIELD.baseX0 + 2.08, nearField() + 3.2, nearField() + 4.8);
    box(1.2, 0.6, 1.6, M(0x3f8a3a), 0, 0.6, 0, FIELD.planter); box(1.3, 0.5, 0.5, M(0x8a5a32), 0, 1.1, -0.5, FIELD.planter);
    for (const sx of [-0.6, 0.6]) for (const sz of [-0.55, 0.55]) cyl(0.25, 0.25, 0.15, mat.dark, sx, 0.25, sz, FIELD.planter).rotation.z = Math.PI / 2;
  }
  if (G.field.harvester && !FIELD.harvester) {
    // Mottagarlåda och flygande HD-01 ersätter den gamla skördemaskinen utan att ändra sparnyckeln.
    const x=FIELD.baseX0+1.4,z=nearField()+7;
    const crate=new THREE.Group();crate.name='Harvest Drone receiving crate';crate.position.set(x,0,z);scene.add(crate);FIELD.harvester=crate;
    box(.94,.10,.78,mat.wood,0,.07,0,crate);
    for(const side of [-1,1]){
      box(.94,.33,.06,mat.wood,0,.26,side*.36,crate);
      box(.06,.33,.78,mat.wood,side*.44,.26,0,crate);
      for(const end of [-1,1])box(.095,.46,.095,mat.dark,side*.43,.24,end*.34,crate);
    }
    box(.64,.10,.48,M(0x3c2a18),0,.15,0,crate);
    if(PLACE.shopDivider)addCollider(x-.50,x+.50,z-.42,z+.42);
    FIELD.harvesterBot=makeHarvestDrone();scene.add(FIELD.harvesterBot);
  }
  if(FIELD.irrigation&&FIELD.irrigation.userData.count!==G.field.plots.length){
    scene.remove(FIELD.irrigation);FIELD.irrigation.traverse(o=>o.geometry?.dispose());FIELD.irrigation=null;
  }
  if(G.field.irrigation&&!FIELD.irrigation){
    const g=new THREE.Group();g.name='Field irrigation';scene.add(g);FIELD.irrigation=g;g.userData.count=G.field.plots.length;
    const pipe=M(0x386075),joint=M(0x8caeb2);
    const start=plotPos(0),last=plotPos(G.field.plots.length-1);
    box(.08,.08,last.z-start.z+2.2,pipe,start.x-1.08,.12,(start.z+last.z)*.5,g);
    for(let i=0;i<G.field.plots.length;i++){
      const p=plotPos(i);
      if(i%3===0)box(FARM.plot*3+FARM.gap*2,.07,.07,pipe,p.x+2.35,.13,p.z-1.06,g);
      cyl(.06,.08,.28,joint,p.x,.16,p.z-1.06,g);
    }
  }
  for(const [id,color,offset] of [['plantTool',0xc3ac77,0],['waterTool',0x448ca9,.6],['harvestTool',0xb7b8b2,1.2]]){
    if(!G.field[id]||FIELD[id])continue;
    const g=new THREE.Group();g.name=id;scene.add(g);FIELD[id]=g;
    g.position.set(FIELD.baseX0+2.7+offset,0,nearField()+1.55);
    if(id==='waterTool'){
      cyl(.22,.25,.34,M(color),0,.19,0,g);const sp=box(.08,.08,.35,M(color),0,.25,.3,g);sp.rotation.x=-.25;
      box(.26,.06,.22,mat.dark,0,.42,0,g);
    }else{
      const handle=cyl(.035,.035,.92,mat.wood,0,.52,0,g);handle.rotation.z=.12;
      box(.26,.045,.18,M(color),0,.08,0,g);
      for(let j=0;j<3;j++)box(.035,.035,.22,M(color),-.09+j*.09,.065,.16,g);
    }
  }
  for(const [id,c] of [['planter',0x54a869]]){
    const key=id+'Bot';
    if(!G.field[id]||FIELD[key])continue;
    const bot=new THREE.Group();bot.name='Farm '+id+' robot';scene.add(bot);FIELD[key]=bot;bot.visible=false;
    const body=M(c), steel=M(0x9ca8a3);
    box(.85,.30,.8,body,0,.34,0,bot);
    for(const x of [-.42,.42])box(.13,.21,.76,mat.dark,x,.16,0,bot);
    cyl(.19,.27,.15,steel,0,.55,0,bot);
    const arm=new THREE.Group();arm.position.set(0,.62,0);bot.add(arm);bot.userData.arm=arm;
    box(.11,.55,.13,steel,0,.22,0,arm);
    box(.11,.12,.43,body,0,.43,.16,arm);
    box(.25,.09,.16,mat.dark,0,.43,.43,arm);
  }

}

// Plantornas storlek följer hur långt de har vuxit.
export function updateFarmVisuals(growth) {
  if (!G.field) return;
  for (const p of plots) {
    const d = G.field.plots[p.i];
    const k = d && d.v ? growth(d) : 0;
    p.sprouts.visible = !!(d && d.v);
    const sc = 0.2 + Math.min(1, k) * 0.9;
    p.sprouts.scale.set(sc, sc, sc);
    p.bed.material=d&&d.v?(moisture(d)<.24?drySoil:moisture(d)>.91?wetSoil:soil):soil;
    for (const c of p.sprouts.children) c.children[1].material = k>=1?ripe:stress(d)>.3?stressedLeaf:leaf;
  }
  for(const id of ['planter']){
    const b=FIELD[id+'Bot'];if(!b)continue;
    const n=G.field[id+'At'],until=G.field[id+'Until'];b.visible=Number.isInteger(n)&&until>G.time&&!!plots[n];
    if(b.visible){const p=plots[n],u=1-(until-G.time)/3;b.position.set(p.sx+.55,0,p.sz-1.05+Math.max(0,Math.min(1,u))*1.6);b.userData.arm.rotation.x=.45+Math.sin(G.time*9)*.3;}
  }
  const bot=FIELD.harvesterBot;
  if(bot&&FIELD.harvester){
    const job=droneJobValid(G.field,G.field.droneJob)?G.field.droneJob:null;
    const p=job&&plots[job.plot],home=FIELD.harvester.position;
    // Gästens bild följer värdens tid mellan snapshots; inget skördebeslut görs lokalt.
    const now=performance.now();
    if(bot.userData.lastGameTime!==G.time){bot.userData.lastGameTime=G.time;bot.userData.lastSnapshotAt=now;}
    const time=G.time+(session.coopRole==='guest'?Math.min(.33,(now-(bot.userData.lastSnapshotAt||now))/1000):0);
    animateHarvestDrone(bot,home,p?{x:p.sx,z:p.sz}:null,job,time);
  }
}

export const insideField = () => G.field && FIELD.built;
export const outdoorBounds = () => (G.field && FIELD.built ? { x0: FIELD.x0, x1: FIELD.x1, z1: FIELD.z1 } : null);
export { PLACE };
