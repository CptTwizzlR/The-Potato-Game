import * as THREE from 'three';

// Samma ring och utåtgående våg för vanlig interaktion och byggsiktet.
export function makeAimPulse(renderOrder = 5, highContrast = false) {
  const group = new THREE.Group(), prMat = (o) => new THREE.MeshBasicMaterial({ color: 0xffd23a, depthTest: false, transparent: true, opacity: o, toneMapped: !highContrast, depthWrite: !highContrast, side: THREE.DoubleSide });
  const prCore = new THREE.Mesh(new THREE.RingGeometry(highContrast ? 0.117 : 0.132, 0.142, 40), prMat(1)), prFill = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), prMat(highContrast ? 0.42 : 0.28)), prWave = new THREE.Mesh(new THREE.RingGeometry(highContrast ? 0.137 : 0.15, 0.17, 40), prMat(0.6));
  for (const m of [prFill, prCore, prWave]) { m.rotation.x = -Math.PI / 2; m.renderOrder = renderOrder; group.add(m); }
  if(highContrast){
    // Konturen skiljer den aktiva pulsen från förgyllda, stillastående portar.
    const outline = new THREE.Mesh(new THREE.RingGeometry(0.107, 0.152, 40),
      new THREE.MeshBasicMaterial({color:0x30200f,transparent:true,opacity:.9,depthTest:false,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));
    outline.rotation.x = -Math.PI / 2;outline.renderOrder = renderOrder-1;group.add(outline);
  }
  return { group, prCore, prFill, prWave, highContrast };
}

export function animateAimPulse({prCore, prWave, highContrast}, t, steadyCore = false) {
  const w = (t * 1.2) % 1;
  prCore.scale.setScalar(steadyCore ? 1 : 1 + 0.08 * Math.sin(t * 5.5));
  prWave.scale.setScalar(1 + w * 0.9);
  prWave.material.opacity = (highContrast ? 0.95 : 0.7) * (1 - w);
}
