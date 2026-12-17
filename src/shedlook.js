// Skjulets träpalett. En delad textur och vanliga material, inga extra ljus eller skuggkartor.
import * as THREE from 'three';
import { ctex, M } from './engine.js';

const palette = {
  Floor0: 0xb48960, Floor1: 0xa27854, Floor2: 0xbd966c,
  Plank0: 0xad825c, Plank1: 0xb68b63, Plank2: 0xa07856, Plank3: 0xbc956d, Plank4: 0xaa805b,
  Beam: 0x7f5739, DoorWood: 0x825c42, DoorFrame: 0x69472f,
  DeskWood: 0xa87a51, DeskWoodDark: 0x80563c, PropWood: 0x9b704d, CrateWood: 0xa37e59,
};
let grain;
function woodGrain() {
  if (grain) return grain;
  grain = ctex(512, 256, (c, w, h) => {
    let seed = 89173;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    c.fillStyle = '#ede9e2'; c.fillRect(0, 0, w, h);
    // Längsgående fibrer och ett par nedtonade kvistar. Texturen repeteras utan synliga kanter.
    for (let i = 0; i < 245; i++) {
      const x = random() * w, y = random() * h, len = 17 + random() * 135, bend = (random() - .5) * 5;
      c.strokeStyle = random() < .38 ? 'rgba(255,255,255,.32)' : 'rgba(90,63,42,.14)';
      c.lineWidth = .55 + random() * 1.65;
      for (const ox of [-w, 0]) for (const oy of [-h, 0, h]) {
        c.beginPath(); c.moveTo(x + ox, y + oy);
        c.bezierCurveTo(x + len * .3 + ox, y + bend + oy, x + len * .72 + ox, y - bend + oy, x + len + ox, y + oy);
        c.stroke();
      }
    }
    for (const [x, y, a] of [[115, 78, -.04], [361, 196, .05]]) {
      c.lineWidth = 1.25;
      for (let i = 1; i < 5; i++) {
        c.strokeStyle = `rgba(97,69,46,${.23 - i * .034})`;
        c.beginPath(); c.ellipse(x, y, 4 + i * 6, 1 + i * 1.12, a, 0, Math.PI * 2); c.stroke();
      }
    }
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  return grain;
}

function applyGrain(mesh, direction) {
  // Blender-skjulet saknar UV-koordinater. Projicera fibrerna längs brädorna utan att ändra formen.
  const g = mesh.geometry.clone(), p = g.attributes.position, n = g.attributes.normal;
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  const v = new THREE.Vector3(), face = new THREE.Vector3(), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
    face.fromBufferAttribute(n, i).applyMatrix3(normalMatrix);
    const across = Math.abs(face.x) > Math.abs(face.z) ? v.z : v.x;
    const horizontal = Math.abs(face.y) > Math.max(Math.abs(face.x), Math.abs(face.z));
    uv[i * 2] = (horizontal ? v.x : direction === 'vertical' ? v.y : across) / 2.85;
    uv[i * 2 + 1] = (horizontal ? v.z : direction === 'vertical' ? across : v.y) / .56;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  mesh.geometry = g;
}

export function finishShedWood(root) {
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const m = o.material, color = palette[m.name];
    if (!color || !o.geometry.attributes.normal) return;
    m.color.setHex(color);
    m.map = woodGrain(); m.roughness = .92; m.metalness = 0; m.needsUpdate = true;
    const vertical = /^(Plank|Door)/.test(m.name);
    applyGrain(o, vertical ? 'vertical' : 'horizontal');
  });
}

let board, legs;
export function shedBenchWood(surface) {
  if (!board) {
    board = M(0xba8d62, { map: woodGrain(), roughness: .88, metalness: 0 });
    legs = M(0x9e734f, { map: woodGrain(), roughness: .94, metalness: 0 });
  }
  return surface ? board : legs;
}
