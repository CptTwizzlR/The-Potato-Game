// Poserna är bara grafik. Samma skivor, material och sparade form används hela vägen.
import { MathUtils, Vector3 } from 'three';

const TAU = Math.PI * 2, sample = new Vector3();
const noise = (n) => Math.sin(n * 7.719 + 2.81);
export function pileSlice(mesh, k, shape, raw) {
  // Två förskjutna, flacka lager. Formen ger variation utan att behöva sparas separat.
  const key = (shape + 1) * 11 + k * 2.33, layer = k >> 2;
  const a = k * 2.39996 + shape * .47;
  const r = .024 + (k % 4) * .004 + .008 * (noise(key + 3) + 1) / 2;
  mesh.scale.x = .55;
  mesh.rotation.set(noise(key) * .23, a, raw.angle + noise(key + 1) * .27, 'YXZ');
  // Lyft den vinklade skivan precis över sin stödyta i högen.
  const p = mesh.geometry.attributes.position;
  let bottom = 0;
  for (let i = 0; i < p.count; i++) {
    sample.fromBufferAttribute(p, i).multiply(mesh.scale).applyQuaternion(mesh.quaternion);
    bottom = Math.min(bottom, sample.y);
  }
  mesh.position.set(Math.cos(a) * r * 1.12, -bottom + .006 + layer * .022 + (k % 4) * .006,
    Math.sin(a) * r * .8);
  mesh.userData.chip = { rawX: raw.x, rawY: raw.y * .55, rawZ: raw.z, rawAngle: raw.angle, a, k };
}

export function resetChips(it) {
  for (const m of it.g.children) if (m.userData.chip) {
    m.position.copy(m.userData.base); m.rotation.copy(m.userData.rot);
  }
}

// När korgen kommit upp: skivorna tippar olika fort och lägger sig omlott på gallret.
export function spillChips(it, t) {
  for (const m of it.g.children) {
    const { chip, base, rot } = m.userData;
    if (!chip) continue;
    const lag = (chip.k % 4) * .055 + (chip.k >> 2) * .045;
    const u = MathUtils.smoothstep(t, .07 + lag, .78 + lag), arc = Math.sin(Math.PI * u);
    m.position.set(MathUtils.lerp(chip.rawX, base.x, u) + Math.cos(chip.a) * arc * .013,
      MathUtils.lerp(chip.rawY, base.y, u) + arc * (.028 + (chip.k % 3) * .012),
      MathUtils.lerp(chip.rawZ, base.z, u) + Math.sin(chip.a) * arc * .020);
    m.rotation.set(rot.x * u + Math.sin(chip.a) * arc * .44, rot.y * u,
      MathUtils.lerp(chip.rawAngle, rot.z, u) + Math.cos(chip.a) * arc * .43, 'YXZ');
  }
}

// Skivorna går i olika bågar och vänder sig i vågor, inte som en enda roterande klump.
export function mixChips(it, phase, strength, batchIndex = 0) {
  for (const m of it.g.children) {
    const { chip, base, rot } = m.userData;
    if (!chip) continue;
    const a = phase * (8.5 + (chip.k % 3) * .45) + chip.k * TAU / 8 + batchIndex * 1.17;
    const hop = Math.pow(Math.max(0, Math.sin(a)), .85), sw = phase * 7.6 + chip.a;
    const lift = (.067 + .014 * (chip.k % 3)) * hop;
    m.position.set(base.x + strength * .025 * Math.cos(sw),
      base.y + strength * lift, base.z + strength * .025 * Math.sin(sw));
    m.rotation.set(rot.x + strength * hop * .92 * Math.cos(a * .73),
      rot.y + strength * .54 * Math.sin(sw), rot.z + strength * hop * .94 * Math.sin(sw), 'YXZ');
  }
}
