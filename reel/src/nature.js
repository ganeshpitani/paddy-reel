// GODAVARI VALLEY — a natural world built from code: heightmapped terrain (river channel, sandbars, banks, paddy plots
// with bunds, a canal, wooded hills, coast), instanced trees / grass / reeds / paddy / rocks, clouds, birds, the river
// ribbons + sea, the Dowleswaram anicut, the head sluice, Kallanai boulder weir and a gopuram. All deterministic in t.
import * as THREE from 'three';
import { rnd, clamp, lerp } from './core/lib.js';
import { canvasTex, V3, TEX, textures, waterMat } from './world.js';

const TAU = Math.PI * 2;
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v) * 2 - 1;
}
export function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, y * f - i * 9.1); f *= 2.03; a *= 0.5; } return s; }
const std = (o) => new THREE.MeshStandardMaterial(o);
const col = (h) => new THREE.Color(h);

// ═════════ Konaseema Delta layout ═════════
export const RW = 44;                                   // river half-width (m)
export const zc = (x) => 16 * Math.sin(x * 0.006 + 0.5) + 6 * Math.cos(x * 0.015);   // Konaseema river curve
export const canalX = (z) => -22 + 12 * Math.sin((z + 45) * 0.012);                  // main Konaseema canal winding north
export const BRANCH_Z = -132;                           // east-west distributary branch canal
export const SEA = -1.7, WEIR_X = 0;
export const WEIR_Z0 = zc(0) - RW - 10, WEIR_Z1 = zc(0) + RW + 10;
export const KAL_X = -300;
export const fieldMask = (x, z) => ss(-56, -72, z) * ss(-612, -584, z) * ss(-440, -420, x) * ss(400, 380, x) * (1 - villageMask(x, z)) * (1 - ss(10, 6, Math.abs(x - canalX(z)))) * (1 - ss(5.5, 3.2, Math.abs(z - BRANCH_Z)) * ss(-180, -160, x) * ss(140, 120, x));
export function villageMask(x, z) { const dx = Math.max(0, Math.abs(x + 96) - 30), dz = Math.max(0, Math.abs(z + 90) - 22); return ss(7, 0, Math.hypot(dx, dz)); }
const plotId = (x, z) => [Math.floor((x + 1000) / 26), Math.floor((z + 1000) / 18)];

export function ground(x, z) {
  const dz = z - zc(x);
  let g = 0.55 + fbm(x * 0.01, z * 0.01, 4) * 0.9 + fbm(x * 0.07 + 11, z * 0.07, 3) * 0.12;
  const fm = fieldMask(x, z);
  if (fm > 0) {
    g = lerp(g, 0.42 + fbm(x * 0.004, z * 0.004, 2) * 0.05, fm);
    const bx = Math.abs(((x + 1000) % 26) - 13), bz = Math.abs(((z + 1000) % 18) - 9);
    g += 0.36 * Math.max(ss(12.1, 12.9, bx), ss(8.1, 8.9, bz)) * fm;
  }
  g = lerp(g, 0.62 + fbm(x * 0.05, z * 0.05, 2) * 0.08, villageMask(x, z));
  g += ss(60, 420, dz) * (14 + 44 * (fbm(x * 0.005 + 3, z * 0.005, 5) * 0.5 + 0.5));            // southern wooded hills
  g += ss(-640, -900, z) * (40 + 80 * (fbm(x * 0.003, z * 0.003 + 7, 5) * 0.5 + 0.5));          // far northern hills
  g += ss(-600, -1100, x) * 30 * (fbm(x * 0.004 + 1, z * 0.004, 4) * 0.5 + 0.5) * ss(40, 140, Math.abs(dz)); // west: Papikondalu-ish gorge walls
  g -= ss(470, 760, x) * 7.5;                                                                     // coast
  return g;
}
export function height(x, z) {
  const d = Math.abs(z - zc(x));
  const bars = Math.max(0, fbm(x * 0.018 + 5, z * 0.035 + 2, 3) + 0.06) * 3.1 * ss(RW + 2, RW - 14, d);
  const bed = -3.6 + bars + fbm(x * 0.12, z * 0.12, 2) * 0.14;
  let h = lerp(bed, ground(x, z), ss(RW - 8, RW + 9, d));
  if (z < zc(x) - RW + 12) {                                                                      // canal + its levees
    const cd = Math.abs(x - canalX(z)), on = ss(-36, -50, z) * ss(-640, -620, z);
    h += 0.75 * ss(13, 9.5, cd) * ss(4.6, 7.2, cd) * on;
    h = lerp(h, -2.4, ss(7.2, 4.4, cd) * ss(-30, -44, z) * ss(-640, -620, z));
    // lateral branch canal at BRANCH_Z
    const bd = Math.abs(z - BRANCH_Z), bon = ss(-175, -155, x) * ss(135, 115, x);
    h = lerp(h, -1.7, ss(4.5, 2.4, bd) * bon);
  }
  return h;
}
const slopeAt = (x, z) => Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2;

// ═════════ textures ═════════
export const NT = {};
function makeTex() {
  if (NT.detail) return NT;
  NT.detail = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#E6E6E6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 150 + rnd(i * 1.7) * 105 | 0; g.fillStyle = `rgba(${v},${v},${v},${0.25 + rnd(i + 3) * 0.3})`; const r = 0.8 + rnd(i + 7) * 3.2; g.fillRect(rnd(i) * w, rnd(i + 99) * h, r, r * (0.6 + rnd(i + 5))); }
    for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(90,90,90,${0.08 + rnd(i * 3) * 0.12})`; g.lineWidth = 1 + rnd(i) * 2; g.beginPath(); const x = rnd(i * 5) * w, y = rnd(i * 7) * h; g.moveTo(x, y); g.lineTo(x + (rnd(i + 1) - 0.5) * 30, y + (rnd(i + 2) - 0.5) * 30); g.stroke(); }
  }, { repeat: [1, 1] });
  NT.crack = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 230; i++) {
      let x = rnd(i * 3.3) * w, y = rnd(i * 5.1) * h, a = rnd(i * 7.7) * TAU; const n = 6 + (rnd(i) * 12 | 0);
      g.strokeStyle = `rgba(60,42,26,${0.55 + rnd(i + 1) * 0.4})`; g.lineCap = 'round';
      for (let k = 0; k < n; k++) { const l = 14 + rnd(i * 13 + k) * 36, nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; g.lineWidth = Math.max(1, 5.5 - k * 0.4); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += (rnd(i * 17 + k) - 0.5) * 1.6; }
    }
  }, { repeat: [1, 1], srgb: false });
  NT.leaf = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = 22 + rnd(i * 2.1) * (w - 44), y = 22 + rnd(i * 3.7) * (h - 44), a = rnd(i * 5.3) * TAU, l = 14 + rnd(i) * 12, al = 0.5 + rnd(i * 9.1) * 0.5;
      const gr = 70 + rnd(i + 4) * 70 | 0; g.fillStyle = `rgba(${gr * 0.55 | 0},${gr + 30},${gr * 0.35 | 0},${al})`;
      g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, l, l * 0.42, 0, 0, TAU); g.fill();
      g.strokeStyle = `rgba(30,50,20,${al})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore();
    }
  }, { repeat: null });
  NT.leaf.wrapS = NT.leaf.wrapT = THREE.ClampToEdgeWrapping;
  NT.masonry = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7E766A'; g.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) { let x = -(r % 2) * 40; while (x < w) { const bw = 70 + rnd(r * 31 + x) * 60, v = rnd(r * 7 + x * 0.3); g.fillStyle = `rgb(${150 + v * 50 | 0},${140 + v * 45 | 0},${122 + v * 40 | 0})`; g.fillRect(x + 3, r * rh + 3, bw - 6, rh - 6);
      for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(60,55,45,${rnd(k + x + r) * 0.18})`; g.fillRect(x + 3 + rnd(k * 3 + x) * (bw - 8), r * rh + 3 + rnd(k * 5 + r) * (rh - 8), 3, 3); } x += bw; } }
    const gr = g.createLinearGradient(0, h * 0.55, 0, h); gr.addColorStop(0, 'rgba(40,50,30,0)'); gr.addColorStop(1, 'rgba(40,50,30,0.45)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { repeat: [1, 1] });
  NT.foam = canvasTex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const x = rnd(i) * w, y = rnd(i + 50) * h, l = 20 + rnd(i + 9) * 90; g.strokeStyle = `rgba(255,255,255,${0.15 + rnd(i * 3) * 0.45})`; g.lineWidth = 1 + rnd(i * 7) * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd(i + 2) - 0.5) * 6, y + l); g.stroke(); }
  }, { repeat: [1, 1] });
  NT.cloud = canvasTex(512, 256, (g, w, h) => {
    for (let i = 0; i < 46; i++) { const x = w * (0.18 + rnd(i) * 0.64), y = h * (0.42 + (rnd(i + 3) - 0.5) * 0.36 - Math.sin((x / w) * Math.PI) * 0.12), r = 30 + rnd(i + 7) * 60;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); const sh = y > h * 0.5 ? 228 : 255; gr.addColorStop(0, `rgba(${sh},${sh},${sh + 2},0.55)`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  });
  NT.bird = canvasTex(128, 64, (g) => { g.fillStyle = '#1A1612'; g.beginPath(); g.moveTo(4, 26); g.quadraticCurveTo(34, 8, 62, 34); g.quadraticCurveTo(94, 8, 124, 26); g.quadraticCurveTo(92, 20, 64, 42); g.quadraticCurveTo(36, 20, 4, 26); g.fill(); });
  return NT;
}

// ═════════ terrain ═════════
export const TER = { uGreen: { value: 1 }, tCrack: { value: null } };
export function terrain({ nx = 460, nz = 380, X = 1800, Z = 1400, cz = -40 } = {}) {
  makeTex(); TER.tCrack.value = NT.crack;
  const g = new THREE.PlaneGeometry(2, 2, nx, nz); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, n = p.count, warp = (u, S) => S * (0.2 * u + 0.8 * Math.sign(u) * Math.abs(u) ** 2.6);
  const cL = new Float32Array(n * 3), cD = new Float32Array(n * 3), ck = new Float32Array(n), uv = new Float32Array(n * 2);
  const C = { sand: col('#C7AE84'), wet: col('#8C7756'), grass: col('#5C7C32'), grass2: col('#7A9440'), dryG: col('#B89E6A'), dryG2: col('#A48A5A'),
    f1: col('#5FA032'), f2: col('#8DB840'), f3: col('#4A8A2A'), f4: col('#C8B458'), fDry: col('#BFA37A'), bund: col('#6B8A3A'), bundDry: col('#A3875E'),
    mud: col('#86694A'), forest: col('#3A5826'), forest2: col('#4F6E2E'), forestDry: col('#8A7550'), rock: col('#7E7466'), canal: col('#6A5640'), beach: col('#D8C59C') };
  const tmp = new THREE.Color(), tmp2 = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = warp(p.getX(i), X), z = cz + warp(p.getZ(i), Z), h = height(x, z); p.setXYZ(i, x, h, z); uv[i * 2] = x / 3.2; uv[i * 2 + 1] = z / 3.2;
    const sl = slopeAt(x, z), dz = z - zc(x), d = Math.abs(dz), fm = fieldMask(x, z), vm = villageMask(x, z), nn = fbm(x * 0.05, z * 0.05, 3) * 0.5 + 0.5;
    let L, D, k = 0;
    // base: grass / forest by distance from the river
    const hill = ss(70, 220, dz) + ss(-640, -760, z);
    L = tmp.copy(C.grass).lerp(C.grass2, nn).lerp(tmp2.copy(C.forest).lerp(C.forest2, nn), clamp(hill)).clone();
    D = tmp.copy(C.dryG).lerp(C.dryG2, nn).lerp(C.forestDry, clamp(hill) * 0.8).clone(); k = 0.55 * (1 - clamp(hill));
    if (fm > 0.01) {
      const [ix, iz] = plotId(x, z), r = h2(ix, iz), plot = r < 0.4 ? C.f1 : r < 0.68 ? C.f2 : r < 0.9 ? C.f3 : C.f4;
      const bx = Math.abs(((x + 1000) % 26) - 13), bz = Math.abs(((z + 1000) % 18) - 9), bund = Math.max(ss(11.8, 12.7, bx), ss(7.8, 8.7, bz));
      const fl = plot.clone().lerp(C.bund, bund).multiplyScalar(0.92 + nn * 0.16), fd = C.fDry.clone().lerp(C.bundDry, bund).multiplyScalar(0.92 + nn * 0.14);
      L.lerp(fl, fm); D.lerp(fd, fm); k = lerp(k, 1 - bund * 0.6, fm);
    }
    if (vm > 0.01) { L.lerp(C.mud, vm * 0.85); D.lerp(C.mud, vm * 0.85); k *= 1 - vm * 0.5; }
    // river bank → sand → wet sand
    const sandK = ss(0.15, -0.9, h) * ss(RW + 16, RW - 2, d);
    L.lerp(tmp.copy(C.sand).multiplyScalar(0.94 + nn * 0.12), sandK); D.lerp(tmp.copy(C.sand).multiplyScalar(1.02 + nn * 0.1), sandK); k *= 1 - sandK;
    const wetK = ss(-1.6, -2.6, h) * ss(RW + 4, RW - 6, d); L.lerp(C.wet, wetK); D.lerp(C.wet, wetK * 0.6);
    // canal bed
    const cK = ss(-0.8, -2.0, h) * ss(10, 5, Math.abs(x - canalX(z))) * ss(-36, -50, z); L.lerp(C.canal, cK); D.lerp(C.canal, cK); k *= 1 - cK * 0.4;
    // coast beach
    const bK = ss(430, 520, x) * ss(1.4, -0.6, h); L.lerp(C.beach, bK); D.lerp(C.beach, bK);
    // steep rock faces
    const rK = ss(0.55, 1.1, sl); L.lerp(C.rock, rK); D.lerp(C.rock, rK);
    L.toArray(cL, i * 3); D.toArray(cD, i * 3); ck[i] = clamp(k);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cL, 3)); g.setAttribute('cDry', new THREE.BufferAttribute(cD, 3)); g.setAttribute('aCrack', new THREE.BufferAttribute(ck, 1)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = std({ vertexColors: true, map: NT.detail, roughness: 0.94, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGreen = TER.uGreen; sh.uniforms.tCrack = TER.tCrack;
    sh.vertexShader = 'attribute vec3 cDry; attribute float aCrack; uniform float uGreen; varying float vCrack; varying vec2 vW;\n' +
      sh.vertexShader.replace('#include <color_vertex>', 'vColor = mix(cDry, color.rgb, uGreen); vCrack = aCrack * (1.0 - uGreen); vW = position.xz;');
    sh.fragmentShader = 'uniform sampler2D tCrack; varying float vCrack; varying vec2 vW;\n' +
      sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float ck = texture2D(tCrack, vW * 0.09).r * texture2D(tCrack, vW * 0.031 + 0.37).r; diffuseColor.rgb *= mix(1.0, 0.35 + 0.65 * ck, vCrack); diffuseColor.rgb *= 1.12;');
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.castShadow = false; return mesh;
}

// ═════════ shared wind for vegetation ═════════
export const VEG = { uTime: { value: 0 }, uGreen: { value: 1 }, uGrow: { value: 1 }, uWind: { value: 1 } };
export const PADDY = { value: 1 };
export const PADDY_GOLD = { value: 0 };
export const PADDY_LODGE = { value: 0 };
function vegMat({ map = null, alphaTest = 0, rough = 0.8, sway = 0.25, dry = true, grow = false, side = THREE.DoubleSide, growU = null, isPaddy = false } = {}) {
  const m = std({ vertexColors: true, map, alphaTest, roughness: rough, side });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: VEG.uTime, uGreen: VEG.uGreen, uGrow: growU || VEG.uGrow, uWind: VEG.uWind, uGold: PADDY_GOLD, uLodge: PADDY_LODGE });
    sh.vertexShader = 'uniform float uTime, uGrow, uWind, uLodge;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${grow ? 'transformed.y *= uGrow;' : ''}
      vec4 wp0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float hh = max(transformed.y, 0.0);
      float sw = (sin(uTime * 1.6 + wp0.x * 0.21 + wp0.z * 0.17) * 0.6 + sin(uTime * 3.7 + wp0.x * 0.9) * 0.25) * uWind;
      transformed.x += sw * hh * hh * ${sway.toFixed(3)}; transformed.z += sw * hh * hh * ${(sway * 0.5).toFixed(3)};
      ${isPaddy ? 'transformed.x += hh * uLodge * 0.88; transformed.y *= (1.0 - 0.58 * uLodge);' : ''}`);
    if (dry) sh.fragmentShader = 'uniform float uGreen, uGold;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); vec3 dryc = vec3(1.32, 1.02, 0.6) * (lum * 1.35 + 0.05);
      diffuseColor.rgb = mix(dryc, diffuseColor.rgb, uGreen);
      ${isPaddy ? 'vec3 goldc = vec3(1.18, 0.86, 0.20) * (0.48 + lum * 0.88); diffuseColor.rgb = mix(diffuseColor.rgb, goldc, uGold);' : ''}`);
  };
  return m;
}

// ═════════ blade clumps (grass, reeds, paddy) ═════════
function clumpGeo({ blades = 7, hgt = [0.35, 0.7], lean = [0.2, 0.6], w = 0.022, segs = 3, c0 = '#2E4A18', c1 = '#8FB04A', seed = 0, spread = 0.12 }) {
  const pos = [], cl = [], idx = []; let base = 0;
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * TAU + rnd(b + seed) * 0.9, ln = lean[0] + rnd(b + 3 + seed) * (lean[1] - lean[0]), H = hgt[0] + rnd(b + 9 + seed) * (hgt[1] - hgt[0]);
    const ox = Math.cos(a + 1) * spread * rnd(b + seed * 2), oz = Math.sin(a + 1) * spread * rnd(b + 5 + seed);
    for (let s = 0; s <= segs; s++) { const k = s / segs, r = Math.sin(ln) * H * k * k, y = H * k * Math.cos(ln * k * 0.6), x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r, ww = w * (1 - k * 0.92);
      pos.push(x - Math.sin(a) * ww, y, z + Math.cos(a) * ww, x + Math.sin(a) * ww, y, z - Math.cos(a) * ww);
      const c = col(c0).lerp(col(c1), k * (0.8 + rnd(b + seed) * 0.3)); cl.push(c.r, c.g, c.b, c.r, c.g, c.b); }
    for (let s = 0; s < segs; s++) { const o = base + s * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    base += (segs + 1) * 2;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals();
  // normals of grass blades: point mostly up so they light like a lawn, not like paper strips
  const nr = g.attributes.normal; for (let i = 0; i < nr.count; i++) { const v = V3(nr.getX(i) * 0.35, 1, nr.getZ(i) * 0.35).normalize(); nr.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
/** scatter instances: pts = [[x,z,s,ry]] → InstancedMesh sitting on the terrain */
function instOnTerrain(geo, mat, pts, { cast = false, yOff = 0 } = {}) {
  const inst = new THREE.InstancedMesh(geo, mat, pts.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  pts.forEach(([x, z, sc, ry, sy], i) => { q.setFromAxisAngle(V3(0, 1, 0), ry); s.set(sc, sc * (sy || 1), sc); m.compose(V3(x, height(x, z) + yOff, z), q, s); inst.setMatrixAt(i, m); });
  inst.castShadow = cast; inst.receiveShadow = true; inst.frustumCulled = false; return inst;
}
function scatter(n, [x0, x1, z0, z1], ok, seed = 0) {
  const pts = []; for (let i = 0, tries = 0; pts.length < n && tries < n * 30; tries++, i++) {
    const x = x0 + rnd(i * 1.37 + seed) * (x1 - x0), z = z0 + rnd(i * 2.71 + seed + 0.5) * (z1 - z0), r = ok(x, z, i);
    if (r) pts.push([x, z, typeof r === 'number' ? r : 1, rnd(i * 5.3 + seed) * TAU]);
  } return pts;
}

export function grass() {
  const g = new THREE.Group();
  const geoA = clumpGeo({ blades: 8, hgt: [0.25, 0.62], c0: '#2B4516', c1: '#94B04C', seed: 1 }), geoB = clumpGeo({ blades: 6, hgt: [0.4, 0.95], lean: [0.1, 0.45], c0: '#34501C', c1: '#B0B860', seed: 7 });
  const mat = vegMat({ sway: 0.22, grow: true });
  const okBank = (x, z, i) => { const h = height(x, z), d = Math.abs(z - zc(x)); if (h < -0.35 || fieldMask(x, z) > 0.3 || slopeAt(x, z) > 0.55) return 0; if (Math.abs(x - canalX(z)) < 8.5 && z < -36) return 0;
    const dens = ss(RW + 70, RW + 8, d) * (0.55 + 0.45 * (fbm(x * 0.06, z * 0.06, 2) * 0.5 + 0.5)) + villageMask(x, z) * 0.15; return rnd(i * 9.7) < dens ? 0.8 + rnd(i) * 0.6 : 0; };
  g.add(instOnTerrain(geoA, mat, scatter(26000, [-150, 120, -150, 130], okBank, 3)));
  g.add(instOnTerrain(geoB, mat, scatter(9000, [-150, 120, -150, 130], okBank, 11)));
  // the Kallanai reach gets its own lawn
  g.add(instOnTerrain(geoA, mat, scatter(9000, [KAL_X - 70, KAL_X + 70, -110, 130], okBank, 21)));
  return g;
}
export function reeds() {
  const geo = clumpGeo({ blades: 9, hgt: [1.0, 2.1], lean: [0.05, 0.3], w: 0.03, segs: 4, c0: '#3E4A22', c1: '#B8B070', seed: 5, spread: 0.25 });
  const ok = (x, z, i) => { const h = height(x, z), d = Math.abs(z - zc(x)); if (h < -2.0 || h > 0.4 || d < RW - 10) return 0; if (x > -110 && x < 40) return 0; if (Math.abs(x - KAL_X) < 45) return 0; return rnd(i * 4.1) < 0.6 ? 0.5 + rnd(i) * 0.5 : 0; };
  return instOnTerrain(geo, vegMat({ sway: 0.12 }), scatter(7000, [-420, 260, -70, 80], ok, 31), { yOff: -0.05 });
}
/** paddy: rows of tufts in the plots near the site; VEG.uGrow scales them (0.05 seedlings … 1 full) */
export function paddyPlots({ x0 = -96, x1 = 36, z0 = -178, z1 = -64, step = 0.62 } = {}) {
  const geo = clumpGeo({ blades: 6, hgt: [0.5, 0.82], lean: [0.12, 0.42], w: 0.018, segs: 3, c0: '#2F5A1E', c1: '#A2C850', seed: 13, spread: 0.06 });
  const pts = []; let i = 0;
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step * 0.85) {
    i++; const jx = x + (rnd(i) - 0.5) * 0.12, jz = z + (rnd(i + 7) - 0.5) * 0.12; if (fieldMask(jx, jz) < 0.85) continue;
    const bx = Math.abs(((jx + 1000) % 26) - 13), bz = Math.abs(((jz + 1000) % 18) - 9); if (bx > 11.9 || bz > 7.9) continue;
    pts.push([jx, jz, 0.85 + rnd(i * 3) * 0.35, rnd(i * 5) * TAU]);
  }
  const mat = vegMat({ sway: 0.3, grow: true, growU: PADDY, isPaddy: true }); return instOnTerrain(geo, mat, pts);
}

// ═════════ trees (instanced; leaf cards + crown core + wood) ═════════
function limb(a, b, r0, r1, c) { const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, 7, 1, true); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); return paint(g, c); }
function paint(g, c, jitter = 0, seed = 0) { const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = col(c); for (let i = 0; i < n; i++) { const k = 1 + (rnd(i + seed) - 0.5) * jitter; a.set([cc.r * k, cc.g * k, cc.b * k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function mergeG(geos) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g)); const n = parts.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of parts) { if (!g.attributes.normal) g.computeVertexNormals(); const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) cl.set(g.attributes.color.array, o * 3); else cl.fill(1, o * 3, (o + c) * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('color', new THREE.BufferAttribute(cl, 3)); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return m;
}
const KINDS = {
  neem: { H: 8, crown: 4.2, lift: 0.62, br: 5, cl: 9, cards: 11, wood: '#5A4636', flat: 0.8 },
  banyan: { H: 9, crown: 6.5, lift: 0.55, br: 7, cl: 13, cards: 11, wood: '#6A5A48', flat: 0.55 },
  tall: { H: 14, crown: 3.0, lift: 0.7, br: 4, cl: 7, cards: 10, wood: '#7A6A58', flat: 1.3 },
  bush: { H: 1.6, crown: 1.3, lift: 0.25, br: 3, cl: 5, cards: 9, wood: '#4A3A2A', flat: 0.8 },
};
function treeGeos(kind, seed) {
  const K = KINDS[kind], wood = [], cards = [], cores = [], top = V3((rnd(seed) - 0.5) * 0.8, K.H * K.lift, (rnd(seed + 1) - 0.5) * 0.8);
  const rT = Math.max(0.08, K.H * 0.028); wood.push(limb(V3(0, -0.3, 0), V3(top.x * 0.4, K.H * K.lift * 0.5, top.z * 0.4), rT * 1.25, rT, K.wood), limb(V3(top.x * 0.4, K.H * K.lift * 0.5, top.z * 0.4), top, rT, rT * 0.75, K.wood));
  const ends = [];
  for (let b = 0; b < K.br; b++) { const a = (b / K.br) * TAU + rnd(seed + b) * 0.8, up = 0.4 + rnd(seed + b + 9) * 0.6, L = K.crown * (0.6 + rnd(seed + b * 3) * 0.5);
    const e = top.clone().add(V3(Math.cos(a) * L * 0.8, L * up * 0.75, Math.sin(a) * L * 0.8)); wood.push(limb(top, e, rT * 0.7, rT * 0.25, K.wood)); ends.push(e); }
  const cc = top.clone().add(V3(0, K.crown * 0.55 * K.flat, 0)); for (let c = 0; c < K.cl - K.br; c++) { const a = rnd(seed + c * 7) * TAU, r = K.crown * 0.55 * rnd(seed + c * 11) ** 0.5; ends.push(cc.clone().add(V3(Math.cos(a) * r, (rnd(seed + c * 13) - 0.3) * K.crown * 0.45 * K.flat, Math.sin(a) * r))); }
  ends.forEach((e, ci) => {
    const R = K.crown * (0.42 + rnd(seed + ci * 5) * 0.22);
    const core = new THREE.IcosahedronGeometry(R * 0.78, 1); core.scale(1, 0.8 * K.flat + 0.1, 1); core.translate(e.x, e.y, e.z); paint(core, '#22381A', 0.25, ci); cores.push(core);
    for (let k = 0; k < K.cards; k++) {
      const pl = new THREE.PlaneGeometry(R * 1.35, R * 1.35), dir = V3(rnd(seed + ci * 31 + k) - 0.5, (rnd(seed + ci * 17 + k * 3) - 0.35) * K.flat, rnd(seed + ci * 7 + k * 5) - 0.5).normalize();
      pl.rotateX(rnd(k + ci) * TAU); pl.rotateY(rnd(k * 3 + ci) * TAU); pl.rotateZ(rnd(k * 5 + ci) * TAU);
      const c = e.clone().addScaledVector(dir, R * (0.45 + rnd(k + ci * 3) * 0.45)); pl.translate(c.x, c.y, c.z);
      // fake AO: darker low + inner, lighter on the sun-facing top
      const n = pl.attributes.position.count, cl = new Float32Array(n * 3), base = col('#6E9A3E').lerp(col('#A8C060'), rnd(ci + k * 0.3) * 0.5);
      for (let i = 0; i < n; i++) { const y = pl.attributes.position.getY(i), ao = clamp(0.5 + (y - top.y) / (K.crown * 1.6 + 0.01) * 0.8, 0.35, 1.15); cl.set([base.r * ao, base.g * ao, base.b * ao], i * 3); }
      pl.setAttribute('color', new THREE.BufferAttribute(cl, 3)); cards.push(pl);
    }
  });
  return { wood: mergeG(wood), cards: mergeG(cards), core: mergeG(cores) };
}
export const TREE = { leafMats: [], coreMats: [] };
/** a forest of one kind; pts = [[x,z,scale,ry]] */
export function trees(kind, pts, seed = 0) {
  makeTex(); const G = treeGeos(kind, seed * 13 + 1), g = new THREE.Group();
  const leafM = vegMat({ map: NT.leaf, alphaTest: 0.45, sway: 0.006, rough: 0.75 }); leafM.userData.base = 0.45;
  const coreM = vegMat({ sway: 0.006, rough: 0.9, side: THREE.FrontSide }); const woodM = std({ vertexColors: true, roughness: 0.92, map: NT.detail });
  TREE.leafMats.push(leafM); TREE.coreMats.push(coreM);
  const mk = (geo, mat, cast) => { const i = instOnTerrain(geo, mat, pts, { cast, yOff: -0.1 });
    if (mat.map) i.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: 0.5 });
    const c = new THREE.Color(); pts.forEach((p, k) => { c.setHSL(0.22 + (rnd(k * 3 + seed) - 0.5) * 0.06, 0.45 + rnd(k) * 0.2, 0.42 + rnd(k * 7) * 0.12); i.setColorAt(k, mat === woodM ? c.setRGB(1, 1, 1) : c.multiplyScalar(2.1)); }); return i; };
  g.add(mk(G.wood, woodM, true), mk(G.core, coreM, true), mk(G.cards, leafM, true)); g.userData.parts = g.children; return g;
}
/** dry season: thin the canopy (alphaTest up), hide the dense cores */
export function setCanopy(green) { TREE.leafMats.forEach((m) => { m.alphaTest = lerp(0.9, 0.45, green); }); TREE.coreMats.forEach((m) => (m.visible = green > 0.5)); }

export function forestPoints() {
  const P = { neem: [], banyan: [], tall: [], bush: [] };
  const free = (x, z) => Math.hypot(x + 40, z + 63) > 26 && !(Math.abs(x - canalX(z)) < 13 && z < -30) && !(Math.abs(x - WEIR_X) < 26 && Math.abs(z - zc(x)) < RW + 34) && villageMask(x, z) < 0.6 && !(Math.abs(x - KAL_X) < 22 && Math.abs(z - zc(x)) < RW + 22);
  // river-bank belts
  for (let i = 0; i < 1100; i++) { const x = -1100 + rnd(i * 1.3) * 1560, side = rnd(i * 2.9) < 0.5 ? -1 : 1, d = RW + 12 + rnd(i * 4.1) ** 1.6 * 46, z = zc(x) + side * d;
    if (!free(x, z) || fieldMask(x, z) > 0.4 || height(x, z) < 0.1) continue; if (side < 0 && x > -170 && x < 70 && rnd(i * 3.9) < 0.85) continue; if (Math.abs(x - KAL_X) < 30 && side < 0) continue; const r = rnd(i * 7.7), k = r < 0.45 ? 'neem' : r < 0.6 ? 'banyan' : r < 0.82 ? 'tall' : 'bush'; P[k].push([x, z, 0.75 + rnd(i) * 0.55, rnd(i * 3) * TAU]); }
  // southern hills forest (clumpy)
  for (let i = 0; i < 4200; i++) { const x = -1300 + rnd(i * 1.9 + 7) * 2000, z = zc(x) + 92 + rnd(i * 3.3 + 1) ** 1.2 * 900; if (fbm(x * 0.012, z * 0.012, 3) < -0.12 || !free(x, z)) continue;
    const r = rnd(i * 5.1), k = r < 0.5 ? 'neem' : r < 0.75 ? 'tall' : r < 0.9 ? 'banyan' : 'bush'; P[k].push([x, z, 0.8 + rnd(i * 2) * 0.7, rnd(i) * TAU]); }
  // far north hills
  for (let i = 0; i < 1400; i++) { const x = -1300 + rnd(i * 2.3 + 3) * 1900, z = -650 - rnd(i * 1.1 + 5) * 600; if (fbm(x * 0.01, z * 0.01, 3) < -0.05) continue; P[rnd(i) < 0.6 ? 'neem' : 'tall'].push([x, z, 1 + rnd(i * 3) * 0.8, rnd(i) * TAU]); }
  // field-bund trees + village grove
  for (let i = 0; i < 260; i++) { const ix = Math.floor(rnd(i * 3.1) * 30) - 15, iz = Math.floor(rnd(i * 5.7) * 28) + 4, x = ix * 26 - 1000 % 26 + (rnd(i) < 0.5 ? 0 : 13), z = -iz * 18 - (1000 % 18);
    if (!free(x, z) || fieldMask(x + 3, z + 3) < 0.5 || (x > -110 && x < 40 && z > -180)) continue; P[rnd(i * 9) < 0.7 ? 'neem' : 'bush'].push([x, z, 0.8 + rnd(i) * 0.4, rnd(i * 2) * TAU]); }
  for (let i = 0; i < 10; i++) { const x = -96 + (rnd(i * 3) - 0.5) * 90, z = -90 + (rnd(i * 5) - 0.5) * 50; if (rnd(i * 7) < 0.5 && Math.abs(x + 96) < 12 && Math.abs(z + 90) < 8) continue; P[rnd(i) < 0.5 ? 'neem' : 'banyan'].push([x, z, 0.9 + rnd(i) * 0.3, rnd(i) * TAU]); }
  return P;
}

// ═════════ rocks ═════════
function rockGeo(seed, detail = 3) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, c = new Float32Array(p.count * 3);
  const base = col('#8A8274').lerp(col('#6E665A'), rnd(seed)), moss = col('#5A6E34'), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x * 1.3 + seed * 5, v.y * 1.3 + v.z * 0.9, 4), n2 = vnoise(v.x * 4 + seed, v.z * 4 - v.y * 2);
    const r = 1 + n * 0.42 + n2 * 0.06; v.multiplyScalar(r); v.y = v.y > 0 ? v.y * (0.62 + rnd(seed + 2) * 0.3) : v.y * 0.35; v.x *= 1 + rnd(seed + 3) * 0.4; p.setXYZ(i, v.x, v.y, v.z);
    const top = clamp(v.y * 1.6 + n2 * 0.5), cc = base.clone().multiplyScalar(0.85 + n * 0.3 + n2 * 0.1).lerp(moss, top * 0.55 * rnd(seed + 9)); c.set([cc.r, cc.g, cc.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
export function rocks() {
  makeTex(); const g = new THREE.Group(), mat = std({ vertexColors: true, roughness: 0.88, map: NT.detail });
  const bank = (x, z, i) => { const d = Math.abs(z - zc(x)), h = height(x, z); if (Math.abs(x - WEIR_X) < 16) return 0; if (d > RW + 6 || h > 0.3 || h < -3.2) return 0; return rnd(i * 3.3) < 0.5 ? 0.25 + rnd(i * 7) ** 2 * 1.4 : 0; };
  const hills = (x, z, i) => { const dz = z - zc(x); if (dz < 75 || slopeAt(x, z) < 0.12) return 0; return 0.8 + rnd(i * 5) ** 2 * 3.5; };
  for (let v = 0; v < 5; v++) {
    const pts = scatter(260, [-700, 420, -80, 90], bank, v * 101).concat(scatter(90, [-900, 600, 60, 700], hills, v * 37 + 5));
    pts.forEach((p) => p.push(0.55 + rnd(p[0]) * 0.5));
    const i = instOnTerrain(rockGeo(v), mat, pts, { cast: true, yOff: -0.15 }); g.add(i);
  }
  return g;
}
/** Kallanai: a curved weir of big unhewn boulders across the reach at KAL_X */
export function kallanai() {
  const mat = std({ vertexColors: true, roughness: 0.85, map: makeTex().detail }), g = new THREE.Group(), pts = [];
  const z0 = zc(KAL_X) - RW - 4, z1 = zc(KAL_X) + RW + 4;
  for (let row = 0; row < 3; row++) for (let i = 0; ; i++) { const z = z0 + i * (1.5 - row * 0.15) + row * 0.6; if (z > z1) break; const bow = Math.sin(((z - z0) / (z1 - z0)) * Math.PI) * 6;
    pts.push([KAL_X + bow + (row - 1) * 1.9 + (rnd(i + row * 99) - 0.5) * 0.6, z, 0.95 + rnd(i * 3 + row) * 0.7, rnd(i * 7 + row) * TAU, row]); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  for (let v = 0; v < 3; v++) { const mine = pts.filter((_, i) => i % 3 === v), inst = new THREE.InstancedMesh(rockGeo(20 + v), mat, mine.length);
    mine.forEach(([x, z, sc, ry, row], i) => { q.setFromEuler(new THREE.Euler(rnd(i) * 0.5, ry, rnd(i + 1) * 0.5)); s.set(sc * 1.1, sc * (0.9 + (row === 1 ? 0.35 : 0)), sc); m.compose(V3(x, -2.9 + (row === 1 ? 1.75 : 1.1) + rnd(i * 5) * 0.3, z), q, s); inst.setMatrixAt(i, m); });
    inst.castShadow = inst.receiveShadow = true; g.add(inst); }
  // white water tumbling over it
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(9, z1 - z0, 8, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: makeTex().foam, transparent: true, depthWrite: false, roughness: 0.4, color: '#F4F8FA' }));
  { const p = foam.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, -0.55 - clamp((x + 1.5) / 6) * 1.3); p.setX(i, x + Math.sin(((z + (z1 - z0) / 2) / (z1 - z0)) * Math.PI) * 6 + 3.5); } }
  foam.position.set(KAL_X, 0, (z0 + z1) / 2); foam.material.map = foam.material.map.clone(); foam.material.map.needsUpdate = true; foam.material.map.wrapS = foam.material.map.wrapT = THREE.RepeatWrapping; foam.material.map.repeat.set(2, 10);
  g.add(foam); g.userData.foam = foam; return g;
}

// ═════════ water bodies ═════════
/** river ribbon from xa to xb; mesh.userData.level(y) sets the surface (ramps to the sea at the mouth) */
export function riverRibbon(xa, xb, color = '#4D6E5E') {
  const xs = []; for (let x = xa; x <= xb; x += x > -200 && x < 200 ? 2 : 8) xs.push(x); if (xs[xs.length - 1] < xb) xs.push(xb);
  const pos = [], uv = [], fy = [], idx = [];
  xs.forEach((x, i) => { const hw = RW + 16 + ss(420, 600, x) * 140; for (const s of [-1, 1]) { const z = zc(x) + s * hw; pos.push(x, 0, z); uv.push(x / 26, z / 26); fy.push(1 - ss(470, 640, x)); } if (i) { const o = (i - 1) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const base = Float32Array.from(fy), mesh = new THREE.Mesh(g, waterMat(color, { normal: 0.45 })); mesh.material.side = THREE.DoubleSide; mesh.receiveShadow = true;
  mesh.userData.level = (y) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, SEA + base[i] * (y - SEA)); p.needsUpdate = true; };
  mesh.userData.level(-1); return mesh;
}
export function sea() { const m = new THREE.Mesh(new THREE.PlaneGeometry(2600, 3200).rotateX(-Math.PI / 2), waterMat('#3E6A78', { normal: 0.5 })); m.position.set(600 + 1300, SEA, 0); m.receiveShadow = true; return m; }
/** canal water: shown from the mouth up to `front` (z); userData.set(level, front) */
export function canalWater() {
  const zs = []; for (let z = -34; z >= -640; z -= 3) zs.push(z);
  const pos = [], uv = [], idx = []; zs.forEach((z, i) => { const x = canalX(z); for (const s of [-1, 1]) { pos.push(x + s * 5.2, 0, z); uv.push((x + s * 5.2) / 14, z / 14); } if (i) { const o = (i - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const plane = new THREE.Plane(V3(0, 0, 1), 640), mat = waterMat('#557A66', { normal: 0.6 }); mat.side = THREE.DoubleSide; mat.clippingPlanes = [plane];
  const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true;
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 3.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#E8EEE8', transparent: true, opacity: 0.85, roughness: 0.5, map: makeTex().foam }));
  const grp = new THREE.Group(); grp.add(mesh, foam);
  grp.userData.set = (level, front, t = 0) => { mesh.position.y = level; plane.constant = -front; foam.visible = front > -600 && front < -36; foam.position.set(canalX(front), level + 0.06, front + 1.0); foam.scale.set(1, 1, 1 + Math.sin(t * 9) * 0.15); };
  grp.userData.set(-3, -30); return grp;
}

// ═════════ the Dowleswaram anicut ═════════
function uvByNormal(g, s = 2.2) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    if (ny > 0.6) { uv[i * 2] = z / s; uv[i * 2 + 1] = x / s; } else if (nz > 0.6) { uv[i * 2] = x / s; uv[i * 2 + 1] = y / s; } else { uv[i * 2] = z / s; uv[i * 2 + 1] = (y + x * 0.4) / s; } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function anicut() {
  makeTex(); const L = WEIR_Z1 - WEIR_Z0, prof = [[-3, -4.4], [-3, 0], [1.6, 0], [2.2, -0.3], [9, -2.4], [13, -3.05], [13, -4.4]];
  const sh = new THREE.Shape(); prof.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const geo = uvByNormal(new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false, steps: 1 }).toNonIndexed());
  const tex = NT.masonry.clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const clip = new THREE.Plane(V3(0, 0, -1), WEIR_Z1), mat = std({ map: tex, roughness: 0.82, color: '#D8D0C2', clippingPlanes: [clip] });
  const body = new THREE.Mesh(geo, mat); body.position.set(WEIR_X, 0, WEIR_Z0); body.castShadow = body.receiveShadow = true;
  // coping stones on the crest
  const cop = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.35, L), std({ color: '#A69C8A', roughness: 0.8, map: tex, clippingPlanes: [clip] })); cop.position.set(WEIR_X - 0.6, 0.12, (WEIR_Z0 + WEIR_Z1) / 2); cop.castShadow = cop.receiveShadow = true;
  // overflow sheet down the glacis + spray at the toe
  const fg = new THREE.PlaneGeometry(1, 1, 24, 1), fp = fg.attributes.position;
  for (let i = 0; i < fp.count; i++) { const u = fp.getX(i) + 0.5, zz = (fp.getY(i) + 0.5) * L, x = lerp(1.0, 13.5, u), y = x < 2.2 ? 0.18 - (x - 1) * 0.15 : x < 9 ? -0.3 - (x - 2.2) / 6.8 * 2.1 + 0.08 : -2.4 - (x - 9) / 4 * 0.6 + 0.08; fp.setXYZ(i, x, y, zz); }
  fg.computeVertexNormals(); const ft = NT.foam.clone(); ft.needsUpdate = true; ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(30, 1.4); ft.rotation = Math.PI / 2;
  const foam = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, transparent: true, depthWrite: false, roughness: 0.35, color: '#F2F6F4', clippingPlanes: [clip] })); foam.position.set(WEIR_X, 0, WEIR_Z0);
  const SN = 1400, sp = new Float32Array(SN * 3), sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const spray = new THREE.Points(sgeo, new THREE.PointsMaterial({ map: TEX.dot || textures().dot, size: 0.55, transparent: true, depthWrite: false, opacity: 0.4, color: '#E8F0F2' })); spray.frustumCulled = false;
  const g = new THREE.Group(); g.add(body, cop, foam, spray);
  g.userData = { L, clip, body, foam, spray,
    /** build 0..1 (how far across), flow 0..1 (overflow) */
    set(build, flow, t) { clip.constant = WEIR_Z0 + L * clamp(build) + 0.001; g.visible = build > 0.001; foam.visible = spray.visible = flow > 0.01; foam.material.opacity = flow; ft.offset.x = -t * 1.6;
      if (flow > 0.01) for (let i = 0; i < SN; i++) { const life = 1.1, ph = ((t * 0.9 + rnd(i) * life) % life) / life; sp[i * 3] = WEIR_X + 12.5 + ph * 3.5 + rnd(i + 3) * 1.5; sp[i * 3 + 1] = -2.6 + Math.sin(ph * Math.PI) * (0.8 + rnd(i + 5) * 1.4); sp[i * 3 + 2] = WEIR_Z0 + rnd(i + 7) * L * clamp(build); }
      sgeo.attributes.position.needsUpdate = true; spray.material.opacity = 0.42 * flow; } };
  return g;
}
/** head sluice at the canal mouth: arched masonry + 3 timber gates (lift 0..1) */
export function headSluice() {
  makeTex(); const W = 15, sh = new THREE.Shape(); sh.moveTo(-W / 2, -2.8); sh.lineTo(W / 2, -2.8); sh.lineTo(W / 2, 1.3); sh.lineTo(-W / 2, 1.3); sh.closePath();
  const xs = [-4.2, 0, 4.2]; xs.forEach((x) => { const h = new THREE.Path(); h.moveTo(x - 1.4, -2.8); h.lineTo(x + 1.4, -2.8); h.lineTo(x + 1.4, -0.6); h.absarc(x, -0.6, 1.4, 0, Math.PI, false); h.lineTo(x - 1.4, -2.8); sh.holes.push(h); });
  const tex = NT.masonry.clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const body = new THREE.Mesh(uvByNormal(new THREE.ExtrudeGeometry(sh, { depth: 3.4, bevelEnabled: false }).toNonIndexed(), 1.6), std({ map: tex, roughness: 0.85, color: '#E0D6C4' })); body.castShadow = body.receiveShadow = true; body.position.z = -1.7;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.3, 4), std({ color: '#9A8E7A', roughness: 0.8 })); deck.position.y = 1.45; deck.castShadow = true;
  const wood = std({ color: '#6A4A2E', roughness: 0.8 }), gates = xs.map((x) => { const gt = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.6, 0.18), wood); gt.position.set(x, -1.5, 1.0); gt.castShadow = true; return gt; });
  const posts = []; xs.forEach((x) => { for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), wood); p.position.set(x + s * 1.1, 2.6, 1.0); posts.push(p); } const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.18), wood); bar.position.set(x, 3.7, 1.0); posts.push(bar); });
  const g = new THREE.Group(); g.add(body, deck, ...gates, ...posts); g.userData.lift = (k) => gates.forEach((gt, i) => (gt.position.y = -1.5 + clamp(k - i * 0.08) * 2.9)); g.userData.lift(0);
  return g;
}

// ═════════ construction kit ═════════
export function bamboo(n = 40) { const inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.07, 1, 6), std({ color: '#B89A5A', roughness: 0.7 }), n); inst.castShadow = true; inst.frustumCulled = false;
  inst.userData.place = (fn) => { const m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < n; i++) { const o = fn(i); if (!o) { inst.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; } const d = o.b.clone().sub(o.a), L = d.length(); q.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.compose(o.a.clone().add(o.b).multiplyScalar(0.5), q, V3(1, L, 1)); inst.setMatrixAt(i, m); } inst.instanceMatrix.needsUpdate = true; }; return inst; }
export function stonePile(n = 160, seed = 3) { const inst = new THREE.InstancedMesh(rockGeo(seed, 1), std({ vertexColors: true, roughness: 0.85 }), n); inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false;
  inst.userData.place = (fn) => { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(); for (let i = 0; i < n; i++) { const o = fn(i); if (!o) { inst.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; } q.setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, 0)); s.setScalar(o.s); m.compose(V3(o.x, o.y, o.z), q, s); inst.setMatrixAt(i, m); } inst.instanceMatrix.needsUpdate = true; }; return inst; }
export function smoke(n = 220, colr = '#CFC8BC') { const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: TEX.dot || textures().dot, size: 2.4, transparent: true, depthWrite: false, opacity: 0.32, color: colr })); pts.frustumCulled = false;
  pts.userData.update = (t, rise = 9, spread = 2.2, size = 2.4) => { pts.material.size = size; for (let i = 0; i < n; i++) { const life = 5, ph = ((t + rnd(i) * life) % life) / life; pos[i * 3] = Math.sin(ph * 4 + i) * spread * ph + ph * 3; pos[i * 3 + 1] = ph * rise; pos[i * 3 + 2] = Math.cos(ph * 3 + i * 2) * spread * ph; } geo.attributes.position.needsUpdate = true; }; return pts; }
export function limeKiln() { const g = new THREE.Group(); const k = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.0, 2.6, 18, 1, true), std({ color: '#B8A78C', roughness: 0.95, side: THREE.DoubleSide, map: makeTex().detail })); k.position.y = 1.2; k.castShadow = true; g.add(k);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1.15, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FF8A3A', toneMapped: false })); glow.position.y = 2.3; g.add(glow);
  const sm = smoke(160); sm.position.y = 2.6; g.add(sm); g.userData.smoke = sm; return g; }
export function tent(colr = '#E8DEC8') { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.2, 4, 1), std({ color: colr, roughness: 0.9, map: makeTex().detail })); t.rotation.y = Math.PI / 4; t.position.y = 1.6; t.castShadow = t.receiveShadow = true; g.add(t);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.6), std({ color: '#3A2E22' })); door.position.set(0, 0.8, 1.86); door.rotation.x = -0.45; g.add(door); return g; }
export function boat() { const g = new THREE.Group(), wood = std({ color: '#5E4630', roughness: 0.75 });
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 9, 14, 1, true, Math.PI * 0.5, Math.PI).rotateZ(Math.PI / 2), std({ color: '#4A3626', roughness: 0.7, side: THREE.DoubleSide })); hull.scale.set(1, 0.6, 1); hull.position.y = 0.55; hull.castShadow = true; g.add(hull);
  { const p = hull.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 1 - (Math.abs(x) / 4.5) ** 2.4; p.setZ(i, p.getZ(i) * Math.max(0.05, k)); p.setY(i, p.getY(i) * Math.max(0.3, k) + (Math.abs(x) / 4.5) ** 3 * 0.5); } hull.geometry.computeVertexNormals(); }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 7, 6), wood); mast.position.set(0.6, 4, 0); mast.castShadow = true; g.add(mast);
  const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V3(0.6, 7.2, 0), V3(0.6, 1.4, 0), V3(-3.4, 1.4, 0.4), V3(0.6, 7.2, 0), V3(-3.4, 1.4, 0.4), V3(-1.2, 5.6, 0.6)]), std({ color: '#E9DCC0', roughness: 0.9, side: THREE.DoubleSide, map: makeTex().detail }));
  sail.geometry.computeVertexNormals(); sail.castShadow = true; g.add(sail); return g; }
/** a Dravidian temple gopuram (stepped tower) for the Tamil Nadu shot */
export function gopuram() { makeTex(); const g = new THREE.Group(), tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#C4A47A'; c.fillRect(0, 0, w, h);
    for (let x = 8; x < w; x += 32) { c.fillStyle = '#8E7252'; c.fillRect(x, 30, 16, 150); c.fillStyle = '#E2C89E'; c.beginPath(); c.arc(x + 8, 30, 8, Math.PI, 0); c.fill(); c.fillStyle = '#6E5638'; c.fillRect(x + 4, 60, 8, 90); }
    c.fillStyle = '#A88A62'; c.fillRect(0, 200, w, 26); }, { repeat: [3, 1] });
  const m = std({ map: tex, roughness: 0.85 }); let y = 0, w = 22, d = 12;
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 4, 10, d + 3), std({ color: '#A8906E', roughness: 0.9, map: makeTex().detail })); base.position.y = 5; base.castShadow = true; g.add(base); y = 10;
  for (let i = 0; i < 9; i++) { const hh = 4.2 - i * 0.18, b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); b.position.y = y + hh / 2; b.castShadow = true; g.add(b); y += hh; w *= 0.88; d *= 0.9; }
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.6, d * 0.6, w, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), std({ color: '#C9A878', roughness: 0.8 })); vault.rotation.set(0, 0, 0); vault.position.y = y; g.add(vault);
  for (let i = -3; i <= 3; i++) { const k = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.8, 10), std({ color: '#E0B040', metalness: 0.7, roughness: 0.3 })); k.position.set(i * w / 8, y + d * 0.6 + 0.9, 0); g.add(k); }
  return g; }

// ═════════ sky dressing: clouds + birds ═════════
export function clouds(n = 26) { makeTex(); const g = new THREE.Group(), mats = [];
  for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: NT.cloud, transparent: true, depthWrite: false, fog: false, opacity: 0.85 }); mats.push(m); const s = new THREE.Sprite(m); const a = rnd(i * 3) * TAU, r = 500 + rnd(i * 7) * 600; s.position.set(Math.cos(a) * r, 110 + rnd(i * 5) * 130, Math.sin(a) * r - 100); s.scale.set(260 + rnd(i) * 260, 90 + rnd(i + 2) * 80, 1); g.add(s); }
  g.userData.tint = (c, o = 0.85) => mats.forEach((m) => { m.color.set(c); m.opacity = o; }); return g; }
export function birds(n = 18) { makeTex(); const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: NT.bird, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, fog: true }), n); inst.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  inst.userData.update = (t, c, cam) => { for (let i = 0; i < n; i++) { const ph = t * 0.12 + rnd(i) * 0.5, x = c.x + Math.sin(ph + i) * 6 + (t * 7) % 400 - 200 + rnd(i * 3) * 30, y = c.y + rnd(i * 5) * 8 + Math.sin(t * 0.7 + i) * 1.5, z = c.z + rnd(i * 7) * 30 - 15;
      q.copy(cam.quaternion); const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 7 + i * 1.3)); s.set(1.4, 1.4 * flap, 1); m.compose(V3(x, y, z), q, s); inst.setMatrixAt(i, m); } inst.instanceMatrix.needsUpdate = true; };
  return inst; }

// ═════════ Modern Dowleswaram Barrage (concrete piers, bridge deck, lifting steel gates) ═════════
export function barrage() {
  makeTex();
  const g = new THREE.Group();
  const conc = std({ color: '#D4CFC4', roughness: 0.82, map: NT.detail });
  const darkConc = std({ color: '#9C968A', roughness: 0.88, map: NT.detail });
  const steel = new THREE.MeshStandardMaterial({ color: '#2F5570', metalness: 0.55, roughness: 0.38 });
  const rail = new THREE.MeshStandardMaterial({ color: '#E8E4DA', roughness: 0.5 });
  const W = 24, bays = 5, bw = 4.2;
  // bridge deck + road
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W + 3, 0.55, 5.2), conc);
  deck.position.set(0, 2.35, 0); deck.castShadow = deck.receiveShadow = true; g.add(deck);
  for (const s of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(W + 3, 0.75, 0.24), rail);
    curb.position.set(0, 2.95, s * 2.45); curb.castShadow = true; g.add(curb);
  }
  // concrete piers
  for (let i = 0; i <= bays; i++) {
    const x = -((bays * bw) / 2) + i * bw;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.4, 5.8), darkConc);
    pier.position.set(x, -0.35, 0); pier.castShadow = pier.receiveShadow = true; g.add(pier);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 0.9), conc);
    tower.position.set(x, 4.1, 1.4); tower.castShadow = true; g.add(tower);
  }
  // overhead gantry beam
  const gantry = new THREE.Mesh(new THREE.BoxGeometry(W + 1, 0.45, 0.95), steel);
  gantry.position.set(0, 5.75, 1.4); gantry.castShadow = true; g.add(gantry);
  // 5 lifting steel radial gates + turbulent white foam
  const gates = [];
  for (let i = 0; i < bays; i++) {
    const x = -((bays * bw) / 2) + (i + 0.5) * bw;
    const gt = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(bw - 1.0, 2.9, 0.28), steel);
    plate.castShadow = true; gt.add(plate);
    for (const ry of [-0.9, 0, 0.9]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.95, 0.16, 0.42), darkConc);
      rib.position.y = ry; gt.add(rib);
    }
    gt.position.set(x, -1.25, 1.4);
    g.add(gt); gates.push(gt);
  }
  const ft = NT.foam.clone(); ft.needsUpdate = true; ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 1.5);
  const foam = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 1, 8.5).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: ft, transparent: true, depthWrite: false, roughness: 0.35, color: '#F0F6F8', opacity: 0 })
  );
  foam.position.set(0, -0.78, -5.8); g.add(foam);
  g.userData.lift = (k, t = 0) => {
    gates.forEach((gt, i) => {
      const ki = clamp(k * 1.15 - i * 0.04);
      gt.position.y = -1.25 + ki * 2.85;
    });
    foam.visible = k > 0.05;
    foam.material.opacity = clamp(k * 1.2) * 0.85;
    ft.offset.y = t * 1.8;
  };
  g.userData.lift(0, 0);
  return g;
}

// ═════════ Lateral distributary branch canal water ═════════
export function branchCanalWater() {
  const g = new THREE.PlaneGeometry(300, 6.2).rotateX(-Math.PI / 2);
  const mat = waterMat('#43746A', { normal: 0.5 }); mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true;
  m.position.set(-20, -0.85, BRANCH_Z);
  m.userData.set = (level, vis = true) => { m.position.y = level; m.visible = vis; };
  return m;
}
