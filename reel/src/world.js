// Delta Diorama world kit: realistic-ish PBR pieces (sky, reflective water, paddy, palms, ponds, aerators, shrimp,
// truck, factory, port) built from code only. Every animated piece takes a time `t` so frames are pure functions of t.
import * as THREE from 'three';
import { rnd, clamp } from './core/lib.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

// ---------- small utils ----------
export function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export function merge(geos) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const n = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of parts) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) col.set(g.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + g.attributes.position.count) * 3);
    o += g.attributes.position.count;
  }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return m;
}
const paintGeo = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const std = (o) => new THREE.MeshStandardMaterial(o);

function noiseCanvas(g, w, h, base, spots, n = 2200, r = [1, 5], a = 0.18) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.globalAlpha = a * rnd(i * 3.1); g.fillStyle = spots[i % spots.length]; g.beginPath(); g.arc(rnd(i) * w, rnd(i + 99) * h, r[0] + rnd(i + 7) * (r[1] - r[0]), 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}
export const TEX = {};
export function textures() {
  if (TEX.mud) return TEX;
  TEX.mud = canvasTex(512, 512, (g, w, h) => noiseCanvas(g, w, h, '#7A6248', ['#5E4A34', '#94795A', '#6B573F', '#A38B6A'], 4000, [2, 9], 0.3), { repeat: [1, 1] });
  TEX.grass = canvasTex(512, 512, (g, w, h) => noiseCanvas(g, w, h, '#5E7F33', ['#4A6A28', '#7A9A44', '#3E5A22', '#8AA850'], 5000, [2, 7], 0.35), { repeat: [1, 1] });
  TEX.paddyFar = canvasTex(512, 512, (g, w, h) => { noiseCanvas(g, w, h, '#6E9A38', ['#5A852C', '#86B04A', '#4E7626'], 3000, [2, 6], 0.4); g.globalAlpha = 0.22; g.fillStyle = '#3F6520'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3); g.globalAlpha = 1; }, { repeat: [1, 1] });
  TEX.concrete = canvasTex(512, 512, (g, w, h) => noiseCanvas(g, w, h, '#9A9790', ['#85827C', '#ADAAA2', '#77746E'], 3000, [1, 5], 0.25), { repeat: [1, 1] });
  TEX.tiles = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#E9EEF0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#BCC6CC'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, { repeat: [1, 1] });
  TEX.corr = canvasTex(256, 256, (g, w, h) => { for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#B8B8B8'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); } }, { repeat: [1, 1] });
  // ripple normal map (sum of waves → height → normals), tileable
  TEX.ripple = (() => {
    const N = 256, hgt = new Float32Array(N * N), waves = [];
    for (let i = 0; i < 14; i++) waves.push([1 + Math.floor(rnd(i) * 6), Math.floor(rnd(i + 30) * 7) - 3, rnd(i + 60) * TAU, 0.4 + rnd(i + 90)]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [kx, ky, p, a] of waves) v += a * Math.sin(TAU * (kx * x + ky * y) / N + p) / (kx + Math.abs(ky)); hgt[y * N + x] = v; }
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = hgt[y * N + ((x + 1) % N)] - hgt[y * N + ((x + N - 1) % N)], dy = hgt[((y + 1) % N) * N + x] - hgt[((y + N - 1) % N) * N + x];
      const nx = -dx * 2, ny = -dy * 2, nz = 1, l = Math.hypot(nx, ny, nz), o = (y * N + x) * 4;
      im.data[o] = (nx / l * 0.5 + 0.5) * 255; im.data[o + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[o + 2] = (nz / l * 0.5 + 0.5) * 255; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t;
  })();
  TEX.dot = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  return TEX;
}
const texRep = (t, x, y) => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); return c; };

// ---------- sky + light presets ----------
export const TOD = {
  dawn: { top: '#5F86C4', hor: '#F6C79B', bot: '#E9B48A', sun: '#FFD2A1', sunI: 2.6, sunDir: [-0.75, 0.22, -0.6], hemiS: '#CFE0F5', hemiG: '#7A6248', hemiI: 0.75, fog: '#E8C7A8', fogD: 0.0042, exposure: 1.0, glow: '#FFB070' },
  noon: { top: '#2F6FCF', hor: '#CFE4F4', bot: '#B9D2E2', sun: '#FFF6E8', sunI: 3.4, sunDir: [-0.35, 0.85, 0.35], hemiS: '#BFD9F5', hemiG: '#6E6040', hemiI: 0.9, fog: '#C9DCEA', fogD: 0.0032, exposure: 1.0, glow: '#FFFFFF' },
  storm: { top: '#222A38', hor: '#56637A', bot: '#3A4452', sun: '#A8B8D0', sunI: 1.5, sunDir: [0.4, 0.6, -0.5], hemiS: '#7A8AA2', hemiG: '#3A3A3A', hemiI: 0.95, fog: '#2E3846', fogD: 0.009, exposure: 1.0, glow: '#4A5870' },
  night: { top: '#03070F', hor: '#13233F', bot: '#0B1424', sun: '#8FB0E8', sunI: 0.55, sunDir: [0.5, 0.55, -0.6], hemiS: '#2A3E66', hemiG: '#141414', hemiI: 0.4, fog: '#0E1A2E', fogD: 0.0065, exposure: 1.05, glow: '#6F8FD0' },
  sunset: { top: '#2B3C78', hor: '#FF9A56', bot: '#E07A48', sun: '#FFB27A', sunI: 2.8, sunDir: [-0.85, 0.12, -0.5], hemiS: '#B7A6D6', hemiG: '#5A3A30', hemiI: 0.7, fog: '#F0A070', fogD: 0.0035, exposure: 1.0, glow: '#FF8040' },
};
export function skyDome(r = 600) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, stars: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, hor, bot, glow, sunDir; uniform float stars, flash; varying vec3 vP;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(hor, top, pow(clamp(y,0.0,1.0), 0.55)) : mix(hor, bot, clamp(-y*4.0,0.0,1.0));
        float s = max(dot(vP, normalize(sunDir)), 0.0); c += glow * (pow(s, 8.0) * 0.45 + pow(s, 900.0) * 6.0);
        // soft cloud bands
        float cl = sin(vP.x*9.0 + vP.z*4.0) * sin(vP.z*7.0 - vP.x*3.0 + 1.3) * 0.5 + 0.5; cl *= smoothstep(0.02, 0.25, y) * (1.0 - smoothstep(0.35, 0.7, y));
        c = mix(c, mix(hor, vec3(1.0), 0.35), cl * 0.22);
        if (stars > 0.0) { vec3 q = floor(vP * 300.0); float st = step(0.997, h(q)) * smoothstep(0.05, 0.4, y); c += vec3(st) * stars; }
        c += vec3(0.75, 0.8, 1.0) * flash; gl_FragColor = vec4(c, 1.0); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), mat); m.renderOrder = -10; m.frustumCulled = false; return m;
}
/** a scene with sky + sun + hemi + fog; .setTOD(name | blend) also swaps the env map (precomputed per preset) */
export function outdoor(E, { shadowBox = 30, presets = Object.keys(TOD) } = {}) {
  const scene = new THREE.Scene(), sky = skyDome(); scene.add(sky);
  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -shadowBox, right: shadowBox, top: shadowBox, bottom: -shadowBox, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target); const hemi = new THREE.HemisphereLight('#fff', '#444', 1); scene.add(hemi);
  scene.fog = new THREE.FogExp2('#fff', 0.004);
  const pm = new THREE.PMREMGenerator(E.renderer), env = {};
  for (const k of presets) { const s = new THREE.Scene(), d = skyDome(50); s.add(d); apply(d.material.uniforms, TOD[k]); env[k] = pm.fromScene(s, 0, 0.1, 200).texture; }
  function apply(u, p) { u.top.value.set(p.top); u.hor.value.set(p.hor); u.bot.value.set(p.bot); u.glow.value.set(p.glow); u.sunDir.value.set(...p.sunDir); }
  const blendP = (a, b, k) => { const o = {}; for (const key in a) { if (typeof a[key] === 'string') o[key] = '#' + new THREE.Color(a[key]).lerp(new THREE.Color(b[key]), k).getHexString(); else if (Array.isArray(a[key])) o[key] = a[key].map((v, i) => v + (b[key][i] - v) * k); else o[key] = a[key] + (b[key] - a[key]) * k; } return o; };
  const S = { scene, sky, sun, hemi, env, look: { exposure: 1 },
    focusAt: V3(0, 0, 0),
    setTOD(a, b = null, k = 0, { stars = 0, flash = 0 } = {}) {
      const p = b ? blendP(TOD[a], TOD[b], k) : TOD[a]; apply(sky.material.uniforms, p);
      sky.material.uniforms.stars.value = stars; sky.material.uniforms.flash.value = flash;
      sun.color.set(p.sun); sun.intensity = p.sunI + flash * 4; hemi.color.set(p.hemiS); hemi.groundColor.set(p.hemiG); hemi.intensity = p.hemiI + flash * 1.5;
      scene.fog.color.set(p.fog); scene.fog.density = p.fogD; scene.environment = env[b && k > 0.5 ? b : a]; S.look.exposure = p.exposure;
      const d = V3(...p.sunDir).normalize(); sun.position.copy(S.focusAt).addScaledVector(d, 120); sun.target.position.copy(S.focusAt);
      return S;
    } };
  return S;
}

// ---------- water ----------
export function waterMat(color = '#2E5A52', { rough = 0.05, normal = 0.35, env = 1.0 } = {}) {
  textures();
  return new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, normalMap: TEX.ripple, normalScale: new THREE.Vector2(normal, normal), envMapIntensity: env, specularIntensity: 1, ior: 1.33 });
}
export const animWater = (t) => { textures(); TEX.ripple.offset.set(t * 0.012, t * 0.008); };

// ---------- paddy ----------
function clumpGeo() {
  const geos = [];
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * TAU + rnd(b) * 0.5, lean = 0.25 + rnd(b + 3) * 0.35, hgt = 0.55 + rnd(b + 9) * 0.25, w = 0.018;
    const pos = [], col = [], segs = 4;
    for (let s = 0; s <= segs; s++) { const k = s / segs, r = Math.sin(lean) * hgt * k * k, y = hgt * k, x = Math.cos(a) * r, z = Math.sin(a) * r, ww = w * (1 - k * 0.9);
      pos.push(x - Math.sin(a) * ww, y, z + Math.cos(a) * ww, x + Math.sin(a) * ww, y, z - Math.cos(a) * ww);
      const c = new THREE.Color('#2F5A1E').lerp(new THREE.Color('#9DC24E'), k); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
    const idx = []; for (let s = 0; s < segs; s++) { const o = s * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); geos.push(g);
  }
  return merge(geos);
}
export const WIND = { value: 0 };
export function paddy({ x0, x1, z0, z1, step = 0.32, hole = null }) {
  const pts = [];
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step * 0.8) pts.push([x + (rnd(x * 7 + z) - 0.5) * 0.08, z + (rnd(z * 3 + x) - 0.5) * 0.08]);
  const mat = std({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uWind = WIND; sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 wp = instanceMatrix * vec4(0.0,0.0,0.0,1.0); float sw = sin(uWind * 1.7 + wp.x * 0.35 + wp.z * 0.22) * 0.5 + sin(uWind * 3.1 + wp.x * 0.9) * 0.2; transformed.x += sw * position.y * position.y * 0.35; transformed.z += sw * position.y * position.y * 0.15;`); };
  const geo = clumpGeo(), inst = new THREE.InstancedMesh(geo, mat, pts.length); inst.receiveShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const set = (sink = () => 1) => { pts.forEach(([x, z], i) => { const s = sink(x, z) * (0.85 + rnd(i) * 0.3); q.setFromAxisAngle(V3(0, 1, 0), rnd(i + 5) * TAU); sc.set(s, s, s); m.compose(V3(x, -0.05 + (s < 1 ? (s - 1) * 0.5 : 0), z), q, sc); inst.setMatrixAt(i, m); }); inst.instanceMatrix.needsUpdate = true; };
  set(); inst.userData.set = set; inst.frustumCulled = false; return inst;
}

// ---------- palm ----------
let palmParts = null;
function palmLeafTex() {
  return canvasTex(128, 512, (g, w, h) => { g.strokeStyle = '#6E7A2E'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    for (let i = 0; i < 46; i++) { const y = 10 + i * 11, l = (w / 2 - 4) * Math.sin(Math.PI * (0.15 + 0.85 * (y / h))); for (const s of [-1, 1]) { g.strokeStyle = i % 2 ? '#3E6A1E' : '#4F7E26'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * l * 0.6, y + 8, w / 2 + s * l, y + 26); g.stroke(); } } });
}
export function palm(seed = 0, height = 9) {
  if (!palmParts) {
    const leafT = palmLeafTex(), trunkT = canvasTex(64, 512, (g, w, h) => { g.fillStyle = '#7E6A52'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 14) { g.fillStyle = '#5E4C3A'; g.fillRect(0, y, w, 4); } }, { repeat: [1, 6] });
    const leafG = new THREE.PlaneGeometry(0.9, 4.2, 1, 10); leafG.translate(0, 2.1, 0); const p = leafG.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, -0.06 * y * y); p.setX(i, p.getX(i) * (1 - y / 5.2)); } leafG.computeVertexNormals();
    palmParts = { leafG, leafM: std({ map: leafT, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.7, transparent: false }), trunkM: std({ map: trunkT, roughness: 0.9 }) };
    palmParts.leafM.map.wrapS = THREE.ClampToEdgeWrapping;
  }
  const g = new THREE.Group(), bend = (rnd(seed) - 0.5) * 2.2, curve = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(bend * 0.3, height * 0.4, 0), V3(bend * 0.8, height * 0.75, 0.2), V3(bend, height, 0.3)]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.17, 8, false), palmParts.trunkM); trunk.castShadow = true; g.add(trunk);
  const crown = new THREE.Group(); crown.position.copy(curve.getPoint(1)); g.add(crown);
  for (let i = 0; i < 13; i++) { const l = new THREE.Mesh(palmParts.leafG, palmParts.leafM); l.castShadow = true; l.rotation.order = 'YXZ'; l.rotation.y = (i / 13) * TAU + rnd(seed + i); l.rotation.x = -0.5 - rnd(i + seed * 3) * 0.9; l.scale.setScalar(0.8 + rnd(i * 5 + seed) * 0.4); crown.add(l); }
  const nuts = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), std({ color: '#7A6A2A', roughness: 0.6 })); for (let i = 0; i < 5; i++) { const n = nuts.clone(); n.position.set(Math.cos(i * 1.3) * 0.2, -0.25, Math.sin(i * 1.3) * 0.2); crown.add(n); }
  g.userData.crown = crown; g.userData.sway = (t) => { crown.rotation.z = Math.sin(t * 0.9 + seed) * 0.05; crown.rotation.x = Math.sin(t * 0.7 + seed * 2) * 0.04; };
  return g;
}

// ---------- hut ----------
export function hut() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(5, 2.6, 4), std({ color: '#E8DCC4', roughness: 0.95 })); wall.position.y = 1.3; wall.castShadow = wall.receiveShadow = true; g.add(wall);
  const roofT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#A84A2E'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 * 16; x < w; x += 32) { c.fillStyle = '#8E3A22'; c.fillRect(x, y + 10, 30, 6); } }, { repeat: [3, 2] });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2, 4, 1), std({ map: roofT, roughness: 0.8 })); roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 1); roof.position.y = 3.5; roof.castShadow = true; g.add(roof);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.9), std({ color: '#4A3020' })); door.position.set(0.6, 0.95, 2.01); g.add(door);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7), std({ color: '#2A3A44', emissive: '#000' })); win.position.set(-1.4, 1.5, 2.01); g.add(win); g.userData.win = win;
  const step = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.25, 4.6), std({ color: '#B8A88E' })); step.position.y = 0.1; step.receiveShadow = true; g.add(step);
  return g;
}

// ---------- signs (canvas text, unlit so they stay readable) ----------
export function board(lines, { w = 3, h = 1, bg = '#F4EEDF', fg = '#1E2A2E', accent = null, font = 'Inter', post = 0, lit = false, sizes = null, radius = 30 } = {}) {
  const px = Math.min(256, 3072 / Math.max(w, h)), cw = Math.round(w * px), ch = Math.round(h * px);
  const tex = canvasTex(cw, ch, (g) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, cw, ch, radius); g.fill();
    if (accent) { g.fillStyle = accent; g.fillRect(0, ch - 22, cw, 22); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const L = Array.isArray(lines) ? lines : [lines], n = L.length;
    const tot = sizes ? sizes.reduce((x, y) => x + y, 0) : 0; L.forEach((s, i) => { let size = sizes ? (sizes[i] / tot) * ch * 0.72 : (ch * 0.62) / n; g.font = `900 ${size}px ${font}`; const fit = Math.min(1, (cw * 0.9) / g.measureText(s).width); g.font = `900 ${size * fit}px ${font}`; g.fillText(s, cw / 2, ch * ((i + 0.5) / n) - (accent ? 8 : 0)); });
  });
  const mat = lit ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, fog: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, transparent: true });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.castShadow = !lit;
  const g = new THREE.Group(); g.add(m); m.position.y = post + h / 2;
  if (post) for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, post + h * 0.6, 0.1), std({ color: '#5A4430' })); p.position.set(s * (w / 2 - 0.25), (post + h * 0.6) / 2, -0.06); p.castShadow = true; g.add(p); }
  g.userData.mat = mat; return g;
}
/** Indian highway milestone: white stone with a yellow top */
export function milestone(name, km) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.3), std({ color: '#F2F0EA', roughness: 0.9 })); body.position.y = 0.5; body.castShadow = true; g.add(body);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 24, 1, false, 0, Math.PI), std({ color: '#E8B21C', roughness: 0.8 })); top.rotation.z = Math.PI / 2; top.rotation.y = Math.PI / 2; top.position.y = 1.0; top.castShadow = true; g.add(top);
  const face = board([name, km], { w: 0.86, h: 0.8, bg: '#F2F0EA', fg: '#1A1A1A', radius: 4, sizes: [44, 70] }); face.position.set(0, 0.1, 0.155); g.add(face);
  return g;
}

// ---------- pond grid ----------
/** ponds laid in a grid; per-pond level (0..1) and colour via update((i, p) => ({ level, col })) */
export function pondField({ nx = 14, nz = 12, w = 18, d = 12, gap = 2.2, x0 = -140, z0 = -20, skip = () => false } = {}) {
  textures();
  const ponds = [];
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) { const x = x0 + ix * (w + gap) + w / 2, z = z0 - iz * (d + gap) - d / 2; if (!skip(x, z)) ponds.push({ x, z, ix, iz, i: ponds.length }); }
  const water = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), waterMat('#ffffff'), ponds.length); water.receiveShadow = true;
  const bundMat = std({ map: texRep(TEX.mud, 6, 1), roughness: 0.95 }), bh = 0.55;
  const bundX = new THREE.InstancedMesh(new THREE.BoxGeometry(w + gap, bh, gap), bundMat, ponds.length * 2), bundZ = new THREE.InstancedMesh(new THREE.BoxGeometry(gap, bh, d), bundMat, ponds.length * 2);
  bundX.receiveShadow = bundZ.receiveShadow = true; bundX.castShadow = bundZ.castShadow = true;
  const pit = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), std({ map: texRep(TEX.mud, 3, 2), roughness: 1 }), ponds.length);
  const g = new THREE.Group(); g.add(pit, water, bundX, bundZ);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  const update = (fn) => {
    ponds.forEach((p, i) => {
      const s = fn(i, p) || {}, lv = clamp(s.level ?? 1, 0, 1.2), b = clamp(s.bund ?? Math.min(1, lv * 3), 0, 1.3);
      m.makeScale(1, 1, 1).setPosition(p.x, -0.25 + 0.35 * Math.min(1, lv), p.z); water.setMatrixAt(i, lv < 0.02 ? m.makeScale(0, 0, 0) : m);
      c.set(s.col || '#3F6E5E'); water.setColorAt(i, c);
      pit.setMatrixAt(i, b < 0.02 ? m.makeScale(0, 0, 0) : m.makeScale(1, 1, 1).setPosition(p.x, -0.62 + (1 - b) * 0.6, p.z));
      for (const k of [0, 1]) { m.makeScale(1, Math.max(0.001, b), 1).setPosition(p.x, -0.05 + bh * b / 2 - 0.25 * (1 - b), p.z + (k ? 1 : -1) * (d + gap) / 2); bundX.setMatrixAt(i * 2 + k, m);
        m.makeScale(1, Math.max(0.001, b), 1).setPosition(p.x + (k ? 1 : -1) * (w + gap) / 2, -0.05 + bh * b / 2 - 0.25 * (1 - b), p.z); bundZ.setMatrixAt(i * 2 + k, m); }
    });
    [water, pit, bundX, bundZ].forEach((o) => { o.instanceMatrix.needsUpdate = true; o.frustumCulled = false; }); if (water.instanceColor) water.instanceColor.needsUpdate = true;
  };
  update(() => ({})); return { group: g, ponds, update, w, d };
}

// ---------- aerator (paddle wheel) ----------
export function aerator() {
  const g = new THREE.Group(), metal = std({ color: '#C8CCD0', metalness: 0.7, roughness: 0.35 }), blue = std({ color: '#2F64B0', roughness: 0.5 });
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.9, 14).rotateX(Math.PI / 2), std({ color: '#E8E4DA', roughness: 0.5 })); f.position.set(s * 0.9, 0.02, 0); g.add(f); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.08), metal); bar.position.y = 0.25; g.add(bar);
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.34), blue); motor.position.set(0, 0.42, 0); motor.castShadow = true; g.add(motor);
  const wheel = new THREE.Group(); wheel.position.set(0, 0.12, 0.62); g.add(wheel);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 10).rotateZ(Math.PI / 2), metal); wheel.add(hub);
  for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 0.03), std({ color: '#E8E4DA', roughness: 0.5 })); const a = (i / 8) * TAU; p.position.set(0, Math.sin(a) * 0.26, Math.cos(a) * 0.26); p.rotation.x = -a; wheel.add(p); }
  // splash spray (deterministic particles)
  const N = 160, pos = new Float32Array(N * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const spray = new THREE.Points(geo, new THREE.PointsMaterial({ map: TEX.dot || textures().dot, size: 0.06, transparent: true, depthWrite: false, opacity: 0.45, color: '#A8B8C4' }));
  g.add(spray);
  const foam = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#CFDDE4', transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.6 })); foam.scale.set(1, 1, 1.8); foam.position.set(0, 0.01, 1.4); g.add(foam);
  g.userData.update = (t, on = 1) => {
    wheel.rotation.x = -t * 9 * on; spray.visible = on > 0.05; foam.material.opacity = 0.3 * on;
    for (let i = 0; i < N; i++) { const life = 0.7, ph = ((t + rnd(i) * life) % life) / life, x = (rnd(i + 3) - 0.5) * 1.5, vz = 1.2 + rnd(i + 7) * 1.6, vy = 1.4 + rnd(i + 11) * 1.4;
      pos[i * 3] = x; pos[i * 3 + 1] = 0.05 + vy * ph * life - 4.9 * (ph * life) ** 2; pos[i * 3 + 2] = 0.7 + vz * ph * life; }
    geo.attributes.position.needsUpdate = true;
  };
  return g;
}

// ---------- shrimp ----------
/** geometry of a shrimp, ~1.1 unit long, along +x (head at +x): one smooth laterally-flattened body with segment
 *  grooves, carapace, rostrum, eyes, walking legs, swimmerets, long antennae and a tail fan. Vertex coloured. */
export function shrimpGeo({ body = '#CFC6B8', band = null, tail = '#B86A4A', leg = '#C99A80', curl = 0.35 } = {}) {
  const geos = [], N = 48, M = 16;
  const C = (u) => V3(-0.55 + u * 1.0, 0.11 * Math.sin(Math.PI * u) * (1 + curl) - curl * 0.32 * (1 - u) ** 2.2, 0);
  const Rr = (u) => { let r = u < 0.6 ? 0.03 + 0.085 * Math.pow(u / 0.6, 0.7) : u < 0.86 ? 0.115 + 0.02 * Math.sin((u - 0.6) / 0.26 * Math.PI) : 0.115 - (u - 0.86) / 0.14 * 0.07; if (u < 0.6) r *= 1 - 0.07 * Math.pow(Math.abs(Math.sin(u / 0.6 * Math.PI * 6)), 6); return r; };
  const pos = [], col = [], idx = [], cb = new THREE.Color(body), cB = new THREE.Color(band || body), cBelly = new THREE.Color(body).lerp(new THREE.Color('#FFF4EA'), 0.35);
  for (let i = 0; i <= N; i++) {
    const u = i / N, c = C(u), c2 = C(Math.min(1, u + 0.01)), c1 = C(Math.max(0, u - 0.01)), T = c2.sub(c1).normalize(), Nn = V3(-T.y, T.x, 0), B = V3(0, 0, 1), r = Rr(u);
    const segBand = band && u < 0.6 && Math.floor(u / 0.6 * 6) % 2 === 1;
    for (let j = 0; j <= M; j++) { const th = (j / M) * TAU, v = c.clone().addScaledVector(Nn, Math.cos(th) * r).addScaledVector(B, Math.sin(th) * r * 0.78); pos.push(v.x, v.y, v.z);
      const k = Math.cos(th) < -0.3 ? cBelly : segBand ? cB : cb; col.push(k.r, k.g, k.b); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); geos.push(g);
  const head = C(1), hT = V3(1, -0.2, 0).normalize();
  const ro = new THREE.ConeGeometry(0.025, 0.3, 6); ro.rotateZ(-Math.PI / 2 + 0.25); ro.translate(head.x + 0.12, head.y + 0.05, 0); paintGeo(ro, body); geos.push(ro);
  for (const s of [-1, 1]) {
    const e = new THREE.SphereGeometry(0.03, 10, 8); e.translate(head.x - 0.03, head.y + 0.03, s * 0.065); paintGeo(e, '#0C0C0C'); geos.push(e);
    for (const [len, up] of [[1.6, 0.1], [0.5, 0.18]]) { const a0 = V3(head.x - 0.02, head.y, s * 0.04); const ant = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a0, a0.clone().add(V3(0.25, up, s * 0.08)), a0.clone().add(V3(0.45 * len, up * 0.6, s * 0.25 * len)), a0.clone().add(V3(0.3 * len, -0.2 * len, s * 0.4 * len))]), 16, 0.005, 4); paintGeo(ant, tail); geos.push(ant); }
    for (let l = 0; l < 5; l++) { const u = 0.66 + l * 0.05, c = C(u), lg = new THREE.CylinderGeometry(0.007, 0.004, 0.2, 4); lg.translate(0, -0.1, 0); lg.rotateX(s * (0.35 + l * 0.04)); lg.rotateZ(-0.25); lg.translate(c.x, c.y - Rr(u) * 0.6, s * 0.03); paintGeo(lg, leg); geos.push(lg); }
    for (let l = 0; l < 5; l++) { const u = 0.15 + l * 0.09, c = C(u), lg = new THREE.CylinderGeometry(0.01, 0.004, 0.09, 4); lg.translate(0, -0.045, 0); lg.rotateX(s * 0.3); lg.rotateZ(0.35); lg.translate(c.x, c.y - Rr(u) * 0.8, s * 0.02); paintGeo(lg, leg); geos.push(lg); }
  }
  const t0 = C(0), t1 = C(0.03), tT = t0.clone().sub(t1).normalize(), ta = Math.atan2(tT.y, tT.x);
  for (let f = -2; f <= 2; f++) { const fan = new THREE.SphereGeometry(1, 12, 6); fan.scale(0.11, 0.012, 0.045); fan.translate(0.1, 0, 0); fan.rotateY(f * 0.32); fan.rotateZ(ta); fan.translate(t0.x, t0.y, 0); paintGeo(fan, tail); geos.push(fan); }
  return merge(geos);
}
export function shrimpMat({ clear = 1, rough = 0.32, sheen = 0 } = {}) { return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: rough, clearcoat: clear, clearcoatRoughness: 0.15, sheen, sheenColor: new THREE.Color('#ffffff') }); }
export const SHRIMP = {
  tiger: () => shrimpGeo({ body: '#4A5248', band: '#C9B35A', tail: '#3A5E8A', leg: '#B88A4A', curl: 0.18 }),
  white: () => shrimpGeo({ body: '#D8D2C6', band: '#CBC3B4', tail: '#C47A5A', leg: '#D9B8A0', curl: 0.16 }),
  cooked: () => shrimpGeo({ body: '#F07A44', band: '#F6A27A', tail: '#D2472A', leg: '#F09A70', curl: 0.42 }),
  dead: () => shrimpGeo({ body: '#C9B8A8', band: '#D9CEC2', tail: '#B8A090', leg: '#C9B8A8', curl: 0.5 }),
};
export function shrimpMesh(kind = 'white', scale = 1) { const m = new THREE.Mesh(SHRIMP[kind](), shrimpMat()); m.scale.setScalar(scale); m.castShadow = true; return m; }
/** many shrimp: positions/rotations from a fn each frame */
export function shrimpSwarm(kind, n, scale = 0.2) {
  const inst = new THREE.InstancedMesh(SHRIMP[kind](), shrimpMat({ clear: 0.6 }), n); inst.castShadow = true; inst.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  inst.userData.update = (fn) => { for (let i = 0; i < n; i++) { const o = fn(i); e.set(o.rx || 0, o.ry || 0, o.rz || 0); q.setFromEuler(e); s.setScalar((o.s ?? 1) * scale); m.compose(V3(o.x, o.y, o.z), q, s); inst.setMatrixAt(i, m); } inst.instanceMatrix.needsUpdate = true; };
  return inst;
}

// ---------- virus ----------
export function virus(r = 0.5) {
  const g = new THREE.Group(), core = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 3), new THREE.MeshPhysicalMaterial({ color: '#E8E2DA', roughness: 0.4, emissive: '#B0281E', emissiveIntensity: 0.6, clearcoat: 1 }));
  g.add(core); const spikeM = std({ color: '#D8342A', emissive: '#901810', emissiveIntensity: 1, roughness: 0.4 });
  const ico = new THREE.IcosahedronGeometry(1, 1).attributes.position;
  for (let i = 0; i < ico.count; i += 3) { const d = V3(ico.getX(i), ico.getY(i), ico.getZ(i)).normalize(), sp = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.05, r * 0.05, r * 0.5, 6), spikeM); sp.position.copy(d.clone().multiplyScalar(r * 1.15)); sp.quaternion.setFromUnitVectors(V3(0, 1, 0), d); g.add(sp);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.1, 8, 6), spikeM); tip.position.copy(d.clone().multiplyScalar(r * 1.42)); g.add(tip); }
  return g;
}

// ---------- truck ----------
export function truck(label = 'GODAVARI AQUA', sub = 'FRESH SHRIMP · ICE') {
  const g = new THREE.Group(), paint = std({ color: '#2F5FA0', roughness: 0.35, metalness: 0.3 });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 2.3), paint); cab.position.set(2.6, 1.55, 0); cab.castShadow = true; g.add(cab);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.9), new THREE.MeshPhysicalMaterial({ color: '#203040', roughness: 0.05, metalness: 0.2 })); glass.rotation.y = Math.PI / 2; glass.position.set(3.61, 1.95, 0); g.add(glass);
  const box = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.5, 2.4), std({ color: '#F2F2EE', roughness: 0.5 })); box.position.set(-0.8, 1.9, 0); box.castShadow = true; g.add(box);
  for (const s of [-1, 1]) { const b = board([label, sub], { w: 4.2, h: 1.6, bg: '#F2F2EE', fg: '#1F4F8F', sizes: [120, 64], radius: 6 }); b.position.set(-0.8, 0.85, s * 1.21); b.rotation.y = s > 0 ? 0 : Math.PI; g.add(b); }
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(7, 0.35, 2.1), std({ color: '#222' })); chassis.position.set(0.3, 0.6, 0); g.add(chassis);
  const wheels = []; for (const x of [-2.2, -1.2, 2.6]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 20).rotateX(Math.PI / 2), std({ color: '#1A1A1A', roughness: 0.8 })); w.position.set(x, 0.5, s * 1.05); w.castShadow = true; g.add(w); wheels.push(w); }
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.25, 0.4), new THREE.MeshBasicMaterial({ color: '#FFF4D0' })); for (const s of [-1, 1]) { const l = lamp.clone(); l.position.set(3.62, 0.95, s * 0.8); g.add(l); }
  g.userData.roll = (dist) => wheels.forEach((w) => (w.rotation.z = -dist / 0.5));
  return g;
}

// ---------- port pieces ----------
const CONT_COLS = ['#B8432E', '#2F6FA8', '#D9A43A', '#3E8A5A', '#8A8F96', '#C25A2A', '#1F4F7A', '#7A2E3E'];
export function containers(n) {
  textures();
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 2.6, 2.44), std({ map: texRep(TEX.corr, 8, 1), roughness: 0.55, metalness: 0.35 }), n); inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false;
  const c = new THREE.Color(); for (let i = 0; i < n; i++) { c.set(CONT_COLS[Math.floor(rnd(i * 3.7) * CONT_COLS.length)]); inst.setColorAt(i, c); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  inst.userData.update = (fn) => { for (let i = 0; i < n; i++) { const o = fn(i); if (!o) { inst.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; } q.setFromAxisAngle(V3(0, 1, 0), o.ry || 0); s.setScalar(o.s ?? 1); m.compose(V3(o.x, o.y, o.z), q, s); inst.setMatrixAt(i, m); } inst.instanceMatrix.needsUpdate = true; };
  inst.userData.color = (i, col) => { c.set(col); inst.setColorAt(i, c); inst.instanceColor.needsUpdate = true; };
  return inst;
}
export function oneContainer(col = '#2F6FA8', text = '') {
  textures(); const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 2.44), std({ color: col, map: texRep(TEX.corr, 8, 1), roughness: 0.55, metalness: 0.35 })); m.castShadow = m.receiveShadow = true; g.add(m);
  if (text) for (const s of [-1, 1]) { const b = board(text, { w: 4.4, h: 0.9, bg: 'rgba(0,0,0,0)', fg: '#FFFFFF' }); b.position.set(0, 0.85, s * 1.23); b.rotation.y = s > 0 ? 0 : Math.PI; g.add(b); }
  return g;
}
export function crane(col = '#C8452E') {
  const g = new THREE.Group(), m = std({ color: col, roughness: 0.5, metalness: 0.4 }), w = std({ color: '#E8E8E8', roughness: 0.5 });
  const leg = (x, z) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.8, 36, 0.8), m); l.position.set(x, 18, z); l.castShadow = true; g.add(l); };
  leg(-8, -5); leg(8, -5); leg(-8, 5); leg(8, 5);
  for (const y of [12, 34]) { const b = new THREE.Mesh(new THREE.BoxGeometry(17, 1.2, 1.2), m); b.position.set(0, y, -5); g.add(b); const b2 = b.clone(); b2.position.z = 5; g.add(b2); }
  const boom = new THREE.Mesh(new THREE.BoxGeometry(2, 2.2, 70), w); boom.position.set(0, 37, 18); boom.castShadow = true; g.add(boom);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 2.5, 3), w); cab.position.set(0, 35, 6); g.add(cab);
  const trolley = new THREE.Group(); trolley.position.set(0, 35.5, 20); g.add(trolley);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 4), std({ color: '#222' })); trolley.add(cable);
  const spreader = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.4, 2.6), std({ color: '#E2B23A' })); trolley.add(spreader);
  g.userData.hook = (z, drop) => { trolley.position.z = z; cable.scale.y = drop; cable.position.y = -drop / 2; spreader.position.y = -drop; };
  return g;
}
export function ship() {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(120, 10, 22), std({ color: '#2A3442', roughness: 0.6, metalness: 0.2 })); hull.position.y = 2; hull.castShadow = hull.receiveShadow = true; g.add(hull);
  const red = new THREE.Mesh(new THREE.BoxGeometry(120.2, 2.5, 22.2), std({ color: '#8A2A22', roughness: 0.7 })); red.position.y = -1.6; g.add(red);
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 10, 3, 1, false, -Math.PI / 6, Math.PI / 3 * 2), hull.material); bow.position.set(60, 2, 0); bow.rotation.y = 0; g.add(bow);
  const house = new THREE.Mesh(new THREE.BoxGeometry(12, 16, 20), std({ color: '#F0EEE8', roughness: 0.6 })); house.position.set(-50, 15, 0); house.castShadow = true; g.add(house);
  const name = board('GODAVARI STAR', { w: 30, h: 3, bg: 'rgba(0,0,0,0)', fg: '#F0EEE8' }); name.position.set(20, 1.5, 11.05); g.add(name);
  return g;
}
