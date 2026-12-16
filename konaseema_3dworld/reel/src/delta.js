// KONASEEMA DELTA kit — everything that makes the Godavari delta read as Konaseema, built from code:
// instanced coconut palms (world-space wind, cyclone lean), banana groves, paddy that grows / ripens to gold / lodges in
// a storm, flooded plots that fill outward from the canal, branch canals with racing water fronts, the Dowleswaram barrage
// with lifting gates, a tiled-roof village (pond + lotus, haystacks, rangoli, tulasi, kites, grain heap), rain, splashes,
// ground mist and bund grass. Every animated piece is a pure function of t.
import * as THREE from 'three';
import { rnd, clamp, lerp } from './core/lib.js';
import { canvasTex, V3, TEX, textures, waterMat, board } from './world.js';
import * as N from './nature.js';

const TAU = Math.PI * 2;
const std = (o) => new THREE.MeshStandardMaterial(o);
const col = (h) => new THREE.Color(h);
const H = N.height, ss = N.ss;

// ═════════ shared uniforms ═════════
export const PALM = { uTime: { value: 0 }, uWind: { value: 1 }, uBias: { value: 0 } };
export const PD = { uGrow: { value: 1 }, uRipe: { value: 0 }, uLodge: { value: 0 }, uTime: { value: 0 }, uWind: { value: 1 }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) } };

function vcol(g, fn) { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const c = fn(p.getX(i), p.getY(i), p.getZ(i), i); a.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function instPts(geo, mat, pts, { cast = true, yOff = 0, tilt = 0 } = {}) {
  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, pts.length)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  pts.forEach(([x, z, sc, ry, y], i) => { e.set((rnd(i * 3.1) - 0.5) * tilt, ry, (rnd(i * 5.7) - 0.5) * tilt); q.setFromEuler(e); s.setScalar(sc); m.compose(V3(x, (y ?? H(x, z)) + yOff, z), q, s); inst.setMatrixAt(i, m); });
  if (!pts.length) inst.count = 0; inst.castShadow = cast; inst.receiveShadow = true; inst.frustumCulled = false; return inst;
}

// ═════════ coconut palms ═════════
function frondTex() {
  return canvasTex(256, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    for (let i = 0; i < 120; i++) {
      const y = 30 + i * 8.1, v = y / h, l = (w / 2 - 6) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.98)), 0.7);
      for (const s of [-1, 1]) { const sh = 0.75 + rnd(i * 3 + s) * 0.4; g.strokeStyle = `rgb(${(52 * sh) | 0},${(98 * sh) | 0},${(30 * sh) | 0})`; g.lineWidth = 5.5 - v * 2.5;
        g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * l * 0.5, y + 10, w / 2 + s * l, y + 34 + v * 20); g.stroke();
        g.strokeStyle = 'rgba(170,200,90,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * l * 0.5, y + 9, w / 2 + s * l * 0.95, y + 32 + v * 20); g.stroke(); }
    }
    g.strokeStyle = '#8A8A3A'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  });
}
let PALMG = null;
function palmGeos(variant) {
  const wood = [], fr = [], b = 0.5 + variant * 0.55, HT = 10, T = V3(b, HT, 0);
  // trunk: bent, tapered, ringed, flared base
  const tr = new THREE.CylinderGeometry(0.15, 0.23, HT, 9, 40, true); tr.translate(0, HT / 2, 0);
  { const p = tr.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y / HT, fl = 1 + 0.6 * ss(0.8, 0, y); p.setX(i, p.getX(i) * fl + b * Math.pow(k, 1.8)); p.setZ(i, p.getZ(i) * fl); } }
  vcol(tr, (x, y) => { const ring = Math.floor(y * 3.3) % 2 ? 0.82 : 1, k = y / HT; return col('#8C7A62').lerp(col('#6E604E'), k * 0.5).multiplyScalar(ring * (0.9 + rnd(Math.floor(y * 3.3)) * 0.2)); });
  wood.push(tr);
  // coconut cluster + flower stalk
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + variant, r = 0.34 + rnd(i + variant) * 0.12, n = new THREE.IcosahedronGeometry(0.2 + rnd(i * 3) * 0.04, 1); n.scale(1, 1.15, 1);
    n.translate(T.x + Math.cos(a) * r, T.y - 0.45 - rnd(i * 7) * 0.35, Math.sin(a) * r); const c = rnd(i * 5 + variant) < 0.6 ? '#5E7A26' : rnd(i) < 0.5 ? '#A88A30' : '#6E5A2A'; wood.push(vcol(n, () => col(c))); }
  const crownBall = new THREE.IcosahedronGeometry(0.42, 1); crownBall.translate(T.x, T.y - 0.1, 0); wood.push(vcol(crownBall, () => col('#5A5A2A')));
  // fronds: V-folded strips that arc out and droop
  const NF = 17;
  for (let f = 0; f < NF; f++) {
    const young = f < 4, dead = f >= NF - 2, a = (f / NF) * TAU * 2.618 + variant, e = young ? 0.9 + rnd(f) * 0.4 : dead ? -0.9 : 0.35 - rnd(f + variant) * 0.55;
    const Lf = (young ? 3.6 : 4.6) + rnd(f * 3 + variant) * 0.8, droop = young ? 0.12 : dead ? 0.25 : 0.32 + rnd(f * 7) * 0.2, segs = 12;
    const d0 = V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), side = V3(-Math.sin(a), 0, Math.cos(a));
    const pos = [], uv = [], cl = [], idx = [];
    for (let s = 0; s <= segs; s++) { const k = s / segs, c = T.clone().addScaledVector(d0, Lf * k).add(V3(0, -droop * Lf * k * k * 1.6, 0)), wd = (young ? 0.55 : 0.85) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + k * 0.95)), 0.6);
      for (const [u, sd] of [[0, -1], [0.5, 0], [1, 1]]) { const v = c.clone().addScaledVector(side, sd * wd); if (sd) v.y -= wd * 0.38; pos.push(v.x, v.y, v.z); uv.push(u, k);
        const cc = dead ? col('#8A6A3A') : col(young ? '#9AB04A' : '#6E8A34').multiplyScalar(0.8 + k * 0.35); cl.push(cc.r, cc.g, cc.b); }
      if (s) { const o = (s - 1) * 3; idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals();
    const nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) { const v = V3(nr.getX(i) * 0.5, Math.abs(nr.getY(i)) + 0.6, nr.getZ(i) * 0.5).normalize(); nr.setXYZ(i, v.x, v.y, v.z); }
    fr.push(g);
  }
  return { wood: N.mergeG(wood), fronds: N.mergeG(fr) };
}
function palmMat(map) {
  const m = std({ vertexColors: true, map, alphaTest: map ? 0.42 : 0, roughness: map ? 0.72 : 0.92, side: map ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: PALM.uTime, uWind: PALM.uWind, uBias: PALM.uBias, uGreen: N.VEG.uGreen });
    sh.vertexShader = 'uniform float uTime, uWind, uBias;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float hh = max(position.y, 0.0) / 10.0;
      float sw = (sin(uTime * 1.1 + wp0.x * 0.13 + wp0.z * 0.11) * 0.6 + sin(uTime * 2.7 + wp0.x * 0.7) * 0.25) * uWind * 0.35 + uBias;
      vec3 wdir = inverse(mat3(instanceMatrix)) * vec3(1.0, 0.0, 0.35) * length(instanceMatrix[0].xyz);
      transformed += wdir * sw * hh * hh * 1.25;
      ${map ? 'float fl = sin(uTime * (4.0 + uWind) + position.x * 1.7 + position.z * 1.3 + wp0.x) * (0.02 + 0.025 * uWind) * smoothstep(0.85, 1.0, hh) * length(position.xz - vec2(1.0, 0.0)); transformed.y += fl; transformed += wdir * max(uBias, 0.0) * smoothstep(0.9, 1.0, hh) * 0.6 * length(position.xz);' : ''}`);
    sh.fragmentShader = 'uniform float uGreen;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); vec3 dryc = vec3(1.25, 1.0, 0.62) * (lum * 1.3 + 0.05); diffuseColor.rgb = mix(dryc, diffuseColor.rgb, uGreen);`);
  };
  return m;
}
/** pts = [[x, z, scale, ry]] — four trunk variants, instanced */
export function palms(pts) {
  N.makeTex(); if (!PALMG) PALMG = { tex: frondTex(), g: [0, 1, 2, 3].map(palmGeos) };
  const woodM = palmMat(null), frM = palmMat(PALMG.tex), grp = new THREE.Group();
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: PALMG.tex, alphaTest: 0.5 });
  for (let v = 0; v < 4; v++) { const mine = pts.filter((_, i) => i % 4 === v);
    const w = instPts(PALMG.g[v].wood, woodM, mine, { yOff: -0.2 }), f = instPts(PALMG.g[v].fronds, frM, mine, { yOff: -0.2 }); f.customDepthMaterial = depth;
    const c = new THREE.Color(); mine.forEach((_, k) => { c.setHSL(0.2 + (rnd(k * 3 + v) - 0.5) * 0.05, 0.5, 0.5 + (rnd(k * 7 + v) - 0.5) * 0.16); f.setColorAt(k, c.multiplyScalar(2)); }); grp.add(w, f); }
  return grp;
}
export function palmPoints() {
  const P = [], ok = (x, z) => H(x, z) > 0.2 && Math.hypot(x - 40, z + 126) > 9 && Math.hypot(x - 45, z + 147) > 9 && !(Math.abs(x - N.WEIR_X) < 30 && z > N.zc(x) - N.RW - 30);
  const push = (x, z, i, s0 = 0.8) => { if (ok(x, z)) P.push([x, z, s0 + rnd(i * 1.7) * 0.5, rnd(i * 2.9) * TAU]); };
  // both levees of the main canal
  for (let z = -44, i = 0; z > -640; z -= 6.5 + rnd(i) * 3, i++) for (const s of [-1, 1]) { if (rnd(i * 5 + s) < 0.12) continue; const x = N.canalX(z) + s * (7.5 + rnd(i * 3 + s) * 1.5); push(x, z, i * 2 + s); }
  // branch canal levees
  N.BRANCH_Z.forEach((zb, b) => { for (const dir of [-1, 1]) for (let d = 10, i = 0; d < N.BR_X1; d += 6 + rnd(i + b * 99) * 4, i++) for (const s of [-1, 1]) { if (rnd(i * 7 + s + b) < 0.2) continue; push(N.canalX(zb) + dir * d, zb + s * (5.2 + rnd(i) * 1.2), i * 3 + b * 1000 + s); } });
  // north bank of the river (palm belt) — keep the barrage reach open
  for (let x = -700, i = 0; x < 460; x += 4 + rnd(i) * 5, i++) { const z = N.zc(x) - N.RW - 12 - rnd(i * 3) ** 1.5 * 26; if (N.fieldMask(x, z) > 0.4) continue; push(x, z, i + 5000, 0.85); }
  // plot-corner palms along bunds (Konaseema look), denser near the hero area
  for (let i = 0; i < 2600; i++) { const ix = Math.floor(rnd(i * 3.1) * 34) - 17, iz = Math.floor(rnd(i * 5.7) * 30) + 1, x = ix * 26 - 12 + (rnd(i * 9) - 0.5) * 3, z = -iz * 18 - 10 + (rnd(i * 11) < 0.5 ? 0 : (rnd(i * 13) - 0.5) * 16);
    const near = Math.hypot(x - 40, z + 126) < 120; if (!near && rnd(i * 17) < 0.55) continue; if (N.fieldMask(x + 1, z + 1) < 0.3 && N.villageMask(x, z) < 0.5) continue; if (N.branchMask(x, z) > 0.1) continue; push(x, z, i + 9000); }
  // village grove
  for (let i = 0; i < 90; i++) { const x = N.VIL[0] + (rnd(i * 3.3) - 0.5) * 74, z = N.VIL[1] + (rnd(i * 4.7) - 0.5) * 52; if (Math.hypot(x - N.POND[0], z - N.POND[1]) < N.POND[2] + 2) continue; push(x, z, i + 20000, 0.9); }
  // far delta: a hazy forest of palms in every direction north
  for (let i = 0; i < 1800; i++) { const x = -900 + rnd(i * 2.3 + 1) * 1500, z = -640 - rnd(i * 1.9 + 3) * 520; if (fbm2(x, z) < -0.1) continue; push(x, z, i + 30000, 1); }
  for (let i = 0; i < 900; i++) { const x = -440 + rnd(i * 7.1) * 840, z = -60 - rnd(i * 3.7) * 560; if (N.fieldMask(x, z) > 0.2 || N.villageMask(x, z) > 0.3 || N.branchMask(x, z) > 0.05 || Math.abs(x - N.canalX(z)) < 10) continue; if (Math.hypot(x - 40, z + 126) < 60) continue; push(x, z, i + 40000, 0.9); }
  return P;
}
const fbm2 = (x, z) => N.fbm(x * 0.01, z * 0.01, 3);

// ═════════ banana plants ═════════
export function banana(pts) {
  N.makeTex();
  const tex = canvasTex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const p = new Path2D(); p.moveTo(w / 2, 4); p.bezierCurveTo(w * 1.02, h * 0.2, w * 0.98, h * 0.8, w / 2, h - 4); p.bezierCurveTo(w * 0.02, h * 0.8, -w * 0.02, h * 0.2, w / 2, 4);
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#5E8E2E'); gr.addColorStop(0.5, '#8DB848'); gr.addColorStop(1, '#5A8A2A'); g.fillStyle = gr; g.fill(p);
    g.save(); g.clip(p); g.strokeStyle = 'rgba(40,70,20,0.35)'; g.lineWidth = 2; for (let y = 10; y < h; y += 9) { g.beginPath(); g.moveTo(w / 2, y); g.lineTo(0, y + 40); g.moveTo(w / 2, y); g.lineTo(w, y + 40); g.stroke(); }
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { const y = 60 + rnd(i) * (h - 120), s = rnd(i + 3) < 0.5 ? -1 : 1; g.fillRect(s < 0 ? 0 : w / 2 + 6, y, w / 2 - 6, 2.5); } g.restore();
    g.strokeStyle = '#C8D088'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); });
  const geos = [], leaves = [];
  const stem = new THREE.CylinderGeometry(0.12, 0.18, 2.4, 8, 4); stem.translate(0, 1.2, 0); geos.push(vcol(stem, (x, y) => col('#7E8A4A').lerp(col('#A8A060'), y / 2.4)));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + rnd(i) * 0.4, e = 0.9 - rnd(i * 3) * 0.6, L = 2.2 + rnd(i * 5) * 0.6, pg = new THREE.PlaneGeometry(0.8, L, 1, 8); pg.translate(0, L / 2, 0);
    const p = pg.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), x = p.getX(k), t = y / L; p.setXYZ(k, x, Math.sin(e) * y - t * t * L * 0.55, Math.cos(e) * y + Math.abs(x) * 0.25); }
    pg.rotateY(a); pg.translate(0, 2.3, 0); vcol(pg, () => col('#FFFFFF').multiplyScalar(0.85 + rnd(i) * 0.25)); leaves.push(pg); }
  const g = new THREE.Group(), lm = N.vegMat({ map: tex, alphaTest: 0.4, sway: 0.03, rough: 0.6 }), wm = std({ vertexColors: true, roughness: 0.85 });
  g.add(instPts(N.mergeG(geos), wm, pts), instPts(N.mergeG(leaves), lm, pts)); g.children[1].customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  return g;
}
export function bananaPoints() {
  const P = []; for (let i = 0; i < 260; i++) { const x = N.VIL[0] + (rnd(i * 3.9) - 0.5) * 80, z = N.VIL[1] + (rnd(i * 2.3) - 0.5) * 56; if (N.villageMask(x, z) < 0.2 || Math.hypot(x - N.POND[0], z - N.POND[1]) < N.POND[2] + 1.5 || Math.hypot(x - 72, z + 86) < 17) continue; if (rnd(i * 11) < 0.35) continue; P.push([x, z, 0.8 + rnd(i) * 0.5, rnd(i * 5) * TAU]); }
  // a banana grove strip along the main canal and the branch levee near the hero plot
  for (let i = 0; i < 70; i++) { const z = -70 - rnd(i * 7.3) * 200, x = N.canalX(z) + 11 + rnd(i * 3) * 4; P.push([x, z, 0.75 + rnd(i) * 0.4, rnd(i * 2) * TAU]); }
  return P;
}

// ═════════ paddy (grow · ripen · lodge) ═════════
function paddyClump(seed = 0) {
  const pos = [], cl = [], tip = [], pan = [], idx = []; let base = 0;
  const strip = (pts, w, c0, c1, isPan) => { const n = pts.length - 1; pts.forEach((p, s) => { const k = s / n, ww = w * (isPan ? 1 - k * 0.5 : 1 - k * 0.92), sd = isPan ? V3(0, 0, 1) : V3(-p.dz, 0, p.dx).normalize();
      pos.push(p.x - sd.x * ww, p.y, p.z - sd.z * ww, p.x + sd.x * ww, p.y, p.z + sd.z * ww); const c = col(c0).lerp(col(c1), k); cl.push(c.r, c.g, c.b, c.r, c.g, c.b); tip.push(k, k); pan.push(isPan ? 1 : 0, isPan ? 1 : 0); });
    for (let s = 0; s < n; s++) { const o = base + s * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } base += (n + 1) * 2; };
  const B = 9;
  for (let b = 0; b < B; b++) { const a = (b / B) * TAU + rnd(b + seed) * 0.8, ln = 0.15 + rnd(b + 3 + seed) * 0.45, Hh = 0.62 + rnd(b + 9 + seed) * 0.32, ox = Math.cos(a) * 0.035, oz = Math.sin(a) * 0.035, pts = [];
    for (let s = 0; s <= 4; s++) { const k = s / 4, r = Math.sin(ln) * Hh * k * k; pts.push({ x: ox + Math.cos(a) * r, y: Hh * k * Math.cos(ln * k * 0.5), z: oz + Math.sin(a) * r, dx: Math.cos(a), dz: Math.sin(a) }); }
    strip(pts, 0.017, '#2C5A1C', b % 3 ? '#9CC64C' : '#B4D25A', false); }
  for (let p = 0; p < 4; p++) { const a = (p / 4) * TAU + rnd(p * 7 + seed), x0 = Math.cos(a) * 0.05, z0 = Math.sin(a) * 0.05, y0 = 0.78 + rnd(p + seed) * 0.12, pts = [];
    for (let s = 0; s <= 5; s++) { const k = s / 5, r = 0.05 + k * 0.2; pts.push({ x: x0 + Math.cos(a) * r, y: y0 + 0.1 * Math.sin(k * 2.2) - k * k * 0.22, z: z0 + Math.sin(a) * r, dx: Math.cos(a), dz: Math.sin(a) }); }
    strip(pts, 0.024, '#8E9A3A', '#C8B050', true); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
  g.setAttribute('aTip', new THREE.Float32BufferAttribute(tip, 1)); g.setAttribute('aPan', new THREE.Float32BufferAttribute(pan, 1)); g.setIndex(idx); g.computeVertexNormals();
  const nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) { const v = V3(nr.getX(i) * 0.4, 1, nr.getZ(i) * 0.4).normalize(); nr.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
function paddyMat() {
  const m = std({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, PD);
    sh.vertexShader = 'uniform float uGrow, uRipe, uLodge, uTime, uWind; uniform vec4 uCut; attribute float aTip, aPan; varying float vTip, vPan;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vTip = aTip; vPan = aPan;
      vec4 wp0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float gv = clamp(uGrow + (fract(sin(dot(wp0.xz, vec2(12.9, 78.2))) * 43758.5) - 0.5) * 0.12 * uGrow, 0.0, 1.1);
      transformed.y *= gv; transformed.xz *= mix(0.35, 1.0, clamp(gv, 0.0, 1.0));
      if (aPan > 0.5) transformed *= smoothstep(0.25, 0.6, uRipe);
      bool cut = wp0.x > uCut.x && wp0.x < uCut.y && wp0.z > uCut.z && wp0.z < uCut.w;
      if (cut) { transformed.y = min(transformed.y, 0.09); if (aPan > 0.5) transformed *= 0.0; transformed.xz *= 0.6; }
      float hh = max(transformed.y, 0.0);
      float sw = (sin(uTime * 1.7 + wp0.x * 0.21 + wp0.z * 0.17) * 0.6 + sin(uTime * 3.9 + wp0.x * 0.9 + wp0.z * 0.3) * 0.25) * uWind;
      vec3 wd = inverse(mat3(instanceMatrix)) * vec3(1.0, 0.0, 0.4) * length(instanceMatrix[0].xyz);
      transformed += wd * sw * hh * hh * 0.38;
      transformed.x += uRipe * hh * hh * 0.14;
      float lk = uLodge * (0.65 + 0.35 * sin(wp0.x * 0.31 + wp0.z * 0.17));
      transformed += wd * hh * 1.05 * lk; transformed.y *= 1.0 - 0.78 * lk;`);
    sh.fragmentShader = 'uniform float uRipe; varying float vTip, vPan;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gold = mix(vec3(0.46, 0.38, 0.14), vec3(0.96, 0.78, 0.33), vTip);
      diffuseColor.rgb = mix(diffuseColor.rgb, gold, uRipe * (0.55 + 0.45 * vTip));
      if (vPan > 0.5) diffuseColor.rgb = mix(vec3(0.55, 0.6, 0.22), vec3(0.98, 0.76, 0.28), uRipe) * (0.8 + 0.3 * vTip);`);
  };
  return m;
}
const onPlot = (x, z) => { const bx = Math.abs(((x + 1000) % 26) - 13), bz = Math.abs(((z + 1000) % 18) - 9); return bx < 11.9 && bz < 7.9 && N.fieldMask(x, z) > 0.85; };
export const DENSE = { x0: -14, x1: 124, z0: -250, z1: -62 };
export function paddy() {
  const mat = paddyMat(), g = new THREE.Group(), geos = [paddyClump(1), paddyClump(7), paddyClump(13)];
  const near = [[], [], []], far = [[], [], []]; let i = 0;
  for (let x = DENSE.x0; x < DENSE.x1; x += 0.6) for (let z = DENSE.z0; z < DENSE.z1; z += 0.5) { i++; const jx = x + (rnd(i) - 0.5) * 0.1, jz = z + (rnd(i + 7) - 0.5) * 0.1; if (!onPlot(jx, jz)) continue; near[i % 3].push([jx, jz, 0.85 + rnd(i * 3) * 0.35, rnd(i * 5) * TAU]); }
  for (let x = -300; x < 300; x += 2.0) for (let z = -440; z < -60; z += 1.7) { i++; if (x > DENSE.x0 - 1 && x < DENSE.x1 + 1 && z > DENSE.z0 - 1 && z < DENSE.z1 + 1) continue; const jx = x + (rnd(i) - 0.5) * 0.3, jz = z + (rnd(i + 7) - 0.5) * 0.3; if (!onPlot(jx, jz)) continue; far[i % 3].push([jx, jz, 2.1 + rnd(i * 3) * 0.5, rnd(i * 5) * TAU]); }
  const c = new THREE.Color();
  [near, far].forEach((set, si) => set.forEach((pts, k) => { const m = instPts(geos[k], mat, pts, { cast: si === 0 }); pts.forEach((p, j) => { const [ix, iz] = N.plotId(p[0], p[1]), r = rnd(ix * 13.1 + iz * 7.7); c.setRGB(1, 1, 1).multiplyScalar(0.86 + r * 0.24 + rnd(j) * 0.06); m.setColorAt(j, c); }); g.add(m); }));
  g.userData.count = near.flat().length + far.flat().length; return g;
}

// ═════════ water in the plots (fills outward from the main canal) ═════════
export const FW = { uFront: { value: 1e4 } };
export function fieldWater() {
  const X0 = -330, X1 = 340, Z0 = -600, Z1 = -58, st = 2.5, nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st);
  const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const p = g.attributes.position, aD = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), m = N.fieldMask(x, z); p.setY(i, m > 0.45 ? 0 : -6); aD[i] = Math.abs(x - N.canalX(z)) + Math.max(0, Math.abs(z + 150) - 200) * 0.3; }
  g.setAttribute('aD', new THREE.BufferAttribute(aD, 1)); g.computeVertexNormals();
  const mat = waterMat('#7E9488', { normal: 0.22, rough: 0.04 });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uFront = FW.uFront; sh.vertexShader = 'attribute float aD; varying float vD;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vD = aD;');
    sh.fragmentShader = 'uniform float uFront; varying float vD;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vD > uFront) discard;'); };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true;
  m.userData.set = (level, front = 1e4, colr = '#7E9488') => { m.visible = front > 0.5; m.position.y = level; FW.uFront.value = front; mat.color.set(colr); };
  m.userData.set(0.5, 0); return m;
}

// ═════════ branch canals (east + west of the main canal) ═════════
export function branchWaters() {
  const out = [];
  N.BRANCH_Z.forEach((zb, b) => {
    const x0 = N.canalX(zb), mk = (dir) => {
      const xs = []; for (let d = 3; d <= N.BR_X1 + 20; d += 2) xs.push(x0 + dir * d);
      const pos = [], uv = [], idx = []; xs.forEach((x, i) => { for (const s of [-1, 1]) { pos.push(x, 0, zb + s * 2.5); uv.push(x / 9, (zb + s * 2.5) / 9); } if (i) { const o = (i - 1) * 2; dir > 0 ? idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) : idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const plane = new THREE.Plane(V3(-dir, 0, 0), 0), mat = waterMat('#5E7E6C', { normal: 0.55 }); mat.side = THREE.DoubleSide; mat.clippingPlanes = [plane];
      const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true;
      const foam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#EEF2EE', transparent: true, opacity: 0.85, roughness: 0.5, map: N.makeTex().foam, depthWrite: false }));
      const grp = new THREE.Group(); grp.add(mesh, foam);
      grp.userData.set = (level, f, t = 0) => { grp.visible = f > 0.2; const fx = x0 + dir * (3 + f); plane.constant = dir * fx; mesh.position.y = level; foam.visible = f > 1 && f < N.BR_X1; foam.position.set(fx - dir * 1.0, level + 0.05, zb); foam.scale.set(1 + Math.sin(t * 9 + b) * 0.15, 1, 1); };
      grp.userData.set(-1, 0); return grp; };
    out.push({ zb, east: mk(1), west: mk(-1) });
  });
  return out;
}
/** a small branch-canal regulator: concrete headwall, one steel gate, hand wheel; userData.lift(k) */
export function miniGate() {
  textures(); const g = new THREE.Group(), con = std({ color: '#B9B2A4', roughness: 0.9, map: TEX.concrete }), steel = std({ color: '#50626C', roughness: 0.45, metalness: 0.55 });
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.4, 1.2), con); w.position.set(0, -0.4, s * 3.0); w.castShadow = w.receiveShadow = true; g.add(w); }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 7.4), con); deck.position.y = 1.45; deck.castShadow = true; g.add(deck);
  const gate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 4.9), steel); gate.castShadow = true; g.add(gate);
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 8), steel); g.add(spindle);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 28), std({ color: '#C23A2A', roughness: 0.5, metalness: 0.3 })); wheel.rotation.x = Math.PI / 2; g.add(wheel);
  for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.04, 0.04), wheel.material); sp.rotation.y = (i / 3) * Math.PI; wheel.add(sp); sp.rotation.set(Math.PI / 2, 0, (i / 3) * Math.PI); }
  g.userData.lift = (k) => { gate.position.y = -0.7 + clamp(k) * 2.0; spindle.position.y = 1.6 + clamp(k) * 1.0 + 0.4; wheel.position.y = 2.25; wheel.rotation.z = k * 9; };
  g.userData.lift(0); return g;
}

// ═════════ Dowleswaram barrage ═════════
export function barrage() {
  textures(); N.makeTex();
  const L = N.WEIR_Z1 - N.WEIR_Z0, pitch = 4.6, nb = Math.floor(L / pitch), z0 = N.WEIR_Z0 + (L - nb * pitch) / 2, X = N.WEIR_X;
  const conT = TEX.concrete.clone(); conT.needsUpdate = true; conT.wrapS = conT.wrapT = THREE.RepeatWrapping; conT.repeat.set(2, 2);
  const stain = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#C8C1B2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${60 + rnd(i) * 40 | 0},${60 + rnd(i) * 40 | 0},50,${0.05 + rnd(i * 3) * 0.12})`; const x = rnd(i * 5) * w; g.fillRect(x, h * 0.45 + rnd(i * 7) * h * 0.2, 2 + rnd(i) * 8, h * 0.55); }
    const gr = g.createLinearGradient(0, h * 0.55, 0, h); gr.addColorStop(0, 'rgba(60,70,50,0)'); gr.addColorStop(1, 'rgba(50,62,44,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const con = std({ color: '#D2CBBC', roughness: 0.88, map: stain }), steel = std({ color: '#5A6E78', roughness: 0.5, metalness: 0.5, map: N.NT.detail }), yel = std({ color: '#E0B23A', roughness: 0.5 });
  const g = new THREE.Group(), m = new THREE.Matrix4();
  const piers = new THREE.InstancedMesh(new THREE.BoxGeometry(12, 9, 1.4), con, nb + 1), noses = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7, 0.7, 9, 14), con, nb + 1);
  for (let i = 0; i <= nb; i++) { const z = z0 + i * pitch; m.makeTranslation(X + 1.5, -0.4, z); piers.setMatrixAt(i, m); m.makeTranslation(X - 4.5, -0.4, z); noses.setMatrixAt(i, m); }
  [piers, noses].forEach((o) => { o.castShadow = o.receiveShadow = true; g.add(o); });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8, 0.8, L + 8), con); deck.position.set(X + 1, 4.4, (N.WEIR_Z0 + N.WEIR_Z1) / 2); deck.castShadow = deck.receiveShadow = true; g.add(deck);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5.4, L + 8).rotateX(-Math.PI / 2), std({ color: '#4A4A48', roughness: 0.9, map: TEX.concrete })); road.position.set(X + 1.4, 4.81, deck.position.z); road.receiveShadow = true; g.add(road);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, L), con); apron.position.set(X + 12, -3.3, deck.position.z); apron.receiveShadow = true; g.add(apron);
  // rails + lamp posts
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), std({ color: '#E8E4DA', roughness: 0.6 }), 2 * Math.ceil((L + 8) / 2.2) + 2); let pi = 0;
  for (const sx of [X - 2.8, X + 4.8]) for (let z = N.WEIR_Z0 - 4; z <= N.WEIR_Z1 + 4; z += 2.2) { m.makeTranslation(sx, 5.3, z); posts.setMatrixAt(pi++, m); } posts.count = pi; posts.castShadow = true; g.add(posts);
  for (const sx of [X - 2.8, X + 4.8]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, L + 8), posts.material); r.position.set(sx, 5.75, deck.position.z); g.add(r); }
  // gates + hoists (one per bay)
  const gates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 5.0, pitch - 1.5), steel, nb), hoistP = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 3.4, 0.35), steel, nb * 2), hoistB = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.8, pitch - 0.8), yel, nb);
  for (let i = 0; i < nb; i++) { const zc = z0 + (i + 0.5) * pitch; m.makeTranslation(X - 1.6, 6.4, zc - (pitch / 2 - 0.7)); hoistP.setMatrixAt(i * 2, m); m.makeTranslation(X - 1.6, 6.4, zc + (pitch / 2 - 0.7)); hoistP.setMatrixAt(i * 2 + 1, m); m.makeTranslation(X - 1.6, 8.3, zc); hoistB.setMatrixAt(i, m); }
  [gates, hoistP, hoistB].forEach((o) => { o.castShadow = true; o.receiveShadow = true; g.add(o); });
  for (const s of [-1, 1]) { const ab = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 10), con); ab.position.set(X + 1, 0, (s < 0 ? N.WEIR_Z0 - 4 : N.WEIR_Z1 + 4)); ab.castShadow = ab.receiveShadow = true; g.add(ab); }
  // flow: a jet under each bay + white water + spray
  const ft = N.NT.foam.clone(); ft.needsUpdate = true; ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(1, 3);
  const jets = new THREE.InstancedMesh((() => { const pg = new THREE.PlaneGeometry(1, 1, 1, 12); const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) + 0.5, x = lerp(-0.5, 16, u); p.setXYZ(i, x, -0.25 - 1.6 * ss(0, 6, x) + Math.sin(u * 9) * 0.06, p.getX(i) * (pitch - 1.4)); } pg.computeVertexNormals(); return pg; })(),
    new THREE.MeshStandardMaterial({ map: ft, transparent: true, depthWrite: false, roughness: 0.3, color: '#F4F8F6', side: THREE.DoubleSide }), nb);
  for (let i = 0; i < nb; i++) { m.makeTranslation(X, 0, z0 + (i + 0.5) * pitch); jets.setMatrixAt(i, m); } jets.frustumCulled = false; g.add(jets);
  const SN = 2400, sp = new Float32Array(SN * 3), sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const spray = new THREE.Points(sgeo, new THREE.PointsMaterial({ map: TEX.dot, size: 0.9, transparent: true, depthWrite: false, opacity: 0.4, color: '#EEF4F4' })); spray.frustumCulled = false; g.add(spray);
  g.userData = { nb, pitch, z0, L,
    /** lift 0..1 (gates up), flow 0..1, up = upstream level, dn = downstream level */
    set(lift, flow, t, up = 0.3, dn = -1.9) {
      for (let i = 0; i < nb; i++) { const k = clamp(lift * 1.3 - (Math.abs(i - nb / 2) / nb) * 0.3); m.makeTranslation(X - 1.6, -1.6 + k * 5.6, z0 + (i + 0.5) * pitch); gates.setMatrixAt(i, m); }
      gates.instanceMatrix.needsUpdate = true; jets.visible = spray.visible = flow > 0.02; jets.material.opacity = flow; ft.offset.y = -t * 1.8;
      jets.position.y = up * 0.0 + 0.2; jets.scale.set(1, 1, 1);
      if (flow > 0.02) { for (let i = 0; i < SN; i++) { const life = 1.3, ph = ((t * 0.8 + rnd(i) * life) % life) / life; sp[i * 3] = X + 6 + ph * 9 + rnd(i + 3) * 3; sp[i * 3 + 1] = dn + Math.sin(ph * Math.PI) * (0.6 + rnd(i + 5) * 2.2); sp[i * 3 + 2] = z0 + rnd(i + 7) * nb * pitch; } sgeo.attributes.position.needsUpdate = true; spray.material.opacity = 0.42 * flow; }
    } };
  g.userData.set(0, 0, 0); return g;
}

// ═════════ village ═════════
function tileTex() { return canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#9A3E24'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 22) for (let x = ((y / 22) % 2) * 18; x < w; x += 36) { const v = rnd(x * 3 + y); c.fillStyle = `rgb(${150 + v * 50 | 0},${62 + v * 26 | 0},${36 + v * 14 | 0})`; c.beginPath(); c.ellipse(x + 18, y + 12, 17, 11, 0, 0, Math.PI); c.fill(); c.fillStyle = 'rgba(40,12,6,0.45)'; c.fillRect(x, y + 18, 36, 4); }
  for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(40,40,30,${rnd(i) * 0.18})`; c.fillRect(rnd(i * 3) * w, rnd(i * 5) * h, 20 + rnd(i) * 40, 6 + rnd(i * 7) * 20); } }, { repeat: [2, 2] }); }
function thatchTex() { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9A7A48'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${rnd(i) < 0.5 ? '70,50,26' : '200,170,110'},${0.2 + rnd(i * 3) * 0.4})`; g.lineWidth = 1 + rnd(i * 5) * 2; const x = rnd(i * 7) * w, y = rnd(i * 11) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd(i) - 0.5) * 4, y + 18 + rnd(i * 2) * 16); g.stroke(); } }, { repeat: [3, 2] }); }
function wallTex(base) { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${rnd(i) < 0.5 ? '255,255,255' : '90,70,50'},${rnd(i * 3) * 0.07})`; g.fillRect(rnd(i * 7) * w, rnd(i * 11) * h, 2 + rnd(i) * 10, 2 + rnd(i * 2) * 10); }
  const gr = g.createLinearGradient(0, h * 0.7, 0, h); gr.addColorStop(0, 'rgba(110,80,50,0)'); gr.addColorStop(1, 'rgba(110,80,50,0.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { repeat: [1, 1] }); }
const MAT = {};
function mats() { if (MAT.tile) return MAT; textures(); N.makeTex(); MAT.tile = std({ map: tileTex(), roughness: 0.75 }); MAT.thatch = std({ map: thatchTex(), roughness: 1, color: '#E8D8B8' });
  MAT.walls = ['#F2EEE4', '#E8C8C0', '#C8DCE8', '#F0E0A8', '#DDE8D0', '#F4E8DA'].map((c) => std({ map: wallTex(c), roughness: 0.95 }));
  MAT.wood = std({ color: '#5A3A22', roughness: 0.8, map: N.NT.detail }); MAT.blue = std({ color: '#2E5A8A', roughness: 0.6 }); MAT.dark = std({ color: '#2A1E16', roughness: 0.9 });
  MAT.plinth = std({ color: '#B8A890', roughness: 0.9, map: TEX.concrete }); MAT.red = std({ color: '#A8322A', roughness: 0.7 }); MAT.straw = std({ map: thatchTex(), color: '#F0D890', roughness: 1 }); return MAT; }
export function house({ w = 7, d = 5.5, h = 3, wall = 0, thatch = false, seed = 0 } = {}) {
  const M = mats(), g = new THREE.Group(), add = (o) => { o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 0.5, d + 3.4), M.plinth)).position.set(0, 0.25, 0.8);
  add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.walls[wall % M.walls.length])).position.y = 0.5 + h / 2;
  const rh = thatch ? 2.6 : 2.1, sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.6, 0); sh.lineTo(0, rh); sh.lineTo(w / 2 + 0.6, 0); sh.lineTo(-w / 2 - 0.6, 0);
  const roof = add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d + 1.2, bevelEnabled: false }), thatch ? M.thatch : M.tile)); roof.position.set(0, 0.5 + h, -d / 2 - 0.6);
  { const uv = roof.geometry.attributes.uv, p = roof.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 3, (p.getY(i) + p.getZ(i) * 0.3) / 2.2); }
  // verandah: lean-to roof on wooden posts
  const ver = add(new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.12, 2.6), thatch ? M.thatch : M.tile)); ver.position.set(0, 0.5 + h - 0.35, d / 2 + 1.2); ver.rotation.x = 0.2;
  for (const x of [-w / 2 + 0.2, -w / 6, w / 6, w / 2 - 0.2]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, h - 0.3, 8), M.wood)).position.set(x, 0.5 + (h - 0.3) / 2, d / 2 + 2.3);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.0), M.wood); door.position.set(0.4 - rnd(seed) * 0.8, 1.5, d / 2 + 0.01); g.add(door);
  const lintel = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.2), M.red); lintel.position.set(door.position.x, 2.6, d / 2 + 0.02); g.add(lintel);
  for (const sx of [-1, 1]) { const wdw = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8), M.dark); wdw.position.set(sx * w * 0.32, 1.9, d / 2 + 0.01); g.add(wdw); const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.95), M.blue); fr.position.set(sx * w * 0.32, 1.9, d / 2 + 0.005); g.add(fr); }
  return g;
}
export function haystack(s = 1) { const M = mats(); const pts = [[0, 0], [2.0, 0], [2.15, 0.6], [2.1, 1.8], [1.9, 2.6], [1.3, 3.4], [0.5, 3.9], [0, 4.0]].map(([x, y]) => new THREE.Vector2(x * s, y * s));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 22), M.straw); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), M.wood); pole.position.y = 4.3 * s; g.add(pole); return g; }
export function rangoli(size = 2.4) {
  const tex = canvasTex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const cx = w / 2, cy = h / 2, cols = ['#E8304A', '#F2B01E', '#2E9A5A', '#2E6AC8', '#F4F0E6', '#C83AA0'];
    for (let r = 6; r >= 1; r--) { g.fillStyle = cols[r % cols.length]; g.beginPath(); for (let k = 0; k <= 96; k++) { const a = (k / 96) * TAU, rr = r * 36 + Math.sin(a * (4 + (r % 3) * 2)) * 14; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill(); }
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.beginPath(); g.ellipse(cx + Math.cos(a) * 150, cy + Math.sin(a) * 150, 34, 16, a, 0, TAU); g.stroke(); }
    g.fillStyle = '#FFFFFF'; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.beginPath(); g.arc(cx + Math.cos(a) * 228, cy + Math.sin(a) * 228, 7, 0, TAU); g.fill(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; return m;
}
export function tulasi() { const M = mats(), g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.7), std({ color: '#E8DCC8', roughness: 0.9 })); b.position.y = 0.5; b.castShadow = true; g.add(b);
  const tr = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.72), M.red); tr.position.y = 0.7; g.add(tr);
  for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + rnd(i) * 0.06, 0), std({ color: '#3E6E2A', roughness: 0.8 })); l.position.set((rnd(i * 3) - 0.5) * 0.3, 1.1 + rnd(i * 5) * 0.4, (rnd(i * 7) - 0.5) * 0.3); l.castShadow = true; g.add(l); } return g; }
export function kites(n = 5) {
  const g = new THREE.Group(), cols = ['#E8304A', '#F2B01E', '#2E6AC8', '#2E9A5A', '#C83AA0', '#F07A2A'];
  for (let i = 0; i < n; i++) { const c0 = cols[i % cols.length], c1 = cols[(i + 2) % cols.length];
    const tex = canvasTex(128, 160, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = c0; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w, h * 0.42); x.lineTo(w / 2, h * 0.78); x.lineTo(0, h * 0.42); x.closePath(); x.fill(); x.fillStyle = c1; x.beginPath(); x.arc(w / 2, h * 0.42, 18, 0, TAU); x.fill(); x.strokeStyle = '#2A1A10'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h * 0.78); x.moveTo(0, h * 0.42); x.lineTo(w, h * 0.42); x.stroke();
      x.fillStyle = c1; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(w / 2 - 6, h * 0.78 + k * 12); x.lineTo(w / 2 + 6, h * 0.78 + k * 12); x.lineTo(w / 2, h * 0.78 + k * 12 + 10); x.fill(); } });
    const k = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.2 })); g.add(k); }
  const line = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)), new THREE.LineBasicMaterial({ color: '#F4F0E8', transparent: true, opacity: 0.5 })); g.add(line); line.frustumCulled = false;
  g.userData.update = (t, anchor, cam) => { const lp = line.geometry.attributes.position;
    g.children.forEach((k, i) => { if (k === line) return; const x = anchor.x + (rnd(i) - 0.5) * 26 + Math.sin(t * 0.6 + i) * 1.5, y = anchor.y + 12 + rnd(i * 3) * 10 + Math.sin(t * 0.9 + i * 2) * 0.8, z = anchor.z + (rnd(i * 5) - 0.5) * 20;
      k.position.set(x, y, z); k.quaternion.copy(cam.quaternion); k.rotateZ(Math.sin(t * 1.3 + i) * 0.25); lp.setXYZ(i * 2, x, y - 0.5, z); lp.setXYZ(i * 2 + 1, anchor.x + (rnd(i * 7) - 0.5) * 30, anchor.y, anchor.z + (rnd(i * 9) - 0.5) * 30); });
    lp.needsUpdate = true; };
  return g;
}
/** the new grain heap + jute sacks in the courtyard; userData.set(k) grows it */
export function grainHeap() { const M = mats(), g = new THREE.Group();
  const tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#D8A840'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { const v = rnd(i); c.fillStyle = `rgba(${200 + v * 50 | 0},${150 + v * 50 | 0},${50 + v * 30 | 0},0.8)`; c.beginPath(); c.ellipse(rnd(i * 3) * w, rnd(i * 5) * h, 2.6, 1.3, rnd(i * 7) * 3, 0, TAU); c.fill(); } }, { repeat: [3, 3] });
  const heap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.3, 28, 4), std({ map: tex, roughness: 0.85 })); heap.position.y = 0.65; heap.castShadow = heap.receiveShadow = true; g.add(heap);
  const sackM = std({ color: '#D8C8A0', roughness: 1, map: N.NT.detail }), sacks = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.5, 4, 10), sackM); s.position.set(2.0 + (i % 3) * 0.7, 0.38 + Math.floor(i / 3) * 0.55, -0.4 + (i % 2) * 0.2); s.rotation.set(0, 0.3 * i, Math.PI / 2 * 0.15); s.castShadow = true; g.add(s); sacks.push(s); }
  const mat = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24).rotateX(-Math.PI / 2), std({ color: '#8A6A3A', roughness: 1, map: M.thatch.map })); mat.position.y = 0.01; mat.receiveShadow = true; g.add(mat);
  g.userData.set = (k) => { heap.scale.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k)); sacks.forEach((s, i) => s.scale.setScalar(Math.max(0.001, clamp(k * 2 - i * 0.15)))); }; return g; }
export function village() {
  const g = new THREE.Group(), parts = {};
  const spots = [[70, -100, 0.15, 0, false], [84, -104, -0.1, 1, false], [100, -106, 0.05, 2, false], [116, -102, -0.2, 3, true], [92, -86, 3.1, 4, false], [108, -82, 2.9, 5, false], [124, -88, 3.3, 0, true], [86, -72, 3.0, 2, true], [116, -72, 3.2, 1, false], [128, -108, 0.2, 4, false], [66, -114, 0.1, 5, true]];
  parts.houses = spots.map(([x, z, r, wall, th], i) => { const h = house({ w: 6.2 + rnd(i) * 2, d: 5 + rnd(i * 3) * 1.4, h: 2.8 + rnd(i * 5) * 0.5, wall, thatch: th, seed: i }); h.position.set(x, H(x, z) - 0.1, z); h.rotation.y = r; g.add(h); return h; });
  parts.hayPts = [[58, -96], [62, -120], [130, -96], [138, -76], [52, -108], [104, -118]];
  parts.hay = parts.hayPts.map(([x, z], i) => { const s = haystack(0.8 + rnd(i) * 0.4); s.position.set(x, H(x, z) - 0.05, z); g.add(s); return s; });
  const hero = parts.houses[0]; parts.hero = hero;
  const rg = rangoli(2.6); { const v = V3(0, 0, 5.6).applyAxisAngle(V3(0, 1, 0), hero.rotation.y).add(hero.position); rg.position.set(v.x, H(v.x, v.z) + 0.03, v.z); g.add(rg); parts.rangoli = rg; }
  const tl = tulasi(); { const v = V3(-2.6, 0, 6.2).applyAxisAngle(V3(0, 1, 0), hero.rotation.y).add(hero.position); tl.position.set(v.x, H(v.x, v.z), v.z); g.add(tl); }
  const gh = grainHeap(); { const v = V3(2.8, 0, 7.6).applyAxisAngle(V3(0, 1, 0), hero.rotation.y).add(hero.position); gh.position.set(v.x, H(v.x, v.z), v.z); gh.rotation.y = hero.rotation.y; g.add(gh); parts.grain = gh; }
  // pond + lotus
  const [px, pz, pr] = N.POND, pw = new THREE.Mesh(new THREE.CircleGeometry(pr - 1.2, 48).rotateX(-Math.PI / 2), waterMat('#4E6E5A', { normal: 0.25 })); pw.position.set(px, -0.25, pz); pw.receiveShadow = true; g.add(pw); parts.pond = pw;
  const padT = canvasTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#4E8A3A'; c.beginPath(); c.moveTo(w / 2, h / 2); c.arc(w / 2, h / 2, w / 2 - 2, 0.25, TAU - 0.05); c.closePath(); c.fill(); c.strokeStyle = 'rgba(30,60,20,0.6)'; c.lineWidth = 2; for (let k = 0; k < 9; k++) { const a = 0.3 + (k / 9) * 5.9; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * 58, h / 2 + Math.sin(a) * 58); c.stroke(); } });
  const pads = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), std({ map: padT, transparent: true, alphaTest: 0.3, roughness: 0.5 }), 60), mm = new THREE.Matrix4(), q = new THREE.Quaternion(); let np = 0;
  for (let i = 0; i < 60; i++) { const a = rnd(i * 3) * TAU, r = Math.sqrt(rnd(i * 7)) * (pr - 2.2); q.setFromAxisAngle(V3(0, 1, 0), rnd(i) * TAU); mm.compose(V3(px + Math.cos(a) * r, -0.22, pz + Math.sin(a) * r), q, V3(1, 1, 1).multiplyScalar(0.5 + rnd(i * 5) * 0.6)); pads.setMatrixAt(np++, mm); } pads.receiveShadow = true; g.add(pads);
  const petal = std({ color: '#F28AB0', roughness: 0.5, emissive: '#3A0A1A' });
  for (let i = 0; i < 9; i++) { const a = rnd(i * 13) * TAU, r = Math.sqrt(rnd(i * 17)) * (pr - 3), f = new THREE.Group(); for (let k = 0; k < 8; k++) { const pt = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(0.55, 1.4, 0.3), petal); pt.position.y = 0.14; pt.rotation.set(0.5, (k / 8) * TAU, 0, 'YXZ'); pt.position.x = Math.sin((k / 8) * TAU) * 0.06; pt.position.z = Math.cos((k / 8) * TAU) * 0.06; f.add(pt); }
    f.position.set(px + Math.cos(a) * r, -0.2, pz + Math.sin(a) * r); g.add(f); }
  parts.kites = kites(6); g.add(parts.kites);
  g.userData = parts; return g;
}

// ═════════ ground detail: bund grass, canal reeds / hyacinth ═════════
export function bundGrass() {
  const geoA = N.clumpGeo({ blades: 8, hgt: [0.22, 0.5], c0: '#2B4516', c1: '#8EB04A', seed: 3 }), geoB = N.clumpGeo({ blades: 6, hgt: [0.35, 0.8], lean: [0.1, 0.5], c0: '#34501C', c1: '#A8B860', seed: 9 });
  const mat = N.vegMat({ sway: 0.25 }), g = new THREE.Group();
  const ok = (x, z, i) => { const fm = N.fieldMask(x, z); if (N.branchMask(x, z) > 0.2) { const h = H(x, z); return h > 0.4 ? 0.9 + rnd(i) * 0.5 : 0; }
    if (Math.abs(x - N.canalX(z)) > 7 && Math.abs(x - N.canalX(z)) < 12 && z < -40) return 0.9 + rnd(i) * 0.5;
    if (fm < 0.5) return N.villageMask(x, z) > 0.5 && rnd(i * 3) < 0.25 ? 0.8 : 0; const bx = Math.abs(((x + 1000) % 26) - 13), bz = Math.abs(((z + 1000) % 18) - 9); return bx > 12.0 || bz > 8.0 ? 0.8 + rnd(i) * 0.5 : 0; };
  g.add(N.instOnTerrain(geoA, mat, N.scatter(32000, [DENSE.x0 - 40, DENSE.x1 + 30, DENSE.z0 - 20, DENSE.z1 + 8], ok, 5)));
  g.add(N.instOnTerrain(geoB, mat, N.scatter(10000, [DENSE.x0 - 40, DENSE.x1 + 30, DENSE.z0 - 20, DENSE.z1 + 8], ok, 17)));
  return g;
}
export function canalReeds() {
  const geo = N.clumpGeo({ blades: 9, hgt: [0.8, 1.7], lean: [0.05, 0.35], w: 0.028, segs: 4, c0: '#3E4A22', c1: '#B0B070', seed: 5, spread: 0.25 });
  const ok = (x, z, i) => { const h = H(x, z); if (h > 0.0 || h < -1.6) return 0; const nearC = Math.abs(Math.abs(x - N.canalX(z)) - 5.2) < 1.2 && z < -40, nearB = N.BRANCH_Z.some((zb) => Math.abs(Math.abs(z - zb) - 2.6) < 0.8); return (nearC || nearB) && rnd(i * 4.1) < 0.5 ? 0.5 + rnd(i) * 0.5 : 0; };
  const reeds = N.instOnTerrain(geo, N.vegMat({ sway: 0.12 }), N.scatter(9000, [-120, 200, -330, -40], ok, 41), { yOff: -0.05 });
  // hyacinth mats floating at the canal edges
  const hy = N.clumpGeo({ blades: 7, hgt: [0.12, 0.25], lean: [0.6, 1.1], w: 0.06, segs: 2, c0: '#2E5A22', c1: '#5E9A3A', seed: 8, spread: 0.2 });
  const ok2 = (x, z, i) => { const nearC = Math.abs(Math.abs(x - N.canalX(z)) - 4.0) < 0.9 && z < -40; return nearC && fbm2(x * 3, z * 3) > 0 ? 0.9 + rnd(i) * 0.6 : 0; };
  const pts = N.scatter(4000, [-60, 20, -330, -40], ok2, 61); const hyM = N.instOnTerrain(hy, N.vegMat({ sway: 0.02 }), pts);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(); pts.forEach(([x, z, sc, ry], i) => { q.setFromAxisAngle(V3(0, 1, 0), ry); s.setScalar(sc); m.compose(V3(x, -0.95, z), q, s); hyM.setMatrixAt(i, m); }); }
  const g = new THREE.Group(); g.add(reeds, hyM); g.userData.hy = hyM; return g;
}

// ═════════ weather: rain streaks, splash rings, ground mist ═════════
export function rain(n = 7000) {
  const pos = new Float32Array(n * 6), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: '#D8E2EA', transparent: true, opacity: 0.35, depthWrite: false }), ls = new THREE.LineSegments(geo, mat); ls.frustumCulled = false;
  ls.userData.update = (t, c, k = 1, wind = 0, box = 26) => { ls.visible = k > 0.01; if (!ls.visible) return; mat.opacity = 0.38 * Math.min(1, k); const m = Math.floor(n * Math.min(1, k)); geo.setDrawRange(0, m * 2);
    for (let i = 0; i < m; i++) { const range = 22, ph = (t * 15 + rnd(i) * range) % range, x = c.x + (rnd(i * 3) - 0.5) * box * 2 - wind * ph * 0.6, y = c.y + 18 - ph, z = c.z + (rnd(i * 7) - 0.5) * box * 2, L = 0.55 + rnd(i * 9) * 0.35;
      pos.set([x, y, z, x - wind * L * 0.6, y + L, z], i * 6); } geo.attributes.position.needsUpdate = true; };
  return ls;
}
export function splashes(n = 900) {
  const tex = canvasTex(64, 64, (g) => { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.stroke(); });
  const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.45, color: '#DCE6EC' }), n); inst.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  inst.userData.update = (t, c, y, k = 1, box = 14) => { inst.visible = k > 0.01; if (!inst.visible) return; inst.material.opacity = 0.5 * Math.min(1, k);
    for (let i = 0; i < n; i++) { const life = 0.55, ph = ((t + rnd(i) * life * 7) % life) / life, cyc = Math.floor((t + rnd(i) * life * 7) / life), x = c.x + (rnd(i * 3 + cyc * 0.37) - 0.5) * box * 2, z = c.z + (rnd(i * 5 + cyc * 0.71) - 0.5) * box * 2;
      s.setScalar(0.05 + ph * 0.32); m.compose(V3(x, y + 0.01, z), q, s); inst.setMatrixAt(i, m); } inst.instanceMatrix.needsUpdate = true; };
  return inst;
}
export function mist(n = 40) {
  N.makeTex(); const g = new THREE.Group(), mats = [];
  for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: N.NT.cloud, transparent: true, depthWrite: false, opacity: 0.5, color: '#F4F2EE' }); mats.push(m); const s = new THREE.Sprite(m); g.add(s); }
  g.userData.update = (t, c, k = 1, spread = 90) => { g.visible = k > 0.01; mats.forEach((m) => (m.opacity = 0.55 * k));
    g.children.forEach((s, i) => { const a = rnd(i * 3) * TAU, r = 8 + rnd(i * 7) * spread; s.position.set(c.x + Math.cos(a) * r + Math.sin(t * 0.07 + i) * 4 + t * 0.4, c.y + 0.8 + rnd(i * 5) * 4.5, c.z + Math.sin(a) * r); s.scale.set(30 + rnd(i) * 40, 5 + rnd(i * 2) * 5, 1); }); };
  return g;
}
export { board };
