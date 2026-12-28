// Otto 2026-12-15: en liten display på fritösen som visar oljans kvalitet i procent med röd text,
// så att man ser när oljan blir dålig och vad filter och oljebyte gör.
import * as THREE from 'three';
import { M, box } from './engine.js';

const FONT = '"Barlow Condensed",sans-serif';
const W = 256, H = 128;

export function buildOilDisplay(s) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
  box(0.36, 0.2, 0.05, M(0x1c1e21, { roughness: 0.5 }), 0, 0, -0.03, g); // hölje
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  scr.position.z = 0.0; g.add(scr);
  // Ett litet fäste håller handfritösens display ovanför stänkskyddet.
  const mount = box(.10,.18,.075,M(0x333b37,{roughness:.5,metalness:.4}),0,-.17,-.035,g);
  mount.visible=false;
  s.g.add(g);
  s.oilDisp = { g, c, tex, mount, pct: -1, auto: null };
  return s.oilDisp;
}

function draw(d, pct) {
  const x = d.c.getContext('2d');
  x.fillStyle = '#0c0d0e'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#b3291c'; x.font = `600 26px ${FONT}`; x.textAlign = 'left'; x.textBaseline = 'top';
  x.fillText('OIL QUALITY', 14, 10);
  x.fillStyle = '#ff2e1f'; x.shadowColor = '#ff2e1f'; x.shadowBlur = pct < 50 ? 14 : 6;
  x.font = `700 78px ${FONT}`; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
  x.fillText(`${pct} %`, W - 14, H - 12);
  x.shadowBlur = 0;
  // stapel längs vänsterkanten
  x.fillStyle = '#2a0b08'; x.fillRect(14, 44, 12, 72);
  x.fillStyle = '#ff2e1f'; const h = Math.round(72 * pct / 100); x.fillRect(14, 116 - h, 12, h);
  d.tex.needsUpdate = true;
}

// Varje bildruta: rita om bara när procenten ändras, flytta efter handfritös eller maskin, blinka när oljan är dålig.
export function updateOilDisplay(s, auto, show, now) {
  const d = s.oilDisp; if (!d) return;
  d.g.visible = show; if (!show) return;
  const pct = Math.round(100 * (1 - Math.min(1, Math.max(0, s.data.oil || 0))));
  if (pct !== d.pct) { d.pct = pct; draw(d, pct); }
  if (auto !== d.auto) {
    d.auto = auto;
    // Maskinens display sitter på frontpanelen, oförändrad.
    if (auto) d.g.position.set(-.55,1,1.2);
    d.g.rotation.set(0,0,0);
    d.g.scale.setScalar(auto ? 2.2 : .50);
    d.mount.visible=!auto;
  }
  if (!auto && s.tool?.body) {
    // Mätaren följer stänkskyddets bredd och sitter över korgarnas högsta kant.
    const edge = .34 * s.tool.body.scale.x * s.tool.p.scale.x;
    d.g.position.set(edge-.101,1.647,.792);
  }
  d.g.children[1].material.color.setScalar(pct < 30 && Math.sin(now * 0.008) < 0 ? 0.45 : 1);
}
