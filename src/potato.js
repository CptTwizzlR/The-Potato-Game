// Samma tio former i lagret, på bänken och i handen. Snitten ligger längs x.
// Varje skiva har två plana snittytor och exakt samma ytterkontur som råvaran.
import * as THREE from 'three';
import { M } from './engine.js';
import { VARIETIES } from './config.js';
import { pileSlice } from './chipfx.js';

export const POTATO = { length: .17, height: .12, width: .124, cuts: 8 };
const { length, height, width, cuts } = POTATO;
const sides = 20, step = length / cuts;
export const flesh = M(0xf4d584, { roughness: .64, metalness: 0 });
const skin = new Map(), shapes = [];
export const stockShape = n => (n * 7) % 10;
export function skinFor(v = 'russet') {
  if (!skin.has(v)) skin.set(v, M(v === 'russet' ? 0x996028 : VARIETIES[v].c,
    { vertexColors: true, roughness: .87, metalness: 0 }));
  return skin.get(v);
}

function profile(seed) {
  const pos = [], colors = [], uv = [], indices = [];
  for (let j = 0; j <= cuts * 2; j++) {
    const t = j / cuts - 1, r = Math.pow(Math.max(0, 1 - t*t), .45);
    for (let i = 0; i < sides; i++) {
      const a = i * 2 * Math.PI / sides;
      const spot = Math.sin(i*35.71 + j*78.1 + seed*3.1) > .957;
      const radius = r * (1 + .057*Math.sin(3*a+seed+2*t) + .05*Math.sin(5*t+seed) - (spot ? .055 : 0));
      pos.push(t * length / 2, radius * Math.cos(a), radius * Math.sin(a) + .1*t*Math.cos(seed));
      const c = spot ? .33 : .88 + .12 * Math.cos(i * 6.6 + j * 2.5);
      colors.push(c,c,c);
      uv.push((t+1)/2, i/sides);
    }
  }
  // Ett varv per remsa gör att skalet kan tas av med drawRange.
  for (let i = 0; i < sides; i++) for (let j = 0; j < cuts*2; j++) {
    const a = j*sides+i, b = j*sides+(i+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  whole.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  whole.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  whole.setIndex(indices); whole.computeBoundingBox();
  const b = whole.boundingBox, size = b.getSize(new THREE.Vector3());
  whole.translate(0, -b.min.y, -(b.max.z+b.min.z)/2);
  whole.scale(1, height/size.y, width/size.z);
  whole.computeVertexNormals();
  const slices = [];
  for (let k = 0; k < cuts; k++) {
    const g = new THREE.BufferGeometry(), ids = [], coords = [], tex = [];
    const x = length/2 - (k+.5)*step;
    // Egna kantpunkter för ändytorna ger en skarp kant vid knivsnittet.
    for (const row of [0,1,2,0,2]) for (let i=0;i<sides;i++) {
      const p = whole.attributes.position, j = (2*(cuts-1-k)+row)*sides+i;
      coords.push(p.getX(j)-x,p.getY(j)-height/2,p.getZ(j));
      tex.push(p.getY(j)/height,p.getZ(j)/width+.5);
    }
    for (let i=0;i<sides;i++) {
      for (let j=0;j<2;j++) {
        const a = j*sides+i, b = j*sides+(i+1)%sides;
        ids.push(a,b,a+sides,b,b+sides,a+sides);
      }
      if (i && i<sides-1) {
        const a = 3*sides, b = 4*sides;
        if (k < cuts-1) ids.push(a,a+i+1,a+i);
        if (k > 0) ids.push(b,b+i,b+i+1);
      }
    }
    g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));
    g.setIndex(ids); g.computeVertexNormals();
    // Kopiera den hela potatisens normaler där skivorna möts så att
    // snitten blir synliga först när kniven delar potatisen.
    const norm=whole.attributes.normal;
    for (let i=0;i<3*sides;i++) {
      const j=2*(cuts-1-k)*sides+i;
      g.attributes.normal.setXYZ(i,norm.getX(j),norm.getY(j),norm.getZ(j));
    }
    g.computeBoundingBox();
    slices.push({geo:g, x, bottom:g.boundingBox.min.y+height/2});
  }
  // Stödpunkt för resten när de bredaste mittskivorna försvunnit.
  for(let i=cuts-2;i>=0;i--) slices[i].bottom=Math.min(slices[i].bottom,slices[i+1].bottom);
  return {whole, slices};
}
export const potato = id => shapes[id] ??= profile(id);
export function peelProgress(it, progress) {
  if (it.stage !== 0 || !it.g.children.length) return;
  const m = it.g.children[0];
  if (!m.userData.cuticle) {
    // Alla former delar attribut med sitt original. Intervallen återanvänds per skalsteg.
    m.userData.cuticle = true;
    m.add(new THREE.Mesh(m.geometry,flesh));
  }
  const ref = potato(it.shape).whole, level = Math.floor(progress*sides);
  const ranges = potato(it.shape).peeling ??= [];
  if (!ranges[level]) {
    const surface = () => {
      const g = new THREE.BufferGeometry();
      g.setIndex(ref.index);
      for (const [k,v] of Object.entries(ref.attributes)) g.setAttribute(k,v);
      return g;
    };
    ranges[level]=[surface(),surface()];
  }
  [m.geometry,m.children[0].geometry] = ranges[level];
  const count = m.geometry.index.count, end = Math.floor(progress*sides)*count/sides;
  m.geometry.setDrawRange(end,count-end);
  m.children[0].geometry.setDrawRange(0,end);
}

// Vänd de avskurna bitarna och lägg dem i samma ordning på brickan.
// Den sista ändbiten landar med sin plana sida nedåt.
export function stackPose(k) {
  return { x: .008*Math.sin(k*2), y:(k+.5)*step, z:.007*Math.cos(k*2.7),
    angle: k === cuts-1 ? -Math.PI/2 : Math.PI/2 };
}
export function addSlices(it, material, fried) {
  const all = potato(it.shape).slices, trimmed = Math.min(all.length - 1, it.trimmed || 0);
  const left = Math.floor(trimmed / 2);
  all.slice(left, all.length - (trimmed - left)).forEach(({geo}, k) => {
    const m = new THREE.Mesh(geo, material), p = stackPose(k);
    m.rotation.z = p.angle; m.position.set(p.x,p.y,p.z);
    if (fried) pileSlice(m, k, it.shape, p);
    m.castShadow = true; m.receiveShadow = true;
    m.userData.base = m.position.clone(); m.userData.rot = m.rotation.clone();
    it.g.add(m);
  });
}

// Rendera direkt från arbetsprogressionen. Inga extra varor, klockor eller sparfält.
export function cutProgress(it, progress, dest, knife, press=false) {
  if (it.stage !== 1) return;
  if (it.g.children.length !== cuts) {
    it.g.clear();
    addSlices(it, flesh, false);
  }
  const parts = potato(it.shape).slices;
  const phase = THREE.MathUtils.clamp(progress,0,1) * (cuts + .8);
  const rest = Math.max(0, Math.min(cuts-1,phase-.5));
  const i = Math.floor(rest), settle = Math.min(1,(rest-i)*3);
  const floor = press ? 0 : THREE.MathUtils.lerp(parts[i].bottom,parts[Math.min(cuts-1,i+1)].bottom,settle);
  const blade = Math.min(cuts-2, Math.floor(phase));
  const down = Math.min(1, Math.max(0, phase-blade));
  if (knife) {
    knife.position.x = parts[blade].x - step/2;
    knife.position.y = height*.59 * (1 + Math.cos(2*Math.PI*down));
  }
  it.g.children.forEach((m,k) => {
    const u = THREE.MathUtils.clamp((phase - k - .5)/1.25, 0, 1);
    // I pressen går biten rakt igenom spalten innan den vänder och landar.
    const slide=press ? Math.max(0,(u-.43)/.57) : u;
    const t=slide*slide*(3-2*slide), p = stackPose(k);
    const start = height/2-(u ? Math.min(floor,parts[k].bottom) : floor);
    m.position.set(parts[k].x + (dest.x+p.x-parts[k].x)*t,
      press ? height/2+(dest.y+p.y-height/2)*u
        : start + (dest.y+p.y-start)*t + (dest.y<0 ? .14 : .065)*Math.sin(u*Math.PI),
      (dest.z+p.z)*t);
    m.rotation.z = p.angle*t;
  });
}

// Tre små skalrester använder potatisens egen yta. Gul kant visar den valda biten.
const patchTint = M(0xd38c37, { roughness: .8, emissive: 0x7d3908, emissiveIntensity: .28 });
const patchSets = new Map();
function makePeelPatches(id) {
  const ref = potato(id).whole, pos = ref.attributes.position;
  return [[2,5,1,5],[7,10,1,4],[12,15,1,5]].map(([r0,r1,a0,a1]) => {
    const g = new THREE.BufferGeometry(), v = [], c = [];
    for (let a=a0; a<a1; a++) for (let r=r0; r<r1; r++) {
      const i = r*sides + a, j = i + sides;
      for (const k of [i,i+1,j,j+1,j,i+1]) {
        v.push(pos.getX(k)*1.012, (pos.getY(k)-height/2)*1.025 + height/2, pos.getZ(k)*1.025);
        c.push(1,1,1);
      }
    }
    g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals();
    return g;
  });
}
export function peelRemainder(it, mask, target) {
  let geos = patchSets.get(it.shape);
  if (!geos) { geos = makePeelPatches(it.shape); patchSets.set(it.shape,geos); }
  let patches = it.g.getObjectByName('peelRemainder');
  if (!patches) {
    patches = new THREE.Group(); patches.name = 'peelRemainder';
    for (const g of geos) { const m = new THREE.Mesh(g, skinFor(it.r?.variety)); m.receiveShadow = true; patches.add(m); }
    it.g.add(patches);
  }
  patches.children.forEach((m, i) => {
    m.visible = !!(mask & 1 << i); m.material = target === i ? patchTint : skinFor(it.r?.variety);
  });
}
