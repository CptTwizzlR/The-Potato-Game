import { hasResearch } from './skills.js';
import { pourResult } from './bagging-techniques.js';
// Påsningen följer stationens arbetsmätare, även när spelaren släpper E mitt i ett moment.
import * as THREE from 'three';
import { M, box, ctex } from './engine.js';
import { bagMat } from './bags.js';
import { BAG_TRAY } from './handstations.js';
import { createSteelTray } from './workbench.js';
import { resetChips } from './chipfx.js';
import { RECIPES } from './config.js';

const BAG = { x: .045, y: .97, z: 1.055, stackX: -.395, stackY: .952, stackZ: .775, h: .296 };
const fillEnd = .67, sealAt = .80;
export const PASE_STEPS = [[.2, 'open a bag'], [fillEnd, 'scoop in the chips'], [sealAt, 'weigh the bag'], [1, 'fold and seal the bag']];
export const paseStep = (p) => PASE_STEPS.findIndex(([e]) => p < e || e === 1);
const steel = M(0xc0c9cc, { roughness: .34, metalness: .67, side: THREE.DoubleSide });
const olive = M(0x485443, { roughness: .49 });
const heat = M(0xe27142, { emissive: 0xbb3b14, emissiveIntensity: .65 });
const lining = M(0xb9c0bd, { roughness: .44, metalness: .31, side: THREE.BackSide });
const stockMat = M(0x829298, { roughness: .63, metalness: .045 });
const soft = (p, a, b) => THREE.MathUtils.smoothstep(p, a, b);
const lerp = THREE.MathUtils.lerp;

function pouch(p) {
  const sheets = [1, -1].map((face) => {
    const geo = new THREE.PlaneGeometry(1, 1, 14, 14);
    const art = new THREE.Mesh(geo, bagMat(RECIPES[0])[face === 1 ? 0 : 1]);
    art.castShadow = true; art.receiveShadow = true;
    const foil = new THREE.Mesh(geo, lining);
    art.rotation.y = foil.rotation.y = face === 1 ? 0 : Math.PI;
    foil.position.z = face * -.001;
    p.add(art, foil);
    return art;
  });
  const seam = box(.204, .013, .010, steel, 0, BAG.h - .006, 0, p);
  seam.visible = false;
  return { sheets, seam };
}

function shapePouch(P, h, width, gape, full) {
  for (const sheet of P.sheets) {
    const geo = sheet.geometry, pts = geo.attributes.position, uv = geo.attributes.uv;
    for (let i=0; i<pts.count; i++) {
      const u = uv.getX(i), v = uv.getY(i), curve = Math.pow(Math.max(0, Math.sin(Math.PI * u)), .7);
      const volume = Math.sin(Math.PI * v) * (.013 + .031 * full);
      const opening = (v ** 5) * .056 * gape;
      pts.setXYZ(i, (u - .5) * width * (1 - .04 * Math.sin(Math.PI * v)),
        v * h - .008 * v ** 7 * curve * gape, curve * (opening + volume));
    }
    pts.needsUpdate = true; geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
}

export function buildBagging(s,p,drawScale) {
  const g = new THREE.Group(); g.name = 'Manual bagging workspace'; p.add(g);
  createSteelTray(g, BAG_TRAY);
  for (let i=0; i<5; i++) {
    box(.231,.006,.160,stockMat,BAG.stackX+Math.sin(i*9)*.009,.923+i*.006,BAG.stackZ,g)
      .rotation.y=Math.sin(i*5)*.064;
  }
  const stockPrint=new THREE.Mesh(new THREE.PlaneGeometry(.222,.151),bagMat(RECIPES[0])[0]);
  stockPrint.position.set(BAG.stackX,.951,BAG.stackZ);
  stockPrint.rotation.x=-Math.PI/2; g.add(stockPrint);
  box(.26,.04,.24,M(0xe8e4da),BAG.x,.94,BAG.z,g);
  box(.22,.008,.20,steel,BAG.x,.964,BAG.z,g);
  const tex=ctex(128,48,()=>{}); drawScale(tex,'0 g');
  const disp=new THREE.Mesh(new THREE.PlaneGeometry(.12,.045),new THREE.MeshBasicMaterial({map:tex}));
  disp.position.set(BAG.x,.942,BAG.z+.138); disp.rotation.x=-.30; g.add(disp);
  const bag = new THREE.Group(); bag.name='Open printed pouch'; g.add(bag); bag.visible=false;
  const P=pouch(bag);
  const scoop=new THREE.Group(); scoop.name='Stainless scoop'; g.add(scoop);
  const cup=new THREE.Mesh(new THREE.SphereGeometry(.072,18,8,0,Math.PI*2,Math.PI*.5,Math.PI*.5),steel);
  cup.scale.set(1.09,.46,1.18); scoop.add(cup);
  box(.016,.017,.127,olive,0,.006,.132,scoop);
  const tongs=new THREE.Group(), lower=new THREE.Group(), upper=new THREE.Group();
  tongs.name='Sealing jaws'; g.add(tongs); tongs.add(lower,upper);
  box(.26,.026,.030,olive,0,0,0,lower);
  box(.26,.023,.030,olive,0,0,0,upper);
  box(.233,.006,.019,heat,0,-.013,0,upper);
  box(.047,.036,.10,olive,.105,0,.056,lower);
  const holder = new THREE.Group(); holder.position.set(.49, .96, .91); p.add(holder);
  box(.19,.012,.17,steel,0,0,0,holder);
  box(.016,.145,.024,olive,-.082,.071,0,holder);
  box(.016,.145,.024,olive,.082,.071,0,holder);
  const nextPouch = new THREE.Group(); holder.add(nextPouch);
  const NP = pouch(nextPouch); shapePouch(NP, .188, .171, .72, 0);
  s.tool={stockPrint,kind:'pase',g,bag,P,scoop,tongs,upper,lower,tex,holder,nextPouch,drawScale,p:-1,it:null,weight:0};
  animateBagging(s,s.tool);
}

// Två skopor: glid in över brickan, lyft, tippa med påsens mynning under skopan och gå tillbaka.
function scoopPose(T, c, max) {
  const at=[BAG_TRAY.x, BAG_TRAY.y+.036, BAG_TRAY.z];
  const over=[BAG.x-.045,BAG.y+max+.12,BAG.z];
  const dip=soft(c,0,.20), raise=soft(c,.22,.52), end=soft(c,.80,1);
  const rest=T.scoopRest;
  T.scoop.position.set(
    lerp(lerp(lerp(rest[0],at[0],dip),over[0],raise),rest[0],end),
    lerp(lerp(lerp(rest[1],at[1],dip),over[1],raise)+Math.sin(Math.PI*raise)*.050,rest[1],end),
    lerp(lerp(lerp(rest[2],at[2],dip),over[2],raise),rest[2],end));
  T.scoop.rotation.set(0, 0, -.18*soft(c,0,.16)+.18*raise-1.10*soft(c,.50,.66)+1.10*end);
}

function transferChips(it,T,fill,max) {
  const slices=it.g.children;
  const mouthX=BAG.x-BAG_TRAY.x, mouthY=BAG.y+max-BAG_TRAY.y, mouthZ=BAG.z-BAG_TRAY.z;
  for (const [i,m] of slices.entries()) {
    if (!m.userData.chip) continue;
    const base=m.userData.base, rot=m.userData.rot;
    const batch=i < 4 ? 0 : 1, c=fill*2-batch, delay=(i%4)*.038;
    const taking=soft(c,.13,.28), dumping=soft(c,.55+delay,.78+delay);
    m.visible=dumping<.999;
    m.position.copy(base); m.rotation.copy(rot);
    if (!m.visible || c<.13) continue;
    const r=(i%4-1.5)*.021;
    const cx=T.scoop.position.x-BAG_TRAY.x+r, cy=T.scoop.position.y-BAG_TRAY.y+.025+(i%2)*.018;
    const cz=T.scoop.position.z-BAG_TRAY.z+Math.sin(i*1.7)*.026;
    m.position.set(lerp(lerp(base.x,cx,taking),mouthX+r*.56,dumping),
      lerp(lerp(base.y,cy,taking),mouthY-.038,dumping)+Math.sin(Math.PI*dumping)*.024,
      lerp(lerp(base.z,cz,taking),mouthZ+Math.sin(i)*.016,dumping));
    m.rotation.set(rot.x+.92*dumping, rot.y+.7*taking, rot.z+.48*taking+1.5*dumping,'YXZ');
  }
}

export function animateBagHolder(s) {
  const T=s.tool;
  T.holder.visible=hasResearch('bag_holder') && !s.data.tier;
  T.nextPouch.visible=!!(s.bagPrimed || s.bagRound?.queued);
}
export function animateBagging(s,T) {
  T.scoopRest ??= [BAG_TRAY.x-.020,.954,1.33];
  const it=s.busy, p=it ? s.prog : 0, round=s.bagRound;
  const spill=round?.phase==='seam' ? round.spill : round?.phase==='fill' ? pourResult(round.travel).spill : 0;
  const liveFill=round?.phase==='seam' ? round.amount : round?.phase==='fill' ? pourResult(round.travel).amount : null;
  if (it===T.it && p===T.p && spill===T.spill && liveFill===T.liveFill && round?.flat===T.flat) return;
  Object.assign(T,{spill,liveFill,flat:round?.flat});
  if (T.it && T.it!==it) {
    resetChips(T.it);
    T.it.g.children.forEach(m=>{ if(m.userData.chip) m.visible=true; });
  }
  if(it && it!==T.it) {
    const mats=bagMat({...it.r, flavor:it.fl??it.r?.flavor??0, variety:it.r?.variety??'russet'});
    for (const [i,m] of T.P.sheets.entries()) m.material=mats[i];
    T.stockPrint.material=mats[0];
  }
  T.it=it; T.p=p;
  const max=BAG.h*(it?.r?.bag==='maxi' ? .85/.74 : 1);
  const open=soft(p,.018,.20), fill=liveFill ?? THREE.MathUtils.clamp((p-.20)/(fillEnd-.20),0,1);
  const shut=soft(p,sealAt,.88), press=soft(p,.87,.94), release=soft(p,.965,1);
  T.bag.visible=!!it && p>.006;
  if(T.bag.visible) {
    T.bag.position.set(lerp(BAG.stackX,BAG.x,open),lerp(BAG.stackY,BAG.y,open)+Math.sin(Math.PI*open)*.082,
      lerp(BAG.stackZ,BAG.z,open));
    T.bag.rotation.x=lerp(-Math.PI/2,0,open)+.04*Math.sin(Math.PI*fill);
    const w=it.r?.bag==='maxi' ? .237 : .207;
    shapePouch(T.P,max,w,open*(1-shut),fill);
    T.P.seam.visible=press>.77 || round?.phase==='seam';
    T.P.seam.rotation.z=round?.phase==='seam' && !round.flat ? -.18 : 0;
    T.P.seam.position.y=max-.006; T.P.seam.scale.x=w/.207;
  }
  const hasFill=it && p>=.20 && p<fillEnd;
  if (hasFill) scoopPose(T,(fill*2)%1,max);
  else { T.scoop.position.set(...T.scoopRest); T.scoop.rotation.z=0; }
  if (it) {
    transferChips(it,T,fill,max);
    if(spill>0){
      const onTray=Math.max(1,Math.round(spill*10)); let shown=0;
      for(const m of it.g.children){
        if(!m.userData.chip || shown>=onTray) continue;
        m.visible=true; m.position.copy(m.userData.base);
        m.position.x += .13 + .028*shown;
        m.position.y=.008; m.position.z-=.12;
        m.rotation.set(Math.PI/2,0,shown*.55); shown++;
      }
    }
  }
  const lift=soft(p,.79,.875);
  T.tongs.position.set(lerp(BAG.x+.047,BAG.x,lift),lerp(.944,BAG.y+max,lift)+release*.035,lerp(1.30,BAG.z,lift));
  T.lower.position.y=-.018*(1-press);
  T.upper.position.y=.018+lift*.044*(1-press)+release*.04;
  const grams=it ? Math.round((it.r?.bag==='maxi' ? 300 : 150)*fill) : 0;
  if(grams!==T.weight) { T.weight=grams; T.drawScale(T.tex,`${grams} g`); }
}
