import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1080;
const H = 1920;
const DURATION = 12.0;

// Deterministic PRNG
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

// Winding Godavari irrigation canal centerline X(z)
function canalCenterX(z) {
  return Math.sin(z * 0.055) * 4.8 + Math.cos(z * 0.024) * 2.2 - 1.5;
}

// Canal half-width
function canalHalfW(z) {
  return 3.4 + 0.7 * Math.sin(z * 0.04 + 1.0);
}

// Terrain height function:
// z > 12  : Parched dry cracked plain (Beat 1: 0-3s)
// z <= 12 : Lush Konaseema terraced paddy plots + raised bunds + carved Godavari canal (Beats 2-3: 3-10s)
function terrainHeight(x, z) {
  // Dry cracked plateau in foreground-south (z: 14 -> 42)
  const dryBlend = smoothstep(10.0, 17.0, z);

  // Canal carve in Konaseema delta
  const cx = canalCenterX(z);
  const hw = canalHalfW(z);
  const distCanal = Math.abs(x - cx);
  const canalCarve = (1.0 - smoothstep(hw - 1.2, hw + 2.4, distCanal)) * (1.0 - dryBlend);

  // Raised canal embankment (gattu) right alongside canal (gentle so paddy fields stay clearly visible)
  const bankRidge = Math.exp(-Math.pow((distCanal - (hw + 2.2)) / 1.8, 2.0)) * 0.34 * (1.0 - dryBlend);

  // Terraced paddy plot grid bunds (every 10m in X, 9m in Z)
  const gx = Math.abs(((x % 10) + 10) % 10 - 5.0);
  const gz = Math.abs(((z % 9) + 9) % 9 - 4.5);
  const bundX = smoothstep(4.35, 4.95, gx);
  const bundZ = smoothstep(3.85, 4.45, gz);
  const bund = Math.max(bundX, bundZ) * 0.34 * smoothstep(hw + 1.5, hw + 3.5, distCanal) * (1.0 - dryBlend);

  // Gentle organic micro-undulation
  const undul =
    Math.sin(x * 0.11 + z * 0.07) * 0.12 +
    Math.cos(x * 0.05 - z * 0.09) * 0.14;

  // Dry plain gentle cracked dunes
  const dryH = 0.55 + Math.sin(x * 0.09) * 0.22 + Math.cos(z * 0.08 + x * 0.05) * 0.18;

  // Paddy plot bed sits just below water level (water at y = 0.02)
  const paddyBase = -0.14 + bund + bankRidge + undul * 0.22 - canalCarve * 1.65;

  return lerp(paddyBase, dryH, dryBlend);
}

// ============================================================================
// Procedural Textures (Cracked Dry Earth + Lush Alluvial Bund Soil + Bark)
// ============================================================================
function makeCrackedEarthTextures() {
  const size = 512;
  const rng = mulberry32(4201);
  const pts = [];
  for (let i = 0; i < 64; i++) {
    pts.push([rng() * size, rng() * size]);
  }

  const colCanvas = document.createElement('canvas');
  colCanvas.width = colCanvas.height = size;
  const cctx = colCanvas.getContext('2d');
  const colImg = cctx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');
  const bumpImg = bctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let d1 = 1e9, d2 = 1e9;
      for (let i = 0; i < pts.length; i++) {
        let dx = Math.abs(x - pts[i][0]);
        let dy = Math.abs(y - pts[i][1]);
        if (dx > size * 0.5) dx = size - dx;
        if (dy > size * 0.5) dy = size - dy;
        const d = Math.hypot(dx, dy);
        if (d < d1) { d2 = d1; d1 = d; }
        else if (d < d2) { d2 = d; }
      }
      const edge = d2 - d1; // 0 right on Voronoi crack
      const crack = smoothstep(1.2, 6.2, edge);
      const grain = (Math.sin(x * 0.37 + y * 0.23) * 0.5 + 0.5) * 0.12 + rng() * 0.05;

      // Sun-baked ochre clay with deep dark cracks
      const r = clamp((lerp(42, 178, crack) + grain * 26) | 0, 0, 255);
      const g = clamp((lerp(28, 128, crack) + grain * 18) | 0, 0, 255);
      const b = clamp((lerp(18, 76, crack) + grain * 10) | 0, 0, 255);

      const idx = (y * size + x) * 4;
      colImg.data[idx] = r;
      colImg.data[idx + 1] = g;
      colImg.data[idx + 2] = b;
      colImg.data[idx + 3] = 255;

      const bv = clamp((lerp(20, 235, crack) + grain * 20) | 0, 0, 255);
      bumpImg.data[idx] = bv;
      bumpImg.data[idx + 1] = bv;
      bumpImg.data[idx + 2] = bv;
      bumpImg.data[idx + 3] = 255;
    }
  }
  cctx.putImageData(colImg, 0, 0);
  bctx.putImageData(bumpImg, 0, 0);

  const map = new THREE.CanvasTexture(colCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(16, 16);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(16, 16);

  return { map, bump };
}

function makePalmBarkTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5e4938';
  ctx.fillRect(0, 0, 128, 512);
  for (let y = 0; y < 512; y += 16) {
    ctx.fillStyle = 'rgba(34,24,16,0.55)';
    ctx.fillRect(0, y, 128, 4);
    ctx.fillStyle = 'rgba(130,108,85,0.35)';
    ctx.fillRect(0, y + 4, 128, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(1, 5);
  return tex;
}

// ============================================================================
// Scene Setup
// ============================================================================
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xead2a8, 0.0105);

const camera = new THREE.PerspectiveCamera(45, W / H, 0.2, 260);

// Post-processing
const composer = new EffectComposer(renderer);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.26, 0.55, 0.82);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ============================================================================
// Custom GLSL Atmospheric Golden-Hour Sky Dome + Drifting Volumetric Clouds
// ============================================================================
const skyUniforms = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.45, 0.28, -0.85).normalize() },
  uLushness: { value: 0.0 }, // 0 = dry heat haze (0-3s), 1 = vibrant Konaseema delta sky (3-10s)
};

const skyGeo = new THREE.SphereGeometry(210, 48, 32);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: skyUniforms,
  vertexShader: /* glsl */`
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */`
    uniform float uTime;
    uniform vec3 uSunDir;
    uniform float uLushness;
    varying vec3 vWorldPos;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = p * 2.04 + vec2(13.1, 7.7);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec3 dir = normalize(vWorldPos);
      float h = clamp(dir.y, 0.0, 1.0);

      // Dry heat-haze sky vs Lush Konaseema golden-blue sky
      vec3 dryZenith = vec3(0.46, 0.55, 0.64);
      vec3 dryHorizon = vec3(0.95, 0.78, 0.54);

      vec3 lushZenith = vec3(0.14, 0.42, 0.78);
      vec3 lushMid = vec3(0.42, 0.68, 0.88);
      vec3 lushHorizon = vec3(0.98, 0.82, 0.56);

      vec3 zenith = mix(dryZenith, lushZenith, uLushness);
      vec3 horizon = mix(dryHorizon, lushHorizon, uLushness);

      vec3 col = mix(horizon, lushMid, smoothstep(0.0, 0.34, h) * uLushness);
      col = mix(col, zenith, pow(h, 0.58));

      // Sun disc + Mie golden glow
      float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
      col += vec3(1.0, 0.76, 0.42) * pow(sunDot, 7.0) * 0.48;
      col += vec3(1.0, 0.92, 0.76) * pow(sunDot, 120.0) * 1.4;
      col += vec3(1.0, 0.98, 0.90) * smoothstep(0.9982, 0.9994, sunDot) * 2.2;

      // Soft drifting tropical clouds above horizon
      if (dir.y > 0.03) {
        vec2 uv = dir.xz / (dir.y + 0.22) * 1.45 + vec2(uTime * 0.016, -uTime * 0.008);
        float c = fbm(uv);
        float cloudMask = smoothstep(0.48, 0.76, c) * smoothstep(0.03, 0.22, dir.y) * (1.0 - smoothstep(0.55, 0.95, dir.y));
        vec3 cloudLit = mix(vec3(0.97, 0.91, 0.82), vec3(1.0, 0.96, 0.88), uLushness);
        vec3 cloudSun = vec3(1.0, 0.84, 0.58) * pow(sunDot, 4.0) * 0.55;
        col = mix(col, cloudLit + cloudSun, cloudMask * 0.72);
      }

      // Ground hemisphere blend
      if (dir.y < 0.0) {
        col = mix(horizon, vec3(0.24, 0.32, 0.18), clamp(-dir.y * 5.0, 0.0, 1.0));
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
const skyDome = new THREE.Mesh(skyGeo, skyMat);
scene.add(skyDome);

// ============================================================================
// Lighting (Golden Hour Sun + Sky/Ground Hemisphere Fill)
// ============================================================================
const hemiLight = new THREE.HemisphereLight(0xa8d4ff, 0x4b5c2c, 0.75);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffdfad, 2.35);
sunLight.position.set(28, 22, -48);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 140;
sunLight.shadow.camera.left = -42;
sunLight.shadow.camera.right = 42;
sunLight.shadow.camera.top = 42;
sunLight.shadow.camera.bottom = -42;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// ============================================================================
// Heightmapped Terrain (Dry Cracked Plain -> Lush Konaseema Terraced Delta)
// ============================================================================
const { map: crackedMap, bump: crackedBump } = makeCrackedEarthTextures();

const terrainGeo = new THREE.PlaneGeometry(110, 120, 220, 240);
terrainGeo.rotateX(-Math.PI / 2);

const posAttr = terrainGeo.attributes.position;
const colors = new Float32Array(posAttr.count * 3);
const cDry = new THREE.Color(0xc89a64);
const cWetMud = new THREE.Color(0x4b3b24);
const cGrassBund = new THREE.Color(0x3f6b24);
const cCanalBed = new THREE.Color(0x203b32);
const tmpCol = new THREE.Color();

for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const z = posAttr.getZ(i);
  const y = terrainHeight(x, z);
  posAttr.setY(i, y);

  const dryBlend = smoothstep(10.5, 16.5, z);
  const cx = canalCenterX(z);
  const hw = canalHalfW(z);
  const distCanal = Math.abs(x - cx);

  if (dryBlend > 0.5) {
    tmpCol.copy(cDry);
  } else {
    if (distCanal < hw + 0.8) {
      tmpCol.copy(cCanalBed);
    } else if (y > 0.09) {
      // Grassy earthen bunds
      tmpCol.copy(cWetMud).lerp(cGrassBund, smoothstep(0.09, 0.34, y));
    } else {
      tmpCol.copy(cWetMud);
    }
    tmpCol.lerp(cDry, dryBlend);
  }

  colors[i * 3] = tmpCol.r;
  colors[i * 3 + 1] = tmpCol.g;
  colors[i * 3 + 2] = tmpCol.b;
}
terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
terrainGeo.computeVertexNormals();

const terrainMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  map: crackedMap,
  bumpMap: crackedBump,
  bumpScale: 0.16,
  roughness: 0.88,
  metalness: 0.04,
});
const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
terrainMesh.receiveShadow = true;
scene.add(terrainMesh);

// ============================================================================
// Custom GLSL Reflective Water (Godavari Canal + Flooded Paddy Mirror)
// ============================================================================
const waterUniforms = {
  uTime: { value: 0 },
  uSunDir: { value: skyUniforms.uSunDir.value },
};

const waterGeo = new THREE.PlaneGeometry(108, 72, 96, 96);
waterGeo.rotateX(-Math.PI / 2);
waterGeo.translate(0, 0.02, -23.0); // Covers z from -59 to +13 (stops cleanly before dry cracked plain)

const waterMat = new THREE.ShaderMaterial({
  transparent: true,
  uniforms: waterUniforms,
  vertexShader: /* glsl */`
    uniform float uTime;
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      wp.y += sin(wp.x * 1.4 + uTime * 2.2) * 0.012 + cos(wp.z * 1.1 - uTime * 1.7) * 0.012;
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */`
    uniform float uTime;
    uniform vec3 uSunDir;
    varying vec3 vWorldPos;

    float canalX(float z) {
      return sin(z * 0.055) * 4.8 + cos(z * 0.024) * 2.2 - 1.5;
    }

    void main() {
      vec3 V = normalize(cameraPosition - vWorldPos);
      // Multi-wave ripple normal
      float w1 = sin(vWorldPos.x * 2.6 + vWorldPos.z * 1.8 + uTime * 2.4);
      float w2 = cos(vWorldPos.x * 4.2 - vWorldPos.z * 3.1 - uTime * 1.9);
      float w3 = sin(vWorldPos.z * 6.5 + uTime * 3.2);
      vec3 N = normalize(vec3((w1 * 0.04 + w2 * 0.03), 1.0, (w2 * 0.035 + w3 * 0.025)));

      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
      vec3 R = reflect(-V, N);
      float spec = pow(max(dot(R, normalize(uSunDir)), 0.0), 96.0);
      float broadSpec = pow(max(dot(R, normalize(uSunDir)), 0.0), 14.0);

      // Deep turquoise-blue in canal vs emerald-tinted reflective water in paddy plots
      float distCanal = abs(vWorldPos.x - canalX(vWorldPos.z));
      float inCanal = 1.0 - smoothstep(2.6, 5.2, distCanal);

      vec3 deepCanal = vec3(0.04, 0.24, 0.34);
      vec3 shallowPaddy = vec3(0.10, 0.30, 0.16);
      vec3 skyRefl = vec3(0.46, 0.68, 0.84);
      vec3 goldRefl = vec3(1.0, 0.82, 0.48);

      vec3 baseCol = mix(shallowPaddy, deepCanal, inCanal);
      vec3 col = mix(baseCol, mix(skyRefl, goldRefl, broadSpec * 0.7), clamp(fresnel * 0.62 + 0.10, 0.0, 0.76));
      col += vec3(1.0, 0.93, 0.72) * spec * 1.95;
      col += vec3(1.0, 0.80, 0.44) * broadSpec * 0.28;

      float alpha = mix(0.76, 0.94, inCanal);
      // Gentle atmospheric distance blend
      float dist = length(cameraPosition - vWorldPos);
      float fogF = 1.0 - exp(-pow(dist * 0.0035, 2.0));
      col = mix(col, vec3(0.94, 0.82, 0.60), clamp(fogF, 0.0, 0.75));

      gl_FragColor = vec4(col, alpha);
    }
  `,
});
const waterMesh = new THREE.Mesh(waterGeo, waterMat);
scene.add(waterMesh);

// ============================================================================
// 26,000 GPU-Instanced Wind-Swaying Paddy Stalks (Emerald Tholakari + Golden Dalwa)
// ============================================================================
const windUniform = { value: 0 };

function createBladeGeometry() {
  // Lush 3-blade radiating rice paddy tuft (gives 3x fuller emerald/golden fields!)
  const positions = [];
  const indices = [];
  const angles = [0, 2.1, 4.2];
  for (let k = 0; k < angles.length; k++) {
    const a = angles[k];
    const ca = Math.cos(a), sa = Math.sin(a);
    const lean = 0.26;
    const base = positions.length / 3;
    const raw = [
      [-0.055, 0.00, 0.00],  [0.055, 0.00, 0.00],
      [-0.044, 0.38, lean * 0.22], [0.044, 0.38, lean * 0.22],
      [-0.026, 0.76, lean * 0.62], [0.026, 0.76, lean * 0.62],
      [ 0.000, 1.12, lean * 1.18],
    ];
    for (const [vx, vy, vz] of raw) {
      positions.push(vx * ca - vz * sa, vy, vx * sa + vz * ca);
    }
    indices.push(
      base + 0, base + 1, base + 2,  base + 1, base + 3, base + 2,
      base + 2, base + 3, base + 4,  base + 3, base + 5, base + 4,
      base + 4, base + 5, base + 6
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const bladeGeo = createBladeGeometry();
const bladeMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.62,
  metalness: 0.02,
  side: THREE.DoubleSide,
});

// Inject smooth traveling wind wave into InstancedMesh vertex shader
bladeMat.onBeforeCompile = (shader) => {
  shader.uniforms.uWindTime = windUniform;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
    .replace(
      '#include <begin_vertex>',
      /* glsl */`
      #include <begin_vertex>
      vec4 instWorld = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float swayPhase = uWindTime * 2.1 + instWorld.x * 0.28 + instWorld.z * 0.22;
      float bend = pow(clamp(position.y / 0.92, 0.0, 1.0), 1.8);
      transformed.x += sin(swayPhase) * 0.18 * bend;
      transformed.z += cos(swayPhase * 0.85) * 0.12 * bend;
      `
    );
};

const PADDY_COUNT = 26000;
const paddyInst = new THREE.InstancedMesh(bladeGeo, bladeMat, PADDY_COUNT);
paddyInst.castShadow = false;
paddyInst.receiveShadow = true;

const rngPaddy = mulberry32(9001);
const dummy = new THREE.Object3D();
const cEmerald1 = new THREE.Color(0x1b8222);
const cEmerald2 = new THREE.Color(0x52b832);
const cGolden1 = new THREE.Color(0xdba61e);
const cGolden2 = new THREE.Color(0xf7c938);
const cDryStubble = new THREE.Color(0x8e7242);

let placed = 0;
let tries = 0;
while (placed < PADDY_COUNT && tries < PADDY_COUNT * 4) {
  tries++;
  const x = (rngPaddy() - 0.5) * 76;
  const z = -48 + rngPaddy() * 72; // -48 to +24

  // Sparse withered stubble on dry zone (z > 13.5)
  if (z > 13.5) {
    if (rngPaddy() > 0.045) continue;
    const y = terrainHeight(x, z);
    dummy.position.set(x, y - 0.02, z);
    dummy.rotation.set((rngPaddy() - 0.5) * 0.4, rngPaddy() * Math.PI * 2, (rngPaddy() - 0.5) * 0.4);
    const sc = 0.28 + rngPaddy() * 0.22;
    dummy.scale.set(sc, sc * 0.7, sc);
    dummy.updateMatrix();
    paddyInst.setMatrixAt(placed, dummy.matrix);
    paddyInst.setColorAt(placed, cDryStubble);
    placed++;
    continue;
  }

  // Keep canal and bunds clean
  const cx = canalCenterX(z);
  const hw = canalHalfW(z);
  if (Math.abs(x - cx) < hw + 1.8) continue;

  const y = terrainHeight(x, z);
  if (y > 0.05) continue; // Only inside flooded paddy plots

  dummy.position.set(x, y + 0.05, z);
  dummy.rotation.set(
    (rngPaddy() - 0.5) * 0.25,
    rngPaddy() * Math.PI * 2,
    (rngPaddy() - 0.5) * 0.25
  );
  const sc = 0.78 + rngPaddy() * 0.55;
  dummy.scale.set(sc, sc, sc);
  dummy.updateMatrix();
  paddyInst.setMatrixAt(placed, dummy.matrix);

  // Split visual storytelling on the Konaseema delta:
  // Left/near plots = lush emerald monsoon Tholakari paddy
  // Right-side plots (east of canal) = glowing golden Dalwa harvest paddy!
  const isDalwaSide = x > cx + hw + 1.5;
  if (isDalwaSide) {
    tmpCol.copy(cGolden1).lerp(cGolden2, rngPaddy());
  } else {
    tmpCol.copy(cEmerald1).lerp(cEmerald2, rngPaddy());
  }
  paddyInst.setColorAt(placed, tmpCol);
  placed++;
}
paddyInst.count = placed;
paddyInst.instanceMatrix.needsUpdate = true;
if (paddyInst.instanceColor) paddyInst.instanceColor.needsUpdate = true;
scene.add(paddyInst);

// ============================================================================
// Iconic Curved Konaseema Coconut Palms (Segmented Trunk + Arching Pinnate Fronds)
// ============================================================================
const barkTex = makePalmBarkTexture();
const barkMat = new THREE.MeshStandardMaterial({
  map: barkTex,
  roughness: 0.92,
});
const frondMat = new THREE.MeshStandardMaterial({
  color: 0x265e1e,
  roughness: 0.72,
  side: THREE.DoubleSide,
});
const coconutMat = new THREE.MeshStandardMaterial({
  color: 0x5c7a26,
  roughness: 0.58,
});

function createFrondGeometry() {
  // Arching central spine + 14 angled pinnate leaflets on each side
  const positions = [];
  const indices = [];
  const segs = 12;
  const len = 3.2;

  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const z0 = t0 * len;
    const z1 = t1 * len;
    const y0 = Math.sin(t0 * Math.PI * 0.75) * 0.55 - t0 * t0 * 0.95;
    const y1 = Math.sin(t1 * Math.PI * 0.75) * 0.55 - t1 * t1 * 0.95;
    const w = Math.sin(Math.pow(t0, 0.75) * Math.PI) * 0.62;

    // Left leaflet quad-triangle
    const base = positions.length / 3;
    positions.push(
      0, y0, z0,
      -w, y0 - 0.16, z0 + 0.18,
      0, y1, z1,
      w, y0 - 0.16, z0 + 0.18
    );
    indices.push(base, base + 1, base + 2);
    indices.push(base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

const frondGeo = createFrondGeometry();
const coconutGeo = new THREE.SphereGeometry(0.16, 8, 8);
const palmCrowns = [];

function buildCoconutPalm(x, z, height, leanX, leanZ, rng) {
  // Keep a clean sunlit stage around the hero farmer standing at z=6.2
  const fz = 6.2;
  const fx = canalCenterX(fz) - (canalHalfW(fz) + 2.35);
  if (Math.hypot(x - fx, z - fz) < 4.5) return;

  const group = new THREE.Group();
  const baseY = terrainHeight(x, z);
  group.position.set(x, baseY - 0.15, z);

  // Curved trunk via TubeGeometry along CatmullRomCurve3
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.25, height * 0.35, leanZ * 0.25),
    new THREE.Vector3(leanX * 0.72, height * 0.72, leanZ * 0.72),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.20, 7, false);
  // Taper trunk radius upward
  const tp = trunkGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const py = tp.getY(i);
    const frac = clamp(py / height, 0, 1);
    const center = curve.getPoint(frac);
    const scaleR = lerp(1.25, 0.58, frac);
    tp.setXYZ(
      i,
      center.x + (tp.getX(i) - center.x) * scaleR,
      py,
      center.z + (tp.getZ(i) - center.z) * scaleR
    );
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Crown of 11 arching pinnate fronds + coconuts
  const crown = new THREE.Group();
  crown.position.set(leanX, height, leanZ);
  crown.userData = { phase: rng() * Math.PI * 2 };
  const frondCount = 11;
  for (let i = 0; i < frondCount; i++) {
    const f = new THREE.Mesh(frondGeo, frondMat);
    const ang = (i / frondCount) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const pitch = i < 4 ? 0.35 : -0.05 - rng() * 0.22;
    f.rotation.order = 'YXZ';
    f.rotation.y = ang;
    f.rotation.x = pitch;
    const s = 0.85 + rng() * 0.32;
    f.scale.set(s, s, s);
    f.castShadow = true;
    crown.add(f);
  }
  for (let c = 0; c < 4; c++) {
    const nut = new THREE.Mesh(coconutGeo, coconutMat);
    const a = (c / 4) * Math.PI * 2;
    nut.position.set(Math.cos(a) * 0.22, -0.22, Math.sin(a) * 0.22);
    crown.add(nut);
  }
  group.add(crown);
  palmCrowns.push(crown);
  scene.add(group);
}

// Place iconic Konaseema coconut palms lining the canal embankments & distant horizon
const rngPalms = mulberry32(777);
for (let z = 8; z >= -52; z -= 5.2) {
  const cx = canalCenterX(z);
  const hw = canalHalfW(z);
  // Left & right canal banks (staggered organically)
  if (rngPalms() > 0.22) {
    const side = -1;
    const px = cx + side * (hw + 2.4 + rngPalms() * 1.4);
    const h = 6.8 + rngPalms() * 3.8;
    buildCoconutPalm(px, z + (rngPalms() - 0.5) * 2.0, h, -side * (0.9 + rngPalms() * 1.3), (rngPalms() - 0.5) * 0.8, rngPalms);
  }
  if (rngPalms() > 0.22) {
    const side = 1;
    const px = cx + side * (hw + 2.4 + rngPalms() * 1.4);
    const h = 6.5 + rngPalms() * 4.0;
    buildCoconutPalm(px, z + (rngPalms() - 0.5) * 2.0, h, -side * (0.8 + rngPalms() * 1.2), (rngPalms() - 0.5) * 0.8, rngPalms);
  }
}
// Distant delta grove clusters
const groveSpots = [
  [-18, -14], [-22, -26], [-16, -38], [-26, -44],
  [16, -12], [21, -24], [18, -36], [26, -42],
  [-8, -48], [6, -50], [14, -52], [-14, -54],
];
for (const [gx, gz] of groveSpots) {
  for (let k = 0; k < 2; k++) {
    buildCoconutPalm(
      gx + (rngPalms() - 0.5) * 4.5,
      gz + (rngPalms() - 0.5) * 4.5,
      7.5 + rngPalms() * 4.2,
      (rngPalms() - 0.5) * 1.8,
      (rngPalms() - 0.5) * 1.4,
      rngPalms
    );
  }
}

// ============================================================================
// Gliding White Egrets across the Konaseema Golden Sky
// ============================================================================
const birds = [];
const wingGeo = new THREE.BufferGeometry();
wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([
  0, 0, 0.14,   0.52, 0.04, -0.04,   0, 0, -0.12,
  0, 0, 0.14,   0, 0, -0.12,        -0.52, 0.04, -0.04,
], 3));
wingGeo.computeVertexNormals();
const birdMat = new THREE.MeshBasicMaterial({ color: 0xfffaf0, side: THREE.DoubleSide });

for (let i = 0; i < 9; i++) {
  const b = new THREE.Group();
  const lw = new THREE.Mesh(wingGeo, birdMat);
  b.add(lw);
  b.userData = {
    x0: -14 + i * 2.6,
    y0: 10.5 + (i % 3) * 1.6,
    z0: -22 - i * 2.4,
    speed: 2.2 + (i % 3) * 0.4,
    phase: i * 1.1,
  };
  scene.add(b);
  birds.push(b);
}

// ============================================================================
// 2D Farmer Character Composited in 3D World (Y-Billboard + Alpha Cut + 3D Shadow)
// ============================================================================
const farmerGroup = new THREE.Group();
// Place the farmer right on the sunlit raised canal bund overlooking both emerald & golden paddy fields
const FARMER_Z = 6.2;
const FARMER_X = canalCenterX(FARMER_Z) - (canalHalfW(FARMER_Z) + 2.35);
const FARMER_Y = terrainHeight(FARMER_X, FARMER_Z);
farmerGroup.position.set(FARMER_X, FARMER_Y - 0.02, FARMER_Z);
scene.add(farmerGroup);

const texLoader = new THREE.TextureLoader();
const farmerTextures = [];
let farmerMesh = null;
let farmerDepthMat = null;
let farmerMat = null;

function loadTextureAsync(url) {
  return new Promise((resolve, reject) => {
    texLoader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = 8;
        resolve(tex);
      },
      undefined,
      reject
    );
  });
}

async function initFarmerCharacter() {
  const [tex0, tex1] = await Promise.all([
    loadTextureAsync('../godot_character_test/assets/farmer_frame_0.png'),
    loadTextureAsync('../godot_character_test/assets/farmer_frame_1.png'),
  ]);
  farmerTextures.push(tex0, tex1);

  // 768x1024 aspect ratio (0.75) -> ~1.95m tall hero farmer standing on the bund
  const charH = 2.05;
  const charW = charH * (768 / 1024);
  const geo = new THREE.PlaneGeometry(charW, charH);
  // Shift pivot to bottom-center so bare feet rest right on y = 0.0 (ground contact + connected shadow!)
  geo.translate(0, charH * 0.5, 0);

  farmerMat = new THREE.MeshStandardMaterial({
    map: tex0,
    transparent: false,
    alphaTest: 0.45, // Crisp Alpha Cut (matches Godot ALPHA_CUT)
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.0,
  });

  // Custom depth material so DirectionalLight3D shadow map uses the exact alpha-cut silhouette!
  farmerDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex0,
    alphaTest: 0.45,
  });

  farmerMesh = new THREE.Mesh(geo, farmerMat);
  farmerMesh.castShadow = true;
  farmerMesh.receiveShadow = false;
  farmerMesh.customDepthMaterial = farmerDepthMat;
  farmerGroup.add(farmerMesh);
}

// ============================================================================
// 12-Second Cinematic Camera & Mood Choreography (Featuring 2D Farmer in 3D World)
// ============================================================================
const camPosCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3( FARMER_X + 2.2, 1.35, 25.5), // t=0.0s: Low skim over parched cracked clay
  new THREE.Vector3( FARMER_X + 0.8, 2.05, 16.5), // t=2.2s: Approaching Konaseema bund where farmer stands
  new THREE.Vector3( FARMER_X - 2.2, 1.85, 10.6), // t=4.4s: Hero 3/4 left orbit around waving farmer + 3D shadow
  new THREE.Vector3( FARMER_X + 2.6, 2.15,  9.8), // t=6.8s: Smooth orbit to right-3/4 (watch Y-Billboard track camera!)
  new THREE.Vector3( FARMER_X + 3.2, 5.40,  3.5), // t=9.2s: Rising above farmer & sparkling canal
  new THREE.Vector3(-4.2,           13.50, -9.5), // t=12.0s: Sweeping Konaseema dual-crop delta crane reveal
]);

const camLookCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3( FARMER_X + 0.4, 0.55, 15.0), // t=0.0s: Looking across cracked earth
  new THREE.Vector3( FARMER_X,       1.10, FARMER_Z), // t=2.2s: Locking onto Konaseema farmer
  new THREE.Vector3( FARMER_X,       1.05, FARMER_Z), // t=4.4s: Centered on farmer + feet shadow
  new THREE.Vector3( FARMER_X,       1.05, FARMER_Z), // t=6.8s: Keeping farmer hero-framed during orbit
  new THREE.Vector3( FARMER_X + 2.5, 0.90, -8.0), // t=9.2s: Panning out over canal & dual paddy fields
  new THREE.Vector3( 0.5,            0.50, -30.0),// t=12.0s: Grand delta vista
]);

const dryFogCol = new THREE.Color(0xe6c89a);
const lushFogCol = new THREE.Color(0xf2d9a8);
const tmpFog = new THREE.Color();

function updateSceneAt(t) {
  const u = clamp(t / DURATION, 0, 1);

  // Camera along smooth spline
  camera.position.copy(camPosCurve.getPoint(u));
  camera.lookAt(camLookCurve.getPoint(u));

  // Atmospheric mood transition: dry haze -> lush Konaseema golden blue
  const lush = smoothstep(2.0, 4.2, t);
  skyUniforms.uTime.value = t;
  skyUniforms.uLushness.value = lush;
  waterUniforms.uTime.value = t;
  windUniform.value = t;

  // Crisp atmospheric depth (never milky!)
  tmpFog.copy(dryFogCol).lerp(lushFogCol, lush * 0.5);
  scene.fog.color.copy(tmpFog);
  scene.fog.density = lerp(0.0055, 0.0028, lush);
  sunLight.intensity = lerp(2.25, 2.75, lush);

  // Subtle palm crown sway
  for (let i = 0; i < palmCrowns.length; i++) {
    const cr = palmCrowns[i];
    const ph = cr.userData.phase;
    cr.rotation.z = Math.sin(t * 1.45 + ph) * 0.038;
    cr.rotation.x = Math.cos(t * 1.15 + ph) * 0.028;
  }

  // Update 2D Farmer Character: Y-Billboard + 2-frame wave animation + breathing
  if (farmerMesh && farmerTextures.length === 2) {
    // 1. Y-Billboard: automatically face the 3D camera around Y axis only (never tilts!)
    const dx = camera.position.x - farmerGroup.position.x;
    const dz = camera.position.z - farmerGroup.position.z;
    farmerGroup.rotation.y = Math.atan2(dx, dz);

    // 2. AnimatedSprite frame swap (~3.0 fps wave + smile)
    const frameIdx = Math.floor(t * 3.0) % 2;
    const activeTex = farmerTextures[frameIdx];
    if (farmerMat.map !== activeTex) {
      farmerMat.map = activeTex;
      farmerMat.needsUpdate = true;
      farmerDepthMat.map = activeTex;
      farmerDepthMat.needsUpdate = true;
    }

    // 3. Subtle grounded breathing anchored at feet (y = 0)
    const breath = Math.sin(t * 2.8) * 0.016;
    farmerMesh.scale.set(1.0 - breath * 0.4, 1.0 + breath, 1.0);
  }

  // Egrets gliding across delta
  for (let i = 0; i < birds.length; i++) {
    const b = birds[i];
    const d = b.userData;
    b.position.set(
      d.x0 + t * d.speed,
      d.y0 + Math.sin(t * 1.6 + d.phase) * 0.45,
      d.z0 - t * 0.6
    );
    b.rotation.z = Math.sin(t * 8.5 + d.phase) * 0.28;
    b.scale.y = 0.7 + Math.abs(Math.sin(t * 6.5 + d.phase)) * 0.6;
  }
}

function renderAt(t, format = 'image/png', quality = 0.92) {
  updateSceneAt(t);
  composer.render();
  return canvas.toDataURL(format, quality);
}

// Expose deterministic capture API for headless Chrome (ready once farmer textures load)
window.BG_API = {
  ready: false,
  duration: DURATION,
  width: W,
  height: H,
  updateSceneAt,
  renderAt,
};

initFarmerCharacter().then(() => {
  window.BG_API.ready = true;
  const isCapture = new URLSearchParams(location.search).has('capture');
  if (!isCapture) {
    const startMs = performance.now();
    function loop(now) {
      const t = ((now - startMs) * 0.001) % DURATION;
      updateSceneAt(t);
      composer.render();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  } else {
    updateSceneAt(0);
    composer.render();
  }
});
