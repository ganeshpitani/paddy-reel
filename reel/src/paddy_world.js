// KONASEEMA MACRO PADDY WORLD + SOIL/WATER CROSS-SECTION CUTAWAY
// Inspired by cinematic Konaseema agricultural visuals: dense individual curved-blade paddy clumps in neat rows,
// dark mirror-reflective standing water with sun/cloud glints, organic sculpted mud bunds with water inlets,
// tall graceful curved coconut palms with feathery pinnate fronds, heavy golden harvest panicles,
// and a 3D soil/water cross-section cutaway stage. All deterministic in t.
import * as THREE from 'three';
import { rnd, clamp, lerp } from './core/lib.js';
import { canvasTex, V3, TEX, textures, skyDome, TOD } from './world.js';
import { fbm, ss } from './nature.js';

const TAU = Math.PI * 2;
const col = (h) => new THREE.Color(h);

// ═════════ Procedural Photorealistic Textures ═════════
export const PT = {};
export function paddyTextures() {
  if (PT.soil) return PT;
  textures();

  // Rich dark alluvial Konaseema mud / soil (diffuse + bump)
  PT.soil = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4B3928'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) {
      const x = rnd(i * 1.3) * w, y = rnd(i * 2.7) * h;
      const r = 1.5 + rnd(i * 4.1) * 10;
      const v = rnd(i * 5.9);
      const R = (44 + v * 58) | 0, G = (33 + v * 44) | 0, B = (22 + v * 30) | 0;
      g.fillStyle = `rgba(${R},${G},${B},${0.22 + rnd(i * 7.3) * 0.35})`;
      g.beginPath(); g.ellipse(x, y, r, r * (0.55 + rnd(i + 3) * 0.6), rnd(i) * TAU, 0, TAU); g.fill();
    }
    // vertical earth strata / fissures for soil cross-section
    for (let i = 0; i < 160; i++) {
      let x = rnd(i * 3.1) * w, y = rnd(i * 5.3) * h;
      g.strokeStyle = `rgba(22,15,10,${0.25 + rnd(i) * 0.35})`;
      g.lineWidth = 1 + rnd(i + 2) * 3.2;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (rnd(i * 11 + k) - 0.5) * 18;
        y += 8 + rnd(i * 13 + k) * 22;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }, { repeat: [1, 1] });

  PT.soilBump = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      const x = rnd(i * 1.3) * w, y = rnd(i * 2.7) * h;
      const r = 1.5 + rnd(i * 4.1) * 11;
      const v = (50 + rnd(i * 5.9) * 185) | 0;
      g.fillStyle = `rgba(${v},${v},${v},0.35)`;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    for (let i = 0; i < 140; i++) {
      let x = rnd(i * 3.1) * w, y = rnd(i * 5.3) * h;
      g.strokeStyle = 'rgba(20,20,20,0.65)'; g.lineWidth = 1.5 + rnd(i) * 3.5;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (rnd(i * 11 + k) - 0.5) * 18; y += 10 + rnd(i * 13 + k) * 20; g.lineTo(x, y); }
      g.stroke();
    }
  }, { repeat: [1, 1], srgb: false });

  // Dry cracked soil
  PT.drySoil = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#9E8460'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      const v = (120 + rnd(i * 3.7) * 65) | 0;
      g.fillStyle = `rgba(${v},${(v * 0.84) | 0},${(v * 0.62) | 0},0.25)`;
      g.fillRect(rnd(i) * w, rnd(i + 5) * h, 4 + rnd(i + 9) * 8, 4 + rnd(i + 13) * 8);
    }
    for (let i = 0; i < 190; i++) {
      let x = rnd(i * 4.3) * w, y = rnd(i * 6.1) * h, a = rnd(i * 9.7) * TAU;
      g.strokeStyle = 'rgba(54,38,22,0.75)'; g.lineWidth = 1.5 + rnd(i) * 3;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += Math.cos(a) * (14 + rnd(i + k) * 26); y += Math.sin(a) * (14 + rnd(i + k) * 26); g.lineTo(x, y); a += (rnd(i * 7 + k) - 0.5) * 1.4; }
      g.stroke();
    }
  }, { repeat: [1, 1] });

  // Feathery pinnate coconut palm frond (alpha cutout)
  PT.frond = canvasTex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    // central rachis stem
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, '#5A6E32'); gr.addColorStop(1, '#3D5C22');
    g.strokeStyle = gr; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, h - 8); g.lineTo(cx, 18); g.stroke();
    // 34 pairs of slender drooping leaflets
    const pairs = 34;
    for (let i = 0; i < pairs; i++) {
      const f = i / (pairs - 1);
      const y = lerp(h - 32, 24, f);
      const env = Math.sin(f * Math.PI * 0.92 + 0.12);
      const len = (24 + env * 94) * (0.9 + rnd(i * 3.1) * 0.18);
      for (const s of [-1, 1]) {
        const droop = 18 + (1 - f) * 24 + rnd(i * 7 + s) * 10;
        const g1 = (78 + rnd(i * 5 + s) * 42) | 0;
        const r1 = (g1 * 0.48) | 0, b1 = (g1 * 0.28) | 0;
        g.strokeStyle = `rgb(${r1},${g1 + 22},${b1})`;
        g.lineWidth = 3.2 - f * 1.1;
        g.beginPath();
        g.moveTo(cx, y);
        g.quadraticCurveTo(cx + s * len * 0.58, y - 6 - f * 8, cx + s * len, y + droop);
        g.stroke();
        // subtle highlight edge
        g.strokeStyle = `rgba(148,188,76,0.35)`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(cx, y);
        g.quadraticCurveTo(cx + s * len * 0.55, y - 8 - f * 8, cx + s * len * 0.92, y + droop * 0.85);
        g.stroke();
      }
    }
  });
  PT.frond.wrapS = PT.frond.wrapT = THREE.ClampToEdgeWrapping;

  // Ringed coconut palm trunk
  PT.trunk = canvasTex(128, 512, (g, w, h) => {
    g.fillStyle = '#8C8174'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 11) {
      g.fillStyle = `rgba(54,47,38,${0.3 + rnd(y) * 0.35})`;
      g.fillRect(0, y, w, 3 + rnd(y + 1) * 2);
      g.fillStyle = `rgba(170,160,145,${0.18 + rnd(y + 2) * 0.2})`;
      g.fillRect(0, y + 4, w, 2);
    }
    for (let i = 0; i < 600; i++) {
      g.fillStyle = `rgba(60,52,44,0.18)`;
      g.fillRect(rnd(i) * w, rnd(i + 9) * h, 2, 8);
    }
  }, { repeat: [1, 4] });

  // Soft distant Konaseema treeline silhouette
  PT.treeline = canvasTex(1024, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#1E3818';
    g.fillRect(0, h * 0.68, w, h * 0.32);
    for (let i = 0; i < 140; i++) {
      const x = rnd(i * 2.1) * w, r = 14 + rnd(i * 3.7) * 26;
      const y = h * 0.65 - rnd(i * 5.3) * 24;
      const c = (26 + rnd(i * 7.1) * 24) | 0;
      g.fillStyle = `rgb(${(c * 0.7) | 0},${c + 24},${(c * 0.55) | 0})`;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
  }, { repeat: [4, 1] });

  // Expanding water ripple ring
  PT.ring = canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(220,240,255,0.75)'; g.lineWidth = 4;
    g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(220,240,255,0.35)'; g.lineWidth = 2;
    g.beginPath(); g.arc(64, 64, 38, 0, TAU); g.stroke();
  });

  return PT;
}

// ═════════ Realistic Sky Dome with Dramatic Clouds + Sun Disc ═════════
export function richSkyDome(r = 550) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color('#284C7A') },
      hor: { value: new THREE.Color('#9CB4C8') },
      bot: { value: new THREE.Color('#6A7E8C') },
      glow: { value: new THREE.Color('#FFF4D6') },
      sunDir: { value: new THREE.Vector3(-0.35, 0.55, -0.75) },
      cloudAmt: { value: 0.55 },
      cloudDark: { value: 0.15 },
      flash: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform vec3 top, hor, bot, glow, sunDir;
      uniform float cloudAmt, cloudDark, flash, uTime;
      varying vec3 vP;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x),
                   mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        for(int i=0; i<5; i++){ v += a * noise(p); p *= 2.04; a *= 0.5; }
        return v;
      }
      void main(){
        float y = vP.y;
        vec3 c = y > 0.0 ? mix(hor, top, pow(clamp(y,0.0,1.0), 0.52)) : mix(hor, bot, clamp(-y*4.0,0.0,1.0));
        vec3 sd = normalize(sunDir);
        float s = max(dot(vP, sd), 0.0);
        c += glow * (pow(s, 7.0) * 0.42 + pow(s, 180.0) * 1.8 + pow(s, 950.0) * 5.0);
        if (y > 0.01) {
          vec2 uv = vP.xz / (y + 0.18) * 1.25 + vec2(uTime * 0.012, -uTime * 0.006);
          float n1 = fbm(uv);
          float n2 = fbm(uv * 2.3 + vec2(4.2, 1.7));
          float cl = smoothstep(0.42 - cloudAmt * 0.25, 0.78 - cloudAmt * 0.15, n1 * 0.72 + n2 * 0.28);
          cl *= smoothstep(0.01, 0.16, y) * (1.0 - smoothstep(0.68, 0.98, y) * 0.35);
          vec3 clBright = mix(mix(hor, vec3(0.96, 0.97, 0.99), 0.55), glow, pow(s, 4.0) * 0.45);
          vec3 clShadow = mix(top * 0.58, vec3(0.18, 0.22, 0.28), cloudDark);
          vec3 clCol = mix(clShadow, clBright, smoothstep(0.32, 0.78, n2 + pow(s, 3.0) * 0.35));
          c = mix(c, clCol, cl * clamp(cloudAmt * 1.25, 0.0, 0.95));
        }
        c += vec3(0.82, 0.88, 1.0) * flash;
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), mat);
  m.renderOrder = -10; m.frustumCulled = false;
  return m;
}

// ═════════ Custom 3D Curved-Blade Paddy Clump Geometry ═════════
function buildPaddyClumpGeo({ blades = 11, height = 0.82, spread = 0.26, panicles = false } = {}) {
  const segs = 5;
  const pos = [], nor = [], colArr = [], idx = [];
  let vOff = 0;

  for (let b = 0; b < blades; b++) {
    const ang = (b / blades) * TAU + (rnd(b * 3.7) - 0.5) * 0.45;
    const bh = height * (0.72 + rnd(b * 5.1) * 0.42);
    const lean = spread * (0.55 + rnd(b * 7.3) * 0.85);
    const bw = 0.022 + rnd(b * 2.3) * 0.014;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const px = -sa, pz = ca; // perpendicular for blade width

    for (let s = 0; s <= segs; s++) {
      const f = s / segs;
      const w = bw * (1 - f * 0.88) * (s === 0 ? 0.85 : 1);
      // graceful parabolic arch: rises straight then bends outward
      const out = lean * (f * f * 1.15);
      const y = bh * (f - 0.22 * f * f * f);
      const rx = ca * (0.015 + out), rz = sa * (0.015 + out);
      // base dark emerald -> tip bright fresh green (neutral white-biased so instance/material tint works cleanly)
      const shade = 0.42 + 0.58 * f;
      const rCol = shade * (0.76 + f * 0.14);
      const gCol = shade * (0.98 + f * 0.02);
      const bCol = shade * (0.62 - f * 0.12);

      // tangent approx for normal
      const nx = ca * 0.35, ny = 0.85, nz = sa * 0.35;
      pos.push(rx - px * w, y, rz - pz * w, rx + px * w, y, rz + pz * w);
      nor.push(nx, ny, nz, nx, ny, nz);
      colArr.push(rCol, gCol, bCol, rCol, gCol, bCol);
      if (s < segs) {
        const a = vOff + s * 2, c = a + 1, d = a + 2, e = a + 3;
        idx.push(a, c, d, c, e, d);
      }
    }
    vOff += (segs + 1) * 2;
  }

  // Optional heavy drooping golden panicle heads (for mature/harvest stalks!)
  if (panicles) {
    const heads = 5;
    for (let h = 0; h < heads; h++) {
      const ang = (h / heads) * TAU + rnd(h * 9.1) * 0.7;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const px = -sa, pz = ca;
      const stemH = height * (0.92 + rnd(h * 4.3) * 0.2);
      const archR = spread * (0.7 + rnd(h * 6.1) * 0.6);
      const pSegs = 6;
      for (let s = 0; s <= pSegs; s++) {
        const f = s / pSegs;
        const out = archR * (0.4 + f * 1.15);
        // arches up then droops down under grain weight
        const y = stemH * (0.78 + Math.sin(f * Math.PI * 0.75) * 0.28 - f * f * 0.24);
        const w = (0.012 + Math.sin(f * Math.PI) * 0.032);
        const rx = ca * out, rz = sa * out;
        const gShade = 0.82 + 0.18 * Math.sin(f * Math.PI);
        pos.push(rx - px * w, y, rz - pz * w, rx + px * w, y, rz + pz * w);
        nor.push(0, 1, 0, 0, 1, 0);
        colArr.push(1.0 * gShade, 0.88 * gShade, 0.42 * gShade, 1.0 * gShade, 0.88 * gShade, 0.42 * gShade);
        if (s < pSegs) {
          const a = vOff + s * 2, c = a + 1, d = a + 2, e = a + 3;
          idx.push(a, c, d, c, e, d);
        }
      }
      vOff += (pSegs + 1) * 2;
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ═════════ Graceful Curved Konaseema Coconut Palm Builder ═════════
function makeCoconutPalm(seed = 0, height = 10.5) {
  paddyTextures();
  const group = new THREE.Group();
  const leanX = (rnd(seed * 3.1) - 0.5) * 2.1;
  const leanZ = (rnd(seed * 5.7) - 0.5) * 2.1;

  // curved trunk using TubeGeometry along a quadratic curve
  const curve = new THREE.QuadraticBezierCurve3(
    V3(0, 0, 0),
    V3(leanX * 0.45, height * 0.55, leanZ * 0.45),
    V3(leanX, height, leanZ)
  );
  const trunkGeo = new THREE.TubeGeometry(curve, 14, 0.22, 8, false);
  // taper trunk radius from base to crown
  const tp = trunkGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const y = tp.getY(i), f = clamp(y / height);
    const center = curve.getPoint(f);
    const scale = lerp(1.35, 0.58, f);
    tp.setXYZ(i, center.x + (tp.getX(i) - center.x) * scale, y, center.z + (tp.getZ(i) - center.z) * scale);
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, new THREE.MeshStandardMaterial({
    map: PT.trunk, roughness: 0.92, color: '#B4A99A',
  }));
  trunk.castShadow = true; trunk.receiveShadow = true;
  group.add(trunk);

  // Crown group (for wind sway!)
  const crown = new THREE.Group();
  crown.position.set(leanX, height, leanZ);
  group.add(crown);

  // Cluster of green coconuts under the fronds
  const nutGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const nutMat = new THREE.MeshStandardMaterial({ color: '#4E6B24', roughness: 0.65 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + seed;
    const nut = new THREE.Mesh(nutGeo, nutMat);
    nut.position.set(Math.cos(a) * 0.24, -0.18 - (i % 2) * 0.1, Math.sin(a) * 0.24);
    nut.scale.set(0.9, 1.15, 0.9);
    crown.add(nut);
  }

  // 12 arched drooping feathery fronds
  const frondGeo = new THREE.PlaneGeometry(1.55, 3.8, 2, 10);
  const fp = frondGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const y = fp.getY(i) + 1.9; // 0 at base, 3.8 at tip
    const f = y / 3.8;
    const x = fp.getX(i);
    // arch forward (+z) and droop downward (-y)
    const archZ = f * 3.45;
    const archY = Math.sin(f * Math.PI * 0.82) * 1.05 - f * f * 1.45;
    // subtle V-fold along frond width
    const vFold = -Math.abs(x) * 0.14;
    fp.setXYZ(i, x, archY + vFold, archZ);
  }
  frondGeo.computeVertexNormals();
  const frondMat = new THREE.MeshStandardMaterial({
    map: PT.frond, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.72, color: '#9AB872',
  });

  const frondCount = 12;
  for (let i = 0; i < frondCount; i++) {
    const tier = i < 5 ? 0 : 1; // upper & lower ring
    const a = (i / frondCount) * TAU + seed * 1.3 + tier * 0.35;
    const fm = new THREE.Mesh(frondGeo, frondMat);
    fm.rotation.y = a;
    fm.rotation.x = tier === 0 ? -0.35 + rnd(i + seed) * 0.18 : 0.12 + rnd(i * 2 + seed) * 0.22;
    fm.scale.setScalar(0.85 + rnd(i * 3 + seed) * 0.32);
    fm.castShadow = true;
    crown.add(fm);
  }

  group.userData = { crown, seed };
  return group;
}

// ═════════ Sculpted Organic Mud Bund (Gattu) ═════════
function makeMudBund(length = 38, width = 1.65, height = 0.42, { notchX = null } = {}) {
  paddyTextures();
  const segX = Math.max(40, Math.round(length * 3)), segZ = 14;
  const g = new THREE.PlaneGeometry(length, width, segX, segZ);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const zn = Math.abs(z) / (width * 0.5); // 0 at center, 1 at edge
    // rounded organic mound profile
    let h = height * Math.pow(Math.max(0, 1 - zn * zn * 0.92), 0.65);
    // lumpy clod displacement
    h += (fbm(x * 0.75 + 3.1, z * 1.4 + 1.7, 4) * 0.085) * (1 - zn * 0.5);
    h += (fbm(x * 2.8, z * 3.1, 2) * 0.025);
    // optional carved water-inlet cut
    if (notchX !== null) {
      const nd = Math.abs(x - notchX);
      const cut = 1 - ss(0.32, 0.85, nd);
      h = lerp(h, 0.04, cut);
    }
    // bury edges smoothly into water bed
    if (zn > 0.9) h -= (zn - 0.9) * 2.5;
    p.setY(i, h);
  }
  g.computeVertexNormals();
  const sMap = PT.soil.clone(); sMap.needsUpdate = true; sMap.wrapS = sMap.wrapT = THREE.RepeatWrapping; sMap.repeat.set(length * 0.45, 1.4);
  const sBump = PT.soilBump.clone(); sBump.needsUpdate = true; sBump.wrapS = sBump.wrapT = THREE.RepeatWrapping; sBump.repeat.set(length * 0.45, 1.4);
  const mat = new THREE.MeshStandardMaterial({
    map: sMap, bumpMap: sBump, bumpScale: 0.09, roughness: 0.86, metalness: 0.04, color: '#9E8264',
  });
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ═════════ HERO KONASEEMA MACRO PADDY WORLD ═════════
export function makePaddyStage(E) {
  paddyTextures();
  const scene = new THREE.Scene();
  const sky = richSkyDome(520);
  scene.add(sky);

  const sun = new THREE.DirectionalLight('#FFF4DF', 3.0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 180 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight('#C6DCF0', '#4A3C28', 0.92);
  scene.add(hemi);
  scene.fog = new THREE.FogExp2('#9EB4C4', 0.006);

  // Precompute PMREM envMaps for rich sky/cloud reflections on dark glossy water!
  const pm = new THREE.PMREMGenerator(E.renderer);
  const envCache = {};
  const STAGE_TOD = {
    overcast: { top: '#2C4258', hor: '#7A92A6', bot: '#465864', glow: '#D8E6F0', sun: '#EEF4FA', sunI: 2.3, sunDir: [-0.35, 0.72, -0.6], hemiS: '#A8C0D6', hemiG: '#3E3626', hemiI: 1.0, fog: '#6C8496', fogD: 0.0038, cloudAmt: 0.72, cloudDark: 0.25, exposure: 0.98 },
    sunlit:   { top: '#1854A4', hor: '#8EC4EC', bot: '#6A9EC2', glow: '#FFF8DF', sun: '#FFF6DC', sunI: 3.8, sunDir: [-0.42, 0.78, -0.48], hemiS: '#BDE0FC', hemiG: '#584E32', hemiI: 0.96, fog: '#94BCE0', fogD: 0.0022, cloudAmt: 0.04, cloudDark: 0.02, exposure: 1.04 },
    monsoon:  { top: '#182A3C', hor: '#465E72', bot: '#2E404E', glow: '#98B4C8', sun: '#B8D0E4', sunI: 1.55, sunDir: [-0.3, 0.65, -0.7], hemiS: '#6E889E', hemiG: '#222C22', hemiI: 0.96, fog: '#485E70', fogD: 0.0062, cloudAmt: 0.90, cloudDark: 0.56, exposure: 0.92 },
    cyclone:  { top: '#0D1520', hor: '#263544', bot: '#16202A', glow: '#647C90', sun: '#7A96B0', sunI: 0.85, sunDir: [0.35, 0.5, -0.6], hemiS: '#3E5266', hemiG: '#161E18', hemiI: 0.78, fog: '#243442', fogD: 0.0075, cloudAmt: 0.98, cloudDark: 0.84, exposure: 0.86 },
    mist:     { top: '#2A4E78', hor: '#E6D6B8', bot: '#B8A68C', glow: '#FFE6A8', sun: '#FFD68C', sunI: 3.1, sunDir: [-0.72, 0.22, -0.64], hemiS: '#D4DFEC', hemiG: '#6A5838', hemiI: 0.92, fog: '#D4C8B4', fogD: 0.0046, cloudAmt: 0.28, cloudDark: 0.06, exposure: 1.02 },
    golden:   { top: '#1E467A', hor: '#F6B868', bot: '#C27E3E', glow: '#FFA83E', sun: '#FFC86C', sunI: 3.9, sunDir: [-0.78, 0.22, -0.56], hemiS: '#D8CCDC', hemiG: '#6A4C24', hemiI: 0.88, fog: '#DFAA72', fogD: 0.0032, cloudAmt: 0.34, cloudDark: 0.10, exposure: 1.05 },
    dry:      { top: '#4A6E94', hor: '#E2BA78', bot: '#B88E54', glow: '#FFE6A8', sun: '#FFE8B0', sunI: 3.8, sunDir: [-0.32, 0.80, -0.44], hemiS: '#E0CBA4', hemiG: '#8A6234', hemiI: 0.84, fog: '#CCA874', fogD: 0.0035, cloudAmt: 0.14, cloudDark: 0.04, exposure: 1.02 },
  };
  for (const k of Object.keys(STAGE_TOD)) {
    const p = STAGE_TOD[k];
    const es = new THREE.Scene(), ed = richSkyDome(40);
    ed.material.uniforms.top.value.set(p.top);
    ed.material.uniforms.hor.value.set(p.hor);
    ed.material.uniforms.bot.value.set(p.bot);
    ed.material.uniforms.glow.value.set(p.glow);
    ed.material.uniforms.sunDir.value.set(...p.sunDir);
    ed.material.uniforms.cloudAmt.value = p.cloudAmt;
    ed.material.uniforms.cloudDark.value = p.cloudDark;
    es.add(ed);
    envCache[k] = pm.fromScene(es, 0, 0.1, 120).texture;
  }

  // 1) Muddy paddy bed + dry cracked soil blendable ground
  const bedMap = PT.soil.clone(); bedMap.needsUpdate = true; bedMap.wrapS = bedMap.wrapT = THREE.RepeatWrapping; bedMap.repeat.set(22, 22);
  const bedBump = PT.soilBump.clone(); bedBump.needsUpdate = true; bedBump.wrapS = bedBump.wrapT = THREE.RepeatWrapping; bedBump.repeat.set(22, 22);
  const bedMat = new THREE.MeshStandardMaterial({ map: bedMap, bumpMap: bedBump, bumpScale: 0.07, roughness: 0.92, color: '#584836' });
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), bedMat);
  bed.rotation.x = -Math.PI / 2; bed.position.y = -0.08; bed.receiveShadow = true;
  scene.add(bed);

  // Dry cracked overlay (for drought / post-rain dry contrast)
  const dryMap = PT.drySoil.clone(); dryMap.needsUpdate = true; dryMap.wrapS = dryMap.wrapT = THREE.RepeatWrapping; dryMap.repeat.set(16, 16);
  const dryBedMat = new THREE.MeshStandardMaterial({ map: dryMap, bumpMap: bedBump, bumpScale: 0.08, roughness: 0.96, transparent: true, opacity: 0 });
  const dryBed = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), dryBedMat);
  dryBed.rotation.x = -Math.PI / 2; dryBed.position.y = -0.07; dryBed.receiveShadow = true;
  scene.add(dryBed);

  // Far horizon lush green delta plain + treeline silhouette ring
  const farPlainMat = new THREE.MeshStandardMaterial({ color: '#6E9A48', roughness: 0.95 });
  const farPlain = new THREE.Mesh(new THREE.RingGeometry(45, 420, 48), farPlainMat);
  farPlain.rotation.x = -Math.PI / 2; farPlain.position.y = -0.15;
  scene.add(farPlain);

  const treeline = new THREE.Mesh(
    new THREE.CylinderGeometry(180, 180, 16, 48, 1, true),
    new THREE.MeshBasicMaterial({ map: PT.treeline, transparent: true, side: THREE.BackSide, fog: true })
  );
  treeline.position.y = 6.2;
  scene.add(treeline);

  // 2) Dark Mirror-Reflective Standing Paddy Water (just like f1_water.jpg & f2_bund.jpg!)
  const rip1 = TEX.ripple.clone(); rip1.needsUpdate = true; rip1.wrapS = rip1.wrapT = THREE.RepeatWrapping; rip1.repeat.set(22, 22);
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#121B17',
    roughness: 0.045,
    metalness: 0.24,
    normalMap: rip1,
    normalScale: new THREE.Vector2(0.08, 0.08),
    envMapIntensity: 2.75,
    transparent: true,
    opacity: 0.94,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.y = 0.05; water.receiveShadow = true;
  scene.add(water);

  // 3) Sculpted Organic Mud Bunds (Gattu) dividing hero plots
  const bundGroup = new THREE.Group();
  const mainBund = makeMudBund(64, 1.75, 0.42, { notchX: 2.4 }); // hero walkway bund at z = 0!
  mainBund.position.set(0, 0, 0);
  const backBund = makeMudBund(64, 1.55, 0.38);
  backBund.position.set(0, 0, -14.5);
  const frontBund = makeMudBund(64, 1.5, 0.38);
  frontBund.position.set(0, 0, 14.5);
  const leftBund = makeMudBund(42, 1.45, 0.38);
  leftBund.rotation.y = Math.PI / 2; leftBund.position.set(-14, 0, -4);
  const rightBund = makeMudBund(42, 1.45, 0.38);
  rightBund.rotation.y = Math.PI / 2; rightBund.position.set(14, 0, -4);
  bundGroup.add(mainBund, backBund, frontBund, leftBund, rightBund);
  scene.add(bundGroup);

  // 4) Canal Inlet Pipe & Flowing Water Stream at notchX = 2.4 on mainBund!
  const inletGroup = new THREE.Group();
  inletGroup.position.set(2.4, 0.16, 0);
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 1.9, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: '#383A3E', roughness: 0.72, side: THREE.DoubleSide })
  );
  pipe.rotation.x = Math.PI / 2; pipe.castShadow = true;
  const streamGeo = new THREE.CylinderGeometry(0.08, 0.14, 1.15, 10, 8, false);
  const sp = streamGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const y = sp.getY(i); // -0.575..0.575
    const f = 0.5 - y / 1.15; // 0 at pipe mouth, 1 at splash
    sp.setZ(i, sp.getZ(i) + f * 0.65);
    sp.setY(i, 0.02 - f * f * 0.22);
  }
  streamGeo.computeVertexNormals();
  const streamMat = new THREE.MeshStandardMaterial({
    color: '#B6D4E2', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.82, envMapIntensity: 2.0,
  });
  const stream = new THREE.Mesh(streamGeo, streamMat);
  stream.position.set(0, 0, 0.85);
  inletGroup.add(pipe, stream);
  scene.add(inletGroup);

  // 5) Dense Instanced 3D Curved-Blade Paddy Clumps in Neat Konaseema Rows!
  // Two instanced meshes: lush blades + drooping golden panicles (for harvest morph!)
  const clumpGeo = buildPaddyClumpGeo({ blades: 10, height: 0.86, spread: 0.26, panicles: false });
  const panicleGeo = buildPaddyClumpGeo({ blades: 6, height: 0.94, spread: 0.30, panicles: true });

  const uWind = { value: 0 }, uTime = { value: 0 }, uRipen = { value: 0 }, uGrow = { value: 1 };
  function attachPaddyShader(mat, isGoldLayer = false) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = uWind; sh.uniforms.uTime = uTime; sh.uniforms.uRipen = uRipen; sh.uniforms.uGrow = uGrow;
      sh.vertexShader = 'uniform float uWind, uTime, uRipen, uGrow;\n' + sh.vertexShader;
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float hN = clamp(position.y / 0.95, 0.0, 1.0);
        transformed.y *= max(0.05, uGrow);
        float wx = instanceMatrix[3].x, wz = instanceMatrix[3].z;
        float sway = (0.04 + uWind * 0.34) * sin(uTime * (2.2 + uWind * 4.5) + wx * 0.45 + wz * 0.35);
        float bend = uWind * 0.42;
        transformed.x += (sway + bend) * hN * hN;
        transformed.z += sway * 0.35 * hN * hN;
      `);
      if (!isGoldLayer) {
        sh.fragmentShader = 'uniform float uRipen;\n' + sh.fragmentShader;
        sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          vec3 goldCol = vec3(0.95, 0.72, 0.16);
          diffuseColor.rgb = mix(diffuseColor.rgb, goldCol, clamp(uRipen, 0.0, 1.0) * 0.96);
        `);
      }
    };
  }

  const paddyMat = new THREE.MeshStandardMaterial({
    vertexColors: true, color: '#5DA630', roughness: 0.68, metalness: 0.02, side: THREE.DoubleSide,
  });
  attachPaddyShader(paddyMat, false);

  const panicleMat = new THREE.MeshStandardMaterial({
    vertexColors: true, color: '#F5C438', emissive: '#5C3A06', emissiveIntensity: 0.18, roughness: 0.58, metalness: 0.04, side: THREE.DoubleSide,
  });
  attachPaddyShader(panicleMat, true);

  // Place clumps in neat agricultural rows avoiding bunds!
  const pts = [];
  for (let z = -22; z <= 13.2; z += 0.56) {
    if (Math.abs(z) < 1.05 || Math.abs(z + 14.5) < 0.95 || Math.abs(z - 14.5) < 0.95) continue;
    for (let x = -22; x <= 22; x += 0.56) {
      if (Math.abs(x + 14) < 0.9 || Math.abs(x - 14) < 0.9) continue;
      // denser near hero area (|x|<13, -13<z<12), slightly sparser far
      const dist = Math.hypot(x, z);
      if (dist > 15 && rnd(x * 13.7 + z * 7.3) > 0.45) continue;
      pts.push([
        x + (rnd(x * 3.1 + z * 5.7) - 0.5) * 0.14,
        z + (rnd(x * 7.1 + z * 2.9) - 0.5) * 0.14,
        rnd(x * 11.3 + z * 17.1) * TAU,
        0.78 + rnd(x * 5.3 + z * 9.7) * 0.46,
      ]);
    }
  }

  const paddyInst = new THREE.InstancedMesh(clumpGeo, paddyMat, pts.length);
  const panicleInst = new THREE.InstancedMesh(panicleGeo, panicleMat, pts.length);
  const dummy = new THREE.Object3D();
  const cVar = new THREE.Color();
  pts.forEach(([x, z, rot, sc], i) => {
    dummy.position.set(x, -0.04, z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    paddyInst.setMatrixAt(i, dummy.matrix);
    panicleInst.setMatrixAt(i, dummy.matrix);
    cVar.setHSL(0.24 + (rnd(i * 4.7) - 0.5) * 0.04, 0.55 + rnd(i * 2.3) * 0.18, 0.44 + rnd(i * 6.1) * 0.16);
    paddyInst.setColorAt(i, cVar);
  });
  paddyInst.instanceMatrix.needsUpdate = true;
  paddyInst.instanceColor.needsUpdate = true;
  panicleInst.instanceMatrix.needsUpdate = true;
  panicleInst.visible = false;
  scene.add(paddyInst, panicleInst);

  // 6) Tall Graceful Konaseema Coconut Palm Groves lining the horizon & bunds (6.2–8.4m so lush feathery crowns frame the top third!)
  const palms = [];
  const palmCoords = [
    [-16, -15, 7.2], [-11, -15.5, 8.2], [-6.2, -15.2, 6.6], [-2.5, -16.2, 8.4],
    [1.8, -15.4, 7.4], [5.5, -15.8, 8.0], [9.8, -15.1, 6.8], [14.5, -15.6, 8.2],
    [18.5, -16.5, 7.4], [-20, -14.8, 7.8],
    [-14.5, -5.5, 7.5], [-14.2, 3.5, 6.8], [14.4, -6.0, 7.8], [14.6, 4.2, 7.2],
    [-18, -24, 9.2], [-9, -25, 8.5], [0, -26, 9.5], [8, -25, 8.8], [17, -24, 8.4],
    [-12, 15.2, 7.5], [-4, 15.5, 8.0], [6, 15.3, 7.2], [13, 15.6, 8.2],
  ];
  palmCoords.forEach(([x, z, h], i) => {
    const p = makeCoconutPalm(i + 1, h);
    p.position.set(x, -0.1, z);
    scene.add(p);
    palms.push(p);
  });

  // 7) Expanding Raindrop Ripples on the Dark Glossy Water
  const ripCount = 48;
  const ripGeo = new THREE.PlaneGeometry(0.65, 0.65); ripGeo.rotateX(-Math.PI / 2);
  const ripMat = new THREE.MeshBasicMaterial({ map: PT.ring, transparent: true, opacity: 0.55, depthWrite: false });
  const ripples = [];
  for (let i = 0; i < ripCount; i++) {
    const rm = new THREE.Mesh(ripGeo, ripMat.clone());
    rm.position.set((rnd(i * 3.1) - 0.5) * 14, 0.065, 1.5 + (rnd(i * 5.7) - 0.5) * 11);
    rm.visible = false;
    scene.add(rm);
    ripples.push({ m: rm, phase: rnd(i * 7.9) });
  }

  // 8) Floating Water Droplets / Germinating Seeds on water surface (like f1_water.jpg)
  const seedGeo = new THREE.SphereGeometry(0.022, 6, 5);
  const seedMat = new THREE.MeshStandardMaterial({ color: '#E8E6D8', roughness: 0.35 });
  const floatSeeds = new THREE.InstancedMesh(seedGeo, seedMat, 60);
  for (let i = 0; i < 60; i++) {
    dummy.position.set((rnd(i * 2.9) - 0.5) * 3.2, 0.055, 1.4 + rnd(i * 4.3) * 3.6);
    dummy.scale.set(1.2, 0.5, 0.8);
    dummy.rotation.set(0, rnd(i) * TAU, 0);
    dummy.updateMatrix();
    floatSeeds.setMatrixAt(i, dummy.matrix);
  }
  floatSeeds.instanceMatrix.needsUpdate = true;
  floatSeeds.visible = false;
  scene.add(floatSeeds);

  // 9) Rain streaks in this scene
  const rainN = 750;
  const rainPos = new Float32Array(rainN * 6), rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: '#D6E8F6', transparent: true, opacity: 0.42, depthWrite: false });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false; rainLines.visible = false;
  scene.add(rainLines);

  // 10) Morning December Mist sprites
  const mistN = 90;
  const mistPos = new Float32Array(mistN * 3), mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const mistMat = new THREE.PointsMaterial({ map: TEX.dot, size: 5.5, transparent: true, opacity: 0, depthWrite: false, color: '#EEF5FA' });
  const mistPts = new THREE.Points(mistGeo, mistMat);
  mistPts.frustumCulled = false;
  scene.add(mistPts);

  function setMood(name, t = 0, { flash = 0 } = {}) {
    const p = STAGE_TOD[name] || STAGE_TOD.overcast;
    const u = sky.material.uniforms;
    u.top.value.set(p.top); u.hor.value.set(p.hor); u.bot.value.set(p.bot);
    u.glow.value.set(p.glow); u.sunDir.value.set(...p.sunDir);
    u.cloudAmt.value = p.cloudAmt; u.cloudDark.value = p.cloudDark;
    u.flash.value = flash; u.uTime.value = t;
    sun.color.set(p.sun); sun.intensity = p.sunI;
    sun.position.set(p.sunDir[0] * 60, p.sunDir[1] * 60, p.sunDir[2] * 60);
    hemi.color.set(p.hemiS); hemi.groundColor.set(p.hemiG); hemi.intensity = p.hemiI;
    scene.fog.color.set(p.fog); scene.fog.density = p.fogD;
    scene.environment = envCache[name] || envCache.overcast;
    return p;
  }

  function update(t, {
    mood = 'overcast',
    waterLevel = 0.05,
    grow = 1.0,
    ripen = 0.0,
    wind = 0.15,
    rain = 0.0,
    mist = 0.0,
    dry = 0.0,
    inletFlow = 0.0,
    showSeeds = false,
    flash = 0,
    rainCenter = V3(0, 0, 0),
  } = {}) {
    const p = setMood(mood, t, { flash });
    uTime.value = t; uWind.value = wind; uRipen.value = ripen; uGrow.value = grow;

    // Water & dry soil transition
    water.position.y = waterLevel;
    water.visible = waterLevel > -0.075;
    rip1.offset.set(t * 0.03, t * 0.02);
    waterMat.normalScale.setScalar(0.06 + wind * 0.25 + rain * 0.22);
    dryBedMat.opacity = clamp(dry);
    farPlainMat.color.set(dry > 0.5 ? '#A69066' : (ripen > 0.5 ? '#C4A042' : '#5E8A38'));

    // Paddy visibility & golden panicle layer
    paddyInst.visible = grow > 0.04;
    panicleInst.visible = ripen > 0.35 && grow > 0.4;

    // Inlet pipe water stream
    inletGroup.visible = inletFlow > 0.01 || Math.abs(waterLevel) < 0.2;
    stream.visible = inletFlow > 0.02;
    stream.scale.set(0.6 + 0.4 * inletFlow, 1, 0.6 + 0.4 * inletFlow);

    // Floating seeds
    floatSeeds.visible = showSeeds;

    // Palm sway
    for (const pl of palms) {
      const sw = (0.015 + wind * 0.14) * Math.sin(t * (1.8 + wind * 3.8) + pl.userData.seed);
      pl.userData.crown.rotation.z = sw - wind * 0.22;
      pl.userData.crown.rotation.x = sw * 0.4;
    }

    // Raindrop ripples on water
    for (const rp of ripples) {
      rp.m.visible = rain > 0.05 && water.visible;
      if (!rp.m.visible) continue;
      const ph = ((t * (1.2 + rain * 0.9) + rp.phase) % 1 + 1) % 1;
      const sc = 0.15 + ph * 1.45;
      rp.m.scale.set(sc, 1, sc);
      rp.m.position.y = waterLevel + 0.012;
      rp.m.material.opacity = (1 - ph) * 0.55 * clamp(rain);
    }

    // Rain streaks
    rainLines.visible = rain > 0.02;
    if (rainLines.visible) {
      rainMat.opacity = 0.2 + 0.38 * clamp(rain);
      const speed = 15 + 10 * rain, slant = 0.18 + wind * 0.65, len = 0.6 + 0.85 * rain;
      for (let i = 0; i < rainN; i++) {
        const ph = ((t * speed / 18 + rnd(i * 3.1)) % 1 + 1) % 1;
        const rx = (rnd(i * 1.7) - 0.5) * 28, rz = (rnd(i * 2.9) - 0.5) * 28;
        const y = rainCenter.y + 18 * (1 - ph) - 0.5;
        const x = rainCenter.x + rx + slant * (1 - ph) * 18;
        const z = rainCenter.z + rz;
        rainPos[i * 6] = x; rainPos[i * 6 + 1] = y; rainPos[i * 6 + 2] = z;
        rainPos[i * 6 + 3] = x + slant * len; rainPos[i * 6 + 4] = y + len; rainPos[i * 6 + 5] = z;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Mist
    mistPts.visible = mist > 0.02;
    if (mistPts.visible) {
      mistMat.opacity = mist * 0.32;
      for (let i = 0; i < mistN; i++) {
        const a = rnd(i * 2.1) * TAU, r = 3 + rnd(i * 3.7) * 24;
        mistPos[i * 3] = Math.cos(a) * r + Math.sin(t * 0.3 + i) * 1.2;
        mistPos[i * 3 + 1] = 0.8 + rnd(i * 5.3) * 3.2;
        mistPos[i * 3 + 2] = Math.sin(a) * r - 4;
      }
      mistGeo.attributes.position.needsUpdate = true;
    }

    return p;
  }

  return { scene, sky, sun, hemi, update, setMood, STAGE_TOD, water, mainBund, inletGroup };
}

// ═════════ 3D SOIL & WATER CROSS-SECTION CUTAWAY STAGE (like f3_cutaway.jpg!) ═════════
export function makeCutawayStage(E) {
  paddyTextures();
  const scene = new THREE.Scene();
  const sky = richSkyDome(300);
  scene.add(sky);

  const sun = new THREE.DirectionalLight('#FFF4E0', 3.1);
  sun.position.set(-14, 24, 18);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 80 });
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#C6DCF0', '#5A4834', 1.12);
  scene.add(hemi);
  // Soft front fill so craggy soil cutaway wall shows rich earthy texture (like f3_cutaway.jpg)
  const frontFill = new THREE.DirectionalLight('#F2E0C8', 1.55);
  frontFill.position.set(1.5, 1.2, 9);
  scene.add(frontFill);
  scene.fog = new THREE.FogExp2('#9CB2C4', 0.008);

  const pm = new THREE.PMREMGenerator(E.renderer);
  const es = new THREE.Scene(), ed = richSkyDome(40); es.add(ed);
  scene.environment = pm.fromScene(es, 0, 0.1, 120).texture;

  // 1) Sculpted craggy vertical Soil Cross-Section Wall (y = -3.8 to y = 0.0, front face at z = 0)
  const wallGeo = new THREE.PlaneGeometry(12, 4.0, 96, 48);
  const wp = wallGeo.attributes.position;
  for (let i = 0; i < wp.count; i++) {
    const x = wp.getX(i), y = wp.getY(i);
    // rugged organic earth profile
    const zDisp = fbm(x * 1.1 + 2.3, y * 1.3 + 4.1, 4) * 0.16 + fbm(x * 3.5, y * 3.5, 2) * 0.04;
    wp.setZ(i, zDisp);
  }
  wallGeo.computeVertexNormals();
  const sMap = PT.soil.clone(); sMap.needsUpdate = true; sMap.wrapS = sMap.wrapT = THREE.RepeatWrapping; sMap.repeat.set(3.2, 1.4);
  const sBump = PT.soilBump.clone(); sBump.needsUpdate = true; sBump.wrapS = sBump.wrapT = THREE.RepeatWrapping; sBump.repeat.set(3.2, 1.4);
  const wallMat = new THREE.MeshStandardMaterial({
    map: sMap, bumpMap: sBump, bumpScale: 0.16, roughness: 0.92, color: '#9A7856',
  });
  const soilWall = new THREE.Mesh(wallGeo, wallMat);
  soilWall.position.set(0, -2.0, 0); soilWall.receiveShadow = true;
  scene.add(soilWall);

  // Top soil bed extending backward (-z)
  const topSoil = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 16),
    new THREE.MeshStandardMaterial({ map: sMap, bumpMap: sBump, bumpScale: 0.08, roughness: 0.9, color: '#584430' })
  );
  topSoil.rotation.x = -Math.PI / 2; topSoil.position.set(0, 0, -8); topSoil.receiveShadow = true;
  scene.add(topSoil);

  // 2) Translucent Glass-Like Standing Water Layer sitting on top of soil (y = 0 to waterH)
  const waterBoxMat = new THREE.MeshStandardMaterial({
    color: '#2B3832', roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.72, envMapIntensity: 2.2,
  });
  const waterBox = new THREE.Mesh(new THREE.BoxGeometry(12, 0.38, 12), waterBoxMat);
  waterBox.position.set(0, 0.19, -5.92);
  scene.add(waterBox);

  // Crisp glowing horizontal waterline rim on the cut edge (signature look of f3_cutaway.jpg!)
  const rimMat = new THREE.MeshBasicMaterial({ color: '#E8DFCF', transparent: true, opacity: 0.82 });
  const waterRim = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.045), rimMat);
  waterRim.position.set(0, 0.38, 0.10);
  scene.add(waterRim);

  // 3) Hanging 3D Rice Roots inside the cut soil face!
  const rootGroup = new THREE.Group();
  const rootMat = new THREE.MeshStandardMaterial({ color: '#BFB49A', roughness: 0.85 });
  const rootXPositions = [-1.45, -0.55, 0.35, 1.25];
  rootXPositions.forEach((rx, idx) => {
    for (let r = 0; r < 10; r++) {
      const spreadX = (rnd(idx * 31 + r * 7) - 0.5) * 0.48;
      const midX = (rnd(idx * 19 + r * 5) - 0.5) * 0.25;
      const len = 0.45 + rnd(idx * 17 + r * 11) * 0.65;
      const rc = new THREE.QuadraticBezierCurve3(
        V3(rx, 0.04, 0.13),
        V3(rx + spreadX * 0.45 + midX, -len * 0.48, 0.17 + rnd(r) * 0.04),
        V3(rx + spreadX, -len, 0.13)
      );
      const rm = new THREE.Mesh(new THREE.TubeGeometry(rc, 8, 0.0055 + rnd(r + 2) * 0.0045, 5, false), rootMat);
      rootGroup.add(rm);
    }
  });
  scene.add(rootGroup);

  // 4) Lush Hero Paddy Clumps rising right out of the cutaway soil + dense rows behind!
  const heroGeo = buildPaddyClumpGeo({ blades: 14, height: 1.35, spread: 0.38, panicles: false });
  const heroGoldGeo = buildPaddyClumpGeo({ blades: 8, height: 1.42, spread: 0.42, panicles: true });
  const heroMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#58A82C', roughness: 0.62, side: THREE.DoubleSide });
  const heroGoldMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#E0AF38', roughness: 0.68, side: THREE.DoubleSide });

  const heroStalks = new THREE.Group();
  const heroGoldStalks = new THREE.Group();
  // Front hero clumps aligned with roots
  rootXPositions.forEach((rx, i) => {
    const m = new THREE.Mesh(heroGeo, heroMat);
    m.position.set(rx, 0, -0.05); m.rotation.y = i * 1.1; m.scale.setScalar(1.05 + rnd(i) * 0.15);
    heroStalks.add(m);
    const mg = new THREE.Mesh(heroGoldGeo, heroGoldMat);
    mg.position.copy(m.position); mg.rotation.copy(m.rotation); mg.scale.copy(m.scale);
    heroGoldStalks.add(mg);
  });
  // Dense mid-ground rows behind the cut edge
  for (let z = -0.6; z >= -7.5; z -= 0.62) {
    for (let x = -4.5; x <= 4.5; x += 0.62) {
      const m = new THREE.Mesh(heroGeo, heroMat);
      m.position.set(x + (rnd(x * 3 + z) - 0.5) * 0.18, 0, z);
      m.rotation.y = rnd(x * 7 + z * 5) * TAU;
      m.scale.setScalar(0.85 + rnd(x + z * 9) * 0.35);
      heroStalks.add(m);
      const mg = new THREE.Mesh(heroGoldGeo, heroGoldMat);
      mg.position.copy(m.position); mg.rotation.copy(m.rotation); mg.scale.copy(m.scale);
      heroGoldStalks.add(mg);
    }
  }
  scene.add(heroStalks, heroGoldStalks);

  // 5) Bokeh-blurred Konaseema Coconut Palms behind the cutaway (just like f3_cutaway.jpg!)
  const bgPalms = [];
  [[-3.6, -14, 7.6], [-1.2, -16, 8.4], [1.8, -15, 7.8], [4.2, -14.5, 7.2]].forEach(([x, z, h], i) => {
    const p = makeCoconutPalm(40 + i, h);
    p.position.set(x, -0.2, z);
    scene.add(p);
    bgPalms.push(p);
  });

  // 6) Glowing Water / Oxygen Droplets inside the water layer & along roots
  const bubN = 45;
  const bubGeo = new THREE.SphereGeometry(0.032, 8, 6);
  const bubMat = new THREE.MeshBasicMaterial({ color: '#CBEBFF', transparent: true, opacity: 0.85 });
  const bubbles = [];
  for (let i = 0; i < bubN; i++) {
    const bm = new THREE.Mesh(bubGeo, bubMat);
    bm.position.set((rnd(i * 3.3) - 0.5) * 4.2, 0.08 + rnd(i * 5.1) * 0.28, 0.15);
    scene.add(bm);
    bubbles.push({ m: bm, x0: bm.position.x, y0: bm.position.y, spd: 0.3 + rnd(i * 7.1) * 0.5, ph: rnd(i * 9.3) });
  }

  function update(t, {
    waterH = 0.38,
    grow = 1.0,
    ripen = 0.0,
    showBubbles = 1.0,
    dry = 0.0,
    mood = 'overcast',
  } = {}) {
    // Sky mood
    const u = sky.material.uniforms;
    u.uTime.value = t;
    if (mood === 'golden') {
      u.top.value.set('#31548A'); u.hor.value.set('#F4C284'); u.glow.value.set('#FFB868');
      sun.color.set('#FFD094'); sun.intensity = 3.2;
    } else if (mood === 'monsoon') {
      u.top.value.set('#243242'); u.hor.value.set('#5E7080'); u.glow.value.set('#B8CAD8');
      sun.color.set('#C8D8E6'); sun.intensity = 1.8;
    } else if (mood === 'sunlit') {
      u.top.value.set('#25589E'); u.hor.value.set('#A8CBE4'); u.glow.value.set('#FFF8E2');
      sun.color.set('#FFF6E0'); sun.intensity = 3.4;
    } else {
      u.top.value.set('#38506A'); u.hor.value.set('#96A8B8'); u.glow.value.set('#E8EEF2');
      sun.color.set('#EEF4FA'); sun.intensity = 2.6;
    }

    // Water height
    const wh = Math.max(0.001, waterH);
    waterBox.visible = waterH > 0.015;
    waterBox.scale.y = wh / 0.38;
    waterBox.position.y = wh * 0.5;
    waterRim.visible = waterH > 0.015;
    waterRim.position.y = wh;

    // Soil color (rich dark wet vs dry brown)
    wallMat.color.set(dry > 0.5 ? '#B69672' : '#967452');

    // Crop growth & golden ripening
    heroStalks.scale.y = Math.max(0.05, grow);
    heroStalks.visible = grow > 0.05;
    heroMat.color.set('#58A82C').lerp(col('#D4A236'), ripen);
    heroGoldStalks.scale.y = Math.max(0.05, grow);
    heroGoldStalks.visible = ripen > 0.35 && grow > 0.4;

    // Gentle sway
    const sw = Math.sin(t * 2.1) * 0.03;
    heroStalks.rotation.z = sw;
    heroGoldStalks.rotation.z = sw;

    // Bubbles moving gently in the water layer
    for (const b of bubbles) {
      b.m.visible = showBubbles > 0.05 && waterH > 0.06;
      if (!b.m.visible) continue;
      b.m.position.x = b.x0 + Math.sin(t * b.spd + b.ph * TAU) * 0.25;
      b.m.position.y = clamp(0.04 + ((b.y0 + Math.sin(t * 1.4 + b.ph * 6) * 0.06) % Math.max(0.08, waterH - 0.04)), 0.04, waterH - 0.03);
    }

    for (const pl of bgPalms) {
      pl.userData.crown.rotation.z = Math.sin(t * 1.5 + pl.userData.seed) * 0.025;
    }
  }

  return { scene, sky, sun, hemi, update, heroStalks, rootGroup };
}
